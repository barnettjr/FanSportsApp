/**
 * RosterIQ Application & UI Views (v2.10.0 • 2027-01-01)
 * ---------------------------------------------------------------------------
 * - AppProvider context with newest-wins Auto-Sync (load, focus, edits/notes, pagehide)
 * - Responsive desktop sidebar & touch-friendly mobile navigation shell
 * - Scoreboard, Rosters & Import, Free Agents, All-MLB Leaderboard, Draft Planner,
 *   Dynasty Rankings, Keeper Planner, Trade Lab, Notes & Watchlist
 * - Advanced Analytics, 5-Tier Color-Graded Stats, Current vs Expected & Floor-to-Ceiling
 *   Grades, Pitcher Pitch Arsenal, 20-80 Prospect Scouting, & Expert News Feeds
 * - Google Drive Auto-Sync & Backup modal
 */

import {
  s,
  L,
  op,
  vp,
  wi,
  du,
  Wp,
  ev,
  Wr,
  cy,
  lo,
  iv,
  Vh,
  cv,
  ry,
  fv,
  oy,
  Qh,
  io,
  gv,
  vv,
  fy,
  Sv,
  dy,
  Tv,
  my,
  gu,
  yu,
  pu,
  _v,
  Hi,
  Rv,
  wv,
  hy,
  yy,
  gy,
  Yv,
  Dn,
  Vv
} from "./vendor.js?v=2.10.0";

import {
  APP_VERSION,
  APP_BUILD_DATE,
  getMlbPlayerId,
  _n,
  eo,
  bp,
  Te,
  $h,
  Hh,
  Ih,
  xp,
  Sp,
  mu,
  jp,
  Np,
  Ri,
  Tp,
  Mp,
  ya,
  Bi,
  Fh,
  zp,
  ROSTERIQ_ECR_2027,
  parseFantasyProsCsv,
  loadFpApiKey,
  saveFpApiKey,
  loadFpProxyUrl,
  saveFpProxyUrl,
  loadFpMarketCache,
  saveFpMarketCache,
  fetchFantasyProsApiData,
  fetchLiveMarketData,
  POS_SCARCITY_BONUS,
  getPlayerScarcity,
  ROSTERIQ_PROSPECTS,
  build2027Proj,
  enrichMlbWithProspectsAndDynasty,
  format2027Line,
  computeKeeperCoreAnalysis,
  qa,
  no,
  Cp,
  generateFantasySchedule,
  getUpcomingFantasySchedule,
  fetchUpcomingMlbSchedule,
  predictWeeklyMatchup,
  createSeasonArchive,
  rolloverToNextSeason,
  Wh,
  to,
  Ep,
  Lh,
  Ph,
  buildYahooLeagueUrl,
  Ap,
  _p,
  qh,
  Dp,
  Op,
  Rp,
  ey,
  ty,
  Yh,
  Bp,
  leagueHasUserData,
  parseSyncTs,
  smartSyncDrive,
  ly,
  ay,
  ny,
  wp,
  iy,
  Up,
  Hp,
  Lp,
  Gh,
  qp,
  Yp,
  Gp,
  kp
} from "./engine.js?v=2.10.0";

import {
  gradeMetric,
  computePlayerGrades,
  getProspectScoutReport,
  fetchPlayerDeepIntel,
  getResearchLinks
} from "./analytics.js?v=2.10.0";

const UI_SKIN_STORAGE = "rosteriq_ui_skin";
const UI_MODE_STORAGE = "rosteriq_ui_mode";
const UI_NAV_STORAGE = "rosteriq_nav_layout";

const UI_SKINS = [
  { id: "original", name: "Original", tag: "Classic RosterIQ", swatches: ["#090e1a", "#22c55e", "#38bdf8"], darkBar: "#0b1120", lightBar: "#f4f7fb" },
  { id: "minimalist", name: "Minimalist", tag: "Swiss / Linear", swatches: ["#ffffff", "#171717", "#e5e5e5"], darkBar: "#09090b", lightBar: "#ffffff" },
  { id: "editorial", name: "Editorial Print", tag: "The Athletic / Serif", swatches: ["#f8f5ee", "#1c1917", "#14532d"], darkBar: "#1c1a17", lightBar: "#fffdf9" },
  { id: "bi", name: "BI Dashboard", tag: "Power BI / Looker", swatches: ["#0f223d", "#1d4ed8", "#e8eef5"], darkBar: "#0f1929", lightBar: "#ffffff" },
  { id: "broadcast", name: "Ballpark TV", tag: "MLB Network / Statcast", swatches: ["#040914", "#0284c7", "#34d399"], darkBar: "#071329", lightBar: "#071329" },
  { id: "retro", name: "Retro Box Score", tag: "1980s Almanac", swatches: ["#1b4332", "#ece4d3", "#d97706"], darkBar: "#1b4332", lightBar: "#1b4332" },
  { id: "terminal", name: "Neon Terminal", tag: "Bloomberg Quant (Dark)", swatches: ["#000000", "#4ade80", "#fb923c"], darkBar: "#040807", lightBar: "#040807", darkOnly: !0 }
];

const NAV_LAYOUTS = [
  { id: "grouped", label: "Grouped Sidebar" },
  { id: "topbar", label: "Top Tabs" },
  { id: "rail", label: "Slim Rail" }
];

const NAV_GROUPS = [
  { label: "In-Season", ids: ["dashboard", "roster", "waivers", "trades"] },
  { label: "Preseason", ids: ["draft", "keepers"] },
  { label: "Research", ids: ["leaderboard", "dynasty", "notes"] }
];

function readSavedSkin() {
  try {
    const v = localStorage.getItem(UI_SKIN_STORAGE);
    return UI_SKINS.some(x => x.id === v) ? v : "original";
  } catch { return "original"; }
}
function readSavedMode() {
  try {
    const v = localStorage.getItem(UI_MODE_STORAGE);
    return v === "light" || v === "dark" ? v : "system";
  } catch { return "system"; }
}
function readSavedNav() {
  try {
    const v = localStorage.getItem(UI_NAV_STORAGE);
    return NAV_LAYOUTS.some(x => x.id === v) ? v : "grouped";
  } catch { return "grouped"; }
}
function applyAppearanceToDom(skin, mode, nav, railExpanded) {
  if (typeof document === "undefined") return;
  const r = document.documentElement;
  r.dataset.skin = skin;
  r.dataset.mode = mode;
  r.dataset.nav = nav;
  r.dataset.railExpanded = railExpanded ? "true" : "false";
  const cs = skin === "terminal" ? "dark" : (mode === "light" || mode === "dark" ? mode : "light dark");
  const mc = document.querySelector('meta[name="color-scheme"]');
  if (mc) mc.content = cs;
  const skinMeta = UI_SKINS.find(x => x.id === skin) || UI_SKINS[0];
  const prefersDark = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = skin === "terminal" || mode === "dark" || (mode === "system" && prefersDark);
  const tc = document.querySelector('meta[name="theme-color"]');
  if (tc) tc.content = isDark ? skinMeta.darkBar : skinMeta.lightBar;
}
function PaletteIcon({ size = 15 }) {
  return s.jsxs("svg", {
    xmlns: "http://www.w3.org/2000/svg", width: size, height: size, viewBox: "0 0 24 24",
    fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true",
    children: [
      s.jsx("circle", { cx: "13.5", cy: "6.5", r: ".5", fill: "currentColor" }),
      s.jsx("circle", { cx: "17.5", cy: "10.5", r: ".5", fill: "currentColor" }),
      s.jsx("circle", { cx: "8.5", cy: "7.5", r: ".5", fill: "currentColor" }),
      s.jsx("circle", { cx: "6.5", cy: "12.5", r: ".5", fill: "currentColor" }),
      s.jsx("path", { d: "M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" })
    ]
  });
}

const sy=L.createContext(null);
function Vp({children:o}) {
  const[y, f]=L.useState(()=>qp()), [r, S]=L.useState(!1), [T, B]=L.useState(null), [A, rawSetLeague]=L.useState(()=>Up()), skipNextSyncRef=L.useRef(!0), lastAutoCheckRef=L.useRef(0), _=L.useCallback(upd=> {
    rawSetLeague(prev=> {
      const next=typeof upd=="function"?upd(prev):upd;
      return next===prev?prev:{...next,updatedAt:new Date().toISOString()}
    })
  }, []), [g, d]=L.useState(()=>Lp()), [h, p]=L.useState(!1), [w, H]=L.useState(()=>Op()), [syncStatus, setSyncStatus]=L.useState(()=>Op()?"synced":"idle"), [U, j]=L.useState(null), [O, J]=L.useState(null), [weekSchedule, setWeekSchedule]=L.useState(null), [ue, G]=L.useState(!1), [z, X]=L.useState("dashboard"), [rosterSubDefault, setRosterSubDefault]=L.useState("manage"), [statMode, setStatMode]=L.useState("proj2027"), [ee, he]=L.useState(null), [be, xe]=L.useState(!1), [isArchiveModalOpen, setArchiveModalOpen]=L.useState(!1), [Be, oe]=L.useState(null), ge=L.useRef(null), V=L.useRef(A), gRef=L.useRef(g);
  V.current=A;
  gRef.current=g;
  const [fpMarketOverride, setFpMarketOverride]=L.useState(()=>loadFpMarketCache());
  const [uiSkin, setUiSkinState]=L.useState(()=>readSavedSkin());
  const [uiMode, setUiModeState]=L.useState(()=>readSavedMode());
  const [navLayout, setNavLayoutState]=L.useState(()=>readSavedNav());
  const [railExpanded, setRailExpanded]=L.useState(!1);
  const [isAppearanceOpen, setAppearanceOpen]=L.useState(!1);
  const [osPrefersDark, setOsPrefersDark]=L.useState(()=>typeof window<"u"&&window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)").matches:!0);
  const setUiSkin=L.useCallback(nextSkin=> {
    const valid=UI_SKINS.some(x=>x.id===nextSkin)?nextSkin:"original";
    setUiSkinState(valid);
    try { localStorage.setItem(UI_SKIN_STORAGE, valid); } catch {}
  }, []);
  const setUiMode=L.useCallback(nextMode=> {
    const valid=nextMode==="light"||nextMode==="dark"?nextMode:"system";
    setUiModeState(valid);
    try {
      if(valid==="system")localStorage.removeItem(UI_MODE_STORAGE);
      else localStorage.setItem(UI_MODE_STORAGE, valid);
    } catch {}
  }, []);
  const setNavLayout=L.useCallback(nextNav=> {
    const valid=NAV_LAYOUTS.some(x=>x.id===nextNav)?nextNav:"grouped";
    setNavLayoutState(valid);
    if(valid!=="rail")setRailExpanded(!1);
    try { localStorage.setItem(UI_NAV_STORAGE, valid); } catch {}
  }, []);
  L.useEffect(()=> {
    applyAppearanceToDom(uiSkin, uiMode, navLayout, railExpanded);
  }, [uiSkin, uiMode, navLayout, railExpanded, osPrefersDark]);
  L.useEffect(()=> {
    if(typeof window==="undefined")return;
    const mq=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null;
    const onMq=e=>setOsPrefersDark(!!e.matches);
    if(mq?.addEventListener)mq.addEventListener("change", onMq);
    const onStorage=e=> {
      if(e.key===UI_SKIN_STORAGE)setUiSkinState(readSavedSkin());
      if(e.key===UI_MODE_STORAGE)setUiModeState(readSavedMode());
      if(e.key===UI_NAV_STORAGE)setNavLayoutState(readSavedNav());
    };
    window.addEventListener("storage", onStorage);
    return()=> {
      if(mq?.removeEventListener)mq.removeEventListener("change", onMq);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const effectiveMarketData=L.useMemo(()=>{
    const base=y?.marketData||null;
    if(!fpMarketOverride)return base;
    if(!base)return fpMarketOverride;
    const baseTs=base.fetchedAt?Date.parse(base.fetchedAt):0;
    const ovTs=fpMarketOverride.fetchedAt?Date.parse(fpMarketOverride.fetchedAt):0;
    return ovTs>=baseTs?{ ...base, ...fpMarketOverride, fangraphs:base.fangraphs||fpMarketOverride.fangraphs||{}, fgSystem:base.fgSystem||fpMarketOverride.fgSystem||null }:base;
  }, [y?.marketData, fpMarketOverride]);
  const ye=L.useMemo(()=>Mp(A.enabledCategoryKeys), [A.enabledCategoryKeys]), te=L.useMemo(()=>enrichMlbWithProspectsAndDynasty(y?.players??[], ye, statMode, A.yahooPositions, effectiveMarketData, A.customEcr), [y, ye, statMode, A.yahooPositions, effectiveMarketData, A.customEcr]), ie=L.useMemo(()=>new Map(te.map(F=>[F.id, F])), [te]), Se=L.useMemo(()=>A.teams.find(F=>F.isUser)??A.teams[0], [A.teams]), tt=L.useMemo(()=>zp(te, ye), [te, ye]), Q=L.useMemo(()=>no(A.teams, ie, ye, tt), [A.teams, ie, ye, tt]), re=L.useMemo(()=> {
    const F=A.teams.filter(K=>K.id!==Se.id);
    return F.find(K=>K.id===A.activeMatchup.opponentTeamId)??F[0]??null
  }, [A.teams, A.activeMatchup.opponentTeamId, Se.id]);
  const fantasySchedule=L.useMemo(()=>getUpcomingFantasySchedule(A.season, A.weekDateOverrides), [A.season, A.weekDateOverrides]);
  const selectedWeek=L.useMemo(()=> {
    const up=fantasySchedule.upcomingWeeks;
    return up.find(wk=>wk.weekNum===Number(A.activeMatchup.weekNum))||up[0];
  }, [fantasySchedule, A.activeMatchup.weekNum]);
  const v=L.useMemo(()=>re&&selectedWeek?predictWeeklyMatchup(Se, re, ie, ye, tt, weekSchedule, selectedWeek):null, [Se, re, ie, ye, tt, weekSchedule, selectedWeek]);
  L.useEffect(()=> {
    if(!selectedWeek)return;
    let active=!0;
    G(!0);
    fetchUpcomingMlbSchedule(selectedWeek.startDate, selectedWeek.endDate).then(sched=> {
      if(active){setWeekSchedule(sched);G(!1)}
    }).catch(()=>{if(active)G(!1)});
    return()=>{active=!1};
  }, [selectedWeek?.startDate, selectedWeek?.endDate]);
  const runAutoSyncNow = L.useCallback((reason = "auto") => {
    const cfg = gRef.current;
    if (!cfg.autoSync || !cfg.clientId) return Promise.resolve();
    setSyncStatus("syncing");
    return smartSyncDrive(cfg, V.current, !1)
    .then((res) => {
      H(!0);
      setSyncStatus("synced");
      if (res.action === "pulled" && res.state) {
        skipNextSyncRef.current = !0;
        rawSetLeague(res.state);
        Hp(res.state);
        j(`Auto-synced newer data from Google Drive (${new Date(res.remoteUpdatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}).`);
      } else if (res.action === "pushed" && reason === "load") {
        j("Auto-synced your latest changes to Google Drive.");
      }
      d((K) => {
        const le = {
          ...K, fileId: res.fileId || K.fileId, loginHint: res.loginHint || K.loginHint || "", lastSyncedAt: res.syncedAt
        };
        Gh(le);
        return le;
      });
    })
    .catch(() => {
      setSyncStatus(reason === "edit" ? "pending" : Op() ? "synced" : "pending");
    });
  }, []);
  L.useEffect(() => {
    Hp(A);
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = !1;
      return;
    }
    if (g.autoSync && g.clientId) {
      setSyncStatus("pending");
      ge.current && window.clearTimeout(ge.current);
      ge.current = window.setTimeout(() => {
        ge.current = null;
        void runAutoSyncNow("edit");
      }, 1200);
    }
  }, [A, g.autoSync, g.clientId, runAutoSyncNow]);
  L.useEffect(() => {
    const checkOnOpenOrFocus = () => {
      const cfg = gRef.current;
      if (!cfg.autoSync || !cfg.clientId) return;
      if (Date.now() - lastAutoCheckRef.current < 20000) return;
      lastAutoCheckRef.current = Date.now();
      void runAutoSyncNow("load");
    };
    checkOnOpenOrFocus();
    const onVis = () => {
      if (document.visibilityState === "visible") {
        checkOnOpenOrFocus();
      } else if (ge.current) {
        window.clearTimeout(ge.current);
        ge.current = null;
        void runAutoSyncNow("edit");
      }
    };
    const onPageHide = () => {
      if (ge.current) {
        window.clearTimeout(ge.current);
        ge.current = null;
        void runAutoSyncNow("edit");
      }
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", checkOnOpenOrFocus);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", checkOnOpenOrFocus);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [g.clientId, g.autoSync, runAutoSyncNow]);
  const [pwaPrompt, setPwaPrompt]=L.useState(null);
  const [isStandalonePwa, setIsStandalonePwa]=L.useState(()=>typeof window!=="undefined"&&!!(window.matchMedia?.("(display-mode: standalone)")?.matches||window.navigator?.standalone));
  L.useEffect(()=>{
    if(typeof window==="undefined")return;
    if("serviceWorker"in navigator) {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(()=>{});
    }
    const onBeforeInstall=e=>{
      e.preventDefault();
      setPwaPrompt(e);
    };
    const onInstalled=()=>{
      setPwaPrompt(null);
      setIsStandalonePwa(!0);
      j("RosterIQ installed as an app!");
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return ()=>{
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  const installPwa=L.useCallback(async ()=>{
    if(!pwaPrompt)return;
    try {
      await pwaPrompt.prompt();
      const choice=await pwaPrompt.userChoice;
      if(choice?.outcome==="accepted") {
        setPwaPrompt(null);
        setIsStandalonePwa(!0);
      }
    } catch {}
  }, [pwaPrompt]);
  const [fpApiBusy, setFpApiBusy]=L.useState(!1);
  const fpApiKey=(A.fantasyProsApiKey||loadFpApiKey()||"").trim();
  const fpProxyUrl=(A.fantasyProsProxyUrl||loadFpProxyUrl()||"").trim();
  L.useEffect(()=>{if(A.fantasyProsApiKey)saveFpApiKey(A.fantasyProsApiKey)}, [A.fantasyProsApiKey]);
  L.useEffect(()=>{if(A.fantasyProsProxyUrl)saveFpProxyUrl(A.fantasyProsProxyUrl)}, [A.fantasyProsProxyUrl]);
  const Z=L.useCallback(async F=> {
    S(!0), B(null);
    try {
      const activeKey=(V.current?.fantasyProsApiKey||loadFpApiKey()||"").trim();
      const K=await xp(F, activeKey);
      f(K), Yp(K), rawSetLeague(le=>le.season===K.season?le:{...le,season:K.season});
      const fpCnt=K.marketData?.ecr?Object.keys(K.marketData.ecr).filter(k=>!k.startsWith("mlbam:")).length:0;
      const fpProjCnt=K.marketData?.fpProjections?Object.keys(K.marketData.fpProjections).length:0;
      const fgCnt=K.marketData?.fangraphs?Object.keys(K.marketData.fangraphs).length:0;
      const fpLabel=K.marketData?.sourceMode==="fantasypros-api"?"FantasyPros API v2":"FantasyPros Live ECR";
      j(`Loaded live ${K.season} MLB stats (${K.players.length.toLocaleString()} players)${fpCnt>0?` + ${fpLabel} (${fpCnt})`:""}${fpProjCnt>0?` + FP Projections (${fpProjCnt})`:fgCnt>0?` + FanGraphs ${K.marketData.fgSystem||""} projections`:""}.`);
      if(K.marketWarning&&fpCnt===0)J(K.marketWarning);
    }catch(K){B(K instanceof Error?K.message:"Failed to fetch live MLB stats.")}finally{S(!1)}
  }, []);
  const syncFantasyProsApi=L.useCallback(async (rawKey, rawProxy)=> {
    const clean=saveFpApiKey(rawKey);
    const cleanProxy=rawProxy!==void 0?saveFpProxyUrl(rawProxy):loadFpProxyUrl();
    _(K=>({...K,fantasyProsApiKey:clean,fantasyProsProxyUrl:cleanProxy}));
    if(!clean)return { ok:!1, error:"FantasyPros API key cleared.", diagnostics:[] };
    setFpApiBusy(!0);
    try {
      const res=await fetchFantasyProsApiData(clean, void 0, cleanProxy);
      if(res.ok&&res.marketData) {
        setFpMarketOverride(res.marketData);
        f(prev=>{
          if(!prev)return prev;
          const mergedMarket={
            ...res.marketData,
            adp:Object.keys(res.marketData.adp||{}).length>0?res.marketData.adp:(prev.marketData?.adp||{}),
            dynastyEcr:Object.keys(res.marketData.dynastyEcr||{}).length>0?res.marketData.dynastyEcr:(prev.marketData?.dynastyEcr||{}),
            fangraphs:prev.marketData?.fangraphs||{},
            fgSystem:prev.marketData?.fgSystem||null
          };
          const nextSources=[
            `MLB ${prev.season} Stats`,
            `FantasyPros API v2 (${res.counts.ecr})`,
            res.counts.adp>0||Object.keys(mergedMarket.adp||{}).length>0?"FantasyPros Live ADP":null,
            res.counts.dynastyEcr>0?"FantasyPros Dynasty":null,
            res.counts.projections>0?"FantasyPros Projections":(Object.keys(mergedMarket.fangraphs||{}).length>0?`FanGraphs ${mergedMarket.fgSystem||"Live"} Proj`:null),
            "MLB Fielding (Yahoo Pos)",
            "Prospects Pipeline"
          ].filter(Boolean);
          const nextDb={ ...prev, appVersion:APP_VERSION, fetchedAt:new Date().toISOString(), sources:nextSources, marketData:mergedMarket };
          Yp(nextDb);
          return nextDb;
        });
        j(`Synced FantasyPros API v2 (${res.seasonUsed}): ${res.counts.ecr} ECR${res.counts.adp?` • ${res.counts.adp} ADP`:""}${res.counts.dynastyEcr?` • ${res.counts.dynastyEcr} Dynasty`:""}${res.counts.projections?` • ${res.counts.projections} Proj`:""}!`);
      }
      return res;
    } finally {
      setFpApiBusy(!1);
    }
  }, []);
  const clearFantasyProsApiKey=L.useCallback(()=>{
    saveFpApiKey("");
    saveFpProxyUrl("");
    saveFpMarketCache(null);
    setFpMarketOverride(null);
    _(K=>{const nx={...K};delete nx.fantasyProsApiKey;delete nx.fantasyProsProxyUrl;return nx});
    j("Cleared FantasyPros API key.");
  }, []);
  L.useEffect(()=> {
    let sess=!1;
    try{sess=sessionStorage.getItem("rosteriq_session_synced")===APP_VERSION}catch{}
    if(!y||!sess||y.appVersion!==APP_VERSION||!Array.isArray(y.sources)||Date.now()-new Date(y.fetchedAt).getTime()>72e5) {
      try{sessionStorage.setItem("rosteriq_session_synced",APP_VERSION)}catch{}Z()
    }
  }, []);
  const ce=L.useCallback(async F=> {
    const target=F||selectedWeek;
    if(!target?.startDate||!target?.endDate)return;
    G(!0);
    try {
      const sched=await fetchUpcomingMlbSchedule(target.startDate, target.endDate);
      setWeekSchedule(sched);
      j(sched.isLiveSchedule?`Synced official MLB schedule for ${target.label} (${sched.totalGames} MLB games scheduled).`:`Using projected MLB daily schedule for ${target.label} (${target.startDate} to ${target.endDate}).`);
    }catch(le){J(le instanceof Error?le.message:"Could not fetch upcoming MLB schedule.")}finally{G(!1)}
  }, [selectedWeek]), setWeekDates=L.useCallback((seasonYr, weekNum, startDate, endDate)=> {
    _(K=> {
      const syKey=String(seasonYr);
      const curSeasonOv={...(K.weekDateOverrides?.[syKey]||{})};
      curSeasonOv[String(weekNum)]={startDate,endDate};
      return {
        ...K,
        weekDateOverrides:{...(K.weekDateOverrides||{}),[syKey]:curSeasonOv},
        activeMatchup:{...K.activeMatchup,weekNum,startDate,endDate}
      };
    });
  }, []), resetWeekDates=L.useCallback((seasonYr, weekNum)=> {
    _(K=> {
      const syKey=String(seasonYr);
      const curSeasonOv={...(K.weekDateOverrides?.[syKey]||{})};
      delete curSeasonOv[String(weekNum)];
      return {
        ...K,
        weekDateOverrides:{...(K.weekDateOverrides||{}),[syKey]:curSeasonOv}
      };
    });
  }, []), ae=L.useCallback(F=>{d(F),Gh(F)}, []), Ee=L.useCallback(async(F=!0, q=null)=> {
    const cfg=q||g;
    if(!cfg.clientId) {
      xe(!0);
      return
    }
    p(!0), J(null);
    try {
      const K=await Yh(cfg, V.current, F);
      H(!0);
      const le={...cfg,fileId:K.fileId,lastSyncedAt:K.syncedAt};
      ae(le), j(`Saved league, rosters, keepers & notes to Google Drive (${cfg.fileName}).`)
    }catch(K){J(K instanceof Error?K.message:"Google Drive save failed.")}finally{p(!1)}
  }, [g, ae]), P=L.useCallback(async(F=!0, q=null)=> {
    const cfg=q||g;
    if(!cfg.clientId) {
      xe(!0);
      return
    }
    p(!0), J(null);
    try {
      const K=await Bp(cfg, F);
      if(H(!0), K.state) {
        skipNextSyncRef.current=!0;
        rawSetLeague(K.state);
        Hp(K.state);
        const le={...cfg,fileId:K.fileId||cfg.fileId,lastSyncedAt:new Date().toISOString()};
        ae(le), j(`Loaded your MLB league from Google Drive (${K.state.teams.length} teams).`)
      }else j('Connected to Google Drive, but no saved league file exists yet. Click "Save to Google Drive" first.')
    }catch(K){J(K instanceof Error?K.message:"Google Drive load failed.")}finally{p(!1)}
  }, [g, ae]), syncSmartDrive=L.useCallback(async(F=!0, q=null)=> {
    const cfg=q||g;
    if(!cfg.clientId) {
      xe(!0);
      return
    }
    p(!0), J(null), setSyncStatus("syncing");
    try {
      const res=await smartSyncDrive(cfg, V.current, F);
      H(!0), setSyncStatus("synced");
      if(res.action==="pulled"&&res.state) {
        skipNextSyncRef.current=!0;
        rawSetLeague(res.state);
        Hp(res.state);
        j(`Pulled newer league data from Google Drive (${new Date(res.remoteUpdatedAt).toLocaleString()}).`);
      }else if(res.action==="pushed") {
        j(`Pushed your newer changes to Google Drive (${cfg.fileName}).`);
      }else {
        j("Already up to date with Google Drive.");
      }
      const le= {
        ...cfg, fileId:res.fileId||cfg.fileId, loginHint:res.loginHint||cfg.loginHint||"", lastSyncedAt:res.syncedAt
      };
      ae(le);
    }catch(K) {
      setSyncStatus("error");
      J(K instanceof Error?K.message:"Google Drive sync failed.");
    }finally {
      p(!1);
    }
  }, [g, ae]), je=L.useCallback(()=>{Rp(),H(!1),setSyncStatus("idle"),j("Signed out of Google Drive on this device.")}, []), I=L.useCallback(F=> {
    _(K=>({...K,...F}))
  }, []), fe=L.useCallback(F=> {
    _(K=>({
      ...K, activeMatchup:{...K.activeMatchup,...F}
    }))
  }, []), ht=L.useCallback((F, K="")=> {
    const le= {
      id:`team-${Date.now()}-${Math.random().toString(36).slice(2,6)}`, name:F.trim()||"New Team", manager:K.trim()||F.trim()||"Manager", isUser:!1, wins:0, losses:0, ties:0, faabRemaining:100, waiverPriority:1, roster:[]
    };
    return _(me=>({...me,teams:[...me.teams,le]})), le
  }, []), Yt=L.useCallback((F, K, le)=> {
    _(me=>({
      ...me, teams:me.teams.map(Me=>Me.id===F?{...Me,name:K.trim()||Me.name,manager:le!==void 0?le.trim():Me.manager}:Me)
    }))
  }, []), Ct=L.useCallback((F, K)=> {
    _(le=>({
      ...le, teams:le.teams.map(me=>me.id===F?{...me,...K}:me)
    }))
  }, []), ft=L.useCallback(F=> {
    _(K=>({
      ...K, teams:K.teams.map(le=>({...le,isUser:le.id===F}))
    }))
  }, []), nt=L.useCallback(F=> {
    _(K=> {
      const le=K.teams.filter(me=>me.id!==F);
      return le.length===0?K:(le.some(me=>me.isUser)||(le[0].isUser=!0), {...K,teams:le})
    })
  }, []), Le=L.useCallback((F, K, le)=> {
    _(me=> {
      let Me;
      const it=me.teams.map(Ve=> {
        const Qe=Ve.roster.find(Et=>Et.playerId===F);
        return Qe&&(Me=Qe), {...Ve,roster:Ve.roster.filter(Et=>Et.playerId!==F)}
      });
      if(!K)return{...me,teams:it};
      const Ge= {
        ...Me??{playerId:F}, ...le??{}, playerId:F
      };
      return {
        ...me, teams:it.map(Ve=>Ve.id===K?{...Ve,roster:[...Ve.roster,Ge]}:Ve)
      }
    })
  }, []), Rt=L.useCallback((F, K, le=!1)=> {
    _(me=> {
      const Me=me.teams.map(Ge=>({...Ge,roster:[...Ge.roster]})), it=Ge=> {
        if(!Ge)return Me.find(Hn=>Hn.id===K)??Me[0];
        const Ve=Ge.trim().toLowerCase(), Qe=Me.find(Hn=>Hn.name.trim().toLowerCase()===Ve);
        if(Qe)return Qe;
        const Et= {
          id:`team-${Date.now()}-${Math.random().toString(36).slice(2,6)}`, name:Ge.trim(), manager:Ge.trim(), isUser:!1, wins:0, losses:0, ties:0, faabRemaining:100, waiverPriority:Me.length+1, roster:[]
        };
        return Me.push(Et), Et
      };
      if(le) {
        const Ge=new Set;
        for(const Ve of F)Ge.add(it(Ve.teamName).id);
        for(const Ve of Me)Ge.has(Ve.id)&&(Ve.roster=[])
      }
      for(const Ge of F) {
        const Ve=it(Ge.teamName);
        for(const Qe of Me)Qe.roster=Qe.roster.filter(Et=>Et.playerId!==Ge.playerId);
        Ve.roster.push({
          playerId:Ge.playerId, slot:Ge.slot, draftRound:Ge.draftRound, auctionSalary:Ge.auctionSalary, yearsKept:Ge.yearsKept??0
        })
      }
      return{...me,teams:Me}
    }), j(`Imported ${F.length} MLB player${F.length===1?"":"s"} into your league!`)
  }, []), ml=L.useCallback((F, K)=> {
    _(Me=> {
      const it=(Me.teams.find(Ge=>Ge.isUser)??Me.teams[0]).id;
      return {
        ...Me, teams:Me.teams.map(Ge=> {
          let Ve=Ge.roster.filter(Qe=>Qe.playerId!==F);
          return Ge.id===it&&(K&&(Ve=Ve.filter(Qe=>Qe.playerId!==K)), Ve=[...Ve, {playerId:F,yearsKept:0}]), {...Ge,roster:Ve}
        })
      }
    });
    const le=ie.get(F)?.name||"Player", me=K?ie.get(K)?.name:void 0;
    j(me?`Added ${le} and dropped ${me} to Free Agents.`:`Added ${le} to your roster.`)
  }, [ie]), Gt=L.useCallback((F, K, le)=> {
    _(me=> {
      const Me=me.teams.find(Qe=>Qe.isUser)??me.teams[0], it=me.teams.find(Qe=>Qe.id===F);
      if(!it)return me;
      const Ge=Me.roster.filter(Qe=>K.includes(Qe.playerId)), Ve=it.roster.filter(Qe=>le.includes(Qe.playerId));
      return {
        ...me, teams:me.teams.map(Qe=>Qe.id===Me.id?{...Qe,roster:[...Qe.roster.filter(Et=>!K.includes(Et.playerId)),...Ve]}:Qe.id===it.id?{...Qe,roster:[...Qe.roster.filter(Et=>!le.includes(Et.playerId)),...Ge]}:Qe)
      }
    }), j("Trade executed — players shifted between rosters!")
  }, []), R=L.useCallback(F=> {
    _(K=>({...K,keeperRules:F}))
  }, []), pe=L.useCallback((F, K, le)=> {
    _(me=> {
      const nextTeams=me.teams.map(Me=>Me.id===F? {
        ...Me, roster:Me.roster.map(it=>it.playerId===K?{...it,...le}:it)
      }:Me);
      let nextDp=me.draftPlan;
      if(nextDp&&(le.selectedKeeper===!1||le.isKeeper===!1)) {
        const hadManual=(nextDp.otherKeepers||[]).some(x=>x.playerId===K);
        if(hadManual)nextDp={...nextDp,otherKeepers:(nextDp.otherKeepers||[]).filter(x=>x.playerId!==K)};
      }
      if(nextDp&&(le.selectedKeeper===!0||le.isKeeper===!0)) {
        const teamObj=nextTeams.find(x=>x.id===F);
        if(teamObj&&!teamObj.isUser&&(nextDp.queueIds||[]).includes(K)) {
          nextDp={...nextDp,queueIds:(nextDp.queueIds||[]).filter(id=>id!==K)};
        }
      }
      return {...me,teams:nextTeams,draftPlan:nextDp};
    });
  }, []), qe=L.useCallback((F, targetTeamId=null)=> {
    const K=new Set(F);
    _(le=> {
      const me=targetTeamId||(le.teams.find(Me=>Me.isUser)??le.teams[0]).id;
      const targetTeam=le.teams.find(Me=>Me.id===me);
      let nextDp=le.draftPlan;
      if(nextDp&&targetTeam&&!targetTeam.isUser&&K.size>0) {
        nextDp={...nextDp,queueIds:(nextDp.queueIds||[]).filter(id=>!K.has(id))};
      }
      return {
        ...le,
        draftPlan:nextDp,
        teams:le.teams.map(Me=>Me.id===me? {
          ...Me, roster:Me.roster.map(it=>({...it,selectedKeeper:K.has(it.playerId),isKeeper:K.has(it.playerId)}))
        }:Me)
      };
    });
  }, []), He=L.useCallback(F=>A.playerNotes[String(F)], [A.playerNotes]), dt=L.useCallback((F, K, le)=> {
    _(me=> {
      const Me={...me.playerNotes};
      return!K.trim()&&le.length===0?delete Me[String(F.id)]:Me[String(F.id)]= {
        playerId:F.id, playerName:F.name, text:K.trim(), tags:le, updatedAt:new Date().toISOString()
      }, {...me,playerNotes:Me}
    })
  }, []), On=L.useCallback(F=> {
    _(K=> {
      const le={...K.playerNotes};
      return delete le[String(F)], {...K,playerNotes:le}
    })
  }, []), Li=L.useCallback((F, K)=> {
    if(!F.trim()&&!K.trim())return;
    const le= {
      id:`ln-${Date.now()}`, title:F.trim()||"Strategy Note", text:K.trim(), updatedAt:new Date().toISOString()
    };
    _(me=>({...me,leagueNotes:[le,...me.leagueNotes]}))
  }, []), hl=L.useCallback(F=> {
    _(K=>({...K,leagueNotes:K.leagueNotes.filter(le=>le.id!==F)}))
  }, []), Rn=L.useCallback(F=>A.watchlist.includes(F), [A.watchlist]), Bn=L.useCallback(F=> {
    _(K=>({
      ...K, watchlist:K.watchlist.includes(F)?K.watchlist.filter(le=>le!==F):[...K.watchlist, F]
    }))
  }, []), vu=L.useCallback(F=> {
    const K={...F,id:`tr-${Date.now()}`,createdAt:new Date().toISOString()};
    _(le=>({...le,savedTrades:[K,...le.savedTrades]}))
  }, []), qi=L.useCallback(F=> {
    _(K=>({...K,savedTrades:K.savedTrades.filter(le=>le.id!==F)}))
  }, []), clearAllPlayerNotes=L.useCallback(()=> {
    _(K=>({...K,playerNotes:{}}));
    j("Cleared all player scouting notes.");
  }, []), clearAllWatchlist=L.useCallback(()=> {
    _(K=>({...K,watchlist:[]}));
    j("Cleared your entire Watchlist.");
  }, []), clearAllLeagueNotes=L.useCallback(()=> {
    _(K=>({...K,leagueNotes:[]}));
    j("Cleared all league strategy notes.");
  }, []), clearAllNotesAndWatchlist=L.useCallback(()=> {
    _(K=>({...K,playerNotes:{},leagueNotes:[],watchlist:[]}));
    j("Cleared all notes, strategy notebook, and watchlist.");
  }, []), archiveAndRolloverSeason=L.useCallback(opts=> {
    const prevYr=V.current.season;
    const nextYr=Number(opts?.nextSeason)||(Number(prevYr)+1);
    _(K=>rolloverToNextSeason(K, opts));
    setArchiveModalOpen(!1);
    setRosterSubDefault("csv");
    X("roster");
    j(`Archived ${prevYr} season & started ${nextYr} season! Upload your new post-draft rosters below.`);
  }, []), restoreSeasonArchive=L.useCallback(archId=> {
    _(K=> {
      const arch=(K.seasonArchives||[]).find(x=>x.id===archId);
      if(!arch?.snapshot)return K;
      return {
        ...K,
        ...arch.snapshot,
        seasonArchives:K.seasonArchives
      };
    });
    setArchiveModalOpen(!1);
    j("Restored archived season snapshot.");
  }, []), deleteSeasonArchive=L.useCallback(archId=> {
    _(K=>({...K,seasonArchives:(K.seasonArchives||[]).filter(x=>x.id!==archId)}));
  }, []), wn=L.useCallback(F=>{_(F)}, []), Un=L.useCallback(()=>{j(null),J(null),B(null)}, []);
  return s.jsx(sy.Provider, {
    value: {
      mlbDb:y, mlbPlayers:te, playersById:ie, statMode, setStatMode, uiSkin, setUiSkin, uiMode, setUiMode, navLayout, setNavLayout, railExpanded, setRailExpanded, isAppearanceOpen, setAppearanceOpen, osPrefersDark, updateDraftPlan:F=>_(K=>({
        ...K, draftPlan:{...K.draftPlan,...(typeof F=="function"?F(K.draftPlan):F)}
      })), setPlayerPositions:(pid, posArr)=>_(K=> {
        const yp= {
          ...(K.yahooPositions||{})
        };
        if(!posArr||posArr.length===0)delete yp[pid];
        else yp[pid]=posArr;
        return{...K,yahooPositions:yp}
      }), bulkSetPlayerPositions:mapObj=>_(K=>({
        ...K, yahooPositions: {
          ...(K.yahooPositions||{}), ...mapObj
        }
      })), setCustomEcr:data=>_(K=>({...K,customEcr:data})), clearCustomEcr:()=>_(K=>{const nx={...K};delete nx.customEcr;return nx}), canInstallPwa:!!pwaPrompt&&!isStandalonePwa, installPwa, fpApiKey, fpProxyUrl, fpApiBusy, effectiveMarketData, syncFantasyProsApi, clearFantasyProsApiKey, isLoadingMlb:r, mlbError:T, refreshMlbStats:Z, league:A, userTeam:Se, enabledCategories:ye, playerEvals:tt, teamProfiles:Q, fantasySchedule, selectedWeek, setWeekDates, resetWeekDates, liveMatchup:v, isLoadingMatchupRange:ue, refreshMatchupRangeStats:ce, activeTab:z, setActiveTab:X, rosterSubDefault, setRosterSubDefault, inspectedPlayer:ee, setInspectedPlayer:he, isDriveModalOpen:be, setDriveModalOpen:xe, isArchiveModalOpen, setArchiveModalOpen, updateLeagueMeta:I, updateActiveMatchup:fe, addTeam:ht, renameTeam:Yt, updateTeamRecord:Ct, setUserTeamId:ft, deleteTeam:nt, assignPlayerToTeam:Le, bulkImportPlayers:Rt, swapWaiverPlayer:ml, executeTradeShift:Gt, updateKeeperRules:R, updateRosterEntryMeta:pe, applyKeeperSelectionIds:qe, getPlayerNote:He, upsertPlayerNote:dt, deletePlayerNote:On, clearAllPlayerNotes, addLeagueNote:Li, deleteLeagueNote:hl, clearAllLeagueNotes, isWatchlisted:Rn, toggleWatchlist:Bn, clearAllWatchlist, clearAllNotesAndWatchlist, archiveAndRolloverSeason, restoreSeasonArchive, deleteSeasonArchive, saveTradeScenario:vu, deleteTradeScenario:qi, replaceLeagueState:wn, driveConfig:g, updateDriveConfig:ae, isDriveBusy:h, driveSignedIn:w, syncStatus, notice:U, errorMsg:O, clearMessages:Un, syncSmartDrive, syncSaveToDrive:Ee, syncLoadFromDrive:P, disconnectDrive:je, pendingTradeDraft:Be, setPendingTradeDraft:oe
    }, children:o
  })
}
function zl() {
  const o=L.useContext(sy);
  if(!o)throw new Error("useApp must be used inside AppProvider");
  return o
}
function ecrChipText(p) {
  if (!p?.ecrRank) return "";
  return p.ecrSource === "Live MLB Model" ? `Est #${p.ecrRank}` : `ECR #${p.ecrRank}`;
}
const CF_WORKER_SNIPPET = `export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "x-api-key, accept", "Access-Control-Allow-Methods": "GET, OPTIONS" } });
    }
    const url = new URL(request.url);
    const upstream = "https://api.fantasypros.com" + url.pathname + url.search;
    const res = await fetch(upstream, { headers: { "x-api-key": request.headers.get("x-api-key") || "", "Accept": "application/json" } });
    const headers = new Headers(res.headers);
    headers.set("Access-Control-Allow-Origin", "*");
    return new Response(res.body, { status: res.status, headers });
  }
};`;
function FantasyProsApiKeyBox({ compact = !1 }) {
  const { fpApiKey, fpProxyUrl, fpApiBusy, effectiveMarketData, syncFantasyProsApi, clearFantasyProsApiKey } = zl();
  const [draft, setDraft] = L.useState(fpApiKey);
  const [proxyDraft, setProxyDraft] = L.useState(fpProxyUrl);
  const [showKey, setShowKey] = L.useState(!1);
  const [showAdv, setShowAdv] = L.useState(!!fpProxyUrl);
  const [copiedWorker, setCopiedWorker] = L.useState(!1);
  const [status, setStatus] = L.useState(null);
  L.useEffect(() => { setDraft(fpApiKey); }, [fpApiKey]);
  L.useEffect(() => { setProxyDraft(fpProxyUrl); }, [fpProxyUrl]);
  const liveEcrCount = effectiveMarketData?.ecr ? Object.keys(effectiveMarketData.ecr).filter(k => !k.startsWith("mlbam:")).length : 0;
  const isApiLive = effectiveMarketData?.sourceMode === "fantasypros-api" && liveEcrCount > 0;
  const handleSave = async () => {
    setStatus(null);
    const res = await syncFantasyProsApi(draft, proxyDraft);
    if (res?.ok) {
      setStatus({
        type: "ok",
        text: `Connected! Loaded ${res.counts.ecr} official FantasyPros ${res.seasonUsed} ECR${res.counts.adp ? `, ${res.counts.adp} ADP` : ""}${res.counts.dynastyEcr ? `, ${res.counts.dynastyEcr} Dynasty` : ""}${res.counts.projections ? `, & ${res.counts.projections} Projections` : ""}.`,
        diagnostics: res.diagnostics || []
      });
    } else if (res?.error) {
      if (res.isCorsBlocked) setShowAdv(!0);
      setStatus({
        type: res.isCorsBlocked ? "warn" : "err",
        isCorsBlocked: !!res.isCorsBlocked,
        text: res.error,
        diagnostics: res.diagnostics || []
      });
    }
  };
  return s.jsxs("div", {
    style: { display: "flex", flexDirection: "column", gap: "0.45rem", ...(compact ? {} : { padding: "0.65rem 0.75rem", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)" }) },
    children: [
      s.jsxs("div", {
        style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" },
        children: [
          s.jsxs("span", {
            style: { fontSize: "0.82rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: "0.4rem" },
            children: [
              "FantasyPros API Key (v2)",
              isApiLive
                ? s.jsxs("span", { className: "badge badge-green", children: ["API Active • ", liveEcrCount] })
                : fpApiKey
                  ? s.jsx("span", { className: "badge badge-sky", children: "Key Saved" })
                  : s.jsx("span", { className: "badge badge-neutral", children: "Optional" })
            ]
          }),
          s.jsxs("div", {
            style: { display: "inline-flex", alignItems: "center", gap: "0.6rem" },
            children: [
              s.jsx("button", {
                type: "button", className: "btn btn-ghost btn-sm", style: { minBlockSize: "auto", padding: "0.1rem 0.35rem", fontSize: "0.72rem" },
                onClick: () => setShowAdv(v => !v),
                children: showAdv ? "Hide CORS Setup" : "CORS Proxy"
              }),
              s.jsx("a", {
                href: "https://api.fantasypros.com/public/v2/docs", target: "_blank", rel: "noreferrer",
                style: { fontSize: "0.74rem", color: "var(--sky)", display: "inline-flex", alignItems: "center", gap: "0.2rem", textDecoration: "none" },
                children: [s.jsx(oy, { size: 12 }), " API Docs"]
              })
            ]
          })
        ]
      }),
      s.jsx("p", {
        className: "card-subtitle", style: { fontSize: "0.76rem" },
        children: "Uses official /mlb/players, /consensus-rankings (DRAFT, ADP, DYN), /projections (H/P), Yahoo eligibility, & /mlb/news via x-api-key. Stored privately in browser & Google Drive."
      }),
      s.jsxs("div", {
        style: { display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" },
        children: [
          s.jsx("input", {
            type: showKey ? "text" : "password",
            className: "input",
            style: { flex: "1 1 200px", fontFamily: "ui-monospace, SFMono-Regular, monospace", fontSize: "0.82rem" },
            placeholder: "Paste your FantasyPros x-api-key…",
            autoComplete: "off",
            spellCheck: !1,
            value: draft,
            onChange: e => setDraft(e.target.value),
            onBlur: () => { if (draft.trim()) saveFpApiKey(draft); }
          }),
          s.jsx("button", {
            type: "button", className: "btn btn-ghost btn-sm", onClick: () => setShowKey(v => !v),
            children: showKey ? "Hide" : "Show"
          }),
          s.jsx("button", {
            type: "button", className: "btn btn-primary btn-sm", disabled: fpApiBusy || !draft.trim(), onClick: handleSave,
            children: fpApiBusy ? "Syncing…" : "Save & Sync API"
          }),
          fpApiKey && s.jsx("button", {
            type: "button", className: "btn btn-ghost btn-sm text-rose", disabled: fpApiBusy,
            onClick: () => { clearFantasyProsApiKey(); setDraft(""); setProxyDraft(""); setStatus({ type: "ok", text: "API key removed.", diagnostics: [] }); },
            children: "Clear"
          })
        ]
      }),
      showAdv && s.jsxs("div", {
        style: { display: "flex", flexDirection: "column", gap: "0.4rem", padding: "0.55rem 0.65rem", background: "var(--surface-elev)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", fontSize: "0.75rem" },
        children: [
          s.jsx("strong", { children: "Why browser CORS happens & 2 zero-cost fixes:" }),
          s.jsxs("div", {
            className: "muted", style: { lineHeight: 1.45 },
            children: [
              s.jsx("strong", { children: "1) GitHub Pages Auto-Sync (Recommended, 0 code): " }),
              "In GitHub Repo → Settings → Secrets and variables → Actions → New secret named ",
              s.jsx("code", { children: "FANTASYPROS_API_KEY" }),
              ", then open the Actions tab and click Run workflow on ",
              s.jsx("code", { children: "Refresh Live FantasyPros & FanGraphs Data" }),
              ". GitHub fetches directly server-side every morning with zero CORS."
            ]
          }),
          s.jsxs("div", {
            className: "muted", style: { lineHeight: 1.45 },
            children: [
              s.jsx("strong", { children: "2) Instant Browser Sync (Optional Free Cloudflare Worker): " }),
              "Deploy a free 12-line Worker at workers.cloudflare.com and paste its URL below:"
            ]
          }),
          s.jsxs("div", {
            style: { display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" },
            children: [
              s.jsx("input", {
                type: "url",
                className: "input",
                style: { flex: "1 1 200px", fontFamily: "ui-monospace, SFMono-Regular, monospace", fontSize: "0.78rem" },
                placeholder: "https://your-fp-proxy.workers.dev",
                value: proxyDraft,
                onChange: e => setProxyDraft(e.target.value)
              }),
              s.jsx("button", {
                type: "button", className: "btn btn-secondary btn-sm",
                onClick: async () => {
                  try { await navigator.clipboard.writeText(CF_WORKER_SNIPPET); setCopiedWorker(!0); setTimeout(() => setCopiedWorker(!1), 2200); } catch {}
                },
                children: copiedWorker ? "Copied Worker ✓" : "Copy Worker Code"
              })
            ]
          })
        ]
      }),
      status && s.jsxs("div", {
        style: { display: "flex", flexDirection: "column", gap: "0.25rem" },
        children: [
          s.jsx("div", {
            className: `kpi-sub ${status.type === "ok" ? "text-green" : status.type === "err" ? "text-rose" : "text-amber"}`,
            style: { fontSize: "0.76rem", lineHeight: 1.4 },
            children: status.text
          }),
          status.diagnostics?.length > 0 && s.jsx("div", {
            className: "kpi-sub",
            style: { fontFamily: "ui-monospace, SFMono-Regular, monospace", fontSize: "0.69rem", opacity: 0.85, wordBreak: "break-word" },
            children: status.diagnostics.join("  |  ")
          })
        ]
      })
    ]
  });
}
function MobilePlayerChips({ player, evaluation, extraChips }) {
  if (!player) return null;
  const g = player.grades;
  return s.jsxs("div", {
    className: "filter-row m-player-chips",
    children: [
      s.jsx("span", { className: "badge badge-sky", children: player.positions.join(" / ") }),
      s.jsx("span", { className: "badge badge-neutral", children: player.proTeam }),
      player.age && s.jsxs("span", { className: "badge badge-neutral tabular", children: ["Age ", player.age] }),
      g && s.jsxs("span", { className: `badge ${scoreGradeChipClass(g.expectedScore)}`, children: ["Grade ", g.overallGrade] }),
      g && s.jsx("span", { className: `badge ${signalBadgeClass(g.signal)}`, children: g.signal }),
      player.ecrRank && s.jsx("span", { className: `badge ${player.ecrSource === "Live MLB Model" ? "badge-neutral" : "badge-sky"} tabular`, title: player.ecrSource || "ECR", children: ecrChipText(player) }),
      player.adp && s.jsxs("span", { className: "badge badge-neutral tabular", children: ["ADP ", player.adp] }),
      player.scarcityLabel && player.scarcityBonus > 0 && s.jsxs("span", {
        className: "badge badge-purple", children: [player.scarcityLabel, " (+", player.scarcityBonus, ")"]
      }),
      player.dynastyScore && s.jsxs("span", {
        className: "badge badge-amber tabular", children: ["Dynasty ", player.dynastyScore, "/100", player.dynastyRank ? ` (#${player.dynastyRank})` : ""]
      }),
      player.isProspect && s.jsxs("span", {
        className: "badge badge-purple", children: ["Prospect #", player.prospectRank, " • ", player.prospectFv, " FV", player.prospectEta ? ` • ETA ${player.prospectEta}` : ""]
      }),
      evaluation?.isHot && s.jsxs("span", {
        className: "badge badge-amber", children: [s.jsx(io, { size: 11 }), " Hot"]
      }),
      extraChips
    ]
  });
}
function KeeperCorePanel({keeperPlayers,enabledCats,playerEvals,title,teams,playersById,activeTeamId,otherKeepers}) {
  const ctx=zl();
  const leagueTeams=teams??ctx.league?.teams;
  const pMap=playersById??ctx.playersById;
  const extraKeepers=otherKeepers??ctx.league?.draftPlan?.otherKeepers;
  const targetTeamId=activeTeamId??ctx.userTeam?.id;
  const info=L.useMemo(()=>computeKeeperCoreAnalysis(
    keeperPlayers,
    enabledCats,
    playerEvals,
    leagueTeams&&pMap?{ teams:leagueTeams, playersById:pMap, activeTeamId:targetTeamId, otherKeepers:extraKeepers }:void 0
  ), [keeperPlayers, enabledCats, playerEvals, leagueTeams, pMap, targetTeamId, extraKeepers]);
  if(keeperPlayers.length===0)return null;
  const fmt=(c, v)=>c.isRate?(c.decimals===3?String(v.toFixed(3)).replace(/^0/, ""):v.toFixed(c.decimals??2)):Math.round(v).toLocaleString();
  const openPos=info.posCoverage.filter(x=>x.missing>0);
  const rankedMode=info.comparedTeamsCount>=2;
  return s.jsxs("section", {
    className:"card", children:[
    s.jsxs("div", {
      className:"card-header", children:[
      s.jsxs("div", {
        children:[
        s.jsxs("h2", {
          className:"card-title", style:{fontSize:"0.98rem"}, children:[s.jsx(gu, {size:16,className:"text-sky"}), title||`Keeper Core 2027 Projected Stats & Draft Needs (${keeperPlayers.length} Keepers)`]
        }),
        s.jsxs("p", {
          className:"card-subtitle", children:[
            info.hitterCount, " Hitters (", info.totalPa.toLocaleString(), " proj PA) • ",
            info.pitcherCount, " Pitchers (", info.totalIp, " proj IP)",
            rankedMode
              ? ` • Ranked vs ${info.comparedTeamsCount} teams' keepers`
              : " • Select keepers on other teams to rank against them"
          ]
        })]
      }),
      s.jsxs("div", {
        className:"filter-row", children:[
        info.strongCats.length>0&&s.jsxs("span", {
          className:"badge badge-green", children:["Strong: ", info.strongCats.map(x=>x.cat.key).join(", ")]
        }), info.weakCats.length>0&&s.jsxs("span", {
          className:"badge badge-rose", children:["Draft Needs: ", info.weakCats.map(x=>x.cat.key).join(", ")]
        })]
      })]
    }),
    s.jsxs("div", {
      style:{display:"flex",flexDirection:"column",gap:"0.4rem"}, children:[
      s.jsx("div", {className:"kpi-label",children:"Positional Needs After Keepers"}),
      s.jsx("div", {
        className:"filter-row", children:info.posCoverage.map(x=>s.jsxs("span", {
          className:`badge ${x.missing>0?(x.have===0?"badge-rose":"badge-amber"):"badge-green"} tabular`, children:[x.pos, ": ", x.have, "/", x.need, x.missing>0?` (Need ${x.missing})`:" ✓"]
        }, x.pos))
      }), openPos.length>0&&s.jsxs("div", {
        className:"kpi-sub", children:["Priority positions to target in 2027 draft: ",
        s.jsx("strong", {children:openPos.map(x=>`${x.pos} (${x.missing})`).join(", ")})]
      })]
    }),
    s.jsxs("div", {
      style:{display:"flex",flexDirection:"column",gap:"0.4rem"}, children:[
      s.jsx("div", {
        className:"kpi-label", children:rankedMode
          ? `Combined 2027 Projected Keeper Stats — Ranked vs ${info.comparedTeamsCount} Teams' Keepers (Green = Strong • Red = Weak / Need)`
          : "Combined 2027 Projected Keeper Stats (Select Other Teams' Keepers to Rank)"
      }),
      s.jsx("div", {
        className:"category-board", children:info.catAnalysis.map(x=>{
          const rankLabel=x.rank!==null?`${x.isTied?"T":""}#${x.rank}/${x.rankTotal}`:null;
          const rankTip=x.rank!==null
            ? `${x.cat.key}: ${fmt(x.cat, x.value)} — Rank ${x.isTied?"T":""}#${x.rank} of ${x.rankTotal} teams with keepers${x.leagueAvg!==null?` • Keepers Avg: ${fmt(x.cat, x.leagueAvg)}`:""}${x.leaderVal!==null?` • Leader: ${fmt(x.cat, x.leaderVal)}`:""}`
            : `${x.cat.key}: ${fmt(x.cat, x.value)} — Select keepers for at least 1 other team to compare`;
          return s.jsxs("div", {
            className:`cat-tile ${x.status==="Strong"?"win":x.status==="Weak"?"loss":""}`, title:rankTip, children:[
            s.jsxs("div", {
              className:"cat-tile-top", children:[
              s.jsx("span", {children:x.cat.key}),
              s.jsx("span", {
                className:x.status==="Strong"?"text-green":x.status==="Weak"?"text-rose":"muted", children:x.status==="Weak"?"Need":x.status
              })]
            }),
            s.jsxs("div", {
              className:"cat-tile-scores tabular", children:[
                s.jsx("span", {children:fmt(x.cat,x.value)}),
                rankLabel&&s.jsx("span", {
                  className:`cat-rank-pill ${x.status==="Strong"?"rank-strong":x.status==="Weak"?"rank-weak":"rank-mid"}`,
                  children:rankLabel
                })
              ]
            }),
            s.jsx("div", {
              className:"strength-bar-track", children:s.jsx("div", {
                className:"strength-bar-fill", style: {
                  inlineSize:`${x.rankPct}%`, background:x.status==="Strong"?"var(--accent)":x.status==="Weak"?"var(--rose)":"var(--sky)"
                }
              })
            })]
          }, x.cat.key);
        })
      })]
    })]
  });
}
function useTableSort(defaultKey, defaultDir = "desc") {
  const [sort, setSort] = L.useState({ key: defaultKey, dir: defaultDir });
  const toggleSort = L.useCallback((key, defaultAsc = !1) => {
    setSort((prev) => {
      if (prev.key === key) {
        return { key, dir: prev.dir === "asc" ? "desc" : "asc" };
      }
      return { key, dir: defaultAsc ? "asc" : "desc" };
    });
  }, []);
  return [sort, toggleSort];
}

function SortableTh({ label, sortKey, sortState, onSort, defaultAsc = !1 }) {
  const active = sortState.key === sortKey;
  return s.jsx("th", {
    "aria-sort": active ? (sortState.dir === "asc" ? "ascending" : "descending") : "none",
    children: s.jsxs("button", {
      type: "button",
      className: `th-sort-btn ${active ? "active" : ""}`,
      onClick: () => onSort(sortKey, defaultAsc),
      children: [
        label,
        active
          ? s.jsx("span", { style: { fontSize: "0.7rem" }, children: sortState.dir === "asc" ? "▲" : "▼" })
          : s.jsx("span", { style: { fontSize: "0.65rem", opacity: 0.35 }, children: "⇅" })
      ]
    })
  });
}

function parseInlineStatQuery(raw) {
  const m = String(raw || "").trim().match(/^([A-Za-z]+)\s*(>=|<=|>|<|=)\s*(\d*\.?\d+)$/);
  if (!m) return null;
  const key = m[1].toUpperCase();
  const cat = eo.find((c) => c.key.toUpperCase() === key);
  if (!cat) return null;
  return { key: cat.key, op: m[2], val: Number(m[3]) };
}

function matchesStatThreshold(player, statKey, op, valStr) {
  if (!statKey || valStr === "" || valStr === null || valStr === undefined) return !0;
  const num = Number(valStr);
  if (!Number.isFinite(num)) return !0;
  const v = player?.stats?.[statKey];
  if (v === undefined || v === null) return !1;
  const cat = eo.find((c) => c.key === statKey);
  if (cat?.isRate && v <= 0) return !1;
  if (op === ">=") return v >= num;
  if (op === ">") return v > num;
  if (op === "<=") return v <= num;
  if (op === "<") return v < num;
  return Math.abs(v - num) < 0.001;
}

function compareByStat(a, b, statKey, dir = "desc") {
  const cat = eo.find((c) => c.key === statKey);
  const va = a?.stats?.[statKey];
  const vb = b?.stats?.[statKey];
  const aValid = va !== undefined && (!cat?.isRate || va > 0);
  const bValid = vb !== undefined && (!cat?.isRate || vb > 0);
  if (!aValid && !bValid) return 0;
  if (!aValid) return 1;
  if (!bValid) return -1;
  return dir === "asc" ? va - vb : vb - va;
}

function formatRosterAsText(team, players) {
  const hitters = players.filter((p) => p.isHitter && !(p.isPitcher && !p.isHitter));
  const pitchers = players.filter((p) => p.isPitcher && !p.isHitter);
  const fmtPlayer = (p) => `- ${p.name} (${p.positions.join("/")}, ${p.proTeam})`;
  const parts = [`${team.name} Roster (${players.length} players)`];
  if (hitters.length > 0) {
    parts.push("", `HITTERS (${hitters.length})`, ...hitters.map(fmtPlayer));
  }
  if (pitchers.length > 0) {
    parts.push("", `PITCHERS (${pitchers.length})`, ...pitchers.map(fmtPlayer));
  }
  return parts.join("\n");
}

function useIsMobile(maxWidth = 767) {
  const getMatch = () => typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(`(max-width: ${maxWidth}px)`).matches
    : !1;
  const [isMob, setIsMob] = L.useState(getMatch);
  L.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(`(max-width: ${maxWidth}px)`);
    const onChange = (e) => setIsMob(e.matches);
    setIsMob(mq.matches);
    mq.addEventListener ? mq.addEventListener("change", onChange) : mq.addListener(onChange);
    return () => {
      mq.removeEventListener ? mq.removeEventListener("change", onChange) : mq.removeListener(onChange);
    };
  }, [maxWidth]);
  return isMob;
}

function MobileSheet({ open, onClose, title, subtitle, className = "", children }) {
  if (!open) return null;
  return s.jsx("div", {
    className: `mobile-sheet-backdrop ${className}`,
    role: "dialog",
    "aria-modal": "true",
    onClick: (e) => { if (e.target === e.currentTarget) onClose(); },
    children: s.jsxs("div", {
      className: "mobile-sheet-panel",
      children: [
        s.jsx("div", { className: "mobile-sheet-handle" }),
        s.jsxs("div", {
          style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", padding: "0.25rem 1rem 0.6rem", borderBottom: "1px solid var(--border)" },
          children: [
            s.jsxs("div", {
              style: { minInlineSize: 0 },
              children: [
                s.jsx("strong", { style: { fontSize: "0.98rem" }, children: title }),
                subtitle && s.jsx("div", { className: "kpi-sub", children: subtitle })
              ]
            }),
            s.jsx("button", {
              type: "button", className: "dialog-close-btn", onClick: onClose, "aria-label": "Close sheet",
              children: s.jsx(Dn, { size: 22 })
            })
          ]
        }),
        s.jsx("div", { className: "mobile-sheet-body", children })
      ]
    })
  });
}

const MOBILE_PINNED_IDS = ["dashboard", "roster", "waivers", "leaderboard"];
const Zh=[{
  id:"dashboard", label:"Scoreboard", shortLabel:"Scores", icon:gv
},
{
  id:"roster", label:"Rosters & Import", shortLabel:"Rosters", icon:gy
},
{
  id:"waivers", label:"Free Agents", shortLabel:"FAs", icon:gu
},
{
  id:"leaderboard", label:"Leaderboard", shortLabel:"Leaders", icon:io
},
{
  id:"draft", label:"Draft Planner", shortLabel:"Draft", icon:Wp
},
{
  id:"dynasty", label:"Dynasty Rankings", shortLabel:"Dynasty", icon:wv
},
{
  id:"keepers", label:"Keeper Planner", shortLabel:"Keepers", icon:my
},
{
  id:"trades", label:"Trade Lab", shortLabel:"Trades", icon:wi
},
{
  id:"notes", label:"Notes & Watchlist", shortLabel:"Notes", icon:pu
}];
function Xh({size:o=36}) {
  return s.jsxs("svg", {
    xmlns:"http://www.w3.org/2000/svg", viewBox:"0 0 128 128", width:o, height:o, "aria-hidden":"true", style:{borderRadius:Math.round(o*.26),flexShrink:0}, children:[s.jsxs("defs", {
      children:[s.jsxs("linearGradient", {
        id:"riq-bg", x1:"0", y1:"0", x2:"1", y2:"1", children:[s.jsx("stop", {offset:"0%",stopColor:"#0f172a"}),
        s.jsx("stop", {offset:"100%",stopColor:"#1e293b"})]
      }),
      s.jsxs("linearGradient", {
        id:"riq-acc", x1:"0", y1:"0", x2:"1", y2:"1", children:[s.jsx("stop", {offset:"0%",stopColor:"#22c55e"}),
        s.jsx("stop", {offset:"100%",stopColor:"#38bdf8"})]
      })]
    }),
    s.jsx("rect", {width:"128",height:"128",rx:"28",fill:"url(#riq-bg)"}),
    s.jsx("path", {
      d:"M64 20 L108 64 L64 108 L20 64 Z", fill:"none", stroke:"url(#riq-acc)", strokeWidth:"8", strokeLinejoin:"round"
    }),
    s.jsx("circle", {cx:"64",cy:"20",r:"6",fill:"#22c55e"}),
    s.jsx("circle", {cx:"108",cy:"64",r:"6",fill:"#38bdf8"}),
    s.jsx("circle", {cx:"64",cy:"108",r:"6",fill:"#22c55e"}),
    s.jsx("circle", {cx:"20",cy:"64",r:"6",fill:"#38bdf8"}),
    s.jsx("text", {
      x:"64", y:"73", textAnchor:"middle", fontFamily:"system-ui, -apple-system, sans-serif", fontWeight:"800", fontSize:"30", fill:"#f8fafc", children:"IQ"
    })]
  })
}
function Qv({children:o}) {
  const {
    mlbDb:y, mlbPlayers:f, isLoadingMlb:r, mlbError:S, refreshMlbStats:T, league:B, activeTab:A, setActiveTab:_, driveConfig:g, driveSignedIn:d, syncStatus, syncSmartDrive, isDriveBusy, setDriveModalOpen:h, setArchiveModalOpen, canInstallPwa, installPwa, notice:p, errorMsg:w, clearMessages:H, statMode, setStatMode, uiSkin, uiMode, navLayout, railExpanded, setRailExpanded, setAppearanceOpen
  }
  =zl(), isMobile=useIsMobile(), [moreOpen, setMoreOpen]=L.useState(!1), U=new Date().getFullYear(), j=[U, U-1, U-2];
  const pinnedTabs=Zh.filter(t=>MOBILE_PINNED_IDS.includes(t.id));
  const moreTabs=Zh.filter(t=>!MOBILE_PINNED_IDS.includes(t.id));
  const isInMore=moreTabs.some(t=>t.id===A);
  const activeTabMeta=Zh.find(t=>t.id===A);
  const activeSkinMeta=UI_SKINS.find(x=>x.id===uiSkin)||UI_SKINS[0];
  const tabById=L.useMemo(()=>new Map(Zh.map(t=>[t.id, t])), []);
  const yahooUrl=buildYahooLeagueUrl(B.yahooLeagueId);
  return s.jsxs("div", {
    className:"app-shell", children:[s.jsxs("aside", {
      className:"desktop-sidebar", "aria-label":"Primary navigation", children:[s.jsxs("div", {
        className:"brand-header", children:[s.jsxs("div", {
          className:"brand-header-main", children:[s.jsx(Xh, {size:36}),
          s.jsxs("div", {
            className:"brand-text-block", children:[s.jsx("div", {className:"brand-title",children:"RosterIQ"}),
            s.jsxs("div", {className:"brand-sub",children:["MLB Keeper HQ • v",APP_VERSION]})]
          })]
        }),
        s.jsx("button", {
          type:"button", className:"rail-toggle-btn", onClick:()=>setRailExpanded(v=>!v), title:railExpanded?"Collapse Slim Rail":"Expand Slim Rail", "aria-label":railExpanded?"Collapse navigation sidebar":"Expand navigation sidebar", children:railExpanded?"«":"»"
        })]
      }),
      s.jsx("nav", {
        className:"sidebar-nav", children:NAV_GROUPS.map(grp=>s.jsxs("div", {
          className:"sidebar-group", children:[
            s.jsx("div", {className:"sidebar-group-label",children:grp.label}),
            grp.ids.map(id=> {
              const O=tabById.get(id);
              if(!O)return null;
              const J=O.icon;
              return s.jsxs("button", {
                type:"button", className:`nav-item ${A===O.id?"active":""}`, title:O.label, "aria-label":O.label, "aria-current":A===O.id?"page":void 0, onClick:()=>_(O.id), children:[s.jsx(J, {size:18}),
                s.jsx("span", {className:"nav-item-label",children:O.label})]
              }, O.id)
            })
          ]
        }, grp.label))
      }),
      s.jsxs("div", {
        className:"sidebar-footer", children:[
        yahooUrl&&s.jsxs("a", {
          href:yahooUrl, target:"_blank", rel:"noreferrer", className:"btn btn-secondary", title:"Open Yahoo Fantasy League", style:{justifyContent:"space-between",textDecoration:"none"}, children:[s.jsxs("span", {
            style:{display:"inline-flex",alignItems:"center",gap:"0.4rem"}, children:[s.jsx(oy, {size:15,className:"text-purple"}), s.jsx("span", {className:"sidebar-footer-label",children:"Yahoo League"})]
          }),
          s.jsx("span", {className:"badge badge-purple sidebar-footer-label",children:"↗"})]
        }),
        canInstallPwa&&s.jsxs("button", {
          type:"button", className:"btn btn-primary", title:"Install RosterIQ App", style:{justifyContent:"space-between"}, onClick:()=>void installPwa(), children:[s.jsxs("span", {
            style:{display:"inline-flex",alignItems:"center",gap:"0.4rem"}, children:[s.jsx(fv, {size:15}), s.jsx("span", {className:"sidebar-footer-label",children:"Install App"})]
          }),
          s.jsx("span", {className:"badge badge-neutral sidebar-footer-label",children:"PWA"})]
        }),
        s.jsxs("div", {
          className:"sidebar-footer-grid", children:[
            s.jsxs("button", {
              type:"button", className:"btn btn-secondary", title:`Appearance & Themes (${activeSkinMeta.name})`, onClick:()=>setAppearanceOpen(!0), children:[s.jsx(PaletteIcon, {size:15}),
              s.jsx("span", {className:"sidebar-footer-label",children:"Themes"})]
            }),
            s.jsxs("button", {
              type:"button", className:"btn btn-secondary", title:`Season Archive (${B.season})`, onClick:()=>setArchiveModalOpen(!0), children:[s.jsx(fv, {size:15}),
              s.jsx("span", {className:"sidebar-footer-label",children:"Archive"})]
            })
          ]
        }),
        s.jsxs("button", {
          type:"button", className:"btn btn-secondary", title:"Google Drive Auto-Sync", style:{justifyContent:"space-between"}, onClick:()=>h(!0), children:[s.jsxs("span", {
            style:{display:"inline-flex",alignItems:"center",gap:"0.4rem"}, children:[s.jsx(Vh, {size:15}), s.jsx("span", {className:"sidebar-footer-label",children:"Drive Sync"})]
          }),
          s.jsx("span", {
            className:`badge sidebar-footer-label ${d?"badge-green":g.clientId?"badge-sky":"badge-neutral"}`, children:d?"Synced":g.clientId?"Ready":"Setup"
          })]
        }),
        s.jsxs("details", {
          className:"sidebar-sources-details", children:[
            s.jsxs("summary", {
              children:[
                s.jsx("span", {children:f.length>0?`${f.length.toLocaleString()} MLB Players`:"Loading MLB data…"}),
                s.jsx("span", {children:"Sources ▾"})
              ]
            }),
            s.jsx("div", {
              className:"sidebar-sources-body", children:f.length>0?(y?.sources||[`MLB ${y?.season}`,"2027 ECR"]).join(" • "):"Fetching multi-source MLB & FantasyPros data…"
            })
          ]
        })]
      })]
    }),
    s.jsxs("div", {
      className:"main-column", children:[s.jsxs("header", {
        className:"top-bar", children:[s.jsxs("div", {
          className:"top-bar-left", children:[s.jsx("div", {
            className:"mobile-brand-mark", children:s.jsx(Xh, {size:28})
          }),
          isMobile?s.jsxs("div", {
            style:{minInlineSize:0,overflow:"hidden"}, children:[
              s.jsx("div", {className:"top-bar-title",style:{fontWeight:800,lineHeight:1.15},children:activeTabMeta?.label||B.leagueName}),
              s.jsx("div", {className:"kpi-sub",style:{fontSize:"0.68rem",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},children:B.leagueName})
            ]
          }):s.jsx("strong", {className:"top-bar-title",title:B.leagueName,children:B.leagueName}),
          s.jsx("span", {className:"badge badge-green top-bar-mlb-badge",children:"MLB"}),
          s.jsx("label", {
            htmlFor:"mlb-season-select", style:{position:"absolute",width:1,height:1,overflow:"hidden"}, children:"MLB Stats Season"
          }),
          s.jsxs("select", {
            id:"mlb-season-select", className:"league-select", style:{width:"auto"}, value:statMode==="proj2027"?"2027-proj":String(y?.season??B.season), onChange:O=> {
              const v=O.target.value;
              if(v==="2027-proj"){setStatMode("proj2027")}else {
                setStatMode("live");
                void T(Number(v))
              }
            }, disabled:r, children:[s.jsx("option", {value:"2027-proj",children:"2027 Proj"}), j.map(O=>s.jsxs("option", {value:String(O),children:[O," Stats"]}, O))]
          })]
        }),
        s.jsxs("div", {
          className:"top-bar-actions", children:[canInstallPwa&&s.jsxs("button", {
            type:"button", className:"btn btn-primary btn-sm", onClick:()=>void installPwa(), "aria-label":"Install RosterIQ app", title:"Install RosterIQ to your home screen", children:[s.jsx(fv, {size:15}),
            s.jsx("span", {children:"Install"})]
          }),
          !isMobile&&navLayout==="topbar"&&yahooUrl&&s.jsxs("a", {
            href:yahooUrl, target:"_blank", rel:"noreferrer", className:"btn btn-secondary btn-sm", style:{textDecoration:"none"}, title:"Open Yahoo Fantasy League", children:[s.jsx(oy, {size:14,className:"text-purple"}), s.jsx("span", {children:"Yahoo ↗"})]
          }),
          !isMobile&&navLayout==="topbar"&&s.jsxs("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:()=>setArchiveModalOpen(!0), title:`Season Archive (${B.season})`, children:[s.jsx(fv, {size:14}), s.jsx("span", {children:"Archive"})]
          }),
          s.jsxs("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:()=>setAppearanceOpen(!0), "aria-label":"Appearance, CSS themes, and navigation settings", title:`Theme: ${activeSkinMeta.name} — click to switch CSS skin or navigation`, children:[s.jsx(PaletteIcon, {size:15}),
            s.jsx("span", {className:"top-bar-theme-label",children:activeSkinMeta.name})]
          }),
          !isMobile&&s.jsxs("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:()=>void T(y?.season), disabled:r, "aria-label":"Refresh live MLB stats and FantasyPros ECR", title:"Pull latest live MLB stats, FantasyPros ECR/ADP/Dynasty, and FanGraphs projections", children:[s.jsx(Sv, {size:15,className:r?"spin":""}),
            s.jsx("span", {className:"top-bar-refresh-label",children:r?"Loading…":"Refresh Live"})]
          }),
          s.jsxs("button", {
            type:"button", className:`btn btn-sm ${syncStatus==="pending"?"btn-primary":"btn-secondary"}`, onClick:()=> {
              if(syncStatus==="pending"&&g.clientId){void syncSmartDrive(!0)}else{h(!0)}
            }, "aria-label":"Google Drive Sync", title:syncStatus==="pending"?"You have unsynced changes — tap to sync now":"Google Drive Auto-Sync & Settings", children:[isDriveBusy||syncStatus==="syncing"?s.jsx(Sv, {size:15,className:"spin"}):s.jsx(Vh, {size:15}),
            s.jsx("span", {
              children:isDriveBusy||syncStatus==="syncing"?"Syncing…":syncStatus==="pending"?"Sync Now":d?"Synced":"Drive"
            })]
          })]
        })]
      }),
      s.jsx("nav", {
        className:"desktop-top-tabs", "aria-label":"Desktop top navigation", children:NAV_GROUPS.map((grp, gIdx)=>s.jsxs(s.Fragment, {
          children:[
            gIdx>0&&s.jsx("span", {className:"desktop-top-tab-sep","aria-hidden":"true"}),
            grp.ids.map(id=> {
              const O=tabById.get(id);
              if(!O)return null;
              const J=O.icon;
              return s.jsxs("button", {
                type:"button", className:`desktop-top-tab ${A===O.id?"active":""}`, "aria-current":A===O.id?"page":void 0, onClick:()=>_(O.id), children:[s.jsx(J, {size:15}), s.jsx("span", {children:O.label})]
              }, O.id);
            })
          ]
        }, grp.label))
      }),
      s.jsxs("main", {
        className:"content-area", children:[r&&f.length===0&&s.jsx("div", {
          className:"banner banner-info", role:"status", children:s.jsx("span", {children:"Loading live official MLB player stats from statsapi.mlb.com…"})
        }), p&&s.jsxs("div", {
          className:"banner banner-info", role:"status", children:[s.jsx("span", {children:p}),
          s.jsx("button", {
            type:"button", className:"btn btn-ghost btn-sm", onClick:H, "aria-label":"Dismiss notice", children:s.jsx(Dn, {size:15})
          })]
        }), (w||S)&&s.jsxs("div", {
          className:"banner banner-error", role:"alert", children:[s.jsx("span", {children:w||S}),
          s.jsx("button", {
            type:"button", className:"btn btn-ghost btn-sm", onClick:H, "aria-label":"Dismiss error", children:s.jsx(Dn, {size:15})
          })]
        }), o]
      })]
    }),
    s.jsxs("nav", {
      className:"mobile-bottom-nav", "aria-label":"Mobile navigation", children:[
        pinnedTabs.map(O=> {
          const J=O.icon;
          const act=A===O.id&&!moreOpen;
          return s.jsxs("button", {
            type:"button", className:`mobile-tab ${act?"active":""}`, "aria-current":act?"page":void 0, onClick:()=>{setMoreOpen(!1);_(O.id)}, children:[s.jsx(J, {size:19}),
            s.jsx("span", {children:O.shortLabel})]
          }, O.id)
        }),
        s.jsxs("button", {
          type:"button", className:`mobile-tab ${moreOpen||isInMore?"active":""}`, "aria-expanded":moreOpen, onClick:()=>setMoreOpen(v=>!v), children:[
            s.jsx(Tv, {size:19}),
            s.jsx("span", {children:"More"})
          ]
        })
      ]
    }),
    s.jsx(MobileSheet, {
      open:moreOpen,
      onClose:()=>setMoreOpen(!1),
      title:"More Screens & Sync",
      subtitle:`RosterIQ v${APP_VERSION} • ${f.length.toLocaleString()} MLB players`,
      className:"mobile-only-nav-sheet",
      children:s.jsxs(s.Fragment, {
        children:[
          s.jsx("div", {
            className:"mobile-more-grid", children:moreTabs.map(O=> {
              const J=O.icon;
              return s.jsxs("button", {
                type:"button", className:`mobile-more-tile ${A===O.id?"active":""}`, onClick:()=>{_(O.id);setMoreOpen(!1)}, children:[
                  s.jsx(J, {size:18}),
                  s.jsx("span", {children:O.label})
                ]
              }, O.id);
            })
          }),
          canInstallPwa&&s.jsxs("button", {
            type:"button", className:"m-player-card", style:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",textAlign:"left",borderColor:"color-mix(in srgb, var(--accent) 55%, var(--border))"}, onClick:()=>{setMoreOpen(!1);void installPwa()}, children:[
              s.jsxs("div", {
                children:[
                  s.jsx("div", {style:{fontWeight:700,fontSize:"0.86rem"},children:"Install RosterIQ App"}),
                  s.jsx("div", {className:"kpi-sub",children:"Add standalone icon to your Android home screen"})
                ]
              }),
              s.jsxs("span", {className:"badge badge-green",children:[s.jsx(fv, {size:13}), " Install"]})
            ]
          }),
          yahooUrl&&s.jsxs("a", {
            href:yahooUrl, target:"_blank", rel:"noreferrer", className:"m-player-card", style:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",textDecoration:"none",color:"inherit"}, children:[
              s.jsxs("div", {
                children:[
                  s.jsx("div", {style:{fontWeight:700,fontSize:"0.86rem"},children:"Yahoo Fantasy League"}),
                  s.jsxs("div", {className:"kpi-sub",children:["League #",String(B.yahooLeagueId||"").replace(/[^0-9]/g,"")||"Linked"]})
                ]
              }),
              s.jsxs("span", {className:"badge badge-purple",children:[s.jsx(oy, {size:13}), " Open ↗"]})
            ]
          }),
          s.jsxs("button", {
            type:"button", className:"m-player-card", style:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",textAlign:"left"}, onClick:()=>{setMoreOpen(!1);setAppearanceOpen(!0)}, children:[
              s.jsxs("div", {
                children:[
                  s.jsx("div", {style:{fontWeight:700,fontSize:"0.86rem"},children:"Appearance & CSS Themes"}),
                  s.jsxs("div", {className:"kpi-sub",children:["7 switchable skins • Light / Dark / Auto"]})
                ]
              }),
              s.jsxs("span", {className:"badge badge-green",children:[s.jsx(PaletteIcon, {size:13}), " ", activeSkinMeta.name, uiSkin==="terminal"?"":` (${uiMode==="system"?"Auto":uiMode})`]})
            ]
          }),
          s.jsxs("button", {
            type:"button", className:"m-player-card", style:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",textAlign:"left"}, onClick:()=>{setMoreOpen(!1);setArchiveModalOpen(!0)}, children:[
              s.jsxs("div", {
                children:[
                  s.jsxs("div", {style:{fontWeight:700,fontSize:"0.86rem"},children:["Season Archive & Rollover (",B.season,")"]}),
                  s.jsxs("div", {className:"kpi-sub",children:[(B.seasonArchives||[]).length," archived season",(B.seasonArchives||[]).length===1?"":"s"," • Start next year"]})
                ]
              }),
              s.jsx("span", {className:"badge badge-sky",children:"Manage"})
            ]
          }),
          s.jsxs("div", {
            className:"m-player-card", style:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap"}, children:[
              s.jsxs("div", {
                children:[
                  s.jsx("div", {style:{fontWeight:700,fontSize:"0.86rem"},children:"Google Drive Auto-Sync"}),
                  s.jsx("div", {className:`kpi-sub ${d?"text-green":""}`,children:d?"Connected • Newest wins":g.clientId?"Ready to sign in":"Setup in Drive settings"})
                ]
              }),
              s.jsxs("div", {
                className:"filter-row", children:[
                  s.jsxs("button", {
                    type:"button", className:"btn btn-secondary btn-sm", disabled:r, onClick:()=>{setMoreOpen(!1);void T(y?.season)}, children:[s.jsx(Sv, {size:14,className:r?"spin":""}), r?"Loading…":"Refresh MLB"]
                  }),
                  s.jsxs("button", {
                    type:"button", className:"btn btn-primary btn-sm", onClick:()=>{setMoreOpen(!1);h(!0)}, children:[s.jsx(Vh, {size:14}), "Sync"]
                  })
                ]
              })
            ]
          })
        ]
      })
    })]
  })
}
const Zv=["Keep",
"Target",
"Trade Block",
"Stream",
"Sleeper",
"Injury Watch"];
const PLAYER_HISTORY_CACHE=new Map;
function extractInjuryReason(desc) {
  if(!desc)return"";
  const m1=desc.match(/injured list\.?\s+([^.]+)\.?/i);
  if(m1&&m1[1]&&!/retroactive|transferred|activated|reinstated|injured list/i.test(m1[1]))return m1[1].trim();
  const m2=desc.match(/\bwith\s+([^.,;]+)/i);
  if(m2&&m2[1]&&!/injured list/i.test(m2[1]))return m2[1].trim();
  return"";
}
function extractIlType(desc) {
  const m=(desc||"").match(/(60|15|10|7)-day/i);
  return m?`${m[1]}-Day IL`:"IL";
}
async function fetchPlayerHistoryAndInjuries(player) {
  if(!player)return null;
  if(PLAYER_HISTORY_CACHE.has(player.id))return PLAYER_HISTORY_CACHE.get(player.id);
  const mlbId=getMlbPlayerId(player);
  if(mlbId>=900000) {
    const res= {
      seasons:[], injuries:[], risk: {
        level:"Low", ilCount:0, totalMissed:0, sixtyDayCount:0, note:"Minor League Prospect — no MLB IL history yet."
      }
    };
    PLAYER_HISTORY_CACHE.set(player.id, res);
    return res;
  }
  const curYr=new Date().getFullYear();
  const startDt=`${curYr-4}-01-01`, endDt=`${curYr}-12-31`;
  const isPit=player.isPitcher&&!player.isHitter;
  const[pRes, tRes]=await Promise.all([
  fetch(`${_n}/people/${mlbId}?hydrate=stats(group=[hitting,pitching],type=[yearByYear])`).catch(()=>({ok:!1})), fetch(`${_n}/transactions?playerId=${mlbId}&startDate=${startDt}&endDate=${endDt}`).catch(()=>({ok:!1}))]);
  const pJson=pRes.ok?await pRes.json().catch(()=>({})):{};
  const tJson=tRes.ok?await tRes.json().catch(()=>({})):{};
  // Parse year-by-year MLB stats (dedupe multi-team seasons by preferring combined row without team.id)
  const statGroups=pJson?.people?.[0]?.stats??[];
  const targetGroup=statGroups.find(s=>s.group?.displayName?.toLowerCase()===(isPit?"pitching":"hitting"))||statGroups[0];
  const bySeason=new Map;
  for(const sp of targetGroup?.splits??[]) {
    const yr=String(sp.season||"");
    if(!yr||!sp.stat)continue;
    const isCombined=!sp.team?.id;
    const prev=bySeason.get(yr);
    if(!prev||isCombined) {
      bySeason.set(yr, {
        season:yr, team:sp.team?.abbreviation||sp.team?.name||(isCombined?"TOT":"MLB"), stat:sp.stat
      });
    }
  }
  const seasons=Array.from(bySeason.values()).sort((a, b)=>Number(b.season)-Number(a.season));
  // Parse official MLB IL placements & activations
  const txns=(tJson?.transactions??[]).slice().sort((a, b)=>String(a.date||"").localeCompare(String(b.date||"")));
  const injuries=[];
  let openStint=null;
  const regSeasonEnd=yr=>new Date(`${yr}-09-30T00:00:00Z`);
  const regSeasonStart=yr=>new Date(`${yr}-03-27T00:00:00Z`);
  const calcMissed=(d1Str, d2Str)=> {
    const d1=new Date(`${d1Str}T00:00:00Z`), yr=d1.getUTCFullYear();
    const start=d1<regSeasonStart(yr)?regSeasonStart(yr):d1;
    const rawEnd=d2Str?new Date(`${d2Str}T00:00:00Z`):regSeasonEnd(yr);
    const end=rawEnd>regSeasonEnd(yr)?regSeasonEnd(yr):rawEnd;
    const days=Math.max(1, Math.round((end-start)/864e5));
    return {
      days, gamesMissed:Math.max(1, Math.min(162, Math.round(days*.86)))
    };
  };
  for(const tx of txns) {
    const desc=String(tx.description||"");
    const dt=String(tx.date||tx.effectiveDate||"").slice(0, 10);
    if(!dt)continue;
    const isPlace=/placed .* injured list/i.test(desc);
    const isTransfer=/transferred .* (60|15|10)-day injured list/i.test(desc);
    const isActivate=/(activated|reinstated) .* injured list/i.test(desc);
    if(isPlace) {
      if(openStint) {
        const {
          days, gamesMissed
        }
        =calcMissed(openStint.startDate, null);
        injuries.push({...openStint,endDate:"Season End",days,gamesMissed});
      }
      openStint= {
        season:dt.slice(0, 4), startDate:dt, ilType:extractIlType(desc), reason:extractInjuryReason(desc)
      };
    }else if(isTransfer&&openStint) {
      openStint.ilType=extractIlType(desc);
      const r=extractInjuryReason(desc);
      if(r!=="Injured List"&&openStint.reason==="Injured List")openStint.reason=r;
    }else if(isActivate&&openStint) {
      const {
        days, gamesMissed
      }
      =calcMissed(openStint.startDate, dt);
      injuries.push({...openStint,endDate:dt,days,gamesMissed});
      openStint=null;
    }
  }
  if(openStint) {
    const {
      days, gamesMissed
    }
    =calcMissed(openStint.startDate, null);
    injuries.push({...openStint,endDate:"Season End",days,gamesMissed});
  }
  injuries.reverse();
  const totalMissed=injuries.reduce((s, x)=>s+x.gamesMissed, 0);
  const sixtyDayCount=injuries.filter(x=>x.ilType.startsWith("60")).length;
  const recentCount=injuries.filter(x=>Number(x.season)>=curYr-1).length;
  let score=injuries.length*18+sixtyDayCount*28+Math.min(45, totalMissed*.45)+recentCount*10+(player.isPitcher?8:0)+((player.age||26)>=32?8:0);
  const level=score>=62||sixtyDayCount>=1&&recentCount>=1||totalMissed>=75?"High":score>=26||injuries.length>=1?"Moderate":"Low";
  const res= {
    seasons, injuries, risk: {
      level, ilCount:injuries.length, totalMissed, sixtyDayCount
    }
  };
  PLAYER_HISTORY_CACHE.set(player.id, res);
  return res;
}
function signalBadgeClass(sig) {
  return sig === "Buy Low" ? "badge-green" : sig === "Sell High" ? "badge-rose" : "badge-sky";
}
function scoreGradeChipClass(score) {
  const n = Number(score) || 0;
  return n >= 85 ? "grade-chip-elite" : n >= 71 ? "grade-chip-good" : n >= 52 ? "grade-chip-avg" : n >= 36 ? "grade-chip-below" : "grade-chip-poor";
}
function scoreGradeTextClass(score) {
  const n = Number(score) || 0;
  return n >= 85 ? "grade-elite" : n >= 71 ? "grade-good" : n >= 52 ? "" : n >= 36 ? "grade-below" : "grade-poor";
}
function PlayerGradeStrip({ grades, show2080 = !1 }) {
  if (!grades) return null;
  return s.jsxs("div", {
    className: "grade-strip tabular",
    title: `Current ${grades.currentGrade} (${grades.currentScore}) → Expected ${grades.expectedGrade} (${grades.expectedScore}) • Floor ${grades.floorGrade} (${grades.floor2080}) to Ceiling ${grades.ceilingGrade} (${grades.ceiling2080})`,
    children: [
      s.jsxs("span", {
        className: "grade-seg",
        children: [
          s.jsx("span", { className: "grade-seg-lbl", children: "Now" }),
          s.jsx("span", { className: `grade-seg-val ${scoreGradeTextClass(grades.currentScore)}`, children: grades.currentGrade }),
          s.jsx("span", { className: "muted", children: "→" }),
          s.jsx("span", { className: "grade-seg-lbl", children: "Exp" }),
          s.jsx("span", { className: `grade-seg-val ${scoreGradeTextClass(grades.expectedScore)}`, children: grades.expectedGrade })
        ]
      }),
      s.jsx("span", { className: "grade-strip-div", "aria-hidden": "true" }),
      s.jsxs("span", {
        className: "grade-seg",
        children: [
          s.jsx("span", { className: "grade-seg-lbl", children: "Flr" }),
          s.jsx("span", { className: `grade-seg-val ${scoreGradeTextClass(grades.floorScore)}`, children: show2080 ? `${grades.floorGrade} (${grades.floor2080})` : grades.floorGrade }),
          s.jsx("span", { className: "muted", children: "–" }),
          s.jsx("span", { className: "grade-seg-lbl", children: "Ceil" }),
          s.jsx("span", { className: `grade-seg-val ${scoreGradeTextClass(grades.ceilingScore)}`, children: show2080 ? `${grades.ceilingGrade} (${grades.ceiling2080})` : grades.ceilingGrade })
        ]
      })
    ]
  });
}
const TIER_SCALE_STEPS = [
  { name: "Stream", min: 0, max: 41, width: 42, color: "#f43f5e", desc: "Matchup / Replacement" },
  { name: "Depth", min: 42, max: 57, width: 16, color: "#f59e0b", desc: "Bench / Speculative" },
  { name: "Solid", min: 58, max: 72, width: 15, color: "#38bdf8", desc: "Everyday Starter" },
  { name: "Core", min: 73, max: 85, width: 13, color: "#22c55e", desc: "Keeper Core Anchor" },
  { name: "Elite", min: 86, max: 100, width: 14, color: "#10b981", desc: "League-Winning Star" }
];
function tierColorClass(tier) {
  return tier === "Elite" ? "grade-elite" : tier === "Core" ? "text-green" : tier === "Solid" ? "grade-good" : tier === "Depth" ? "grade-below" : "grade-poor";
}
function TierScalePanel({ playerName, score, tier }) {
  const sVal = Math.max(0, Math.min(100, Number(score) || 0));
  const curIdx = TIER_SCALE_STEPS.findIndex(t => t.name === tier);
  const nextTier = curIdx >= 0 && curIdx < TIER_SCALE_STEPS.length - 1 ? TIER_SCALE_STEPS[curIdx + 1] : null;
  const ptsToNext = nextTier ? Math.max(1, nextTier.min - sVal) : 0;
  return s.jsxs("section", {
    className: "tier-scale-card",
    children: [
      s.jsxs("div", {
        style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" },
        children: [
          s.jsx("strong", { style: { fontSize: "0.86rem" }, children: "RosterIQ Player Value Tier Scale (0–100)" }),
          s.jsxs("span", {
            className: "kpi-sub tabular",
            children: [
              s.jsx("strong", { className: tierColorClass(tier), children: `${sVal}/100 (${tier})` }),
              nextTier ? ` • ${ptsToNext} pt${ptsToNext === 1 ? "" : "s"} to ${nextTier.name}` : " • Top Fantasy Tier"
            ]
          })
        ]
      }),
      s.jsxs("div", {
        className: "tier-scale-bar-wrap",
        children: [
          s.jsxs("div", {
            className: "tier-scale-marker",
            style: { left: `${Math.max(4, Math.min(96, sVal))}%` },
            children: [
              s.jsx("span", { className: "tier-scale-pin tabular", children: `${sVal}` }),
              s.jsx("span", { className: "tier-scale-stem" })
            ]
          }),
          s.jsx("div", {
            className: "tier-scale-bar",
            children: TIER_SCALE_STEPS.map(st => s.jsx("div", {
              style: { width: `${st.width}%`, background: st.color, opacity: st.name === tier ? 1 : 0.42 }
            }, st.name))
          })
        ]
      }),
      s.jsx("div", {
        className: "tier-scale-grid",
        children: TIER_SCALE_STEPS.map(st => s.jsxs("div", {
          className: `tier-scale-step ${st.name === tier ? "active" : ""}`,
          style: st.name === tier ? { borderColor: st.color } : void 0,
          children: [
            s.jsx("div", { style: { color: st.color, fontWeight: 800, fontSize: "0.76rem" }, children: st.name }),
            s.jsx("div", { className: "tabular muted", style: { fontSize: "0.66rem" }, children: `${st.min}–${st.max}` }),
            s.jsx("div", { className: "muted", style: { fontSize: "0.64rem", marginTop: "0.1rem" }, children: st.desc })
          ]
        }, st.name))
      }),
      s.jsxs("p", {
        className: "kpi-sub",
        children: [playerName, " ranks in the ", s.jsx("strong", { className: tierColorClass(tier), children: tier }), " tier based on 2027 projections, ECR consensus, expected Statcast metrics, position scarcity, and dynasty value."]
      })
    ]
  });
}
function Xv() {
  const {
    league:o, enabledCategories:y, inspectedPlayer:f, setInspectedPlayer:r, playerEvals:S, assignPlayerToTeam:T, getPlayerNote:B, upsertPlayerNote:A, isWatchlisted:_, toggleWatchlist:g, setPlayerPositions
  }
  =zl(), isMobile=useIsMobile();
  const d=L.useRef(null), [h, p]=L.useState(""), [w, H]=L.useState([]), [U, j]=L.useState(!1);
  const[hist, setHist]=L.useState(null), [histBusy, setHistBusy]=L.useState(!1), [showInj, setShowInj]=L.useState(!1), [showTierScale, setShowTierScale]=L.useState(!1);
  const[deepIntel, setDeepIntel]=L.useState(null), [intelBusy, setIntelBusy]=L.useState(!1);
  const[mTab, setMTab]=L.useState("overview");
  L.useEffect(()=> {
    const G=d.current;
    if(G) {
      if(f) {
        const z=B(f.id);
        p(z?.text??""), H(z?.tags??[]), j(!1), setShowInj(!1), setShowTierScale(!1), setMTab("overview");
        G.open||G.showModal();
        let active=!0;
        setHist(PLAYER_HISTORY_CACHE.get(f.id)||null);
        setHistBusy(!PLAYER_HISTORY_CACHE.has(f.id));
        fetchPlayerHistoryAndInjuries(f).then(res=> {
          if(active) {
            setHist(res);
            setHistBusy(!1)
          }
        }).catch(()=>{if(active)setHistBusy(!1)});
        setDeepIntel(null);
        setIntelBusy(!0);
        fetchPlayerDeepIntel(f, o.season).then(res=> {
          if(active) {
            setDeepIntel(res);
            setIntelBusy(!1)
          }
        }).catch(()=>{if(active)setIntelBusy(!1)});
        return()=>{active=!1};
      }else G.open&&G.close();
    }
  }, [f, B, o.season]);
  L.useEffect(()=> {
    const G=d.current;
    if(!G||"closedBy"in HTMLDialogElement.prototype)return;
    let z=!1;
    const X=be=> {
      const xe=G.getBoundingClientRect();
      return be.clientX<xe.left||be.clientX>xe.right||be.clientY<xe.top||be.clientY>xe.bottom
    }, ee=be=>{z=X(be)}, he=be=>{z&&X(be)&&G.close()};
    return G.addEventListener("pointerdown", ee), G.addEventListener("pointerup", he), ()=>{G.removeEventListener("pointerdown",ee),G.removeEventListener("pointerup",he)}
  }, []);
  const O=f?S.get(f.id):void 0, J=f?_(f.id):!1, $=f?o.teams.find(G=>G.roster.some(z=>z.playerId===f.id)):void 0;
  const grades=L.useMemo(()=>f?computePlayerGrades(f, O, deepIntel?.liveAdv||f.liveSabermetrics):null, [f, O, deepIntel]);
  const scout=L.useMemo(()=>f?(f.scoutReport||getProspectScoutReport(f)):null, [f]);
  const researchLinks=L.useMemo(()=>f?getResearchLinks(f):[], [f]);
  const k=G=> {
    H(z=>z.includes(G)?z.filter(X=>X!==G):[...z, G])
  };
  const ue=G=> {
    G.preventDefault(), f&&(A(f, h, w), j(!0), setTimeout(()=>j(!1), 1800))
  };
  const isPit=!!(f&&f.isPitcher&&!f.isHitter);
  const risk=hist?.risk;
  const riskBadgeClass=risk?.level==="High"?"badge-rose":risk?.level==="Moderate"?"badge-amber":"badge-green";
  const showOv=!isMobile||mTab==="overview";
  const showSc=!isMobile||mTab==="statcast";
  const showHi=!isMobile||mTab==="history";
  const showNw=!isMobile||mTab==="news";
  return s.jsx("dialog", {
    ref:d, className:"app-dialog", "aria-labelledby":"player-dialog-title", onClose:()=>{d.current&&(d.current.returnValue=""),r(null)}, closedby:"any", children:f&&s.jsxs(s.Fragment, {
      children:[
      isMobile&&s.jsx("div", {className:"mobile-sheet-handle"}),
      s.jsxs("div", {
        className:"dialog-header", children:[
        s.jsxs("div", {
          style:{minInlineSize:0,flex:1}, children:[
          s.jsx("h1", {id:"player-dialog-title",className:"dialog-title",children:f.name}),
          s.jsxs("div", {
            className:"filter-row m-player-chips", style:{marginTop:"0.35rem"}, children:[
            s.jsx("span", {className:"badge badge-sky",children:f.positions.join(" / ")}),
            s.jsx("span", {className:"badge badge-neutral",children:f.proTeam}), f.age&&s.jsxs("span", {className:"badge badge-neutral",children:["Age ",f.age]}), O&&s.jsxs("span", {
              className:"badge badge-green tabular", children:["Value ", O.compositeScore, "/100 (#", O.impliedRank, ")"]
            }), grades&&s.jsxs("span", {
              className:`badge ${scoreGradeChipClass(grades.expectedScore)}`, children:["Grade ", grades.overallGrade]
            }), grades&&s.jsx("span", {
              className:`badge ${signalBadgeClass(grades.signal)}`, children:grades.signal
            }), f.ecrRank&&s.jsx("span", {className:`badge ${f.ecrSource==="Live MLB Model"?"badge-neutral":"badge-sky"} tabular`,title:`${f.ecrSource||"Live ECR"}${f.ecrMin&&f.ecrMax?` • Expert range #${f.ecrMin}–#${f.ecrMax}`:""}${f.posRank?` • ${f.posRank}`:""}`,children:ecrChipText(f)}), f.adp&&s.jsxs("span", {className:"badge badge-neutral tabular",title:`ADP Source: ${f.adpSource||"Live Consensus"}`,children:["ADP ",f.adp]}), f.scarcityLabel&&f.scarcityBonus>0&&s.jsxs("span", {
              className:"badge badge-purple", children:[f.scarcityLabel, " (+", f.scarcityBonus, ")"]
            }), f.dynastyScore&&s.jsxs("span", {
              className:"badge badge-amber tabular", children:["Dynasty ", f.dynastyScore, "/100 (#", f.dynastyRank, ")"]
            }), f.isProspect&&s.jsxs("span", {
              className:"badge badge-purple", children:["Prospect #", f.prospectRank, " • ", f.prospectFv, " FV • ETA ", f.prospectEta]
            }), O?.isHot&&s.jsxs("span", {
              className:"badge badge-amber", children:[s.jsx(io, {size:12}), " Hot"]
            }),
            s.jsxs("button", {
              type:"button", className:`badge ${risk?riskBadgeClass:"badge-neutral"}`, style:{cursor:"pointer",minBlockSize:"auto",padding:"0.2rem 0.55rem"}, onClick:()=>{if(isMobile){setMTab("history")}else{setShowInj(v=>!v)}}, title:"Click to view MLB injury history & games missed", children:[
              risk?.level==="High"||risk?.level==="Moderate"?s.jsx(Rv, {size:12}):null, histBusy?"Injury Risk…":risk?`Injury Risk: ${risk.level} (${risk.ilCount} IL) ${!isMobile?(showInj?"▴":"▾"):"→"}`:"Injury Risk ▾"]
            })]
          })]
        }),
        s.jsx("button", {
          type:"button", className:"dialog-close-btn", onClick:()=>d.current?.close(), "aria-label":"Close player details", children:s.jsx(Dn, {size:22})
        })]
      }),
      isMobile&&s.jsx("div", {
        className:"m-dialog-tabs", role:"tablist", children:[
          {id:"overview",l:"Overview"},
          {id:"statcast",l:"Statcast"},
          {id:"history",l:"History"},
          {id:"news",l:"News & Notes"}
        ].map(t=>s.jsx("button", {
          type:"button", role:"tab", "aria-selected":mTab===t.id, className:`m-dialog-tab ${mTab===t.id?"active":""}`, onClick:()=>setMTab(t.id), children:t.l
        }, t.id))
      }),
      s.jsxs("div", {
        className:"dialog-body", children:[
        (showInj||(isMobile&&showHi))&&s.jsxs("section", {
          style: {
            background:"var(--surface-elev)", border:"1px solid var(--border)", borderRadius:"var(--radius-md)", padding:"0.75rem", display:"flex", flexDirection:"column", gap:"0.5rem"
          }, children:[
          s.jsxs("div", {
            style: {
              display:"flex", alignItems:"center", justifyContent:"space-between", gap:"0.5rem", flexWrap:"wrap"
            }, children:[
            s.jsxs("strong", {
              style:{fontSize:"0.86rem",display:"inline-flex",alignItems:"center",gap:"0.35rem"}, children:[
              s.jsx(Rv, {
                size:14, className:risk?.level==="High"?"text-rose":risk?.level==="Moderate"?"text-amber":"text-green"
              }), "MLB Injury History (Last 4 Seasons)"]
            }), risk&&s.jsxs("span", {
              className:"kpi-sub tabular", children:[risk.ilCount, " IL stint", risk.ilCount===1?"":"s", " • ~", risk.totalMissed, " est. games missed"]
            })]
          }), histBusy?s.jsx("p", {
            className:"card-subtitle", children:"Loading official MLB Injured List transactions…"
          }):
          !hist||hist.injuries.length===0?s.jsx("p", {
            className:"card-subtitle", children:risk?.note||"No MLB Injured List placements recorded over the last 4 seasons."
          }):
          s.jsx("div", {
            className:"table-wrapper", style:{maxBlockSize:200}, children:s.jsxs("table", {
              className:"data-table", children:[
              s.jsx("thead", {
                children:s.jsxs("tr", {
                  children:[
                  s.jsx("th", {children:"Season"}),
                  s.jsx("th", {children:"Injury / IL"}),
                  s.jsx("th", {children:"Dates"}),
                  s.jsx("th", {children:"Est. Missed"})]
                })
              }),
              s.jsx("tbody", {
                children:hist.injuries.map((inj, idx)=>s.jsxs("tr", {
                  children:[
                  s.jsx("th", {className:"tabular",children:inj.season}),
                  s.jsxs("td", {
                    children:[s.jsx("span", {
                      className:`badge ${inj.ilType.startsWith("60")?"badge-rose":"badge-amber"}`, style:{marginRight:inj.reason&&!/^(\d+-day\s+)?injured list$/i.test(inj.reason)?"0.35rem":0}, children:inj.ilType
                    }), inj.reason&&!/^(\d+-day\s+)?injured list$/i.test(inj.reason)?inj.reason:null]
                  }),
                  s.jsxs("td", {
                    className:"tabular kpi-sub", children:[inj.startDate.slice(5), " → ", inj.endDate==="Season End"?"End":inj.endDate.slice(5)]
                  }),
                  s.jsxs("td", {
                    className:"tabular", style:{fontWeight:700}, children:["~", inj.gamesMissed, " G"]
                  })]
                }, `${inj.startDate}-${idx}`))
              })]
            })
          })]
        }),
        showOv&&s.jsxs("label", {
          style:{display:"flex",flexDirection:"column",gap:"0.25rem",fontSize:"0.82rem"}, children:[
          s.jsx("span", {className:"muted",children:"Assigned Fantasy Team (shift anytime)"}),
          s.jsxs("select", {
            className:"select", value:$?.id??"", onChange:G=>T(f.id, G.target.value||null), children:[
            s.jsx("option", {value:"",children:"Free Agent (Unrostered)"}), o.teams.map(G=>s.jsx("option", {value:G.id,children:G.isUser?`★ ${G.name} (My Team)`:G.name}, G.id))]
          })]
        }),
        showOv&&s.jsxs("div", {
          style:{display:"flex",flexDirection:"column",gap:"0.3rem"}, children:[
          s.jsxs("div", {
            style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem"}, children:[
            s.jsx("span", {
              className:"muted", style:{fontSize:"0.8rem"}, children:"Yahoo Position Eligibility (tap to toggle)"
            }), o.yahooPositions?.[f.id]&&s.jsx("button", {
              type:"button", className:"btn btn-ghost btn-sm", style:{fontSize:"0.72rem",padding:"0.15rem 0.4rem"}, onClick:()=>setPlayerPositions(f.id, null), children:"Reset Auto"
            })]
          }),
          s.jsx("div", {
            className:"filter-row", children:["C", "1B", "2B", "3B", "SS", "OF", "Util", "SP", "RP"].map(pos=> {
              const on=f.positions.includes(pos);
              return s.jsx("button", {
                type:"button", className:`pill-btn ${on?"active":""}`, onClick:()=> {
                  const next=on?f.positions.filter(x=>x!==pos):[...f.positions.filter(x=>x!=="Util"||pos==="Util"), pos];
                  if(next.length>0)setPlayerPositions(f.id, next)
                }, children:pos
              }, pos);
            })
          })]
        }),
        showOv&&s.jsxs("div", {
          className:"kpi-grid", style:{gridTemplateColumns:"repeat(3, minmax(0, 1fr))"}, children:[
          s.jsxs("div", {
            className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"Games"}),
            s.jsx("span", {
              className:"kpi-value tabular", style:{fontSize:"1.1rem"}, children:f.volume.gp
            })]
          }),
          s.jsxs("div", {
            className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:isPit?"IP":"PA / AB"}),
            s.jsx("span", {
              className:"kpi-value tabular", style:{fontSize:"1.1rem"}, children:isPit?f.volume.ip.toFixed(1):`${f.volume.pa}/${f.volume.ab}`
            })]
          }),
          s.jsxs("button", {
            type:"button", className:"kpi-tile kpi-tile-clickable", onClick:()=>setShowTierScale(v=>!v), "aria-expanded":showTierScale, title:"Tap to see where this player sits on the 0–100 Tier Scale", children:[
            s.jsxs("span", {className:"kpi-label",style:{display:"inline-flex",alignItems:"center",gap:"0.25rem"},children:["Tier ", s.jsx("span", {style:{color:"var(--sky)"},children:showTierScale?"▴":"▾"})]}),
            s.jsx("span", {
              className:`kpi-value ${O?.tier?tierColorClass(O.tier):""}`, style:{fontSize:"1.1rem"}, children:O?.tier??"—"
            }),
            s.jsx("span", {className:"kpi-sub",style:{fontSize:"0.68rem"},children:showTierScale?"Hide scale":"Tap for scale"})]
          })]
        }),
        showOv&&showTierScale&&O&&s.jsx(TierScalePanel, {playerName:f.name,score:O.compositeScore,tier:O.tier}),
        showOv&&grades&&s.jsxs("section", {
          style: {
            background:"var(--surface-elev)", border:"1px solid var(--border)", borderRadius:"var(--radius-md)", padding:"0.8rem", display:"flex", flexDirection:"column", gap:"0.6rem"
          }, children:[
          s.jsxs("div", {
            style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",flexWrap:"wrap"}, children:[
            s.jsx("h2", {style:{fontSize:"0.92rem"},children:"Current vs. Expected & Floor-to-Ceiling Grades"}),
            s.jsxs("div", {
              className:"filter-row", children:[
              s.jsx("span", {className:`badge ${signalBadgeClass(grades.signal)}`,children:grades.signal}),
              s.jsxs("span", {className:`badge ${scoreGradeChipClass(grades.expectedScore)}`,children:["Overall: ",grades.overallGrade]})]
            })]
          }),
          s.jsxs("div", {
            className:"kpi-grid", style:{gridTemplateColumns:"repeat(3, minmax(0, 1fr))"}, children:[
            s.jsxs("div", {
              className:"kpi-tile", style:{background:"var(--surface)"}, children:[
              s.jsx("span", {className:"kpi-label",children:"Current Perf"}),
              s.jsxs("span", {
                className:`kpi-value tabular ${grades.currentScore>=85?"grade-elite":grades.currentScore>=71?"grade-good":grades.currentScore>=52?"":grades.currentScore>=36?"grade-below":"grade-poor"}`, style:{fontSize:"1.1rem"}, children:[grades.currentGrade, " ", s.jsxs("span", {style:{fontSize:"0.78rem",fontWeight:600},children:["(",grades.currentScore,")"]})]
              })]
            }),
            s.jsxs("div", {
              className:"kpi-tile", style:{background:"var(--surface)"}, children:[
              s.jsx("span", {className:"kpi-label",children:"Expected Perf"}),
              s.jsxs("span", {
                className:`kpi-value tabular ${grades.expectedScore>=85?"grade-elite":grades.expectedScore>=71?"grade-good":grades.expectedScore>=52?"":grades.expectedScore>=36?"grade-below":"grade-poor"}`, style:{fontSize:"1.1rem"}, children:[grades.expectedGrade, " ", s.jsxs("span", {style:{fontSize:"0.78rem",fontWeight:600},children:["(",grades.expectedScore,")"]})]
              })]
            }),
            s.jsxs("div", {
              className:"kpi-tile", style:{background:"var(--surface)"}, children:[
              s.jsx("span", {className:"kpi-label",children:"Floor → Ceiling"}),
              s.jsxs("span", {
                className:"kpi-value tabular", style:{fontSize:"0.98rem"}, children:[grades.floorGrade, " → ", s.jsx("span", {className:"grade-elite",children:grades.ceilingGrade})]
              }),
              s.jsxs("span", {className:"kpi-sub tabular",children:[grades.floor2080,"–",grades.ceiling2080," (20-80)"]})]
            })]
          }),
          s.jsxs("div", {
            style:{display:"flex",flexDirection:"column",gap:"0.25rem"}, children:[
            s.jsxs("div", {
              style:{display:"flex",justifyContent:"space-between",fontSize:"0.74rem"}, className:"muted tabular", children:[
              s.jsxs("span", {children:["Floor: ", grades.floorGrade, " (", grades.floor2080, ")"]}),
              s.jsxs("span", {children:["Expected: ", grades.expectedGrade, " (", grades.expectedScore, "/100)"]}),
              s.jsxs("span", {children:["Ceiling: ", grades.ceilingGrade, " (", grades.ceiling2080, ")"]})]
            }),
            s.jsxs("div", {
              className:"floor-ceil-track", children:[
              s.jsx("div", {
                className:"floor-ceil-range", style:{left:`${grades.floorScore}%`,width:`${Math.max(8, grades.ceilingScore-grades.floorScore)}%`}
              }),
              s.jsx("div", {
                style:{position:"absolute",top:1,bottom:1,left:`${Math.min(97, Math.max(2, grades.expectedScore))}%`,width:4,borderRadius:99,background:"#fff",boxShadow:"0 0 4px rgba(0,0,0,0.6)"}
              })]
            })]
          }),
          s.jsx("p", {className:"card-subtitle",style:{color:"var(--text)",fontSize:"0.82rem"},children:grades.signalReason})]
        }),
        showOv&&s.jsxs("div", {
          children:[
          f.proj2027&&s.jsxs("div", {
            style: {
              background:"var(--surface-elev)", border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", padding:"0.55rem 0.75rem", marginBottom:"0.75rem", fontSize:"0.82rem"
            }, children:[
            s.jsx("div", {
              className:"kpi-label", style:{marginBottom:"0.2rem"}, children:"2027 Projected Stat Line"
            }),
            s.jsx("div", {
              className:"tabular", style:{fontWeight:700}, children:format2027Line(f)
            })]
          }),
          s.jsxs("div", {
            style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",flexWrap:"wrap",marginBottom:"0.45rem"}, children:[
            s.jsx("h2", {style:{fontSize:"0.92rem"},children:"Color-Graded Active Stats"}),
            s.jsxs("span", {
              style:{fontSize:"0.7rem",display:"inline-flex",gap:"0.4rem",flexWrap:"wrap"}, children:[
              s.jsx("span", {className:"grade-elite",children:"● Elite"}),
              s.jsx("span", {className:"grade-good",children:"● Good"}),
              s.jsx("span", {className:"grade-avg",children:"● Avg"}),
              s.jsx("span", {className:"grade-below",children:"● Below"}),
              s.jsx("span", {className:"grade-poor",children:"● Poor"})]
            })]
          }),
          s.jsx("div", {
            className:"category-board", style:{gridTemplateColumns:"repeat(auto-fill, minmax(104px, 1fr))"}, children:y.map(G=> {
              const z=f.stats[G.key];
              if(z===void 0)return null;
              const X=O?.categoryZ[G.key];
              const gm=gradeMetric(G.key, z);
              return s.jsxs("div", {
                className:`cat-tile tier-${gm.tier}`, children:[
                s.jsxs("div", {
                  className:"cat-tile-top", children:[
                  s.jsx("span", {children:G.key}),
                  s.jsx("span", {className:`badge ${gm.chipClass}`,style:{padding:"0.05rem 0.35rem",fontSize:"0.64rem"},children:gm.label})]
                }),
                s.jsxs("div", {
                  style:{display:"flex",alignItems:"baseline",justifyContent:"space-between",gap:"0.3rem"}, children:[
                  s.jsx("span", {className:`tabular ${gm.colorClass}`,style:{fontWeight:800,fontSize:"1rem"},children:ya(z, G)}),
                  X!==void 0&&s.jsxs("span", {
                    className:"muted tabular", style:{fontSize:"0.7rem"}, children:[X>=0?`+${X}`:X, "z"]
                  })]
                }),
                s.jsx("div", {
                  className:"grade-bar-track", children:s.jsx("div", {
                    className:"grade-bar-fill", style:{inlineSize:`${gm.pct}%`,background:gm.barColor}
                  })
                })]
              }, G.key);
            })
          })]
        }),
        showSc&&grades&&s.jsxs("div", {
          style:{display:"flex",flexDirection:"column",gap:"0.45rem"}, children:[
          s.jsxs("div", {
            style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",flexWrap:"wrap"}, children:[
            s.jsx("h2", {style:{fontSize:"0.92rem"},children:"Advanced Metrics & Statcast Profile"}),
            s.jsx("span", {className:"badge badge-neutral",children:intelBusy?"Syncing MLB Live…":grades.adv.source})]
          }),
          s.jsx("div", {
            className:"category-board", style:{gridTemplateColumns:"repeat(auto-fill, minmax(104px, 1fr))"}, children:grades.adv.gradedList.map(item=> {
              const gm=gradeMetric(item.gradeKey, item.val);
              return s.jsxs("div", {
                className:`cat-tile tier-${gm.tier}`, children:[
                s.jsxs("div", {
                  className:"cat-tile-top", children:[
                  s.jsx("span", {children:item.key}),
                  s.jsx("span", {className:`badge ${gm.chipClass}`,style:{padding:"0.05rem 0.35rem",fontSize:"0.64rem"},children:gm.label})]
                }),
                s.jsx("div", {className:`tabular ${gm.colorClass}`,style:{fontWeight:800,fontSize:"0.98rem"},children:item.fmt}),
                s.jsx("div", {
                  className:"grade-bar-track", children:s.jsx("div", {
                    className:"grade-bar-fill", style:{inlineSize:`${gm.pct}%`,background:gm.barColor}
                  })
                })]
              }, item.key);
            })
          })]
        }),
        showSc&&f.isPitcher&&deepIntel?.arsenal?.pitches?.length>0&&s.jsxs("div", {
          style:{display:"flex",flexDirection:"column",gap:"0.45rem"}, children:[
          s.jsxs("div", {
            style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",flexWrap:"wrap"}, children:[
            s.jsx("h2", {style:{fontSize:"0.92rem"},children:"Pitch Arsenal (Types, Usage % & Grades)"}),
            s.jsx("span", {
              className:`badge ${deepIntel.arsenal.isLive?"badge-green":"badge-neutral"}`, children:deepIntel.arsenal.isLive?"Live MLB Statcast":"Estimated Arsenal"
            })]
          }),
          s.jsx("div", {
            className:"table-wrapper", style:{maxBlockSize:220}, tabIndex:0, children:s.jsxs("table", {
              className:"data-table", children:[
              s.jsx("thead", {
                children:s.jsxs("tr", {
                  children:[
                  s.jsx("th", {children:"Pitch Type"}),
                  s.jsx("th", {children:"Usage %"}),
                  s.jsx("th", {children:"Velo"}),
                  s.jsx("th", {children:"Whiff / BAA"}),
                  s.jsx("th", {children:"Pitch Grade"})]
                })
              }),
              s.jsx("tbody", {
                children:deepIntel.arsenal.pitches.map((pt, idx)=> {
                  const pg=gradeMetric("SCOUT_2080", pt.grade);
                  return s.jsxs("tr", {
                    children:[
                    s.jsx("th", {children:pt.name}),
                    s.jsxs("td", {
                      className:"tabular", children:[
                      s.jsxs("span", {style:{display:"inline-flex",alignItems:"center",gap:"0.45rem"}, children:[
                        s.jsxs("span", {style:{minInlineSize:36,fontWeight:700},children:[pt.usage,"%"]}),
                        s.jsx("span", {className:"pitch-bar-track",children:s.jsx("span", {className:"pitch-bar-fill",style:{inlineSize:`${Math.min(100, pt.usage)}%`,display:"block"}})})]
                      })]
                    }),
                    s.jsx("td", {className:"tabular",children:pt.velo?`${pt.velo} mph`:"—"}),
                    s.jsx("td", {
                      className:"tabular", children:pt.whiff!==null&&pt.whiff!==void 0?`${pt.whiff}% Whiff${pt.baa?` • ${pt.baa}`:""}`:pt.baa?`${pt.baa} BAA`:"—"
                    }),
                    s.jsx("td", {
                      children:s.jsxs("span", {className:`badge ${pg.chipClass} tabular`,children:[pt.grade," • ",pg.label]})
                    })]
                  }, `${pt.name}-${idx}`);
                })
              })]
            })
          })]
        }),
        showSc&&scout&&s.jsxs("section", {
          style: {
            background:"var(--surface-elev)", border:"1px solid var(--border)", borderRadius:"var(--radius-md)", padding:"0.8rem", display:"flex", flexDirection:"column", gap:"0.55rem"
          }, children:[
          s.jsxs("div", {
            style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",flexWrap:"wrap"}, children:[
            s.jsx("h2", {style:{fontSize:"0.92rem"},children:"FanGraphs-Style Prospect Scouting (20–80)"}),
            s.jsxs("div", {
              className:"filter-row", children:[
              s.jsxs("span", {className:"badge badge-purple tabular",children:[scout.fv," FV"]}),
              s.jsxs("span", {className:`badge ${scout.risk==="Low"?"badge-green":scout.risk==="High"?"badge-rose":"badge-amber"}`,children:["Risk: ",scout.risk]}),
              s.jsxs("span", {className:"badge badge-sky",children:[scout.level," • ETA ",scout.eta]})]
            })]
          }),
          s.jsx("div", {
            className:"category-board", style:{gridTemplateColumns:"repeat(auto-fill, minmax(96px, 1fr))"}, children:scout.tools.map(t=> {
              const tg=gradeMetric("SCOUT_2080", t.grade);
              return s.jsxs("div", {
                className:`cat-tile tier-${tg.tier}`, style:{background:"var(--surface)"}, children:[
                s.jsxs("div", {
                  className:"cat-tile-top", children:[
                  s.jsx("span", {children:t.name}),
                  s.jsx("span", {className:`badge ${tg.chipClass}`,style:{padding:"0.04rem 0.3rem",fontSize:"0.62rem"},children:tg.label})]
                }),
                s.jsx("div", {className:`tabular ${tg.colorClass}`,style:{fontWeight:800,fontSize:"1.05rem"},children:t.grade}),
                s.jsx("div", {
                  className:"grade-bar-track", children:s.jsx("div", {
                    className:"grade-bar-fill", style:{inlineSize:`${tg.pct}%`,background:tg.barColor}
                  })
                })]
              }, t.name);
            })
          }),
          s.jsx("p", {className:"card-subtitle",style:{color:"var(--text)",fontSize:"0.82rem"},children:scout.summary})]
        }),
        showNw&&s.jsxs("div", {
          style:{display:"flex",flexDirection:"column",gap:"0.5rem"}, children:[
          s.jsxs("div", {
            style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",flexWrap:"wrap"}, children:[
            s.jsx("h2", {style:{fontSize:"0.92rem"},children:"Expert News, Recommendations & Research Feeds"}),
            intelBusy?s.jsx("span", {className:"kpi-sub",children:"Pulling latest feeds…"}):s.jsx("span", {className:"badge badge-neutral",children:"Last 60 days • Newest first"})]
          }),
          s.jsx("div", {
            className:"filter-row", children:researchLinks.map(lk=>s.jsxs("a", {
              className:"btn btn-secondary btn-sm", href:lk.url, target:"_blank", rel:"noreferrer", style:{textDecoration:"none",fontSize:"0.76rem",padding:"0.26rem 0.6rem"}, children:[s.jsx(oy, {size:12}), " ", lk.label]
            }, lk.label))
          }),
          !intelBusy&&(!deepIntel?.news||deepIntel.news.length===0)?s.jsx("p", {
            className:"card-subtitle", children:"No articles from the past 2 months — use the 1-click FanGraphs, Baseball Savant, RotoBaller, or Pitcher List links above for full expert breakdowns."
          }):s.jsx("div", {
            style:{display:"flex",flexDirection:"column",gap:"0.4rem"}, children:(deepIntel?.news??[]).map((item, idx)=>s.jsxs("a", {
              className:"news-feed-item", href:item.url, target:"_blank", rel:"noreferrer", children:[
              s.jsx("strong", {style:{fontSize:"0.84rem",lineHeight:1.35},children:item.title}),
              s.jsxs("div", {
                style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",fontSize:"0.74rem"}, className:"muted", children:[
                s.jsx("span", {className:"badge badge-neutral",children:item.source}),
                s.jsx("span", {children:item.pubDate})]
              })]
            }, `${item.url}-${idx}`))
          })]
        }),
        showHi&&s.jsxs("div", {
          style:{display:"flex",flexDirection:"column",gap:"0.45rem"}, children:[
          s.jsxs("div", {
            style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem"}, children:[
            s.jsx("h2", {
              style:{fontSize:"0.92rem"}, children:"Historical MLB Stats (Year-by-Year)"
            }), histBusy&&s.jsx("span", {className:"kpi-sub",children:"Loading…"})]
          }), !histBusy&&(!hist||hist.seasons.length===0)?s.jsx("p", {
            className:"card-subtitle", children:getMlbPlayerId(f)>=900000?"Minor League prospect — no MLB regular-season stats yet.":"No prior MLB season stats available."
          }):
          s.jsx("div", {
            className:"table-wrapper", style:{maxBlockSize:240}, tabIndex:0, children:s.jsxs("table", {
              className:"data-table", children:[
              s.jsx("thead", {
                children:isPit?s.jsxs("tr", {
                  children:[
                  s.jsx("th", {children:"Year"}),
                  s.jsx("th", {children:"Tm"}),
                  s.jsx("th", {children:"G"}),
                  s.jsx("th", {children:"GS"}),
                  s.jsx("th", {children:"IP"}),
                  s.jsx("th", {children:"W"}),
                  s.jsx("th", {children:"SV"}),
                  s.jsx("th", {children:"K"}),
                  s.jsx("th", {children:"ERA"}),
                  s.jsx("th", {children:"WHIP"})]
                }):s.jsxs("tr", {
                  children:[
                  s.jsx("th", {children:"Year"}),
                  s.jsx("th", {children:"Tm"}),
                  s.jsx("th", {children:"G"}),
                  s.jsx("th", {children:"PA"}),
                  s.jsx("th", {children:"R"}),
                  s.jsx("th", {children:"HR"}),
                  s.jsx("th", {children:"RBI"}),
                  s.jsx("th", {children:"SB"}),
                  s.jsx("th", {children:"AVG"}),
                  s.jsx("th", {children:"OPS"})]
                })
              }),
              s.jsxs("tbody", {
                children:[
                f.proj2027&&s.jsxs("tr", {
                  style:{background:"color-mix(in srgb,var(--sky) 10%,var(--surface))",fontWeight:700}, children:isPit?[
                  s.jsx("th", {children:"2027*"}, 0),
                  s.jsx("td", {children:f.proTeam}, 1),
                  s.jsx("td", {className:"tabular",children:f.proj2027.volume.gp}, 2),
                  s.jsx("td", {className:"tabular",children:f.proj2027.volume.gs}, 3),
                  s.jsx("td", {className:"tabular",children:f.proj2027.volume.ip}, 4),
                  s.jsx("td", {className:"tabular",children:f.proj2027.stats.W??0}, 5),
                  s.jsx("td", {className:"tabular",children:f.proj2027.stats.SV??0}, 6),
                  s.jsx("td", {className:"tabular",children:f.proj2027.stats.K??0}, 7),
                  s.jsx("td", {className:"tabular",children:(f.proj2027.stats.ERA??0).toFixed(2)}, 8),
                  s.jsx("td", {className:"tabular",children:(f.proj2027.stats.WHIP??0).toFixed(2)}, 9)]:[
                  s.jsx("th", {children:"2027*"}, 0),
                  s.jsx("td", {children:f.proTeam}, 1),
                  s.jsx("td", {className:"tabular",children:f.proj2027.volume.gp}, 2),
                  s.jsx("td", {className:"tabular",children:f.proj2027.volume.pa}, 3),
                  s.jsx("td", {className:"tabular",children:f.proj2027.stats.R??0}, 4),
                  s.jsx("td", {className:"tabular",children:f.proj2027.stats.HR??0}, 5),
                  s.jsx("td", {className:"tabular",children:f.proj2027.stats.RBI??0}, 6),
                  s.jsx("td", {className:"tabular",children:f.proj2027.stats.SB??0}, 7),
                  s.jsx("td", {
                    className:"tabular", children:String((f.proj2027.stats.AVG??0).toFixed(3)).replace(/^0/, "")
                  }, 8),
                  s.jsx("td", {
                    className:"tabular", children:String((f.proj2027.stats.OPS??0).toFixed(3)).replace(/^0/, "")
                  }, 9)]
                }, "proj2027"), (hist?.seasons??[]).map(row=>s.jsxs("tr", {
                  children:isPit?[
                  s.jsx("th", {className:"tabular",children:row.season}, 0),
                  s.jsx("td", {children:row.team}, 1),
                  s.jsx("td", {className:"tabular",children:row.stat.gamesPlayed??0}, 2),
                  s.jsx("td", {className:"tabular",children:row.stat.gamesStarted??0}, 3),
                  s.jsx("td", {className:"tabular",children:row.stat.inningsPitched??"0.0"}, 4),
                  s.jsx("td", {className:"tabular",children:row.stat.wins??0}, 5),
                  s.jsx("td", {className:"tabular",children:row.stat.saves??0}, 6),
                  s.jsx("td", {className:"tabular",children:row.stat.strikeOuts??0}, 7),
                  s.jsx("td", {className:"tabular",children:row.stat.era??"—"}, 8),
                  s.jsx("td", {className:"tabular",children:row.stat.whip??"—"}, 9)]:[
                  s.jsx("th", {className:"tabular",children:row.season}, 0),
                  s.jsx("td", {children:row.team}, 1),
                  s.jsx("td", {className:"tabular",children:row.stat.gamesPlayed??0}, 2),
                  s.jsx("td", {className:"tabular",children:row.stat.plateAppearances??row.stat.atBats??0}, 3),
                  s.jsx("td", {className:"tabular",children:row.stat.runs??0}, 4),
                  s.jsx("td", {className:"tabular",children:row.stat.homeRuns??0}, 5),
                  s.jsx("td", {className:"tabular",children:row.stat.rbi??0}, 6),
                  s.jsx("td", {className:"tabular",children:row.stat.stolenBases??0}, 7),
                  s.jsx("td", {className:"tabular",children:row.stat.avg??"—"}, 8),
                  s.jsx("td", {className:"tabular",children:row.stat.ops??"—"}, 9)]
                }, row.season))]
              })]
            })
          })]
        }),
        showNw&&s.jsxs("form", {
          onSubmit:ue, style:{display:"flex",flexDirection:"column",gap:"0.6rem"}, children:[
          s.jsxs("div", {
            style:{display:"flex",alignItems:"center",justifyContent:"space-between"}, children:[
            s.jsxs("h2", {
              style:{fontSize:"0.92rem",display:"inline-flex",alignItems:"center",gap:"0.35rem"}, children:[s.jsx(_v, {size:15}), " Player Notes & Tags"]
            }), U&&s.jsx("span", {className:"badge badge-green",children:"Saved!"})]
          }),
          s.jsx("div", {
            className:"filter-row", children:Zv.map(G=>s.jsx("button", {
              type:"button", className:`pill-btn ${w.includes(G)?"active":""}`, onClick:()=>k(G), children:G
            }, G))
          }),
          s.jsx("textarea", {
            className:"textarea", placeholder:"Scouting notes, keeper target round, trade floor, injury news…", value:h, onChange:G=>p(G.target.value)
          }),
          s.jsx("div", {
            style:{display:"flex",justifyContent:"flex-end"}, children:s.jsx("button", {type:"submit",className:"btn btn-primary btn-sm",children:"Save Note"})
          })]
        })]
      }),
      s.jsxs("div", {
        className:"dialog-footer", children:[
        s.jsxs("button", {
          type:"button", className:`btn btn-sm ${J?"btn-primary":"btn-secondary"}`, onClick:()=>g(f.id), children:[s.jsx(yu, {size:14}), J?"Watchlisted":"Watchlist"]
        }),
        s.jsxs("a", {
          className:"btn btn-secondary btn-sm", href:`https://www.mlb.com/player/${getMlbPlayerId(f)}`, target:"_blank", rel:"noreferrer", style:{textDecoration:"none"}, children:[s.jsx(oy, {size:14}), " MLB.com"]
        }),
        s.jsx("button", {
          type:"button", className:"btn btn-ghost btn-sm", onClick:()=>d.current?.close(), children:"Done"
        })]
      })]
    })
  });
}
function Kv() {
  const {
    isDriveModalOpen:o, setDriveModalOpen:y, driveConfig:f, updateDriveConfig:r, isDriveBusy:S, driveSignedIn:T, syncSmartDrive, syncSaveToDrive:B, syncLoadFromDrive:A, disconnectDrive:_, league:g, replaceLeagueState:d, notice:h, errorMsg:p, clearMessages:w
  }
  =zl(), H=L.useRef(null), [U, j]=L.useState(f.clientId), [O, J]=L.useState(f.fileName||"rosteriq-mlb-league.json"), [$, k]=L.useState(f.autoSync), [ue, G]=L.useState(!1), [pl, setPl]=L.useState(!1), [z, X]=L.useState(null), ee=typeof window<"u"?window.location.origin:"https://barnettjr.github.io", hasId=!!U.trim();
  L.useEffect(()=> {
    const oe=H.current;
    oe&&(o?(j(f.clientId), J(f.fileName||"rosteriq-mlb-league.json"), k(f.autoSync), X(null), oe.open||oe.showModal()):oe.open&&oe.close())
  }, [o, f]), L.useEffect(()=> {
    const oe=H.current;
    if(!oe||"closedBy"in HTMLDialogElement.prototype)return;
    let ge=!1;
    const V=ye=> {
      const Se=oe.getBoundingClientRect();
      return ye.clientX<Se.left||ye.clientX>Se.right||ye.clientY<Se.top||ye.clientY>Se.bottom
    }, te=ye=>{ge=V(ye)}, ie=ye=>{ge&&V(ye)&&oe.close()};
    return oe.addEventListener("pointerdown", te), oe.addEventListener("pointerup", ie), ()=>{oe.removeEventListener("pointerdown",te),oe.removeEventListener("pointerup",ie)}
  }, []);
  const he=()=> {
    const oe= {
      ...f, clientId:U.trim(), fileName:O.trim()||"rosteriq-mlb-league.json", autoSync:$
    };
    return r(oe), oe
  }, be=async()=> {
    try {
      await navigator.clipboard.writeText(ee), G(!0), setTimeout(()=>G(!1), 1800)
    }catch{}
  }, copyLink=async()=> {
    const id=U.trim();
    if(!id)return;
    const url=`${window.location.origin}${window.location.pathname}#driveClientId=${encodeURIComponent(id)}`;
    try {
      await navigator.clipboard.writeText(url), setPl(!0), setTimeout(()=>setPl(!1), 2200)
    }catch{}
  }, xe=()=> {
    const oe=new Blob([Gp(g)], {type:"application/json"}), ge=URL.createObjectURL(oe), V=document.createElement("a");
    V.href=ge, V.download=`rosteriq-mlb-backup-${new Date().toISOString().slice(0,10)}.json`, V.click(), URL.revokeObjectURL(ge), X("Downloaded JSON backup of your MLB league, keepers, trades & notes.")
  }, Be=async oe=> {
    const ge=oe.target.files?.[0];
    if(ge)try {
      const V=kp(await ge.text());
      d(V), X(`Imported "${V.leagueName}" (${V.teams.length} teams) successfully!`)
    }catch(V) {
      X(V instanceof Error?V.message:"Invalid JSON backup.")
    }
  };
  return s.jsxs("dialog", {
    ref:H, className:"app-dialog", "aria-labelledby":"drive-dialog-title", onClose:()=>{H.current&&(H.current.returnValue=""),y(!1)}, closedby:"any", children:[s.jsxs("div", {
      className:"dialog-header", children:[s.jsxs("div", {
        children:[s.jsxs("h1", {
          id:"drive-dialog-title", className:"dialog-title", children:["Google Drive Auto-Sync ",
          s.jsxs("span", {
            className:"badge badge-neutral", style:{verticalAlign:"middle",marginLeft:"0.35rem"}, children:["v", APP_VERSION]
          })]
        }),
        s.jsx("p", {
          className:"card-subtitle", children:"Sign in with Google to sync your MLB league, rosters, keepers, and notes between Mac and phone."
        })]
      }),
      s.jsx("button", {
        type:"button", className:"dialog-close-btn", onClick:()=>H.current?.close(), "aria-label":"Close Google Drive settings", children:s.jsx(Dn, {size:22})
      })]
    }), (h||p)&&s.jsxs("div", {
      style:{padding:"0.75rem 1.2rem 0",display:"flex",flexDirection:"column",gap:"0.45rem"}, children:[h&&s.jsxs("div", {
        className:"banner banner-info", role:"status", children:[s.jsx("span", {children:h}),
        s.jsx("button", {
          type:"button", className:"btn btn-ghost btn-sm", onClick:w, "aria-label":"Dismiss", children:s.jsx(Dn, {size:14})
        })]
      }), p&&s.jsxs("div", {
        className:"banner banner-error", role:"alert", children:[s.jsx("span", {children:p}),
        s.jsx("button", {
          type:"button", className:"btn btn-ghost btn-sm", onClick:w, "aria-label":"Dismiss", children:s.jsx(Dn, {size:14})
        })]
      })]
    }),
    s.jsxs("div", {
      className:"dialog-body", children:[s.jsxs("section", {
        style:{display:"flex",flexDirection:"column",gap:"0.6rem"}, children:[s.jsxs("div", {
          style: {
            display:"flex", alignItems:"center", justifyContent:"space-between", gap:"0.5rem", flexWrap:"wrap"
          }, children:[s.jsx("h2", {
            style:{fontSize:"0.95rem"}, children:"1. Google Account Sync"
          }),
          s.jsx("span", {
            className:`badge ${T?"badge-green":hasId?"badge-sky":"badge-neutral"}`, children:T?"Signed In":hasId?"Ready for Login":"One-Time Setup Needed"
          })]
        }),
        s.jsx("p", {
          className:"card-subtitle", children:"Smart Sync automatically compares timestamps between this device and Google Drive — the newest changes always win, so an older device will never overwrite your latest edits."
        }),
        s.jsxs("div", {
          className:"filter-row", children:[s.jsxs("button", {
            type:"button", className:"btn btn-primary btn-sm", disabled:S||!hasId, onClick:()=> {
              const c=he();
              syncSmartDrive(!0, c)
            }, children:[s.jsx(Sv, {size:15,className:S?"spin":""}), S?"Syncing…":T?"Sync Now (Newest Wins)":"Sign in with Google & Sync"]
          }), hasId&&s.jsxs("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:()=>void copyLink(), title:"Open this link on your phone to auto-configure Google login with zero typing", children:[pl?s.jsx(cy, {size:14}):s.jsx(ry, {size:14}), pl?"Phone Link Copied":"Copy Phone Login Link"]
          }), T&&s.jsxs("button", {
            type:"button", className:"btn btn-ghost btn-sm", onClick:_, children:[s.jsx(vv, {size:14}), " Sign Out"]
          })]
        }),
        s.jsxs("label", {
          style: {
            display:"inline-flex", alignItems:"center", gap:"0.5rem", fontSize:"0.84rem", cursor:"pointer"
          }, children:[s.jsx("input", {
            type:"checkbox", checked:$, onChange:oe=> {
              k(oe.target.checked);
              r({
                ...f, clientId:U.trim(), fileName:O.trim()||"rosteriq-mlb-league.json", autoSync:oe.target.checked
              })
            }
          }),
          s.jsx("span", {children:"Auto-save to Google Drive after changes while signed in"})]
        }), f.lastSyncedAt&&s.jsxs("div", {
          className:"kpi-sub", children:["Last Drive sync: ", new Date(f.lastSyncedAt).toLocaleString()]
        })]
      }),
      s.jsxs("details", {
        className:"drive-details", open:!hasId, children:[s.jsxs("summary", {
          children:[s.jsx("span", {
            children:hasId?"Google Client ID & Advanced Settings":"One-Time Google Client ID Setup (Required by Google)"
          }),
          s.jsx("span", {
            className:"muted", style:{fontSize:"0.75rem"}, children:hasId?"Edit":"Expand"
          })]
        }),
        s.jsxs("div", {
          style:{display:"flex",flexDirection:"column",gap:"0.55rem"}, children:[s.jsxs("p", {
            className:"card-subtitle", children:["Google requires a free ",
            s.jsx("strong", {children:"OAuth 2.0 Web Client ID"}), " (public, no secret) with ",
            s.jsx("strong", {children:"Google Drive API"}), " enabled and this ",
            s.jsx("strong", {children:"Authorized JavaScript Origin"}), ". Once added to ",
            s.jsx("code", {children:"<meta name=\"google-client-id\">"}), " in ",
            s.jsx("code", {children:"index.html"}), ", every device is 1-click Google login."]
          }),
          s.jsxs("div", {
            style: {
              display:"flex", alignItems:"center", justifyContent:"space-between", gap:"0.5rem", flexWrap:"wrap", background:"var(--surface)", border:"1px solid var(--border)", borderRadius:"var(--radius-sm)", padding:"0.45rem 0.65rem", fontSize:"0.8rem"
            }, children:[s.jsx("code", {children:ee}),
            s.jsxs("button", {
              type:"button", className:"btn btn-ghost btn-sm", onClick:()=>void be(), children:[ue?s.jsx(cy, {size:14}):s.jsx(ry, {size:14}), ue?"Copied":"Copy"]
            })]
          }),
          s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",fontSize:"0.8rem"}, children:[s.jsx("span", {className:"muted",children:"Google OAuth Client ID"}),
            s.jsx("input", {
              type:"text", className:"input", autoComplete:"off", placeholder:"1234567890-abcdefg.apps.googleusercontent.com", value:U, onChange:oe=>j(oe.target.value)
            })]
          }),
          s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",fontSize:"0.8rem"}, children:[s.jsx("span", {className:"muted",children:"Google Drive Sync File Name"}),
            s.jsx("input", {type:"text",className:"input",value:O,onChange:oe=>J(oe.target.value)})]
          }),
          s.jsxs("div", {
            className:"filter-row", children:[s.jsx("button", {
              type:"button", className:"btn btn-secondary btn-sm", onClick:he, children:"Save Settings"
            }),
            s.jsxs("button", {
              type:"button", className:"btn btn-ghost btn-sm", disabled:S||!hasId, onClick:()=> {
                const c=he();
                B(!0, c)
              }, children:[s.jsx(cv, {size:14}), " Force Push Local"]
            }),
            s.jsxs("button", {
              type:"button", className:"btn btn-ghost btn-sm", disabled:S||!hasId, onClick:()=> {
                const c=he();
                A(!0, c)
              }, children:[s.jsx(iv, {size:14}), " Force Pull Cloud"]
            })]
          })]
        })]
      }),
      s.jsxs("section", {
        style:{display:"flex",flexDirection:"column",gap:"0.5rem"}, children:[s.jsx("h2", {
          style:{fontSize:"0.95rem"}, children:"2. Offline JSON Backup"
        }),
        s.jsxs("div", {
          className:"filter-row", children:[s.jsxs("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:xe, children:[s.jsx(fv, {size:14}), " Export League (.json)"]
          }),
          s.jsxs("label", {
            className:"btn btn-secondary btn-sm", style:{cursor:"pointer"}, children:[s.jsx(hy, {size:14}), " Import Backup (.json)",
            s.jsx("input", {
              type:"file", accept:"application/json", onChange:oe=>void Be(oe), style:{display:"none"}
            })]
          })]
        }), z&&s.jsx("div", {className:"card-subtitle text-green",children:z})]
      })]
    }),
    s.jsxs("div", {
      className:"dialog-footer", children:[s.jsxs("a", {
        href:"https://console.cloud.google.com/apis/credentials", target:"_blank", rel:"noreferrer", className:"btn btn-secondary btn-sm", style:{textDecoration:"none"}, children:[s.jsx(oy, {size:14}), " Google Cloud Credentials"]
      }),
      s.jsx("button", {
        type:"button", className:"btn btn-primary btn-sm", onClick:()=>H.current?.close(), children:"Done"
      })]
    })]
  })
}
function SeasonArchiveModal() {
  const {
    league:o, isArchiveModalOpen:open, setArchiveModalOpen:setOpen, archiveAndRolloverSeason, restoreSeasonArchive, deleteSeasonArchive
  } = zl();
  const ref = L.useRef(null);
  const [nextSeason, setNextSeason] = L.useState(() => (Number(o.season) || new Date().getFullYear()) + 1);
  const [archiveFirst, setArchiveFirst] = L.useState(!0);
  const [clearRosters, setClearRosters] = L.useState(!0);
  const [clearDraft, setClearDraft] = L.useState(!0);
  const [clearNotesWatchlist, setClearNotesWatchlist] = L.useState(!0);
  const [removeOpponentTeams, setRemoveOpponentTeams] = L.useState(!1);
  const [expandedId, setExpandedId] = L.useState(null);

  L.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open) {
      setNextSeason((Number(o.season) || new Date().getFullYear()) + 1);
      el.open || el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [open, o.season]);

  const archives = Array.isArray(o.seasonArchives) ? o.seasonArchives : [];
  const totalPlayers = (o.teams || []).reduce((sum, t) => sum + (t.roster?.length || 0), 0);

  const downloadArchive = (arch) => {
    const blob = new Blob([JSON.stringify(arch, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rosteriq-archive-${arch.season}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRollover = () => {
    const msg = archiveFirst
      ? `Archive your ${o.season} season (${totalPlayers} rostered players) and start fresh for the ${nextSeason} season?`
      : `Clear your ${o.season} data WITHOUT archiving and roll to ${nextSeason}?`;
    if (!window.confirm(msg)) return;
    archiveAndRolloverSeason({
      nextSeason,
      archiveFirst,
      clearRosters,
      clearDraft,
      clearNotesWatchlist,
      removeOpponentTeams
    });
  };

  return s.jsx("dialog", {
    ref,
    className: "app-dialog",
    "aria-labelledby": "archive-dialog-title",
    onClose: () => { ref.current && (ref.current.returnValue = ""); setOpen(!1); },
    closedby: "any",
    children: s.jsxs(s.Fragment, {
      children: [
        s.jsxs("div", {
          className: "dialog-header",
          children: [
            s.jsxs("div", {
              children: [
                s.jsxs("h1", { id: "archive-dialog-title", className: "dialog-title", children: ["Season Archive & New-Season Rollover"] }),
                s.jsxs("p", { className: "card-subtitle", children: ["Currently tracking ", s.jsx("strong", { children: `${o.season} Season` }), " (", o.teams.length, " teams • ", totalPlayers, " rostered players). Archive & reset cleanly after every draft (2027, 2028, 2029…)."] })
              ]
            }),
            s.jsx("button", {
              type: "button", className: "dialog-close-btn", onClick: () => ref.current?.close(), "aria-label": "Close season archive",
              children: s.jsx(Dn, { size: 22 })
            })
          ]
        }),
        s.jsxs("div", {
          className: "dialog-body",
          children: [
            s.jsxs("section", {
              style: { background: "var(--surface-elev)", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", padding: "0.85rem", display: "flex", flexDirection: "column", gap: "0.65rem" },
              children: [
                s.jsxs("div", {
                  style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" },
                  children: [
                    s.jsxs("strong", { style: { fontSize: "0.94rem" }, children: ["1. Archive ", o.season, " & Start Next Season"] }),
                    s.jsxs("label", {
                      style: { display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.82rem" },
                      children: [
                        s.jsx("span", { className: "muted", children: "New Season:" }),
                        s.jsx("input", {
                          type: "number", className: "input tabular", style: { width: 88, padding: "0.28rem 0.5rem" }, min: 2025, max: 2050, value: nextSeason, onChange: e => setNextSeason(Number(e.target.value) || (Number(o.season) + 1))
                        })
                      ]
                    })
                  ]
                }),
                s.jsxs("div", {
                  style: { display: "flex", flexDirection: "column", gap: "0.4rem", fontSize: "0.84rem" },
                  children: [
                    s.jsxs("label", { style: { display: "inline-flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }, children: [s.jsx("input", { type: "checkbox", checked: archiveFirst, onChange: e => setArchiveFirst(e.target.checked) }), s.jsxs("span", { children: ["Save full ", s.jsx("strong", { children: o.season }), " archive snapshot (rosters, keepers, cheat sheet, trades, notes & watchlist)"] })] }),
                    s.jsxs("label", { style: { display: "inline-flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }, children: [s.jsx("input", { type: "checkbox", checked: clearRosters, onChange: e => setClearRosters(e.target.checked) }), s.jsx("span", { children: "Clear all team rosters so you can upload new post-draft rosters" })] }),
                    s.jsxs("label", { style: { display: "inline-flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }, children: [s.jsx("input", { type: "checkbox", checked: clearDraft, onChange: e => setClearDraft(e.target.checked) }), s.jsx("span", { children: "Reset league keepers, draft cheat sheet & saved trades" })] }),
                    s.jsxs("label", { style: { display: "inline-flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }, children: [s.jsx("input", { type: "checkbox", checked: clearNotesWatchlist, onChange: e => setClearNotesWatchlist(e.target.checked) }), s.jsx("span", { children: "Clear player notes, strategy notes & watchlist" })] }),
                    s.jsxs("label", { style: { display: "inline-flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }, children: [s.jsx("input", { type: "checkbox", checked: removeOpponentTeams, onChange: e => setRemoveOpponentTeams(e.target.checked) }), s.jsx("span", { children: "Also remove opponent team shells (unchecked keeps team names ready for import)" })] })
                  ]
                }),
                s.jsx("button", {
                  type: "button", className: "btn btn-primary", onClick: handleRollover,
                  children: `Archive ${o.season} & Start ${nextSeason} Season`
                })
              ]
            }),
            s.jsxs("section", {
              style: { display: "flex", flexDirection: "column", gap: "0.55rem" },
              children: [
                s.jsxs("h2", { style: { fontSize: "0.94rem" }, children: ["2. Archived Seasons Vault (", archives.length, ")"] }),
                archives.length === 0 ? s.jsx("p", { className: "card-subtitle", children: "No archived seasons yet. When you finish a season or draft, archive it above to store a permanent snapshot synced to Google Drive." }) :
                archives.map(arch => {
                  const isExp = expandedId === arch.id;
                  return s.jsxs("article", {
                    style: { background: "var(--surface-elev)", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", padding: "0.75rem", display: "flex", flexDirection: "column", gap: "0.45rem" },
                    children: [
                      s.jsxs("div", {
                        style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" },
                        children: [
                          s.jsxs("div", {
                            children: [
                              s.jsxs("strong", { style: { fontSize: "0.9rem" }, children: [arch.season, " Season — ", arch.leagueName] }),
                              s.jsxs("div", { className: "kpi-sub", children: ["Archived ", new Date(arch.archivedAt).toLocaleDateString(), " • ", arch.teamCount, " teams • ", arch.playerCount, " players • ", arch.notesCount, " notes"] })
                            ]
                          }),
                          s.jsxs("div", {
                            className: "filter-row",
                            children: [
                              s.jsx("button", { type: "button", className: "btn btn-secondary btn-sm", onClick: () => setExpandedId(isExp ? null : arch.id), children: isExp ? "Hide" : "Inspect" }),
                              s.jsxs("button", { type: "button", className: "btn btn-secondary btn-sm", onClick: () => downloadArchive(arch), children: [s.jsx(fv, { size: 13 }), " JSON"] }),
                              s.jsx("button", { type: "button", className: "btn btn-secondary btn-sm", onClick: () => { if (window.confirm(`Restore ${arch.season} season snapshot as your active league?`)) restoreSeasonArchive(arch.id); }, children: "Restore" }),
                              s.jsx("button", { type: "button", className: "btn btn-danger btn-sm", "aria-label": `Delete ${arch.season} archive`, onClick: () => { if (window.confirm(`Permanently delete ${arch.season} archive?`)) deleteSeasonArchive(arch.id); }, children: s.jsx(Hi, { size: 14 }) })
                            ]
                          })
                        ]
                      }),
                      isExp && arch.snapshot?.teams && s.jsx("div", {
                        style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.4rem", paddingTop: "0.35rem", borderTop: "1px solid var(--border)" },
                        children: arch.snapshot.teams.map(t => s.jsxs("div", {
                          style: { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "0.45rem 0.6rem", fontSize: "0.78rem" },
                          children: [
                            s.jsxs("strong", { children: [t.isUser ? "★ " : "", t.name] }),
                            s.jsxs("div", { className: "kpi-sub", children: [t.roster?.length || 0, " players • ", (t.roster || []).filter(r => r.selectedKeeper || r.isKeeper).length, " keepers"] })
                          ]
                        }, t.id))
                      })
                    ]
                  }, arch.id);
                })
              ]
            })
          ]
        }),
        s.jsx("div", {
          className: "dialog-footer",
          children: s.jsx("button", { type: "button", className: "btn btn-primary btn-sm", onClick: () => ref.current?.close(), children: "Done" })
        })
      ]
    })
  });
}

function Jv() {
  const {
    mlbPlayers:o, league:y, userTeam:f, enabledCategories:r, playerEvals:S, teamProfiles:T, fantasySchedule, selectedWeek, setWeekDates, resetWeekDates, liveMatchup:B, isLoadingMatchupRange:A, refreshMatchupRangeStats:_, updateLeagueMeta:g, updateActiveMatchup:d, setArchiveModalOpen, setActiveTab:p, setInspectedPlayer:w
  }
  =zl(), isMobile=useIsMobile(), [H, U]=L.useState(!1), [mDatesOpen, setMDatesOpen]=L.useState(!1), [showLineupDetail, setShowLineupDetail]=L.useState(!1), j=y.teams.filter(z=>z.id!==f.id), O=j.find(z=>z.id===y.activeMatchup.opponentTeamId)??j[0]??null, J=B?B.swingCategories.filter(z=>z.winner!=="user").map(z=>z.category.key):[], $=Wh(o, y.teams, f, r, S, T, J, {limit:3}), k=y.teams.reduce((z, X)=>z+X.roster.length, 0), ue=T.get(f.id), G=z=> {
    const X=y.enabledCategoryKeys.includes(z);
    if(X&&y.enabledCategoryKeys.length<=2)return;
    const ee=X?y.enabledCategoryKeys.filter(he=>he!==z):[...y.enabledCategoryKeys, z];
    g({enabledCategoryKeys:ee})
  };
  const yahooUrl=buildYahooLeagueUrl(y.yahooLeagueId);
  const cleanYahooId=String(y.yahooLeagueId||"").replace(/[^0-9]/g, "");
  const kpiSection=s.jsxs("section", {
      className:"kpi-grid", "aria-label":"League summary", children:[s.jsxs("div", {
        className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"My Roster"}),
        s.jsx("span", {className:"kpi-value tabular",children:f.roster.length}),
        s.jsxs("span", {
          className:"kpi-sub", children:[y.teams.length, " team", y.teams.length===1?"":"s", " • ", k, " total rostered"]
        })]
      }),
      s.jsxs("div", {
        className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"Matchup Score"}),
        s.jsx("span", {
          className:`kpi-value tabular ${B?B.userWins>B.oppWins?"text-green":B.userWins<B.oppWins?"text-rose":"":""}`, children:B?`${B.userWins}-${B.oppWins}${B.ties?`-${B.ties}`:""}`:"—"
        }),
        s.jsx("span", {className:"kpi-sub",children:O?`vs ${O.name}`:"Add an opponent team to track H2H"})]
      }),
      s.jsxs("div", {
        className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"Live MLB Pool"}),
        s.jsx("span", {
          className:"kpi-value tabular text-sky", children:Math.max(0, o.length-k).toLocaleString()
        }),
        s.jsx("span", {className:"kpi-sub",children:"Available MLB Free Agents"})]
      }),
      yahooUrl?s.jsxs("a", {
        href:yahooUrl, target:"_blank", rel:"noreferrer", className:"kpi-tile kpi-tile-clickable", style:{textDecoration:"none",color:"inherit"}, children:[
          s.jsx("span", {className:"kpi-label",children:"Yahoo Fantasy"}),
          s.jsxs("span", {className:"kpi-value",style:{fontSize:"1.02rem",color:"var(--purple)",display:"inline-flex",alignItems:"center",gap:"0.3rem"},children:["Open League ", s.jsx(oy, {size:16})]}),
          s.jsxs("span", {className:"kpi-sub tabular",children:[cleanYahooId?`League #${cleanYahooId}`:"Linked League"," • Tap to launch"]})
        ]
      }):s.jsxs("button", {
        type:"button", className:"kpi-tile kpi-tile-clickable", onClick:()=>U(!0), children:[
          s.jsx("span", {className:"kpi-label",children:"Yahoo Fantasy"}),
          s.jsx("span", {className:"kpi-value",style:{fontSize:"1.02rem",color:"var(--sky)"},children:"+ Link League"}),
          s.jsx("span", {className:"kpi-sub",children:"Add Yahoo League ID in settings"})
        ]
      })]
    });
  return s.jsxs("div", {
    style:{display:"flex",flexDirection:"column",gap:"1.1rem"}, children:[k===0&&s.jsx("section", {
      className:"card", style:{borderColor:"color-mix(in srgb, var(--accent) 45%, transparent)"}, children:s.jsxs("div", {
        className:"card-header", children:[s.jsxs("div", {
          children:[s.jsxs("h1", {
            className:"card-title", children:[s.jsx(hy, {size:18,className:"text-green"}), "Ready for Your MLB League (", o.length.toLocaleString(), " Live MLB Players Loaded)"]
          }),
          s.jsxs("p", {
            className:"card-subtitle", children:["No fake demo rosters — import your real league via ",
            s.jsx("strong", {children:"CSV"}), ", scan a", " ",
            s.jsx("strong", {children:"roster screenshot"}), ", or search & add MLB players manually. Every unrostered MLB player automatically becomes your live Free Agent pool!"]
          })]
        }),
        s.jsxs("button", {
          type:"button", className:"btn btn-primary btn-sm", onClick:()=>p("roster"), children:["Import or Build Rosters ",
          s.jsx(du, {size:14})]
        })]
      })
    }),
    !isMobile&&kpiSection,
    s.jsxs("section", {
      className:"card", children:[s.jsxs("div", {
        className:"card-header", children:[s.jsxs("div", {
          children:[s.jsxs("h2", {
            className:"card-title", children:[s.jsx(Vv, {size:18,className:"text-green"}), isMobile?"Predictive Matchup":"Predictive Weekly Matchup Forecast",
            s.jsxs("span", {className:"badge badge-sky",children:[fantasySchedule.season, fantasySchedule.isOffseason?" Upcoming":" Active"]})]
          }),
          !isMobile&&s.jsxs("p", {
            className:"card-subtitle", children:["Projects upcoming Mon–Sun fantasy weeks (22 Reg + 3 Playoff, no MLB postseason) using ",
            s.jsx("strong", {children:"daily active starters only"}), " — bench hitters sit out and pitchers rotate daily."]
          })]
        }),
        s.jsxs("div", {
          className:"filter-row", children:[
            s.jsxs("button", {
              type:"button", className:"btn btn-secondary btn-sm", onClick:()=>U(z=>!z), children:[s.jsx(Tv, {size:15}), isMobile?"Settings":" League & Settings"]
            })
          ]
        })]
      }), H&&s.jsxs("div", {
        style: {
          background:"var(--surface-elev)", border:"1px solid var(--border)", borderRadius:"var(--radius-md)", padding:"0.9rem", display:"flex", flexDirection:"column", gap:"0.7rem"
        }, children:[s.jsxs("div", {
          style: {
            display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(180px, 1fr))", gap:"0.6rem"
          }, children:[s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",fontSize:"0.8rem"}, children:[s.jsx("span", {className:"muted",children:"League Name"}),
            s.jsx("input", {
              type:"text", className:"input", value:y.leagueName, onChange:z=>g({leagueName:z.target.value})
            })]
          }),
          s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",fontSize:"0.8rem"}, children:[s.jsx("span", {className:"muted",children:"Yahoo Fantasy League ID (or URL)"}),
            s.jsx("input", {
              type:"text", className:"input tabular", placeholder:"e.g. 12345", value:y.yahooLeagueId??"", onChange:z=>g({yahooLeagueId:z.target.value})
            }),
            canInstallPwa&&s.jsxs("button", {
            type:"button", className:"m-player-card", style:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",textAlign:"left",borderColor:"color-mix(in srgb, var(--accent) 55%, var(--border))"}, onClick:()=>{setMoreOpen(!1);void installPwa()}, children:[
              s.jsxs("div", {
                children:[
                  s.jsx("div", {style:{fontWeight:700,fontSize:"0.86rem"},children:"Install RosterIQ App"}),
                  s.jsx("div", {className:"kpi-sub",children:"Add standalone icon to your Android home screen"})
                ]
              }),
              s.jsxs("span", {className:"badge badge-green",children:[s.jsx(fv, {size:13}), " Install"]})
            ]
          }),
          yahooUrl&&s.jsxs("a", {
              href:yahooUrl, target:"_blank", rel:"noreferrer", style:{fontSize:"0.74rem",color:"var(--sky)",display:"inline-flex",alignItems:"center",gap:"0.25rem",marginTop:"0.15rem"}, children:[s.jsx(oy, {size:12}), " Test link: ", yahooUrl.replace(/^https?:\/\//, "")]
            })]
          })]
        }),
        s.jsx(FantasyProsApiKeyBox, {}),
        s.jsxs("div", {
          children:[s.jsxs("div", {
            className:"kpi-label", style:{marginBottom:"0.4rem"}, children:["Active MLB Scoring Categories (", r.length, ")"]
          }),
          s.jsx("div", {
            className:"filter-row", children:eo.map(z=> {
              const X=y.enabledCategoryKeys.includes(z.key);
              return s.jsx("button", {
                type:"button", className:`pill-btn ${X?"active":""}`, onClick:()=>G(z.key), children:z.key
              }, z.key)
            })
          })]
        }),
        s.jsxs("div", {
          style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",flexWrap:"wrap",paddingTop:"0.45rem",borderTop:"1px solid var(--border)"}, children:[
            s.jsxs("span", {className:"kpi-sub",children:["Current Season: ", s.jsx("strong", {children:y.season}), " • ", (y.seasonArchives||[]).length, " archived season", (y.seasonArchives||[]).length===1?"":"s"]}),
            s.jsxs("button", {type:"button",className:"btn btn-secondary btn-sm",onClick:()=>setArchiveModalOpen(!0),children:[s.jsx(fv, {size:14}), " Archive Season / Rollover"]})
          ]
        })]
      }), j.length>0?s.jsxs(s.Fragment, {
        children:[
        isMobile&&B&&s.jsxs("div", {
          style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",background:"var(--surface-elev)",border:"1px solid var(--border)",borderRadius:"var(--radius-md)",padding:"0.65rem 0.8rem"}, children:[
            s.jsxs("div", {style:{minInlineSize:0},children:[s.jsx("div", {style:{fontWeight:800,fontSize:"0.84rem"},children:f.name}), s.jsx("div", {className:"kpi-sub tabular",children:selectedWeek?.shortLabel||"Wk 1"})]}),
            s.jsx("div", {className:`tabular ${B.userWins>B.oppWins?"text-green":B.userWins<B.oppWins?"text-rose":""}`,style:{fontSize:"1.45rem",fontWeight:900},children:`${B.userWins}-${B.oppWins}${B.ties?`-${B.ties}`:""}`}),
            s.jsxs("div", {style:{textAlign:"right",minInlineSize:0},children:[s.jsx("div", {style:{fontWeight:700,fontSize:"0.8rem"},children:O?.name||"Opp"}), s.jsx("button", {type:"button",className:"btn btn-ghost btn-sm",style:{padding:"0.1rem 0.25rem",minBlockSize:"auto",fontSize:"0.72rem",color:"var(--sky)"},onClick:()=>setMDatesOpen(v=>!v),children:mDatesOpen?"Hide ▴":"Week / Opp ▾"})]})
          ]
        }),
        (!isMobile||mDatesOpen)&&s.jsxs("div", {
          style: {
            display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(150px, 1fr))", gap:"0.6rem", alignItems:"end"
          }, children:[s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",fontSize:"0.8rem"}, children:[s.jsx("span", {className:"muted",children:"Upcoming Fantasy Week (22 Reg + 3 PO)"}),
            s.jsx("select", {
              className:"select", value:String(selectedWeek?.weekNum??1), onChange:z=> {
                const wn=Number(z.target.value);
                const wk=fantasySchedule.upcomingWeeks.find(x=>x.weekNum===wn);
                if(wk)d({weekNum:wk.weekNum,startDate:wk.startDate,endDate:wk.endDate,weekLabel:wk.label});
              }, children:fantasySchedule.upcomingWeeks.map(wk=>s.jsx("option", {value:String(wk.weekNum),children:`${wk.label} (${wk.startDate.slice(5)}–${wk.endDate.slice(5)})`}, wk.weekNum))
            })]
          }),
          s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",fontSize:"0.8rem"}, children:[s.jsx("span", {className:"muted",children:"Opponent"}),
            s.jsx("select", {
              className:"select", value:O?.id??"", onChange:z=>d({opponentTeamId:z.target.value}), children:j.map(z=>s.jsxs("option", {value:z.id,children:[z.name," (",z.roster.length," players)"]}, z.id))
            })]
          }),
          s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",fontSize:"0.8rem"}, children:[s.jsx("span", {className:"muted",children:"Start (Mon / Custom)"}),
            s.jsx("input", {
              type:"date", className:"input", value:selectedWeek?.startDate??"", onChange:z=>selectedWeek&&setWeekDates(fantasySchedule.season, selectedWeek.weekNum, z.target.value, selectedWeek.endDate)
            })]
          }),
          s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",fontSize:"0.8rem"}, children:[s.jsx("span", {className:"muted",children:"End (Sun / Custom)"}),
            s.jsx("input", {
              type:"date", className:"input", value:selectedWeek?.endDate??"", onChange:z=>selectedWeek&&setWeekDates(fantasySchedule.season, selectedWeek.weekNum, selectedWeek.startDate, z.target.value)
            })]
          }),
          s.jsxs("div", {
            className:"filter-row", children:[
              s.jsxs("button", {
                type:"button", className:"btn btn-secondary btn-sm", disabled:A, onClick:()=>void _(selectedWeek), children:[s.jsx(ev, {size:14}), A?"Syncing…":"Sync MLB Sched"]
              }),
              selectedWeek?.isCustomDates&&s.jsx("button", {
                type:"button", className:"btn btn-ghost btn-sm", onClick:()=>resetWeekDates(fantasySchedule.season, selectedWeek.weekNum), children:"Reset Mon–Sun"
              })
            ]
          })]
        }), B&&s.jsxs(s.Fragment, {
          children:[
          s.jsxs("div", {
            style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",flexWrap:"wrap",background:"var(--surface-elev)",border:"1px solid var(--border)",borderRadius:"var(--radius-sm)",padding:"0.5rem 0.7rem",fontSize:"0.78rem"}, children:[
              s.jsxs("div", {
                className:"filter-row", style:{gap:"0.35rem"}, children:[
                  s.jsx("span", {className:`badge ${B.usingLiveSchedule?"badge-green":"badge-sky"}`,children:B.usingLiveSchedule?"Official MLB Schedule":"Projected MLB Schedule"}),
                  s.jsxs("span", {className:"tabular",children:[s.jsx("strong", {children:B.userLineup.activeBatterGames}), " active batter-G (", B.userLineup.benchedBatterGames, " bench excluded) • ", s.jsx("strong", {children:B.userLineup.activeSpStarts}), " SP starts • ", s.jsx("strong", {children:B.userLineup.activeRpApps}), " RP apps"]})
                ]
              }),
              s.jsx("button", {
                type:"button", className:"btn btn-ghost btn-sm", style:{padding:"0.12rem 0.4rem",minBlockSize:"auto",fontSize:"0.74rem",color:"var(--sky)"}, onClick:()=>setShowLineupDetail(v=>!v), children:showLineupDetail?"Hide Lineup ▴":"Active vs Bench ▾"
              })
            ]
          }),
          showLineupDetail&&s.jsxs("div", {
            style:{background:"var(--surface-elev)",border:"1px solid var(--border)",borderRadius:"var(--radius-md)",padding:"0.7rem",display:"flex",flexDirection:"column",gap:"0.45rem",fontSize:"0.78rem"}, children:[
              s.jsxs("strong", {children:[f.name, " — Daily Active Lineup vs Bench (", selectedWeek?.label, ")"]}),
              s.jsx("div", {
                className:"filter-row", children:B.userLineup.playerBreakdown.slice(0, 28).map(item=>s.jsxs("span", {
                  className:`badge ${item.activeGames>0?"badge-green":"badge-neutral"} tabular`, title:item.benchedGames>0?`${item.benchedGames} scheduled games sat on bench (not counted)`:"All scheduled games active", children:[item.player.name, " (", item.role==="Hitter"?`${item.activeGames}G${item.benchedGames>0?` / ${item.benchedGames} BN`:""}`:`${item.activeGames} ${item.role==="SP"?"GS":"App"}`, ")"]
                }, item.player.id))
              })
            ]
          }),
          s.jsx("div", {
            className:`category-board ${isMobile?"m-cat-3":""}`, children:B.rows.map(z=>s.jsxs("div", {
              className:`cat-tile ${z.winner==="user"?"win":z.winner==="opp"?"loss":""} ${z.isClose?"swing":""}`, children:[s.jsxs("div", {
                className:"cat-tile-top", children:[s.jsx("span", {children:z.category.key}), z.isClose?s.jsx("span", {className:"text-amber",children:isMobile?"SWG":"SWING"}):s.jsx("span", {
                  className:z.winner==="user"?"text-green":z.winner==="opp"?"text-rose":"muted", children:isMobile?(z.winner==="user"?"W":z.winner==="opp"?"L":"T"):(z.winner==="user"?"WIN":z.winner==="opp"?"LOSS":"TIE")
                })]
              }),
              s.jsxs("div", {
                className:"cat-tile-scores tabular", children:[s.jsx("span", {
                  className:z.winner==="user"?"text-green":z.winner==="opp"?"text-rose":"", children:ya(z.userVal, z.category)
                }),
                s.jsx("span", {className:"cat-opp-val",children:ya(z.oppVal,z.category)})]
              }),
              !isMobile&&s.jsxs("div", {className:"kpi-sub tabular",children:["Proj margin: ",z.marginText]})]
            }, z.category.key))
          }), J.length>0&&s.jsxs("div", {
            className:"banner banner-warn", children:[s.jsxs("span", {
              children:[s.jsx("strong", {children:"Flippable Swing Categories:"}), " ", J.join(", ")]
            }),
            s.jsxs("button", {
              type:"button", className:"btn btn-primary btn-sm", onClick:()=>p("waivers"), children:["Target on Waivers ",
              s.jsx(du, {size:14})]
            })]
          })]
        })]
      }):s.jsxs("p", {
        className:"card-subtitle", children:["Add at least one opponent team in ",
        s.jsx("strong", {children:"Rosters & Import"}), " to compare head-to-head matchups and league category ranks."]
      })]
    }),
    isMobile&&kpiSection,
    s.jsxs("div", {
      className:"split-grid", children:[s.jsxs("section", {
        className:"card", children:[s.jsxs("div", {
          className:"card-header", children:[s.jsxs("div", {
            children:[s.jsxs("h2", {
              className:"card-title", children:[s.jsx(gu, {size:18,className:"text-sky"}), "Top Available MLB Free Agents"]
            }),
            s.jsxs("p", {
              className:"card-subtitle", children:["Live unrostered MLB leaders", ue?.needs.length?` tailored to your needs (${ue.needs.slice(0,4).join(", ")})`:""]
            })]
          }),
          s.jsxs("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:()=>p("waivers"), children:["All Free Agents ",
            s.jsx(du, {size:14})]
          })]
        }),
        s.jsxs("div", {
          style:{display:"flex",flexDirection:"column",gap:"0.6rem"}, children:[$.map(z=>s.jsxs("div", {
            style: {
              background:"var(--surface-elev)", border:"1px solid var(--border)", borderRadius:"var(--radius-md)", padding:"0.75rem 0.9rem", display:"flex", flexDirection:"column", gap:"0.3rem"
            }, children:[s.jsxs("div", {
              style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"0.5rem"}, children:[s.jsxs("div", {
                style:{display:"flex",alignItems:"center",gap:"0.45rem",flexWrap:"wrap"}, children:[s.jsx("button", {
                  type:"button", className:"player-btn", onClick:()=>w(z.player), children:z.player.name
                }),
                s.jsx("span", {className:"badge badge-sky",children:z.player.positions.join("/")}),
                s.jsx("span", {className:"badge badge-neutral",children:z.player.proTeam}), z.evaluation.isHot&&s.jsxs("span", {
                  className:"badge badge-amber", children:[s.jsx(io, {size:11}), " Hot"]
                })]
              }),
              s.jsxs("span", {className:"badge badge-green tabular",children:[z.pickupScore," Fit"]})]
            }),
            s.jsx("div", {className:"card-subtitle",children:z.reasons[0]}), z.suggestedDrop&&s.jsxs("div", {
              className:"kpi-sub", children:["Drop candidate: ",
              s.jsx("strong", {children:z.suggestedDrop.player.name}), " (",
              s.jsxs("span", {
                className:z.suggestedDrop.netGain>=0?"text-green":"text-rose", children:[z.suggestedDrop.netGain>=0?`+${z.suggestedDrop.netGain}`:z.suggestedDrop.netGain, " val"]
              }), ")"]
            })]
          }, z.player.id)), $.length===0&&s.jsx("p", {className:"card-subtitle",children:"Loading live MLB player pool…"})]
        })]
      }),
      s.jsxs("section", {
        className:"card", children:[s.jsxs("div", {
          className:"card-header", children:[s.jsxs("div", {
            children:[s.jsxs("h2", {
              className:"card-title", children:[s.jsx(wv, {size:18,className:"text-amber"}), "League Power Rankings"]
            }),
            s.jsx("p", {
              className:"card-subtitle", children:"Live team power rankings updated from MLB stats & 2027 projections"
            })]
          }),
          s.jsxs("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:()=>p("roster"), children:["Manage Teams ",
            s.jsx(du, {size:14})]
          })]
        }),
        s.jsx("div", {
          className:"table-wrapper", tabIndex:0, role:"region", "aria-label":"League power rankings", children:s.jsxs("table", {
            className:"data-table", children:[s.jsx("thead", {
              children:s.jsxs("tr", {
                children:[s.jsx("th", {children:"Team"}),
                s.jsx("th", {children:"Players"}),
                s.jsx("th", {children:"Power"})]
              })
            }),
            s.jsx("tbody", {
              children:[...y.teams].sort((a, b)=>(T.get(b.id)?.totalValue??0)-(T.get(a.id)?.totalValue??0)).map((z, idx)=> {
                const X=T.get(z.id);
                return s.jsxs("tr", {
                  children:[s.jsx("th", {
                    children:s.jsxs("span", {
                      style:{display:"inline-flex",alignItems:"center",gap:"0.35rem"}, children:[s.jsxs("span", {className:"muted tabular",style:{fontSize:"0.75rem",fontWeight:700},children:["#",idx+1]}), z.name, z.isUser&&s.jsx("span", {className:"badge badge-green",children:"YOU"})]
                    })
                  }),
                  s.jsx("td", {className:"tabular muted",children:z.roster.length}),
                  s.jsx("td", {
                    className:"tabular", style:{fontWeight:800}, children:X?.totalValue??0
                  })]
                }, z.id)
              })
            })]
          })
        })]
      })]
    })]
  })
}
function Pr(o, y) {
  const f=[];
  let r="", S=!1;
  for(let T=0; T<o.length; T++) {
    const B=o[T];
    B==='"'?S&&o[T+1]==='"'?(r+='"', T++):S=!S:B===y&&!S?(f.push(r.trim()), r=""):r+=B
  }
  return f.push(r.trim()), f
}
function $v(o, y) {
  const f=o.split(/\r?\n/).map(U=>U.trim()).filter(Boolean);
  if(f.length===0)return[];
  const r=f[0], S=r.includes("	")?"	":r.includes(",")?",":"";
  if(!S)return f.map((U, j)=> {
    const O=Ri(U, y);
    return {
      id:`csv-${j}`, rawName:U, matchedPlayer:O?.player??null, confidence:O?.confidence??0, selected:!!O
    }
  });
  const T=Pr(r, S).map(U=>U.toLowerCase()), B=T.some(U=>["player", "name", "player name", "team", "fantasy team", "owner", "round", "keeper", "salary", "pos", "slot"].some(j=>U.includes(j)));
  let A=T.findIndex(U=>U.includes("player")||U==="name"), _=T.findIndex(U=>U.includes("fantasy")||U==="team"||U.includes("owner")||U.includes("manager")), g=T.findIndex(U=>U.includes("slot")||U==="pos"||U.includes("position")), d=T.findIndex(U=>U.includes("round")||U==="rd"||U.includes("keeper")), h=T.findIndex(U=>U.includes("salary")||U.includes("cost")||U.includes("$")), p=T.findIndex(U=>U.includes("year"));
  const w=B?f.slice(1):f;
  if(B)A===-1&&(A=0);
  else {
    A=0;
    const U=Pr(w[0], S);
    if(U.length>=2) {
      const j=Ri(U[0], y), O=Ri(U[1], y);
      !j&&O&&(_=0, A=1)
    }
  }
  const H=[];
  return w.forEach((U, j)=> {
    const O=Pr(U, S), J=(O[A]||"").trim();
    if(!J)return;
    const $=_>=0&&(O[_]||"").trim()||void 0, k=g>=0&&(O[g]||"").trim()||void 0, ue=d>=0?(O[d]||"").replace(/[^0-9]/g, ""):"", G=h>=0?(O[h]||"").replace(/[^0-9.]/g, ""):"", z=p>=0?(O[p]||"").replace(/[^0-9]/g, ""):"", X=Ri(J, y, k);
    H.push({
      id:`csv-${j}`, rawName:J, teamName:$, slot:k, draftRound:ue?Number(ue):void 0, auctionSalary:G?Number(G):void 0, yearsKept:z?Number(z):void 0, matchedPlayer:X?.player??null, confidence:X?.confidence??0, selected:!!X
    })
  }), H
}
const Kh="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
function Iv() {
  return window.Tesseract?Promise.resolve():new Promise((o, y)=> {
    const f=document.querySelector(`script[src="${Kh}"]`);
    if(f) {
      f.addEventListener("load", ()=>o(), {once:!0}), f.addEventListener("error", ()=>y(new Error("Failed to load OCR engine.")), {once:!0});
      return
    }
    const r=document.createElement("script");
    r.src=Kh, r.async=!0, r.onload=()=>o(), r.onerror=()=>y(new Error("Could not load client-side OCR engine (Tesseract.js).")), document.head.appendChild(r)
  })
}
async function Fv(o, y, f) {
  if(f?.(5, "Loading in-browser OCR engine…"), await Iv(), !window.Tesseract)throw new Error("OCR engine unavailable.");
  f?.(15, "Reading roster screenshot…");
  const S=(await window.Tesseract.recognize(o, "eng", {
    logger:A=> {
      if(typeof A.progress=="number") {
        const _=Math.round(15+A.progress*80);
        f?.(_, A.status||"Scanning text…")
      }
    }
  })).data.text||"";
  f?.(98, "Matching MLB players…");
  const B=Tp(S, y).map((A, _)=>({
    id:`ocr-${_}-${A.player.id}`, rawName:A.rawLine, matchedPlayer:A.player, confidence:A.confidence, selected:!0
  }));
  return f?.(100, `Matched ${B.length} MLB players`), {
    rawText:S, rows:B
  }
}
const Wv=`Team,Player,Slot,Draft Round,Years Kept
My Squad,Shohei Ohtani (Batter),Util,1,0
My Squad,Elly De La Cruz,SS,9,1
My Squad,Paul Skenes,SP,13,1
Rival Team,Shohei Ohtani (Pitcher),SP,2,0
Rival Team,Aaron Judge,OF,1,0
Rival Team,Tarik Skubal,SP,4,0`;
function Pv() {
  const {
    mlbPlayers:o, playersById:y, league:f, userTeam:r, enabledCategories:S, playerEvals:T, teamProfiles:B, addTeam:A, renameTeam:_, setUserTeamId:g, deleteTeam:d, assignPlayerToTeam:h, bulkImportPlayers:p, getPlayerNote:w, setInspectedPlayer:H, setArchiveModalOpen, rosterSubDefault, setRosterSubDefault
  }
  =zl(), isMobile=useIsMobile(), [mView, setMView]=L.useState("cards"), [mTeamEdit, setMTeamEdit]=L.useState(!1), [U, j]=L.useState(rosterSubDefault||"manage"), [O, J]=L.useState(r.id), [$, k]=L.useState("all"), [rosterCopied, setRosterCopied]=L.useState(!1), [rosterSort, toggleRosterSort]=useTableSort("val", "desc"), [ue, G]=L.useState(""), [z, X]=L.useState(""), [ee, he]=L.useState(""), [be, xe]=L.useState(""), [Be, oe]=L.useState(r.id), [ge, V]=L.useState(!1), [te, ie]=L.useState([]), [ye, Se]=L.useState(r.id), [tt, Q]=L.useState(!1), [re, v]=L.useState(null), [Z, ce]=L.useState(null), [ae, Ee]=L.useState([]), [P, je]=L.useState(""), I=L.useMemo(()=>f.teams.find(R=>R.id===O)??r, [f.teams, O, r]);
  L.useEffect(()=>{if(rosterSubDefault&&rosterSubDefault!==U){j(rosterSubDefault);setRosterSubDefault("manage")}}, [rosterSubDefault]);
  L.useEffect(()=>{X(I.name)}, [I.id, I.name]), L.useEffect(()=> {
    if(U!=="screenshot")return;
    const R=pe=> {
      const qe=pe.clipboardData?.items;
      if(qe) {
        for(const He of qe)if(He.type.startsWith("image/")) {
          const dt=He.getAsFile();
          if(dt) {
            pe.preventDefault(), ml(dt);
            break
          }
        }
      }
    };
    return window.addEventListener("paste", R), ()=>window.removeEventListener("paste", R)
  }, [U, o]);
  const fe=L.useMemo(()=> {
    const R=new Map;
    for(const pe of f.teams)for(const qe of pe.roster)R.set(qe.playerId, pe.name);
    return R
  }, [f.teams]), ht=L.useMemo(()=> {
    const R=ee.trim().toLowerCase();
    return R.length<2?[]:o.filter(pe=>pe.name.toLowerCase().includes(R)||pe.proTeam.toLowerCase().includes(R)||pe.positions.some(qe=>qe.toLowerCase()===R)).slice(0, 10)
  }, [o, ee]), Yt=L.useMemo(()=> {
    const base=I.roster.map(R=>({entry:R,player:y.get(R.playerId)})).filter(R=>!!R.player).filter(({player:R})=>$==="hitters"?R.isHitter:$==="pitchers"?R.isPitcher:!0);
    return[...base].sort((a, b)=> {
      const mul=rosterSort.dir==="asc"?1:-1;
      if(rosterSort.key==="name")return a.player.name.localeCompare(b.player.name)*mul;
      if(rosterSort.key==="pos")return a.player.positions.join("/").localeCompare(b.player.positions.join("/"))*mul;
      if(rosterSort.key==="val")return((T.get(a.player.id)?.compositeScore??0)-(T.get(b.player.id)?.compositeScore??0))*mul;
      return compareByStat(a.player, b.player, rosterSort.key, rosterSort.dir);
    });
  }, [I.roster, y, $, rosterSort, T]), Ct=L.useMemo(()=>$==="pitchers"?S.filter(R=>R.group==="pitching"):$==="hitters"?S.filter(R=>R.group==="batting"):S.slice(0, 6), [S, $]), copyRosterText=async()=> {
    const txt=formatRosterAsText(I, Yt.map(x=>x.player), T);
    try {
      await navigator.clipboard.writeText(txt);
      setRosterCopied(!0);
      setTimeout(()=>setRosterCopied(!1), 2000);
    }catch{}
  }, ft=B.get(I.id), nt=R=> {
    if(R.preventDefault(), !ue.trim())return;
    const pe=A(ue.trim());
    J(pe.id), G("")
  }, Le=R=> {
    xe(R), ie($v(R, o))
  }, Rt=async R=> {
    const pe=R.target.files?.[0];
    if(!pe)return;
    const qe=await pe.text();
    Le(qe)
  }, ml=async R=> {
    ce(null), Ee([]), je("");
    try {
      const pe=await Fv(R, o, (qe, He)=>v({pct:qe,status:He}));
      je(pe.rawText), Ee(pe.rows), pe.rows.length===0&&ce("OCR finished but found 0 MLB player names. Try cropping closer to the player list.")
    }catch(pe) {
      ce(pe instanceof Error?pe.message:"Screenshot scan failed.")
    }finally {
      v(null)
    }
  }, Gt=(R, pe, qe)=> {
    const He=R.filter(dt=>dt.selected&&dt.matchedPlayer).map(dt=>({
      playerId:dt.matchedPlayer.id, teamName:dt.teamName, slot:dt.slot, draftRound:dt.draftRound, auctionSalary:dt.auctionSalary, yearsKept:dt.yearsKept
    }));
    He.length!==0&&(p(He, pe, qe), j("manage"), J(pe))
  };
  return s.jsxs("div", {
    style:{display:"flex",flexDirection:"column",gap:"1.1rem"}, children:[s.jsx("section", {
      className:"card", children:s.jsxs("div", {
        className:"card-header", children:[s.jsxs("div", {
          children:[s.jsxs("h1", {
            className:"card-title", children:[s.jsx(gy, {size:18,className:"text-sky"}), "MLB Rosters, Shifting & Importers"]
          }),
          s.jsx("p", {
            className:"card-subtitle", children:"Build and maintain your single MLB league via manual shifting, CSV upload, or roster screenshot OCR — backed by live official MLB stats."
          })]
        }),
        s.jsxs("div", {
          className:"filter-row", children:[
          s.jsxs("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:()=>setArchiveModalOpen(!0), children:[s.jsx(fv, {size:14}), " Archive ", f.season, " / New Season"]
          }),
          s.jsxs("div", {
            className:"subtabs", role:"tablist", children:[s.jsx("button", {
              type:"button", role:"tab", "aria-selected":U==="manage", className:`subtab ${U==="manage"?"active":""}`, onClick:()=>j("manage"), children:"Manage & Shift"
            }),
            s.jsxs("button", {
              type:"button", role:"tab", "aria-selected":U==="csv", className:`subtab ${U==="csv"?"active":""}`, onClick:()=>j("csv"), children:[s.jsx(Qh, {size:14}), " CSV / Paste Import"]
            }),
            s.jsxs("button", {
              type:"button", role:"tab", "aria-selected":U==="screenshot", className:`subtab ${U==="screenshot"?"active":""}`, onClick:()=>j("screenshot"), children:[s.jsx(Wr, {size:14}), " Screenshot OCR"]
            })]
          })]
        })]
      })
    }), U==="manage"&&s.jsxs(s.Fragment, {
      children:[s.jsxs("section", {
        className:"card", children:[s.jsxs("div", {
          className:"card-header", children:[s.jsxs("h2", {
            className:"card-title", style:{fontSize:"0.98rem"}, children:["League Teams (", f.teams.length, ")"]
          }),
          s.jsxs("form", {
            onSubmit:nt, style:{display:"flex",gap:"0.45rem",flexWrap:"wrap"}, children:[s.jsx("input", {
              type:"text", className:"input", style:{flex:"1 1 150px",minInlineSize:0}, placeholder:"Add opponent team…", value:ue, onChange:R=>G(R.target.value)
            }),
            s.jsxs("button", {
              type:"submit", className:"btn btn-primary btn-sm", children:[s.jsx(fy, {size:14}), " Add Team"]
            })]
          })]
        }),
        s.jsx("div", {
          className:isMobile?"mobile-chip-strip":"filter-row", role:"tablist", "aria-label":"Select fantasy team", children:f.teams.map(R=>s.jsxs("button", {
            type:"button", role:"tab", "aria-selected":I.id===R.id, className:`pill-btn ${I.id===R.id?"active":""}`, onClick:()=>J(R.id), children:[R.isUser?`★ ${R.name}`:R.name, " (", R.roster.length, ")"]
          }, R.id))
        }),
        isMobile&&s.jsxs("button", {
          type:"button", className:"m-accordion-btn", onClick:()=>setMTeamEdit(v=>!v), children:[
            s.jsxs("span", {children:["Team Settings & Category Profile (", I.name, ")"]}),
            s.jsx("span", {className:"text-sky",children:mTeamEdit?"Hide ▴":"Show ▾"})
          ]
        }),
        (!isMobile||mTeamEdit)&&s.jsxs("div", {
          className:"filter-row", style:{alignItems:"center"}, children:[s.jsx("input", {
            type:"text", className:"input", style:{maxInlineSize:220}, "aria-label":"Selected team name", value:z, onChange:R=>X(R.target.value), onBlur:()=>_(I.id, z)
          }), !I.isUser&&s.jsx("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:()=>g(I.id), children:"Set as My Team"
          }), f.teams.length>1&&s.jsxs("button", {
            type:"button", className:"btn btn-danger btn-sm", onClick:()=>d(I.id), children:[s.jsx(Hi, {size:14}), " Remove Team"]
          })]
        }),
        s.jsxs("div", {
          style:{position:"relative"}, children:[s.jsx(dy, {
            size:16, style:{position:"absolute",left:12,top:14,color:"var(--muted)"}
          }),
          s.jsx("input", {
            type:"search", className:"input", style:{paddingLeft:"2.2rem"}, placeholder:`Quick-add any MLB player to ${I.name} (search ${o.length.toLocaleString()} live players)…`, value:ee, onChange:R=>he(R.target.value)
          }), ht.length>0&&s.jsx("div", {
            style: {
              marginTop:"0.45rem", border:"1px solid var(--border)", borderRadius:"var(--radius-md)", background:"var(--surface-elev)", overflow:"hidden"
            }, children:ht.map(R=> {
              const pe=fe.get(R.id), qe=T.get(R.id);
              return s.jsxs("div", {
                style: {
                  display:"flex", alignItems:"center", justifyContent:"space-between", gap:"0.5rem", padding:"0.5rem 0.75rem", borderBottom:"1px solid var(--border)", flexWrap:"wrap"
                }, children:[s.jsxs("div", {
                  style:{display:"flex",alignItems:"center",gap:"0.45rem",flexWrap:"wrap"}, children:[s.jsx("strong", {children:R.name}),
                  s.jsx("span", {className:"badge badge-sky",children:R.positions.join("/")}),
                  s.jsx("span", {className:"badge badge-neutral",children:R.proTeam}), qe&&s.jsxs("span", {
                    className:"muted tabular", style:{fontSize:"0.78rem"}, children:["Val ", qe.compositeScore]
                  }), pe&&s.jsxs("span", {className:"badge badge-amber",children:["Currently on: ",pe]})]
                }),
                s.jsxs("button", {
                  type:"button", className:"btn btn-primary btn-sm", onClick:()=>{h(R.id,I.id),he("")}, children:[s.jsx(yy, {size:14}), pe?`Shift to ${I.name}`:`Add to ${I.name}`]
                })]
              }, R.id)
            })
          })]
        }), (!isMobile||mTeamEdit)&&ft&&I.roster.length>0&&s.jsxs("div", {
          children:[s.jsxs("div", {
            style: {
              display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"0.45rem", flexWrap:"wrap", gap:"0.4rem"
            }, children:[s.jsxs("span", {className:"kpi-label",children:[I.name," — Season Category Profile"]}), f.teams.length>1&&s.jsxs("div", {
              className:"filter-row", children:[s.jsxs("span", {
                className:"badge badge-green", children:["Strengths: ", ft.strengths.join(", ")||"Balanced"]
              }),
              s.jsxs("span", {className:"badge badge-rose",children:["Needs: ",ft.needs.join(", ")||"None"]})]
            })]
          }),
          s.jsx("div", {
            className:"category-board", children:ft.categories.map(R=> {
              const pe=R.status==="strength"?"var(--accent)":R.status==="need"?"var(--rose)":"var(--sky)";
              return s.jsxs("div", {
                className:"cat-tile", children:[s.jsxs("div", {
                  className:"cat-tile-top", children:[s.jsx("span", {children:R.category.key}), f.teams.length>1&&s.jsxs("span", {
                    className:"tabular", style:{color:pe}, children:["#", R.rank]
                  })]
                }),
                s.jsx("div", {
                  className:"tabular", style:{fontWeight:800,fontSize:"0.94rem"}, children:ya(R.teamTotal, R.category)
                })]
              }, R.category.key)
            })
          })]
        })]
      }),
      s.jsxs("section", {
        className:"card", children:[s.jsxs("div", {
          className:"card-header", children:[s.jsxs("div", {
            children:[s.jsxs("h2", {className:"card-title",children:[I.name," Roster (",Yt.length,")"]}),
            s.jsxs("p", {
              className:"card-subtitle", children:["Use the ",
              s.jsx("strong", {children:"Shift / Move"}), " column to transfer players between teams or drop to Free Agents in 1 tap."]
            })]
          }),
          s.jsxs("div", {
            className:"filter-row", children:[
              Yt.length>0&&s.jsxs("button", {
                type:"button", className:"btn btn-secondary btn-sm", onClick:()=>void copyRosterText(), children:[rosterCopied?s.jsx(cy, {size:14}):s.jsx(ry, {size:14}), rosterCopied?"Copied!":"Copy Roster"]
              }),
              isMobile&&Yt.length>0&&s.jsxs("div", {
                className:"m-seg-2", style:{padding:"0.18rem"}, children:[
                  s.jsx("button", {type:"button",className:`subtab ${mView==="cards"?"active":""}`,style:{minBlockSize:34,padding:"0.2rem 0.6rem"},onClick:()=>setMView("cards"),children:"Cards"}),
                  s.jsx("button", {type:"button",className:`subtab ${mView==="table"?"active":""}`,style:{minBlockSize:34,padding:"0.2rem 0.6rem"},onClick:()=>setMView("table"),children:"Table"})
                ]
              }),
              s.jsx("div", {
                className:"subtabs", children:["all", "hitters", "pitchers"].map(R=>s.jsx("button", {
                  type:"button", className:`subtab ${$===R?"active":""}`, onClick:()=>k(R), children:R==="all"?"All":R==="hitters"?"Hitters":"Pitchers"
                }, R))
              })
            ]
          })]
        }), Yt.length===0?s.jsxs("p", {
          className:"card-subtitle", children:["No players on ", I.name, " yet. Search above to add MLB players manually, or switch to", " ",
          s.jsx("strong", {children:"CSV / Paste Import"}), " or ",
          s.jsx("strong", {children:"Screenshot OCR"}), "!"]
        }):(isMobile&&mView==="cards")?s.jsx("div", {
          className:"m-card-list", children:Yt.map(({player:R})=> {
            const pe=T.get(R.id), qe=w(R.id);
            const pCats=S.filter(c=>c.group===(R.isPitcher&&!R.isHitter?"pitching":"batting"));
            return s.jsxs("article", {
              className:"m-player-card", children:[
                s.jsxs("div", {
                  className:"m-player-card-top", children:[
                    s.jsxs("div", {
                      style:{minInlineSize:0,flex:1}, children:[
                        s.jsx("button", {type:"button",className:"player-btn",style:{fontSize:"0.96rem"},onClick:()=>H(R),children:R.name}),
                        s.jsx(MobilePlayerChips, {
                          player:R, evaluation:pe,
                          extraChips:qe&&s.jsxs("span", {className:"badge badge-purple",children:[s.jsx(pu, {size:11}), " ", qe.tags[0]||"Note"]})
                        })
                      ]
                    }),
                    s.jsxs("div", {
                      style:{textAlign:"right",flexShrink:0}, children:[
                        s.jsx("span", {className:`badge ${(pe?.compositeScore??50)>=82?"badge-green":(pe?.compositeScore??50)>=65?"badge-sky":"badge-neutral"} tabular`,children:`Val ${pe?.compositeScore??"—"}${pe?.impliedRank?` (#${pe.impliedRank})`:""}`})
                      ]
                    })
                  ]
                }),
                R.grades&&s.jsx(PlayerGradeStrip, {grades:R.grades}),
                s.jsx("div", {
                  className:"m-stat-strip", children:pCats.map(He=> {
                    const val=R.stats[He.key];
                    if(val===void 0)return null;
                    const gm=gradeMetric(He.key, val);
                    return s.jsxs("span", {
                      className:"m-stat-chip tabular", style:{borderColor:`color-mix(in srgb, ${gm.barColor} 45%, var(--border))`}, children:[s.jsxs("span", {className:"muted",children:[He.key," "]}), s.jsx("strong", {className:gm.colorClass,children:ya(val, He)})]
                    }, He.key);
                  })
                }),
                s.jsxs("select", {
                  className:"select", style:{padding:"0.35rem 0.6rem",fontSize:"16px"}, "aria-label":`Shift ${R.name}`, value:I.id, onChange:He=>h(R.id, He.target.value||null), children:[s.jsx("option", {value:"",children:"↳ Drop to Free Agents"}), f.teams.map(He=>s.jsx("option", {value:He.id,children:He.id===I.id?`On ${He.name} (Move / Drop…)`:`→ Move to ${He.name}`}, He.id))]
                })
              ]
            }, R.id);
          })
        }):s.jsx("div", {
          className:"table-wrapper", tabIndex:0, role:"region", "aria-label":`${I.name} roster`, children:s.jsxs("table", {
            className:"data-table", children:[s.jsx("thead", {
              children:s.jsxs("tr", {
                children:[s.jsx(SortableTh, {label:"Player",sortKey:"name",sortState:rosterSort,onSort:toggleRosterSort,defaultAsc:!0}),
                s.jsx(SortableTh, {label:"Pos",sortKey:"pos",sortState:rosterSort,onSort:toggleRosterSort,defaultAsc:!0}),
                s.jsx(SortableTh, {label:"Val",sortKey:"val",sortState:rosterSort,onSort:toggleRosterSort}),
                s.jsx("th", {children:"Shift / Move"}), Ct.map(R=>s.jsx(SortableTh, {label:R.key,sortKey:R.key,sortState:rosterSort,onSort:toggleRosterSort,defaultAsc:!R.higherIsBetter}, R.key))]
              })
            }),
            s.jsx("tbody", {
              children:Yt.map(({player:R})=> {
                const pe=T.get(R.id), qe=w(R.id);
                return s.jsxs("tr", {
                  children:[s.jsx("th", {
                    children:s.jsxs("div", {
                      style:{display:"flex",alignItems:"center",gap:"0.4rem"}, children:[s.jsx("button", {type:"button",className:"player-btn",onClick:()=>H(R),children:R.name}),
                      s.jsx("span", {
                        className:"muted", style:{fontSize:"0.75rem"}, children:R.proTeam
                      }), qe&&s.jsxs("span", {
                        className:"badge badge-purple", title:qe.text, children:[s.jsx(pu, {size:11}), " ", qe.tags[0]||"Note"]
                      })]
                    })
                  }),
                  s.jsx("td", {
                    children:s.jsx("span", {className:"badge badge-neutral",children:R.positions.join("/")})
                  }),
                  s.jsx("td", {
                    className:"tabular", children:s.jsx("span", {
                      className:`badge ${(pe?.compositeScore??50)>=82?"badge-green":(pe?.compositeScore??50)>=65?"badge-sky":"badge-neutral"}`, children:pe?.compositeScore??"—"
                    })
                  }),
                  s.jsx("td", {
                    children:s.jsxs("select", {
                      className:"select", style:{padding:"0.25rem 0.45rem",fontSize:"0.78rem",minInlineSize:130}, "aria-label":`Shift ${R.name} to another team or drop`, value:I.id, onChange:He=>h(R.id, He.target.value||null), children:[s.jsx("option", {value:"",children:"↳ Drop to Free Agents"}), f.teams.map(He=>s.jsx("option", {value:He.id,children:He.id===I.id?`${He.name} (Here)`:`→ Move to ${He.name}`}, He.id))]
                    })
                  }), Ct.map(He=> {
                    const val=R.stats[He.key];
                    const gm=val!==void 0?gradeMetric(He.key, val):null;
                    return s.jsx("td", {className:`tabular ${gm?gm.colorClass:""}`,style:{fontWeight:gm&&(gm.tier==="elite"||gm.tier==="poor")?700:void 0},children:ya(val, He)}, He.key);
                  })]
                }, R.id)
              })
            })]
          })
        })]
      })]
    }), U==="csv"&&s.jsxs("section", {
      className:"card", children:[s.jsxs("div", {
        className:"card-header", children:[s.jsxs("div", {
          children:[s.jsxs("h2", {
            className:"card-title", children:[s.jsx(Qh, {size:18,className:"text-green"}), "Import Rosters from CSV or Text Paste"]
          }),
          s.jsxs("p", {
            className:"card-subtitle", children:["Upload a ",
            s.jsx("code", {children:".csv"}), " file or paste rows from Excel/Google Sheets (with optional", " ",
            s.jsx("code", {children:"Team"}), ", ",
            s.jsx("code", {children:"Draft Round"}), ", ",
            s.jsx("code", {children:"Salary"}), ", ",
            s.jsx("code", {children:"Years Kept"}), " columns) — or simply paste one player name per line!"]
          })]
        }),
        s.jsxs("div", {
          className:"filter-row", children:[s.jsxs("label", {
            className:"btn btn-primary btn-sm", style:{cursor:"pointer"}, children:["Upload .CSV File",
            s.jsx("input", {
              type:"file", accept:".csv,.tsv,.txt,text/csv,text/plain", onChange:R=>void Rt(R), style:{display:"none"}
            })]
          }),
          s.jsx("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:()=>Le(Wv), children:"Load Example Format"
          })]
        })]
      }),
      s.jsx("textarea", {
        className:"textarea", style: {
          minBlockSize:140, fontFamily:"ui-monospace, SFMono-Regular, monospace", fontSize:"0.82rem"
        }, placeholder:`Paste CSV or player names here, e.g.:
Team,Player,Slot,Draft Round,Years Kept
My Team,Shohei Ohtani (Batter),Util,1,0
My Team,Shohei Ohtani (Pitcher),SP,2,0
My Team,Paul Skenes,SP,13,1`, value:be, onChange:R=>Le(R.target.value)
      }),
      s.jsxs("div", {
        className:"filter-row", children:[s.jsxs("label", {
          style:{display:"inline-flex",alignItems:"center",gap:"0.45rem",fontSize:"0.84rem"}, children:[s.jsx("span", {className:"muted",children:"Default Team (when no Team column):"}),
          s.jsx("select", {
            className:"select", style:{width:"auto"}, value:Be, onChange:R=>oe(R.target.value), children:f.teams.map(R=>s.jsx("option", {value:R.id,children:R.name}, R.id))
          })]
        }),
        s.jsxs("label", {
          style: {
            display:"inline-flex", alignItems:"center", gap:"0.4rem", fontSize:"0.84rem", cursor:"pointer"
          }, children:[s.jsx("input", {type:"checkbox",checked:ge,onChange:R=>V(R.target.checked)}),
          s.jsx("span", {children:"Replace existing roster for imported team(s)"})]
        })]
      }), te.length>0&&s.jsxs(s.Fragment, {
        children:[s.jsxs("div", {
          style: {
            display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:"0.5rem"
          }, children:[s.jsxs("span", {
            className:"badge badge-green", children:["Matched ", te.filter(R=>R.matchedPlayer).length, " of ", te.length, " rows to live MLB players"]
          }),
          s.jsxs("button", {
            type:"button", className:"btn btn-primary btn-sm", onClick:()=>Gt(te, Be, ge), children:[s.jsx(lo, {size:15}), "Import ", te.filter(R=>R.selected&&R.matchedPlayer).length, " Matched Players"]
          })]
        }),
        s.jsx("div", {
          className:"table-wrapper", tabIndex:0, role:"region", "aria-label":"CSV match preview", children:s.jsxs("table", {
            className:"data-table", children:[s.jsx("thead", {
              children:s.jsxs("tr", {
                children:[s.jsx("th", {children:"Use"}),
                s.jsx("th", {children:"Input Text"}),
                s.jsx("th", {children:"Live MLB Match"}),
                s.jsx("th", {children:"Team"}),
                s.jsx("th", {children:"Keeper Rd"}),
                s.jsx("th", {children:"Match %"})]
              })
            }),
            s.jsx("tbody", {
              children:te.map(R=>s.jsxs("tr", {
                children:[s.jsx("td", {
                  children:s.jsx("input", {
                    type:"checkbox", checked:R.selected&&!!R.matchedPlayer, disabled:!R.matchedPlayer, onChange:pe=>ie(qe=>qe.map(He=>He.id===R.id?{...He,selected:pe.target.checked}:He))
                  })
                }),
                s.jsx("td", {className:"muted",children:R.rawName}),
                s.jsx("th", {
                  children:R.matchedPlayer?s.jsxs("span", {
                    children:[R.matchedPlayer.name, " ",
                    s.jsx("span", {className:"badge badge-neutral",children:R.matchedPlayer.proTeam})]
                  }):s.jsx("span", {className:"text-rose",children:"No MLB match"})
                }),
                s.jsx("td", {children:R.teamName||f.teams.find(pe=>pe.id===Be)?.name}),
                s.jsx("td", {className:"tabular",children:R.draftRound?`Rd ${R.draftRound}`:"—"}),
                s.jsx("td", {
                  className:"tabular", children:R.matchedPlayer?s.jsxs("span", {
                    className:`badge ${R.confidence>=90?"badge-green":"badge-amber"}`, children:[R.confidence, "%"]
                  }):"—"
                })]
              }, R.id))
            })]
          })
        })]
      })]
    }), U==="screenshot"&&s.jsxs("section", {
      className:"card", children:[s.jsxs("div", {
        className:"card-header", children:[s.jsxs("div", {
          children:[s.jsxs("h2", {
            className:"card-title", children:[s.jsx(Wr, {size:18,className:"text-sky"}), "Scan Roster Screenshot (In-Browser OCR)"]
          }),
          s.jsxs("p", {
            className:"card-subtitle", children:["Take a screenshot of any Yahoo Fantasy team roster on your Mac or iPhone, then", " ",
            s.jsx("strong", {children:"upload it or press Cmd+V to paste"}), ". RosterIQ scans it privately in your browser and matches every MLB player to live stats."]
          })]
        }),
        s.jsxs("label", {
          className:"btn btn-primary btn-sm", style:{cursor:"pointer"}, children:[s.jsx(Wr, {size:15}), " Choose Screenshot Image",
          s.jsx("input", {
            type:"file", accept:"image/*", onChange:R=> {
              const pe=R.target.files?.[0];
              pe&&ml(pe)
            }, style:{display:"none"}
          })]
        })]
      }),
      s.jsxs("div", {
        className:"filter-row", children:[s.jsxs("label", {
          style:{display:"inline-flex",alignItems:"center",gap:"0.45rem",fontSize:"0.84rem"}, children:[s.jsx("span", {className:"muted",children:"Assign scanned players to:"}),
          s.jsx("select", {
            className:"select", style:{width:"auto"}, value:ye, onChange:R=>Se(R.target.value), children:f.teams.map(R=>s.jsx("option", {value:R.id,children:R.name}, R.id))
          })]
        }),
        s.jsxs("label", {
          style: {
            display:"inline-flex", alignItems:"center", gap:"0.4rem", fontSize:"0.84rem", cursor:"pointer"
          }, children:[s.jsx("input", {type:"checkbox",checked:tt,onChange:R=>Q(R.target.checked)}),
          s.jsx("span", {children:"Replace this team's current roster"})]
        })]
      }), re&&s.jsxs("div", {
        style:{display:"flex",flexDirection:"column",gap:"0.35rem"}, children:[s.jsxs("div", {className:"card-subtitle",children:[re.status," (",re.pct,"%)"]}),
        s.jsx("div", {
          className:"strength-bar-track", children:s.jsx("div", {
            className:"strength-bar-fill", style:{inlineSize:`${re.pct}%`,background:"var(--sky)"}
          })
        })]
      }), Z&&s.jsx("div", {className:"banner banner-error",children:Z}), ae.length>0&&s.jsxs(s.Fragment, {
        children:[s.jsxs("div", {
          style: {
            display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:"0.5rem"
          }, children:[s.jsxs("span", {
            className:"badge badge-green", children:["Found ", ae.length, " live MLB players in screenshot!"]
          }),
          s.jsxs("button", {
            type:"button", className:"btn btn-primary btn-sm", onClick:()=>Gt(ae, ye, tt), children:[s.jsx(lo, {size:15}), "Import ", ae.filter(R=>R.selected).length, " Players to", " ", f.teams.find(R=>R.id===ye)?.name]
          })]
        }),
        s.jsx("div", {
          className:"table-wrapper", tabIndex:0, role:"region", "aria-label":"Screenshot OCR results", children:s.jsxs("table", {
            className:"data-table", children:[s.jsx("thead", {
              children:s.jsxs("tr", {
                children:[s.jsx("th", {children:"Import"}),
                s.jsx("th", {children:"Matched MLB Player"}),
                s.jsx("th", {children:"Pos"}),
                s.jsx("th", {children:"MLB Team"}),
                s.jsx("th", {children:"Confidence"})]
              })
            }),
            s.jsx("tbody", {
              children:ae.map(R=>s.jsxs("tr", {
                children:[s.jsx("td", {
                  children:s.jsx("input", {
                    type:"checkbox", checked:R.selected, onChange:pe=>Ee(qe=>qe.map(He=>He.id===R.id?{...He,selected:pe.target.checked}:He))
                  })
                }),
                s.jsx("th", {children:R.matchedPlayer?.name}),
                s.jsx("td", {
                  children:s.jsx("span", {className:"badge badge-sky",children:R.matchedPlayer?.positions.join("/")})
                }),
                s.jsx("td", {children:R.matchedPlayer?.proTeam}),
                s.jsx("td", {
                  className:"tabular", children:s.jsxs("span", {
                    className:`badge ${R.confidence>=90?"badge-green":"badge-amber"}`, children:[R.confidence, "%"]
                  })
                })]
              }, R.id))
            })]
          })
        })]
      }), P&&s.jsxs("details", {
        style:{fontSize:"0.8rem",color:"var(--muted)"}, children:[s.jsx("summary", {
          style:{cursor:"pointer"}, children:"View raw OCR text"
        }),
        s.jsx("pre", {
          style:{whiteSpace:"pre-wrap",marginTop:"0.4rem"}, children:P
        })]
      })]
    })]
  })
}
const e1=["ALL",
"C",
"1B",
"2B",
"3B",
"SS",
"OF",
"Util",
"SP",
"RP"];
function t1() {
  const {
    mlbPlayers:o, league:y, userTeam:f, enabledCategories:r, playerEvals:S, teamProfiles:T, liveMatchup:B, swapWaiverPlayer:A, isWatchlisted:_, toggleWatchlist:g, getPlayerNote:d, setInspectedPlayer:h
  }
  =zl(), isMobile=useIsMobile(), [mFiltersOpen, setMFiltersOpen]=L.useState(!1), [mExpId, setMExpId]=L.useState(null), [p, w]=L.useState("ALL"), [H, U]=L.useState(!1), [prOnly, setPrOnly]=L.useState(!1), [j, O]=L.useState(""), [sortBy, setSortBy]=L.useState("fit"), [statKey, setStatKey]=L.useState(""), [statOp, setStatOp]=L.useState(">="), [statVal, setStatVal]=L.useState(""), J=L.useMemo(()=>B?B.swingCategories.filter(k=>k.winner!=="user").map(k=>k.category.key):[], [B]), $=L.useMemo(()=> {
    const inlineStat=parseInlineStatQuery(j);
    const textSearch=inlineStat?"":j;
    const raw=Wh(o, y.teams, f, r, S, T, J, {
      positionFilter:p, searchQuery:textSearch, watchlistOnly:H, prospectsOnly:prOnly, watchlistIds:y.watchlist, limit:400
    });
    const filtered=raw.filter(k=> {
      if(inlineStat&&!matchesStatThreshold(k.player, inlineStat.key, inlineStat.op, inlineStat.val))return!1;
      if(statKey&&statVal!==""&&!matchesStatThreshold(k.player, statKey, statOp, statVal))return!1;
      return!0;
    });
    const sorted=[...filtered].sort((a, b)=> {
      if(sortBy==="ecr")return(a.player.ecrRank||9999)-(b.player.ecrRank||9999);
      if(sortBy==="dynasty")return(b.player.dynastyScore||0)-(a.player.dynastyScore||0);
      if(sortBy==="val")return(b.evaluation.compositeScore||0)-(a.evaluation.compositeScore||0);
      if(sortBy==="expected")return(b.player.grades?.expectedScore||0)-(a.player.grades?.expectedScore||0);
      if(sortBy==="buylow")return(b.player.grades?.perfGap||0)-(a.player.grades?.perfGap||0);
      if(sortBy==="ceiling")return(b.player.grades?.ceilingScore||0)-(a.player.grades?.ceilingScore||0);
      if(sortBy.startsWith("stat:")) {
        const sk=sortBy.slice(5);
        const cat=eo.find(c=>c.key===sk);
        return compareByStat(a.player, b.player, sk, cat&&!cat.higherIsBetter?"asc":"desc");
      }
      return b.pickupScore-a.pickupScore;
    });
    return sorted.slice(0, 60);
  }, [o, y.teams, y.watchlist, f, r, S, T, J, p, j, H, prOnly, sortBy, statKey, statOp, statVal]);
  return s.jsxs("div", {
    style:{display:"flex",flexDirection:"column",gap:"1.1rem"}, children:[s.jsxs("section", {
      className:"card", children:[s.jsxs("div", {
        className:"card-header", children:[s.jsxs("div", {
          children:[s.jsxs("h1", {
            className:"card-title", children:[s.jsx(gu, {size:18,className:"text-green"}), "Live MLB Free Agent & Waiver Advisor"]
          }),
          s.jsx("p", {
            className:"card-subtitle", children:"Search unrostered MLB players & prospects by name or stat threshold (e.g. HR>=20, ERA<=3.5), and sort by Team Fit, ECR, Dynasty Value, or Stat Leaders."
          })]
        }),
        s.jsxs("span", {className:"badge badge-neutral tabular",children:["Top ",$.length," shown"]})]
      }), J.length>0&&s.jsx("div", {
        className:"banner banner-info", children:s.jsxs("span", {
          children:[s.jsx("strong", {children:"Swing Category Boost Active:"}), " Prioritizing available MLB players who boost", " ", J.join(", "), "."]
        })
      }),
      s.jsxs("div", {
        style:{display:"flex",flexDirection:"column",gap:"0.6rem"}, children:[
        s.jsxs("div", {
          style:{display:"flex",gap:"0.5rem",flexWrap:"wrap",alignItems:"center"}, children:[
          s.jsxs("div", {
            style:{position:"relative",flex:"1 1 220px",minInlineSize:0}, children:[s.jsx(dy, {
              size:16, style: {
                position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:"var(--muted)"
              }
            }),
            s.jsx("input", {
              type:"search", className:"input", style:{paddingLeft:"2.2rem"}, placeholder:isMobile?"Search FAs or HR>=20…":"Search name, team, pos, or stat (e.g. HR>=20, SB>=15, ERA<=3.5)…", value:j, onChange:k=>O(k.target.value)
            })]
          }),
          isMobile?s.jsxs("button", {
            type:"button", className:"btn btn-primary btn-sm", onClick:()=>setMFiltersOpen(!0), children:[s.jsx(Tv, {size:14}), "Filters", (statKey&&statVal!=="")||H||prOnly||sortBy!=="fit"?" •":""]
          }):s.jsxs("select", {
            className:"league-select", style:{width:"auto"}, "aria-label":"Sort free agents", value:sortBy, onChange:k=>setSortBy(k.target.value), children:[
              s.jsx("option", {value:"fit",children:"Sort: Fit for My Team"}),
              s.jsx("option", {value:"expected",children:"Sort: Expected Grade (xStats)"}),
              s.jsx("option", {value:"buylow",children:"Sort: Top Buy-Low Targets"}),
              s.jsx("option", {value:"ceiling",children:"Sort: Highest Ceiling"}),
              s.jsx("option", {value:"ecr",children:"Sort: 2027 ECR"}),
              s.jsx("option", {value:"dynasty",children:"Sort: Dynasty Value"}),
              s.jsx("option", {value:"val",children:"Sort: Overall Value"}),
              r.map(cat=>s.jsxs("option", {value:`stat:${cat.key}`,children:["Stat Leader: ",cat.key]}, cat.key))
            ]
          })
        ]}),
        !isMobile&&s.jsxs("div", {
          className:"filter-row", children:[
            s.jsx("span", {className:"muted",style:{fontSize:"0.8rem",fontWeight:600},children:"Stat Filter:"}),
            s.jsxs("select", {
              className:"select", style:{width:"auto"}, "aria-label":"Filter by stat", value:statKey, onChange:k=> {
                const v=k.target.value;
                setStatKey(v);
                const cat=eo.find(c=>c.key===v);
                if(cat)setStatOp(cat.higherIsBetter?">=":"<=");
              }, children:[
                s.jsx("option", {value:"",children:"Any Stat"}),
                r.map(cat=>s.jsx("option", {value:cat.key,children:`${cat.key} (${cat.label})`}, cat.key))
              ]
            }),
            statKey&&s.jsxs(s.Fragment, {
              children:[
                s.jsxs("select", {
                  className:"select", style:{width:"auto"}, value:statOp, onChange:k=>setStatOp(k.target.value), children:[
                    s.jsx("option", {value:">=",children:"≥"}),
                    s.jsx("option", {value:"<=",children:"≤"})
                  ]
                }),
                s.jsx("input", {
                  type:"number", step:"any", className:"input tabular", style:{width:92}, placeholder:"Value…", value:statVal, onChange:k=>setStatVal(k.target.value)
                }),
                s.jsx("button", {
                  type:"button", className:"btn btn-ghost btn-sm", onClick:()=>{setStatKey("");setStatVal("")}, children:"Clear"
                })
              ]
            })
          ]
        }),
        s.jsxs("div", {
          className:isMobile?"mobile-chip-strip":"filter-row", children:[e1.map(k=>s.jsx("button", {
            type:"button", className:`pill-btn ${p===k?"active":""}`, onClick:()=>w(k), children:k
          }, k)),
          !isMobile&&s.jsxs("button", {
            type:"button", className:`pill-btn ${H?"active":""}`, onClick:()=>U(k=>!k), children:[s.jsx(yu, {size:13}), " Watchlist Only"]
          }),
          !isMobile&&s.jsxs("button", {
            type:"button", className:`pill-btn ${prOnly?"active":""}`, onClick:()=>setPrOnly(k=>!k), children:[s.jsx(wv, {size:13}), " Prospects Only"]
          })]
        })]
      })]
    }),
    isMobile&&s.jsx(MobileSheet, {
      open:mFiltersOpen,
      onClose:()=>setMFiltersOpen(!1),
      title:"Free Agent Sort & Filters",
      children:s.jsxs(s.Fragment, {
        children:[
          s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.25rem",fontSize:"0.82rem"}, children:[
              s.jsx("span", {className:"muted",children:"Sort Free Agents By"}),
              s.jsxs("select", {
                className:"select", value:sortBy, onChange:k=>setSortBy(k.target.value), children:[
                  s.jsx("option", {value:"fit",children:"Fit for My Team"}),
                  s.jsx("option", {value:"expected",children:"Expected Grade (xStats)"}),
                  s.jsx("option", {value:"buylow",children:"Top Buy-Low Targets"}),
                  s.jsx("option", {value:"ceiling",children:"Highest Ceiling"}),
                  s.jsx("option", {value:"ecr",children:"2027 ECR"}),
                  s.jsx("option", {value:"dynasty",children:"Dynasty Value"}),
                  s.jsx("option", {value:"val",children:"Overall Value"}),
                  r.map(cat=>s.jsxs("option", {value:`stat:${cat.key}`,children:["Stat Leader: ",cat.key]}, cat.key))
                ]
              })
            ]
          }),
          s.jsxs("div", {
            style:{display:"flex",flexDirection:"column",gap:"0.35rem"}, children:[
              s.jsx("span", {className:"muted",style:{fontSize:"0.82rem"},children:"Stat Threshold"}),
              s.jsxs("div", {
                style:{display:"grid",gridTemplateColumns:"1fr auto 95px",gap:"0.4rem"}, children:[
                  s.jsxs("select", {
                    className:"select", value:statKey, onChange:k=>{const v=k.target.value;setStatKey(v);const cat=eo.find(c=>c.key===v);if(cat)setStatOp(cat.higherIsBetter?">=":"<=");}, children:[
                      s.jsx("option", {value:"",children:"Any Stat"}),
                      r.map(cat=>s.jsx("option", {value:cat.key,children:`${cat.key} (${cat.label})`}, cat.key))
                    ]
                  }),
                  s.jsxs("select", {
                    className:"select", value:statOp, onChange:k=>setStatOp(k.target.value), children:[s.jsx("option", {value:">=",children:"≥"}), s.jsx("option", {value:"<=",children:"≤"})]
                  }),
                  s.jsx("input", {type:"number",step:"any",className:"input tabular",placeholder:"Val",value:statVal,onChange:k=>setStatVal(k.target.value)})
                ]
              })
            ]
          }),
          s.jsxs("div", {
            className:"filter-row", children:[
              s.jsxs("button", {type:"button",className:`pill-btn ${H?"active":""}`,onClick:()=>U(k=>!k),children:[s.jsx(yu, {size:13}), " Watchlist Only"]}),
              s.jsxs("button", {type:"button",className:`pill-btn ${prOnly?"active":""}`,onClick:()=>setPrOnly(k=>!k),children:[s.jsx(wv, {size:13}), " Prospects Only"]})
            ]
          }),
          s.jsxs("div", {
            style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.5rem",marginTop:"0.25rem"}, children:[
              s.jsx("button", {type:"button",className:"btn btn-secondary",onClick:()=>{setSortBy("fit");setStatKey("");setStatVal("");U(!1);setPrOnly(!1);},children:"Reset"}),
              s.jsx("button", {type:"button",className:"btn btn-primary",onClick:()=>setMFiltersOpen(!1),children:"Apply"})
            ]
          })
        ]
      })
    }),
    s.jsxs("div", {
      className:"two-col-grid", children:[$.map(k=> {
        const ue=_(k.player.id), G=d(k.player.id), z=r.filter(X=>X.group===(k.player.isPitcher&&!k.player.isHitter?"pitching":"batting"));
        return s.jsxs("article", {
          className:"card", style:{gap:"0.65rem"}, children:[s.jsxs("div", {
            style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:"0.5rem"}, children:[s.jsxs("div", {
              children:[s.jsxs("div", {
                style:{display:"flex",alignItems:"center",gap:"0.45rem",flexWrap:"wrap"}, children:[s.jsx("button", {
                  type:"button", className:"player-btn", style:{fontSize:"1.02rem"}, onClick:()=>h(k.player), children:k.player.name
                }),
                s.jsx("span", {className:"badge badge-sky",children:k.player.positions.join("/")}),
                s.jsx("span", {className:"badge badge-neutral",children:k.player.proTeam}),
                isMobile&&k.player.age&&s.jsxs("span", {className:"badge badge-neutral tabular",children:["Age ",k.player.age]}),
                isMobile&&k.player.grades&&s.jsxs("span", {className:`badge ${scoreGradeChipClass(k.player.grades.expectedScore)}`,children:["Grade ",k.player.grades.overallGrade]}),
                k.player.ecrRank&&s.jsxs("span", {className:"badge badge-sky tabular",children:["ECR #",k.player.ecrRank]}),
                isMobile&&k.player.adp&&s.jsxs("span", {className:"badge badge-neutral tabular",children:["ADP ",k.player.adp]}),
                isMobile&&k.player.scarcityLabel&&k.player.scarcityBonus>0&&s.jsxs("span", {
                  className:"badge badge-purple", children:[k.player.scarcityLabel, " (+", k.player.scarcityBonus, ")"]
                }),
                k.player.isProspect&&s.jsxs("span", {
                  className:"badge badge-purple", children:["PROS #", k.player.prospectRank, " • ", k.player.prospectFv, " FV"]
                }), k.player.dynastyScore&&s.jsxs("span", {className:"badge badge-amber tabular",children:["Dynasty ",k.player.dynastyScore, isMobile&&k.player.dynastyRank?` (#${k.player.dynastyRank})`:""]}), k.player.grades&&s.jsx("span", {
                  className:`badge ${signalBadgeClass(k.player.grades.signal)}`, children:k.player.grades.signal
                }), isMobile&&k.evaluation?.isHot&&s.jsxs("span", {
                  className:"badge badge-amber", children:[s.jsx(io, {size:11}), " Hot"]
                })]
              }),
              k.player.grades&&s.jsx("div", {
                style:{marginTop:"0.3rem"}, children:s.jsx(PlayerGradeStrip, {grades:k.player.grades})
              }),
              s.jsxs("div", {
                className:"kpi-sub", style:{marginTop:"0.2rem"}, children:["MLB Rank #", k.evaluation.impliedRank, " •", " ", k.player.isPitcher&&!k.player.isHitter?`${k.player.volume.ip.toFixed(1)} IP (${k.player.volume.gp} G)`:`${k.player.volume.pa} PA (${k.player.volume.gp} G)`]
              })]
            }),
            s.jsxs("div", {
              style:{textAlign:"right",flexShrink:0}, children:[s.jsx("div", {
                className:`badge ${k.priorityTier==="Must Add"?"badge-green":k.priorityTier==="Strong Add"?"badge-sky":"badge-neutral"}`, children:k.priorityTier
              }),
              s.jsxs("div", {
                className:"tabular", style:{fontWeight:800,fontSize:"0.95rem",marginTop:"0.2rem"}, children:[k.pickupScore, "/100 Fit"]
              })]
            })]
          }),
          s.jsxs("div", {
            className:isMobile?"m-stat-strip":void 0, style:isMobile?void 0:{display:"flex",gap:"0.45rem",flexWrap:"wrap"}, children:[z.map(X=> {
              const ee=k.player.stats[X.key];
              if(ee===void 0)return null;
              const he=k.swingHits.includes(X.key);
              const gm=gradeMetric(X.key, ee);
              return s.jsxs("div", {
                className:isMobile?"m-stat-chip":void 0, style: {
                  background:"var(--surface-elev)", border:he?"1px solid var(--amber)":`1px solid color-mix(in srgb, ${gm.barColor} 45%, var(--border))`, borderRadius:8, padding:"0.25rem 0.5rem", fontSize:"0.78rem"
                }, children:[s.jsxs("span", {className:"muted",children:[X.key," "]}),
                s.jsx("strong", {className:`tabular ${gm.colorClass}`,children:ya(ee,X)})]
              }, X.key)
            }), k.evaluation.isHot&&s.jsxs("span", {
              className:"badge badge-amber", children:[s.jsx(io, {size:12}), " Hot"]
            })]
          }),
          isMobile?s.jsxs(s.Fragment, {
            children:[
              s.jsx("button", {
                type:"button", className:"btn btn-ghost btn-sm", style:{justifyContent:"flex-start",padding:"0.15rem 0",minBlockSize:"auto",fontSize:"0.78rem",color:"var(--muted)"}, onClick:()=>setMExpId(prev=>prev===k.player.id?null:k.player.id), children:mExpId===k.player.id?"▴ Hide pickup insights":`▾ Why add: ${k.reasons[0]||"Top available"}`
              }),
              mExpId===k.player.id&&s.jsxs("div", {
                style:{display:"flex",flexDirection:"column",gap:"0.35rem"}, children:[
                  s.jsx("ul", {style:{margin:0,paddingLeft:"1.1rem",fontSize:"0.8rem",color:"var(--muted)"},children:k.reasons.slice(0, 3).map((X, ee)=>s.jsx("li", {children:X}, ee))}),
                  k.suggestedDrop&&s.jsxs("div", {
                    style:{background:"var(--surface-elev)",borderRadius:"var(--radius-sm)",padding:"0.45rem 0.65rem",fontSize:"0.78rem"}, children:["Drop: ", s.jsx("strong", {children:k.suggestedDrop.player.name}), " (", s.jsxs("span", {className:k.suggestedDrop.netGain>=0?"text-green":"text-rose",children:[k.suggestedDrop.netGain>=0?`+${k.suggestedDrop.netGain}`:k.suggestedDrop.netGain," val"]}), ")"]
                  })
                ]
              })
            ]
          }):s.jsxs(s.Fragment, {
            children:[
              s.jsx("ul", {
                style:{margin:0,paddingLeft:"1.1rem",fontSize:"0.84rem",color:"var(--muted)"}, children:k.reasons.slice(0, 3).map((X, ee)=>s.jsx("li", {children:X}, ee))
              }), k.suggestedDrop&&s.jsxs("div", {
                style: {
                  background:"var(--surface-elev)", borderRadius:"var(--radius-sm)", padding:"0.5rem 0.7rem", fontSize:"0.82rem", display:"flex", justifyContent:"space-between", alignItems:"center", gap:"0.5rem", flexWrap:"wrap"
                }, children:[s.jsxs("span", {
                  children:["Drop candidate: ",
                  s.jsx("strong", {children:k.suggestedDrop.player.name}), " (",
                  s.jsxs("span", {
                    className:k.suggestedDrop.netGain>=0?"text-green":"text-rose", children:[k.suggestedDrop.netGain>=0?`+${k.suggestedDrop.netGain}`:k.suggestedDrop.netGain, " val"]
                  }), ")"]
                }),
                s.jsx("span", {className:"muted",children:k.claimAdvice})]
              })
            ]
          }),
          s.jsxs("div", {
            className:"filter-row", style:{marginTop:"auto",paddingTop:"0.2rem"}, children:[s.jsxs("button", {
              type:"button", className:"btn btn-primary btn-sm", onClick:()=>A(k.player.id), children:[s.jsx(yy, {size:14}), " Add to ", f.name]
            }), k.suggestedDrop&&s.jsxs("button", {
              type:"button", className:"btn btn-secondary btn-sm", onClick:()=>A(k.player.id, k.suggestedDrop.player.id), children:["Swap w/ ", k.suggestedDrop.player.name.split(" ").slice(-1)[0]]
            }),
            s.jsxs("button", {
              type:"button", className:`btn btn-sm ${ue?"btn-secondary":"btn-ghost"}`, onClick:()=>g(k.player.id), children:[s.jsx(yu, {size:14,className:ue?"text-amber":""}), ue?"Watched":"Watch"]
            }),
            s.jsxs("button", {
              type:"button", className:"btn btn-ghost btn-sm", onClick:()=>h(k.player), children:[s.jsx(pu, {size:14}), " ", G?"Note":"+ Note"]
            })]
          })]
        }, k.player.id)
      }), $.length===0&&s.jsx("div", {
        className:"card", children:s.jsx("p", {
          className:"card-subtitle", children:"No available MLB players match your current filters."
        })
      })]
    })]
  })
}
function l1() {
  const {
    league:o, userTeam:y, playersById:f, enabledCategories:ec, playerEvals:r, updateKeeperRules:S, updateRosterEntryMeta:T, applyKeeperSelectionIds:B, setInspectedPlayer:A, setActiveTab:_
  }
  =zl(), isMobile=useIsMobile(), [selectedTeamId, setSelectedTeamId]=L.useState(y.id), [mRulesOpen, setMRulesOpen]=L.useState(!1), [mKView, setMKView]=L.useState("cards"), g=o.keeperRules, [kSort, toggleKSort]=useTableSort("val", "desc");
  const maxHit=Math.max(0, Number(g.maxHittingKeepers??Math.ceil((g.maxKeepers??10)/2)));
  const maxPit=Math.max(0, Number(g.maxPitchingKeepers??Math.floor((g.maxKeepers??10)/2)));
  const totalMax=maxHit+maxPit;
  const activeTeam=L.useMemo(()=>o.teams.find(t=>t.id===selectedTeamId)??y, [o.teams, selectedTeamId, y]);
  const totalLeagueKeepers=L.useMemo(()=> {
    const ids=new Set;
    for(const t of o.teams)for(const e of t.roster)if(e.selectedKeeper||e.isKeeper)ids.add(e.playerId);
    for(const k of o.draftPlan?.otherKeepers||[])ids.add(k.playerId);
    return ids.size;
  }, [o.teams, o.draftPlan?.otherKeepers]);
  const d=L.useMemo(()=>to(activeTeam, f, {...g,mode:"flat_count",maxHittingKeepers:maxHit,maxPitchingKeepers:maxPit,maxKeepers:totalMax}, r, Math.max(10, o.teams.length)), [activeTeam, f, g, maxHit, maxPit, totalMax, r, o.teams.length]);
  const sortList=L.useCallback(arr=> {
    const mul=kSort.dir==="asc"?1:-1;
    return[...arr].sort((a, b)=> {
      if(kSort.key==="name")return a.player.name.localeCompare(b.player.name)*mul;
      if(kSort.key==="keep")return(Number(a.selected)-Number(b.selected))*mul;
      if(kSort.key==="pos")return a.player.positions.join("/").localeCompare(b.player.positions.join("/"))*mul;
      if(kSort.key==="ecr")return((a.player.ecrRank||9999)-(b.player.ecrRank||9999))*mul;
      if(kSort.key==="dynasty")return((a.player.dynastyScore||0)-(b.player.dynastyScore||0))*mul;
      if(kSort.key==="market")return(a.marketValue-b.marketValue)*mul;
      return(a.evaluation.compositeScore-b.evaluation.compositeScore)*mul;
    });
  }, [kSort]);
  const sortedHitters=L.useMemo(()=>sortList(d.hitterEvals), [d.hitterEvals, sortList]);
  const sortedPitchers=L.useMemo(()=>sortList(d.pitcherEvals), [d.pitcherEvals, sortList]);
  const h=()=> {
    const p=Ep(d.evaluations, {mode:"flat_count",maxHittingKeepers:maxHit,maxPitchingKeepers:maxPit,maxKeepers:totalMax});
    B(p, activeTeam.id);
  };
  const renderBoardCard=(titleLabel, list, keptCount, maxAllowed, isPitCard)=>s.jsxs("section", {
    className:"card", children:[
      s.jsxs("div", {
        className:"card-header", children:[
          s.jsxs("div", {
            children:[
              s.jsxs("h2", {
                className:"card-title", children:[
                  activeTeam.name, " — ", titleLabel,
                  s.jsxs("span", {
                    className:`badge ${keptCount>maxAllowed?"badge-rose":"badge-green"} tabular`, children:[keptCount, " / ", maxAllowed, " Kept"]
                  }),
                  !activeTeam.isUser&&s.jsx("span", {className:"badge badge-purple",children:"Rival Team"})
                ]
              }),
              s.jsx("p", {
                className:"card-subtitle", children:isMobile?"Tap Keep to lock or release players.":"Click any column header to sort."
              })
            ]
          }),
          isMobile&&list.length>0&&s.jsxs("div", {
            className:"m-seg-2", style:{padding:"0.18rem"}, children:[
              s.jsx("button", {type:"button",className:`subtab ${mKView==="cards"?"active":""}`,style:{minBlockSize:34,padding:"0.2rem 0.6rem"},onClick:()=>setMKView("cards"),children:"Cards"}),
              s.jsx("button", {type:"button",className:`subtab ${mKView==="table"?"active":""}`,style:{minBlockSize:34,padding:"0.2rem 0.6rem"},onClick:()=>setMKView("table"),children:"Table"})
            ]
          })
        ]
      }),
      list.length===0?s.jsxs("div", {
        className:"filter-row", children:[
          s.jsxs("p", {className:"card-subtitle",children:["No ", isPitCard?"pitchers":"hitters", " on ", activeTeam.name, " yet."]}),
          s.jsx("button", {type:"button",className:"btn btn-primary btn-sm",onClick:()=>_("roster"),children:"Import or Add Roster"})
        ]
      }):(isMobile&&mKView==="cards")?s.jsx("div", {
        className:"m-card-list", children:list.map(p=>s.jsxs("article", {
          className:"m-player-card", children:[
            s.jsxs("div", {
              className:"m-player-card-top", children:[
                s.jsxs("div", {
                  style:{minInlineSize:0,flex:1}, children:[
                    s.jsx("button", {type:"button",className:"player-btn",style:{fontSize:"0.95rem"},onClick:()=>A(p.player),children:p.player.name}),
                    s.jsx(MobilePlayerChips, {
                      player:p.player, evaluation:p.evaluation,
                      extraChips:s.jsxs(s.Fragment, {
                        children:[
                          s.jsxs("span", {className:"badge badge-green tabular",children:["Val ",p.evaluation.compositeScore,"/100 (#",p.evaluation.impliedRank,")"]}),
                          s.jsx("span", {className:`badge ${p.evaluation.compositeScore>=73?"badge-green":p.evaluation.compositeScore>=58?"badge-sky":"badge-neutral"}`,children:p.evaluation.tier})
                        ]
                      })
                    })
                  ]
                }),
                s.jsx("button", {
                  type:"button", className:`btn btn-sm ${p.selected?"btn-primary":"btn-secondary"}`, style:{flexShrink:0}, onClick:()=>T(activeTeam.id, p.player.id, {selectedKeeper:!p.selected,isKeeper:!p.selected}), children:p.selected?"Kept ✓":"Keep"
                })
              ]
            }),
            p.player.grades&&s.jsx(PlayerGradeStrip, {grades:p.player.grades})
          ]
        }, p.player.id))
      }):s.jsx("div", {
        className:"table-wrapper", tabIndex:0, role:"region", "aria-label":`${titleLabel} keeper table`, children:s.jsxs("table", {
          className:"data-table", children:[
            s.jsx("thead", {
              children:s.jsxs("tr", {
                children:[
                  s.jsx(SortableTh, {label:"Player",sortKey:"name",sortState:kSort,onSort:toggleKSort,defaultAsc:!0}),
                  s.jsx(SortableTh, {label:"Keep?",sortKey:"keep",sortState:kSort,onSort:toggleKSort}),
                  s.jsx(SortableTh, {label:"Pos",sortKey:"pos",sortState:kSort,onSort:toggleKSort,defaultAsc:!0}),
                  s.jsx(SortableTh, {label:"MLB Val",sortKey:"val",sortState:kSort,onSort:toggleKSort}),
                  s.jsx(SortableTh, {label:"ECR",sortKey:"ecr",sortState:kSort,onSort:toggleKSort,defaultAsc:!0}),
                  s.jsx(SortableTh, {label:"Dynasty",sortKey:"dynasty",sortState:kSort,onSort:toggleKSort}),
                  s.jsx(SortableTh, {label:"Verdict",sortKey:"market",sortState:kSort,onSort:toggleKSort})
                ]
              })
            }),
            s.jsx("tbody", {
              children:list.map(p=>s.jsxs("tr", {
                children:[
                  s.jsx("th", {
                    children:s.jsx("button", {type:"button",className:"player-btn",onClick:()=>A(p.player),children:p.player.name})
                  }),
                  s.jsx("td", {
                    children:s.jsx("input", {
                      type:"checkbox", checked:p.selected, "aria-label":`Keep ${p.player.name} on ${activeTeam.name}`, onChange:w=>T(activeTeam.id, p.player.id, {selectedKeeper:w.target.checked,isKeeper:w.target.checked})
                    })
                  }),
                  s.jsx("td", {
                    children:s.jsx("span", {className:"badge badge-neutral",children:p.player.positions.join("/")})
                  }),
                  s.jsx("td", {className:"tabular",style:{fontWeight:700},children:p.evaluation.compositeScore}),
                  s.jsxs("td", {className:"tabular muted",children:["#",p.player.ecrRank||"—"]}),
                  s.jsx("td", {className:"tabular",children:p.player.dynastyScore||"—"}),
                  s.jsx("td", {
                    children:s.jsx("span", {
                      className:`badge ${p.evaluation.compositeScore>=73?"badge-green":p.evaluation.compositeScore>=58?"badge-sky":"badge-neutral"}`, children:p.surplusLabel
                    })
                  })
                ]
              }, p.player.id))
            })
          ]
        })
      })
    ]
  });
  return s.jsxs("div", {
    style:{display:"flex",flexDirection:"column",gap:"1.1rem"}, children:[s.jsxs("section", {
      className:"card", children:[s.jsxs("div", {
        className:"card-header", children:[s.jsxs("div", {
          children:[s.jsxs("h1", {
            className:"card-title", children:[s.jsx(my, {size:18,className:"text-green"}), "MLB Keeper Planner",
            s.jsxs("span", {className:"badge badge-purple tabular",children:[totalLeagueKeepers," Kept League-Wide"]})]
          }),
          s.jsx("p", {
            className:"card-subtitle", children:"Select any team below to lock flat-count Hitting and Pitching keepers. Every keeper stays on that team and automatically updates your Draft Planner boards & ADPs."
          })]
        }),
        s.jsxs("div", {
          className:"filter-row", children:[
            s.jsxs("button", {
              type:"button", className:"btn btn-primary btn-sm", disabled:d.evaluations.length===0, onClick:h, children:[s.jsx(Yv, {size:15}), " Auto-Pick (", activeTeam.isUser?"My Team":activeTeam.name, ")"]
            }),
            d.selectedKeepers.length>0&&s.jsxs("button", {
              type:"button", className:"btn btn-danger btn-sm", onClick:()=>B([], activeTeam.id), children:[s.jsx(Hi, {size:14}), " Clear Team"]
            }),
            s.jsxs("button", {
              type:"button", className:"btn btn-secondary btn-sm", onClick:()=>_("draft"), children:["Draft Planner ", s.jsx(du, {size:14})]
            })
          ]
        })]
      }),
      o.teams.length>1&&s.jsxs("div", {
        style:{display:"flex",flexDirection:"column",gap:"0.35rem"}, children:[
          s.jsx("span", {className:"kpi-label",children:"Select Team to Set Keepers (Synced to Draft Planner)"}),
          s.jsx("div", {
            className:isMobile?"mobile-chip-strip":"filter-row", role:"tablist", "aria-label":"Select team for keeper planning", children:o.teams.map(tm=> {
              const keptCnt=tm.roster.filter(e=>e.selectedKeeper||e.isKeeper).length;
              const isSel=activeTeam.id===tm.id;
              return s.jsxs("button", {
                type:"button", role:"tab", "aria-selected":isSel, className:`pill-btn ${isSel?"active":""}`, onClick:()=>setSelectedTeamId(tm.id), children:[
                  tm.isUser?`★ ${tm.name}`:tm.name, " (", keptCnt, "/", totalMax, ")"
                ]
              }, tm.id);
            })
          })
        ]
      }),
      isMobile&&s.jsxs("button", {
        type:"button", className:"m-accordion-btn", onClick:()=>setMRulesOpen(v=>!v), children:[
          s.jsxs("span", {children:["Limits: ", maxHit, " Hitters • ", maxPit, " Pitchers (", totalMax, " Total)"]}),
          s.jsx("span", {className:"text-sky",children:mRulesOpen?"Done ▴":"Edit Limits ▾"})
        ]
      }),
      (!isMobile||mRulesOpen)&&s.jsxs("div", {
        style: {
          display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(170px, 1fr))", gap:"0.65rem"
        }, children:[
        s.jsxs("label", {
          style:{display:"flex",flexDirection:"column",gap:"0.25rem",fontSize:"0.8rem"}, children:[s.jsx("span", {className:"muted",children:"Max Hitting Keepers"}),
          s.jsx("input", {
            type:"number", className:"input tabular", min:0, max:20, value:maxHit, onChange:p=> {
              const v=Math.max(0, Number(p.target.value)||0);
              S({...g,mode:"flat_count",maxHittingKeepers:v,maxPitchingKeepers:maxPit,maxKeepers:v+maxPit});
            }
          })]
        }),
        s.jsxs("label", {
          style:{display:"flex",flexDirection:"column",gap:"0.25rem",fontSize:"0.8rem"}, children:[s.jsx("span", {className:"muted",children:"Max Pitching Keepers"}),
          s.jsx("input", {
            type:"number", className:"input tabular", min:0, max:20, value:maxPit, onChange:p=> {
              const v=Math.max(0, Number(p.target.value)||0);
              S({...g,mode:"flat_count",maxHittingKeepers:maxHit,maxPitchingKeepers:v,maxKeepers:maxHit+v});
            }
          })]
        })]
      }),
      s.jsxs("div", {
        className:"kpi-grid", children:[
        s.jsxs("div", {
          className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"Hitting Keepers"}),
          s.jsxs("span", {
            className:`kpi-value tabular ${d.isOverHitterLimit?"text-rose":"text-green"}`, children:[d.selectedHitters.length, " / ", maxHit]
          }),
          s.jsx("span", {
            className:"kpi-sub", children:d.isOverHitterLimit?"Over hitter limit!":`${maxHit-d.selectedHitters.length} hitter slots open`
          })]
        }),
        s.jsxs("div", {
          className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"Pitching Keepers"}),
          s.jsxs("span", {
            className:`kpi-value tabular ${d.isOverPitcherLimit?"text-rose":"text-green"}`, children:[d.selectedPitchers.length, " / ", maxPit]
          }),
          s.jsx("span", {
            className:"kpi-sub", children:d.isOverPitcherLimit?"Over pitcher limit!":`${maxPit-d.selectedPitchers.length} pitcher slots open`
          })]
        }),
        s.jsxs("div", {
          className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"Total Kept Value"}),
          s.jsxs("span", {
            className:"kpi-value tabular text-sky", children:[d.totalSurplus, " pts"]
          }),
          s.jsxs("span", {className:"kpi-sub tabular",children:[d.selectedKeepers.length," / ",totalMax," total selected"]})]
        }),
        s.jsxs("div", {
          className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"Top Keeper Asset"}),
          s.jsx("span", {
            className:"kpi-value", style:{fontSize:"1.02rem"}, children:d.evaluations[0]?.player.name||"—"
          }),
          s.jsx("span", {
            className:"kpi-sub", children:d.evaluations[0]?.surplusLabel||"Import roster first"
          })]
        })]
      })]
    }), d.selectedKeepers.length>0&&s.jsxs("section", {
      className:"card", children:[s.jsxs("h2", {
        className:"card-title", style:{fontSize:"0.96rem"}, children:[s.jsx(lo, {size:16,className:"text-green"}), activeTeam.name, " — Locked Keeper Core (", d.selectedKeepers.length, ")"]
      }),
      s.jsx("div", {
        className:"filter-row", children:d.selectedKeepers.map(p=>s.jsxs("span", {
          className:`badge ${activeTeam.isUser?"badge-green":"badge-purple"}`, style:{padding:"0.3rem 0.5rem 0.3rem 0.65rem",fontSize:"0.8rem",gap:"0.35rem"}, children:[
            p.player.name, " • ", p.evaluation.compositeScore, " val",
            s.jsx("button", {
              type:"button",
              onClick:()=>T(activeTeam.id, p.player.id, {selectedKeeper:!1,isKeeper:!1}),
              "aria-label":`Remove ${p.player.name} from keepers`,
              title:"Unkeep player",
              style:{minBlockSize:"auto",padding:"0 0.15rem",color:"inherit",opacity:0.8},
              children:s.jsx(Dn, {size:13})
            })
          ]
        }, p.player.id))
      })]
    }), d.selectedKeepers.length>0&&s.jsx(KeeperCorePanel, {
      keeperPlayers:d.selectedKeepers.map(x=>x.player), enabledCats:ec, playerEvals:r, teams:o.teams, playersById:f, activeTeamId:activeTeam.id, otherKeepers:o.draftPlan?.otherKeepers, title:`${activeTeam.name} Keeper Core 2027 Projected Stats & Needs (${d.selectedKeepers.length} Selected)`
    }),
    renderBoardCard("Hitters Keeper Board", sortedHitters, d.selectedHitters.length, maxHit, !1),
    renderBoardCard("Pitchers Keeper Board", sortedPitchers, d.selectedPitchers.length, maxPit, !0)]
  })
}
function a1() {
  const {
    league:o, userTeam:y, playersById:f, enabledCategories:r, playerEvals:S, teamProfiles:tp, saveTradeScenario:T, deleteTradeScenario:B, executeTradeShift:A, pendingTradeDraft:_, setPendingTradeDraft:g, setInspectedPlayer:d, setActiveTab:h
  }
  =zl(), isMobile=useIsMobile(), [mTradeStep, setMTradeStep]=L.useState("give"), [mVerdictOpen, setMVerdictOpen]=L.useState(!1), p=L.useMemo(()=>o.teams.filter(Q=>Q.id!==y.id), [o.teams, y.id]), [w, H]=L.useState("analyzer"), [U, j]=L.useState(p[0]?.id??""), [O, J]=L.useState([]), [$, k]=L.useState([]), [ue, G]=L.useState(void 0), [z, X]=L.useState(void 0), [ee, he]=L.useState(""), [be, xe]=L.useState(!1), [tQuery, setTQuery]=L.useState(""), [tSort, setTSort]=L.useState("val"), [tStatKey, setTStatKey]=L.useState(""), [tStatOp, setTStatOp]=L.useState(">="), [tStatVal, setTStatVal]=L.useState(""), [fSort, setFSort]=L.useState("fit"), [fQuery, setFQuery]=L.useState(""), [fStruct, setFStruct]=L.useState("all");
  L.useEffect(()=>{p.some(Q=>Q.id===U)||(j(p[0]?.id??""),J([]),k([]))}, [p, U]), L.useEffect(()=> {
    _&&(j(_.partnerTeamId), J(_.givePlayerIds), k(_.receivePlayerIds), H("analyzer"), g(null))
  }, [_, g]);
  const myNeedsSet=L.useMemo(()=>new Set(tp?.get(y.id)?.needs??[]), [tp, y.id]);
  const fitScoreFor=L.useCallback(pl=> {
    const ev=S.get(pl.id);
    let sc=ev?.compositeScore??50;
    for(const k2 of myNeedsSet)if((ev?.categoryZ?.[k2]??0)>0.35)sc+=6;
    return sc;
  }, [S, myNeedsSet]);
  const filterAndSortRoster=L.useCallback((list, selectedIds)=> {
    const inlineStat=parseInlineStatQuery(tQuery);
    const needle=inlineStat?"":tQuery.trim().toLowerCase();
    const filtered=list.filter(pl=> {
      if(selectedIds.includes(pl.id))return!0;
      if(inlineStat&&!matchesStatThreshold(pl, inlineStat.key, inlineStat.op, inlineStat.val))return!1;
      if(tStatKey&&tStatVal!==""&&!matchesStatThreshold(pl, tStatKey, tStatOp, tStatVal))return!1;
      if(needle&&!pl.name.toLowerCase().includes(needle)&&!pl.proTeam.toLowerCase().includes(needle)&&!pl.positions.some(ps=>ps.toLowerCase().includes(needle)))return!1;
      return!0;
    });
    return[...filtered].sort((a, b)=> {
      if(tSort==="fit")return fitScoreFor(b)-fitScoreFor(a);
      if(tSort==="expected")return(b.grades?.expectedScore||0)-(a.grades?.expectedScore||0);
      if(tSort==="buylow")return(b.grades?.perfGap||0)-(a.grades?.perfGap||0);
      if(tSort==="ecr")return(a.ecrRank||9999)-(b.ecrRank||9999);
      if(tSort==="dynasty")return(b.dynastyScore||0)-(a.dynastyScore||0);
      if(tSort.startsWith("stat:")) {
        const sk=tSort.slice(5);
        const cat=eo.find(c=>c.key===sk);
        return compareByStat(a, b, sk, cat&&!cat.higherIsBetter?"asc":"desc");
      }
      return(S.get(b.id)?.compositeScore??0)-(S.get(a.id)?.compositeScore??0);
    });
  }, [tQuery, tStatKey, tStatOp, tStatVal, tSort, fitScoreFor, S]);
  const tradeRowMetric=pl=> {
    if(tSort==="ecr")return`ECR #${pl.ecrRank||"—"}`;
    if(tSort==="dynasty")return`Dyn ${pl.dynastyScore||"—"}`;
    if(tSort==="fit")return`${Math.round(fitScoreFor(pl))} fit`;
    if(tSort==="expected")return`Exp ${pl.grades?.expectedGrade||"—"} (${pl.grades?.expectedScore||"—"})`;
    if(tSort==="buylow")return`${pl.grades?.signal||"Earned"} (${pl.grades?.currentGrade||"—"}→${pl.grades?.expectedGrade||"—"})`;
    if(tSort.startsWith("stat:")) {
      const sk=tSort.slice(5);
      const cat=eo.find(c=>c.key===sk);
      return cat&&pl.stats[sk]!==void 0?`${ya(pl.stats[sk], cat)} ${sk}`:`— ${sk}`;
    }
    return`${S.get(pl.id)?.compositeScore??50} val`;
  };
  const Be=p.find(Q=>Q.id===U)??p[0], oe=L.useMemo(()=>filterAndSortRoster(y.roster.map(Q=>f.get(Q.playerId)).filter(Q=>!!Q), O), [y.roster, f, filterAndSortRoster, O]), ge=L.useMemo(()=>filterAndSortRoster((Be?.roster??[]).map(Q=>f.get(Q.playerId)).filter(Q=>!!Q), $), [Be?.roster, f, filterAndSortRoster, $]), V=L.useMemo(()=>!Be||O.length===0&&$.length===0&&!ue&&!z?null:Ph(o.teams, y, Be, O, $, f, r, S, o.keeperRules, {givePickRound:ue,receivePickRound:z}), [o.teams, o.keeperRules, y, Be, O, $, ue, z, f, r, S]), rawTe=L.useMemo(()=>Ap(o.teams, y, f, r, S, o.keeperRules), [o.teams, o.keeperRules, y, f, r, S]), te=L.useMemo(()=> {
    const needle=fQuery.trim().toLowerCase();
    const list=rawTe.filter(Q=> {
      if(fStruct!=="all"&&Q.structureGroup!==fStruct)return!1;
      if(needle&&!Q.partnerTeam.name.toLowerCase().includes(needle)&&!Q.givePlayers.some(x=>x.name.toLowerCase().includes(needle))&&!Q.receivePlayers.some(x=>x.name.toLowerCase().includes(needle))&&!(Q.dealType||"").includes(needle))return!1;
      return!0;
    });
    return[...list].sort((a, b)=> {
      if(fSort==="expected")return(b.analysis.breakdown?.expectedDelta??0)-(a.analysis.breakdown?.expectedDelta??0);
      if(fSort==="ecr")return(b.analysis.breakdown?.ecrDelta??0)-(a.analysis.breakdown?.ecrDelta??0);
      if(fSort==="dynasty")return(b.analysis.breakdown?.dynastyDelta??0)-(a.analysis.breakdown?.dynastyDelta??0);
      if(fSort==="proj")return(b.analysis.breakdown?.projDelta??0)-(a.analysis.breakdown?.projDelta??0);
      if(fSort==="scarcity")return(b.analysis.breakdown?.scarcityDelta??0)-(a.analysis.breakdown?.scarcityDelta??0);
      if(fSort.startsWith("stat:")) {
        const sk=fSort.slice(5);
        const cat=eo.find(c=>c.key===sk);
        const da=a.analysis.userCategoryDeltas.find(x=>x.category.key===sk)?.delta??0;
        const db=b.analysis.userCategoryDeltas.find(x=>x.category.key===sk)?.delta??0;
        return cat&&!cat.higherIsBetter?da-db:db-da;
      }
      return b.fitScore-a.fitScore;
    });
  }, [rawTe, fQuery, fSort, fStruct]), ie=(Q, re, v)=> {
    v(Q.includes(re)?Q.filter(Z=>Z!==re):[...Q, re])
  }, ye=async()=> {
    if(V)try {
      await navigator.clipboard.writeText(V.pitchText), xe(!0), setTimeout(()=>xe(!1), 1800)
    }catch{}
  }, Se=()=> {
    !Be||!O.length&&!$.length||(T({
      name:ee.trim()||`${O.length}-for-${$.length} w/ ${Be.name}`, partnerTeamId:Be.id, givePlayerIds:O, receivePlayerIds:$, givePickRound:ue, receivePickRound:z
    }), he(""), H("saved"))
  }, tt=()=> {
    !Be||!O.length&&!$.length||(A(Be.id, O, $), J([]), k([]))
  };
  return p.length===0?s.jsxs("section", {
    className:"card", children:[s.jsxs("h1", {
      className:"card-title", children:[s.jsx(wi, {size:18,className:"text-sky"}), " Trade Lab"]
    }),
    s.jsxs("p", {
      className:"card-subtitle", children:["Add at least one opponent team and their roster in ",
      s.jsx("strong", {children:"Rosters & Import"}), " to analyze proposed trades or auto-generate win-win trade suggestions."]
    }),
    s.jsx("div", {
      children:s.jsx("button", {
        type:"button", className:"btn btn-primary btn-sm", onClick:()=>h("roster"), children:"Add Opponent Teams"
      })
    })]
  }):s.jsxs("div", {
    style:{display:"flex",flexDirection:"column",gap:"1.1rem"}, children:[s.jsx("section", {
      className:"card", children:s.jsxs("div", {
        className:"card-header", children:[s.jsxs("div", {
          children:[s.jsxs("h1", {
            className:"card-title", children:[s.jsx(wi, {size:18,className:"text-sky"}), "MLB Trade Lab — Analyzer & Trade Finder"]
          }),
          s.jsx("p", {
            className:"card-subtitle", children:"Evaluate proposed or hypothetical trades with live MLB category deltas & keeper surplus — or let RosterIQ scan every opponent roster for win-win deals."
          })]
        }),
        s.jsxs("div", {
          className:"subtabs", role:"tablist", children:[s.jsx("button", {
            type:"button", role:"tab", "aria-selected":w==="analyzer", className:`subtab ${w==="analyzer"?"active":""}`, onClick:()=>H("analyzer"), children:"Trade Analyzer"
          }),
          s.jsxs("button", {
            type:"button", role:"tab", "aria-selected":w==="finder", className:`subtab ${w==="finder"?"active":""}`, onClick:()=>H("finder"), children:[s.jsx(gu, {size:14}), " Trade Finder (", te.length, ")"]
          }),
          s.jsxs("button", {
            type:"button", role:"tab", "aria-selected":w==="saved", className:`subtab ${w==="saved"?"active":""}`, onClick:()=>H("saved"), children:["Saved (", o.savedTrades.length, ")"]
          })]
        })]
      })
    }), w==="analyzer"&&Be&&s.jsxs(s.Fragment, {
      children:[
      s.jsxs("section", {
        className:"card", style:{gap:"0.6rem"}, children:[
          s.jsxs("div", {
            style:{display:"flex",gap:"0.5rem",flexWrap:"wrap",alignItems:"center"}, children:[
              s.jsxs("div", {
                style:{position:"relative",flex:"1 1 200px",minInlineSize:0}, children:[
                  s.jsx(dy, {size:16,style:{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",color:"var(--muted)"}}),
                  s.jsx("input", {
                    type:"search", className:"input", style:{paddingLeft:"2.2rem"}, placeholder:"Filter both rosters by name, pos, or stat (e.g. HR>=25, ERA<=3.5)…", value:tQuery, onChange:Q=>setTQuery(Q.target.value)
                  })
                ]
              }),
              s.jsxs("select", {
                className:"league-select", style:{width:"auto"}, "aria-label":"Sort trade rosters", value:tSort, onChange:Q=>setTSort(Q.target.value), children:[
                  s.jsx("option", {value:"val",children:"Sort: Overall Value"}),
                  s.jsx("option", {value:"fit",children:"Sort: Fit for My Team"}),
                  s.jsx("option", {value:"expected",children:"Sort: Expected Grade (xStats)"}),
                  s.jsx("option", {value:"buylow",children:"Sort: Buy-Low Targets"}),
                  s.jsx("option", {value:"ecr",children:"Sort: 2027 ECR"}),
                  s.jsx("option", {value:"dynasty",children:"Sort: Dynasty Value"}),
                  r.map(cat=>s.jsxs("option", {value:`stat:${cat.key}`,children:["Stat Leader: ",cat.key]}, cat.key))
                ]
              })
            ]
          }),
          s.jsxs("div", {
            className:"filter-row", children:[
              s.jsx("span", {className:"muted",style:{fontSize:"0.8rem",fontWeight:600},children:"Stat Filter:"}),
              s.jsxs("select", {
                className:"select", style:{width:"auto"}, value:tStatKey, onChange:Q=> {
                  const v=Q.target.value;
                  setTStatKey(v);
                  const cat=eo.find(c=>c.key===v);
                  if(cat)setTStatOp(cat.higherIsBetter?">=":"<=");
                }, children:[
                  s.jsx("option", {value:"",children:"Any Stat"}),
                  r.map(cat=>s.jsx("option", {value:cat.key,children:`${cat.key} (${cat.label})`}, cat.key))
                ]
              }),
              tStatKey&&s.jsxs(s.Fragment, {
                children:[
                  s.jsxs("select", {
                    className:"select", style:{width:"auto"}, value:tStatOp, onChange:Q=>setTStatOp(Q.target.value), children:[
                      s.jsx("option", {value:">=",children:"≥"}),
                      s.jsx("option", {value:"<=",children:"≤"})
                    ]
                  }),
                  s.jsx("input", {
                    type:"number", step:"any", className:"input tabular", style:{width:92}, placeholder:"Value…", value:tStatVal, onChange:Q=>setTStatVal(Q.target.value)
                  }),
                  s.jsx("button", {
                    type:"button", className:"btn btn-ghost btn-sm", onClick:()=>{setTStatKey("");setTStatVal("")}, children:"Clear"
                  })
                ]
              })
            ]
          })
        ]
      }),
      isMobile&&s.jsxs("div", {
        className:"m-seg-2", role:"tablist", children:[
          s.jsxs("button", {type:"button",className:`subtab ${mTradeStep==="give"?"active":""}`,onClick:()=>setMTradeStep("give"),children:["1. You Give (",O.length,")"]}),
          s.jsxs("button", {type:"button",className:`subtab ${mTradeStep==="recv"?"active":""}`,onClick:()=>setMTradeStep("recv"),children:["2. You Get (",$.length,")"]})
        ]
      }),
      s.jsxs("div", {
        className:`two-col-grid ${isMobile&&V?"m-trade-pad":""}`, children:[(!isMobile||mTradeStep==="give")&&s.jsxs("section", {
          className:"card", children:[s.jsxs("div", {
            className:"card-header", children:[s.jsxs("div", {
              children:[s.jsxs("h2", {
                className:"card-title", style:{fontSize:"0.98rem"}, children:["You Give (", y.name, ")"]
              }),
              s.jsx("p", {className:"card-subtitle",children:"Select players and/or draft pick"})]
            }), O.length>0&&s.jsx("button", {
              type:"button", className:"btn btn-ghost btn-sm", onClick:()=>{J([]),G(void 0)}, children:"Clear"
            })]
          }),
          s.jsxs("label", {
            style:{display:"flex",alignItems:"center",gap:"0.5rem",fontSize:"0.84rem"}, children:[s.jsx("span", {className:"muted",children:"Draft Pick:"}),
            s.jsxs("select", {
              className:"select", style:{width:"auto"}, value:ue??"", onChange:Q=>G(Q.target.value?Number(Q.target.value):void 0), children:[s.jsx("option", {value:"",children:"None"}), Array.from({length:16}, (Q, re)=>re+1).map(Q=>s.jsxs("option", {value:Q,children:["Round ",Q," Pick"]}, Q))]
            })]
          }),
          s.jsx("div", {
            style: {
              maxBlockSize:isMobile?380:300, overflowY:"auto", display:"flex", flexDirection:"column", gap:"0.35rem"
            }, children:oe.map(Q=> {
              const re=O.includes(Q.id), v=S.get(Q.id);
              return s.jsxs("label", {
                style: {
                  display:"flex", alignItems:"center", justifyContent:"space-between", gap:"0.5rem", padding:"0.45rem 0.65rem", borderRadius:"var(--radius-sm)", background:re?"color-mix(in srgb, var(--rose) 14%, transparent)":"var(--surface-elev)", border:re?"1px solid color-mix(in srgb, var(--rose) 45%, transparent)":"1px solid var(--border)", cursor:"pointer"
                }, children:[s.jsxs("span", {
                  style:{display:"inline-flex",alignItems:"center",gap:"0.5rem",minInlineSize:0}, children:[s.jsx("input", {type:"checkbox",checked:re,onChange:()=>ie(O,Q.id,J)}),
                  s.jsx("span", {
                    style:{fontWeight:600}, children:Q.name
                  }),
                  s.jsx("span", {className:"badge badge-neutral",children:Q.positions.join("/")})]
                }),
                s.jsx("span", {
                  className:"tabular muted", style:{fontSize:"0.8rem"}, children:tradeRowMetric(Q)
                })]
              }, Q.id)
            })
          })]
        }),
        (!isMobile||mTradeStep==="recv")&&s.jsxs("section", {
          className:"card", children:[s.jsxs("div", {
            className:"card-header", children:[s.jsxs("div", {
              style:{flex:1,minInlineSize:0}, children:[s.jsx("h2", {
                className:"card-title", style:{fontSize:"0.98rem"}, children:"You Receive From"
              }),
              s.jsx("select", {
                className:"select", style:{marginTop:"0.4rem"}, "aria-label":"Trade partner team", value:Be.id, onChange:Q=>{j(Q.target.value),k([])}, children:p.map(Q=>s.jsxs("option", {value:Q.id,children:[Q.name," (",Q.roster.length," players)"]}, Q.id))
              })]
            }), $.length>0&&s.jsx("button", {
              type:"button", className:"btn btn-ghost btn-sm", onClick:()=>{k([]),X(void 0)}, children:"Clear"
            })]
          }),
          s.jsxs("label", {
            style:{display:"flex",alignItems:"center",gap:"0.5rem",fontSize:"0.84rem"}, children:[s.jsx("span", {className:"muted",children:"Draft Pick:"}),
            s.jsxs("select", {
              className:"select", style:{width:"auto"}, value:z??"", onChange:Q=>X(Q.target.value?Number(Q.target.value):void 0), children:[s.jsx("option", {value:"",children:"None"}), Array.from({length:16}, (Q, re)=>re+1).map(Q=>s.jsxs("option", {value:Q,children:["Round ",Q," Pick"]}, Q))]
            })]
          }),
          s.jsx("div", {
            style: {
              maxBlockSize:isMobile?380:300, overflowY:"auto", display:"flex", flexDirection:"column", gap:"0.35rem"
            }, children:ge.map(Q=> {
              const re=$.includes(Q.id), v=S.get(Q.id);
              return s.jsxs("label", {
                style: {
                  display:"flex", alignItems:"center", justifyContent:"space-between", gap:"0.5rem", padding:"0.45rem 0.65rem", borderRadius:"var(--radius-sm)", background:re?"color-mix(in srgb, var(--accent) 14%, transparent)":"var(--surface-elev)", border:re?"1px solid color-mix(in srgb, var(--accent) 45%, transparent)":"1px solid var(--border)", cursor:"pointer"
                }, children:[s.jsxs("span", {
                  style:{display:"inline-flex",alignItems:"center",gap:"0.5rem",minInlineSize:0}, children:[s.jsx("input", {type:"checkbox",checked:re,onChange:()=>ie($,Q.id,k)}),
                  s.jsx("span", {
                    style:{fontWeight:600}, children:Q.name
                  }),
                  s.jsx("span", {className:"badge badge-neutral",children:Q.positions.join("/")})]
                }),
                s.jsx("span", {
                  className:"tabular muted", style:{fontSize:"0.8rem"}, children:tradeRowMetric(Q)
                })]
              }, Q.id)
            })
          })]
        })]
      }), isMobile&&V&&s.jsxs(s.Fragment, {
        children:[
          s.jsxs("button", {
            type:"button", className:"m-sticky-verdict", onClick:()=>setMVerdictOpen(!0), children:[
              s.jsxs("span", {
                className:V.verdict==="Clear Win"||V.verdict==="Slight Edge"?"text-green":V.verdict==="Fair Deal"?"text-sky":"text-rose", children:[V.verdict, " • ", V.netValueDelta>=0?`+${V.netValueDelta}`:V.netValueDelta, " Net • ", V.fairnessScore, "% Fair"]
              }),
              s.jsx("span", {children:"Breakdown ▴"})
            ]
          }),
          s.jsx(MobileSheet, {
            open:mVerdictOpen,
            onClose:()=>setMVerdictOpen(!1),
            title:`Trade Verdict: ${V.verdict}`,
            subtitle:`Sent ${V.giveValue} vs Received ${V.receiveValue} (${V.netValueDelta>=0?`+${V.netValueDelta}`:V.netValueDelta}) • ${V.fairnessScore}% Fair`,
            children:s.jsxs(s.Fragment, {
              children:[
                V.breakdown&&s.jsxs("div", {
                  className:"kpi-grid", children:[
                    s.jsxs("div", {className:"kpi-tile",children:[s.jsx("span", {className:"kpi-label",children:"2027 Proj"}), s.jsx("span", {className:`kpi-value tabular ${V.breakdown.projDelta>=0?"text-green":"text-rose"}`,children:V.breakdown.projDelta>=0?`+${V.breakdown.projDelta}`:V.breakdown.projDelta})]}),
                    s.jsxs("div", {className:"kpi-tile",children:[s.jsx("span", {className:"kpi-label",children:"Expected xStats"}), s.jsx("span", {className:`kpi-value tabular ${(V.breakdown.expectedDelta??0)>=0?"text-green":"text-rose"}`,children:(V.breakdown.expectedDelta??0)>=0?`+${V.breakdown.expectedDelta??0}`:V.breakdown.expectedDelta})]}),
                    s.jsxs("div", {className:"kpi-tile",children:[s.jsx("span", {className:"kpi-label",children:"2027 ECR"}), s.jsx("span", {className:`kpi-value tabular ${V.breakdown.ecrDelta>=0?"text-green":"text-rose"}`,children:V.breakdown.ecrDelta>=0?`+${V.breakdown.ecrDelta}`:V.breakdown.ecrDelta})]}),
                    s.jsxs("div", {className:"kpi-tile",children:[s.jsx("span", {className:"kpi-label",children:"Scarcity / Dyn"}), s.jsxs("span", {className:`kpi-value tabular ${V.breakdown.dynastyDelta>=0?"text-green":"text-rose"}`,style:{fontSize:"0.98rem"},children:[V.breakdown.scarcityDelta>=0?`+${V.breakdown.scarcityDelta}`:V.breakdown.scarcityDelta," / ",V.breakdown.dynastyDelta>=0?`+${V.breakdown.dynastyDelta}`:V.breakdown.dynastyDelta]})]})
                  ]
                }),
                V.insights.length>0&&s.jsx("ul", {style:{margin:0,paddingLeft:"1.1rem",fontSize:"0.82rem",display:"flex",flexDirection:"column",gap:"0.2rem"},children:V.insights.map((Q, re)=>s.jsx("li", {children:Q}, re))}),
                s.jsx("div", {
                  className:"category-board m-cat-3", children:V.userCategoryDeltas.map(Q=> {
                    const re=Math.abs(Q.delta)<.001;
                    return s.jsxs("div", {
                      className:`cat-tile ${re?"":Q.improved?"win":"loss"}`, children:[
                        s.jsxs("div", {className:"cat-tile-top",children:[s.jsx("span", {children:Q.category.key}), Q.wasNeed&&s.jsx("span", {className:"text-amber",children:"NEED"})]}),
                        s.jsxs("div", {className:"tabular",style:{fontSize:"0.76rem"},children:[Q.beforeFormatted,"→",s.jsx("strong", {className:re?"":Q.improved?"text-green":"text-rose",children:Q.afterFormatted})]})
                      ]
                    }, Q.category.key);
                  })
                }),
                s.jsxs("div", {style:{background:"var(--surface-elev)",borderRadius:"var(--radius-sm)",padding:"0.65rem",fontSize:"0.8rem",color:"var(--muted)"},children:[s.jsx("strong", {children:"Pitch:"}), " “", V.pitchText, "”"]}),
                s.jsxs("div", {
                  style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.5rem"}, children:[
                    s.jsxs("button", {type:"button",className:"btn btn-primary btn-sm",onClick:()=>{tt();setMVerdictOpen(!1)},children:[s.jsx(wi, {size:14}), " Execute"]}),
                    s.jsxs("button", {type:"button",className:"btn btn-secondary btn-sm",onClick:()=>void ye(),children:[be?s.jsx(cy, {size:14}):s.jsx(ry, {size:14}), be?"Copied!":"Copy Pitch"]})
                  ]
                }),
                s.jsxs("div", {
                  style:{display:"flex",gap:"0.45rem"}, children:[
                    s.jsx("input", {type:"text",className:"input",placeholder:"Name to save…",value:ee,onChange:Q=>he(Q.target.value)}),
                    s.jsx("button", {type:"button",className:"btn btn-secondary btn-sm",onClick:()=>{Se();setMVerdictOpen(!1)},children:"Save"})
                  ]
                })
              ]
            })
          })
        ]
      }), !isMobile&&(V?s.jsxs("section", {
        className:"card", children:[s.jsxs("div", {
          className:"card-header", children:[s.jsxs("div", {
            children:[s.jsxs("h2", {
              className:"card-title", children:["Trade Verdict:", " ",
              s.jsx("span", {
                className:V.verdict==="Clear Win"||V.verdict==="Slight Edge"?"text-green":V.verdict==="Fair Deal"?"text-sky":"text-rose", children:V.verdict
              })]
            }),
            s.jsxs("p", {
              className:"card-subtitle", children:["Sent: ",
              s.jsx("strong", {className:"tabular",children:V.giveValue}), " vs Received:", " ",
              s.jsx("strong", {className:"tabular",children:V.receiveValue}), " (Net", " ",
              s.jsx("strong", {
                className:V.netValueDelta>=0?"text-green":"text-rose", children:V.netValueDelta>=0?`+${V.netValueDelta}`:V.netValueDelta
              }), ") • Fairness: ",
              s.jsxs("strong", {className:"tabular",children:[V.fairnessScore,"%"]})]
            })]
          }),
          s.jsxs("div", {
            className:"filter-row", children:[s.jsxs("button", {
              type:"button", className:"btn btn-primary btn-sm", onClick:tt, children:[s.jsx(wi, {size:14}), " Execute Trade (Shift Rosters)"]
            }),
            s.jsxs("button", {
              type:"button", className:"btn btn-secondary btn-sm", onClick:()=>void ye(), children:[be?s.jsx(cy, {size:14}):s.jsx(ry, {size:14}), be?"Pitch Copied!":"Copy Pitch"]
            })]
          })]
        }), V.breakdown&&s.jsxs("div", {
          className:"kpi-grid", children:[
          s.jsxs("div", {
            className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"2027 Projections"}),
            s.jsx("span", {
              className:`kpi-value tabular ${V.breakdown.projDelta>=0?"text-green":"text-rose"}`, children:V.breakdown.projDelta>=0?`+${V.breakdown.projDelta}`:V.breakdown.projDelta
            }),
            s.jsx("span", {className:"kpi-sub",children:"Multi-yr proj delta"})]
          }),
          s.jsxs("div", {
            className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"2027 ECR Value"}),
            s.jsx("span", {
              className:`kpi-value tabular ${V.breakdown.ecrDelta>=0?"text-green":"text-rose"}`, children:V.breakdown.ecrDelta>=0?`+${V.breakdown.ecrDelta}`:V.breakdown.ecrDelta
            }),
            s.jsx("span", {className:"kpi-sub",children:"Expert consensus delta"})]
          }),
          s.jsxs("div", {
            className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"Pos Scarcity"}),
            s.jsx("span", {
              className:`kpi-value tabular ${V.breakdown.scarcityDelta>=0?"text-green":"text-rose"}`, children:V.breakdown.scarcityDelta>=0?`+${V.breakdown.scarcityDelta}`:V.breakdown.scarcityDelta
            }),
            s.jsx("span", {className:"kpi-sub",children:"Scarcity / VORP edge"})]
          }),
          s.jsxs("div", {
            className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"Expected xStats"}),
            s.jsx("span", {
              className:`kpi-value tabular ${(V.breakdown.expectedDelta??0)>=0?"text-green":"text-rose"}`, children:(V.breakdown.expectedDelta??0)>=0?`+${V.breakdown.expectedDelta??0}`:V.breakdown.expectedDelta
            }),
            s.jsx("span", {className:"kpi-sub",children:"Statcast buy-low edge"})]
          }),
          s.jsxs("div", {
            className:"kpi-tile", children:[s.jsx("span", {className:"kpi-label",children:"Dynasty & Needs"}),
            s.jsx("span", {
              className:`kpi-value tabular ${V.breakdown.dynastyDelta>=0?"text-green":"text-rose"}`, children:V.breakdown.dynastyDelta>=0?`+${V.breakdown.dynastyDelta}`:V.breakdown.dynastyDelta
            }),
            s.jsxs("span", {
              className:"kpi-sub", children:[V.breakdown.needsHits, " cat need", V.breakdown.needsHits===1?"":"s", " upgraded"]
            })]
          })]
        }), V.insights.length>0&&s.jsx("ul", {
          style: {
            margin:0, paddingLeft:"1.15rem", display:"flex", flexDirection:"column", gap:"0.25rem", fontSize:"0.88rem"
          }, children:V.insights.map((Q, re)=>s.jsx("li", {children:Q}, re))
        }),
        s.jsxs("div", {
          children:[s.jsxs("h3", {
            style:{fontSize:"0.9rem",marginBottom:"0.5rem"}, children:["Projected Category Impact (", y.name, ")"]
          }),
          s.jsx("div", {
            className:"category-board", children:V.userCategoryDeltas.map(Q=> {
              const re=Math.abs(Q.delta)<.001;
              return s.jsxs("div", {
                className:`cat-tile ${re?"":Q.improved?"win":"loss"}`, children:[s.jsxs("div", {
                  className:"cat-tile-top", children:[s.jsx("span", {children:Q.category.key}), Q.wasNeed&&s.jsx("span", {className:"text-amber",children:"NEED"})]
                }),
                s.jsxs("div", {
                  className:"tabular", style:{fontSize:"0.84rem"}, children:[Q.beforeFormatted, " →", " ",
                  s.jsx("strong", {className:re?"":Q.improved?"text-green":"text-rose",children:Q.afterFormatted})]
                })]
              }, Q.category.key)
            })
          })]
        }),
        s.jsxs("div", {
          style: {
            background:"var(--surface-elev)", borderRadius:"var(--radius-md)", padding:"0.75rem 0.9rem", fontSize:"0.84rem", color:"var(--muted)"
          }, children:[s.jsx("strong", {children:"Ready-to-send pitch:"}), " “", V.pitchText, "”"]
        }),
        s.jsxs("div", {
          className:"filter-row", children:[s.jsx("input", {
            type:"text", className:"input", style:{maxInlineSize:300}, placeholder:"Name this scenario to save…", value:ee, onChange:Q=>he(Q.target.value)
          }),
          s.jsxs("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:Se, children:[s.jsx(Wp, {size:14}), " Save Scenario"]
          })]
        })]
      }):s.jsx("section", {
        className:"card", children:s.jsxs("p", {
          className:"card-subtitle", children:["Check one or more players on each side above to evaluate live MLB category impact and keeper surplus, or switch to ",
          s.jsx("strong", {children:"Trade Finder"}), "!"]
        })
      }))]
    }), w==="finder"&&s.jsxs(s.Fragment, {
      children:[
      s.jsxs("section", {
        className:"card", style:{gap:"0.6rem"}, children:[
          s.jsxs("div", {
            style:{display:"flex",gap:"0.5rem",flexWrap:"wrap",alignItems:"center"}, children:[
              s.jsxs("div", {
                style:{position:"relative",flex:"1 1 200px",minInlineSize:0}, children:[
                  s.jsx(dy, {size:16,style:{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",color:"var(--muted)"}}),
                  s.jsx("input", {
                    type:"search", className:"input", style:{paddingLeft:"2.2rem"}, placeholder:"Search trade suggestions by player, team, or 2-for-1…", value:fQuery, onChange:Q=>setFQuery(Q.target.value)
                  })
                ]
              }),
              s.jsxs("select", {
                className:"league-select", style:{width:"auto"}, "aria-label":"Sort trade suggestions", value:fSort, onChange:Q=>setFSort(Q.target.value), children:[
                  s.jsx("option", {value:"fit",children:"Sort: Fit for My Team"}),
                  s.jsx("option", {value:"expected",children:"Sort: Expected xStats (Buy Low)"}),
                  s.jsx("option", {value:"ecr",children:"Sort: 2027 ECR Edge"}),
                  s.jsx("option", {value:"dynasty",children:"Sort: Dynasty Value Edge"}),
                  s.jsx("option", {value:"proj",children:"Sort: 2027 Projections Edge"}),
                  s.jsx("option", {value:"scarcity",children:"Sort: Position Scarcity Edge"}),
                  r.map(cat=>s.jsxs("option", {value:`stat:${cat.key}`,children:["Boost Stat: ",cat.key]}, cat.key))
                ]
              })
            ]
          }),
          s.jsx("div", {
            className:isMobile?"mobile-chip-strip":"filter-row", children:[
              {id:"all",l:`All Deals (${rawTe.length})`},
              {id:"1-for-1",l:`1-for-1 (${rawTe.filter(x=>x.structureGroup==="1-for-1").length})`},
              {id:"many-for-1",l:`Many-for-1 (${rawTe.filter(x=>x.structureGroup==="many-for-1").length})`},
              {id:"1-for-many",l:`1-for-Many (${rawTe.filter(x=>x.structureGroup==="1-for-many").length})`},
              {id:"many-for-many",l:`Many-for-Many (${rawTe.filter(x=>x.structureGroup==="many-for-many").length})`}
            ].map(x=>s.jsx("button", {
              type:"button", className:`pill-btn ${fStruct===x.id?"active":""}`, onClick:()=>setFStruct(x.id), children:x.l
            }, x.id))
          })
        ]
      }),
      s.jsxs("div", {
        className:"two-col-grid", children:[te.map(Q=>s.jsxs("article", {
        className:"card", style:{gap:"0.65rem"}, children:[s.jsxs("div", {
          style:{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:"0.5rem"}, children:[s.jsxs("div", {
            children:[s.jsx("h2", {
              style:{fontSize:"0.98rem",fontWeight:700}, children:Q.headline
            }),
            s.jsxs("p", {
              className:"kpi-sub", style:{display:"flex",alignItems:"center",gap:"0.35rem",flexWrap:"wrap",marginTop:"0.2rem"}, children:[
                Q.dealType&&s.jsx("span", {className:`badge ${Q.structureGroup==="1-for-1"?"badge-neutral":Q.structureGroup==="many-for-1"?"badge-purple":Q.structureGroup==="1-for-many"?"badge-amber":"badge-sky"}`,children:Q.dealType}),
                "Partner: ",
                s.jsx("strong", {children:Q.partnerTeam.name})
              ]
            })]
          }),
          s.jsxs("span", {className:"badge badge-green tabular",children:[Q.fitScore,"% Fit"]})]
        }),
        s.jsxs("div", {
          className:"trade-pair-grid", style: {
            display:"grid", gridTemplateColumns:"1fr auto 1fr", alignItems:"center", gap:"0.6rem", background:"var(--surface-elev)", padding:"0.65rem 0.8rem", borderRadius:"var(--radius-md)"
          }, children:[s.jsxs("div", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",alignItems:"flex-start"}, children:[s.jsxs("div", {className:"kpi-label",children:["You Send (",Q.givePlayers.length,")"]}), Q.givePlayers.map(re=>s.jsxs("button", {
              type:"button", className:"player-btn", onClick:()=>d(re), children:[re.name, " (", re.positions.join("/"), ")"]
            }, re.id))]
          }),
          s.jsx(wi, {size:16,className:"muted"}),
          s.jsxs("div", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",alignItems:"flex-start"}, children:[s.jsxs("div", {className:"kpi-label",children:["You Get (",Q.receivePlayers.length,")"]}), Q.receivePlayers.map(re=>s.jsxs("button", {
              type:"button", className:"player-btn text-green", onClick:()=>d(re), children:[re.name, " (", re.positions.join("/"), ")"]
            }, re.id))]
          })]
        }),
        s.jsx("p", {className:"card-subtitle",children:Q.whyPartnerAccepts}),
        s.jsxs("div", {
          className:"filter-row", style:{marginTop:"auto"}, children:[s.jsx("button", {
            type:"button", className:"btn btn-primary btn-sm", onClick:()=>g({
              partnerTeamId:Q.partnerTeam.id, givePlayerIds:Q.givePlayers.map(re=>re.id), receivePlayerIds:Q.receivePlayers.map(re=>re.id)
            }), children:"Open in Analyzer"
          }),
          s.jsxs("span", {
            className:"badge badge-sky tabular", children:[Q.analysis.verdict, " • ", Q.analysis.fairnessScore, "% Fair"]
          })]
        })]
      }, Q.id)), te.length===0&&s.jsx("div", {
        className:"card", children:s.jsx("p", {
          className:"card-subtitle", children:"Import rosters for more league teams to unlock automatic win-win trade suggestions across the league."
        })
      })]
    })]
    }), w==="saved"&&s.jsxs("section", {
      className:"card", children:[s.jsx("h2", {className:"card-title",children:"Saved Hypothetical & Proposed Trades"}), o.savedTrades.length===0?s.jsx("p", {className:"card-subtitle",children:"No saved trade scenarios yet."}):s.jsx("div", {
        style:{display:"flex",flexDirection:"column",gap:"0.6rem"}, children:o.savedTrades.map(Q=> {
          const re=o.teams.find(v=>v.id===Q.partnerTeamId);
          return s.jsxs("div", {
            style: {
              background:"var(--surface-elev)", border:"1px solid var(--border)", borderRadius:"var(--radius-md)", padding:"0.75rem 0.9rem", display:"flex", justifyContent:"space-between", alignItems:"center", gap:"0.75rem", flexWrap:"wrap"
            }, children:[s.jsxs("div", {
              children:[s.jsx("div", {
                style:{fontWeight:700}, children:Q.name
              }),
              s.jsxs("div", {
                className:"kpi-sub", children:["With ", re?.name||"Partner", " • Saved ", new Date(Q.createdAt).toLocaleDateString()]
              })]
            }),
            s.jsxs("div", {
              className:"filter-row", children:[s.jsx("button", {
                type:"button", className:"btn btn-secondary btn-sm", onClick:()=> {
                  j(Q.partnerTeamId), J(Q.givePlayerIds), k(Q.receivePlayerIds), G(Q.givePickRound), X(Q.receivePickRound), H("analyzer")
                }, children:"Load"
              }),
              s.jsx("button", {
                type:"button", className:"btn btn-danger btn-sm", "aria-label":`Delete ${Q.name}`, onClick:()=>B(Q.id), children:s.jsx(Hi, {size:14})
              })]
            })]
          }, Q.id)
        })
      })]
    })]
  })
}
const n1=["ALL",
"Keep",
"Target",
"Trade Block",
"Stream",
"Sleeper",
"Injury Watch"];
function i1() {
  const {
    league:o, playersById:y, deletePlayerNote:f, clearAllPlayerNotes, addLeagueNote:r, deleteLeagueNote:S, clearAllLeagueNotes, toggleWatchlist:T, clearAllWatchlist, clearAllNotesAndWatchlist, setInspectedPlayer:B
  }
  =zl(), isMobile=useIsMobile(), [mNotesTab, setMNotesTab]=L.useState("players"), [A, _]=L.useState("ALL"), [g, d]=L.useState(""), [h, p]=L.useState(""), w=L.useMemo(()=>Object.values(o.playerNotes).filter(j=>A==="ALL"||j.tags.includes(A)).sort((j, O)=>O.updatedAt.localeCompare(j.updatedAt)), [o.playerNotes, A]), H=L.useMemo(()=>o.watchlist.map(j=>y.get(j)).filter(j=>!!j), [o.watchlist, y]), U=j=> {
    j.preventDefault(), !(!g.trim()&&!h.trim())&&(r(g, h), d(""), p(""))
  };
  const totalNotesCount=Object.keys(o.playerNotes||{}).length;
  const hasAnything=totalNotesCount>0||H.length>0||(o.leagueNotes?.length||0)>0;
  return s.jsxs("div", {
    style:{display:"flex",flexDirection:"column",gap:"1.1rem"}, children:[
    hasAnything&&s.jsxs("div", {
      style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",flexWrap:"wrap"}, children:[
        s.jsxs("span", {className:"kpi-sub",children:[totalNotesCount," player notes • ",H.length," watchlisted • ",o.leagueNotes.length," strategy notes"]}),
        s.jsxs("button", {
          type:"button", className:"btn btn-danger btn-sm", onClick:()=>{if(window.confirm("Clear ALL player notes, strategy notes, and your entire Watchlist?"))clearAllNotesAndWatchlist()}, children:[s.jsx(Hi, {size:14}), " Clear All Notes & Watchlist"]
        })
      ]
    }),
    isMobile&&s.jsxs("div", {
      className:"m-seg-3", role:"tablist", children:[
        s.jsxs("button", {type:"button",className:`subtab ${mNotesTab==="players"?"active":""}`,onClick:()=>setMNotesTab("players"),children:["Notes (",w.length,")"]}),
        s.jsxs("button", {type:"button",className:`subtab ${mNotesTab==="watch"?"active":""}`,onClick:()=>setMNotesTab("watch"),children:["Watch (",H.length,")"]}),
        s.jsxs("button", {type:"button",className:`subtab ${mNotesTab==="strat"?"active":""}`,onClick:()=>setMNotesTab("strat"),children:["Strategy (",o.leagueNotes.length,")"]})
      ]
    }),
    s.jsxs("div", {
      className:"split-grid", children:[(!isMobile||mNotesTab==="players")&&s.jsxs("section", {
        className:"card", children:[s.jsxs("div", {
          className:"card-header", children:[s.jsxs("div", {
            children:[s.jsxs("h1", {
              className:"card-title", children:[s.jsx(pu, {size:18,className:"text-purple"}), "MLB Player Scouting Notes"]
            }),
            s.jsx("p", {
              className:"card-subtitle", children:"Tap any player anywhere in the app to attach notes & tags — synced across Mac & phone via Google Drive."
            })]
          }), totalNotesCount>0&&s.jsxs("button", {
            type:"button", className:"btn btn-danger btn-sm", onClick:()=>{if(window.confirm(`Clear all ${totalNotesCount} player notes?`))clearAllPlayerNotes()}, children:[s.jsx(Hi, {size:14}), " Clear All"]
          })]
        }),
        s.jsx("div", {
          className:"filter-row", children:n1.map(j=>s.jsx("button", {
            type:"button", className:`pill-btn ${A===j?"active":""}`, onClick:()=>_(j), children:j
          }, j))
        }), w.length===0?s.jsx("p", {
          className:"card-subtitle", children:"No player notes matching this filter yet. Click any player name on Rosters, Free Agents, or Keepers to add one!"
        }):s.jsx("div", {
          style:{display:"flex",flexDirection:"column",gap:"0.6rem"}, children:w.map(j=> {
            const O=y.get(j.playerId);
            return s.jsxs("article", {
              style: {
                background:"var(--surface-elev)", border:"1px solid var(--border)", borderRadius:"var(--radius-md)", padding:"0.75rem 0.9rem", display:"flex", flexDirection:"column", gap:"0.35rem"
              }, children:[s.jsxs("div", {
                style:{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"0.5rem"}, children:[s.jsxs("div", {
                  style:{display:"flex",alignItems:"center",gap:"0.45rem",flexWrap:"wrap"}, children:[O?s.jsx("button", {type:"button",className:"player-btn",onClick:()=>B(O),children:j.playerName}):s.jsx("strong", {children:j.playerName}), j.tags.map(J=>s.jsx("span", {className:"badge badge-purple",children:J}, J))]
                }),
                s.jsx("button", {
                  type:"button", className:"btn btn-ghost btn-sm", "aria-label":`Delete note for ${j.playerName}`, onClick:()=>f(j.playerId), children:s.jsx(Hi, {size:14})
                })]
              }),
              s.jsx("p", {
                style:{fontSize:"0.88rem"}, children:j.text
              }),
              s.jsxs("span", {
                className:"kpi-sub", children:["Updated ", new Date(j.updatedAt).toLocaleDateString()]
              })]
            }, j.playerId)
          })
        })]
      }),
      (!isMobile||mNotesTab!=="players")&&s.jsxs("div", {
        style:{display:"flex",flexDirection:"column",gap:"1rem"}, children:[(!isMobile||mNotesTab==="watch")&&s.jsxs("section", {
          className:"card", children:[s.jsxs("div", {
            className:"card-header", children:[s.jsxs("h2", {
              className:"card-title", children:[s.jsx(yu, {size:18,className:"text-amber"}), "Watchlist (", H.length, ")"]
            }), H.length>0&&s.jsxs("button", {
              type:"button", className:"btn btn-danger btn-sm", onClick:()=>{if(window.confirm(`Remove all ${H.length} players from Watchlist?`))clearAllWatchlist()}, children:[s.jsx(Hi, {size:14}), " Clear All"]
            })]
          }), H.length===0?s.jsx("p", {
            className:"card-subtitle", children:"Star MLB players in Free Agents or Player Details to track them here."
          }):s.jsx("div", {
            style:{display:"flex",flexDirection:"column",gap:"0.5rem"}, children:H.map(j=>s.jsxs("div", {
              style: {
                display:"flex", justifyContent:"space-between", alignItems:"center", gap:"0.5rem", padding:"0.55rem 0.7rem", borderRadius:"var(--radius-sm)", background:"var(--surface-elev)", border:"1px solid var(--border)"
              }, children:[s.jsxs("div", {
                children:[s.jsx("button", {type:"button",className:"player-btn",onClick:()=>B(j),children:j.name}),
                s.jsxs("div", {className:"kpi-sub",children:[j.positions.join("/")," • ",j.proTeam]})]
              }),
              s.jsx("button", {
                type:"button", className:"btn btn-ghost btn-sm", "aria-label":`Remove ${j.name} from watchlist`, onClick:()=>T(j.id), children:s.jsx(Hi, {size:14})
              })]
            }, j.id))
          })]
        }),
        (!isMobile||mNotesTab==="strat")&&s.jsxs("section", {
          className:"card", children:[s.jsxs("div", {
            className:"card-header", children:[s.jsx("h2", {className:"card-title",children:"League Strategy Notebook"}), o.leagueNotes.length>0&&s.jsxs("button", {
              type:"button", className:"btn btn-danger btn-sm", onClick:()=>{if(window.confirm(`Clear all ${o.leagueNotes.length} strategy notes?`))clearAllLeagueNotes()}, children:[s.jsx(Hi, {size:14}), " Clear All"]
            })]
          }),
          s.jsxs("form", {
            onSubmit:U, style:{display:"flex",flexDirection:"column",gap:"0.55rem"}, children:[s.jsx("input", {
              type:"text", className:"input", placeholder:"Note title (e.g., Keeper Deadline, Trade Targets)…", value:g, onChange:j=>d(j.target.value)
            }),
            s.jsx("textarea", {
              className:"textarea", placeholder:"Write league strategy notes, rival manager habits, draft reminders…", value:h, onChange:j=>p(j.target.value)
            }),
            s.jsx("div", {
              style:{display:"flex",justifyContent:"flex-end"}, children:s.jsxs("button", {
                type:"submit", className:"btn btn-primary btn-sm", children:[s.jsx(fy, {size:14}), " Add League Note"]
              })
            })]
          }),
          s.jsx("div", {
            style:{display:"flex",flexDirection:"column",gap:"0.55rem"}, children:o.leagueNotes.map(j=>s.jsxs("article", {
              style: {
                background:"var(--surface-elev)", border:"1px solid var(--border)", borderRadius:"var(--radius-md)", padding:"0.7rem 0.85rem", display:"flex", flexDirection:"column", gap:"0.3rem"
              }, children:[s.jsxs("div", {
                style:{display:"flex",justifyContent:"space-between",alignItems:"center"}, children:[s.jsx("strong", {children:j.title}),
                s.jsx("button", {
                  type:"button", className:"btn btn-ghost btn-sm", "aria-label":`Delete ${j.title}`, onClick:()=>S(j.id), children:s.jsx(Hi, {size:14})
                })]
              }),
              s.jsx("p", {
                className:"card-subtitle", style:{color:"var(--text)"}, children:j.text
              })]
            }, j.id))
          })]
        })]
      })]
    })]
  })
}
function escPrintHtml(str) {
  return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function printDraftDocument(docTitle, bodyHtml, landscape = !1) {
  const fullHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escPrintHtml(docTitle)}</title>
<style>
  @page { size: ${landscape ? "landscape" : "portrait"}; margin: 0.42in; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; background: #ffffff; font-size: 11px; line-height: 1.32; }
  .print-head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 8px; gap: 12px; }
  .print-head h1 { margin: 0; font-size: 16px; font-weight: 800; letter-spacing: -0.01em; }
  .print-meta { font-size: 10px; color: #475569; margin-top: 2px; }
  .needs-bar { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 5px; padding: 5px 8px; margin-bottom: 10px; font-size: 10px; display: flex; flex-wrap: wrap; gap: 12px; }
  .needs-bar strong { color: #0f172a; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  thead { display: table-header-group; }
  th { background: #f1f5f9; border-bottom: 1.5px solid #94a3b8; text-align: left; padding: 4px 5px; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.03em; color: #334155; }
  td { border-bottom: 1px solid #e2e8f0; padding: 4px 5px; vertical-align: middle; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  tr.is-kept td { color: #64748b; text-decoration: line-through; background: #f8fafc; }
  .chk { display: inline-block; width: 11px; height: 11px; border: 1.4px solid #334155; border-radius: 2px; vertical-align: middle; }
  .tag { display: inline-block; padding: 1px 4px; border-radius: 3px; font-size: 8.5px; font-weight: 700; border: 1px solid #cbd5e1; background: #f8fafc; color: #1e293b; }
  .tag-tier { background: #fef3c7; border-color: #f59e0b; color: #92400e; }
  .tag-kept { background: #ede9fe; border-color: #8b5cf6; color: #5b21b6; text-decoration: none; }
  .tag-mine { background: #dcfce7; border-color: #22c55e; color: #166534; }
  .board-grid { display: grid; grid-template-columns: repeat(${landscape ? 2 : 1}, minmax(0, 1fr)); gap: 10px; align-items: start; }
  .board-card { border: 1px solid #94a3b8; border-radius: 6px; padding: 6px 8px; break-inside: avoid; page-break-inside: avoid; }
  .board-title { font-size: 12px; font-weight: 800; border-bottom: 1.5px solid #0f172a; padding-bottom: 3px; margin: 0 0 5px; display: flex; justify-content: space-between; align-items: baseline; }
  .board-title span { font-size: 9.5px; font-weight: 600; color: #475569; }
  .board-card table td { padding: 2.5px 4px; font-size: 9.8px; }
  .board-card table th { padding: 2.5px 4px; font-size: 8.5px; }
  .muted { color: #64748b; }
  .num { text-align: right; white-space: nowrap; }
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>${bodyHtml}</body>
</html>`;
  try {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.setAttribute("aria-hidden", "true");
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) throw new Error("iframe unavailable");
    doc.open();
    doc.write(fullHtml);
    doc.close();
    const cleanup = () => { setTimeout(() => { try { iframe.remove(); } catch {} }, 1500); };
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } finally {
        cleanup();
      }
    }, 120);
  } catch {
    const w = window.open("", "_blank");
    if (w) {
      w.document.open();
      w.document.write(fullHtml);
      w.document.close();
      setTimeout(() => { w.focus(); w.print(); }, 180);
    }
  }
}
function parseYahooPositionsText(rawText, players) {
  const norm=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const byName=new Map;
  for(const p of players)byName.set(norm(p.name), p);
  const valid=new Set(["C", "1B", "2B", "3B", "SS", "OF", "LF", "CF", "RF", "DH", "UTIL", "SP", "RP"]);
  const out={};
  let matched=0;
  for(const line of rawText.split(/\r?\n/)) {
    const t=line.trim();
    if(!t)continue;
    let namePart="", posPart="";
    if(t.includes("\t")) {
      const cols=t.split("\t").map(c=>c.trim()).filter(Boolean);
      namePart=cols[0]||"";
      posPart=cols.slice(1).join(" ")
    }
    else if(t.includes(" - ")) {
      const idx=t.lastIndexOf(" - ");
      namePart=t.slice(0, idx).replace(/\b[A-Z]{2,3}\s*$/, "").trim();
      posPart=t.slice(idx+3)
    }
    else if(t.includes(",")) {
      const idx=t.indexOf(",");
      namePart=t.slice(0, idx).trim();
      posPart=t.slice(idx+1)
    }
    else continue;
    const pl=byName.get(norm(namePart))||Ri(namePart, players, posPart)?.player;
    if(!pl)continue;
    const toks=posPart.toUpperCase().split(/[^A-Z0-9]+/).filter(x=>valid.has(x)).map(x=>x==="LF"||x==="CF"||x==="RF"?"OF":x==="DH"||x==="UTIL"?"Util":x);
    const uniq=Array.from(new Set(toks));
    if(uniq.length>0) {
      out[pl.id]=uniq;
      matched++
    }
  }
  return {
    overrides:out, matched
  };
}
function d1() {
  const {
    mlbDb, effectiveMarketData, mlbPlayers:o, playersById:y, league:f, userTeam:r, enabledCategories:S, playerEvals:T, updateDraftPlan:A, updateRosterEntryMeta, setInspectedPlayer:g, bulkSetPlayerPositions, refreshMlbStats, isLoadingMlb, setCustomEcr, clearCustomEcr
  }
  =zl(), isMobile=useIsMobile();
  const[sub, setSub]=L.useState("boards");
  const[mNeedsOpen, setMNeedsOpen]=L.useState(!1);
  const[q, setQ]=L.useState("");
  const[posFilter, setPosFilter]=L.useState("ALL");
  const[sortBy, setSortBy]=L.useState("adp");
  const[hideKept, setHideKept]=L.useState(!0);
  const[keeperSearch, setKeeperSearch]=L.useState("");
  const[keeperTeamName, setKeeperTeamName]=L.useState("");
  const[keeperRd, setKeeperRd]=L.useState("");
  const[keeperSort, toggleKeeperSort]=useTableSort("adp", "asc");
  const[csSearch, setCsSearch]=L.useState("");
  const[csPos, setCsPos]=L.useState("ALL");
  const[csHideOff, setCsHideOff]=L.useState(!1);
  const[dragIdx, setDragIdx]=L.useState(null);
  const[yahooPaste, setYahooPaste]=L.useState("");
  const[showYahooBox, setShowYahooBox]=L.useState(!1);
  const[ecrPaste, setEcrPaste]=L.useState("");
  const[showEcrBox, setShowEcrBox]=L.useState(!1);
  const[msg, setMsg]=L.useState(null);
  const dp=f.draftPlan|| {
    rounds:18, draftSlot:1, snake:!0, syncKeepers:!0, myPicks:{}, takenIds:[], queueIds:[], otherKeepers:[], cheatSheet:[]
  };
  const cheatSheet=Array.isArray(dp.cheatSheet)?dp.cheatSheet:[];
  const numTeams=Math.max(8, f.teams.length||12);
  const otherTeams=L.useMemo(()=>f.teams.filter(t=>!t.isUser), [f.teams]);
  const playersByNormName=L.useMemo(()=> {
    const m=new Map;
    for(const pl of o)m.set(mu(pl.name), pl);
    return m;
  }, [o]);
  const resolveCheatPlayer=L.useCallback(item=> {
    const direct=y.get(item.playerId);
    if(direct)return direct;
    if(item.name)return playersByNormName.get(mu(item.name))||null;
    return null;
  }, [y, playersByNormName]);
  const cheatRankMap=L.useMemo(()=> {
    const m=new Map;
    cheatSheet.forEach((item, idx)=> {
      m.set(item.playerId, idx+1);
      const resolved=resolveCheatPlayer(item);
      if(resolved&&!m.has(resolved.id))m.set(resolved.id, idx+1);
    });
    return m;
  }, [cheatSheet, resolveCheatPlayer]);
  const kr=f.keeperRules|| {
    mode:"flat_count", roundPenalty:1, undraftedRound:12
  };
  const myKeeperPlayers=L.useMemo(()=>r.roster.filter(e=>e.selectedKeeper||e.isKeeper).map(e=>y.get(e.playerId)).filter(Boolean), [r.roster, y]);
  const myKeeperAnalysis=L.useMemo(()=>computeKeeperCoreAnalysis(myKeeperPlayers, S, T, { teams:f.teams, playersById:y, activeTeamId:r.id, otherKeepers:dp.otherKeepers }), [myKeeperPlayers, S, T, f.teams, y, r.id, dp.otherKeepers]);
  const openPosCount=L.useMemo(()=>myKeeperAnalysis.posCoverage.reduce((sum, x)=>sum+x.missing, 0), [myKeeperAnalysis]);
  const leagueKeepers=L.useMemo(()=> {
    const m=new Map;
    for(const t of f.teams) {
      for(const e of t.roster) {
        if(e.selectedKeeper||e.isKeeper) {
          const rd=kr.mode==="round_cost"?Math.max(1, (e.draftRound??kr.undraftedRound??12)-(kr.roundPenalty??1)):(e.keeperRound||e.draftRound||null);
          m.set(e.playerId, {playerId:e.playerId,teamId:t.id,teamName:t.name,isUser:!!t.isUser,round:rd,source:"roster"});
        }
      }
    }
    for(const k of dp.otherKeepers||[]) {
      if(!m.has(k.playerId)) {
        m.set(k.playerId, {
          playerId:k.playerId, teamId:null, teamName:k.teamName||"Other Team", isUser:!1, round:k.round||null, source:"manual"
        });
      }
    }
    return m;
  }, [f.teams, dp.otherKeepers, kr.mode, kr.roundPenalty, kr.undraftedRound]);
  const queueSet=L.useMemo(()=>new Set(dp.queueIds||[]), [dp.queueIds]);
  const adjRankMap=L.useMemo(()=> {
    const avail=o.filter(p=>!leagueKeepers.has(p.id)).sort((a, b)=>(a.adpRank||9999)-(b.adpRank||9999));
    const m=new Map;
    avail.forEach((p, i)=>m.set(p.id, i+1));
    return m;
  }, [o, leagueKeepers]);
  const estRound=rk=>Math.max(1, Math.ceil((rk||1)/numTeams));
  const sortPlayers=arr=>[...arr].sort((a, b)=> {
    if(sortBy==="cheatsheet") {
      const ra=cheatRankMap.get(a.id)??99999, rb=cheatRankMap.get(b.id)??99999;
      if(ra!==rb)return ra-rb;
      return(a.adpRank||9999)-(b.adpRank||9999);
    }
    if(sortBy==="dynasty")return(a.dynastyRank||9999)-(b.dynastyRank||9999);
    if(sortBy==="proj")return(T.get(b.id)?.compositeScore??0)-(T.get(a.id)?.compositeScore??0);
    return(a.adpRank||9999)-(b.adpRank||9999);
  });
  const boardGroups=[
{
    id:"C", label:"Catcher (C)"
  }, {
    id:"1B", label:"First Base (1B)"
  }, {
    id:"2B", label:"Second Base (2B)"
  }, {
    id:"3B", label:"Third Base (3B)"
  }, {
    id:"SS", label:"Shortstop (SS)"
  }, {
    id:"OF", label:"Outfield (OF)"
  }, {
    id:"SP", label:"Starting Pitchers (SP)"
  }, {
    id:"RP", label:"Relief Pitchers (RP)"
  }, {
    id:"PROSPECTS", label:"Top Prospects"
  }];
  const effectivePosFilter=isMobile&&posFilter==="ALL"?"C":posFilter;
  const visibleGroups=effectivePosFilter==="ALL"?boardGroups:boardGroups.filter(x=>x.id===effectivePosFilter);
  const getGroupPlayers=gid=> {
    const needle=q.trim().toLowerCase();
    const list=o.filter(p=> {
      if(hideKept&&leagueKeepers.has(p.id))return!1;
      if(gid==="PROSPECTS"){if(!p.isProspect)return!1}
      else if(!p.positions.includes(gid))return!1;
      if(needle&&!p.name.toLowerCase().includes(needle)&&!p.proTeam.toLowerCase().includes(needle))return!1;
      return!0;
    });
    return sortPlayers(list).slice(0, effectivePosFilter==="ALL"?10:35);
  };
  // Cheat Sheet CRUD & Reordering
  const addToCheatSheet=pid=> {
    if(cheatRankMap.has(pid)) {
      setMsg(`${y.get(pid)?.name||"Player"} is already #${cheatRankMap.get(pid)} on your Cheat Sheet.`);
      return
    }
    const pl=y.get(pid);
    A(prev=>({
      ...prev, cheatSheet:[...(prev.cheatSheet||[]), {playerId:pid,name:pl?.name||"",positions:pl?.positions||[],proTeam:pl?.proTeam||"",tier:"",note:""}]
    }));
    setMsg(`Added ${pl?.name||"player"} to your 2027 Cheat Sheet (#${cheatSheet.length+1}).`);
  };
  const removeFromCheatSheet=pid=> {
    A(prev=>({...prev,cheatSheet:(prev.cheatSheet||[]).filter(x=>x.playerId!==pid)}));
  };
  const moveCheatSheet=(fromIdx, toIdx)=> {
    A(prev=> {
      const arr=[...(prev.cheatSheet||[])];
      if(fromIdx<0||fromIdx>=arr.length)return prev;
      const target=Math.max(0, Math.min(arr.length-1, toIdx));
      if(target===fromIdx)return prev;
      const[item]=arr.splice(fromIdx, 1);
      arr.splice(target, 0, item);
      return{...prev,cheatSheet:arr};
    });
  };
  const updateCheatItem=(pid, patch)=> {
    A(prev=>({
      ...prev, cheatSheet:(prev.cheatSheet||[]).map(x=>x.playerId===pid?{...x,...patch}:x)
    }));
  };
  const seedCheatSheetTop50=()=> {
    const avail=o.filter(p=>!leagueKeepers.has(p.id)).sort((a, b)=>(a.adpRank||9999)-(b.adpRank||9999)).slice(0, 50);
    A(prev=> {
      const existing=new Set((prev.cheatSheet||[]).map(x=>x.playerId));
      const added=avail.filter(p=>!existing.has(p.id)).map((p, i)=>({playerId:p.id,name:p.name,positions:p.positions,proTeam:p.proTeam,tier:i<10?"Tier 1":i<22?"Tier 2":i<36?"Tier 3":"Tier 4",note:""}));
      return{...prev,cheatSheet:[...(prev.cheatSheet||[]),...added]};
    });
    setMsg("Added top 50 available players (by 2027 ADP) to your Cheat Sheet.");
  };
  const seedCheatSheetFromTargets=()=> {
    const toAdd=(dp.queueIds||[]).filter(id=>!cheatRankMap.has(id));
    if(toAdd.length===0) {
      setMsg("All starred targets are already on your Cheat Sheet.");
      return
    }
    A(prev=>({
      ...prev, cheatSheet:[...(prev.cheatSheet||[]), ...toAdd.map(id=>{const pl=y.get(id);return{playerId:id,name:pl?.name||"",positions:pl?.positions||[],proTeam:pl?.proTeam||"",tier:"Target",note:""}})]
    }));
    setMsg(`Imported ${toAdd.length} starred target${toAdd.length>1?"s":""} to your Cheat Sheet.`);
  };
  const copyCheatSheetText=async()=> {
    const lines=cheatSheet.map((item, i)=> {
      const p=resolveCheatPlayer(item);
      if(!p)return item.name?`${i+1}. ${item.name} (Unavailable)`:null;
      const kept=leagueKeepers.get(p.id);
      return`${i+1}. ${p.name} (${p.positions.join("/")}, ${p.proTeam}) — ADP ${p.adp}${item.tier?` [${item.tier}]`:""}${kept?` [KEPT: ${kept.teamName}]`:""}${item.note?` — ${item.note}`:""}`;
    }).filter(Boolean).join("\n");
    if(!lines)return;
    try {
      await navigator.clipboard.writeText(lines);
      setMsg("Copied your 2027 Cheat Sheet to clipboard!")
    }catch {
      setMsg("Could not access clipboard.")
    }
  };
  const buildNeedsPrintStrip=()=> {
    if(myKeeperPlayers.length===0)return "";
    const openPos=myKeeperAnalysis.posCoverage.filter(x=>x.missing>0).map(x=>`${x.pos} (${x.missing})`).join(", ");
    const weak=myKeeperAnalysis.weakCats.map(x=>`${x.cat.key}${x.rank?` (#${x.rank}/${x.rankTotal})`:""}`).join(", ");
    const strong=myKeeperAnalysis.strongCats.map(x=>`${x.cat.key}${x.rank?` (#${x.rank}/${x.rankTotal})`:""}`).join(", ");
    return `<div class="needs-bar">
      <div><strong>My Keepers (${myKeeperPlayers.length}):</strong> ${escPrintHtml(myKeeperPlayers.map(p=>p.name).join(", "))}</div>
      ${openPos?`<div><strong>Open Starting Slots:</strong> ${escPrintHtml(openPos)}</div>`:""}
      ${weak?`<div><strong>Draft Needs:</strong> ${escPrintHtml(weak)}</div>`:""}
      ${strong?`<div><strong>Strong Cats:</strong> ${escPrintHtml(strong)}</div>`:""}
    </div>`;
  };
  const printCheatSheet=()=> {
    const rowsHtml=cheatSheet.map((item, idx)=> {
      const p=resolveCheatPlayer(item);
      const myRk=idx+1;
      if(!p) {
        if(csPos!=="ALL")return "";
        return `<tr><td><span class="chk"></span></td><td class="num"><strong>${myRk}</strong></td><td>${escPrintHtml(item.name||`Player #${item.playerId}`)} <span class="muted">(Not in pool)</span></td><td>${escPrintHtml((item.positions||[]).join("/")||"—")}</td><td>${escPrintHtml(item.proTeam||"—")}</td><td>${item.tier?`<span class="tag tag-tier">${escPrintHtml(item.tier)}</span>`:""}</td><td class="num">—</td><td class="num">—</td><td class="num">—</td><td class="num">—</td><td class="muted">—</td><td>—</td><td>${escPrintHtml(item.note||"")}</td></tr>`;
      }
      if(csPos!=="ALL"&&!p.positions.includes(csPos))return "";
      const keptInfo=leagueKeepers.get(p.id);
      if(csHideOff&&keptInfo)return "";
      const adjRk=adjRankMap.get(p.id);
      return `<tr class="${keptInfo?"is-kept":""}">
        <td><span class="chk"></span></td>
        <td class="num"><strong>${myRk}</strong></td>
        <td><strong>${escPrintHtml(p.name)}</strong>${p.isProspect&&p.prospectRank?` <span class="tag">PROS #${p.prospectRank}</span>`:""}</td>
        <td>${escPrintHtml(p.positions.join("/"))}</td>
        <td>${escPrintHtml(p.proTeam)}</td>
        <td>${item.tier?`<span class="tag tag-tier">${escPrintHtml(item.tier)}</span>`:""}</td>
        <td class="num">#${p.ecrRank??"—"}</td>
        <td class="num">${p.adp??"—"}</td>
        <td class="num">${adjRk?`#${adjRk} (Rd ${estRound(adjRk)})`:"—"}</td>
        <td class="num">${p.dynastyScore??"—"}</td>
        <td>${escPrintHtml(format2027Line(p))}</td>
        <td>${keptInfo?`<span class="tag tag-kept">KEPT • ${escPrintHtml(keptInfo.teamName)}</span>`:`<span class="tag tag-mine">Avail</span>`}</td>
        <td>${escPrintHtml(item.note||"")}</td>
      </tr>`;
    }).filter(Boolean).join("");
    const body=`<div class="print-head">
      <div>
        <h1>${escPrintHtml(f.leagueName)} — 2027 Custom Draft Cheat Sheet</h1>
        <div class="print-meta">Printed ${new Date().toLocaleDateString()} • Filter: ${escPrintHtml(csPos)}${csHideOff?" • Available Only":""} • ${leagueKeepers.size} League Keepers Tracked</div>
      </div>
      <div class="print-meta">RosterIQ v${APP_VERSION}</div>
    </div>
    ${buildNeedsPrintStrip()}
    <table>
      <thead><tr><th style="width:22px">✓</th><th class="num">My #</th><th>Player</th><th>Pos</th><th>Tm</th><th>Tier</th><th class="num">ECR</th><th class="num">ADP</th><th class="num">Avail (Rd)</th><th class="num">Dyn</th><th>2027 Projected Stats</th><th>Status</th><th>Notes</th></tr></thead>
      <tbody>${rowsHtml||`<tr><td colspan="13" class="muted">No players match the current filter.</td></tr>`}</tbody>
    </table>`;
    printDraftDocument(`${f.leagueName} — 2027 Draft Cheat Sheet`, body, !0);
  };
  const printPositionBoards=()=> {
    const groupsToPrint=posFilter==="ALL"?boardGroups:boardGroups.filter(x=>x.id===posFilter);
    const limitPerGroup=posFilter==="ALL"?15:35;
    const needle=q.trim().toLowerCase();
    const cardsHtml=groupsToPrint.map(bg=> {
      const list=o.filter(p=> {
        if(hideKept&&leagueKeepers.has(p.id))return!1;
        if(bg.id==="PROSPECTS"){if(!p.isProspect)return!1}
        else if(!p.positions.includes(bg.id))return!1;
        if(needle&&!p.name.toLowerCase().includes(needle)&&!p.proTeam.toLowerCase().includes(needle))return!1;
        return!0;
      });
      const players=sortPlayers(list).slice(0, limitPerGroup);
      const rows=players.map((p, idx)=> {
        const keptInfo=leagueKeepers.get(p.id);
        const csRk=cheatRankMap.get(p.id);
        const adjRk=adjRankMap.get(p.id);
        return `<tr class="${keptInfo?"is-kept":""}">
          <td style="width:16px"><span class="chk"></span></td>
          <td class="num muted">${bg.id==="PROSPECTS"?"#":escPrintHtml(bg.id)}${idx+1}</td>
          <td><strong>${escPrintHtml(p.name)}</strong> <span class="muted">${escPrintHtml(p.proTeam)}</span>${p.positions.length>1?` <span class="tag">${escPrintHtml(p.positions.join("/"))}</span>`:""}${csRk?` <span class="tag tag-tier">★ #${csRk}</span>`:""}${keptInfo?` <span class="tag tag-kept">KEPT: ${escPrintHtml(keptInfo.teamName)}</span>`:""}</td>
          <td class="num">#${p.ecrRank??"—"}</td>
          <td class="num">${adjRk?`Rd ${estRound(adjRk)} (#${adjRk})`:(p.adp??"—")}</td>
          <td class="muted">${escPrintHtml(format2027Line(p))}</td>
        </tr>`;
      }).join("");
      return `<div class="board-card">
        <div class="board-title">${escPrintHtml(bg.label)}<span>Top ${players.length}${hideKept?" Available":""}</span></div>
        <table>
          <thead><tr><th></th><th class="num">#</th><th>Player</th><th class="num">ECR</th><th class="num">${hideKept?"Avail Rd":"ADP"}</th><th>2027 Proj</th></tr></thead>
          <tbody>${rows||`<tr><td colspan="6" class="muted">No players</td></tr>`}</tbody>
        </table>
      </div>`;
    }).join("");
    const sortLabel=sortBy==="adp"?"2027 ADP":sortBy==="cheatsheet"?"My Cheat Sheet":sortBy==="dynasty"?"Dynasty Value":"2027 Projections";
    const body=`<div class="print-head">
      <div>
        <h1>${escPrintHtml(f.leagueName)} — 2027 Draft Position Target Boards</h1>
        <div class="print-meta">Printed ${new Date().toLocaleDateString()} • Sorted by ${sortLabel} • ${posFilter==="ALL"?"All Positions":posFilter}${hideKept?" • League Keepers Hidden":""} • ${leagueKeepers.size} Keepers Tracked</div>
      </div>
      <div class="print-meta">RosterIQ v${APP_VERSION}</div>
    </div>
    ${buildNeedsPrintStrip()}
    <div class="board-grid">${cardsHtml}</div>`;
    printDraftDocument(`${f.leagueName} — 2027 Draft Position Boards`, body, !0);
  };
  const applyYahooPaste=()=> {
    const {
      overrides, matched
    }
    =parseYahooPositionsText(yahooPaste, o);
    if(matched===0) {
      setMsg("No players matched. Paste lines like: Mookie Betts LAD - SS,OF or Name, 2B/SS");
      return
    }
    bulkSetPlayerPositions(overrides);
    setYahooPaste("");
    setShowYahooBox(!1);
    setMsg(`Updated Yahoo position eligibility for ${matched} player${matched>1?"s":""}!`);
  };
  const addOtherKeeper=(pid, tName, rdVal)=> {
    const cleanTeam=(tName||otherTeams[0]?.name||"Other Team").trim();
    const rdNum=rdVal?Math.max(1, Math.min(30, Number(rdVal))):null;
    A(prev=> {
      const list=(prev.otherKeepers||[]).filter(k=>k.playerId!==pid);
      return {
        ...prev, otherKeepers:[...list, {playerId:pid,teamName:cleanTeam,round:rdNum}], queueIds:(prev.queueIds||[]).filter(id=>id!==pid)
      };
    });
    setMsg(`Marked ${y.get(pid)?.name||"player"} as kept by ${cleanTeam}${rdNum?` (Rd ${rdNum})`:""}.`);
  };
  const removeAnyKeeper=k=> {
    if(k.source==="roster"&&k.teamId) {
      updateRosterEntryMeta(k.teamId, k.playerId, {selectedKeeper:!1,isKeeper:!1});
    }else {
      A(prev=>({...prev,otherKeepers:(prev.otherKeepers||[]).filter(x=>x.playerId!==k.playerId)}));
    }
    setMsg(`Removed ${k.player?.name||"player"} from League Keepers — now back in the available draft pool.`);
  };
  const keeperSearchMatches=L.useMemo(()=> {
    const needle=keeperSearch.trim().toLowerCase();
    if(needle.length<2)return[];
    return o.filter(p=>!leagueKeepers.has(p.id)&&(p.name.toLowerCase().includes(needle)||p.proTeam.toLowerCase().includes(needle))).sort((a, b)=>(a.adpRank||9999)-(b.adpRank||9999)).slice(0, 8);
  }, [keeperSearch, o, leagueKeepers]);
  const csSearchMatches=L.useMemo(()=> {
    const needle=csSearch.trim().toLowerCase();
    if(needle.length<2)return[];
    return o.filter(p=>!cheatRankMap.has(p.id)&&(p.name.toLowerCase().includes(needle)||p.proTeam.toLowerCase().includes(needle))).sort((a, b)=>(a.adpRank||9999)-(b.adpRank||9999)).slice(0, 8);
  }, [csSearch, o, cheatRankMap]);
  const top100KeptCount=L.useMemo(()=>o.filter(p=>(p.adpRank||999)<=100&&leagueKeepers.has(p.id)).length, [o, leagueKeepers]);
  const allKeepersList=L.useMemo(()=> {
    const arr=Array.from(leagueKeepers.values()).map(k=>({...k,player:y.get(k.playerId)})).filter(x=>x.player);
    const mul=keeperSort.dir==="asc"?1:-1;
    return arr.sort((a, b)=> {
      if(keeperSort.key==="name")return a.player.name.localeCompare(b.player.name)*mul;
      if(keeperSort.key==="team")return a.teamName.localeCompare(b.teamName)*mul;
      if(keeperSort.key==="round")return((a.round??99)-(b.round??99))*mul;
      return((a.player.adpRank||9999)-(b.player.adpRank||9999))*mul;
    });
  }, [leagueKeepers, y, keeperSort]);
  const tierOpts=["", "Tier 1", "Tier 2", "Tier 3", "Tier 4", "Tier 5", "Target", "Value", "Sleeper", "Avoid"];
  return s.jsxs("div", {
    style:{display:"flex",flexDirection:"column",gap:"1rem"}, children:[
    s.jsxs("section", {
      className:"card", children:[
      s.jsxs("div", {
        className:"card-header", children:[
        s.jsxs("div", {
          children:[
          s.jsxs("h1", {
            className:"card-title", children:[s.jsx(Wp, {size:18,className:"text-sky"}), "2027 Draft Planner & Custom Cheat Sheet"]
          }),
          s.jsx("p", {
            className:"card-subtitle", children:"Build your own ranked cheat sheet, browse positional ADP target boards (with Yahoo 5-GS/10-G multi-position eligibility), and manage league-wide keepers."
          })]
        }),
        s.jsxs("div", {
          className:"subtabs", role:"tablist", children:[
          s.jsx("button", {
            type:"button", className:`subtab ${sub==="boards"?"active":""}`, onClick:()=>setSub("boards"), children:"Position Boards"
          }),
          s.jsxs("button", {
            type:"button", className:`subtab ${sub==="cheatsheet"?"active":""}`, onClick:()=>setSub("cheatsheet"), children:["My Cheat Sheet (", cheatSheet.length, ")"]
          }),
          s.jsxs("button", {
            type:"button", className:`subtab ${sub==="keepers"?"active":""}`, onClick:()=>setSub("keepers"), children:["League Keepers (", leagueKeepers.size, ")"]
          })]
        })]
      }),
      s.jsxs("div", {
        className:"kpi-grid", children:[
        s.jsxs("div", {
          className:"kpi-tile", children:[
          s.jsx("span", {className:"kpi-label",children:"My Cheat Sheet"}),
          s.jsx("span", {className:"kpi-value tabular text-amber",children:cheatSheet.length}),
          s.jsx("span", {className:"kpi-sub",children:"Custom ranked players"})]
        }),
        s.jsxs("div", {
          className:"kpi-tile", children:[
          s.jsx("span", {className:"kpi-label",children:"League Keepers Set"}),
          s.jsx("span", {className:"kpi-value tabular text-purple",children:leagueKeepers.size}),
          s.jsxs("span", {className:"kpi-sub tabular",children:[top100KeptCount," of Top-100 ADP off board"]})]
        }),
        s.jsxs("div", {
          className:"kpi-tile", children:[
          s.jsx("span", {className:"kpi-label",children:"Open Starting Slots"}),
          s.jsx("span", {className:"kpi-value tabular text-green",children:openPosCount}),
          s.jsx("span", {className:"kpi-sub",children:myKeeperPlayers.length>0?"Remaining after keepers":"Select keepers first"})]
        }),
        s.jsxs("div", {
          className:"kpi-tile", children:[
          s.jsx("span", {className:"kpi-label",children:"Live ECR & Rankings"}),
          s.jsx("span", {
            className:"kpi-value", style:{fontSize:"0.92rem"}, children:f.customEcr?.count>0?`FP CSV (${f.customEcr.count})`:effectiveMarketData?.ecr&&Object.keys(effectiveMarketData.ecr).filter(k=>!k.startsWith("mlbam:")).length>0?`${effectiveMarketData.sourceMode==="fantasypros-api"?"FP API v2":"FantasyPros"} (${Object.keys(effectiveMarketData.ecr).filter(k=>!k.startsWith("mlbam:")).length})`:"Live MLB Model"
          }),
          s.jsxs("div", {
            className:"filter-row", style:{marginTop:"0.2rem",gap:"0.3rem"}, children:[
            s.jsx("button", {
              type:"button", className:"btn btn-secondary btn-sm", disabled:isLoadingMlb, onClick:()=>void refreshMlbStats(mlbDb?.season), children:isLoadingMlb?"Refreshing…":"Refresh Live"
            }),
            s.jsx("button", {
              type:"button", className:"btn btn-ghost btn-sm", onClick:()=>setShowEcrBox(v=>!v), children:showEcrBox?"Hide API/CSV":"FP API / CSV"
            }),
            s.jsx("button", {
              type:"button", className:"btn btn-ghost btn-sm", onClick:()=>setShowYahooBox(v=>!v), children:showYahooBox?"Hide Pos":"Yahoo Pos"
            })]
          })]
        })]
      }), showEcrBox&&s.jsxs("div", {
        style: {
          background:"var(--surface-elev)", border:"1px solid var(--border)", borderRadius:"var(--radius-md)", padding:"0.85rem", display:"flex", flexDirection:"column", gap:"0.7rem"
        }, children:[
        s.jsx(FantasyProsApiKeyBox, { compact:!0 }),
        s.jsx("hr", { style:{border:"none",borderTop:"1px solid var(--border)",margin:"0.1rem 0"} }),
        s.jsxs("div", {
          style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",flexWrap:"wrap"}, children:[
            s.jsx("strong", {style:{fontSize:"0.84rem"},children:"Or Import FantasyPros ECR / ADP CSV"}),
            s.jsx("a", {
              href:"https://www.fantasypros.com/mlb/rankings/overall.php", target:"_blank", rel:"noreferrer", className:"btn btn-ghost btn-sm", style:{textDecoration:"none"}, children:"Open FantasyPros ↗"
            })
          ]
        }),
        s.jsx("p", {
          className:"card-subtitle", children:"RosterIQ automatically pulls live FantasyPros ECR, ADP, Dynasty & FanGraphs projections on load. You can also paste or upload any exported FantasyPros CSV here (e.g., custom Yahoo H2H Categories ECR) — synced across your devices via Google Drive."
        }),
        s.jsx("textarea", {
          className:"textarea", placeholder:"Paste FantasyPros CSV (RK, TIERS, PLAYER NAME, TEAM, POS, BEST, WORST, AVG.)…", value:ecrPaste, onChange:e=>setEcrPaste(e.target.value)
        }),
        s.jsxs("div", {
          className:"filter-row", children:[
          s.jsx("button", {
            type:"button", className:"btn btn-primary btn-sm", onClick:()=>{
              const parsed=parseFantasyProsCsv(ecrPaste);
              if(parsed.count===0){setMsg("No ranked players found. Export or paste a CSV from FantasyPros overall rankings.");return;}
              setCustomEcr(parsed);
              setEcrPaste("");
              setShowEcrBox(!1);
              setMsg(`Applied latest FantasyPros ECR for ${parsed.count} players! All values, ADP & Draft Boards updated.`);
            }, children:"Apply FantasyPros ECR"
          }),
          s.jsxs("label", {
            className:"btn btn-secondary btn-sm", style:{cursor:"pointer"}, children:[
              "Upload CSV File",
              s.jsx("input", {
                type:"file", accept:".csv,.txt", style:{display:"none"}, onChange:e=>{
                  const file=e.target.files?.[0];
                  if(!file)return;
                  const reader=new FileReader();
                  reader.onload=()=>{
                    const txt=String(reader.result||"");
                    const parsed=parseFantasyProsCsv(txt);
                    if(parsed.count===0){setMsg("Could not parse rankings from that CSV file.");return;}
                    setCustomEcr(parsed);
                    setShowEcrBox(!1);
                    setMsg(`Imported FantasyPros ECR CSV (${parsed.count} players)!`);
                  };
                  reader.readAsText(file);
                  e.target.value="";
                }
              })
            ]
          }),
          f.customEcr?.count>0&&s.jsx("button", {
            type:"button", className:"btn btn-ghost btn-sm text-rose", onClick:()=>{clearCustomEcr();setMsg("Cleared custom CSV — reverted to live auto-fetched FantasyPros ECR.");}, children:"Clear Imported CSV"
          }),
          s.jsx("button", {
            type:"button", className:"btn btn-ghost btn-sm", onClick:()=>setShowEcrBox(!1), children:"Cancel"
          })]
        })]
      }), showYahooBox&&s.jsxs("div", {
        style: {
          background:"var(--surface-elev)", border:"1px solid var(--border)", borderRadius:"var(--radius-md)", padding:"0.75rem", display:"flex", flexDirection:"column", gap:"0.5rem"
        }, children:[
        s.jsx("strong", {
          style:{fontSize:"0.86rem"}, children:"Bulk Import Yahoo Position Eligibility"
        }),
        s.jsx("p", {
          className:"card-subtitle", children:"MLB fielding stats already auto-apply Yahoo's 5-GS / 10-G multi-position rules (Refresh MLB to pull fielding data). To override directly from Yahoo, paste lines copied from Yahoo Fantasy (e.g. Mookie Betts LAD - SS,OF or Name, 2B/SS):"
        }),
        s.jsx("textarea", {
          className:"textarea", placeholder:"Mookie Betts LAD - SS,OF\nJazz Chisholm Jr. NYY - 2B,3B\nSpencer Steer CIN - 1B,OF", value:yahooPaste, onChange:e=>setYahooPaste(e.target.value)
        }),
        s.jsxs("div", {
          className:"filter-row", children:[
          s.jsx("button", {
            type:"button", className:"btn btn-primary btn-sm", onClick:applyYahooPaste, children:"Apply Yahoo Positions"
          }),
          s.jsx("button", {
            type:"button", className:"btn btn-ghost btn-sm", onClick:()=>setShowYahooBox(!1), children:"Cancel"
          })]
        })]
      }), msg&&s.jsxs("div", {
        className:"banner banner-info", role:"status", children:[
        s.jsx("span", {children:msg}),
        s.jsx("button", {
          type:"button", className:"btn btn-ghost btn-sm", onClick:()=>setMsg(null), "aria-label":"Dismiss", children:s.jsx(Dn, {size:14})
        })]
      })]
    }), myKeeperPlayers.length>0&&(isMobile?s.jsxs("div", {
      style:{display:"flex",flexDirection:"column",gap:"0.55rem"}, children:[
        s.jsxs("button", {
          type:"button", className:"m-accordion-btn", onClick:()=>setMNeedsOpen(v=>!v), children:[
            s.jsxs("span", {children:[myKeeperPlayers.length, " Keepers • ", myKeeperAnalysis.weakCats.length>0?`Needs: ${myKeeperAnalysis.weakCats.map(x=>x.cat.key).slice(0,4).join(", ")}`:"Balanced Core"]}),
            s.jsx("span", {className:"text-sky",children:mNeedsOpen?"Hide ▴":"Stats ▾"})
          ]
        }),
        mNeedsOpen&&s.jsx(KeeperCorePanel, {
          keeperPlayers:myKeeperPlayers, enabledCats:S, playerEvals:T, teams:f.teams, playersById:y, activeTeamId:r.id, otherKeepers:dp.otherKeepers, title:`Post-Keeper Needs & 2027 Projected Keeper Core (${myKeeperPlayers.length} Keepers)`
        })
      ]
    }):s.jsx(KeeperCorePanel, {
      keeperPlayers:myKeeperPlayers, enabledCats:S, playerEvals:T, teams:f.teams, playersById:y, activeTeamId:r.id, otherKeepers:dp.otherKeepers, title:`Post-Keeper Needs & 2027 Projected Keeper Core (${myKeeperPlayers.length} Keepers)`
    })), sub==="cheatsheet"&&s.jsxs(s.Fragment, {
      children:[
      s.jsxs("section", {
        className:"card", children:[
        s.jsxs("div", {
          className:"card-header", children:[
          s.jsxs("div", {
            children:[
            s.jsxs("h2", {
              className:"card-title", children:[s.jsx(yu, {size:17,className:"text-amber"}), "My 2027 Custom Cheat Sheet (", cheatSheet.length, ")"]
            }),
            s.jsx("p", {
              className:"card-subtitle", children:"Rank players in your own order — use ▲/▼, type a rank #, or drag rows on desktop. Set custom tiers & notes, and compare your rank against 2027 ADP."
            })]
          }),
          s.jsxs("div", {
            className:"filter-row", children:[
            s.jsx("button", {
              type:"button", className:"btn btn-primary btn-sm", onClick:seedCheatSheetTop50, children:"+ Auto-Fill Top 50"
            }), queueSet.size>0&&s.jsx("button", {
              type:"button", className:"btn btn-secondary btn-sm", onClick:seedCheatSheetFromTargets, children:"+ Add Starred Targets"
            }), cheatSheet.length>0&&s.jsxs("button", {
              type:"button", className:"btn btn-secondary btn-sm", onClick:()=>void copyCheatSheetText(), children:[s.jsx(ry, {size:13}), " Copy Sheet"]
            }), cheatSheet.length>0&&s.jsxs("button", {
              type:"button", className:"btn btn-secondary btn-sm", onClick:printCheatSheet, title:"Print or Save as PDF for draft day", children:[s.jsx(fv, {size:13}), " Print Sheet"]
            }), cheatSheet.length>0&&s.jsxs("button", {
              type:"button", className:"btn btn-danger btn-sm", onClick:()=> {
                A({cheatSheet:[]});
                setMsg("Cleared your Cheat Sheet.")
              }, children:[s.jsx(Hi, {size:13}), " Clear"]
            })]
          })]
        }),
        s.jsxs("div", {
          style:{display:"flex",gap:"0.5rem",flexWrap:"wrap",alignItems:"center"}, children:[
          s.jsxs("div", {
            style:{position:"relative",flex:"1 1 220px",minInlineSize:0}, children:[
            s.jsx(dy, {
              size:16, style: {
                position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:"var(--muted)"
              }
            }),
            s.jsx("input", {
              type:"search", className:"input", style:{paddingLeft:"2.2rem"}, placeholder:"Search any MLB player or prospect to add to your Cheat Sheet…", value:csSearch, onChange:e=>setCsSearch(e.target.value)
            })]
          }),
          s.jsxs("label", {
            style: {
              display:"inline-flex", alignItems:"center", gap:"0.4rem", fontSize:"0.82rem", cursor:"pointer"
            }, children:[
            s.jsx("input", {type:"checkbox",checked:csHideOff,onChange:e=>setCsHideOff(e.target.checked)}),
            s.jsx("span", {children:"Hide Kept Players"})]
          })]
        }), csSearchMatches.length>0&&s.jsx("div", {
          style:{display:"flex",flexDirection:"column",gap:"0.35rem"}, children:csSearchMatches.map(p=>s.jsxs("div", {
            className:"pos-row", children:[
            s.jsxs("div", {
              children:[
              s.jsx("strong", {
                style:{fontSize:"0.86rem"}, children:p.name
              }),
              s.jsxs("div", {
                className:"kpi-sub tabular", children:[p.positions.join("/"), " • ", p.proTeam, " • ADP ", p.adp, " • Dyn ", p.dynastyScore]
              })]
            }),
            s.jsxs("button", {
              type:"button", className:"btn btn-primary btn-sm", onClick:()=> {
                addToCheatSheet(p.id);
                setCsSearch("")
              }, children:[s.jsx(fy, {size:13}), " Add to Sheet"]
            })]
          }, p.id))
        }),
        s.jsx("div", {
          className:"filter-row", children:["ALL", "C", "1B", "2B", "3B", "SS", "OF", "SP", "RP"].map(x=>s.jsx("button", {
            type:"button", className:`pill-btn ${csPos===x?"active":""}`, onClick:()=>setCsPos(x), children:x
          }, x))
        })]
      }),
      s.jsxs("section", {
        className:"card", children:[
        cheatSheet.length===0?s.jsx("p", {
          className:"card-subtitle", children:'Your Cheat Sheet is empty. Click "+ Auto-Fill Top 50" above to start from 2027 ADPs (excluding league keepers), search players to add, or tap "+ Sheet" on any Position Board.'
        }):s.jsx("div", {
          style:{display:"flex",flexDirection:"column",gap:"0.42rem"}, children:cheatSheet.map((item, idx)=> {
            const p=resolveCheatPlayer(item);
            const myRk=idx+1;
            if(!p) {
              if(csPos!=="ALL")return null;
              return s.jsxs("div", {
                className:"pos-row", style:{flexWrap:"wrap",gap:"0.5rem",opacity:0.8}, children:[
                  s.jsxs("div", {
                    style:{display:"flex",alignItems:"center",gap:"0.35rem",flexShrink:0}, children:[
                      s.jsx("span", {className:"badge badge-neutral tabular",style:{minWidth:34,justifyContent:"center"},children:myRk}),
                      s.jsxs("div", {
                        className:"rank-arrows", children:[
                        s.jsx("button", {type:"button",className:"btn btn-secondary btn-sm rank-arrow-btn",disabled:idx===0,onClick:()=>moveCheatSheet(idx, idx-1),"aria-label":"Move up",children:"▲"}),
                        s.jsx("button", {type:"button",className:"btn btn-secondary btn-sm rank-arrow-btn",disabled:idx===cheatSheet.length-1,onClick:()=>moveCheatSheet(idx, idx+1),"aria-label":"Move down",children:"▼"})]
                      })
                    ]
                  }),
                  s.jsxs("div", {
                    style:{minInlineSize:0,flex:"1 1 180px"}, children:[
                      s.jsxs("div", {style:{display:"flex",alignItems:"center",gap:"0.35rem",flexWrap:"wrap"},children:[
                        s.jsx("strong", {children:item.name||`Saved Player (#${item.playerId})`}),
                        s.jsx("span", {className:"badge badge-amber",children:"Not in current pool"})
                      ]}),
                      s.jsx("div", {className:"kpi-sub",children:"Tap Refresh Live to reload 2027 MLB rosters & FantasyPros rankings, or remove this slot."})
                    ]
                  }),
                  s.jsx("button", {
                    type:"button", className:"btn btn-ghost btn-sm", onClick:()=>removeFromCheatSheet(item.playerId), "aria-label":"Remove unavailable player from cheat sheet", children:s.jsx(Dn, {size:14})
                  })
                ]
              }, `missing-${item.playerId}-${idx}`);
            }
            if(csPos!=="ALL"&&!p.positions.includes(csPos))return null;
            const keptInfo=leagueKeepers.get(p.id);
            if(csHideOff&&keptInfo)return null;
            const adjRk=adjRankMap.get(p.id);
            const diff=adjRk?adjRk-myRk:null;
            return s.jsxs("div", {
              className:`pos-row ${keptInfo?"is-kept":""}`, draggable:!0, onDragStart:()=>setDragIdx(idx), onDragOver:e=>e.preventDefault(), onDrop:()=> {
                if(dragIdx!==null&&dragIdx!==idx)moveCheatSheet(dragIdx, idx);
                setDragIdx(null)
              }, style:{flexWrap:"wrap",gap:"0.5rem"}, children:[
              s.jsxs("div", {
                style:{display:"flex",alignItems:"center",gap:"0.35rem",flexShrink:0}, children:[
                s.jsx("input", {
                  type:"number", className:"input tabular", min:1, max:cheatSheet.length, defaultValue:myRk, key:`rk-${item.playerId}-${myRk}`, "aria-label":`Rank for ${p.name}`, style: {
                    width:54, padding:"0.2rem 0.35rem", textAlign:"center", fontWeight:800, fontSize:"0.84rem"
                  }, onBlur:e=> {
                    const v=Number(e.target.value);
                    if(v&&v!==myRk)moveCheatSheet(idx, v-1)
                  }, onKeyDown:e=> {
                    if(e.key==="Enter") {
                      const v=Number(e.currentTarget.value);
                      if(v&&v!==myRk)moveCheatSheet(idx, v-1)
                    }
                  }
                }), s.jsxs("div", {
                  className:"rank-arrows", children:[
                  s.jsx("button", {
                    type:"button", className:"btn btn-secondary btn-sm rank-arrow-btn", disabled:idx===0, onClick:()=>moveCheatSheet(idx, idx-1), "aria-label":"Move up", children:"▲"
                  }), s.jsx("button", {
                    type:"button", className:"btn btn-secondary btn-sm rank-arrow-btn", disabled:idx===cheatSheet.length-1, onClick:()=>moveCheatSheet(idx, idx+1), "aria-label":"Move down", children:"▼"
                  })]
                })]
              }),
              s.jsxs("div", {
                style:{minInlineSize:0,flex:"1 1 180px"}, children:[
                s.jsxs("div", {
                  style:{display:"flex",alignItems:"center",gap:"0.35rem",flexWrap:"wrap"}, children:[
                  s.jsx("button", {type:"button",className:"player-btn",onClick:()=>g(p),children:p.name}), s.jsx("span", {className:"badge badge-sky",children:p.positions.join("/")}), s.jsx("span", {className:"kpi-sub",children:p.proTeam}), p.isProspect&&p.prospectRank&&s.jsxs("span", {className:"badge badge-purple",children:["PROS #",p.prospectRank]}), keptInfo&&s.jsxs("span", {className:"badge badge-purple",children:["KEPT • ",keptInfo.teamName]})]
                }), s.jsxs("div", {
                  className:"kpi-sub tabular", style:{marginTop:"0.15rem"}, children:[
                  "ECR #", p.ecrRank, " • ADP ", p.adp, adjRk?` • Avail #${adjRk} (Rd ${estRound(adjRk)})`:"", diff!==null&&Math.abs(diff)>=3?` • ${diff>0?`+${diff} higher than ADP`:`${diff} below ADP`}`:"", ` • Dyn ${p.dynastyScore}`]
                })]
              }),
              s.jsxs("div", {
                style: {
                  display:"flex", alignItems:"center", gap:"0.35rem", flexWrap:"wrap", flex:"1 1 200px", justifyContent:"flex-end"
                }, children:[
                s.jsx("select", {
                  className:"select", style:{width:"auto",padding:"0.22rem 0.45rem",fontSize:"0.78rem"}, value:item.tier||"", onChange:e=>updateCheatItem(item.playerId, {tier:e.target.value}), children:tierOpts.map(t=>s.jsx("option", {value:t,children:t||"Tier…"}, t))
                }),
                s.jsx("input", {
                  type:"text", className:"input", style:{flex:"1 1 110px",minInlineSize:95,padding:"0.22rem 0.45rem",fontSize:"0.78rem"}, placeholder:"Quick note…", value:item.note||"", onChange:e=>updateCheatItem(item.playerId, {note:e.target.value})
                }),
                s.jsx("button", {
                  type:"button", className:"btn btn-ghost btn-sm", onClick:()=>removeFromCheatSheet(item.playerId), "aria-label":`Remove ${p.name} from cheat sheet`, children:s.jsx(Dn, {size:14})
                })]
              })]
            }, item.playerId);
          })
        })]
      })]
    }), sub==="boards"&&s.jsxs(s.Fragment, {
      children:[
      s.jsxs("section", {
        className:"card", children:[
        s.jsxs("div", {
          style:{display:"flex",gap:"0.5rem",flexWrap:"wrap",alignItems:"center"}, children:[
          s.jsxs("div", {
            style:{position:"relative",flex:"1 1 200px",minInlineSize:0}, children:[
            s.jsx(dy, {
              size:16, style: {
                position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:"var(--muted)"
              }
            }),
            s.jsx("input", {
              type:"search", className:"input", style:{paddingLeft:"2.2rem"}, placeholder:"Filter position boards by player or MLB team…", value:q, onChange:e=>setQ(e.target.value)
            })]
          }),
          s.jsxs("select", {
            className:"league-select", style:{width:"auto"}, value:sortBy, onChange:e=>setSortBy(e.target.value), children:[
            s.jsx("option", {value:"adp",children:"Rank by: 2027 ADP"}),
            s.jsx("option", {value:"cheatsheet",children:"Rank by: My Cheat Sheet"}),
            s.jsx("option", {value:"dynasty",children:"Rank by: Dynasty Value"}),
            s.jsx("option", {value:"proj",children:"Rank by: 2027 Proj"})]
          }),
          s.jsxs("label", {
            style: {
              display:"inline-flex", alignItems:"center", gap:"0.4rem", fontSize:"0.82rem", cursor:"pointer"
            }, children:[
            s.jsx("input", {type:"checkbox",checked:hideKept,onChange:e=>setHideKept(e.target.checked)}),
            s.jsx("span", {children:"Hide Kept Players"})]
          }),
          s.jsxs("button", {
            type:"button", className:"btn btn-secondary btn-sm", onClick:printPositionBoards, title:"Print or Save as PDF for draft day", children:[s.jsx(fv, {size:13}), " Print Boards"]
          })]
        }),
        s.jsxs("div", {
          className:isMobile?"mobile-chip-strip":"filter-row", children:[
          !isMobile&&s.jsx("button", {
            type:"button", className:`pill-btn ${posFilter==="ALL"?"active":""}`, onClick:()=>setPosFilter("ALL"), children:"All Positions"
          }), boardGroups.map(bg=>s.jsx("button", {
            type:"button", className:`pill-btn ${effectivePosFilter===bg.id?"active":""}`, onClick:()=>setPosFilter(bg.id), children:bg.id==="PROSPECTS"?"Prospects":bg.id
          }, bg.id))]
        })]
      }),
      s.jsx("div", {
        className:"pos-board-grid", children:visibleGroups.map(bg=> {
          const players=getGroupPlayers(bg.id);
          return s.jsxs("section", {
            className:"card", children:[
            s.jsxs("div", {
              className:"card-header", children:[
              s.jsx("h2", {className:"card-title",children:bg.label}),
              s.jsxs("span", {className:"badge badge-neutral tabular",children:[players.length," shown"]})]
            }), players.length===0?s.jsx("p", {className:"card-subtitle",children:"No available players match this filter."}):s.jsx("div", {
              style:{display:"flex",flexDirection:"column",gap:"0.38rem"}, children:players.map((p, idx)=> {
                const keptInfo=leagueKeepers.get(p.id);
                const isTarget=queueSet.has(p.id);
                const csRk=cheatRankMap.get(p.id);
                const adjRk=adjRankMap.get(p.id);
                return s.jsxs("div", {
                  className:`pos-row ${keptInfo?"is-kept":""} ${isTarget||csRk?"is-target":""}`, children:[
                  s.jsxs("div", {
                    style:{minInlineSize:0,flex:1}, children:[
                    s.jsxs("div", {
                      style:{display:"flex",alignItems:"center",gap:"0.35rem",flexWrap:"wrap"}, children:[
                      s.jsxs("span", {
                        className:"muted tabular", style:{fontSize:"0.72rem",fontWeight:700}, children:[bg.id==="PROSPECTS"?"#":bg.id, idx+1]
                      }), s.jsx("button", {
                        type:"button", className:"player-btn", style:{fontSize:"0.86rem"}, onClick:()=>g(p), children:p.name
                      }), s.jsx("span", {className:"kpi-sub",children:p.proTeam}), p.positions.length>1&&s.jsx("span", {
                        className:"badge badge-sky", style:{fontSize:"0.66rem",padding:"0.08rem 0.36rem"}, children:p.positions.join("/")
                      }), csRk&&s.jsxs("span", {
                        className:"badge badge-amber tabular", style:{fontSize:"0.66rem",padding:"0.08rem 0.36rem"}, children:["My #", csRk]
                      }), keptInfo&&s.jsxs("span", {className:"badge badge-purple",children:["KEPT • ",keptInfo.teamName]})]
                    }), s.jsxs("div", {
                      className:"kpi-sub tabular", style:{marginTop:"0.12rem"}, children:[
                      "ECR #", p.ecrRank, " • ADP ", p.adp, " (Rd ", estRound(p.adpRank), ")", adjRk?` • Avail #${adjRk} (Rd ${estRound(adjRk)})`:"", ` • Dyn ${p.dynastyScore}`]
                    })]
                  }), !keptInfo&&s.jsxs("div", {
                    className:"pos-row-actions", children:[
                    s.jsx("button", {
                      type:"button", className:`btn btn-sm ${csRk?"btn-secondary":"btn-primary"}`, style:{padding:"0.22rem 0.45rem",fontSize:"0.74rem"}, onClick:()=>csRk?setSub("cheatsheet"):addToCheatSheet(p.id), title:csRk?"View on My Cheat Sheet":"Add to My Cheat Sheet", children:csRk?`My #${csRk}`:"+Sheet"
                    }),
                    s.jsx("button", {
                      type:"button", className:"btn btn-secondary btn-sm", style:{padding:"0.22rem 0.45rem",fontSize:"0.74rem"}, onClick:()=>addOtherKeeper(p.id, otherTeams[0]?.name||"Other Team", ""), title:"Mark kept by another team", children:"Kept"
                    })]
                  })]
                }, p.id);
              })
            })]
          }, bg.id);
        })
      })]
    }), sub==="keepers"&&s.jsxs(s.Fragment, {
      children:[
      s.jsxs("section", {
        className:"card", children:[
        s.jsxs("div", {
          className:"card-header", children:[
          s.jsxs("div", {
            children:[
            s.jsx("h2", {className:"card-title",children:"Set Players Kept by Other Teams"}),
            s.jsx("p", {
              className:"card-subtitle", children:"Mark any player being kept by a rival manager. They are automatically removed from available Position Boards and recalculate Adjusted ADP for everyone else."
            })]
          })]
        }),
        s.jsxs("div", {
          style: {
            display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(160px, 1fr))", gap:"0.55rem", alignItems:"end"
          }, children:[
          s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",fontSize:"0.8rem"}, children:[
            s.jsx("span", {className:"muted",children:"Search Player to Mark Kept"}),
            s.jsx("input", {
              type:"search", className:"input", placeholder:"Type player name (e.g., Witt, Ohtani…)", value:keeperSearch, onChange:e=>setKeeperSearch(e.target.value)
            })]
          }),
          s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",fontSize:"0.8rem"}, children:[
            s.jsx("span", {className:"muted",children:"Kept By Team (optional)"}), otherTeams.length>0?s.jsxs("select", {
              className:"select", value:keeperTeamName, onChange:e=>setKeeperTeamName(e.target.value), children:[
              s.jsx("option", {value:"",children:"Other Team"}), otherTeams.map(t=>s.jsx("option", {value:t.name,children:t.name}, t.id))]
            }):s.jsx("input", {
              type:"text", className:"input", placeholder:"Rival team name…", value:keeperTeamName, onChange:e=>setKeeperTeamName(e.target.value)
            })]
          }),
          s.jsxs("label", {
            style:{display:"flex",flexDirection:"column",gap:"0.2rem",fontSize:"0.8rem"}, children:[
            s.jsx("span", {className:"muted",children:"Keeper Round (optional)"}),
            s.jsx("input", {
              type:"number", className:"input tabular", min:1, max:26, placeholder:"e.g. 3", value:keeperRd, onChange:e=>setKeeperRd(e.target.value)
            })]
          })]
        }), keeperSearchMatches.length>0&&s.jsx("div", {
          style:{display:"flex",flexDirection:"column",gap:"0.35rem"}, children:keeperSearchMatches.map(p=>s.jsxs("div", {
            className:"pos-row", children:[
            s.jsxs("div", {
              children:[
              s.jsx("strong", {
                style:{fontSize:"0.86rem"}, children:p.name
              }),
              s.jsxs("div", {
                className:"kpi-sub tabular", children:[p.positions.join("/"), " • ", p.proTeam, " • ADP ", p.adp, " • Dyn ", p.dynastyScore]
              })]
            }),
            s.jsxs("button", {
              type:"button", className:"btn btn-primary btn-sm", onClick:()=> {
                addOtherKeeper(p.id, keeperTeamName||"Other Team", keeperRd);
                setKeeperSearch("")
              }, children:[s.jsx(fy, {size:13}), " Mark Kept"]
            })]
          }, p.id))
        })]
      }),
      s.jsxs("section", {
        className:"card", children:[
        s.jsxs("div", {
          className:"card-header", children:[
          s.jsxs("h2", {
            className:"card-title", children:["All League Keepers Off the Board (", allKeepersList.length, ")"]
          }), (dp.otherKeepers?.length||0)>0&&s.jsxs("button", {
            type:"button", className:"btn btn-danger btn-sm", onClick:()=> {
              A({otherKeepers:[]});
              setMsg("Cleared manually added rival keepers.")
            }, children:[s.jsx(Hi, {size:14}), " Clear Rival Keepers"]
          })]
        }), allKeepersList.length===0?s.jsx("p", {
          className:"card-subtitle", children:"No league keepers set yet. Search above to mark players kept by other teams, or set your own keepers in the Keeper Planner tab."
        }):s.jsx("div", {
          className:"table-wrapper", tabIndex:0, children:s.jsxs("table", {
            className:"data-table", children:[
            s.jsx("thead", {
              children:s.jsxs("tr", {
                children:[
                s.jsx(SortableTh, {label:"Player",sortKey:"name",sortState:keeperSort,onSort:toggleKeeperSort,defaultAsc:!0}),
                s.jsx(SortableTh, {label:"Kept By",sortKey:"team",sortState:keeperSort,onSort:toggleKeeperSort,defaultAsc:!0}),
                s.jsx(SortableTh, {label:"Round",sortKey:"round",sortState:keeperSort,onSort:toggleKeeperSort,defaultAsc:!0}),
                s.jsx(SortableTh, {label:"2027 ADP",sortKey:"adp",sortState:keeperSort,onSort:toggleKeeperSort,defaultAsc:!0}),
                s.jsx("th", {children:"Action"})]
              })
            }),
            s.jsx("tbody", {
              children:allKeepersList.map(k=>s.jsxs("tr", {
                children:[
                s.jsxs("th", {
                  children:[
                  s.jsx("button", {
                    type:"button", className:"player-btn", onClick:()=>g(k.player), children:k.player.name
                  }),
                  s.jsxs("div", {className:"kpi-sub",children:[k.player.positions.join("/")," • ",k.player.proTeam]})]
                }),
                s.jsx("td", {
                  children:s.jsx("span", {className:`badge ${k.isUser?"badge-green":"badge-purple"}`,children:k.teamName})
                }),
                s.jsx("td", {className:"tabular",children:k.round?`Rd ${k.round}`:"—"}),
                s.jsx("td", {className:"tabular",children:k.player.adp}),
                s.jsx("td", {
                  children:s.jsxs("button", {
                    type:"button", className:"btn btn-danger btn-sm", onClick:()=>removeAnyKeeper(k), "aria-label":`Delete keeper ${k.player.name}`, children:[s.jsx(Hi, {size:14}), " Remove"]
                  })
                })]
              }, k.playerId))
            })]
          })
        })]
      })]
    })]
  });
}
function y1() {
  const {
    mlbPlayers:o, playersById:y, league:f, userTeam:r, playerEvals:T, updateDraftPlan:A, assignPlayerToTeam:_, setInspectedPlayer:g
  }
  =zl(), isMobile=useIsMobile(), [mDView, setMDView]=L.useState("cards");
  const[q, setQ]=L.useState("");
  const[pos, setPos]=L.useState("ALL");
  const[pool, setPool]=L.useState("ALL");
  const[sortBy, setSortBy]=L.useState("dynasty");
  const[dynSort, toggleDynSort]=useTableSort("dynasty", "asc");
  const dp=f.draftPlan|| {
    queueIds:[]
  };
  const ownerMap=L.useMemo(()=> {
    const m=new Map;
    for(const t of f.teams)for(const e of t.roster)m.set(e.playerId, {team:t,entry:e});
    return m
  }, [f.teams]);
  const queueSet=L.useMemo(()=>new Set(dp.queueIds||[]), [dp.queueIds]);
  const toggleQueue=pid=> {
    A(prev=> {
      const cur=prev.queueIds||[];
      return{...prev,queueIds:cur.includes(pid)?cur.filter(x=>x!==pid):[...cur,pid]}
    })
  };
  const filteredPool=L.useMemo(()=> {
    const needle=q.trim().toLowerCase();
    const mul=dynSort.dir==="asc"?1:-1;
    return o.filter(p=> {
      if(pool==="PROSPECTS"&&!p.isProspect)return!1;
      if(pool==="MLB"&&p.isProspect)return!1;
      if(pool==="AVAILABLE"&&ownerMap.has(p.id))return!1;
      if(pos!=="ALL"&&!p.positions.includes(pos))return!1;
      if(needle&&!p.name.toLowerCase().includes(needle)&&!p.proTeam.toLowerCase().includes(needle)&&!p.positions.some(x=>x.toLowerCase().includes(needle)))return!1;
      return!0;
    }).sort((a, b)=> {
      if(dynSort.key==="name")return a.name.localeCompare(b.name)*mul;
      if(dynSort.key==="owner")return(ownerMap.get(a.id)?.team.name||"zzz").localeCompare(ownerMap.get(b.id)?.team.name||"zzz")*mul;
      if(dynSort.key==="ecr")return((a.ecrRank||9999)-(b.ecrRank||9999))*mul;
      if(dynSort.key==="proj")return((T.get(a.id)?.compositeScore??0)-(T.get(b.id)?.compositeScore??0))*mul;
      if(dynSort.key==="age")return((a.age||35)-(b.age||35))*mul||((b.dynastyScore||0)-(a.dynastyScore||0));
      return((a.dynastyRank||9999)-(b.dynastyRank||9999))*mul;
    }).slice(0, 150);
  }, [o, pool, ownerMap, pos, q, dynSort, T]);
  const myDynastyTotal=L.useMemo(()=>r.roster.reduce((sum, e)=>sum+(y.get(e.playerId)?.dynastyScore||0), 0), [r.roster, y]);
  const myProspectCount=L.useMemo(()=>r.roster.filter(e=>y.get(e.playerId)?.isProspect).length, [r.roster, y]);
  const topDynasty=L.useMemo(()=>[...o].sort((a, b)=>(a.dynastyRank||9999)-(b.dynastyRank||9999))[0], [o]);
  const topProspect=L.useMemo(()=>o.filter(p=>p.isProspect).sort((a, b)=>(a.prospectRank||999)-(b.prospectRank||999))[0], [o]);
  const posList=["ALL", "C", "1B", "2B", "3B", "SS", "OF", "SP", "RP"];
  return s.jsxs("div", {
    style:{display:"flex",flexDirection:"column",gap:"1rem"}, children:[
    isMobile?s.jsxs("section", {
      className:"card", style:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:"0.6rem"}, children:[
        s.jsxs("div", {
          children:[
            s.jsx("div", {className:"kpi-label",children:"My Dynasty Value"}),
            s.jsx("div", {className:"kpi-value tabular text-green",style:{fontSize:"1.25rem"},children:myDynastyTotal.toLocaleString()})
          ]
        }),
        s.jsxs("div", {
          style:{textAlign:"right"}, children:[
            s.jsx("div", {className:"kpi-label",children:"#1 Asset • My Prospects"}),
            s.jsxs("div", {style:{fontWeight:800,fontSize:"0.86rem"},children:[topDynasty?.name||"—", " • ", myProspectCount, " Pros"]})
          ]
        })
      ]
    }):s.jsxs("section", {
      className:"kpi-grid", children:[
      s.jsxs("div", {
        className:"kpi-tile", children:[
        s.jsx("span", {className:"kpi-label",children:"#1 Dynasty Asset"}),
        s.jsx("span", {
          className:"kpi-value", style:{fontSize:"1.05rem"}, children:topDynasty?.name||"—"
        }),
        s.jsxs("span", {
          className:"kpi-sub tabular", children:["Dynasty ", topDynasty?.dynastyScore||"—", " • ", topDynasty?.proTeam||""]
        })]
      }),
      s.jsxs("div", {
        className:"kpi-tile", children:[
        s.jsx("span", {className:"kpi-label",children:"#1 Prospect"}),
        s.jsx("span", {
          className:"kpi-value", style:{fontSize:"1.05rem"}, children:topProspect?.name||"—"
        }),
        s.jsxs("span", {
          className:"kpi-sub tabular", children:[topProspect?.prospectFv||65, " FV • ETA ", topProspect?.prospectEta||2027]
        })]
      }),
      s.jsxs("div", {
        className:"kpi-tile", children:[
        s.jsx("span", {className:"kpi-label",children:"My Dynasty Value"}),
        s.jsx("span", {className:"kpi-value tabular text-green",children:myDynastyTotal.toLocaleString()}),
        s.jsxs("span", {className:"kpi-sub",children:["Across ",r.roster.length," rostered"]})]
      }),
      s.jsxs("div", {
        className:"kpi-tile", children:[
        s.jsx("span", {className:"kpi-label",children:"Prospect Pool"}),
        s.jsx("span", {className:"kpi-value tabular text-sky",children:ROSTERIQ_PROSPECTS.length}),
        s.jsxs("span", {className:"kpi-sub",children:[myProspectCount," on ",r.name]})]
      })]
    }),
    s.jsxs("section", {
      className:"card", children:[
      s.jsxs("div", {
        className:"card-header", children:[
        s.jsxs("div", {
          children:[
          s.jsxs("h1", {
            className:"card-title", children:[s.jsx(wv, {size:18,className:"text-amber"}), "Dynasty Rankings & Top Prospects (", filteredPool.length, " shown)"]
          }),
          s.jsx("p", {
            className:"card-subtitle", children:"Long-term Dynasty trade values (1–100) combining 2027 projections, age curves, position scarcity, and prospect pedigree."
          })]
        }),
        s.jsxs("div", {
          className:"filter-row", children:[
          isMobile&&s.jsxs("div", {
            className:"m-seg-2", style:{padding:"0.18rem"}, children:[
              s.jsx("button", {type:"button",className:`subtab ${mDView==="cards"?"active":""}`,style:{minBlockSize:34,padding:"0.2rem 0.6rem"},onClick:()=>setMDView("cards"),children:"Cards"}),
              s.jsx("button", {type:"button",className:`subtab ${mDView==="table"?"active":""}`,style:{minBlockSize:34,padding:"0.2rem 0.6rem"},onClick:()=>setMDView("table"),children:"Table"})
            ]
          }),
          s.jsxs("select", {
            className:"league-select", style:{width:"auto"}, value:sortBy, onChange:e=> {
              const v=e.target.value;
              setSortBy(v);
              toggleDynSort(v==="adp"?"ecr":v, v!=="proj");
            }, children:[
            s.jsx("option", {value:"dynasty",children:"Sort: Dynasty Rank"}),
            s.jsx("option", {value:"ecr",children:"Sort: 2027 ECR"}),
            s.jsx("option", {value:"adp",children:"Sort: 2027 ADP"}),
            s.jsx("option", {value:"proj",children:"Sort: 2027 Proj Value"}),
            s.jsx("option", {value:"age",children:"Sort: Youngest"})]
          })]
        })]
      }),
      s.jsxs("div", {
        style:{position:"relative"}, children:[
        s.jsx(dy, {
          size:16, style: {
            position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:"var(--muted)"
          }
        }),
        s.jsx("input", {
          type:"search", className:"input", style:{paddingLeft:"2.2rem"}, placeholder:"Search Dynasty rankings or prospects by name, team, or position…", value:q, onChange:e=>setQ(e.target.value)
        })]
      }),
      s.jsx("div", {
        className:isMobile?"mobile-chip-strip":"filter-row", children:[{id:"ALL",l:"All Players"}, {id:"PROSPECTS",l:"Prospects Only"}, {id:"MLB",l:"MLB Only"}, {id:"AVAILABLE",l:"Available (FA)"}].map(x=>s.jsx("button", {
          type:"button", className:`pill-btn ${pool===x.id?"active":""}`, onClick:()=>setPool(x.id), children:x.l
        }, x.id))
      }),
      s.jsx("div", {
        className:isMobile?"mobile-chip-strip":"filter-row", children:posList.map(x=>s.jsx("button", {
          type:"button", className:`pill-btn ${pos===x?"active":""}`, onClick:()=>setPos(x), children:x
        }, x))
      }),
      (isMobile&&mDView==="cards")?s.jsx("div", {
        className:"m-card-list", children:filteredPool.map(p=> {
          const ow=ownerMap.get(p.id);
          const inQ=queueSet.has(p.id);
          return s.jsxs("article", {
            className:"m-player-card", children:[
              s.jsxs("div", {
                className:"m-player-card-top", children:[
                  s.jsxs("div", {
                    style:{minInlineSize:0,flex:1}, children:[
                      s.jsxs("div", {
                        style:{display:"flex",alignItems:"center",gap:"0.35rem"}, children:[
                          s.jsxs("span", {className:"muted tabular",style:{fontSize:"0.76rem",fontWeight:700},children:["#",p.dynastyRank]}),
                          s.jsx("button", {type:"button",className:"player-btn",style:{fontSize:"0.95rem"},onClick:()=>g(p),children:p.name})
                        ]
                      }),
                      s.jsx(MobilePlayerChips, {
                        player:p, evaluation:T.get(p.id),
                        extraChips:T.get(p.id)&&s.jsxs("span", {className:"badge badge-green tabular",children:["Val ",T.get(p.id).compositeScore,"/100 (#",T.get(p.id).impliedRank,")"]})
                      })
                    ]
                  }),
                  s.jsx("span", {
                    className:`badge ${(p.dynastyScore||0)>=90?"badge-amber":(p.dynastyScore||0)>=80?"badge-green":(p.dynastyScore||0)>=68?"badge-sky":"badge-neutral"} tabular`, style:{flexShrink:0}, children:`${p.dynastyScore} • ${p.dynastyTier}`
                  })
                ]
              }),
              p.grades&&s.jsx(PlayerGradeStrip, {grades:p.grades,show2080:!0}),
              s.jsx("div", {className:"kpi-sub tabular",children:format2027Line(p)}),
              s.jsxs("div", {
                style:{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.4rem"}, children:[
                  ow?s.jsx("span", {className:`badge ${ow.team.isUser?"badge-green":"badge-neutral"}`,children:ow.team.name}):s.jsx("span", {className:"badge badge-sky",children:"Free Agent"}),
                  s.jsxs("div", {
                    style:{display:"inline-flex",gap:"0.35rem"}, children:[
                      !ow&&s.jsx("button", {type:"button",className:"btn btn-primary btn-sm",onClick:()=>_(p.id, r.id),children:"+ Add"}),
                      s.jsx("button", {type:"button",className:`btn btn-sm ${inQ?"btn-secondary":"btn-ghost"}`,onClick:()=>toggleQueue(p.id),children:s.jsx(yu, {size:14,className:inQ?"text-amber":""})})
                    ]
                  })
                ]
              })
            ]
          }, p.id);
        })
      }):s.jsx("div", {
        className:"table-wrapper", tabIndex:0, children:s.jsxs("table", {
          className:"data-table", children:[
          s.jsx("thead", {
            children:s.jsxs("tr", {
              children:[
              s.jsx(SortableTh, {label:"Player",sortKey:"name",sortState:dynSort,onSort:toggleDynSort,defaultAsc:!0}),
              s.jsx(SortableTh, {label:"Dynasty",sortKey:"dynasty",sortState:dynSort,onSort:toggleDynSort,defaultAsc:!0}),
              s.jsx(SortableTh, {label:"ECR / Scarcity",sortKey:"ecr",sortState:dynSort,onSort:toggleDynSort,defaultAsc:!0}),
              s.jsx("th", {children:"Grades (Flr→Ceil)"}),
              s.jsx(SortableTh, {label:"Age",sortKey:"age",sortState:dynSort,onSort:toggleDynSort,defaultAsc:!0}),
              s.jsx("th", {children:"2027 Projected Line"}),
              s.jsx(SortableTh, {label:"Owner",sortKey:"owner",sortState:dynSort,onSort:toggleDynSort,defaultAsc:!0}),
              s.jsx("th", {children:"Action"})]
            })
          }),
          s.jsx("tbody", {
            children:filteredPool.map(p=> {
              const ow=ownerMap.get(p.id);
              const inQ=queueSet.has(p.id);
              return s.jsxs("tr", {
                children:[
                s.jsxs("th", {
                  children:[
                  s.jsxs("div", {
                    style:{display:"flex",alignItems:"center",gap:"0.35rem"}, children:[
                    s.jsxs("span", {
                      className:"muted tabular", style:{fontSize:"0.74rem"}, children:["#", p.dynastyRank]
                    }),
                    s.jsx("button", {type:"button",className:"player-btn",onClick:()=>g(p),children:p.name})]
                  }),
                  s.jsxs("div", {
                    className:"kpi-sub", children:[p.positions.join("/"), " • ", p.proTeam, p.isProspect?` • PROS #${p.prospectRank} (${p.prospectFv} FV, ETA ${p.prospectEta})`:""]
                  })]
                }),
                s.jsx("td", {
                  className:"tabular", children:s.jsx("span", {
                    className:`badge ${(p.dynastyScore||0)>=90?"badge-amber":(p.dynastyScore||0)>=80?"badge-green":(p.dynastyScore||0)>=68?"badge-sky":"badge-neutral"}`, children:`${p.dynastyScore} • ${p.dynastyTier}`
                  })
                }),
                s.jsxs("td", {
                  className:"tabular", children:[s.jsxs("div", {
                    style:{fontWeight:700}, children:["ECR #", p.ecrRank||"—"]
                  }), p.scarcityBonus>0&&s.jsxs("div", {className:"kpi-sub",children:[p.scarcityLabel]})]
                }),
                s.jsxs("td", {
                  className:"tabular", children:p.grades?[
                    s.jsxs("div", {
                      style:{display:"flex",alignItems:"center",gap:"0.3rem",flexWrap:"wrap"}, children:[
                        s.jsx("span", {className:`badge ${signalBadgeClass(p.grades.signal)}`,style:{fontSize:"0.68rem",padding:"0.08rem 0.4rem"},children:p.grades.signal}),
                        s.jsxs("span", {style:{fontSize:"0.76rem",fontWeight:700},children:[p.grades.currentGrade,"→",p.grades.expectedGrade]})
                      ]
                    }, "g1"),
                    s.jsxs("div", {className:"kpi-sub",children:["Flr ",p.grades.floorGrade," (",p.grades.floor2080,") • Ceil ",p.grades.ceilingGrade," (",p.grades.ceiling2080,")"]}, "g2")
                  ]:"—"
                }),
                s.jsx("td", {className:"tabular",children:p.age||"—"}),
                s.jsx("td", {
                  className:"tabular", style:{fontSize:"0.78rem"}, children:format2027Line(p)
                }),
                s.jsx("td", {
                  children:ow?s.jsx("span", {
                    className:`badge ${ow.team.isUser?"badge-green":"badge-neutral"}`, children:ow.team.name
                  }):s.jsx("span", {className:"muted",children:"FA"})
                }),
                s.jsx("td", {
                  children:s.jsxs("div", {
                    style:{display:"inline-flex",gap:"0.3rem"}, children:[
                    !ow&&s.jsx("button", {
                      type:"button", className:"btn btn-primary btn-sm", onClick:()=>_(p.id, r.id), children:"Add"
                    }),
                    s.jsx("button", {
                      type:"button", className:`btn btn-sm ${inQ?"btn-secondary":"btn-ghost"}`, onClick:()=>toggleQueue(p.id), title:"Star as 2027 Draft Target", children:s.jsx(yu, {size:13,className:inQ?"text-amber":""})
                    })]
                  })
                })]
              }, p.id);
            })
          })]
        })
      })]
    })]
  });
}
function b1() {
  const {
    mlbPlayers:o, league:f, userTeam:r, enabledCategories:S, playerEvals:T, assignPlayerToTeam:_, setInspectedPlayer:g
  }
  =zl(), isMobile=useIsMobile(), [mLbView, setMLbView]=L.useState("cards");
  const[q, setQ]=L.useState("");
  const[pool, setPool]=L.useState("all");
  const[pos, setPos]=L.useState("ALL");
  const[statKey, setStatKey]=L.useState("");
  const[statOp, setStatOp]=L.useState(">=");
  const[statVal, setStatVal]=L.useState("");
  const[lbSort, toggleLbSort]=useTableSort("val", "desc");

  const ownerMap=L.useMemo(()=> {
    const m=new Map;
    for(const t of f.teams) {
      for(const e of t.roster) {
        m.set(e.playerId, {team:t,kept:!!(e.selectedKeeper||e.isKeeper)});
      }
    }
    for(const k of f.draftPlan?.otherKeepers||[]) {
      if(!m.has(k.playerId))m.set(k.playerId, {team:{name:k.teamName||"Other Team",isUser:!1},kept:!0});
    }
    return m;
  }, [f.teams, f.draftPlan?.otherKeepers]);

  const activeCats=L.useMemo(()=> {
    if(pool==="pitchers")return S.filter(c=>c.group==="pitching");
    if(pool==="hitters")return S.filter(c=>c.group==="batting");
    return S;
  }, [S, pool]);

  const rows=L.useMemo(()=> {
    const inlineStat=parseInlineStatQuery(q);
    const needle=inlineStat?"":q.trim().toLowerCase();
    const mul=lbSort.dir==="asc"?1:-1;
    const list=o.filter(p=> {
      if(pool==="hitters"&&!p.isHitter)return!1;
      if(pool==="pitchers"&&!p.isPitcher)return!1;
      if(pool==="prospects"&&!p.isProspect)return!1;
      if(pool==="rostered"&&!ownerMap.has(p.id))return!1;
      if(pool==="fa"&&ownerMap.has(p.id))return!1;
      if(pool==="buylow"&&p.grades?.signal!=="Buy Low")return!1;
      if(pos!=="ALL"&&!p.positions.includes(pos))return!1;
      if(inlineStat&&!matchesStatThreshold(p, inlineStat.key, inlineStat.op, inlineStat.val))return!1;
      if(statKey&&statVal!==""&&!matchesStatThreshold(p, statKey, statOp, statVal))return!1;
      if(needle&&!p.name.toLowerCase().includes(needle)&&!p.proTeam.toLowerCase().includes(needle)&&!p.positions.some(x=>x.toLowerCase().includes(needle))&&!(ownerMap.get(p.id)?.team.name||"").toLowerCase().includes(needle))return!1;
      return!0;
    });
    return[...list].sort((a, b)=> {
      if(lbSort.key==="name")return a.name.localeCompare(b.name)*mul;
      if(lbSort.key==="owner")return(ownerMap.get(a.id)?.team.name||"zzz").localeCompare(ownerMap.get(b.id)?.team.name||"zzz")*mul;
      if(lbSort.key==="val")return((T.get(a.id)?.compositeScore??0)-(T.get(b.id)?.compositeScore??0))*mul;
      if(lbSort.key==="expected")return((a.grades?.expectedScore??0)-(b.grades?.expectedScore??0))*mul;
      if(lbSort.key==="ecr")return((a.ecrRank||9999)-(b.ecrRank||9999))*mul;
      if(lbSort.key==="dynasty")return((a.dynastyScore||0)-(b.dynastyScore||0))*mul;
      if(lbSort.key==="adp")return((a.adpRank||9999)-(b.adpRank||9999))*mul;
      return compareByStat(a, b, lbSort.key, lbSort.dir);
    }).slice(0, 150);
  }, [o, pool, pos, q, statKey, statOp, statVal, lbSort, ownerMap, T]);

  const posList=["ALL", "C", "1B", "2B", "3B", "SS", "OF", "SP", "RP"];
  return s.jsxs("div", {
    style:{display:"flex",flexDirection:"column",gap:"1rem"}, children:[
      s.jsxs("section", {
        className:"card", children:[
          s.jsxs("div", {
            className:"card-header", children:[
              s.jsxs("div", {
                children:[
                  s.jsxs("h1", {
                    className:"card-title", children:[s.jsx(io, {size:18,className:"text-amber"}), "All-MLB Player Leaderboard (", rows.length, " shown)"]
                  }),
                  s.jsx("p", {
                    className:"card-subtitle", children:"Every MLB player & prospect — including rostered and kept players. Click any column header to sort ascending or descending, or filter by stat."
                  })
                ]
              }),
              s.jsxs("div", {
                className:"filter-row", children:[
                  isMobile&&s.jsxs("div", {
                    className:"m-seg-2", style:{padding:"0.18rem"}, children:[
                      s.jsx("button", {type:"button",className:`subtab ${mLbView==="cards"?"active":""}`,style:{minBlockSize:34,padding:"0.2rem 0.6rem"},onClick:()=>setMLbView("cards"),children:"Cards"}),
                      s.jsx("button", {type:"button",className:`subtab ${mLbView==="table"?"active":""}`,style:{minBlockSize:34,padding:"0.2rem 0.6rem"},onClick:()=>setMLbView("table"),children:"Table"})
                    ]
                  }),
                  s.jsxs("span", {className:"badge badge-neutral tabular",children:[o.length.toLocaleString()," total players"]})
                ]
              })
            ]
          }),
          s.jsxs("div", {
            style:{display:"flex",gap:"0.5rem",flexWrap:"wrap",alignItems:"center"}, children:[
              s.jsxs("div", {
                style:{position:"relative",flex:"1 1 220px",minInlineSize:0}, children:[
                  s.jsx(dy, {size:16,style:{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",color:"var(--muted)"}}),
                  s.jsx("input", {
                    type:"search", className:"input", style:{paddingLeft:"2.2rem"}, placeholder:isMobile?"Search player, team, or HR>=30…":"Search any player, team, owner, or stat (e.g. HR>=30, K>=180, ERA<=3.2)…", value:q, onChange:e=>setQ(e.target.value)
                  })
                ]
              }),
              isMobile&&s.jsxs("select", {
                className:"league-select", style:{width:"auto"}, "aria-label":"Sort leaderboard", value:lbSort.key, onChange:e=>{const v=e.target.value;const cat=eo.find(c=>c.key===v);toggleLbSort(v, v==="ecr"||v==="adp"||v==="name"||(cat&&!cat.higherIsBetter));}, children:[
                  s.jsx("option", {value:"val",children:"Sort: Val"}),
                  s.jsx("option", {value:"expected",children:"Sort: Expected"}),
                  s.jsx("option", {value:"ecr",children:"Sort: ECR"}),
                  s.jsx("option", {value:"dynasty",children:"Sort: Dynasty"}),
                  s.jsx("option", {value:"adp",children:"Sort: ADP"}),
                  activeCats.map(c=>s.jsxs("option", {value:c.key,children:["Stat: ",c.key]}, c.key))
                ]
              }),
              s.jsxs("div", {
                className:"filter-row", children:[
                  s.jsxs("select", {
                    className:"select", style:{width:"auto"}, "aria-label":"Filter leaderboard by stat", value:statKey, onChange:e=> {
                      const v=e.target.value;
                      setStatKey(v);
                      const cat=eo.find(c=>c.key===v);
                      if(cat)setStatOp(cat.higherIsBetter?">=":"<=");
                    }, children:[
                      s.jsx("option", {value:"",children:"Stat Filter…"}),
                      S.map(cat=>s.jsx("option", {value:cat.key,children:`${cat.key} (${cat.label})`}, cat.key))
                    ]
                  }),
                  statKey&&s.jsxs(s.Fragment, {
                    children:[
                      s.jsxs("select", {
                        className:"select", style:{width:"auto"}, value:statOp, onChange:e=>setStatOp(e.target.value), children:[
                          s.jsx("option", {value:">=",children:"≥"}),
                          s.jsx("option", {value:"<=",children:"≤"})
                        ]
                      }),
                      s.jsx("input", {
                        type:"number", step:"any", className:"input tabular", style:{width:88}, placeholder:"Val…", value:statVal, onChange:e=>setStatVal(e.target.value)
                      }),
                      s.jsx("button", {
                        type:"button", className:"btn btn-ghost btn-sm", onClick:()=>{setStatKey("");setStatVal("")}, children:"Clear"
                      })
                    ]
                  })
                ]
              })
            ]
          }),
          s.jsx("div", {
            className:isMobile?"mobile-chip-strip":"filter-row", children:[
              {id:"all",l:"All Players"},
              {id:"hitters",l:"Hitters"},
              {id:"pitchers",l:"Pitchers"},
              {id:"prospects",l:"Prospects"},
              {id:"rostered",l:"Taken / Rostered"},
              {id:"fa",l:"Free Agents Only"},
              {id:"buylow",l:"Buy-Low Targets"}
            ].map(x=>s.jsx("button", {
              type:"button", className:`pill-btn ${pool===x.id?"active":""}`, onClick:()=>setPool(x.id), children:x.l
            }, x.id))
          }),
          s.jsx("div", {
            className:isMobile?"mobile-chip-strip":"filter-row", children:posList.map(x=>s.jsx("button", {
              type:"button", className:`pill-btn ${pos===x?"active":""}`, onClick:()=>setPos(x), children:x
            }, x))
          }),
          (isMobile&&mLbView==="cards")?s.jsx("div", {
            className:"m-card-list", children:rows.map((p, idx)=> {
              const ow=ownerMap.get(p.id);
              const ev=T.get(p.id);
              const pCats=S.filter(c=>c.group===(p.isPitcher&&!p.isHitter?"pitching":"batting"));
              const orderedCats=pCats.slice().sort((a, b)=>a.key===lbSort.key?-1:b.key===lbSort.key?1:0);
              return s.jsxs("article", {
                className:"m-player-card", children:[
                  s.jsxs("div", {
                    className:"m-player-card-top", children:[
                      s.jsxs("div", {
                        style:{minInlineSize:0,flex:1}, children:[
                          s.jsxs("div", {
                            style:{display:"flex",alignItems:"center",gap:"0.35rem"}, children:[
                              s.jsxs("span", {className:"muted tabular",style:{fontSize:"0.74rem",fontWeight:700},children:["#",idx+1]}),
                              s.jsx("button", {type:"button",className:"player-btn",style:{fontSize:"0.94rem"},onClick:()=>g(p),children:p.name})
                            ]
                          }),
                          s.jsx(MobilePlayerChips, {
                            player:p, evaluation:ev,
                            extraChips:ow?s.jsxs("span", {className:`badge ${ow.team.isUser?"badge-green":ow.kept?"badge-purple":"badge-neutral"}`,children:[ow.team.name, ow.kept?" (K)":""]}):s.jsx("button", {type:"button",className:"btn btn-primary btn-sm",style:{padding:"0.12rem 0.45rem",minBlockSize:"auto",fontSize:"0.72rem"},onClick:()=>_(p.id, r.id),children:"+ FA"})
                          })
                        ]
                      }),
                      s.jsxs("div", {
                        style:{textAlign:"right",flexShrink:0}, children:[
                          s.jsx("span", {className:`badge ${(ev?.compositeScore??50)>=82?"badge-green":(ev?.compositeScore??50)>=65?"badge-sky":"badge-neutral"} tabular`,children:`Val ${ev?.compositeScore??"—"}${ev?.impliedRank?` (#${ev.impliedRank})`:""}`})
                        ]
                      })
                    ]
                  }),
                  p.grades&&s.jsx(PlayerGradeStrip, {grades:p.grades}),
                  s.jsx("div", {
                    className:"m-stat-strip", children:orderedCats.map(c=> {
                      const val=p.stats[c.key];
                      if(val===void 0)return null;
                      const gm=gradeMetric(c.key, val);
                      return s.jsxs("span", {
                        className:"m-stat-chip tabular", style:{borderColor:c.key===lbSort.key?"var(--sky)":`color-mix(in srgb, ${gm.barColor} 45%, var(--border))`}, children:[s.jsxs("span", {className:"muted",children:[c.key," "]}), s.jsx("strong", {className:gm.colorClass,children:ya(val, c)})]
                      }, c.key);
                    })
                  })
                ]
              }, p.id);
            })
          }):s.jsx("div", {
            className:"table-wrapper", tabIndex:0, role:"region", "aria-label":"All MLB players leaderboard", children:s.jsxs("table", {
              className:"data-table", children:[
                s.jsx("thead", {
                  children:s.jsxs("tr", {
                    children:[
                      s.jsx(SortableTh, {label:"Player",sortKey:"name",sortState:lbSort,onSort:toggleLbSort,defaultAsc:!0}),
                      s.jsx(SortableTh, {label:"Owner",sortKey:"owner",sortState:lbSort,onSort:toggleLbSort,defaultAsc:!0}),
                      s.jsx(SortableTh, {label:"Val",sortKey:"val",sortState:lbSort,onSort:toggleLbSort}),
                      s.jsx(SortableTh, {label:"Cur→Exp / Flr-Ceil",sortKey:"expected",sortState:lbSort,onSort:toggleLbSort}),
                      s.jsx(SortableTh, {label:"ECR",sortKey:"ecr",sortState:lbSort,onSort:toggleLbSort,defaultAsc:!0}),
                      s.jsx(SortableTh, {label:"Dyn",sortKey:"dynasty",sortState:lbSort,onSort:toggleLbSort}),
                      s.jsx(SortableTh, {label:"ADP",sortKey:"adp",sortState:lbSort,onSort:toggleLbSort,defaultAsc:!0}),
                      activeCats.map(c=>s.jsx(SortableTh, {label:c.key,sortKey:c.key,sortState:lbSort,onSort:toggleLbSort,defaultAsc:!c.higherIsBetter}, c.key))
                    ]
                  })
                }),
                s.jsx("tbody", {
                  children:rows.map((p, idx)=> {
                    const ow=ownerMap.get(p.id);
                    const ev=T.get(p.id);
                    return s.jsxs("tr", {
                      children:[
                        s.jsxs("th", {
                          children:[
                            s.jsxs("div", {
                              style:{display:"flex",alignItems:"center",gap:"0.35rem"}, children:[
                                s.jsxs("span", {className:"muted tabular",style:{fontSize:"0.72rem"},children:[idx+1,"."]}),
                                s.jsx("button", {type:"button",className:"player-btn",onClick:()=>g(p),children:p.name})
                              ]
                            }),
                            s.jsxs("div", {
                              className:"kpi-sub", children:[p.positions.join("/"), " • ", p.proTeam, p.isProspect?` • PROS #${p.prospectRank}`:""]
                            })
                          ]
                        }),
                        s.jsx("td", {
                          children:ow?s.jsxs("span", {
                            className:`badge ${ow.team.isUser?"badge-green":ow.kept?"badge-purple":"badge-neutral"}`, children:[ow.team.name, ow.kept?" (K)":""]
                          }):s.jsx("button", {
                            type:"button", className:"btn btn-secondary btn-sm", style:{padding:"0.18rem 0.45rem",fontSize:"0.72rem"}, onClick:()=>_(p.id, r.id), children:"+ Add FA"
                          })
                        }),
                        s.jsx("td", {
                          className:"tabular", children:s.jsx("span", {
                            className:`badge ${(ev?.compositeScore??50)>=82?"badge-green":(ev?.compositeScore??50)>=65?"badge-sky":"badge-neutral"}`, children:ev?.compositeScore??"—"
                          })
                        }),
                        s.jsxs("td", {
                          className:"tabular", children:p.grades?[
                            s.jsxs("div", {
                              style:{display:"flex",alignItems:"center",gap:"0.3rem"}, children:[
                                s.jsxs("strong", {style:{fontSize:"0.78rem"},children:[p.grades.currentGrade,"→",p.grades.expectedGrade]}),
                                s.jsx("span", {className:`badge ${signalBadgeClass(p.grades.signal)}`,style:{fontSize:"0.64rem",padding:"0.06rem 0.35rem"},children:p.grades.signal})
                              ]
                            }, "g1"),
                            s.jsxs("div", {className:"kpi-sub",children:["Flr ",p.grades.floorGrade," • Ceil ",p.grades.ceilingGrade]}, "g2")
                          ]:"—"
                        }),
                        s.jsxs("td", {className:"tabular",children:["#",p.ecrRank||"—"]}),
                        s.jsx("td", {className:"tabular",children:p.dynastyScore||"—"}),
                        s.jsx("td", {className:"tabular",children:p.adp||"—"}),
                        activeCats.map(c=> {
                          const val=p.stats[c.key];
                          const gm=val!==void 0?gradeMetric(c.key, val):null;
                          return s.jsx("td", {
                            className:`tabular ${gm?gm.colorClass:""}`, style:{fontWeight:gm&&(gm.tier==="elite"||gm.tier==="poor")?700:void 0}, children:val!==void 0?ya(val, c):"—"
                          }, c.key);
                        })
                      ]
                    }, p.id);
                  })
                })
              ]
            })
          })
        ]
      })
    ]
  });
}

function s1() {
  const {
    activeTab:o
  }
  =zl();
  switch(o) {
    case"dashboard":return s.jsx(Jv, {});
    case"roster":return s.jsx(Pv, {});
    case"waivers":return s.jsx(t1, {});
    case"leaderboard":return s.jsx(b1, {});
    case"draft":return s.jsx(d1, {});
    case"dynasty":return s.jsx(y1, {});
    case"keepers":return s.jsx(l1, {});
    case"trades":return s.jsx(a1, {});
    case"notes":return s.jsx(i1, {})
  }
}
function AppearanceModal() {
  const {
    isAppearanceOpen, setAppearanceOpen, uiSkin, setUiSkin, uiMode, setUiMode, navLayout, setNavLayout, osPrefersDark
  } = zl();
  const dlgRef = L.useRef(null);
  const isMobile = useIsMobile();
  L.useEffect(() => {
    const el = dlgRef.current;
    if (!el) return;
    if (isAppearanceOpen) { if (!el.open) el.showModal(); }
    else if (el.open) el.close();
  }, [isAppearanceOpen]);
  L.useEffect(() => {
    const el = dlgRef.current;
    if (!el || "closedBy" in HTMLDialogElement.prototype) return;
    let out = !1;
    const isOut = e => {
      const r = el.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const dn = e => { out = isOut(e); };
    const up = e => { if (out && isOut(e)) el.close(); };
    el.addEventListener("pointerdown", dn);
    el.addEventListener("pointerup", up);
    return () => { el.removeEventListener("pointerdown", dn); el.removeEventListener("pointerup", up); };
  }, []);
  const isTerminal = uiSkin === "terminal";
  return s.jsxs("dialog", {
    ref: dlgRef, className: "app-dialog", "aria-labelledby": "appearance-dialog-title",
    onClose: () => { if (dlgRef.current) dlgRef.current.returnValue = ""; setAppearanceOpen(!1); },
    closedby: "any",
    children: [
      s.jsxs("div", {
        className: "dialog-header",
        children: [
          s.jsxs("div", {
            children: [
              s.jsxs("h1", {
                id: "appearance-dialog-title", className: "dialog-title",
                style: { display: "flex", alignItems: "center", gap: "0.45rem" },
                children: [s.jsx(PaletteIcon, { size: 19 }), "Appearance & Navigation"]
              }),
              s.jsx("p", {
                className: "card-subtitle",
                children: "Switch CSS skins, Light/Dark mode, and desktop navigation — zero features or player chips removed."
              })
            ]
          }),
          s.jsx("button", {
            type: "button", className: "dialog-close-btn", onClick: () => dlgRef.current?.close(),
            "aria-label": "Close Appearance settings", children: s.jsx(Dn, { size: 22 })
          })
        ]
      }),
      s.jsxs("div", {
        className: "dialog-body",
        children: [
          s.jsxs("section", {
            style: { display: "flex", flexDirection: "column", gap: "0.55rem" },
            children: [
              s.jsx("h2", { style: { fontSize: "0.9rem" }, children: "1. CSS Theme Skin (7 Options)" }),
              s.jsx("div", {
                className: "theme-skin-grid",
                children: UI_SKINS.map(sk => s.jsxs("button", {
                  type: "button",
                  className: `theme-skin-card ${uiSkin === sk.id ? "active" : ""}`,
                  "aria-pressed": uiSkin === sk.id,
                  onClick: () => setUiSkin(sk.id),
                  children: [
                    s.jsx("div", {
                      className: "theme-swatch-row",
                      children: sk.swatches.map((hex, i) => s.jsx("span", {
                        className: "theme-swatch-dot", style: { background: hex }
                      }, `${sk.id}-${i}`))
                    }),
                    s.jsx("div", { className: "theme-skin-name", children: sk.name }),
                    s.jsx("div", { className: "theme-skin-tag", children: sk.tag })
                  ]
                }, sk.id))
              })
            ]
          }),
          s.jsxs("section", {
            style: { display: "flex", flexDirection: "column", gap: "0.5rem" },
            children: [
              s.jsxs("div", {
                style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" },
                children: [
                  s.jsx("h2", { style: { fontSize: "0.9rem" }, children: "2. Color Scheme" }),
                  isTerminal && s.jsx("span", { className: "badge badge-amber", children: "Neon Terminal is OLED Dark-only" })
                ]
              }),
              s.jsx("div", {
                className: "appearance-seg", role: "group", "aria-label": "Color scheme mode",
                children: [
                  { id: "system", label: `System (${osPrefersDark ? "Dark" : "Light"})` },
                  { id: "light", label: "☀ Light", disabled: isTerminal },
                  { id: "dark", label: "☾ Dark" }
                ].map(m => s.jsx("button", {
                  type: "button",
                  className: `appearance-seg-btn ${(isTerminal ? m.id === "dark" : uiMode === m.id) ? "active" : ""}`,
                  disabled: !!m.disabled,
                  "aria-pressed": isTerminal ? m.id === "dark" : uiMode === m.id,
                  onClick: () => setUiMode(m.id),
                  children: m.label
                }, m.id))
              })
            ]
          }),
          !isMobile && s.jsxs("section", {
            style: { display: "flex", flexDirection: "column", gap: "0.5rem" },
            children: [
              s.jsx("h2", { style: { fontSize: "0.9rem" }, children: "3. Desktop Navigation Style" }),
              s.jsx("div", {
                className: "appearance-seg", role: "group", "aria-label": "Desktop navigation layout",
                children: NAV_LAYOUTS.map(nl => s.jsx("button", {
                  type: "button",
                  className: `appearance-seg-btn ${navLayout === nl.id ? "active" : ""}`,
                  "aria-pressed": navLayout === nl.id,
                  onClick: () => setNavLayout(nl.id),
                  children: nl.label
                }, nl.id))
              }),
              s.jsx("p", {
                className: "card-subtitle",
                children: navLayout === "grouped"
                  ? "Grouped Sidebar organizes tabs into In-Season, Preseason, and Research with a tidy footer."
                  : navLayout === "topbar"
                    ? "Full-Width Top Tabs hides the sidebar so tables and Draft Planner get maximum screen width."
                    : "Slim Icon Rail collapses the sidebar to 72px icons with a 1-click » expand button."
              })
            ]
          })
        ]
      }),
      s.jsxs("div", {
        className: "dialog-footer",
        children: [
          s.jsx("button", {
            type: "button", className: "btn btn-ghost btn-sm",
            onClick: () => { setUiSkin("original"); setUiMode("system"); setNavLayout("grouped"); },
            children: "Reset to Original"
          }),
          s.jsx("button", {
            type: "button", className: "btn btn-primary btn-sm",
            onClick: () => dlgRef.current?.close(),
            children: "Done"
          })
        ]
      })
    ]
  });
}

function u1() {
  return s.jsxs(Vp, {
    children:[s.jsx(Qv, {
      children:s.jsx(s1, {})
    }),
    s.jsx(Xv, {}),
    s.jsx(Kv, {}),
    s.jsx(SeasonArchiveModal, {}),
    s.jsx(AppearanceModal, {})]
  })
}
vp.createRoot(document.getElementById("root")).render(s.jsx(op.StrictMode, {
  children:s.jsx(u1, {})
}));
