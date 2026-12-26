#!/usr/bin/env node
/**
 * RosterIQ Daily Live Market Data Fetcher
 * ---------------------------------------------------------------------------
 * Fetches the latest FantasyPros Overall ECR, FantasyPros Consensus ADP,
 * FantasyPros Dynasty ECR, and FanGraphs Projections (ATC / Steamer / DC)
 * directly server-side (zero CORS) and writes ./data/live-market.json.
 *
 * Run locally or automatically via .github/workflows/refresh-market-data.yml:
 *   node scripts/fetch-market-data.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Minimal browser global shims so js/engine.js can be imported directly in Node
globalThis.window ??= { location: { href: "http://localhost/", origin: "http://localhost", pathname: "/", search: "", hash: "" } };
globalThis.document ??= { querySelector: () => null };
globalThis.localStorage ??= { getItem: () => null, setItem: () => {}, removeItem: () => {} };

const {
  parseFantasyProsEcrHtml,
  parseFantasyProsAdpHtml,
  parseFantasyProsProjectionsHtml,
  parseFanGraphsProjections,
  fetchFantasyProsApiData
} = await import("../js/engine.js");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, "../data/live-market.json");

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Accept": "text/html,application/json;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9"
};

async function fetchText(url, timeoutMs = 15000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: HEADERS, signal: ac.signal });
    if (!res.ok) {
      console.warn(`[warn] ${url} -> HTTP ${res.status}`);
      return null;
    }
    return await res.text();
  } catch (err) {
    console.warn(`[warn] ${url} -> ${err.message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFanGraphs() {
  for (const sys of ["atc", "steamer", "fangraphsdc"]) {
    const [batTxt, pitTxt] = await Promise.all([
      fetchText(`https://www.fangraphs.com/api/projections?type=${sys}&stats=bat&pos=all&team=0&players=0&lg=all`),
      fetchText(`https://www.fangraphs.com/api/projections?type=${sys}&stats=pit&pos=all&team=0&players=0&lg=all`)
    ]);
    try {
      const bat = batTxt ? JSON.parse(batTxt) : null;
      const pit = pitTxt ? JSON.parse(pitTxt) : null;
      if (Array.isArray(bat) && bat.length > 50) {
        return { system: sys.toUpperCase(), data: parseFanGraphsProjections(bat, pit, sys.toUpperCase()) };
      }
    } catch {}
  }
  return { system: null, data: {} };
}

async function main() {
  const fpApiKey = (process.env.FANTASYPROS_API_KEY || "").trim();
  console.log("Fetching FULL live FantasyPros ECR, ADP, Dynasty, Projections" + (fpApiKey ? " + FantasyPros API v2 (authenticated)" : "") + "...");

  // Always fetch ALL 5 full-board FantasyPros public pages (500-800+ players each, since free FP API caps each call to top 10!)
  // AND run authenticated FantasyPros API v2 in parallel to enrich MLBAM IDs, Yahoo eligibility, and top-tier consensus metadata.
  const [apiRes, ecrHtml, adpHtml, dynHtml, hitProjHtml, pitProjHtml] = await Promise.all([
    fpApiKey ? fetchFantasyProsApiData(fpApiKey).catch(err => ({ ok: false, error: err.message })) : Promise.resolve(null),
    fetchText("https://www.fantasypros.com/mlb/rankings/overall.php"),
    fetchText("https://www.fantasypros.com/mlb/adp/overall.php"),
    fetchText("https://www.fantasypros.com/mlb/rankings/dynasty-overall.php"),
    fetchText("https://www.fantasypros.com/mlb/projections/hitters.php"),
    fetchText("https://www.fantasypros.com/mlb/projections/pitchers.php")
  ]);

  if (apiRes) {
    if (apiRes.ok) {
      console.log(`FantasyPros API v2 (${apiRes.seasonUsed}) succeeded:`, apiRes.counts);
      if (apiRes.diagnostics?.length) console.log("API diagnostics:", apiRes.diagnostics.join(" | "));
    } else {
      console.warn("FantasyPros API v2 warning:", apiRes.error);
    }
  }

  const htmlEcr = parseFantasyProsEcrHtml(ecrHtml);
  const htmlAdp = parseFantasyProsAdpHtml(adpHtml);
  const htmlDyn = parseFantasyProsEcrHtml(dynHtml);
  const htmlProj = parseFantasyProsProjectionsHtml(hitProjHtml, pitProjHtml);

  // Merge full-board FantasyPros pages FIRST, then overlay authenticated FantasyPros API v2 fields on top!
  const ecr = { ...htmlEcr, ...(apiRes?.ok ? apiRes.marketData.ecr : {}) };
  const adp = { ...htmlAdp, ...(apiRes?.ok ? apiRes.marketData.adp : {}) };
  const dynastyEcr = { ...htmlDyn, ...(apiRes?.ok ? apiRes.marketData.dynastyEcr : {}) };
  const fpProjections = { ...htmlProj, ...(apiRes?.ok ? apiRes.marketData.fpProjections : {}) };
  const fpYahooPos = apiRes?.ok ? (apiRes.marketData.fpYahooPos || {}) : {};

  // Only attempt FanGraphs as optional secondary supplement if FP projections returned < 100 players
  let fg = { system: null, data: {} };
  if (Object.keys(fpProjections).length < 100) {
    fg = await fetchFanGraphs();
  }
  const fangraphs = fg?.data || {};

  const counts = {
    htmlEcr: Object.keys(htmlEcr).length,
    htmlAdp: Object.keys(htmlAdp).length,
    htmlDyn: Object.keys(htmlDyn).length,
    htmlProj: Object.keys(htmlProj).length,
    mergedEcr: Object.keys(ecr).filter(k => !k.startsWith("mlbam:")).length,
    mergedAdp: Object.keys(adp).filter(k => !k.startsWith("mlbam:")).length,
    mergedDyn: Object.keys(dynastyEcr).filter(k => !k.startsWith("mlbam:")).length,
    mergedProj: Object.keys(fpProjections).length,
    fangraphs: Object.keys(fangraphs).length
  };
  console.log("Parsed counts:", counts);

  if (counts.mergedEcr === 0 && counts.mergedAdp === 0 && counts.mergedDyn === 0 && counts.mergedProj === 0 && counts.fangraphs === 0) {
    console.error("No upstream market data could be retrieved; preserving any existing snapshot.");
    process.exit(1);
  }

  // Merge with existing snapshot if one upstream temporarily failed so we never wipe working feeds
  let prev = {};
  if (fs.existsSync(OUT_PATH)) {
    try { prev = JSON.parse(fs.readFileSync(OUT_PATH, "utf8")); } catch {}
  }

  const payload = {
    fetchedAt: new Date().toISOString(),
    sourceMode: apiRes?.ok ? "fantasypros-api" : "github-action-daily",
    seasonUsed: apiRes?.seasonUsed || prev.seasonUsed || new Date().getFullYear() + (new Date().getMonth() >= 9 ? 1 : 0),
    fgSystem: fg?.system || prev.fgSystem || null,
    ecr: counts.mergedEcr > 0 ? ecr : (prev.ecr || {}),
    adp: counts.mergedAdp > 0 ? adp : (prev.adp || {}),
    dynastyEcr: counts.mergedDyn > 0 ? dynastyEcr : (prev.dynastyEcr || {}),
    fpYahooPos: Object.keys(fpYahooPos).length > 0 ? fpYahooPos : (prev.fpYahooPos || {}),
    fpProjections: counts.mergedProj > 0 ? fpProjections : (prev.fpProjections || {}),
    fangraphs: counts.fangraphs > 0 ? fangraphs : (prev.fangraphs || {})
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload));
  console.log(`Wrote ${OUT_PATH} (${(fs.statSync(OUT_PATH).size / 1024).toFixed(1)} KB)`);
}

main();
