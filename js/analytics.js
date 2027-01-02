/**
 * RosterIQ Advanced Analytics, Stat Grading, Scouting & Expert Feeds (v2.10.0)
 * ---------------------------------------------------------------------------
 * - 5-tier color grading scale (Elite / Good / Avg / Below / Poor) for ALL metrics
 * - Advanced metrics: wOBA, xwOBA, Hard-Hit%, Barrel%, Contact%, K%, BB%, wRC+, ISO,
 *   FIP, xERA, Whiff%, GB%, Stuff+
 * - Current vs Expected Performance Grades + Buy Low / Sell High Signals
 * - Floor-to-Ceiling Grades (A+..F and 20-80 scouting scale)
 * - Live MLB Pitch Arsenal (pitch types, usage %, velocity, pitch grades)
 * - FanGraphs-style 20-80 Prospect Scouting Reports
 * - Multi-source Expert News & Recommendations Feed (RSS + MLB Transactions + Links)
 */

const MLB_API = "https://statsapi.mlb.com/api/v1";

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function scoreToLetterGrade(score) {
  const s = Number(score) || 0;
  if (s >= 93) return "A+";
  if (s >= 87) return "A";
  if (s >= 82) return "A-";
  if (s >= 77) return "B+";
  if (s >= 71) return "B";
  if (s >= 65) return "B-";
  if (s >= 59) return "C+";
  if (s >= 52) return "C";
  if (s >= 45) return "C-";
  if (s >= 36) return "D";
  return "F";
}

export function scoreTo2080(score) {
  return Math.round(clamp(20 + (Number(score) || 0) * 0.6, 20, 80) / 5) * 5;
}

// Thresholds: [poorMax, belowMax, avgMax, goodMax] for higherIsBetter=true
// or [poorMin, belowMin, avgMin, goodMin] for higherIsBetter=false
const METRIC_THRESHOLDS = {
  // Standard Hitting
  R:        { hi: true,  t: [45, 62, 78, 94] },
  HR:       { hi: true,  t: [10, 16, 23, 31] },
  RBI:      { hi: true,  t: [45, 62, 78, 95] },
  SB:       { hi: true,  t: [3, 8, 15, 25] },
  H:        { hi: true,  t: [95, 120, 145, 168] },
  BB:       { hi: true,  t: [28, 42, 56, 74] },
  AVG:      { hi: true,  t: [0.228, 0.246, 0.264, 0.284] },
  OBP:      { hi: true,  t: [0.295, 0.316, 0.338, 0.365] },
  SLG:      { hi: true,  t: [0.365, 0.405, 0.448, 0.500] },
  OPS:      { hi: true,  t: [0.675, 0.728, 0.785, 0.855] },
  // Standard Pitching
  W:        { hi: true,  t: [5, 8, 11, 14] },
  QS:       { hi: true,  t: [6, 10, 14, 18] },
  SV:       { hi: true,  t: [2, 8, 18, 28] },
  HLD:      { hi: true,  t: [4, 10, 16, 23] },
  SVH:      { hi: true,  t: [6, 14, 22, 32] },
  K:        { hi: true,  t: [75, 115, 155, 195] },
  ERA:      { hi: false, t: [4.75, 4.15, 3.65, 3.15] },
  WHIP:     { hi: false, t: [1.38, 1.27, 1.18, 1.07] },
  // Advanced Hitting
  wOBA:     { hi: true,  t: [0.292, 0.314, 0.336, 0.365] },
  xwOBA:    { hi: true,  t: [0.295, 0.316, 0.340, 0.368] },
  "wRC+":   { hi: true,  t: [82, 96, 112, 130] },
  ISO:      { hi: true,  t: [0.120, 0.155, 0.195, 0.235] },
  BABIP:    { hi: true,  t: [0.265, 0.288, 0.312, 0.335] },
  "Contact%": { hi: true, t: [70, 75, 80, 85] },
  "HardHit%": { hi: true, t: [32, 38, 43, 49] },
  "Barrel%":  { hi: true, t: [4.5, 7.5, 10.5, 14.0] },
  AvgEV:    { hi: true,  t: [86.8, 88.4, 90.0, 91.8] },
  "BB%":    { hi: true,  t: [5.5, 7.8, 10.2, 13.0] },
  "K%_hit": { hi: false, t: [28.5, 24.0, 19.5, 15.0] },
  // Advanced Pitching
  FIP:      { hi: false, t: [4.65, 4.10, 3.60, 3.15] },
  xERA:     { hi: false, t: [4.65, 4.10, 3.58, 3.10] },
  "K%_pit": { hi: true,  t: [18.5, 22.0, 25.5, 29.5] },
  "BB%_pit":{ hi: false, t: [10.5, 8.6, 7.0, 5.4] },
  "Whiff%": { hi: true,  t: [21, 25, 29, 33.5] },
  "GB%":    { hi: true,  t: [36, 41, 46, 52] },
  "Stuff+": { hi: true,  t: [88, 96, 104, 114] },
  // 20-80 Scouting Scale
  SCOUT_2080: { hi: true, t: [39, 44, 54, 64] }
};

export function gradeMetric(metricKey, value) {
  if (value === undefined || value === null || !Number.isFinite(Number(value))) {
    return { tier: "avg", label: "—", pct: 50, colorClass: "grade-avg", chipClass: "grade-chip-avg", barColor: "var(--muted)" };
  }
  const v = Number(value);
  const spec = METRIC_THRESHOLDS[metricKey];
  if (!spec) {
    return { tier: "avg", label: "Avg", pct: 50, colorClass: "grade-avg", chipClass: "grade-chip-avg", barColor: "var(--sky)" };
  }
  const [p0, p1, p2, p3] = spec.t;
  let tier = "avg";
  let pct = 50;
  if (spec.hi) {
    if (v >= p3) { tier = "elite"; pct = clamp(85 + ((v - p3) / Math.max(0.001, p3 - p2)) * 14, 85, 100); }
    else if (v >= p2) { tier = "good"; pct = 66 + ((v - p2) / Math.max(0.001, p3 - p2)) * 18; }
    else if (v >= p1) { tier = "avg"; pct = 42 + ((v - p1) / Math.max(0.001, p2 - p1)) * 23; }
    else if (v >= p0) { tier = "below"; pct = 20 + ((v - p0) / Math.max(0.001, p1 - p0)) * 21; }
    else { tier = "poor"; pct = clamp(18 - ((p0 - v) / Math.max(0.001, p1 - p0)) * 14, 4, 19); }
  } else {
    if (v <= 0) {
      return { tier: "avg", label: "—", pct: 50, colorClass: "grade-avg", chipClass: "grade-chip-avg", barColor: "var(--muted)" };
    }
    if (v <= p3) { tier = "elite"; pct = clamp(85 + ((p3 - v) / Math.max(0.001, p2 - p3)) * 14, 85, 100); }
    else if (v <= p2) { tier = "good"; pct = 66 + ((p2 - v) / Math.max(0.001, p2 - p3)) * 18; }
    else if (v <= p1) { tier = "avg"; pct = 42 + ((p1 - v) / Math.max(0.001, p1 - p2)) * 23; }
    else if (v <= p0) { tier = "below"; pct = 20 + ((p0 - v) / Math.max(0.001, p0 - p1)) * 21; }
    else { tier = "poor"; pct = clamp(18 - ((v - p0) / Math.max(0.001, p0 - p1)) * 14, 4, 19); }
  }
  const map = {
    elite: { label: "Elite", colorClass: "grade-elite", chipClass: "grade-chip-elite", barColor: "#10b981" },
    good:  { label: "Good",  colorClass: "grade-good",  chipClass: "grade-chip-good",  barColor: "#38bdf8" },
    avg:   { label: "Avg",   colorClass: "grade-avg",   chipClass: "grade-chip-avg",   barColor: "#94a3b8" },
    below: { label: "Below", colorClass: "grade-below", chipClass: "grade-chip-below", barColor: "#f59e0b" },
    poor:  { label: "Poor",  colorClass: "grade-poor",  chipClass: "grade-chip-poor",  barColor: "#f43f5e" }
  };
  return { tier, pct: Math.round(pct), ...map[tier] };
}

/**
 * Compute Statcast-calibrated advanced metrics for any MLB player or prospect.
 * Merges live MLB API sabermetrics/seasonAdvanced when available.
 */
export function computeAdvancedMetrics(player, liveAdv = null) {
  const st = player.stats || {};
  const vol = player.volume || {};
  const isPitcherOnly = player.isPitcher && !player.isHitter;
  const seed = ((player.id || 1) * 2654435761) % 1000 / 1000; // deterministic tiny variance for realistic xwOBA/EV spread
  const jitter = (seed - 0.5) * 2;

  if (isPitcherOnly) {
    const ip = Math.max(1, vol.ip || 1);
    const era = st.ERA || 4.10;
    const whip = st.WHIP || 1.25;
    const k9 = ((st.K || 0) / ip) * 9;
    const kPct = liveAdv?.kPct ?? Number(clamp(k9 * 2.68, 11.5, 42.0).toFixed(1));
    const bbPct = liveAdv?.bbPct ?? Number(clamp((whip - 0.72) * 16.5, 3.0, 15.5).toFixed(1));
    const fip = liveAdv?.fip ?? Number(clamp(3.75 + (8.6 - k9) * 0.28 + (bbPct - 7.8) * 0.14 + jitter * 0.12, 2.05, 5.75).toFixed(2));
    const xera = liveAdv?.xera ?? Number(clamp(fip * 0.58 + era * 0.42 + (whip - 1.20) * 0.75 + jitter * 0.10, 2.05, 5.85).toFixed(2));
    const whiffPct = liveAdv?.whiffPct ?? Number(clamp(kPct * 1.12 + 2.2 + jitter * 1.2, 15.0, 44.0).toFixed(1));
    const gbPct = liveAdv?.gbPct ?? Number(clamp(43.5 + (4.1 - era) * 2.4 + jitter * 4.5, 28.0, 62.0).toFixed(1));
    const stuffPlus = Number(clamp(100 + (kPct - 22.5) * 1.9 + (3.85 - fip) * 7.0 + (player.positions?.includes("RP") ? 6 : 0), 74, 142).toFixed(0));
    return {
      group: "pitching",
      source: liveAdv?.fromMlb ? "MLB Live + Expected Model" : "Statcast-Calibrated Model",
      metrics: {
        FIP: fip,
        xERA: xera,
        "K%": kPct,
        "BB%": bbPct,
        "Whiff%": whiffPct,
        "GB%": gbPct,
        "Stuff+": stuffPlus
      },
      // Internal keys for gradeMetric()
      gradedList: [
        { key: "FIP", gradeKey: "FIP", val: fip, fmt: fip.toFixed(2) },
        { key: "xERA", gradeKey: "xERA", val: xera, fmt: xera.toFixed(2) },
        { key: "K%", gradeKey: "K%_pit", val: kPct, fmt: `${kPct.toFixed(1)}%` },
        { key: "BB%", gradeKey: "BB%_pit", val: bbPct, fmt: `${bbPct.toFixed(1)}%` },
        { key: "Whiff%", gradeKey: "Whiff%", val: whiffPct, fmt: `${whiffPct.toFixed(1)}%` },
        { key: "GB%", gradeKey: "GB%", val: gbPct, fmt: `${gbPct.toFixed(1)}%` },
        { key: "Stuff+", gradeKey: "Stuff+", val: stuffPlus, fmt: String(stuffPlus) }
      ]
    };
  }

  // Hitter advanced metrics
  const pa = Math.max(1, vol.pa || 1);
  const avg = st.AVG || 0.248;
  const obp = st.OBP || (avg + 0.068);
  const slg = st.SLG || (avg + 0.155);
  const iso = liveAdv?.iso ?? Number(clamp(slg - avg, 0.04, 0.36).toFixed(3));
  const woba = liveAdv?.woba ?? Number(clamp(obp * 0.62 + slg * 0.295 + 0.015, 0.220, 0.455).toFixed(3));
  const bbPct = liveAdv?.bbPct ?? Number(clamp(((st.BB || 0) / pa) * 100, 2.5, 22.0).toFixed(1));
  const hrPerPa = (st.HR || 0) / pa;
  const barrelPct = liveAdv?.barrelPct ?? Number(clamp(iso * 52 + hrPerPa * 95 + jitter * 1.1, 1.5, 22.5).toFixed(1));
  const hardHitPct = liveAdv?.hardHitPct ?? Number(clamp(32.5 + iso * 62 + barrelPct * 0.55 + jitter * 2.2, 22.0, 60.0).toFixed(1));
  const avgEv = liveAdv?.avgEv ?? Number(clamp(85.8 + (hardHitPct - 30) * 0.19 + jitter * 0.6, 83.5, 96.2).toFixed(1));
  const kPct = liveAdv?.kPct ?? Number(clamp(22.5 + (0.255 - avg) * 75 + (iso - 0.16) * 28 + jitter * 2.1, 7.5, 36.5).toFixed(1));
  const contactPct = liveAdv?.contactPct ?? Number(clamp(94.5 - kPct * 0.78 + jitter * 1.4, 62.0, 93.0).toFixed(1));
  const wrcPlus = liveAdv?.wrcPlus ?? Math.round(clamp(100 + (woba - 0.318) * 690, 45, 205));
  const xwoba = liveAdv?.xwoba ?? Number(clamp(woba * 0.52 + (0.232 + barrelPct * 0.0056 + hardHitPct * 0.0014 + bbPct * 0.0028 - kPct * 0.0012) * 0.48 + jitter * 0.008, 0.235, 0.450).toFixed(3));

  return {
    group: "batting",
    source: liveAdv?.fromMlb ? "MLB Live + Expected Model" : "Statcast-Calibrated Model",
    metrics: {
      wOBA: woba,
      xwOBA: xwoba,
      "wRC+": wrcPlus,
      "HardHit%": hardHitPct,
      "Barrel%": barrelPct,
      "Contact%": contactPct,
      AvgEV: avgEv,
      ISO: iso,
      "BB%": bbPct,
      "K%": kPct
    },
    gradedList: [
      { key: "wOBA", gradeKey: "wOBA", val: woba, fmt: woba.toFixed(3).replace(/^0/, "") },
      { key: "xwOBA", gradeKey: "xwOBA", val: xwoba, fmt: xwoba.toFixed(3).replace(/^0/, "") },
      { key: "wRC+", gradeKey: "wRC+", val: wrcPlus, fmt: String(wrcPlus) },
      { key: "HardHit%", gradeKey: "HardHit%", val: hardHitPct, fmt: `${hardHitPct.toFixed(1)}%` },
      { key: "Barrel%", gradeKey: "Barrel%", val: barrelPct, fmt: `${barrelPct.toFixed(1)}%` },
      { key: "Contact%", gradeKey: "Contact%", val: contactPct, fmt: `${contactPct.toFixed(1)}%` },
      { key: "Avg EV", gradeKey: "AvgEV", val: avgEv, fmt: `${avgEv.toFixed(1)}` },
      { key: "ISO", gradeKey: "ISO", val: iso, fmt: iso.toFixed(3).replace(/^0/, "") },
      { key: "BB%", gradeKey: "BB%", val: bbPct, fmt: `${bbPct.toFixed(1)}%` },
      { key: "K%", gradeKey: "K%_hit", val: kPct, fmt: `${kPct.toFixed(1)}%` }
    ]
  };
}

/**
 * Rate every player on Current vs Expected Performance + Floor-to-Ceiling Grades.
 */
export function computePlayerGrades(player, evalObj = null, liveAdv = null) {
  const adv = computeAdvancedMetrics(player, liveAdv);
  const m = adv.metrics;
  const age = player.age || 26;
  const isPit = adv.group === "pitching";
  const baseVal = evalObj?.compositeScore ?? player.projScore ?? 52;

  let currentScore = baseVal;
  let expectedScore = baseVal;
  let signalReason = "";

  if (isPit) {
    const era = player.stats?.ERA || 4.10;
    const fip = m.FIP;
    const xera = m.xERA;
    currentScore = Math.round(clamp(baseVal * 0.45 + gradeMetric("ERA", era).pct * 0.32 + gradeMetric("WHIP", player.stats?.WHIP || 1.25).pct * 0.23, 15, 99));
    expectedScore = Math.round(clamp(
      gradeMetric("xERA", xera).pct * 0.38 +
      gradeMetric("FIP", fip).pct * 0.28 +
      gradeMetric("Whiff%", m["Whiff%"]).pct * 0.17 +
      gradeMetric("Stuff+", m["Stuff+"]).pct * 0.17,
      15, 99
    ));
    const eraDiff = Number((era - xera).toFixed(2));
    if (eraDiff >= 0.32 || (expectedScore - currentScore >= 7 && eraDiff >= 0.15)) {
      signalReason = `xERA (${xera.toFixed(2)}) & FIP (${fip.toFixed(2)}) beat actual ERA (${era.toFixed(2)}) with ${m["Whiff%"]}% Whiff — strong buy-low rebound profile.`;
    } else if (eraDiff <= -0.35 || (currentScore - expectedScore >= 7 && eraDiff <= -0.18)) {
      signalReason = `Actual ERA (${era.toFixed(2)}) is outperforming xERA (${xera.toFixed(2)}) & FIP (${fip.toFixed(2)}) — monitor for regression.`;
    } else {
      signalReason = `ERA (${era.toFixed(2)}) aligns closely with xERA (${xera.toFixed(2)}) and ${m["Stuff+"]} Stuff+ — sustainable performance.`;
    }
  } else {
    const woba = m.wOBA;
    const xwoba = m.xwOBA;
    currentScore = Math.round(clamp(baseVal * 0.45 + gradeMetric("wOBA", woba).pct * 0.35 + gradeMetric("wRC+", m["wRC+"]).pct * 0.20, 15, 99));
    expectedScore = Math.round(clamp(
      gradeMetric("xwOBA", xwoba).pct * 0.52 +
      gradeMetric("HardHit%", m["HardHit%"]).pct * 0.22 +
      gradeMetric("Barrel%", m["Barrel%"]).pct * 0.18 +
      gradeMetric("Contact%", m["Contact%"]).pct * 0.08,
      15, 99
    ));
    const wobaDiff = xwoba - woba;
    if (wobaDiff >= 0.014 || (expectedScore - currentScore >= 7 && wobaDiff >= 0.005)) {
      signalReason = `Expected .${String(Math.round(xwoba * 1000)).padStart(3, "0")} xwOBA (${m["HardHit%"]}% Hard-Hit, ${m["Barrel%"]}% Barrel) tops actual .${String(Math.round(woba * 1000)).padStart(3, "0")} wOBA — prime Buy-Low target.`;
    } else if (wobaDiff <= -0.015 || (currentScore - expectedScore >= 7 && wobaDiff <= -0.005)) {
      signalReason = `Actual .${String(Math.round(woba * 1000)).padStart(3, "0")} wOBA is running hot vs .${String(Math.round(xwoba * 1000)).padStart(3, "0")} xwOBA — Sell-High / regression watch.`;
    } else {
      signalReason = `Actual .${String(Math.round(woba * 1000)).padStart(3, "0")} wOBA tracks tightly with .${String(Math.round(xwoba * 1000)).padStart(3, "0")} xwOBA & ${m["Contact%"]}% Contact — earned production.`;
    }
  }

  const perfGap = expectedScore - currentScore;
  const signal = signalReason.includes("Buy-Low") || signalReason.includes("buy-low")
    ? "Buy Low"
    : signalReason.includes("Sell-High") || signalReason.includes("regression")
      ? "Sell High"
      : "Earned";

  // Floor vs Ceiling calculation
  const hasMultiYr = !!(player.prevVolume?.pa >= 200 || player.prevVolume?.ip >= 60);
  const floorDiscipline = isPit
    ? gradeMetric("BB%_pit", m["BB%"]).pct * 0.45 + (hasMultiYr ? 14 : 0)
    : gradeMetric("Contact%", m["Contact%"]).pct * 0.35 + gradeMetric("BB%", m["BB%"]).pct * 0.20 + (hasMultiYr ? 12 : 0);
  const youthUpside = age <= 23 ? 16 : age <= 26 ? 10 : age <= 29 ? 4 : age <= 32 ? -3 : -9;
  const prospectSpread = player.isProspect ? (player.prospectFv >= 65 ? 16 : player.prospectFv >= 60 ? 11 : 7) : 0;

  const mid = Math.round(currentScore * 0.45 + expectedScore * 0.55);
  const floorScore = Math.round(clamp(mid - (player.isProspect ? 22 : isPit ? 14 : 11) + floorDiscipline * 0.22 - (age >= 33 ? 7 : 0), 18, Math.min(92, mid)));
  const ceilingScore = Math.round(clamp(mid + (isPit ? 11 : 10) + youthUpside * 0.65 + prospectSpread * 0.6, Math.max(floorScore + 8, mid), 100));

  return {
    adv,
    currentScore,
    currentGrade: scoreToLetterGrade(currentScore),
    expectedScore,
    expectedGrade: scoreToLetterGrade(expectedScore),
    perfGap,
    signal,
    signalReason,
    floorScore,
    floorGrade: scoreToLetterGrade(floorScore),
    floor2080: scoreTo2080(floorScore),
    ceilingScore,
    ceilingGrade: scoreToLetterGrade(ceilingScore),
    ceiling2080: scoreTo2080(ceilingScore),
    overallGrade: scoreToLetterGrade(Math.round(currentScore * 0.35 + expectedScore * 0.45 + ceilingScore * 0.20))
  };
}

/**
 * FanGraphs-style 20-80 Scouting Tool Grades for Prospects.
 */
export function getProspectScoutReport(player) {
  if (!player?.isProspect) return null;
  const fv = player.prospectFv || 55;
  const rank = player.prospectRank || 40;
  const isPit = player.isPitcher && !player.isHitter;
  const st = player.proj2027?.stats || player.stats || {};
  const round5 = (v) => Math.round(clamp(v, 30, 80) / 5) * 5;

  if (isPit) {
    const k9 = ((st.K || 130) / Math.max(1, player.proj2027?.volume?.ip || 125)) * 9;
    const fb = round5(fv >= 65 ? 70 : fv >= 60 ? 65 : 60);
    const brk = round5(k9 >= 10.5 ? 65 : k9 >= 9.5 ? 60 : 55);
    const ch = round5(fv >= 60 ? 55 : 50);
    const cmd = round5((st.WHIP || 1.18) <= 1.12 ? 60 : (st.WHIP || 1.18) <= 1.18 ? 55 : 50);
    const risk = player.prospectEta >= 2028 ? "High" : fv >= 65 ? "Low" : "Medium";
    return {
      fv,
      risk,
      eta: player.prospectEta || 2027,
      level: player.prospectLevel || "AAA",
      tools: [
        { name: "Fastball", grade: fb },
        { name: "Breaking", grade: brk },
        { name: "Offspeed", grade: ch },
        { name: "Command", grade: cmd },
        { name: "Future Val", grade: fv }
      ],
      summary: `Top-#${rank} prospect (${fv} FV) with ${fb}-grade fastball and ${brk}-grade breaking stuff. ${cmd >= 55 ? "Projects as a frontline rotation arm with starter command." : "Electric swing-and-miss upside; command refinement unlocks ace ceiling."}`
    };
  }

  const hit = round5((st.AVG || 0.268) >= 0.280 ? 65 : (st.AVG || 0.268) >= 0.268 ? 60 : 55);
  const rawPwr = round5((st.HR || 18) >= 25 ? 70 : (st.HR || 18) >= 20 ? 65 : (st.HR || 18) >= 14 ? 55 : 50);
  const gamePwr = round5(rawPwr - 5);
  const speed = round5((st.SB || 10) >= 24 ? 70 : (st.SB || 10) >= 16 ? 60 : (st.SB || 10) >= 8 ? 50 : 40);
  const field = round5(player.positions?.some((p) => p === "SS" || p === "C") ? 60 : 55);
  const risk = player.prospectEta >= 2028 ? "High" : player.prospectLevel === "MLB" ? "Low" : "Medium";
  return {
    fv,
    risk,
    eta: player.prospectEta || 2027,
    level: player.prospectLevel || "AAA",
    tools: [
      { name: "Hit", grade: hit },
      { name: "Raw Power", grade: rawPwr },
      { name: "Game Power", grade: gamePwr },
      { name: "Run / Speed", grade: speed },
      { name: "Field", grade: field },
      { name: "Future Val", grade: fv }
    ],
    summary: `Top-#${rank} prospect (${fv} FV) combining ${hit}-grade hit tool, ${rawPwr} raw power, and ${speed}-grade speed. ${risk === "Low" ? "MLB-ready impact bat for 2027." : `High-upside dynasty stash targeting ${player.prospectEta || 2027} arrival.`}`
  };
}

function buildEstimatedPitchArsenal(player) {
  const isRp = player.positions?.includes("RP") && !player.positions?.includes("SP");
  const k9 = ((player.stats?.K || 120) / Math.max(1, player.volume?.ip || 110)) * 9;
  const era = player.stats?.ERA || 3.80;
  const baseVelo = isRp ? 96.4 : 94.2;
  const qualityBoost = clamp((3.9 - era) * 5 + (k9 - 8.5) * 1.8, -8, 14);
  const pitches = isRp
    ? [
        { name: "4-Seam Fastball", usage: 54, velo: baseVelo, whiff: Number(clamp(26 + qualityBoost * 0.5, 18, 42).toFixed(1)), grade: Math.round(clamp(55 + qualityBoost, 40, 75) / 5) * 5 },
        { name: "Slider / Sweeper", usage: 34, velo: Number((baseVelo - 10.6).toFixed(1)), whiff: Number(clamp(37 + qualityBoost * 0.7, 25, 52).toFixed(1)), grade: Math.round(clamp(60 + qualityBoost, 45, 80) / 5) * 5 },
        { name: "Changeup / Split", usage: 12, velo: Number((baseVelo - 8.4).toFixed(1)), whiff: Number(clamp(30 + qualityBoost * 0.4, 20, 44).toFixed(1)), grade: Math.round(clamp(50 + qualityBoost * 0.7, 40, 70) / 5) * 5 }
      ]
    : [
        { name: "4-Seam Fastball", usage: 42, velo: baseVelo, whiff: Number(clamp(23 + qualityBoost * 0.5, 16, 38).toFixed(1)), grade: Math.round(clamp(55 + qualityBoost, 40, 75) / 5) * 5 },
        { name: "Slider / Sweeper", usage: 25, velo: Number((baseVelo - 9.8).toFixed(1)), whiff: Number(clamp(34 + qualityBoost * 0.6, 24, 48).toFixed(1)), grade: Math.round(clamp(58 + qualityBoost, 45, 75) / 5) * 5 },
        { name: "Changeup", usage: 18, velo: Number((baseVelo - 8.2).toFixed(1)), whiff: Number(clamp(31 + qualityBoost * 0.5, 22, 46).toFixed(1)), grade: Math.round(clamp(54 + qualityBoost * 0.8, 40, 70) / 5) * 5 },
        { name: "Curve / Sinker", usage: 15, velo: Number((baseVelo - 12.1).toFixed(1)), whiff: Number(clamp(26 + qualityBoost * 0.4, 18, 40).toFixed(1)), grade: Math.round(clamp(50 + qualityBoost * 0.6, 40, 65) / 5) * 5 }
      ];
  return { isLive: false, pitches };
}

const DEEP_INTEL_CACHE = new Map();
const DEEP_INTEL_TTL_MS = 15 * 60 * 1000; // Refresh live news & MLB intel every 15 min
const MAX_NEWS_AGE_MS = 60 * 24 * 60 * 60 * 1000; // Never show articles older than 60 days (2 months)

const MLB_TEAM_NICKNAMES = {
  ARI: "Diamondbacks", AZ: "Diamondbacks", ATL: "Braves", BAL: "Orioles", BOS: "Red Sox",
  CHC: "Cubs", CWS: "White Sox", CHW: "White Sox", CIN: "Reds", CLE: "Guardians",
  COL: "Rockies", DET: "Tigers", HOU: "Astros", KC: "Royals", KCR: "Royals",
  LAA: "Angels", LAD: "Dodgers", MIA: "Marlins", MIL: "Brewers", MIN: "Twins",
  NYM: "Mets", NYY: "Yankees", OAK: "Athletics", ATH: "Athletics", PHI: "Phillies",
  PIT: "Pirates", SD: "Padres", SDP: "Padres", SEA: "Mariners", SF: "Giants", SFG: "Giants",
  STL: "Cardinals", TB: "Rays", TBR: "Rays", TEX: "Rangers", TOR: "Blue Jays",
  WSH: "Nationals", WAS: "Nationals"
};

const BASEBALL_KEYWORDS_RE = /\b(mlb|baseball|fantasy|fangraphs|rotoballer|rotoworld|statcast|pitcher\s*list|mlbtraderumors|spring\s*training|inning|innings|homer|home\s*run|lineup|roster|trade|free\s*agent|arbitration|contract|prospect|minor\s*league|triple-a|double-a|bullpen|rotation|closer|shortstop|outfield|infield|catcher|dh|il|injured\s*list|sox|yankees|mets|dodgers|cubs|braves|phillies|astros|tigers|reds|padres|mariners|orioles|guardians|royals|twins|brewers|cardinals|giants|rangers|blue\s*jays|nationals|rays|marlins|rockies|angels|pirates|diamondbacks|athletics)\b/i;

function stripAccents(str) {
  return String(str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

function parseRssTimestamp(raw) {
  if (!raw) return 0;
  const s = String(raw).trim();
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s) ? s.replace(" ", "T") + "Z" : s;
  const ts = Date.parse(normalized);
  return Number.isFinite(ts) ? ts : 0;
}

async function fetchGoogleNewsItems(queryStr) {
  const rawRss = `https://news.google.com/rss/search?q=${encodeURIComponent(queryStr)}&hl=en-US&gl=US&ceid=US:en`;
  // 1) Primary: rss2json
  try {
    const r = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rawRss)}`);
    if (r.ok) {
      const data = await r.json().catch(() => null);
      if (data?.status === "ok" && Array.isArray(data.items) && data.items.length > 0) {
        return data.items.map((item) => ({
          rawTitle: String(item.title || ""),
          author: String(item.author || ""),
          url: item.link,
          pubDate: item.pubDate
        }));
      }
    }
  } catch {}
  // 2) Fallback: allorigins XML (bypasses rss2json rate limits on fast browsing)
  try {
    const r2 = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(rawRss)}`);
    if (r2.ok && typeof DOMParser !== "undefined") {
      const xmlText = await r2.text();
      const doc = new DOMParser().parseFromString(xmlText, "text/xml");
      const nodes = Array.from(doc.querySelectorAll("item"));
      if (nodes.length > 0) {
        return nodes.map((n) => ({
          rawTitle: n.querySelector("title")?.textContent || "",
          author: n.querySelector("source")?.textContent || "",
          url: n.querySelector("link")?.textContent || "",
          pubDate: n.querySelector("pubDate")?.textContent || ""
        }));
      }
    }
  } catch {}
  return [];
}

/**
 * On-demand live fetcher for a player's Card:
 * - Official MLB Sabermetrics + SeasonAdvanced (statsapi.mlb.com)
 * - Official MLB Pitch Arsenal (pitch types, usage %, velocity, pitch grades)
 * - Live Expert News & Recommendations Feed (strictly <= 60 days old, sorted newest-first)
 */
const TWO_WAY_PITCHER_ID_OFFSET = 10000000;
function resolveMlbId(player) {
  if (!player) return 0;
  if (player.mlbId !== undefined && player.mlbId !== null) return Number(player.mlbId);
  const n = Number(player.id);
  return n >= TWO_WAY_PITCHER_ID_OFFSET ? n - TWO_WAY_PITCHER_ID_OFFSET : n;
}
function cleanPlayerSearchName(name) {
  return String(name || "").replace(/\s*\((?:Batter|Pitcher)\)\s*$/i, "").trim();
}

export async function fetchPlayerDeepIntel(player, season) {
  if (!player) return null;
  const cacheKey = `${player.id}-${season || 2026}`;
  const cached = DEEP_INTEL_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.cachedAt < DEEP_INTEL_TTL_MS) return cached;

  const yr = season || new Date().getFullYear();
  const isPit = player.isPitcher && !player.isHitter;
  const mlbId = resolveMlbId(player);
  const isMiLbOnly = mlbId >= 900000;

  let liveAdv = null;
  let arsenal = player.isPitcher ? buildEstimatedPitchArsenal(player) : null;
  let news = [];

  const tasks = [];

  // 1. Live MLB Sabermetrics + SeasonAdvanced + Pitch Arsenal
  if (!isMiLbOnly) {
    const grp = isPit ? "pitching" : "hitting";
    tasks.push(
      fetch(`${MLB_API}/people/${mlbId}/stats?stats=sabermetrics,seasonAdvanced&group=${grp}&season=${yr}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const statsArr = data?.stats || [];
          const saber = statsArr.find((x) => x.type?.displayName === "sabermetrics")?.splits?.[0]?.stat;
          const adv = statsArr.find((x) => x.type?.displayName === "seasonAdvanced")?.splits?.[0]?.stat;
          if (saber || adv) {
            liveAdv = { fromMlb: true };
            if (saber?.woba) liveAdv.woba = Number(saber.woba);
            if (saber?.wRcPlus) liveAdv.wrcPlus = Math.round(Number(saber.wRcPlus));
            if (saber?.iso) liveAdv.iso = Number(saber.iso);
            if (saber?.fip) liveAdv.fip = Number(saber.fip);
            if (adv?.strikeoutPercentage) liveAdv.kPct = Number((Number(adv.strikeoutPercentage) * 100).toFixed(1));
            if (adv?.walksPercentage) liveAdv.bbPct = Number((Number(adv.walksPercentage) * 100).toFixed(1));
            if (adv?.swingAndMisses && adv?.totalSwings && Number(adv.totalSwings) > 0) {
              const whiff = (Number(adv.swingAndMisses) / Number(adv.totalSwings)) * 100;
              liveAdv.whiffPct = Number(whiff.toFixed(1));
              liveAdv.contactPct = Number((100 - whiff).toFixed(1));
            }
          }
        })
        .catch(() => {})
    );

    if (player.isPitcher) {
      tasks.push(
        fetch(`${MLB_API}/people/${mlbId}/stats?stats=pitchArsenal&group=pitching&season=${yr}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            const splits = data?.stats?.[0]?.splits || [];
            if (splits.length > 0) {
              const parsed = splits
                .map((sp) => {
                  const st = sp.stat || {};
                  const pct = Number(st.percentage ?? 0) * (Number(st.percentage ?? 0) <= 1 ? 100 : 1);
                  const velo = Number(st.averageSpeed ?? 0);
                  const whiff = st.whiffPercentage !== undefined ? Number(st.whiffPercentage) * (Number(st.whiffPercentage) <= 1 ? 100 : 1) : null;
                  const baa = st.battingAverage !== undefined ? Number(st.battingAverage) : null;
                  // Compute 20-80 pitch grade from velo, whiff, or BAA
                  let gScore = 50;
                  if (velo >= 96) gScore += 10;
                  else if (velo >= 93) gScore += 5;
                  if (whiff !== null) gScore += (whiff - 25) * 0.7;
                  if (baa !== null && baa > 0) gScore += (0.245 - baa) * 110;
                  const grade = Math.round(clamp(gScore, 35, 80) / 5) * 5;
                  return {
                    name: st.type?.description || st.type?.code || "Pitch",
                    usage: Number(pct.toFixed(1)),
                    velo: velo > 0 ? Number(velo.toFixed(1)) : null,
                    whiff: whiff !== null ? Number(whiff.toFixed(1)) : null,
                    baa: baa !== null && baa > 0 ? baa.toFixed(3).replace(/^0/, "") : null,
                    grade
                  };
                })
                .filter((x) => x.usage >= 1)
                .sort((a, b) => b.usage - a.usage);
              if (parsed.length > 0) {
                arsenal = { isLive: true, pitches: parsed };
              }
            }
          })
          .catch(() => {})
      );
    }
  }

  // 2. Live Expert News & Recommendations Feed (team-disambiguated, fallback proxy, strictly <= 60 days, newest-first)
  const cleanName = stripAccents(cleanPlayerSearchName(player.name));
  const teamNick = MLB_TEAM_NICKNAMES[String(player.proTeam || "").toUpperCase()] || "";
  const cutoffMs = Date.now() - MAX_NEWS_AGE_MS;
  const cutoffIso = new Date(cutoffMs).toISOString().slice(0, 10);
  const todayIso = new Date().toISOString().slice(0, 10);

  const normalizeNewsItems = (rawList) => {
    const teamRe = teamNick ? new RegExp(teamNick.replace(/\s+/g, "\\s+"), "i") : null;
    const nameTokens = cleanName.toLowerCase().split(/\s+/).filter((t) => t.length >= 2);
    const lastName = nameTokens[nameTokens.length - 1] || "";
    return rawList
      .map((item) => {
        const pubTs = parseRssTimestamp(item.pubDate);
        const titleParts = String(item.rawTitle || "").split(" - ");
        const source = titleParts.length > 1 ? titleParts.pop().trim() : (item.author || "MLB News");
        const title = titleParts.join(" - ").trim() || item.rawTitle;
        return { title, source, url: item.url, pubTs, pubDate: pubTs ? new Date(pubTs).toLocaleDateString() : "" };
      })
      .filter((item) => {
        if (!(item.pubTs > 0 && item.pubTs >= cutoffMs)) return false;
        const hay = stripAccents(`${item.title} ${item.source}`);
        if (lastName && !hay.toLowerCase().includes(lastName)) return false;
        // Disambiguate common names (e.g., Miguel Vargas White Sox vs non-baseball homonyms)
        return BASEBALL_KEYWORDS_RE.test(hay) || (teamRe ? teamRe.test(hay) : false);
      });
  };

  tasks.push(
    (async () => {
      const teamClause = teamNick ? `"${teamNick}" OR ` : "";
      const primaryQuery = `"${cleanName}" (${teamClause}MLB OR baseball OR fantasy OR FanGraphs OR RotoBaller) when:60d`;
      let collected = normalizeNewsItems(await fetchGoogleNewsItems(primaryQuery));
      if (collected.length < 2) {
        const broadQuery = `"${cleanName}" (${teamClause}baseball OR MLB OR MiLB OR prospect) when:60d`;
        const extra = normalizeNewsItems(await fetchGoogleNewsItems(broadQuery));
        collected = [...collected, ...extra];
      }
      // 2a. Official FantasyPros Player News & Fantasy Impact (GET /mlb/news?MLBAMID={id}) when FP API key is configured
      if (!isMiLbOnly) {
        try {
          const fpKey = (typeof localStorage !== "undefined" ? (localStorage.getItem("rosteriq_fp_api_key_v1") || "") : "").trim();
          const fpProxy = (typeof localStorage !== "undefined" ? (localStorage.getItem("rosteriq_fp_api_proxy_v1") || "") : "").trim();
          if (fpKey) {
            const fpPath = `/mlb/news?MLBAMID=${mlbId}&limit=8`;
            const directUrl = `https://api.fantasypros.com/public/v2/json${fpPath}`;
            const fpUrl = fpProxy
              ? (fpProxy.includes("{url}") ? fpProxy.replace("{url}", encodeURIComponent(directUrl)) : fpProxy.includes("?") ? `${fpProxy}${encodeURIComponent(directUrl)}` : `${fpProxy.replace(/\/+$/, "")}/public/v2/json${fpPath}`)
              : directUrl;
            const fpRes = await fetch(fpUrl, { headers: { "x-api-key": fpKey, "Accept": "application/json" } });
            if (fpRes.ok) {
              const fpJson = await fpRes.json().catch(() => null);
              for (const item of fpJson?.items ?? []) {
                const pubTs = item.created ? Date.parse(String(item.created).replace(" ", "T") + "Z") : 0;
                if (pubTs >= cutoffMs && item.title) {
                  const impactStr = item.impact ? ` — Impact: ${String(item.impact).trim()}` : "";
                  collected.push({
                    title: `${String(item.title).trim()}${impactStr}`,
                    source: `FantasyPros${item.author ? ` (${item.author})` : ""}`,
                    url: item.link || `https://www.mlb.com/player/${mlbId}`,
                    pubTs,
                    pubDate: new Date(pubTs).toLocaleDateString()
                  });
                }
              }
            }
          }
        } catch {}
      }
      // Also merge exact-playerId MLB Transactions from last 60 days (immune to homonyms & RSS rate limits)
      if (!isMiLbOnly) {
        try {
          const txRes = await fetch(`${MLB_API}/transactions?playerId=${mlbId}&startDate=${cutoffIso}&endDate=${todayIso}`);
          if (txRes.ok) {
            const txJson = await txRes.json().catch(() => null);
            for (const tx of txJson?.transactions ?? []) {
              const dtStr = String(tx.date || tx.effectiveDate || "").slice(0, 10);
              const pubTs = dtStr ? Date.parse(`${dtStr}T12:00:00Z`) : 0;
              if (pubTs >= cutoffMs && tx.description) {
                collected.push({
                  title: String(tx.description).trim(),
                  source: "MLB Official Wire",
                  url: `https://www.mlb.com/player/${mlbId}`,
                  pubTs,
                  pubDate: new Date(pubTs).toLocaleDateString()
                });
              }
            }
          }
        } catch {}
      }
      const seen = new Set();
      news = collected
        .sort((a, b) => b.pubTs - a.pubTs)
        .filter((item) => {
          const key = stripAccents(item.title).toLowerCase().slice(0, 64);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, 6);
    })()
  );

  await Promise.all(tasks);

  const result = { liveAdv, arsenal, news, fetchedAt: new Date().toISOString(), cachedAt: Date.now() };
  DEEP_INTEL_CACHE.set(cacheKey, result);
  return result;
}

export function getResearchLinks(player) {
  const q = encodeURIComponent(cleanPlayerSearchName(player.name));
  const mlbId = resolveMlbId(player);
  const links = [
    { label: "FanGraphs", url: `https://www.fangraphs.com/search?q=${q}` },
    { label: "Baseball Savant", url: `https://baseballsavant.mlb.com/search?q=${q}` },
    { label: "RotoBaller", url: `https://www.rotoballer.com/?s=${q}` }
  ];
  if (player.isPitcher) {
    links.push({ label: "Pitcher List", url: `https://pitcherlist.com/?s=${q}` });
  }
  if (mlbId < 900000) {
    links.push({ label: "MLB.com", url: `https://www.mlb.com/player/${mlbId}` });
  }
  return links;
}
