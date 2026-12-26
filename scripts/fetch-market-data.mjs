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
  console.log(fpApiKey
    ? "Fetching latest FantasyPros Public API v2 (authenticated) + ADP + FanGraphs projections..."
    : "Fetching latest live FantasyPros ECR, ADP, Dynasty & FanGraphs projections...");

  let apiRes = null;
  if (fpApiKey) {
    apiRes = await fetchFantasyProsApiData(fpApiKey);
    if (apiRes.ok) {
      console.log(`FantasyPros API v2 (${apiRes.seasonUsed}) succeeded:`, apiRes.counts);
    } else {
      console.warn("FantasyPros API v2 warning:", apiRes.error);
    }
  }

  const [ecrHtml, adpHtml, dynHtml, fg] = await Promise.all([
    apiRes?.ok ? Promise.resolve(null) : fetchText("https://www.fantasypros.com/mlb/rankings/overall.php"),
    fetchText("https://www.fantasypros.com/mlb/adp/overall.php"),
    apiRes?.ok && Object.keys(apiRes.marketData?.dynastyEcr || {}).length > 0 ? Promise.resolve(null) : fetchText("https://www.fantasypros.com/mlb/rankings/dynasty-overall.php"),
    fetchFanGraphs()
  ]);

  const ecr = apiRes?.ok ? apiRes.marketData.ecr : parseFantasyProsEcrHtml(ecrHtml);
  const htmlAdp = parseFantasyProsAdpHtml(adpHtml);
  const adp = Object.keys(htmlAdp).length > 0 ? htmlAdp : (apiRes?.marketData?.adp || {});
  const dynastyEcr = apiRes?.ok && Object.keys(apiRes.marketData?.dynastyEcr || {}).length > 0
    ? apiRes.marketData.dynastyEcr
    : parseFantasyProsEcrHtml(dynHtml);
  const fangraphs = fg?.data || {};

  const counts = {
    ecr: Object.keys(ecr).length,
    adp: Object.keys(adp).length,
    dynastyEcr: Object.keys(dynastyEcr).length,
    fangraphs: Object.keys(fangraphs).length
  };
  console.log("Parsed counts:", counts);

  if (counts.ecr === 0 && counts.adp === 0 && counts.dynastyEcr === 0 && counts.fangraphs === 0) {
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
    seasonUsed: apiRes?.seasonUsed || prev.seasonUsed || null,
    fgSystem: fg?.system || prev.fgSystem || null,
    ecr: counts.ecr > 0 ? ecr : (prev.ecr || {}),
    adp: counts.adp > 0 ? adp : (prev.adp || {}),
    dynastyEcr: counts.dynastyEcr > 0 ? dynastyEcr : (prev.dynastyEcr || {}),
    fpYahooPos: apiRes?.ok && Object.keys(apiRes.marketData?.fpYahooPos || {}).length > 0 ? apiRes.marketData.fpYahooPos : (prev.fpYahooPos || {}),
    fpProjections: apiRes?.ok && Object.keys(apiRes.marketData?.fpProjections || {}).length > 0 ? apiRes.marketData.fpProjections : (prev.fpProjections || {}),
    fangraphs: counts.fangraphs > 0 ? fangraphs : (prev.fangraphs || {})
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload));
  console.log(`Wrote ${OUT_PATH} (${(fs.statSync(OUT_PATH).size / 1024).toFixed(1)} KB)`);
}

main();
