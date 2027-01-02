/**
 * RosterIQ Core Engine (v2.10.0 • 2027-01-01)
 * ---------------------------------------------------------------------------
 * - Multi-source live MLB Stats API loader (current + prior season + fielding + sabermetrics)
 * - Live FantasyPros ECR, Consensus ADP, Dynasty ECR & FanGraphs Projections Loader
 * - Two-Way Player Splitting, 2027 Projections & Top 56 MLB Prospects Pool
 * - Dynamic Position Scarcity, Expected Performance & Dynasty Values
 * - Keeper Core Analysis, Free Agent Advisor & 4-Pillar Trade Analyzer
 * - Newest-Wins Persistent-Token Google Drive Auto-Sync & Local Storage
 */

import {
  computePlayerGrades,
  getProspectScoutReport
} from "./analytics.js?v=2.10.0";

const APP_VERSION = "2.10.0";
const APP_BUILD_DATE = "2027-01-01";
const TWO_WAY_PITCHER_ID_OFFSET = 10000000;
const KNOWN_TWO_WAY_MLB_IDS = new Set([660271]);
const BATTING_STAT_KEYS = ["R", "H", "HR", "RBI", "SB", "BB", "AVG", "OBP", "SLG", "OPS"];
const PITCHING_STAT_KEYS = ["W", "QS", "SV", "HLD", "SVH", "K", "ERA", "WHIP"];
function getMlbPlayerId(playerOrId) {
  if (playerOrId && typeof playerOrId === "object") {
    if (playerOrId.mlbId !== void 0 && playerOrId.mlbId !== null) return Number(playerOrId.mlbId);
    const idNum = Number(playerOrId.id);
    return idNum >= TWO_WAY_PITCHER_ID_OFFSET ? idNum - TWO_WAY_PITCHER_ID_OFFSET : idNum;
  }
  const idNum = Number(playerOrId);
  return idNum >= TWO_WAY_PITCHER_ID_OFFSET ? idNum - TWO_WAY_PITCHER_ID_OFFSET : idNum;
}
function stripTwoWaySuffix(name) {
  return String(name || "").replace(/\s*\((?:Batter|Pitcher)\)\s*$/i, "").trim();
}
function pickKeys(obj, keys) {
  const out = {};
  if (!obj) return out;
  for (const k of keys) if (obj[k] !== void 0) out[k] = obj[k];
  return out;
}
function isTwoWayCandidate(p) {
  if (!p || p.twoWayRole) return !1;
  const mlbId = getMlbPlayerId(p);
  if (KNOWN_TWO_WAY_MLB_IDS.has(mlbId)) return !0;
  if (p.isTWP) return !0;
  const hasBat = !!(p.isHitter && ((p.volume?.pa || 0) >= 40 || (p.prevVolume?.pa || 0) >= 40));
  const hasPit = !!(p.isPitcher && ((p.volume?.ip || 0) >= 15 || (p.prevVolume?.ip || 0) >= 15));
  return hasBat && hasPit;
}
function splitTwoWayPlayers(rawPlayers) {
  const out = [];
  for (const p of rawPlayers || []) {
    if (!p) continue;
    if (p.twoWayRole || !isTwoWayCandidate(p)) {
      out.push(p);
      continue;
    }
    const mlbId = getMlbPlayerId(p);
    const baseName = stripTwoWaySuffix(p.baseName || p.name);
    const batPositions = (p.positions || []).filter(pos => pos !== "SP" && pos !== "RP" && pos !== "P");
    if (batPositions.length === 0) batPositions.push("Util");
    const pitPositions = (p.positions || []).filter(pos => pos === "SP" || pos === "RP");
    if (pitPositions.length === 0) pitPositions.push("SP");
    const batSaber = p.liveSabermetrics ? {
      ...(p.liveSabermetrics.fromMlb ? { fromMlb: !0 } : {}),
      ...(p.liveSabermetrics.woba !== void 0 ? { woba: p.liveSabermetrics.woba } : {}),
      ...(p.liveSabermetrics.wrcPlus !== void 0 ? { wrcPlus: p.liveSabermetrics.wrcPlus } : {}),
      ...(p.liveSabermetrics.iso !== void 0 ? { iso: p.liveSabermetrics.iso } : {})
    } : void 0;
    const pitSaber = p.liveSabermetrics ? {
      ...(p.liveSabermetrics.fromMlb ? { fromMlb: !0 } : {}),
      ...(p.liveSabermetrics.fip !== void 0 ? { fip: p.liveSabermetrics.fip } : {})
    } : void 0;
    const batPlayer = {
      ...p,
      id: mlbId,
      mlbId,
      baseName,
      name: `${baseName} (Batter)`,
      twoWayRole: "batter",
      isHitter: !0,
      isPitcher: !1,
      positions: batPositions,
      stats: pickKeys(p.stats, BATTING_STAT_KEYS),
      recentStats: pickKeys(p.recentStats, BATTING_STAT_KEYS),
      volume: { ab: p.volume?.ab || 0, pa: p.volume?.pa || 0, ip: 0, gs: 0, gp: p.volume?.hitGp ?? p.volume?.gp ?? 0 },
      ...(p.prevStats ? { prevStats: pickKeys(p.prevStats, BATTING_STAT_KEYS) } : {}),
      ...(p.prevVolume ? { prevVolume: { ab: p.prevVolume.ab || 0, pa: p.prevVolume.pa || 0, ip: 0, gs: 0, gp: p.prevVolume.hitGp ?? 0 } } : {}),
      ...(batSaber && Object.keys(batSaber).length > 1 ? { liveSabermetrics: batSaber } : { liveSabermetrics: void 0 })
    };
    const pitPlayer = {
      ...p,
      id: TWO_WAY_PITCHER_ID_OFFSET + mlbId,
      mlbId,
      baseName,
      name: `${baseName} (Pitcher)`,
      twoWayRole: "pitcher",
      isHitter: !1,
      isPitcher: !0,
      positions: pitPositions,
      stats: pickKeys(p.stats, PITCHING_STAT_KEYS),
      recentStats: pickKeys(p.recentStats, PITCHING_STAT_KEYS),
      volume: { ab: 0, pa: 0, ip: p.volume?.ip || 0, gs: p.volume?.gs || 0, gp: p.volume?.pitchGp ?? p.volume?.gs ?? 0 },
      ...(p.prevStats ? { prevStats: pickKeys(p.prevStats, PITCHING_STAT_KEYS) } : {}),
      ...(p.prevVolume ? { prevVolume: { ab: 0, pa: 0, ip: p.prevVolume.ip || 0, gs: p.prevVolume.gs || 0, gp: p.prevVolume.pitchGp ?? p.prevVolume.gp ?? p.prevVolume.gs ?? 0 } } : {}),
      ...(pitSaber && Object.keys(pitSaber).length > 1 ? { liveSabermetrics: pitSaber } : { liveSabermetrics: void 0 })
    };
    out.push(batPlayer, pitPlayer);
  }
  return out;
}

const _n="https://statsapi.mlb.com/api/v1",
eo=[{
  key:"R", label:"Runs", group:"batting", higherIsBetter:!0
},
{
  key:"HR", label:"Home Runs", group:"batting", higherIsBetter:!0
},
{
  key:"RBI", label:"RBI", group:"batting", higherIsBetter:!0
},
{
  key:"SB", label:"Stolen Bases", group:"batting", higherIsBetter:!0
},
{
  key:"AVG", label:"Batting Avg", group:"batting", higherIsBetter:!0, isRate:!0, decimals:3
},
{
  key:"OPS", label:"OPS", group:"batting", higherIsBetter:!0, isRate:!0, decimals:3
},
{
  key:"OBP", label:"OBP", group:"batting", higherIsBetter:!0, isRate:!0, decimals:3
},
{
  key:"SLG", label:"SLG", group:"batting", higherIsBetter:!0, isRate:!0, decimals:3
},
{
  key:"H", label:"Hits", group:"batting", higherIsBetter:!0
},
{
  key:"BB", label:"Walks", group:"batting", higherIsBetter:!0
},
{
  key:"W", label:"Wins", group:"pitching", higherIsBetter:!0
},
{
  key:"QS", label:"Quality Starts (est)", group:"pitching", higherIsBetter:!0
},
{
  key:"SV", label:"Saves", group:"pitching", higherIsBetter:!0
},
{
  key:"HLD", label:"Holds", group:"pitching", higherIsBetter:!0
},
{
  key:"SVH", label:"Saves + Holds", group:"pitching", higherIsBetter:!0
},
{
  key:"K", label:"Strikeouts", group:"pitching", higherIsBetter:!0
},
{
  key:"ERA", label:"ERA", group:"pitching", higherIsBetter:!1, isRate:!0, decimals:2
},
{
  key:"WHIP", label:"WHIP", group:"pitching", higherIsBetter:!1, isRate:!0, decimals:2
}],
bp=["R",
"HR",
"RBI",
"SB",
"AVG",
"OPS",
"W",
"QS",
"SV",
"K",
"ERA",
"WHIP"];
function Te(o) {
  if(typeof o=="number")return Number.isFinite(o)?o:0;
  if(typeof o=="string") {
    const y=o.trim();
    if(!y||y.includes("---")||y==="-.--")return 0;
    const f=Number(y);
    return Number.isFinite(f)?f:0
  }
  return 0
}
function $h(o) {
  const y=String(o??"0").trim(), [f, r]=y.split("."), S=Number(f)||0, T=Number(r)||0;
  return S+(T===1?1/3:T===2?2/3:T/10)
}
function Hh(o) {
  if(!o)return"Util";
  const y=o.toUpperCase();
  return y==="LF"||y==="CF"||y==="RF"?"OF":y==="DH"||y==="TWP"?"Util":y
}
function Ih(o, y, f) {
  if(o<=0||y<6)return 0;
  const r=y/o;
  if(r<4.3)return Math.round(o*.15);
  const S=Math.min(1, Math.max(.15, (r-4)/2.25)), T=Math.min(1, Math.max(.2, (5.4-f)/2.4));
  return Math.max(0, Math.min(o, Math.round(o*S*(.45+.55*T))))
}
async function xp(o, fpApiKey = "") {
  const y=new Date().getFullYear();
  let f=o||y;
  const r=await fetch(`${_n}/teams?sportId=1`);
  if(!r.ok)throw new Error(`MLB Stats API unavailable (HTTP ${r.status})`);
  const S=await r.json(), T=new Map;
  for(const d of S.teams??[])T.set(d.id, {abbr:d.abbreviation,name:d.name});
  const B=async d=> {
    const pd=d-1;
    const[h, p, w, fl, ph, pp, sh, sp]=await Promise.all([
      fetch(`${_n}/stats?stats=season&group=hitting&season=${d}&playerPool=ALL&limit=2000`),
      fetch(`${_n}/stats?stats=season&group=pitching&season=${d}&playerPool=ALL&limit=2000`),
      fetch(`${_n}/sports/1/players?season=${d}`),
      fetch(`${_n}/stats?stats=season&group=fielding&season=${d}&playerPool=ALL&limit=4000`),
      fetch(`${_n}/stats?stats=season&group=hitting&season=${pd}&playerPool=ALL&limit=2000`).catch(()=>({ok:!1})),
      fetch(`${_n}/stats?stats=season&group=pitching&season=${pd}&playerPool=ALL&limit=2000`).catch(()=>({ok:!1})),
      fetch(`${_n}/stats?stats=sabermetrics&group=hitting&season=${d}&playerPool=ALL&limit=2000`).catch(()=>({ok:!1})),
      fetch(`${_n}/stats?stats=sabermetrics&group=pitching&season=${d}&playerPool=ALL&limit=2000`).catch(()=>({ok:!1}))
    ]);
    const[H, U, j, FL, PH, PP, SH, SP]=await Promise.all([
      h.ok?h.json():{stats:[]},
      p.ok?p.json():{stats:[]},
      w.ok?w.json():{people:[]},
      fl.ok?fl.json():{stats:[]},
      ph.ok?ph.json():{stats:[]},
      pp.ok?pp.json():{stats:[]},
      sh.ok?sh.json():{stats:[]},
      sp.ok?sp.json():{stats:[]}
    ]);
    const O=H?.stats?.[0]?.splits??[], J=U?.stats?.[0]?.splits??[], $=j?.people??[], FS=FL?.stats?.[0]?.splits??[], PO=PH?.stats?.[0]?.splits??[], PJ=PP?.stats?.[0]?.splits??[], SO=SH?.stats?.[0]?.splits??[], SJ=SP?.stats?.[0]?.splits??[];
    return {
      hitSplits:O, pitchSplits:J, directory:$, fieldSplits:FS, prevHitSplits:PO, prevPitchSplits:PJ, saberHitSplits:SO, saberPitchSplits:SJ, prevSeason:pd
    }
  };
  const[A, marketRes]=await Promise.all([
    (async ()=> {
      let res=await B(f);
      let currentDir=f===y?res.directory:null;
      if(!o&&res.hitSplits.length<40&&f>2020) {
        currentDir=res.directory;
        f=f-1;
        res=await B(f);
      } else if(f<y) {
        try {
          const curRes=await fetch(`${_n}/sports/1/players?season=${y}`);
          if(curRes.ok) {
            const curJson=await curRes.json().catch(()=>({people:[]}));
            currentDir=curJson?.people??[];
          }
        } catch {}
      }
      res.currentYearDirectory=Array.isArray(currentDir)?currentDir:[];
      return res;
    })(),
    fetchLiveMarketData(!1, fpApiKey || loadFpApiKey()).catch(()=>null)
  ]);
  const marketData=marketRes?.marketData!==void 0?marketRes.marketData:marketRes;
  const marketWarning=marketRes?.apiError||null;
  const _=new Map;
  for(const d of A.directory) {
    if(!d.id||!d.fullName)continue;
    const h=d.currentTeam?.id?T.get(d.currentTeam.id):void 0, p=d.primaryPosition?.abbreviation, w=p==="P"||d.primaryPosition?.type==="Pitcher", H=w?"SP":Hh(p);
    _.set(d.id, {
      id:d.id, mlbId:d.id, name:d.fullName, proTeam:h?.abbr||"FA", proTeamName:h?.name||d.currentTeam?.name||"Free Agent", positions:[H], age:d.currentAge, batsThrows:d.batSide?.code&&d.pitchHand?.code?`${d.batSide.code}/${d.pitchHand.code}`:void 0, isPitcher:w, isHitter:!w||p==="TWP", isTWP:p==="TWP", stats:{}, recentStats:{}, volume:{ab:0,pa:0,ip:0,gs:0,gp:0}
    })
  }
  for(const d of A.hitSplits) {
    const h=d.player?.id, p=d.player?.fullName;
    if(!h||!p||!d.stat)continue;
    const w=Te(d.stat.atBats), H=Te(d.stat.plateAppearances), U=d.position?.abbreviation;
    if(U==="P"&&H<20)continue;
    const j=d.team?.id?T.get(d.team.id):void 0, O=_.get(h), J=Hh(U), $= {
      R:Te(d.stat.runs), H:Te(d.stat.hits), HR:Te(d.stat.homeRuns), RBI:Te(d.stat.rbi), SB:Te(d.stat.stolenBases), BB:Te(d.stat.baseOnBalls), AVG:Te(d.stat.avg), OBP:Te(d.stat.obp), SLG:Te(d.stat.slg), OPS:Te(d.stat.ops)
    };
    if(O) {
      if(O.proTeam=j?.abbr||O.proTeam, O.proTeamName=j?.name||d.team?.name||O.proTeamName, O.isHitter=!0, U&&U!=="P") {
        const k=new Set(O.positions.filter(ue=>ue!=="Util"||J==="Util"));
        k.add(J), O.positions=Array.from(k)
      }
      O.age=Te(d.stat.age)||O.age, O.stats= {
        ...O.stats, ...$
      }, O.volume.ab=w, O.volume.pa=H, O.volume.hitGp=Te(d.stat.gamesPlayed), O.volume.gp=Math.max(O.volume.gp, Te(d.stat.gamesPlayed))
    }else _.set(h, {
      id:h, name:p, proTeam:j?.abbr||"MLB", proTeamName:j?.name||d.team?.name||"MLB", positions:[J], age:Te(d.stat.age)||void 0, isPitcher:!1, isHitter:!0, stats:$, recentStats:{}, volume:{ab:w,pa:H,ip:0,gs:0,gp:Te(d.stat.gamesPlayed)}
    })
  }
  for(const d of A.pitchSplits) {
    const h=d.player?.id, p=d.player?.fullName;
    if(!h||!p||!d.stat)continue;
    const w=$h(d.stat.inningsPitched), H=Te(d.stat.gamesStarted), U=Te(d.stat.gamesPlayed), j=d.position?.abbreviation;
    if(j&&j!=="P"&&j!=="TWP"&&w<5)continue;
    const O=Te(d.stat.saves), J=Te(d.stat.holds), $=Te(d.stat.era), k=Te(d.stat.whip), ue=H>=3||H>0&&H/Math.max(1, U)>=.4, G=ue?"SP":"RP", z= {
      W:Te(d.stat.wins), QS:ue?Ih(H, w, $):0, SV:O, HLD:J, SVH:O+J, K:Te(d.stat.strikeOuts), ERA:$, WHIP:k
    }, X=d.team?.id?T.get(d.team.id):void 0, ee=_.get(h);
    if(ee) {
      ee.proTeam=X?.abbr||ee.proTeam, ee.proTeamName=X?.name||d.team?.name||ee.proTeamName, ee.isPitcher=!0;
      const he=ee.positions.filter(be=>be!=="SP"&&be!=="RP"&&be!=="P"), pPos=[];
      H>=3&&pPos.push("SP");
      (U-H)>=5&&pPos.push("RP");
      pPos.length===0&&pPos.push(G);
      ee.positions=ee.isHitter&&ee.volume.pa>=40?Array.from(new Set([...he, ...pPos])):pPos, ee.age=Te(d.stat.age)||ee.age, ee.stats= {
        ...ee.stats, ...z
      }, ee.volume.ip=Number(w.toFixed(1)), ee.volume.gs=H, ee.volume.pitchGp=U, ee.volume.gp=Math.max(ee.volume.gp, U)
    }else _.set(h, {
      id:h, name:p, proTeam:X?.abbr||"MLB", proTeamName:X?.name||d.team?.name||"MLB", positions:[G], age:Te(d.stat.age)||void 0, isPitcher:!0, isHitter:!1, stats:z, recentStats:{}, volume:{ab:0,pa:0,ip:Number(w.toFixed(1)),gs:H,gp:U}
    })
  }
  const fMap=new Map;
  for(const d of A.fieldSplits??[]) {
    const h=d.player?.id, pos=Hh(d.position?.abbreviation);
    if(!h||!pos||pos==="P"||pos==="Util")continue;
    const gs=Te(d.stat?.gamesStarted??d.stat?.gs), gp=Te(d.stat?.games??d.stat?.gamesPlayed);
    if(!fMap.has(h))fMap.set(h, new Map);
    const pm=fMap.get(h), cur=pm.get(pos)|| {
      gs:0, gp:0
    };
    cur.gs+=gs;
    cur.gp+=gp;
    pm.set(pos, cur)
  }
  for(const[h, pm]of fMap.entries()) {
    const pl=_.get(h);
    if(!pl)continue;
    const elig=[];
    for(const[pos, cnt]of pm.entries())(cnt.gs>=5||cnt.gp>=10)&&elig.push(pos);
    if(elig.length>0) {
      const keepP=pl.positions.filter(x=>x==="SP"||x==="RP");
      const base=pl.positions.filter(x=>x!=="Util"&&x!=="SP"&&x!=="RP"&&x!=="P");
      pl.positions=Array.from(new Set([...base, ...elig, ...keepP]))
    }
  }
  // Always overlay current-year (e.g. 2027) MLB 40-man roster directory AFTER prior-season splits so offseason international signings (e.g. Teruaki Sato), trades, team changes & new 40-man rookies are preserved!
  for(const d of A.currentYearDirectory??[]) {
    if(!d.id||!d.fullName)continue;
    const h=d.currentTeam?.id?T.get(d.currentTeam.id):void 0, p=d.primaryPosition?.abbreviation, w=p==="P"||d.primaryPosition?.type==="Pitcher", H=w?"SP":Hh(p);
    const existing=_.get(d.id);
    if(existing) {
      if(h?.abbr) {
        existing.proTeam=h.abbr;
        existing.proTeamName=h.name||d.currentTeam?.name||existing.proTeamName;
      }
      if(d.currentAge)existing.age=d.currentAge;
      if(p==="TWP")existing.isTWP=!0;
    } else {
      _.set(d.id, {
        id:d.id, mlbId:d.id, name:d.fullName, proTeam:h?.abbr||"FA", proTeamName:h?.name||d.currentTeam?.name||"Free Agent", positions:[H], age:d.currentAge, batsThrows:d.batSide?.code&&d.pitchHand?.code?`${d.batSide.code}/${d.pitchHand.code}`:void 0, isPitcher:w, isHitter:!w||p==="TWP", isTWP:p==="TWP", stats:{}, recentStats:{}, volume:{ab:0,pa:0,ip:0,gs:0,gp:0}
      });
    }
  }
  const g=Array.from(_.values()).sort((d, h)=> {
    const p=d.volume.pa+d.volume.ip*3;
    return h.volume.pa+h.volume.ip*3-p
  });
  for(const d of A.prevHitSplits??[]) {
    const h=d.player?.id;
    const pl=h?_.get(h):null;
    if(!pl||!d.stat)continue;
    const pa=Te(d.stat.plateAppearances), ab=Te(d.stat.atBats);
    if(pa<20)continue;
    pl.prevStats= {
      ...(pl.prevStats||{}), R:Te(d.stat.runs), H:Te(d.stat.hits), HR:Te(d.stat.homeRuns), RBI:Te(d.stat.rbi), SB:Te(d.stat.stolenBases), BB:Te(d.stat.baseOnBalls), AVG:Te(d.stat.avg), OBP:Te(d.stat.obp), SLG:Te(d.stat.slg), OPS:Te(d.stat.ops)
    };
    pl.prevVolume= {
      ...(pl.prevVolume||{pa:0,ab:0,ip:0,gs:0,gp:0}), pa, ab
    }
  }
  for(const d of A.prevPitchSplits??[]) {
    const h=d.player?.id;
    const pl=h?_.get(h):null;
    if(!pl||!d.stat)continue;
    const ip=$h(d.stat.inningsPitched), gs=Te(d.stat.gamesStarted), gp=Te(d.stat.gamesPlayed);
    if(ip<5)continue;
    const era=Te(d.stat.era), whip=Te(d.stat.whip), sv=Te(d.stat.saves), hld=Te(d.stat.holds);
    pl.prevStats= {
      ...(pl.prevStats||{}), W:Te(d.stat.wins), SV:sv, HLD:hld, SVH:sv+hld, K:Te(d.stat.strikeOuts), ERA:era, WHIP:whip
    };
    pl.prevVolume= {
      ...(pl.prevVolume||{pa:0,ab:0,ip:0,gs:0,gp:0}), ip:Number(ip.toFixed(1)), gs, gp
    }
  }
  for(const d of A.saberHitSplits??[]) {
    const h=d.player?.id, pl=h?_.get(h):null;
    if(!pl||!d.stat)continue;
    pl.liveSabermetrics= {
      ...(pl.liveSabermetrics||{}),
      fromMlb:!0,
      ...(d.stat.woba?{woba:Number(d.stat.woba)}:{}),
      ...(d.stat.wRcPlus?{wrcPlus:Math.round(Number(d.stat.wRcPlus))}:{}),
      ...(d.stat.iso?{iso:Number(d.stat.iso)}:{})
    };
  }
  for(const d of A.saberPitchSplits??[]) {
    const h=d.player?.id, pl=h?_.get(h):null;
    if(!pl||!d.stat)continue;
    pl.liveSabermetrics= {
      ...(pl.liveSabermetrics||{}),
      fromMlb:!0,
      ...(d.stat.fip?{fip:Number(d.stat.fip)}:{})
    };
  }
  const hasSaber=(A.saberHitSplits?.length||0)+(A.saberPitchSplits?.length||0)>0;
  const isFpApi=marketData?.sourceMode==="fantasypros-api";
  const ecrCount=marketData?.ecr?Object.keys(marketData.ecr).filter(k=>!k.startsWith("mlbam:")).length:0;
  const adpCount=marketData?.adp?Object.keys(marketData.adp).filter(k=>!k.startsWith("mlbam:")).length:0;
  const dynCount=marketData?.dynastyEcr?Object.keys(marketData.dynastyEcr).filter(k=>!k.startsWith("mlbam:")).length:0;
  const fgCount=marketData?.fangraphs?Object.keys(marketData.fangraphs).length:0;
  const fpProjCount=marketData?.fpProjections?Object.keys(marketData.fpProjections).length:0;
  const sources=[
    `MLB ${f} Stats`,
    ecrCount>0?(isFpApi?`FantasyPros API v2 (${ecrCount})`:`FantasyPros Live ECR (${ecrCount})`):"Live MLB Model (No Live ECR)",
    adpCount>0?"FantasyPros Live ADP":null,
    dynCount>0?"FantasyPros Dynasty":null,
    fpProjCount>0?"FantasyPros Projections":(fgCount>0?`FanGraphs ${marketData.fgSystem||"Live"} Proj`:null),
    hasSaber?"MLB Live Sabermetrics":"Statcast Expected Model",
    A.prevHitSplits?.length?`MLB ${A.prevSeason} Multi-Yr`:null,
    A.fieldSplits?.length?"MLB Fielding (Yahoo Pos)":null,
    "Prospects Pipeline"
  ].filter(Boolean);
  return {
    appVersion:APP_VERSION, season:f, fetchedAt:new Date().toISOString(), sources, players:g, marketData:marketData||null, marketWarning
  }
}
async function Sp(o, y, f) {
  const[r, S]=await Promise.all([fetch(`${_n}/stats?stats=byDateRange&group=hitting&season=${o}&startDate=${y}&endDate=${f}&playerPool=ALL&limit=1500`), fetch(`${_n}/stats?stats=byDateRange&group=pitching&season=${o}&startDate=${y}&endDate=${f}&playerPool=ALL&limit=1500`)]), [T, B]=await Promise.all([r.ok?r.json():{stats:[]}, S.ok?S.json():{stats:[]}]), A=new Map;
  for(const _ of T?.stats?.[0]?.splits??[]) {
    const g=_.player?.id;
    if(!g||!_.stat)continue;
    const d=Te(_.stat.atBats), h=A.get(g)?? {
      stats:{}, ab:0, ip:0
    };
    h.ab=d, h.stats= {
      ...h.stats, R:Te(_.stat.runs), H:Te(_.stat.hits), HR:Te(_.stat.homeRuns), RBI:Te(_.stat.rbi), SB:Te(_.stat.stolenBases), BB:Te(_.stat.baseOnBalls), AVG:Te(_.stat.avg), OBP:Te(_.stat.obp), SLG:Te(_.stat.slg), OPS:Te(_.stat.ops)
    }, A.set(g, h)
  }
  for(const _ of B?.stats?.[0]?.splits??[]) {
    const g=_.player?.id;
    if(!g||!_.stat)continue;
    const d=$h(_.stat.inningsPitched), h=Te(_.stat.gamesStarted), p=Te(_.stat.era), w=Te(_.stat.saves), H=Te(_.stat.holds), U=A.get(g)?? {
      stats:{}, ab:0, ip:0
    };
    U.ip=d, U.stats= {
      ...U.stats, W:Te(_.stat.wins), QS:h>0?Ih(h, d, p):0, SV:w, HLD:H, SVH:w+H, K:Te(_.stat.strikeOuts), ERA:p, WHIP:Te(_.stat.whip)
    }, A.set(g, U), A.set(TWO_WAY_PITCHER_ID_OFFSET+g, { stats:pickKeys(U.stats, PITCHING_STAT_KEYS), ab:0, ip:d })
  }
  return A
}
function mu(o) {
  return o.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+(jr\.?|sr\.?|ii|iii|iv)\b/gi, "").replace(/[^a-z0-9\s]/gi, " ").replace(/\s+/g, " ").trim().toLowerCase()
}
function jp(o) {
  let y=o.trim();
  if(/^[A-Za-zÀ-ÿ'\-]+,\s*[A-Za-zÀ-ÿ'\-.]+$/.test(y)) {
    const[f, r]=y.split(",").map(S=>S.trim());
    y=`${r} ${f}`
  }
  return y=y.replace(/\s*\([^)]*\)\s*/g, " "), y=y.replace(/\s+[A-Za-z]{2,3}\s*[-–]\s*[A-Z0-9,/]+.*$/i, ""), y=y.replace(/\b(DTD|IL10|IL15|IL60|IL|NA|BN|Util|SP|RP|OF|SS|2B|3B|1B|C|DH)\b.*$/g, ""), y.trim()
}
function Np(o, y) {
  const f=o.length, r=y.length;
  if(f===0)return r;
  if(r===0)return f;
  const S=Array.from({length:r+1}, (T, B)=>B);
  for(let T=1; T<=f; T++) {
    let B=S[0];
    S[0]=T;
    for(let A=1; A<=r; A++) {
      const _=S[A], g=o[T-1]===y[A-1]?0:1;
      S[A]=Math.min(S[A]+1, S[A-1]+1, B+g), B=_
    }
  }
  return S[r]
}
function detectTwoWayRoleHint(rawText, slotHint) {
  const s = `${rawText || ""} ${slotHint || ""}`;
  if (/\(\s*(?:pitcher|sp|rp|p)\s*\)/i.test(s)) return "pitcher";
  if (/\(\s*(?:batter|hitter|dh|util|of|1b|2b|3b|ss|c)\s*\)/i.test(s)) return "batter";
  if (/(?:^|[\s,\-/|])(?:SP|RP|P)(?:[\s,\-/|]|$)/i.test(String(slotHint || ""))) return "pitcher";
  if (/(?:^|[\s,\-/|])(?:Util|DH|OF|LF|CF|RF|1B|2B|3B|SS|C)(?:[\s,\-/|]|$)/i.test(String(slotHint || ""))) return "batter";
  if (/\b(?:pitcher)\b/i.test(rawText || "") || /[-–]\s*(?:SP|RP|P)\b/i.test(rawText || "")) return "pitcher";
  if (/\b(?:batter|hitter)\b/i.test(rawText || "") || /[-–]\s*(?:Util|DH|OF|1B|2B|3B|SS|C)\b/i.test(rawText || "")) return "batter";
  return null;
}
function Ri(o, y, slotHint) {
  const roleHint = detectTwoWayRoleHint(o, slotHint);
  const rawNorm = mu(o);
  for (const T of y) {
    if (mu(T.name) === rawNorm) return { player: T, confidence: 100 };
  }
  const f = jp(o), r = mu(f);
  if (r.length < 4) return null;
  const roleBonus = (T) => {
    if (!T.twoWayRole) return 0;
    if (roleHint === "pitcher") return T.twoWayRole === "pitcher" ? 4 : -6;
    if (roleHint === "batter") return T.twoWayRole === "batter" ? 4 : -6;
    return T.twoWayRole === "batter" ? 2 : -2;
  };
  let S = null;
  const consider = (T, baseConf) => {
    const score = baseConf + roleBonus(T);
    if (!S || score > S._rankScore) S = { player: T, confidence: Math.min(100, baseConf), _rankScore: score };
  };
  for (const T of y) {
    const B = mu(stripTwoWaySuffix(T.name));
    if (B === r) {
      consider(T, 99);
      continue;
    }
    if (r.length >= 6 && r.includes(B) && B.includes(" ")) {
      consider(T, 94);
      continue;
    }
    const A = B.split(" "), _ = r.split(" ");
    if (A.length >= 2 && _.length >= 2) {
      const g = A[A.length - 1] === _[_.length - 1], d = A[0][0] === _[0][0];
      if (g && d && _[0].length <= 2) {
        consider(T, 88);
        continue;
      }
    }
    if (Math.abs(B.length - r.length) <= 3) {
      const g = Np(B, r), d = Math.max(B.length, r.length), h = 1 - g / d;
      if (h >= .78) {
        consider(T, Math.round(h * 96));
      }
    }
  }
  return S && S.confidence >= 76 ? { player: S.player, confidence: S.confidence } : null;
}
function Tp(o, y) {
  const f = o.split(/\r?\n/).map(T => T.trim()).filter(T => T.length >= 4);
  const r = y.map(T => ({ p: T, norm: mu(stripTwoWaySuffix(T.name)), fullNorm: mu(T.name) })).filter(T => T.norm.includes(" "));
  const S = new Map;
  for (const T of f) {
    const B = mu(T);
    if (B.length < 4) continue;
    const roleHint = detectTwoWayRoleHint(T);
    let A = !1;
    const matchedGroups = new Map;
    for (const g of r) {
      if (g.fullNorm.length >= 6 && B.includes(g.fullNorm)) {
        const d = S.get(g.p.id);
        (!d || 99 > d.confidence) && S.set(g.p.id, { rawLine: T, player: g.p, confidence: 99 });
        A = !0;
      } else if (g.norm.length >= 6 && B.includes(g.norm)) {
        if (!matchedGroups.has(g.norm)) matchedGroups.set(g.norm, []);
        matchedGroups.get(g.norm).push(g.p);
      }
    }
    if (!A && matchedGroups.size > 0) {
      for (const candidates of matchedGroups.values()) {
        let pick = candidates[0];
        if (candidates.length > 1) {
          pick = candidates.find(c => c.twoWayRole === (roleHint || "batter")) || candidates[0];
        }
        const d = S.get(pick.id);
        (!d || 98 > d.confidence) && S.set(pick.id, { rawLine: T, player: pick, confidence: 98 });
        A = !0;
      }
    }
    if (A) continue;
    const _ = Ri(T, y);
    if (_ && _.confidence >= 80) {
      const g = S.get(_.player.id);
      (!g || _.confidence > g.confidence) && S.set(_.player.id, { rawLine: T, player: _.player, confidence: _.confidence });
    }
  }
  return Array.from(S.values());
}
function Mp(o) {
  const y=new Set(o), f=eo.filter(r=>y.has(r.key));
  return f.length>0?f:eo.slice(0, 12)
}
function ya(o, y) {
  return o===void 0||Number.isNaN(o)?"—":y.decimals!==void 0?(y.key==="AVG"||y.key==="OBP"||y.key==="SLG"||y.key==="OPS")&&o>0&&o<1?o.toFixed(y.decimals).replace(/^0/, ""):o.toFixed(y.decimals):String(Math.round(o))
}
function Bi(o, y, f) {
  return Math.max(y, Math.min(f, o))
}
function Fh(o) {
  if(o.length===0)return {
    mean:0, std:1
  };
  const y=o.reduce((r, S)=>r+S, 0)/o.length, f=o.reduce((r, S)=>r+(S-y)**2, 0)/Math.max(1, o.length);
  return {
    mean:y, std:Math.sqrt(f)||1
  }
}
function zp(o, y) {
  const f=o.filter(g=>g.isHitter&&g.volume.pa>=80).sort((g, d)=>d.volume.pa-g.volume.pa).slice(0, 220), r=o.filter(g=>g.isPitcher&&g.positions.includes("SP")&&g.volume.ip>=30).sort((g, d)=>d.volume.ip-g.volume.ip).slice(0, 120), S=o.filter(g=>g.isPitcher&&!g.positions.includes("SP")&&g.volume.ip>=15).sort((g, d)=>(d.stats.SV??0)*3+d.volume.ip-((g.stats.SV??0)*3+g.volume.ip)).slice(0, 90), T=[...r, ...S], B=new Map;
  for(const g of y) {
    let d;
    g.group==="batting"?d=f:g.key==="QS"||g.key==="W"?d=r:g.key==="SV"||g.key==="HLD"||g.key==="SVH"?d=S:d=T;
    const h=d.map(p=>p.stats[g.key]).filter(p=>p!==void 0&&(!g.isRate||p>0));
    B.set(g.key, Fh(h))
  }
  const A=[];
  for(const g of o) {
    const d=g.isPitcher&&!g.positions.includes("SP")&&!g.isHitter, h=g.isPitcher&&g.positions.includes("SP")&&!g.positions.includes("RP")&&!g.isHitter, p={};
    let w=0, H=0;
    for(const $ of y) {
      if($.group==="batting"&&(!g.isHitter||g.volume.pa<10)||$.group==="pitching"&&(!g.isPitcher||g.volume.ip<3)||($.key==="QS"||$.key==="W")&&d||($.key==="SV"||$.key==="HLD"||$.key==="SVH")&&h)continue;
      const k=g.stats[$.key];
      if(k===void 0||$.isRate&&k<=0)continue;
      const ue=B.get($.key);
      if(!ue)continue;
      let G=(k-ue.mean)/ue.std;
      $.higherIsBetter||(G=-G), $.isRate&&($.group==="batting"?G*=Bi(g.volume.ab/480, .25, 1.15):G*=Bi(g.volume.ip/120, .25, 1.25)), G=Bi(G, -2.8, 3.6), p[$.key]=Number(G.toFixed(2)), w+=G, H+=1
    }
    const U=H>0?w/Math.sqrt(H)*2.15:-2.2, j=g.recentStats?.OPS, O=g.recentStats?.ERA, J=!!(j&&j>=.88&&(!g.stats.OPS||j>g.stats.OPS+.08)||O!==void 0&&O>0&&O<=2.35&&(!g.stats.ERA||O<g.stats.ERA-.5));
    A.push({id:g.id,totalZ:Number(w.toFixed(2)),normZ:U,categoryZ:p,isHot:J})
  }
  A.sort((g, d)=>d.normZ-g.normZ);
  const _=new Map;
  return A.forEach((g, d)=> {
    const rawP=Math.round(Bi(54+g.normZ*7.2, 10, 99));
    const plObj=o.find(x=>x.id===g.id);
    const expSc=plObj?.grades?.expectedScore??rawP;
    const h=plObj?.ecrScore?Math.round(Bi(rawP*.44+plObj.ecrScore*.30+expSc*.14+(plObj.dynastyScore||50)*.12+(plObj.scarcityBonus||0)*1.05, 10, 99)):rawP;
    _.set(g.id, {
      playerId:g.id, compositeScore:h, projOnlyScore:rawP, expectedScore:expSc, totalZ:g.totalZ, categoryZ:g.categoryZ, tier:h>=86?"Elite":h>=73?"Core":h>=58?"Solid":h>=42?"Depth":"Stream", impliedRank:d+1, isHot:g.isHot
    })
  }), _
}
function normalizeMarketKey(name, roleHint) {
  const raw = String(name || "").trim();
  const explicitPitcher = /\(\s*(?:pitcher|sp|rp|p)\s*\)/i.test(raw);
  const explicitBatter = /\(\s*(?:batter|hitter|dh|util)\s*\)/i.test(raw);
  const base = mu(stripTwoWaySuffix(raw));
  if (!base) return "";
  if (explicitPitcher || roleHint === "pitcher") return `${base} (pitcher)`;
  if (explicitBatter || roleHint === "batter") return `${base} (batter)`;
  return base;
}
function lookupMarketEntry(map, player) {
  if (!map || !player) return null;
  const base = mu(stripTwoWaySuffix(player.baseName || player.name));
  if (player.twoWayRole === "pitcher") {
    if (map[`${base} (pitcher)`]) return map[`${base} (pitcher)`];
  } else if (player.twoWayRole === "batter") {
    if (map[`${base} (batter)`]) return map[`${base} (batter)`];
    if (map[base]) return map[base];
  } else {
    if (map[base]) return map[base];
    if (map[mu(player.name)]) return map[mu(player.name)];
  }
  const mlbId = getMlbPlayerId(player);
  const roleKey = player.twoWayRole || (player.isPitcher && !player.isHitter ? "pitcher" : "batter");
  if (mlbId > 0 && mlbId < 900000) {
    if (player.twoWayRole && map[`mlbam:${mlbId}:${roleKey}`]) return map[`mlbam:${mlbId}:${roleKey}`];
    if (!player.twoWayRole && map[`mlbam:${mlbId}`]) return map[`mlbam:${mlbId}`];
  }
  return null;
}
function extractBalancedJsonObject(text, marker) {
  const idx = text.indexOf(marker);
  if (idx === -1) return null;
  const start = text.indexOf("{", idx + marker.length);
  if (start === -1) return null;
  let depth = 0, inStr = !1, esc = !1;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = !1;
      else if (ch === "\\") esc = !0;
      else if (ch === '"') inStr = !1;
    } else {
      if (ch === '"') inStr = !0;
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try { return JSON.parse(text.slice(start, i + 1)); } catch { return null; }
        }
      }
    }
  }
  return null;
}
function extractPlayersList(payload) {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.players)) return payload.players;
  if (payload.players && typeof payload.players === "object") return Object.values(payload.players);
  if (Array.isArray(payload.player)) return payload.player;
  if (Array.isArray(payload.rankings)) return payload.rankings;
  return [];
}
function parseYahooPosString(posStr) {
  if (!posStr) return [];
  const valid = new Set(["C", "1B", "2B", "3B", "SS", "OF", "LF", "CF", "RF", "DH", "UTIL", "SP", "RP"]);
  const toks = String(posStr).toUpperCase().split(/[^A-Z0-9]+/).filter(x => valid.has(x))
    .map(x => (x === "LF" || x === "CF" || x === "RF") ? "OF" : (x === "DH" || x === "UTIL") ? "Util" : x);
  return Array.from(new Set(toks));
}
function parseFantasyProsPlayersArray(players, opts = {}) {
  const list = extractPlayersList(players);
  const ecr = {}, adp = {}, yahooPos = {};
  const isAdpRankingSet = !!opts.isAdpSet;
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const rawName = String(item.player_name || item.name || [item.first_name, item.last_name].filter(Boolean).join(" ") || "").trim();
    const rawPos = Array.isArray(item.positions) ? item.positions.join(",") : (item.player_positions || item.position_id || item.pos_rank || "");
    const posStr = String(rawPos).toUpperCase();
    const isOhtaniLike = /ohtani/i.test(rawName) || /\((?:batter|pitcher)\)/i.test(rawName);
    let roleHint = null;
    if (isOhtaniLike) {
      if (/\(pitcher\)/i.test(rawName) || (/\b(SP|RP|P)\b/.test(posStr) && !/\b(DH|UTIL|OF|1B|2B|3B|SS|C)\b/.test(posStr))) roleHint = "pitcher";
      else if (/\(batter\)/i.test(rawName) || /\b(DH|UTIL|OF|1B|2B|3B|SS|C)\b/.test(posStr)) roleHint = "batter";
    }
    const key = normalizeMarketKey(rawName, roleHint);
    const mlbamId = Number(item.mlbam_id ?? item.mlbam ?? item.external_ids?.mlbam ?? item.external_ids?.MLBAM ?? item.mlb_id ?? 0);
    // Support both flat rank_ecr (from /players & /consensus-rankings) and nested rank.ECR.ALL (from /rankings)
    const nestedEcr = item.rank?.ECR?.ALL ?? item.rank?.ECR?.DRAFT?.ALL ?? (typeof item.rank?.ECR === "number" ? item.rank.ECR : NaN);
    const nestedAdp = item.rank?.ADP?.ALL;
    const ecrNum = Number(item.rank_ecr ?? item.ecr_rank ?? nestedEcr ?? (typeof item.ecr === "number" ? item.ecr : NaN) ?? (typeof item.rank === "number" ? item.rank : NaN));
    const avgNum = Number(item.rank_ave ?? item.rank?.ECR_AVG?.ALL);
    const minNum = Number(item.rank_min ?? item.rank?.ECR_MIN?.ALL);
    const maxNum = Number(item.rank_max ?? item.rank?.ECR_MAX?.ALL);
    const stdNum = Number(item.rank_std ?? item.std_dev ?? item.rank?.ECR_STD?.ALL);
    const posRankRaw = item.pos_rank ?? item.rank_ecr_pos ?? item.position_rank ?? null;

    if (rawName && key) {
      // Yahoo position eligibility directly from FantasyPros API (MLBPlayer.yahoo_positions / MLBRankingPlayer.player_yahoo_positions)
      const yPosRaw = item.player_yahoo_positions || item.yahoo_positions || "";
      const yPosArr = parseYahooPosString(yPosRaw);
      if (yPosArr.length > 0) {
        yahooPos[key] = yPosArr;
        if (mlbamId > 0) yahooPos[roleHint ? `mlbam:${mlbamId}:${roleHint}` : `mlbam:${mlbamId}`] = yPosArr;
      }

      if (isAdpRankingSet) {
        const adpVal = Number.isFinite(avgNum) && avgNum > 0 ? avgNum : ecrNum;
        if (Number.isFinite(adpVal) && adpVal > 0 && adpVal < 2000) {
          const adpEntry = { adp: Number(adpVal.toFixed(1)), adpRank: Number.isFinite(ecrNum) && ecrNum > 0 ? Math.round(ecrNum) : Math.round(adpVal) };
          if (!adp[key] || adpVal < adp[key].adp) adp[key] = adpEntry;
          if (mlbamId > 0) {
            const idKey = roleHint ? `mlbam:${mlbamId}:${roleHint}` : `mlbam:${mlbamId}`;
            if (!adp[idKey] || adpVal < adp[idKey].adp) adp[idKey] = adpEntry;
          }
        }
      } else if (Number.isFinite(ecrNum) && ecrNum > 0) {
        const entry = {
          name: rawName,
          team: String(item.player_team_id || item.team_id || "").trim() || null,
          ecr: Math.round(ecrNum),
          avg: Number.isFinite(avgNum) && avgNum > 0 ? Number(avgNum.toFixed(1)) : Math.round(ecrNum),
          min: Number.isFinite(minNum) && minNum > 0 ? Math.round(minNum) : null,
          max: Number.isFinite(maxNum) && maxNum > 0 ? Math.round(maxNum) : null,
          std: Number.isFinite(stdNum) && stdNum >= 0 ? Number(stdNum.toFixed(1)) : null,
          tier: Number.isFinite(Number(item.tier)) ? Number(item.tier) : null,
          posRank: posRankRaw ? String(posRankRaw) : null,
          positions: posStr || null
        };
        if (!ecr[key] || entry.ecr < ecr[key].ecr) ecr[key] = entry;
        if (mlbamId > 0) {
          const idKey = roleHint ? `mlbam:${mlbamId}:${roleHint}` : `mlbam:${mlbamId}`;
          if (!ecr[idKey] || entry.ecr < ecr[idKey].ecr) ecr[idKey] = entry;
        }
      }

      if (!isAdpRankingSet) {
        const adpVal = Number(item.rank_adp ?? item.adp ?? item.avg_adp ?? nestedAdp);
        if (Number.isFinite(adpVal) && adpVal > 0 && adpVal < 2000) {
          const adpEntry = { adp: Number(adpVal.toFixed(1)), adpRank: Math.round(adpVal) };
          if (!adp[key] || adpVal < adp[key].adp) adp[key] = adpEntry;
          if (mlbamId > 0) {
            const idKey = roleHint ? `mlbam:${mlbamId}:${roleHint}` : `mlbam:${mlbamId}`;
            if (!adp[idKey] || adpVal < adp[idKey].adp) adp[idKey] = adpEntry;
          }
        }
      }
    }
  }
  return { ecr, adp, yahooPos };
}
function parseFantasyProsMlbProjections(hitPayload, pitPayload) {
  const out = {};
  const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  for (const h of extractPlayersList(hitPayload)) {
    const pa = num(h.pa), ab = num(h.ab);
    if (pa < 10 && ab < 10) continue;
    const nm = mu(stripTwoWaySuffix(h.name || h.player_name || ""));
    if (!nm) continue;
    const effAb = Math.round(ab || pa * 0.88);
    const effPa = Math.round(pa || ab * 1.12);
    const avg = num(h.ave ?? h.avg);
    const obp = num(h.obp);
    const slg = num(h.slg);
    const ops = num(h.ops) || Number((obp + slg).toFixed(3));
    const rec = {
      group: "bat",
      system: "FantasyPros",
      stats: {
        R: Math.round(num(h.runs)),
        H: Math.round(num(h.hits)),
        HR: Math.round(num(h.hrs)),
        RBI: Math.round(num(h.rbi)),
        SB: Math.round(num(h.sb)),
        BB: Math.round(num(h.bb)),
        AVG: Number(avg.toFixed(3)),
        OBP: Number(obp.toFixed(3)),
        SLG: Number(slg.toFixed(3)),
        OPS: Number(ops.toFixed(3))
      },
      volume: { pa: effPa, ab: effAb, gp: Math.round(num(h.g) || Math.min(162, effPa / 4.15)) }
    };
    out[`batname:${nm}`] = rec;
  }
  for (const p of extractPlayersList(pitPayload)) {
    const ip = num(p.ip);
    if (ip < 5) continue;
    const nm = mu(stripTwoWaySuffix(p.name || p.player_name || ""));
    if (!nm) continue;
    const gs = Math.round(num(p.gs));
    const era = Number((num(p.era) || 4.10).toFixed(2));
    const sv = Math.round(num(p.sv));
    const hld = Math.round(num(p.hd ?? p.hld));
    const rec = {
      group: "pit",
      system: "FantasyPros",
      stats: {
        W: Math.round(num(p.w)),
        QS: p.qs !== void 0 && p.qs !== null && p.qs !== "" ? Math.round(num(p.qs)) : (gs > 0 ? Ih(gs, ip, era) : 0),
        SV: sv,
        HLD: hld,
        SVH: Math.round(num(p.svh)) || (sv + hld),
        K: Math.round(num(p.k)),
        ERA: era,
        WHIP: Number((num(p.whip) || 1.25).toFixed(2))
      },
      volume: { ip: Number(ip.toFixed(1)), gs, gp: Math.round(num(p.g) || (gs > 0 ? gs : ip * 0.95)) }
    };
    out[`pitname:${nm}`] = rec;
  }
  return out;
}
function parseFantasyProsEcrHtml(html) {
  if (!html || typeof html !== "string") return {};
  const data = extractBalancedJsonObject(html, "var ecrData =") || extractBalancedJsonObject(html, "ecrData =");
  return parseFantasyProsPlayersArray(data?.players).ecr;
}
const FP_API_KEY_STORAGE = "rosteriq_fp_api_key_v1";
const FP_API_PROXY_STORAGE = "rosteriq_fp_api_proxy_v1";
const FP_MARKET_CACHE_STORAGE = "rosteriq_fp_market_cache_v1";
function loadFpApiKey() {
  try { return (localStorage.getItem(FP_API_KEY_STORAGE) || "").trim(); } catch { return ""; }
}
function saveFpApiKey(key) {
  const clean = String(key || "").trim();
  try {
    if (clean) localStorage.setItem(FP_API_KEY_STORAGE, clean);
    else localStorage.removeItem(FP_API_KEY_STORAGE);
  } catch {}
  return clean;
}
function loadFpProxyUrl() {
  try { return (localStorage.getItem(FP_API_PROXY_STORAGE) || "").trim(); } catch { return ""; }
}
function saveFpProxyUrl(url) {
  const clean = String(url || "").trim().replace(/\/+$/, "");
  try {
    if (clean) localStorage.setItem(FP_API_PROXY_STORAGE, clean);
    else localStorage.removeItem(FP_API_PROXY_STORAGE);
  } catch {}
  return clean;
}
function loadFpMarketCache() {
  try {
    const raw = localStorage.getItem(FP_MARKET_CACHE_STORAGE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.ecr && Object.keys(parsed.ecr).length > 0 ? parsed : null;
  } catch { return null; }
}
function saveFpMarketCache(data) {
  try {
    if (data && data.ecr && Object.keys(data.ecr).length > 0) {
      localStorage.setItem(FP_MARKET_CACHE_STORAGE, JSON.stringify(data));
    } else {
      localStorage.removeItem(FP_MARKET_CACHE_STORAGE);
    }
  } catch {}
}
function buildFpRequestUrl(apiPath, proxyBase) {
  const direct = `https://api.fantasypros.com/public/v2/json${apiPath}`;
  const px = String(proxyBase || "").trim();
  if (!px) return direct;
  if (px.includes("{url}")) return px.replace("{url}", encodeURIComponent(direct));
  if (px.includes("?")) return `${px}${encodeURIComponent(direct)}`;
  return `${px.replace(/\/+$/, "")}/public/v2/json${apiPath}`;
}
async function fetchFantasyProsApiData(apiKey, seasonPref, proxyBase = "") {
  const key = String(apiKey || "").trim();
  if (!key) return { ok: !1, error: "Enter a FantasyPros API key first.", diagnostics: [] };
  const px = String(proxyBase || loadFpProxyUrl() || "").trim();
  const now = new Date();
  const baseYr = Number(seasonPref) || (now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear());
  const trySeasons = Array.from(new Set([baseYr, baseYr - 1].filter(y => y >= 2024)));
  const diagnostics = [];
  const apiFetchJson = async (apiPath) => {
    const url = buildFpRequestUrl(apiPath, px);
    const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ac ? setTimeout(() => ac.abort(), 14000) : null;
    try {
      const res = await fetch(url, {
        headers: { "x-api-key": key, "Accept": "application/json" },
        ...(ac ? { signal: ac.signal } : {})
      });
      if (timer) clearTimeout(timer);
      if (!res.ok) {
        let errDetail = "";
        try {
          const ej = await res.json();
          if (ej?.message) errDetail = ` (${ej.message})`;
        } catch {}
        diagnostics.push(`${apiPath} → HTTP ${res.status}${errDetail}`);
        return { ok: !1, status: res.status, authError: res.status === 401, forbidden: res.status === 403, errDetail };
      }
      const data = await res.json().catch(() => null);
      const listLen = extractPlayersList(data).length;
      diagnostics.push(`${apiPath} → 200 OK (${listLen})`);
      return { ok: !!data && listLen > 0, status: res.status, data, listLen };
    } catch (err) {
      if (timer) clearTimeout(timer);
      const msg = err?.message || "Network/CORS error";
      diagnostics.push(`${apiPath} → Blocked (${msg})`);
      return { ok: !1, networkError: !0, message: msg };
    }
  };

  // 1. Official GET /mlb/players (OpenAPI spec: ecr=included&show=pos_rank&external_ids=mlbam:yahoo)
  let playersRes = null, sawAuthErr = !1, sawNetErr = !1;
  for (const apiPath of [
    "/mlb/players?ecr=included&show=pos_rank&external_ids=mlbam:yahoo",
    "/mlb/players?ecr=included&show=pos_rank",
    "/mlb/players?ecr=included"
  ]) {
    const r = await apiFetchJson(apiPath);
    if (r.authError) { sawAuthErr = !0; break; }
    if (r.networkError) { sawNetErr = !0; break; }
    if (r.ok) { playersRes = r.data; break; }
  }

  // 2. Official GET /mlb/{season}/consensus-rankings using EXACT OpenAPI MLBRankingTypes enum:
  //    DRAFT (Overall ECR), ADP (Consensus ADP), DYN (Dynasty ECR) — position=ALL is REQUIRED!
  let overallData = null, adpData = null, dynData = null, multiRankData = null, hitProjData = null, pitProjData = null, seasonUsed = null;
  if (!sawAuthErr && !sawNetErr) {
    for (const yr of trySeasons) {
      for (const qs of ["?position=ALL&type=DRAFT", "?position=ALL&type=PRESEASON", "?position=ALL&type=ROS"]) {
        const r = await apiFetchJson(`/mlb/${yr}/consensus-rankings${qs}`);
        if (r.authError) { sawAuthErr = !0; break; }
        if (r.networkError) { sawNetErr = !0; break; }
        if (r.ok) { overallData = r.data; seasonUsed = yr; break; }
      }
      if (overallData || sawAuthErr || sawNetErr) break;
    }
    const targetYr = seasonUsed || trySeasons[0];
    if (!sawAuthErr && !sawNetErr) {
      // Fetch Official ADP, Dynasty (DYN), and Preseason Hitters/Pitchers Projections in parallel!
      const [adpR, dynR, hitPR, pitPR] = await Promise.all([
        apiFetchJson(`/mlb/${targetYr}/consensus-rankings?position=ALL&type=ADP`),
        apiFetchJson(`/mlb/${targetYr}/consensus-rankings?position=ALL&type=DYN`),
        apiFetchJson(`/mlb/${targetYr}/projections?type=preseason&position=H&site_eligibility=Y`),
        apiFetchJson(`/mlb/${targetYr}/projections?type=preseason&position=P&site_eligibility=Y`)
      ]);
      if (adpR.ok) adpData = adpR.data;
      if (dynR.ok) dynData = dynR.data;
      if (hitPR.ok) hitProjData = hitPR.data;
      if (pitPR.ok) pitProjData = pitPR.data;
      // Fallback to /mlb/{season}/rankings if consensus-rankings didn't return data
      if (!overallData) {
        const rkR = await apiFetchJson(`/mlb/${targetYr}/rankings?week=0&range=true&rankstats=true&site_eligibility=Y`);
        if (rkR.ok) { multiRankData = rkR.data; seasonUsed = targetYr; }
      }
    }
  }

  if (sawAuthErr) {
    return {
      ok: !1,
      diagnostics,
      error: "FantasyPros API rejected your key (HTTP 401 Unauthorized). Double-check your x-api-key."
    };
  }

  const fromPlayers = playersRes ? parseFantasyProsPlayersArray(playersRes) : { ecr: {}, adp: {}, yahooPos: {} };
  const fromMulti = multiRankData ? parseFantasyProsPlayersArray(multiRankData) : { ecr: {}, adp: {}, yahooPos: {} };
  const fromConsensus = overallData ? parseFantasyProsPlayersArray(overallData) : { ecr: {}, adp: {}, yahooPos: {} };
  const fromAdp = adpData ? parseFantasyProsPlayersArray(adpData, { isAdpSet: !0 }) : { adp: {} };
  const dynastyEcr = dynData ? parseFantasyProsPlayersArray(dynData).ecr : {};
  const fpProjections = (hitProjData || pitProjData) ? parseFantasyProsMlbProjections(hitProjData, pitProjData) : {};

  // Merge: consensus-rankings wins for ECR (min/max/avg/std + pos_rank), /consensus-rankings?type=ADP wins for ADP, /mlb/players fills MLBAM IDs & Yahoo positions
  const ecr = { ...fromPlayers.ecr, ...fromMulti.ecr, ...fromConsensus.ecr };
  const adp = { ...fromPlayers.adp, ...fromMulti.adp, ...fromConsensus.adp, ...fromAdp.adp };
  const fpYahooPos = { ...fromPlayers.yahooPos, ...fromConsensus.yahooPos };

  const ecrCount = Object.keys(ecr).filter(k => !k.startsWith("mlbam:")).length;
  const adpCount = Object.keys(adp).filter(k => !k.startsWith("mlbam:")).length;
  const dynCount = Object.keys(dynastyEcr).filter(k => !k.startsWith("mlbam:")).length;
  const projCount = Object.keys(fpProjections).length;

  if (ecrCount === 0 && adpCount === 0 && projCount === 0) {
    if (sawNetErr) {
      return {
        ok: !1,
        isCorsBlocked: !0,
        diagnostics,
        error: "Browser CORS blocked direct requests to api.fantasypros.com (FantasyPros's API is server-to-server and does not send browser CORS headers). Use the 1-minute GitHub Secret or Cloudflare Worker setup below to unlock automatic FantasyPros API sync!"
      };
    }
    return {
      ok: !1,
      diagnostics,
      error: `FantasyPros API responded, but returned 0 ranked MLB players (${diagnostics.slice(-2).join(" • ")}).`
    };
  }

  const marketData = {
    fetchedAt: new Date().toISOString(),
    sourceMode: "fantasypros-api",
    seasonUsed: seasonUsed || baseYr,
    fgSystem: null,
    ecr,
    adp,
    dynastyEcr,
    fpYahooPos,
    fpProjections,
    fangraphs: {}
  };
  saveFpMarketCache(marketData);
  return {
    ok: !0,
    seasonUsed: seasonUsed || baseYr,
    marketData,
    diagnostics,
    counts: { ecr: ecrCount, adp: adpCount, dynastyEcr: dynCount, projections: projCount }
  };
}
function cleanHtmlText(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}
function extractTableBodyAndHeaders(html) {
  if (!html || typeof html !== "string") return { headers: [], rows: [] };
  const tableMatch = html.match(/<table[^>]*id=["']data["'][^>]*>([\s\S]*?)<\/table>/i)
    || html.match(/<table[^>]*class=["'][^"']*table[^"']*["'][^>]*>([\s\S]*?)<\/table>/i)
    || html.match(/<table[^>]*>([\s\S]*?)<\/table>/i);
  const scope = tableMatch ? tableMatch[1] : html;
  const theadMatch = scope.match(/<thead[^>]*>([\s\S]*?)<\/thead>/i);
  let headers = [];
  if (theadMatch) {
    const headRows = Array.from(theadMatch[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi));
    const lastHeadRow = headRows[headRows.length - 1]?.[1] || "";
    headers = Array.from(lastHeadRow.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)).map(m => cleanHtmlText(m[1]).toUpperCase());
  }
  const tbodyMatch = scope.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
  const bodyHtml = tbodyMatch ? tbodyMatch[1] : scope;
  const rows = Array.from(bodyHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)).map(m => m[1]);
  return { headers, rows };
}
function extractPlayerNameFromTd(tdHtml, fallbackText) {
  const playerLink = tdHtml.match(/<a[^>]*href=["'][^"']*\/mlb\/players\/[^"']*["'][^>]*>([\s\S]*?)<\/a>/i)
    || tdHtml.match(/<a[^>]*class=["'][^"']*player-name[^"']*["'][^>]*>([\s\S]*?)<\/a>/i)
    || tdHtml.match(/<a[^>]*>([\s\S]*?)<\/a>/i);
  const raw = playerLink ? cleanHtmlText(playerLink[1]) : cleanHtmlText(fallbackText);
  return raw
    .replace(/\s*\([A-Z]{2,3}(?:\s*[-–][^)]*)?\)\s*$/i, "")
    .replace(/\s+[A-Z]{2,3}\s*$/i, "")
    .trim();
}
function parseFantasyProsAdpHtml(html) {
  if (!html || typeof html !== "string") return {};
  const out = {};
  const { headers, rows } = extractTableBodyAndHeaders(html);
  const hIdx = (names) => headers.findIndex(h => names.includes(h));
  const rankIdx = hIdx(["RANK", "RK", "#"]);
  const playerIdx = hIdx(["PLAYER", "PLAYER TEAM (POS)", "PLAYER (TEAM)"]);
  const posIdx = hIdx(["POS", "POSITION"]);
  const avgIdx = hIdx(["AVG", "AVG.", "ADP", "CONSENSUS"]);
  for (const rowHtml of rows) {
    const rawTds = Array.from(rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map(c => c[1]);
    if (rawTds.length < 3) continue;
    const cells = rawTds.map(cleanHtmlText);
    const pCol = playerIdx >= 0 ? playerIdx : rawTds.findIndex(td => /\/mlb\/players\/|player-name/i.test(td));
    if (pCol < 0 || !rawTds[pCol]) continue;
    const rCol = rankIdx >= 0 ? rankIdx : (pCol > 0 ? 0 : -1);
    const rankNum = rCol >= 0 ? Number(cells[rCol].replace(/[^0-9.]/g, "")) : NaN;
    const cleanName = extractPlayerNameFromTd(rawTds[pCol], cells[pCol]);
    if (!cleanName || cleanName.length < 3) continue;
    const posCell = posIdx >= 0 ? (cells[posIdx] || "") : cells[pCol];
    let adpVal = avgIdx >= 0 && cells[avgIdx] ? Number(cells[avgIdx].replace(/,/g, "")) : NaN;
    if (!Number.isFinite(adpVal) || adpVal <= 0 || adpVal >= 2000) {
      const numericVals = cells.slice(pCol + 1).map(v => Number(v.replace(/,/g, ""))).filter(n => Number.isFinite(n) && n > 0 && n < 2000);
      adpVal = numericVals.length > 0 ? numericVals[numericVals.length - 1] : rankNum;
    }
    if (!Number.isFinite(adpVal) || adpVal <= 0 || adpVal >= 2000) continue;
    let roleHint = null;
    if (/ohtani/i.test(cleanName) || /\((?:batter|pitcher)\)/i.test(cleanName)) {
      if (/\(pitcher\)/i.test(cleanName) || (/\b(SP|RP|P)\b/i.test(posCell) && !/\b(DH|UTIL|OF)\b/i.test(posCell))) roleHint = "pitcher";
      else roleHint = "batter";
    }
    const key = normalizeMarketKey(cleanName, roleHint);
    const effRank = Number.isFinite(rankNum) && rankNum > 0 ? Math.round(rankNum) : Math.round(adpVal);
    if (key && (!out[key] || adpVal < out[key].adp)) {
      out[key] = { adp: Number(adpVal.toFixed(1)), adpRank: effRank };
    }
  }
  return out;
}
function parseFantasyProsProjectionsHtml(hitHtml, pitHtml) {
  const out = {};
  const toNum = v => { const n = Number(String(v || "").replace(/,/g, "")); return Number.isFinite(n) ? n : 0; };
  if (hitHtml) {
    const { headers, rows } = extractTableBodyAndHeaders(hitHtml);
    const idxOf = (alts) => headers.findIndex(h => alts.includes(h));
    const iAb = idxOf(["AB"]), iR = idxOf(["R"]), iHr = idxOf(["HR"]), iRbi = idxOf(["RBI"]), iSb = idxOf(["SB"]);
    const iAvg = idxOf(["AVG", "BA"]), iObp = idxOf(["OBP"]), iH = idxOf(["H"]), iBb = idxOf(["BB"]);
    const iSlg = idxOf(["SLG"]), iOps = idxOf(["OPS"]), iPa = idxOf(["PA"]), iG = idxOf(["G", "GP"]);
    if (iAb >= 0 && iHr >= 0) {
      for (const rowHtml of rows) {
        const rawTds = Array.from(rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map(c => c[1]);
        if (rawTds.length < 6) continue;
        const cells = rawTds.map(cleanHtmlText);
        const name = extractPlayerNameFromTd(rawTds[0], cells[0]);
        const ab = Math.round(toNum(cells[iAb]));
        if (!name || ab < 10) continue;
        const bb = iBb >= 0 ? Math.round(toNum(cells[iBb])) : Math.round(ab * 0.09);
        const pa = iPa >= 0 && toNum(cells[iPa]) > 0 ? Math.round(toNum(cells[iPa])) : Math.round(ab + bb + ab * 0.015);
        const avg = iAvg >= 0 ? toNum(cells[iAvg]) : (iH >= 0 ? toNum(cells[iH]) / Math.max(1, ab) : 0.25);
        const obp = iObp >= 0 && toNum(cells[iObp]) > 0 ? toNum(cells[iObp]) : Number(((toNum(cells[iH]) + bb) / Math.max(1, pa)).toFixed(3));
        const slg = iSlg >= 0 && toNum(cells[iSlg]) > 0 ? toNum(cells[iSlg]) : Number((avg + 0.16).toFixed(3));
        const ops = iOps >= 0 && toNum(cells[iOps]) > 0 ? toNum(cells[iOps]) : Number((obp + slg).toFixed(3));
        const nm = mu(stripTwoWaySuffix(name));
        if (!nm) continue;
        out[`batname:${nm}`] = {
          group: "bat",
          system: "FantasyPros",
          stats: {
            R: iR >= 0 ? Math.round(toNum(cells[iR])) : 0,
            H: iH >= 0 ? Math.round(toNum(cells[iH])) : Math.round(ab * avg),
            HR: Math.round(toNum(cells[iHr])),
            RBI: iRbi >= 0 ? Math.round(toNum(cells[iRbi])) : 0,
            SB: iSb >= 0 ? Math.round(toNum(cells[iSb])) : 0,
            BB: bb,
            AVG: Number(avg.toFixed(3)),
            OBP: Number(obp.toFixed(3)),
            SLG: Number(slg.toFixed(3)),
            OPS: Number(ops.toFixed(3))
          },
          volume: { pa, ab, gp: iG >= 0 && toNum(cells[iG]) > 0 ? Math.round(toNum(cells[iG])) : Math.min(162, Math.round(pa / 4.15)) }
        };
      }
    }
  }
  if (pitHtml) {
    const { headers, rows } = extractTableBodyAndHeaders(pitHtml);
    const idxOf = (alts) => headers.findIndex(h => alts.includes(h));
    const iIp = idxOf(["IP"]), iK = idxOf(["K", "SO"]), iW = idxOf(["W"]), iSv = idxOf(["SV"]);
    const iEra = idxOf(["ERA"]), iWhip = idxOf(["WHIP"]), iGs = idxOf(["GS"]), iG = idxOf(["G", "GP"]);
    const iQs = idxOf(["QS"]), iHld = idxOf(["HLD", "HD"]);
    if (iIp >= 0 && iEra >= 0) {
      for (const rowHtml of rows) {
        const rawTds = Array.from(rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)).map(c => c[1]);
        if (rawTds.length < 6) continue;
        const cells = rawTds.map(cleanHtmlText);
        const name = extractPlayerNameFromTd(rawTds[0], cells[0]);
        const ip = toNum(cells[iIp]);
        if (!name || ip < 5) continue;
        const era = Number((toNum(cells[iEra]) || 4.10).toFixed(2));
        const whip = Number((iWhip >= 0 ? toNum(cells[iWhip]) || 1.25 : 1.25).toFixed(2));
        const gs = iGs >= 0 ? Math.round(toNum(cells[iGs])) : (ip >= 80 ? Math.round(ip / 5.7) : 0);
        const sv = iSv >= 0 ? Math.round(toNum(cells[iSv])) : 0;
        const hld = iHld >= 0 ? Math.round(toNum(cells[iHld])) : 0;
        const qs = iQs >= 0 && toNum(cells[iQs]) > 0 ? Math.round(toNum(cells[iQs])) : (gs > 0 ? Ih(gs, ip, era) : 0);
        const nm = mu(stripTwoWaySuffix(name));
        if (!nm) continue;
        out[`pitname:${nm}`] = {
          group: "pit",
          system: "FantasyPros",
          stats: {
            W: iW >= 0 ? Math.round(toNum(cells[iW])) : 0,
            QS: qs,
            SV: sv,
            HLD: hld,
            SVH: sv + hld,
            K: iK >= 0 ? Math.round(toNum(cells[iK])) : 0,
            ERA: era,
            WHIP: whip
          },
          volume: { ip: Number(ip.toFixed(1)), gs, gp: iG >= 0 && toNum(cells[iG]) > 0 ? Math.round(toNum(cells[iG])) : (gs > 0 ? gs : Math.round(ip * 0.95)) }
        };
      }
    }
  }
  return out;
}
function parseFanGraphsProjections(batArr, pitArr, systemName) {
  const out = {};
  for (const b of Array.isArray(batArr) ? batArr : []) {
    const pa = Number(b.PA || 0), ab = Number(b.AB || 0);
    if (pa < 10) continue;
    const rec = {
      group: "bat",
      system: systemName,
      stats: {
        R: Math.round(Number(b.R || 0)),
        H: Math.round(Number(b.H || 0)),
        HR: Math.round(Number(b.HR || 0)),
        RBI: Math.round(Number(b.RBI || 0)),
        SB: Math.round(Number(b.SB || 0)),
        BB: Math.round(Number(b.BB || 0)),
        AVG: Number(Number(b.AVG || 0).toFixed(3)),
        OBP: Number(Number(b.OBP || 0).toFixed(3)),
        SLG: Number(Number(b.SLG || 0).toFixed(3)),
        OPS: Number(Number(b.OPS || ((Number(b.OBP || 0) + Number(b.SLG || 0)))).toFixed(3))
      },
      volume: {
        pa: Math.round(pa),
        ab: Math.round(ab || pa * 0.88),
        gp: Math.round(Number(b.G || Math.min(162, pa / 4.15)))
      },
      saber: {
        ...(b.wOBA ? { woba: Number(Number(b.wOBA).toFixed(3)) } : {}),
        ...(b["wRC+"] ? { wrcPlus: Math.round(Number(b["wRC+"])) } : {}),
        ...(b.ISO ? { iso: Number(Number(b.ISO).toFixed(3)) } : {})
      }
    };
    const mlbId = Number(b.xMLBAMID || b.mlbamid || 0);
    if (mlbId > 0) out[`bat:${mlbId}`] = rec;
    const nm = mu(stripTwoWaySuffix(b.PlayerName || b.Name || ""));
    if (nm) out[`batname:${nm}`] = rec;
  }
  for (const p of Array.isArray(pitArr) ? pitArr : []) {
    const ip = Number(p.IP || 0);
    if (ip < 5) continue;
    const gs = Math.round(Number(p.GS || 0));
    const era = Number(Number(p.ERA || 4.10).toFixed(2));
    const sv = Math.round(Number(p.SV || 0));
    const hld = Math.round(Number(p.HLD || 0));
    const rec = {
      group: "pit",
      system: systemName,
      stats: {
        W: Math.round(Number(p.W || 0)),
        QS: p.QS !== void 0 ? Math.round(Number(p.QS)) : (gs > 0 ? Ih(gs, ip, era) : 0),
        SV: sv,
        HLD: hld,
        SVH: sv + hld,
        K: Math.round(Number(p.SO ?? p.K ?? 0)),
        ERA: era,
        WHIP: Number(Number(p.WHIP || 1.25).toFixed(2))
      },
      volume: {
        ip: Number(ip.toFixed(1)),
        gs,
        gp: Math.round(Number(p.G || (gs > 0 ? gs : ip * 0.95)))
      },
      saber: {
        ...(p.FIP ? { fip: Number(Number(p.FIP).toFixed(2)) } : {})
      }
    };
    const mlbId = Number(p.xMLBAMID || p.mlbamid || 0);
    if (mlbId > 0) out[`pit:${mlbId}`] = rec;
    const nm = mu(stripTwoWaySuffix(p.PlayerName || p.Name || ""));
    if (nm) out[`pitname:${nm}`] = rec;
  }
  return out;
}
function parseFantasyProsCsv(rawText) {
  const lines = String(rawText || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length === 0) return { ecr: {}, adp: {}, count: 0 };
  const sep = lines[0].includes("\t") ? "\t" : ",";
  const splitLine = (line) => {
    const out = [];
    let cur = "", q = !1;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (c === sep && !q) { out.push(cur.trim()); cur = ""; }
      else cur += c;
    }
    out.push(cur.trim());
    return out;
  };
  const header = splitLine(lines[0]).map(h => h.toLowerCase().replace(/[^a-z0-9.+ ]/g, "").trim());
  const hasHeader = header.some(h => h.includes("player") || h === "rk" || h === "rank" || h.includes("name") || h.includes("ecr"));
  const rkIdx = hasHeader ? header.findIndex(h => h === "rk" || h === "rank" || h === "ecr" || h.includes("rank")) : 0;
  const nameIdx = hasHeader ? header.findIndex(h => h.includes("player") || h === "name") : 1;
  const posIdx = hasHeader ? header.findIndex(h => h === "pos" || h.includes("position")) : -1;
  const minIdx = hasHeader ? header.findIndex(h => h === "best" || h === "min") : -1;
  const maxIdx = hasHeader ? header.findIndex(h => h === "worst" || h === "max") : -1;
  const avgIdx = hasHeader ? header.findIndex(h => h === "avg." || h === "avg") : -1;
  const adpIdx = hasHeader ? header.findIndex(h => h === "adp" || h.includes("consensus adp")) : -1;
  const rows = hasHeader ? lines.slice(1) : lines;
  const ecr = {}, adp = {};
  let count = 0;
  rows.forEach((line, idx) => {
    const cols = splitLine(line);
    const rkRaw = rkIdx >= 0 ? Number(String(cols[rkIdx] || "").replace(/[^0-9.]/g, "")) : idx + 1;
    const rawName = String(cols[nameIdx >= 0 ? nameIdx : (cols.length > 1 ? 1 : 0)] || "").trim();
    if (!rawName || !Number.isFinite(rkRaw) || rkRaw <= 0) return;
    const posStr = posIdx >= 0 ? String(cols[posIdx] || "") : "";
    let roleHint = null;
    if (/ohtani/i.test(rawName) || /\((?:batter|pitcher)\)/i.test(rawName)) {
      if (/\(pitcher\)/i.test(rawName) || (/\b(SP|RP|P)\b/i.test(posStr) && !/\b(DH|UTIL|OF)\b/i.test(posStr))) roleHint = "pitcher";
      else roleHint = "batter";
    }
    const key = normalizeMarketKey(rawName, roleHint);
    if (!key) return;
    const minVal = minIdx >= 0 ? Number(String(cols[minIdx] || "").replace(/[^0-9.]/g, "")) : NaN;
    const maxVal = maxIdx >= 0 ? Number(String(cols[maxIdx] || "").replace(/[^0-9.]/g, "")) : NaN;
    const avgVal = avgIdx >= 0 ? Number(String(cols[avgIdx] || "").replace(/[^0-9.]/g, "")) : NaN;
    ecr[key] = {
      ecr: Math.round(rkRaw),
      avg: Number.isFinite(avgVal) && avgVal > 0 ? Number(avgVal.toFixed(1)) : Math.round(rkRaw),
      min: Number.isFinite(minVal) && minVal > 0 ? Math.round(minVal) : null,
      max: Number.isFinite(maxVal) && maxVal > 0 ? Math.round(maxVal) : null,
      posRank: posStr || null
    };
    if (adpIdx >= 0) {
      const adpVal = Number(String(cols[adpIdx] || "").replace(/[^0-9.]/g, ""));
      if (Number.isFinite(adpVal) && adpVal > 0) adp[key] = { adp: Number(adpVal.toFixed(1)), adpRank: Math.round(rkRaw) };
    }
    count++;
  });
  return { ecr, adp, count, importedAt: new Date().toISOString() };
}
async function fetchTextWithProxyFallback(targetUrl, timeoutMs = 7000) {
  const urls = [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`,
    `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(targetUrl)}`,
    `https://corsproxy.io/?${encodeURIComponent(targetUrl)}`
  ];
  for (const u of urls) {
    try {
      const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ac ? setTimeout(() => ac.abort(), timeoutMs) : null;
      const res = await fetch(u, ac ? { signal: ac.signal } : void 0);
      if (timer) clearTimeout(timer);
      if (!res.ok) continue;
      const txt = await res.text();
      if (txt && txt.length > 200) return txt;
    } catch {}
  }
  return null;
}
async function fetchLiveMarketData(forceLive = !1, fpApiKey = "") {
  const key = String(fpApiKey || loadFpApiKey() || "").trim();
  const px = loadFpProxyUrl();
  // 1. Check same-origin daily refreshed snapshot FIRST (zero-CORS, instant on GitHub Pages — contains full 500+ FP ECR/ADP/Dynasty/Projections!)
  let repoSnap = null;
  if (!forceLive) {
    try {
      const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ac ? setTimeout(() => ac.abort(), 3500) : null;
      const res = await fetch(`./data/live-market.json?t=${Math.floor(Date.now() / 1800000)}`, ac ? { signal: ac.signal } : void 0);
      if (timer) clearTimeout(timer);
      if (res.ok) {
        const snap = await res.json().catch(() => null);
        const ageMs = snap?.fetchedAt ? Date.now() - Date.parse(snap.fetchedAt) : Infinity;
        if (snap && snap.ecr && Object.keys(snap.ecr).length >= 20 && ageMs < 48 * 3600 * 1000) {
          repoSnap = snap;
        }
      }
    } catch {}
  }
  // If daily GitHub Action snapshot is fresh AND user doesn't have a custom browser CORS proxy, use it immediately with zero browser CORS errors!
  if (repoSnap && !px) {
    return { marketData: repoSnap, apiError: null };
  }
  // 2. If user configured a FantasyPros API key (with proxy, or when repo snapshot is missing), try official FantasyPros Public API v2
  let apiSnap = null, apiError = null;
  if (key && (px || !repoSnap)) {
    const apiRes = await fetchFantasyProsApiData(key, void 0, px).catch(() => null);
    if (apiRes?.ok && apiRes.marketData) apiSnap = apiRes.marketData;
    else if (apiRes?.error) apiError = apiRes.error;
  }
  if (apiSnap) {
    return {
      marketData: {
        ...repoSnap,
        ...apiSnap,
        ecr: { ...(repoSnap?.ecr || {}), ...(apiSnap.ecr || {}) },
        adp: { ...(repoSnap?.adp || {}), ...(apiSnap.adp || {}) },
        dynastyEcr: { ...(repoSnap?.dynastyEcr || {}), ...(apiSnap.dynastyEcr || {}) },
        fpYahooPos: { ...(repoSnap?.fpYahooPos || {}), ...(apiSnap.fpYahooPos || {}) },
        fpProjections: { ...(repoSnap?.fpProjections || {}), ...(apiSnap.fpProjections || {}) },
        fangraphs: repoSnap?.fangraphs || {},
        fgSystem: repoSnap?.fgSystem || null
      },
      apiError: null
    };
  }
  if (repoSnap) return { marketData: repoSnap, apiError: null };
  const cachedFp = loadFpMarketCache();
  if (cachedFp) return { marketData: cachedFp, apiError };
  // 2. Live browser-side fetch from FantasyPros + FanGraphs via CORS proxy failover
  const [ecrHtml, adpHtml, dynHtml, fgData] = await Promise.all([
    fetchTextWithProxyFallback("https://www.fantasypros.com/mlb/rankings/overall.php"),
    fetchTextWithProxyFallback("https://www.fantasypros.com/mlb/adp/overall.php"),
    fetchTextWithProxyFallback("https://www.fantasypros.com/mlb/rankings/dynasty-overall.php"),
    (async () => {
      for (const sys of ["atc", "steamer", "fangraphsdc"]) {
        const [batTxt, pitTxt] = await Promise.all([
          fetchTextWithProxyFallback(`https://www.fangraphs.com/api/projections?type=${sys}&stats=bat&pos=all&team=0&players=0&lg=all`, 6000),
          fetchTextWithProxyFallback(`https://www.fangraphs.com/api/projections?type=${sys}&stats=pit&pos=all&team=0&players=0&lg=all`, 6000)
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
    })()
  ]);
  const ecr = parseFantasyProsEcrHtml(ecrHtml);
  const adp = parseFantasyProsAdpHtml(adpHtml);
  const dynastyEcr = parseFantasyProsEcrHtml(dynHtml);
  const fangraphs = fgData?.data || {};
  const fgSystem = fgData?.system || null;
  if (Object.keys(ecr).length === 0 && Object.keys(adp).length === 0 && Object.keys(dynastyEcr).length === 0 && Object.keys(fangraphs).length === 0) {
    return { marketData: null, apiError };
  }
  return {
    marketData: {
      fetchedAt: new Date().toISOString(),
      sourceMode: "live-browser",
      fgSystem,
      ecr,
      adp,
      dynastyEcr,
      fangraphs
    },
    apiError
  };
}
const ROSTERIQ_ECR_2027 = {};
const POS_SCARCITY_BONUS= {
  C:8, SS:4.5, "2B":4, "3B":3.5, SP:3, RP:2, "1B":.5, OF:0, Util:-2.5
};
function getPlayerScarcity(p) {
  let best=-3, bestPos="Util";
  for(const pos of p.positions||[]) {
    let b=POS_SCARCITY_BONUS[pos]??0;
    if(pos==="RP"&&(p.proj2027?.stats?.SV??p.stats?.SV??0)<10)b=0;
    if(b>best) {
      best=b;
      bestPos=pos
    }
  }
  const label=best>=7?"High Scarcity (C)":best>=3.5?`Scarce (${bestPos})`:best>=2?`Premium (${bestPos})`:best>=0?"Deep":"Util-Only";
  return {
    bonus:best, pos:bestPos, label
  };
}
const ROSTERIQ_PROSPECTS=[
{
  id:900001, name:"Roman Anthony", proTeam:"BOS", pos:["OF"], age:22, fv:65, eta:2027, lvl:"MLB", h: {
    pa:590, ab:515, r:86, h:144, hr:24, rbi:82, sb:14, bb:68, avg:.280, obp:.366, slg:.490
  }
},
{
  id:900002, name:"Roki Sasaki", proTeam:"LAD", pos:["SP"], age:25, fv:65, eta:2027, lvl:"MLB", p: {
    ip:158, gs:27, gp:27, w:12, qs:16, sv:0, hld:0, k:188, era:3.18, whip:1.08
  }
},
{
  id:900003, name:"Dylan Crews", proTeam:"WSH", pos:["OF"], age:24, fv:65, eta:2027, lvl:"MLB", h: {
    pa:610, ab:545, r:84, h:149, hr:22, rbi:78, sb:24, bb:58, avg:.273, obp:.345, slg:.462
  }
},
{
  id:900004, name:"Walker Jenkins", proTeam:"MIN", pos:["OF"], age:21, fv:65, eta:2027, lvl:"AAA", h: {
    pa:460, ab:405, r:66, h:113, hr:19, rbi:66, sb:15, bb:48, avg:.279, obp:.356, slg:.482
  }
},
{
  id:900005, name:"Max Clark", proTeam:"DET", pos:["OF"], age:22, fv:65, eta:2027, lvl:"AAA", h: {
    pa:480, ab:420, r:72, h:116, hr:14, rbi:56, sb:28, bb:54, avg:.276, obp:.358, slg:.438
  }
},
{
  id:900006, name:"Sebastian Walcott", proTeam:"TEX", pos:["SS", "3B"], age:20, fv:65, eta:2027, lvl:"AA", h: {
    pa:380, ab:340, r:54, h:90, hr:18, rbi:58, sb:18, bb:36, avg:.265, obp:.336, slg:.475
  }
},
{
  id:900007, name:"Jackson Jobe", proTeam:"DET", pos:["SP"], age:24, fv:65, eta:2027, lvl:"MLB", p: {
    ip:154, gs:27, gp:27, w:11, qs:15, sv:0, hld:0, k:168, era:3.38, whip:1.13
  }
},
{
  id:900008, name:"Andrew Painter", proTeam:"PHI", pos:["SP"], age:23, fv:65, eta:2027, lvl:"MLB", p: {
    ip:150, gs:26, gp:26, w:11, qs:15, sv:0, hld:0, k:172, era:3.32, whip:1.10
  }
},
{
  id:900009, name:"Noah Schultz", proTeam:"CWS", pos:["SP"], age:23, fv:65, eta:2027, lvl:"AAA", p: {
    ip:136, gs:24, gp:24, w:9, qs:13, sv:0, hld:0, k:156, era:3.42, whip:1.14
  }
},
{
  id:900010, name:"Konnor Griffin", proTeam:"PIT", pos:["SS", "OF"], age:20, fv:65, eta:2028, lvl:"AA", h: {
    pa:240, ab:215, r:34, h:56, hr:10, rbi:34, sb:16, bb:22, avg:.260, obp:.330, slg:.450
  }
},
{
  id:900011, name:"Leodalis De Vries", proTeam:"SD", pos:["SS"], age:20, fv:65, eta:2028, lvl:"AA", h: {
    pa:220, ab:195, r:31, h:52, hr:9, rbi:30, sb:12, bb:23, avg:.267, obp:.345, slg:.452
  }
},
{
  id:900012, name:"Samuel Basallo", proTeam:"BAL", pos:["C", "1B"], age:22, fv:60, eta:2027, lvl:"MLB", h: {
    pa:510, ab:455, r:68, h:123, hr:24, rbi:78, sb:5, bb:48, avg:.270, obp:.342, slg:.488
  }
},
{
  id:900013, name:"Carson Williams", proTeam:"TB", pos:["SS"], age:23, fv:60, eta:2027, lvl:"MLB", h: {
    pa:530, ab:475, r:70, h:118, hr:23, rbi:72, sb:22, bb:48, avg:.248, obp:.320, slg:.456
  }
},
{
  id:900014, name:"Bubba Chandler", proTeam:"PIT", pos:["SP"], age:24, fv:60, eta:2027, lvl:"MLB", p: {
    ip:148, gs:26, gp:26, w:10, qs:13, sv:0, hld:0, k:166, era:3.52, whip:1.16
  }
},
{
  id:900015, name:"Chase Burns", proTeam:"CIN", pos:["SP"], age:24, fv:60, eta:2027, lvl:"MLB", p: {
    ip:142, gs:25, gp:25, w:9, qs:12, sv:0, hld:0, k:174, era:3.64, whip:1.17
  }
},
{
  id:900016, name:"Travis Bazzana", proTeam:"CLE", pos:["2B"], age:24, fv:60, eta:2027, lvl:"MLB", h: {
    pa:560, ab:495, r:80, h:137, hr:18, rbi:68, sb:20, bb:58, avg:.277, obp:.354, slg:.455
  }
},
{
  id:900017, name:"Charlie Condon", proTeam:"COL", pos:["OF", "3B", "1B"], age:23, fv:60, eta:2027, lvl:"AAA", h: {
    pa:490, ab:440, r:70, h:121, hr:25, rbi:78, sb:6, bb:44, avg:.275, obp:.344, slg:.502
  }
},
{
  id:900018, name:"Jac Caglianone", proTeam:"KC", pos:["1B", "OF"], age:23, fv:60, eta:2027, lvl:"MLB", h: {
    pa:520, ab:475, r:68, h:126, hr:28, rbi:86, sb:4, bb:38, avg:.265, obp:.322, slg:.508
  }
},
{
  id:900019, name:"JJ Wetherholt", proTeam:"STL", pos:["SS", "2B"], age:24, fv:60, eta:2027, lvl:"MLB", h: {
    pa:540, ab:480, r:74, h:136, hr:16, rbi:64, sb:18, bb:54, avg:.283, obp:.358, slg:.448
  }
},
{
  id:900020, name:"Kristian Campbell", proTeam:"BOS", pos:["2B", "OF"], age:24, fv:60, eta:2027, lvl:"MLB", h: {
    pa:580, ab:515, r:82, h:145, hr:19, rbi:72, sb:20, bb:58, avg:.282, obp:.356, slg:.460
  }
},
{
  id:900021, name:"Marcelo Mayer", proTeam:"BOS", pos:["SS"], age:24, fv:60, eta:2027, lvl:"MLB", h: {
    pa:560, ab:500, r:74, h:135, hr:18, rbi:72, sb:14, bb:52, avg:.270, obp:.340, slg:.445
  }
},
{
  id:900022, name:"Jordan Lawlar", proTeam:"AZ", pos:["SS", "3B"], age:24, fv:60, eta:2027, lvl:"MLB", h: {
    pa:550, ab:490, r:78, h:130, hr:19, rbi:68, sb:26, bb:52, avg:.265, obp:.338, slg:.448
  }
},
{
  id:900023, name:"Matt Shaw", proTeam:"CHC", pos:["3B", "2B"], age:25, fv:60, eta:2027, lvl:"MLB", h: {
    pa:580, ab:520, r:80, h:142, hr:20, rbi:74, sb:24, bb:52, avg:.273, obp:.342, slg:.455
  }
},
{
  id:900024, name:"Jesus Made", proTeam:"MIL", pos:["SS", "2B"], age:19, fv:60, eta:2028, lvl:"A+", h: {
    pa:180, ab:160, r:26, h:44, hr:7, rbi:24, sb:14, bb:19, avg:.275, obp:.352, slg:.458
  }
},
{
  id:900025, name:"Ethan Salas", proTeam:"SD", pos:["C"], age:20, fv:60, eta:2028, lvl:"AA", h: {
    pa:240, ab:215, r:30, h:55, hr:10, rbi:34, sb:4, bb:24, avg:.256, obp:.332, slg:.438
  }
},
{
  id:900026, name:"Nick Kurtz", proTeam:"ATH", pos:["1B"], age:23, fv:60, eta:2027, lvl:"MLB", h: {
    pa:560, ab:490, r:78, h:135, hr:27, rbi:86, sb:4, bb:66, avg:.276, obp:.364, slg:.505
  }
},
{
  id:900027, name:"Chase Dollander", proTeam:"COL", pos:["SP"], age:25, fv:60, eta:2027, lvl:"MLB", p: {
    ip:152, gs:27, gp:27, w:9, qs:12, sv:0, hld:0, k:164, era:4.08, whip:1.24
  }
},
{
  id:900028, name:"Hagen Smith", proTeam:"CWS", pos:["SP"], age:23, fv:60, eta:2027, lvl:"AAA", p: {
    ip:132, gs:24, gp:24, w:8, qs:11, sv:0, hld:0, k:160, era:3.58, whip:1.19
  }
},
{
  id:900029, name:"Bryce Eldridge", proTeam:"SF", pos:["1B"], age:22, fv:60, eta:2027, lvl:"AAA", h: {
    pa:460, ab:410, r:62, h:108, hr:26, rbi:78, sb:2, bb:45, avg:.263, obp:.338, slg:.506
  }
},
{
  id:900030, name:"Coby Mayo", proTeam:"BAL", pos:["3B", "1B"], age:25, fv:55, eta:2027, lvl:"MLB", h: {
    pa:530, ab:475, r:70, h:122, hr:26, rbi:80, sb:4, bb:48, avg:.257, obp:.328, slg:.488
  }
},
{
  id:900031, name:"Colson Montgomery", proTeam:"CWS", pos:["SS", "3B"], age:24, fv:55, eta:2027, lvl:"MLB", h: {
    pa:540, ab:480, r:68, h:120, hr:21, rbi:72, sb:8, bb:54, avg:.250, obp:.328, slg:.448
  }
},
{
  id:900032, name:"Colt Emerson", proTeam:"SEA", pos:["SS", "3B"], age:21, fv:60, eta:2027, lvl:"AA", h: {
    pa:320, ab:285, r:46, h:78, hr:11, rbi:42, sb:12, bb:32, avg:.274, obp:.350, slg:.442
  }
},
{
  id:900033, name:"Kevin McGonigle", proTeam:"DET", pos:["2B", "SS"], age:22, fv:60, eta:2027, lvl:"AA", h: {
    pa:340, ab:300, r:50, h:87, hr:10, rbi:42, sb:15, bb:38, avg:.290, obp:.372, slg:.445
  }
},
{
  id:900034, name:"Lazaro Montes", proTeam:"SEA", pos:["OF"], age:22, fv:55, eta:2027, lvl:"AA", h: {
    pa:320, ab:285, r:44, h:76, hr:19, rbi:56, sb:2, bb:32, avg:.267, obp:.342, slg:.505
  }
},
{
  id:900035, name:"Josue De Paula", proTeam:"LAD", pos:["OF"], age:21, fv:60, eta:2028, lvl:"AA", h: {
    pa:240, ab:210, r:34, h:59, hr:10, rbi:34, sb:8, bb:28, avg:.281, obp:.368, slg:.465
  }
},
{
  id:900036, name:"Zyhir Hope", proTeam:"LAD", pos:["OF"], age:21, fv:55, eta:2028, lvl:"AA", h: {
    pa:220, ab:195, r:32, h:53, hr:11, rbi:34, sb:11, bb:22, avg:.272, obp:.348, slg:.480
  }
},
{
  id:900037, name:"Aidan Miller", proTeam:"PHI", pos:["SS", "3B"], age:22, fv:55, eta:2027, lvl:"AAA", h: {
    pa:410, ab:365, r:56, h:98, hr:16, rbi:56, sb:14, bb:40, avg:.268, obp:.342, slg:.456
  }
},
{
  id:900038, name:"Jett Williams", proTeam:"NYM", pos:["SS", "OF", "2B"], age:23, fv:55, eta:2027, lvl:"AAA", h: {
    pa:460, ab:400, r:70, h:104, hr:14, rbi:52, sb:28, bb:56, avg:.260, obp:.354, slg:.428
  }
},
{
  id:900039, name:"Emmanuel Rodriguez", proTeam:"MIN", pos:["OF"], age:23, fv:55, eta:2027, lvl:"MLB", h: {
    pa:490, ab:415, r:72, h:106, hr:22, rbi:66, sb:16, bb:70, avg:.255, obp:.366, slg:.482
  }
},
{
  id:900040, name:"Dalton Rushing", proTeam:"LAD", pos:["C", "OF"], age:25, fv:55, eta:2027, lvl:"MLB", h: {
    pa:480, ab:420, r:66, h:113, hr:21, rbi:68, sb:3, bb:54, avg:.269, obp:.354, slg:.478
  }
},
{
  id:900041, name:"Moises Ballesteros", proTeam:"CHC", pos:["C", "1B"], age:23, fv:55, eta:2027, lvl:"AAA", h: {
    pa:430, ab:385, r:54, h:107, hr:17, rbi:62, sb:2, bb:40, avg:.278, obp:.348, slg:.462
  }
},
{
  id:900042, name:"Cam Smith", proTeam:"HOU", pos:["3B", "OF"], age:23, fv:55, eta:2027, lvl:"MLB", h: {
    pa:540, ab:480, r:72, h:132, hr:21, rbi:74, sb:8, bb:54, avg:.275, obp:.348, slg:.466
  }
},
{
  id:900043, name:"Luke Keaschall", proTeam:"MIN", pos:["2B", "OF"], age:24, fv:55, eta:2027, lvl:"MLB", h: {
    pa:520, ab:460, r:72, h:128, hr:15, rbi:60, sb:22, bb:52, avg:.278, obp:.354, slg:.438
  }
},
{
  id:900044, name:"Carson Benge", proTeam:"NYM", pos:["OF"], age:24, fv:55, eta:2027, lvl:"AAA", h: {
    pa:420, ab:370, r:58, h:102, hr:15, rbi:54, sb:14, bb:45, avg:.276, obp:.356, slg:.454
  }
},
{
  id:900045, name:"Tink Hence", proTeam:"STL", pos:["SP"], age:24, fv:55, eta:2027, lvl:"AAA", p: {
    ip:126, gs:23, gp:23, w:8, qs:10, sv:0, hld:0, k:138, era:3.62, whip:1.18
  }
},
{
  id:900046, name:"Quinn Mathews", proTeam:"STL", pos:["SP"], age:26, fv:55, eta:2027, lvl:"MLB", p: {
    ip:150, gs:26, gp:26, w:10, qs:14, sv:0, hld:0, k:162, era:3.54, whip:1.16
  }
},
{
  id:900047, name:"Kumar Rocker", proTeam:"TEX", pos:["SP"], age:27, fv:55, eta:2027, lvl:"MLB", p: {
    ip:146, gs:26, gp:26, w:10, qs:13, sv:0, hld:0, k:164, era:3.62, whip:1.18
  }
},
{
  id:900048, name:"Thomas White", proTeam:"MIA", pos:["SP"], age:22, fv:60, eta:2027, lvl:"AA", p: {
    ip:118, gs:21, gp:21, w:7, qs:9, sv:0, hld:0, k:136, era:3.66, whip:1.21
  }
},
{
  id:900049, name:"Cade Horton", proTeam:"CHC", pos:["SP"], age:25, fv:55, eta:2027, lvl:"MLB", p: {
    ip:142, gs:25, gp:25, w:9, qs:12, sv:0, hld:0, k:148, era:3.68, whip:1.19
  }
},
{
  id:900050, name:"Arjun Nimmala", proTeam:"TOR", pos:["SS"], age:21, fv:55, eta:2028, lvl:"AA", h: {
    pa:230, ab:205, r:32, h:52, hr:12, rbi:34, sb:8, bb:22, avg:.254, obp:.328, slg:.472
  }
},
{
  id:900051, name:"Felnin Celesten", proTeam:"SEA", pos:["SS"], age:21, fv:55, eta:2028, lvl:"A+", h: {
    pa:210, ab:188, r:30, h:51, hr:8, rbi:26, sb:14, bb:20, avg:.271, obp:.342, slg:.446
  }
},
{
  id:900052, name:"Harry Ford", proTeam:"SEA", pos:["C", "OF"], age:23, fv:55, eta:2027, lvl:"AAA", h: {
    pa:440, ab:380, r:62, h:99, hr:14, rbi:54, sb:16, bb:54, avg:.261, obp:.356, slg:.426
  }
},
{
  id:900053, name:"Drew Gilbert", proTeam:"NYM", pos:["OF"], age:26, fv:50, eta:2027, lvl:"MLB", h: {
    pa:490, ab:435, r:66, h:116, hr:16, rbi:60, sb:14, bb:48, avg:.267, obp:.340, slg:.438
  }
},
{
  id:900054, name:"Eduardo Quintero", proTeam:"LAD", pos:["OF"], age:21, fv:55, eta:2028, lvl:"A+", h: {
    pa:210, ab:186, r:33, h:51, hr:8, rbi:28, sb:16, bb:22, avg:.274, obp:.352, slg:.448
  }
},
{
  id:900055, name:"Travis Sykora", proTeam:"WSH", pos:["SP"], age:22, fv:60, eta:2028, lvl:"AA", p: {
    ip:110, gs:20, gp:20, w:7, qs:9, sv:0, hld:0, k:138, era:3.48, whip:1.14
  }
},
{
  id:900056, name:"Robby Snelling", proTeam:"MIA", pos:["SP"], age:23, fv:55, eta:2027, lvl:"AAA", p: {
    ip:134, gs:24, gp:24, w:8, qs:11, sv:0, hld:0, k:136, era:3.74, whip:1.22
  }
}];
function build2027Proj(p, pr, fgProj) {
  const stats={}, vol= {
    ab:0, pa:0, ip:0, gs:0, gp:0
  };
  const age27=(p.age||26)+1;
  if(p.isHitter&&fgProj?.group==="bat") {
    Object.assign(stats, fgProj.stats);
    Object.assign(vol, fgProj.volume);
    return { stats, volume:vol, source:fgProj.system==="FantasyPros"?"FantasyPros API":`FanGraphs ${fgProj.system||"Live"}` };
  }
  if(p.isPitcher&&!p.isHitter&&fgProj?.group==="pit") {
    Object.assign(stats, fgProj.stats);
    Object.assign(vol, fgProj.volume);
    return { stats, volume:vol, source:fgProj.system==="FantasyPros"?"FantasyPros API":`FanGraphs ${fgProj.system||"Live"}` };
  }
  if(p.isHitter&&(p.volume.pa>=25||pr?.h)) {
    if(pr?.h&&p.volume.pa<180) {
      const h=pr.h;
      Object.assign(stats, {
        R:h.r, H:h.h, HR:h.hr, RBI:h.rbi, SB:h.sb, BB:h.bb, AVG:h.avg, OBP:h.obp, SLG:h.slg, OPS:Number((h.obp+h.slg).toFixed(3))
      });
      vol.pa=h.pa;
      vol.ab=h.ab;
      vol.gp=Math.min(160, Math.round(h.pa/4.1));
    }else {
      const ageM=age27<=23?1.05:age27<=26?1.025:age27<=29?1:age27<=32?.97:age27<=35?.93:.89;
      const curPa=p.volume.pa||0, prvPa=p.prevVolume?.pa||0;
      const effPa=curPa+prvPa*.55;
      const wCur=curPa/Math.max(1, effPa), wPrv=(prvPa*.55)/Math.max(1, effPa);
      const mixStat=(k, fb)=>(p.stats[k]??fb)*wCur+(p.prevStats?.[k]??p.stats[k]??fb)*wPrv;
      const mixPer600=(k, lg)=> {
        const r1=(p.stats[k]||0)/Math.max(1, curPa)*600, r2=prvPa>=20?(p.prevStats?.[k]||0)/prvPa*600:r1;
        return(r1*wCur+r2*wPrv)*(effPa/(effPa+210))+lg*(1-effPa/(effPa+210))
      };
      const basePa=prvPa>=150?Math.round(curPa*.68+prvPa*.32):curPa;
      const projPa=Math.round(Bi(basePa>=450?basePa*.88+70:basePa>=220?basePa*.90+45:basePa*1.12+35, 80, 675));
      const rel=effPa/(effPa+210);
      const abRatio=p.volume.ab/Math.max(1, curPa)||.88;
      const projAb=Math.max(70, Math.round(projPa*abRatio));
      const blendRate=(obs, lg)=>obs*rel+lg*(1-rel);
      const avg=Number(Bi(blendRate(mixStat("AVG", .248), .246)+(ageM-1)*.08, .195, .332).toFixed(3));
      const obp=Number(Bi(blendRate(mixStat("OBP", .316), .314)+(ageM-1)*.08, avg+.02, .440).toFixed(3));
      const slg=Number(Bi(blendRate(mixStat("SLG", .408), .402)+(ageM-1)*.18, avg+.06, .645).toFixed(3));
      const ops=Number((obp+slg).toFixed(3));
      const hr=Math.max(0, Math.round(mixPer600("HR", 17)*(projPa/600)*ageM));
      const r=Math.max(0, Math.round(mixPer600("R", 68)*(projPa/600)*ageM));
      const rbi=Math.max(0, Math.round(mixPer600("RBI", 66)*(projPa/600)*ageM));
      const sbM=age27<=26?1.03:age27<=30?.97:.88;
      const sb=Math.max(0, Math.round(mixPer600("SB", 9)*(projPa/600)*sbM));
      const bb=Math.max(0, Math.round(mixPer600("BB", 50)*(projPa/600)));
      const h=Math.round(projAb*avg);
      Object.assign(stats, {R:r,H:h,HR:hr,RBI:rbi,SB:sb,BB:bb,AVG:avg,OBP:obp,SLG:slg,OPS:ops});
      vol.pa=projPa;
      vol.ab=projAb;
      vol.gp=Math.min(162, Math.round(projPa/4.15));
    }
  }
  if(p.isPitcher&&(p.volume.ip>=8||pr?.p||(p.twoWayRole==="pitcher"&&getMlbPlayerId(p)===660271))) {
    if(p.twoWayRole==="pitcher"&&getMlbPlayerId(p)===660271&&p.volume.ip<8) {
      Object.assign(stats, {W:11,QS:14,SV:0,HLD:0,SVH:0,K:178,ERA:3.12,WHIP:1.07});
      vol.ip=145;
      vol.gs=25;
      vol.gp=25;
    }else if(pr?.p&&p.volume.ip<50) {
      const g=pr.p;
      Object.assign(stats, {W:g.w,QS:g.qs,SV:g.sv,HLD:g.hld,SVH:g.sv+g.hld,K:g.k,ERA:g.era,WHIP:g.whip});
      vol.ip=g.ip;
      vol.gs=g.gs;
      vol.gp=Math.max(vol.gp, g.gp);
    }else {
      const isSp=p.positions.includes("SP");
      const ageM=age27<=25?1.035:age27<=29?1:age27<=32?.97:age27<=35?.94:.90;
      const curIp=p.volume.ip||0, prvIp=p.prevVolume?.ip||0;
      const effIp=curIp+prvIp*.55;
      const wCur=curIp/Math.max(1, effIp), wPrv=(prvIp*.55)/Math.max(1, effIp);
      const baseIp=prvIp>=35?curIp*.68+prvIp*.32:curIp;
      const projIp=Number(Bi(isSp?(baseIp>=130?baseIp*.88+20:baseIp*.92+18):(baseIp>=45?baseIp*.88+7:baseIp*1.02+8), isSp?45:20, isSp?208:78).toFixed(1));
      const rel=effIp/(effIp+(isSp?55:28));
      const lgEra=isSp?4.15:3.80, lgWhip=isSp?1.27:1.22;
      const obsEra=(p.stats.ERA||lgEra)*wCur+(p.prevStats?.ERA??p.stats.ERA??lgEra)*wPrv;
      const obsWhip=(p.stats.WHIP||lgWhip)*wCur+(p.prevStats?.WHIP??p.stats.WHIP??lgWhip)*wPrv;
      const era=Number(Bi(obsEra*rel+lgEra*(1-rel)-(ageM-1)*1.2, 2.05, 5.80).toFixed(2));
      const whip=Number(Bi(obsWhip*rel+lgWhip*(1-rel)-(ageM-1)*.30, .85, 1.62).toFixed(2));
      const k1=(p.stats.K||0)/Math.max(1, curIp)*9, k2=prvIp>=10?(p.prevStats?.K||0)/prvIp*9:k1;
      const kPer9=(k1*wCur+k2*wPrv)*rel+(isSp?8.4:9.1)*(1-rel);
      const k=Math.max(0, Math.round(kPer9*(projIp/9)*ageM));
      const wPer180=((p.stats.W||0)/Math.max(1, baseIp)*180)*rel+(isSp?10.5:9.0)*(1-rel);
      const w=Math.max(0, Math.round(wPer180*(projIp/180)));
      const gs=isSp?Math.max(1, Math.round(projIp/5.6)):0;
      const qs=isSp?Ih(gs, projIp, era):0;
      const sv=Math.max(0, Math.round((p.stats.SV||0)*(projIp/Math.max(1, baseIp))*rel));
      const hld=Math.max(0, Math.round((p.stats.HLD||0)*(projIp/Math.max(1, baseIp))*rel));
      Object.assign(stats, {W:w,QS:qs,SV:sv,HLD:hld,SVH:sv+hld,K:k,ERA:era,WHIP:whip});
      vol.ip=projIp;
      vol.gs=gs;
      vol.gp=Math.max(vol.gp, isSp?gs:Math.round(projIp*.95));
    }
  }
  return {
    stats, volume:vol
  };
}
function lookupFanGraphsProj(fgMap, p) {
  if (!fgMap || !p) return null;
  const mlbId = getMlbPlayerId(p);
  const isPit = p.isPitcher && !p.isHitter;
  const grp = isPit ? "pit" : "bat";
  if (mlbId > 0 && mlbId < 900000 && fgMap[`${grp}:${mlbId}`]) return fgMap[`${grp}:${mlbId}`];
  const nm = mu(stripTwoWaySuffix(p.baseName || p.name));
  return nm ? (fgMap[`${grp}name:${nm}`] || null) : null;
}
function stableMarketPlayerId(normKey, usedIds) {
  let h = 2166136261;
  for (let i = 0; i < normKey.length; i++) {
    h ^= normKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let id = 1000000 + ((h >>> 0) % 8900000);
  if (usedIds) {
    while (usedIds.has(id)) id = 1000000 + ((id - 1000000 + 1) % 8900000);
    usedIds.add(id);
  }
  return id;
}
function titleCaseMarketName(normKey) {
  return String(normKey || "").split(/\s+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}
function enrichMlbWithProspectsAndDynasty(rawPlayers, enabledCats, statMode, yahooPositions, marketData, customEcr) {
  const byName=new Map;
  const byNorm=new Map;
  const yPos=yahooPositions||{};
  const liveEcrMap={ ...(marketData?.ecr||{}), ...(customEcr?.ecr||{}) };
  const liveAdpMap={ ...(marketData?.adp||{}), ...(customEcr?.adp||{}) };
  const liveDynMap=marketData?.dynastyEcr||{};
  const liveFpProjMap=marketData?.fpProjections||{};
  const liveFgMap=marketData?.fangraphs||{};
  const liveFpYahooPos=marketData?.fpYahooPos||{};
  const hasCustomEcr=Object.keys(customEcr?.ecr||{}).length>0;
  const hasCustomAdp=Object.keys(customEcr?.adp||{}).length>0;
  const hasLiveEcr=Object.keys(liveEcrMap).length>0;
  const liveAdpNamedCount=Object.keys(liveAdpMap).filter(k=>!k.startsWith("mlbam:")).length;
  const hasLiveAdp=hasCustomAdp||liveAdpNamedCount>=20;
  const hasLiveDyn=Object.keys(liveDynMap).length>0;
  const splitRaw=splitTwoWayPlayers(rawPlayers);
  const list=splitRaw.map(p=> {
    const ov=yPos[p.id];
    const fpPos=(!ov||ov.length===0)?lookupMarketEntry(liveFpYahooPos, p):null;
    const filteredFpPos=Array.isArray(fpPos)&&fpPos.length>0
      ? fpPos.filter(pos => p.twoWayRole==="pitcher" ? (pos==="SP"||pos==="RP") : p.twoWayRole==="batter" ? (pos!=="SP"&&pos!=="RP") : !0)
      : null;
    const clone= {
      ...p, mlbId:getMlbPlayerId(p), positions:Array.isArray(ov)&&ov.length>0?[...ov]:(filteredFpPos&&filteredFpPos.length>0?filteredFpPos:[...p.positions]), stats:{...p.stats}, volume:{...p.volume}
    };
    byName.set(p.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), clone);
    byNorm.set(mu(stripTwoWaySuffix(p.baseName||p.name)), clone);
    return clone;
  });
  const prById=new Map;
  ROSTERIQ_PROSPECTS.forEach((pr, idx)=> {
    const key=pr.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const existing=byName.get(key)||byNorm.get(mu(pr.name));
    const rank=idx+1;
    if(existing) {
      existing.isProspect=!0;
      existing.prospectRank=rank;
      existing.prospectFv=pr.fv;
      existing.prospectEta=pr.eta;
      existing.prospectLevel=pr.lvl;
      if(!existing.age)existing.age=pr.age;
      prById.set(existing.id, pr);
    }else {
      const isP=pr.pos.includes("SP")||pr.pos.includes("RP");
      const np= {
        id:pr.id, mlbId:pr.id, name:pr.name, proTeam:pr.proTeam, proTeamName:pr.proTeam, positions:pr.pos, age:pr.age, isPitcher:isP, isHitter:!isP, isProspect:!0, prospectRank:rank, prospectFv:pr.fv, prospectEta:pr.eta, prospectLevel:pr.lvl, stats:{}, recentStats:{}, volume:{ab:0,pa:0,ip:0,gs:0,gp:0}
      };
      const pj=build2027Proj(np, pr, lookupFanGraphsProj(liveFpProjMap, np)||lookupFanGraphsProj(liveFgMap, np));
      np.stats=pj.stats;
      np.volume=pj.volume;
      prById.set(np.id, pr);
      if(Array.isArray(yPos[np.id])&&yPos[np.id].length>0)np.positions=[...yPos[np.id]];
      byName.set(key, np);
      byNorm.set(mu(pr.name), np);
      list.push(np);
    }
  });
  // Safety net: ensure any ranked FantasyPros 2027 player (e.g. newly posted NPB/KBO signings like Teruaki Sato or top 2027 callups not yet in prior-season MLB directory) is ALWAYS present in the player pool!
  const seenSynth=new Set;
  const usedIds=new Set(list.map(p=>p.id));
  const candidateMarketEntries=[
    ...Object.entries(liveEcrMap),
    ...Object.entries(liveDynMap)
  ];
  for(const[mKey, mVal]of candidateMarketEntries) {
    if(!mKey||mKey.startsWith("mlbam:")||/\((?:batter|pitcher)\)$/i.test(mKey))continue;
    const baseNorm=mu(stripTwoWaySuffix(mKey));
    if(!baseNorm||!baseNorm.includes(" ")||byNorm.has(baseNorm)||seenSynth.has(baseNorm))continue;
    const batP=liveFpProjMap[`batname:${baseNorm}`]||liveFgMap[`batname:${baseNorm}`];
    const pitP=liveFpProjMap[`pitname:${baseNorm}`]||liveFgMap[`pitname:${baseNorm}`];
    if(!batP&&!pitP&&(mVal?.ecr??9999)>350)continue;
    seenSynth.add(baseNorm);
    const parsedPos=parseYahooPosString(mVal?.positions||String(mVal?.posRank||"").replace(/[0-9]+/g, ""));
    const isP=pitP&&!batP?!0:batP?!1:parsedPos.some(x=>x==="SP"||x==="RP");
    const cleanPos=parsedPos.length>0
      ? parsedPos.filter(x=>isP?(x==="SP"||x==="RP"):(x!=="SP"&&x!=="RP"))
      : [];
    const positions=cleanPos.length>0?cleanPos:(isP?["SP"]:["Util"]);
    const sid=stableMarketPlayerId(baseNorm, usedIds);
    const dispName=mVal?.name||titleCaseMarketName(mKey);
    const teamAbbr=mVal?.team||"MLB";
    const np={
      id:sid, mlbId:sid, name:dispName, proTeam:teamAbbr, proTeamName:teamAbbr,
      positions:Array.isArray(yPos[sid])&&yPos[sid].length>0?[...yPos[sid]]:positions,
      age:void 0, isPitcher:isP, isHitter:!isP, isProspect:!1, prospectRank:void 0,
      stats:{}, recentStats:{}, volume:{ab:0,pa:0,ip:0,gs:0,gp:0}
    };
    const pj=build2027Proj(np, void 0, isP?pitP:batP);
    np.stats=pj.stats;
    np.volume=pj.volume;
    byName.set(dispName.toLowerCase(), np);
    byNorm.set(baseNorm, np);
    list.push(np);
  }
  const projPlayers=list.map(p=> {
    const pr=prById.get(p.id);
    const extProj=lookupFanGraphsProj(liveFpProjMap, p)||lookupFanGraphsProj(liveFgMap, p);
    const pj=build2027Proj(p, pr, extProj);
    p.proj2027=pj;
    p.projSource=pj.source||"MLB Multi-Yr Model";
    if(extProj?.saber&&!p.liveSabermetrics?.fromMlb) {
      p.liveSabermetrics={ ...(p.liveSabermetrics||{}), ...extProj.saber };
    }
    return{...p,stats:pj.stats,volume:pj.volume};
  });
  const projEvals=zp(projPlayers, enabledCats);
  const scored=[];
  for(const p of list) {
    const ev=projEvals.get(p.id);
    const baseProd=ev?ev.compositeScore:28;
    const age=p.age||27;
    const ageBonus=age<=21?17:age<=23?14:age<=25?10:age<=27?5:age<=29?0:age<=31?-5:age<=33?-11:age<=35?-17:-23;
    const posBonus=p.positions.includes("SS")||p.positions.includes("C")?3:p.positions.includes("2B")||p.positions.includes("3B")?1.5:p.isPitcher&&!p.positions.includes("SP")&&!p.isHitter?-7:0;
    const prospectFloor=p.isProspect?(p.prospectFv>=65?82:p.prospectFv>=60?73:p.prospectFv>=55?63:54)-Math.min(12, (p.prospectRank||50)*.18):0;
    let modelDyn=baseProd*.82+ageBonus+posBonus+(p.isProspect&&p.prospectFv>=60?6:0);
    if(p.isProspect)modelDyn=Math.max(modelDyn, prospectFloor);
    const liveDyn=hasLiveDyn?lookupMarketEntry(liveDynMap, p):null;
    let rawScore=modelDyn;
    if(liveDyn?.ecr) {
      const fpDynScore=Bi(102-Math.log(liveDyn.ecr)*13.0, 14, 100);
      rawScore=fpDynScore*.68+modelDyn*.32;
      p.dynastySource="FantasyPros Live";
      p.liveDynastyEcr=liveDyn.ecr;
    }else {
      p.dynastySource="Live MLB Model";
    }
    const ds=Math.round(Bi(rawScore, 12, 100));
    p.dynastyScore=ds;
    p.dynastyTier=ds>=90?"Cornerstone":ds>=80?"Elite":ds>=70?"Star":ds>=58?"Core":ds>=45?"Upside":"Depth";
    scored.push(p);
  }
  scored.sort((a, b)=>{
    if(a.liveDynastyEcr&&b.liveDynastyEcr&&a.liveDynastyEcr!==b.liveDynastyEcr)return a.liveDynastyEcr-b.liveDynastyEcr;
    return (b.dynastyScore-a.dynastyScore)||((projEvals.get(b.id)?.normZ??-9)-(projEvals.get(a.id)?.normZ??-9));
  });
  scored.forEach((p, i)=>{p.dynastyRank=p.liveDynastyEcr||i+1});

  // Precompute grades & scarcity so dynamic fallback ECR uses latest expected performance + scarcity (ZERO stale hardcoded 2026 ranks)
  const liveEcrHit=new Map;
  let maxLiveEcr=0;
  for(const p of list) {
    const sc=getPlayerScarcity(p);
    p.scarcityBonus=sc.bonus;
    p.scarcityLabel=sc.label;
    p.projScore=projEvals.get(p.id)?.compositeScore??25;
    p.grades=computePlayerGrades(p, projEvals.get(p.id), p.liveSabermetrics);
    p.advMetrics=p.grades.adv;
    p.scoutReport=getProspectScoutReport(p);
    const hit=hasLiveEcr?lookupMarketEntry(liveEcrMap, p):null;
    if(hit?.ecr) {
      liveEcrHit.set(p.id, hit);
      if(hit.ecr>maxLiveEcr)maxLiveEcr=hit.ecr;
    }
  }
  const dynamicRankScore=p=>(p.projScore??25)*.54+(p.grades?.expectedScore??p.projScore??25)*.18+(p.dynastyScore??25)*.28+(p.scarcityBonus??0)*.85;
  const unrankedPool=list.filter(p=>!liveEcrHit.has(p.id)).sort((a, b)=>dynamicRankScore(b)-dynamicRankScore(a)||((projEvals.get(b.id)?.normZ??-9)-(projEvals.get(a.id)?.normZ??-9)));
  const unrankedStart=maxLiveEcr>0?maxLiveEcr+1:1;
  unrankedPool.forEach((p, i)=>{
    p.ecrRank=unrankedStart+i;
    p.ecrAvg=p.ecrRank;
    p.ecrMin=null;
    p.ecrMax=null;
    p.posRank=null;
    p.ecrSource="Live MLB Model";
  });
  for(const p of list) {
    const hit=liveEcrHit.get(p.id);
    if(hit) {
      p.ecrRank=hit.ecr;
      p.ecrAvg=hit.avg??hit.ecr;
      p.ecrMin=hit.min??null;
      p.ecrMax=hit.max??null;
      p.posRank=hit.posRank??null;
      p.ecrSource=hasCustomEcr&&lookupMarketEntry(customEcr?.ecr, p)
        ? "Imported FantasyPros CSV"
        : marketData?.sourceMode==="fantasypros-api"
          ? "FantasyPros API"
          : "FantasyPros Live";
    }
    p.ecrScore=Math.round(Bi(100-Math.log(Math.max(1, p.ecrRank))*13.2, 10, 100));
    p.overallValue=Math.round(Bi((p.projScore??25)*.40+p.ecrScore*.30+(p.grades?.expectedScore??p.projScore??25)*.16+(p.dynastyScore||30)*.14+(p.scarcityBonus??0)*1.1, 10, 99));
    const adpHit=hasLiveAdp?lookupMarketEntry(liveAdpMap, p):null;
    const adpValid=adpHit?.adp&&!(p.ecrRank<=50&&adpHit.adp>400);
    if(adpValid) {
      p.adp=adpHit.adp;
      p.adpSource="FantasyPros Live";
    }else {
      p.adp=Number(p.ecrRank.toFixed(1));
      p.adpSource=p.ecrSource;
    }
  }
  const adpSorted=[...list].sort((a, b)=>(a.adp-b.adp)||(a.ecrRank-b.ecrRank));
  adpSorted.forEach((p, i)=>{p.adpRank=i+1});
  if(statMode==="proj2027") {
    return list.map(p=> {
      const next={...p,stats:p.proj2027.stats,volume:p.proj2027.volume};
      next.grades=computePlayerGrades(next, projEvals.get(p.id), p.liveSabermetrics);
      next.advMetrics=next.grades.adv;
      return next;
    });
  }
  return list;
}
function format2027Line(p) {
  const st=p.proj2027?.stats||p.stats||{};
  if(p.isPitcher&&!p.isHitter) {
    const ip=p.proj2027?.volume?.ip??p.volume?.ip??0;
    const parts=[`${Math.round(ip)} IP`, `${st.K??0} K`, `${(st.ERA??0).toFixed(2)} ERA`, `${(st.WHIP??0).toFixed(2)} WHIP`];
    if((st.SV??0)>=5)parts.push(`${st.SV} SV`);
    else parts.push(`${st.W??0} W`);
    return parts.join(" • ");
  }
  return[`${st.HR??0} HR`, `${st.RBI??0} RBI`, `${st.R??0} R`, `${st.SB??0} SB`, `.${String(Math.round((st.AVG??0)*1e3)).padStart(3,"0")} AVG`].join(" • ");
}
function computeKeeperTotals(keeperPlayers) {
  const totals={};
  let totalAb=0, totalPa=0, totalIp=0, hitSumAvg=0, hitSumObp=0, hitSumSlg=0, pitchSumEr=0, pitchSumWh=0;
  let hitterCount=0, pitcherCount=0;
  for(const p of keeperPlayers) {
    const st=p.proj2027?.stats||p.stats||{};
    const vol=p.proj2027?.volume||p.volume||{};
    if(p.isHitter&&(vol.pa||0)>0) {
      hitterCount++;
      const ab=vol.ab||Math.round((vol.pa||0)*.88), pa=vol.pa||ab;
      totalAb+=ab;
      totalPa+=pa;
      hitSumAvg+=(st.AVG||0)*ab;
      hitSumObp+=(st.OBP||0)*pa;
      hitSumSlg+=(st.SLG||0)*ab;
      for(const k of["R", "HR", "RBI", "SB", "H", "BB"])totals[k]=(totals[k]||0)+(st[k]||0);
    }
    if(p.isPitcher&&(vol.ip||0)>0) {
      pitcherCount++;
      const ip=vol.ip||0;
      totalIp+=ip;
      pitchSumEr+=((st.ERA||4.1)*ip)/9;
      pitchSumWh+=(st.WHIP||1.25)*ip;
      for(const k of["W", "QS", "SV", "HLD", "SVH", "K"])totals[k]=(totals[k]||0)+(st[k]||0);
    }
  }
  totals.AVG=totalAb>0?Number((hitSumAvg/totalAb).toFixed(3)):0;
  totals.OBP=totalPa>0?Number((hitSumObp/totalPa).toFixed(3)):0;
  totals.SLG=totalAb>0?Number((hitSumSlg/totalAb).toFixed(3)):0;
  totals.OPS=Number((totals.OBP+totals.SLG).toFixed(3));
  totals.ERA=totalIp>0?Number((pitchSumEr*9/totalIp).toFixed(2)):0;
  totals.WHIP=totalIp>0?Number((pitchSumWh/totalIp).toFixed(2)):0;
  return { totals, hitterCount, pitcherCount, totalAb, totalPa, totalIp:Number(totalIp.toFixed(1)) };
}
function computeKeeperCoreAnalysis(keeperPlayers, enabledCats, playerEvals, leagueContext) {
  const base=computeKeeperTotals(keeperPlayers);
  const { totals, hitterCount, pitcherCount, totalPa, totalIp }=base;
  const catAnalysis=[];
  // Compare ONLY kept players across league teams (ignore unkept roster players and 0-keeper teams)
  const comparedCohorts=[];
  if(leagueContext?.teams&&leagueContext?.playersById) {
    const { teams, playersById, activeTeamId, otherKeepers }=leagueContext;
    const seenIds=new Set;
    const byName=new Map;
    let activeIncluded=!1;
    for(const t of teams) {
      const isActive=activeTeamId?t.id===activeTeamId:!!t.isUser;
      const kept=isActive
        ? keeperPlayers.filter(Boolean)
        : (t.roster||[]).filter(e=>e.selectedKeeper||e.isKeeper).map(e=>playersById.get(e.playerId)).filter(Boolean);
      for(const pl of kept)seenIds.add(pl.id);
      const cohort={ teamId:t.id, teamName:t.name, isActive, players:[...kept] };
      if(isActive)activeIncluded=!0;
      byName.set(String(t.name||"").trim().toLowerCase(), cohort);
      comparedCohorts.push(cohort);
    }
    if(!activeIncluded&&keeperPlayers.length>0) {
      comparedCohorts.push({ teamId:activeTeamId||"active", teamName:"Active Team", isActive:!0, players:[...keeperPlayers] });
      for(const pl of keeperPlayers)seenIds.add(pl.id);
    }
    for(const k of otherKeepers||[]) {
      if(!k?.playerId||seenIds.has(k.playerId))continue;
      const pl=playersById.get(k.playerId);
      if(!pl)continue;
      seenIds.add(pl.id);
      const nm=String(k.teamName||"Other Team").trim();
      const key=nm.toLowerCase();
      let cohort=byName.get(key);
      if(!cohort) {
        cohort={ teamId:`manual-${key}`, teamName:nm||"Other Team", isActive:!1, players:[] };
        byName.set(key, cohort);
        comparedCohorts.push(cohort);
      }
      cohort.players.push(pl);
    }
  }
  const activeCohorts=comparedCohorts
    .filter(c=>c.players.length>0)
    .map(c=>({ ...c, ...(c.isActive?base:computeKeeperTotals(c.players)) }));
  const comparedTeamsCount=activeCohorts.length;
  const metricFor=(cohort, cat)=> {
    if(cat.isRate) {
      const vol=cat.group==="batting"?cohort.totalAb:cohort.totalIp;
      if(vol<=0)return null;
    }
    return cohort.totals[cat.key]??0;
  };
  for(const c of enabledCats) {
    let zSum=0, cnt=0;
    for(const p of keeperPlayers) {
      const z=playerEvals.get(p.id)?.categoryZ?.[c.key];
      if(z!==void 0) {
        zSum+=z;
        cnt++
      }
    }
    const isHit=c.group==="batting";
    const groupCnt=isHit?hitterCount:pitcherCount;
    const val=totals[c.key]??0;
    let score=cnt>0?zSum/Math.max(1, Math.sqrt(cnt)):-2.2;
    if(!c.isRate&&val===0)score=-2.4;
    else if(c.key==="SV"&&val<15)score=Math.min(score, -1.1);
    else if(c.key==="SB"&&val<30&&hitterCount>=3)score=Math.min(score, -.8);
    else if(groupCnt===0)score=-2.5;

    let status=score>=.85?"Strong":score<=-.45?"Weak":"Balanced";
    let rank=null, isTied=!1, rankPct=Math.round(Bi((score+2.5)/5*100, 8, 100)), leagueAvg=null, leaderVal=null;
    if(comparedTeamsCount>=2) {
      const activeC=activeCohorts.find(x=>x.isActive)||base;
      const myMetric=metricFor(activeC, c);
      let better=0, tied=0;
      const validVals=[];
      for(const other of activeCohorts) {
        const om=metricFor(other, c);
        if(om!==null)validVals.push(om);
        if(other.isActive)continue;
        if(myMetric===null) {
          if(om!==null)better++;
          else tied++;
        } else if(om===null) {
          // Active team has a valid stat while rival has none -> active ranks ahead
        } else if(Math.abs(om-myMetric)<=1e-6) {
          tied++;
        } else if(c.higherIsBetter?om>myMetric:om<myMetric) {
          better++;
        }
      }
      rank=better+1;
      isTied=tied>0;
      if(validVals.length>0) {
        leagueAvg=validVals.reduce((s, v)=>s+v, 0)/validVals.length;
        leaderVal=c.higherIsBetter?Math.max(...validVals):Math.min(...validVals);
      }
      const pct=(comparedTeamsCount-rank)/Math.max(1, comparedTeamsCount-1);
      if(myMetric===null) {
        status="Weak";
        rankPct=8;
      } else if(!c.isRate&&val===0&&better>0) {
        status="Weak";
        rankPct=10;
      } else if(!c.isRate&&val===0&&better===0) {
        status="Balanced";
        rankPct=50;
      } else {
        status=pct>=.65?"Strong":pct<=.35?"Weak":"Balanced";
        rankPct=Math.round(12+pct*88);
      }
    }
    catAnalysis.push({
      cat:c, value:val, zScore:Number(score.toFixed(2)), status,
      rank, rankTotal:comparedTeamsCount, isTied, rankPct, leagueAvg, leaderVal
    });
  }
  const strongCats=catAnalysis.filter(x=>x.status==="Strong").sort((a, b)=>comparedTeamsCount>=2?((a.rank??99)-(b.rank??99)||(b.zScore-a.zScore)):(b.zScore-a.zScore));
  const weakCats=catAnalysis.filter(x=>x.status==="Weak").sort((a, b)=>comparedTeamsCount>=2?((b.rank??0)-(a.rank??0)||(a.zScore-b.zScore)):(a.zScore-b.zScore));
  // Positional coverage against standard fantasy starting lineup
  const targets=[{
    pos:"C", need:1
  }, {
    pos:"1B", need:1
  }, {
    pos:"2B", need:1
  }, {
    pos:"3B", need:1
  }, {
    pos:"SS", need:1
  }, {
    pos:"OF", need:3
  }, {
    pos:"SP", need:4
  }, {
    pos:"RP", need:2
  }];
  const posCoverage=targets.map(t=> {
    const have=keeperPlayers.filter(p=>p.positions.includes(t.pos)).length;
    return{pos:t.pos,need:t.need,have,missing:Math.max(0,t.need-have)};
  });
  return {
    totals, catAnalysis, strongCats, weakCats, posCoverage, hitterCount, pitcherCount, totalPa, totalIp, comparedTeamsCount
  };
}
function qa(o, y, f, r) {
  const S={};
  for(const T of f)if(T.isRate) {
    let B=0, A=0;
    for(const _ of o) {
      const g=y.get(_);
      if(!g)continue;
      const d=r?.get(_), h=d?d.stats[T.key]:g.stats[T.key];
      if(h===void 0||h<=0)continue;
      const p=T.group==="batting"?(d?d.ab:g.volume.ab)||0:(d?d.ip:g.volume.ip)||0;
      p<=0||(B+=h*p, A+=p)
    }
    S[T.key]=A>0?B/A:0
  }else {
    let B=0;
    for(const A of o) {
      const _=y.get(A);
      if(!_)continue;
      const g=r?.get(A), d=g?g.stats[T.key]:_.stats[T.key];
      d!==void 0&&(B+=d)
    }
    S[T.key]=B
  }
  return S
}
function no(o, y, f, r) {
  const S=new Map;
  for(const d of o)S.set(d.id, qa(d.roster.map(h=>h.playerId), y, f));
  const T=new Map;
  for(const d of f) {
    const h=o.map(H=>({id:H.id,val:S.get(H.id)?.[d.key]??0})), {
      mean:p
    }
    =Fh(h.map(H=>H.val)), w=[...h].sort((H, U)=> {
      if(d.isRate) {
        if(H.val===0&&U.val>0)return 1;
        if(U.val===0&&H.val>0)return-1
      }
      return d.higherIsBetter?U.val-H.val:H.val-U.val
    }).map(H=>H.id);
    T.set(d.key, {mean:p,ordered:w})
  }
  const B=Math.max(1, o.length), A=Math.max(1, Math.ceil(B/3)), _=Math.max(A+1, Math.ceil(B*2/3)), g=new Map;
  for(const d of o) {
    const h=S.get(d.id)??{}, p=[], w=[], H=[];
    for(const j of f) {
      const O=T.get(j.key), J=O.ordered.indexOf(d.id)+1, $=B<=1?"neutral":J<=A?"strength":J>_?"need":"neutral";
      $==="strength"&&w.push(j.key), $==="need"&&H.push(j.key), p.push({category:j,teamTotal:h[j.key]??0,leagueAvg:O.mean,rank:J,status:$})
    }
    const U=Math.round(d.roster.reduce((j, O)=>j+(r.get(O.playerId)?.compositeScore??40), 0));
    g.set(d.id, {teamId:d.id,totalValue:U,categories:p,strengths:w,needs:H})
  }
  return g
}
function Cp(o, y, f, r, S) {
  const T=!!(S&&S.size>0), B=qa(o.roster.map(w=>w.playerId), f, r, T?S:void 0), A=qa(y.roster.map(w=>w.playerId), f, r, T?S:void 0);
  let _=0, g=0, d=0;
  const h=[];
  for(const w of r) {
    const H=B[w.key]??0, U=A[w.key]??0;
    let j="tie";
    if(Math.abs(H-U)<5e-4)d+=1;
    else if(w.isRate&&(H===0||U===0))H>0&&U===0?(j="user", _+=1):U>0&&H===0?(j="opp", g+=1):d+=1;
    else {
      const G=w.higherIsBetter?H>U:H<U;
      j=G?"user":"opp", G?_+=1:g+=1
    }
    const O=H-U, J=Math.abs(O), $=w.isRate?J<=(w.key==="ERA"?.35:w.key==="WHIP"?.08:.018):J<=(T?3:12), k=O>0?"+":O<0?"-":"", ue=J<5e-4?"TIE":`${k}${w.decimals!==void 0?J.toFixed(w.decimals):Math.round(J)}`;
    h.push({category:w,userVal:H,oppVal:U,winner:j,isClose:$,marginText:ue})
  }
  const p=h.filter(w=>w.isClose);
  return {
    userWins:_, oppWins:g, ties:d, rows:h, swingCategories:p, usingRangeStats:T
  }
}

// ============================================================================
// Predictive 25-Week Fantasy Schedule & Daily Active Lineup Matchup Engine
// ============================================================================
function addDaysIso(isoDate, deltaDays) {
  const dt = new Date(`${isoDate}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function enumerateIsoDates(startDate, endDate) {
  const out = [];
  if (!startDate || !endDate || startDate > endDate) return out;
  let cur = startDate;
  for (let i = 0; i < 21 && cur <= endDate; i++) {
    out.push(cur);
    cur = addDaysIso(cur, 1);
  }
  return out;
}

/**
 * Generate 22 Regular Season + 3 Fantasy Playoff weeks (25 total, Mon-Sun)
 * finishing on or before Sept 22 so fantasy playoffs NEVER enter MLB's October postseason.
 */
function generateFantasySchedule(seasonYear, overrides = {}) {
  const yr = Number(seasonYear) || (new Date().getFullYear() + 1);
  // Last Sunday on or before September 22 (keeps all 25 weeks strictly inside MLB regular season)
  const anchor = new Date(Date.UTC(yr, 8, 22, 12, 0, 0));
  const dow = anchor.getUTCDay(); // 0 = Sun
  anchor.setUTCDate(anchor.getUTCDate() - dow);
  const week25End = anchor.toISOString().slice(0, 10);
  const week1Start = addDaysIso(week25End, -(25 * 7 - 1)); // Monday of Week 1

  const weeks = [];
  for (let i = 1; i <= 25; i++) {
    const defStart = addDaysIso(week1Start, (i - 1) * 7);
    const defEnd = addDaysIso(defStart, 6);
    const ov = overrides?.[String(i)] || overrides?.[i];
    const startDate = ov?.startDate || defStart;
    const endDate = ov?.endDate || defEnd;
    const isPlayoffs = i > 22;
    const playoffRound = i === 23 ? "Quarterfinals" : i === 24 ? "Semifinals" : i === 25 ? "Championship" : null;
    const tag = i === 1 ? "Opening Week" : i === 16 ? "All-Star Week" : playoffRound;
    const label = isPlayoffs
      ? `Playoffs Wk ${i - 22} (${playoffRound})`
      : `Week ${i}${tag ? ` • ${tag}` : ""}`;
    weeks.push({
      weekNum: i,
      season: yr,
      label,
      shortLabel: isPlayoffs ? `PO W${i - 22}` : `Wk ${i}`,
      isPlayoffs,
      playoffRound,
      defaultStart: defStart,
      defaultEnd: defEnd,
      startDate,
      endDate,
      isCustomDates: !!(ov && (ov.startDate !== defStart || ov.endDate !== defEnd))
    });
  }
  return weeks;
}

/**
 * Determine which MLB season the predictive matchup tracker should target
 * and return ONLY upcoming/current weeks (never past completed weeks).
 */
function getUpcomingFantasySchedule(leagueSeason, allOverrides = {}, refDate = new Date()) {
  const todayIso = refDate.toISOString().slice(0, 10);
  const nowYr = refDate.getUTCFullYear();
  let targetSeason = Math.max(Number(leagueSeason) || nowYr, nowYr);
  let full = generateFantasySchedule(targetSeason, allOverrides?.[String(targetSeason)] || {});
  // If we're in the offseason (past Playoff Week 3 end date), roll automatically to upcoming MLB season
  if (full[full.length - 1].endDate < todayIso) {
    targetSeason += 1;
    full = generateFantasySchedule(targetSeason, allOverrides?.[String(targetSeason)] || {});
  }
  const upcoming = full.filter((w) => w.endDate >= todayIso);
  const isOffseason = full[0].startDate > todayIso;
  return { season: targetSeason, isOffseason, allWeeks: full, upcomingWeeks: upcoming.length > 0 ? upcoming : full };
}

const MLB_SCHEDULE_CACHE = new Map();
const MLB_TEAM_ID_TO_ABBR = {
  108: "LAA", 109: "AZ", 110: "BAL", 111: "BOS", 112: "CHC", 113: "CIN", 114: "CLE", 115: "COL",
  116: "DET", 117: "HOU", 118: "KC", 119: "LAD", 120: "WSH", 121: "NYM", 133: "ATH", 134: "PIT",
  135: "SD", 136: "SEA", 137: "SF", 138: "STL", 139: "TB", 140: "TEX", 141: "TOR", 142: "MIN",
  143: "PHI", 144: "ATL", 145: "CWS", 146: "MIA", 147: "NYY", 158: "MIL"
};

async function fetchUpcomingMlbSchedule(startDate, endDate) {
  const key = `${startDate}_${endDate}`;
  if (MLB_SCHEDULE_CACHE.has(key)) return MLB_SCHEDULE_CACHE.get(key);
  const dates = enumerateIsoDates(startDate, endDate);
  const gamesByDate = new Map();
  dates.forEach((d) => gamesByDate.set(d, new Map()));
  let totalGames = 0;
  let isLiveSchedule = !1;
  try {
    const res = await fetch(`${_n}/schedule?sportId=1&startDate=${startDate}&endDate=${endDate}&gameType=R&hydrate=team`);
    if (res.ok) {
      const json = await res.json();
      for (const dayObj of json?.dates ?? []) {
        const dt = String(dayObj.date || "").slice(0, 10);
        if (!gamesByDate.has(dt)) gamesByDate.set(dt, new Map());
        const mapForDay = gamesByDate.get(dt);
        for (const g of dayObj.games ?? []) {
          if (g.gameType && g.gameType !== "R") continue;
          const away = g.teams?.away?.team;
          const home = g.teams?.home?.team;
          const aAbbr = away?.abbreviation || MLB_TEAM_ID_TO_ABBR[away?.id];
          const hAbbr = home?.abbreviation || MLB_TEAM_ID_TO_ABBR[home?.id];
          if (aAbbr) mapForDay.set(aAbbr, (mapForDay.get(aAbbr) || 0) + 1);
          if (hAbbr) mapForDay.set(hAbbr, (mapForDay.get(hAbbr) || 0) + 1);
          totalGames += 1;
        }
      }
      if (totalGames > 0) isLiveSchedule = !0;
    }
  } catch {}
  const out = { startDate, endDate, dates, gamesByDate, totalGames, isLiveSchedule };
  MLB_SCHEDULE_CACHE.set(key, out);
  return out;
}

const DAILY_HITTER_SLOTS = ["C", "SS", "2B", "3B", "1B", "OF", "OF", "OF", "Util", "Util"];
const IL_SLOTS = new Set(["IL", "IL10", "IL15", "IL60", "NA", "DTD-IL"]);

function teamGamesOnDate(abbr, dt, scheduleData) {
  if (!abbr || abbr === "FA" || abbr === "MLB") return 0;
  const normAbbr = abbr === "ARI" ? "AZ" : abbr === "OAK" ? "ATH" : abbr === "CHW" ? "CWS" : abbr === "WAS" ? "WSH" : abbr;
  if (scheduleData?.isLiveSchedule) {
    const dayMap = scheduleData.gamesByDate?.get(dt);
    return dayMap?.get(normAbbr) || dayMap?.get(abbr) || 0;
  }
  // Realistic fallback schedule when far-future MLB calendar isn't published yet (~6 games/7 days, Mon/Thu off-days)
  const dayOfWeek = new Date(`${dt}T12:00:00Z`).getUTCDay(); // 0=Sun,1=Mon..6=Sat
  const teamHash = normAbbr.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  if (dayOfWeek === 1 && teamHash % 2 === 0) return 0;
  if (dayOfWeek === 4 && teamHash % 2 === 1) return 0;
  return 1;
}

function projectTeamWeeklyLineup(team, playersById, playerEvals, scheduleData) {
  const dates = scheduleData?.dates?.length ? scheduleData.dates : enumerateIsoDates("2027-04-05", "2027-04-11");
  const numDays = Math.max(1, dates.length);
  const rosterItems = (team?.roster || [])
    .map((entry) => ({ entry, player: playersById.get(entry.playerId) }))
    .filter((x) => !!x.player && !IL_SLOTS.has(String(x.entry.slot || "").toUpperCase()));

  const hitters = rosterItems
    .filter(({ player: p }) => p.isHitter && !(p.isPitcher && !p.isHitter))
    .sort((a, b) => (playerEvals.get(b.player.id)?.compositeScore ?? 40) - (playerEvals.get(a.player.id)?.compositeScore ?? 40));
  const pitchers = rosterItems
    .filter(({ player: p }) => p.isPitcher)
    .sort((a, b) => (playerEvals.get(b.player.id)?.compositeScore ?? 40) - (playerEvals.get(a.player.id)?.compositeScore ?? 40));

  const hitterUsage = new Map();
  hitters.forEach(({ player: p }) => hitterUsage.set(p.id, { player: p, activeGames: 0, benchedGames: 0, role: "Hitter" }));
  let activeBatterGames = 0;
  let benchedBatterGames = 0;

  // Simulate each day: fill active starting slots first; excess hitters sit on bench (0 credit!)
  for (const dt of dates) {
    const avail = [];
    for (const { player: p } of hitters) {
      const g = teamGamesOnDate(p.proTeam, dt, scheduleData);
      if (g > 0) avail.push({ player: p, gamesToday: g });
    }
    const usedIds = new Set();
    for (const slot of DAILY_HITTER_SLOTS) {
      const pick = avail.find((cand) => !usedIds.has(cand.player.id) && (slot === "Util" || cand.player.positions.includes(slot)));
      if (pick) {
        usedIds.add(pick.player.id);
        hitterUsage.get(pick.player.id).activeGames += pick.gamesToday;
        activeBatterGames += pick.gamesToday;
      }
    }
    for (const cand of avail) {
      if (!usedIds.has(cand.player.id)) {
        hitterUsage.get(cand.player.id).benchedGames += cand.gamesToday;
        benchedBatterGames += cand.gamesToday;
      }
    }
  }

  // Aggregate hitter stats from ACTIVE games only
  const totals = { R: 0, H: 0, HR: 0, RBI: 0, SB: 0, BB: 0, AVG: 0, OBP: 0, SLG: 0, OPS: 0, W: 0, QS: 0, SV: 0, HLD: 0, SVH: 0, K: 0, ERA: 0, WHIP: 0 };
  let sumAb = 0, sumPa = 0, sumAvg = 0, sumObp = 0, sumSlg = 0;
  for (const rec of hitterUsage.values()) {
    if (rec.activeGames <= 0) continue;
    const p = rec.player;
    const st = p.proj2027?.stats || p.stats || {};
    const vol = p.proj2027?.volume || p.volume || {};
    const baseG = Math.max(40, vol.gp || Math.round((vol.pa || 450) / 4.1) || 140);
    const scale = rec.activeGames / baseG;
    const ab = (vol.ab || Math.round((vol.pa || 450) * 0.88)) * scale;
    const pa = (vol.pa || 450) * scale;
    sumAb += ab;
    sumPa += pa;
    sumAvg += (st.AVG || 0.245) * ab;
    sumObp += (st.OBP || 0.315) * pa;
    sumSlg += (st.SLG || 0.405) * ab;
    for (const k of ["R", "H", "HR", "RBI", "SB", "BB"]) totals[k] += (st[k] || 0) * scale;
  }
  totals.AVG = sumAb > 0 ? sumAvg / sumAb : 0;
  totals.OBP = sumPa > 0 ? sumObp / sumPa : 0;
  totals.SLG = sumAb > 0 ? sumSlg / sumAb : 0;
  totals.OPS = totals.OBP + totals.SLG;

  // Simulate Pitcher daily rotation (SPs rotate in on start days; RPs fill active RP/P slots; excess sit on bench)
  const spCap = Math.max(6, Math.round(numDays * 1.85)); // ~13 active SP starts in a 7-day week
  const rpCap = Math.max(6, Math.round(numDays * 2.15)); // ~15 active RP appearances in a 7-day week
  let remSp = spCap;
  let remRp = rpCap;
  let activeSpStarts = 0;
  let activeRpApps = 0;
  let benchedPitchers = 0;
  let sumIp = 0, sumEr = 0, sumWh = 0;
  const pitcherBreakdown = [];

  for (const { player: p } of pitchers) {
    const st = p.proj2027?.stats || p.stats || {};
    const vol = p.proj2027?.volume || p.volume || {};
    let teamG = 0;
    for (const dt of dates) teamG += teamGamesOnDate(p.proTeam, dt, scheduleData);
    const isSp = p.positions.includes("SP") && (vol.gs >= 3 || !p.positions.includes("RP"));
    if (isSp) {
      const baseGs = Math.max(10, vol.gs || Math.round((vol.ip || 140) / 5.5) || 26);
      const expectedStarts = (teamG / 5) * Math.min(1, baseGs / 26);
      const activeStarts = Math.min(expectedStarts, remSp);
      remSp = Math.max(0, remSp - activeStarts);
      if (activeStarts > 0.05) {
        activeSpStarts += activeStarts;
        const scale = activeStarts / baseGs;
        const ip = (vol.ip || baseGs * 5.4) * scale;
        sumIp += ip;
        sumEr += ((st.ERA || 4.0) * ip) / 9;
        sumWh += (st.WHIP || 1.24) * ip;
        for (const k of ["W", "QS", "SV", "HLD", "SVH", "K"]) totals[k] += (st[k] || 0) * scale;
        pitcherBreakdown.push({ player: p, activeGames: Number(activeStarts.toFixed(1)), benchedGames: 0, role: "SP" });
      } else {
        benchedPitchers += 1;
        pitcherBreakdown.push({ player: p, activeGames: 0, benchedGames: Number(expectedStarts.toFixed(1)), role: "SP" });
      }
    } else {
      const baseGp = Math.max(20, vol.gp || Math.round(vol.ip || 55) || 60);
      const expectedApps = teamG * 0.43;
      const activeApps = Math.min(expectedApps, remRp);
      remRp = Math.max(0, remRp - activeApps);
      if (activeApps > 0.05) {
        activeRpApps += activeApps;
        const scale = activeApps / baseGp;
        const ip = (vol.ip || baseGp * 1.0) * scale;
        sumIp += ip;
        sumEr += ((st.ERA || 3.6) * ip) / 9;
        sumWh += (st.WHIP || 1.18) * ip;
        for (const k of ["W", "QS", "SV", "HLD", "SVH", "K"]) totals[k] += (st[k] || 0) * scale;
        pitcherBreakdown.push({ player: p, activeGames: Number(activeApps.toFixed(1)), benchedGames: 0, role: "RP" });
      } else {
        benchedPitchers += 1;
        pitcherBreakdown.push({ player: p, activeGames: 0, benchedGames: Number(expectedApps.toFixed(1)), role: "RP" });
      }
    }
  }
  totals.ERA = sumIp > 0 ? (sumEr * 9) / sumIp : 0;
  totals.WHIP = sumIp > 0 ? sumWh / sumIp : 0;

  return {
    totals,
    activeBatterGames,
    benchedBatterGames,
    activeSpStarts: Number(activeSpStarts.toFixed(1)),
    activeRpApps: Number(activeRpApps.toFixed(1)),
    benchedPitchers,
    projectedIp: Number(sumIp.toFixed(1)),
    playerBreakdown: [...Array.from(hitterUsage.values()), ...pitcherBreakdown]
  };
}

function predictWeeklyMatchup(userTeam, oppTeam, playersById, enabledCats, playerEvals, scheduleData, weekInfo) {
  const userLineup = projectTeamWeeklyLineup(userTeam, playersById, playerEvals, scheduleData);
  const oppLineup = projectTeamWeeklyLineup(oppTeam, playersById, playerEvals, scheduleData);
  let userWins = 0, oppWins = 0, ties = 0;
  const rows = [];
  for (const cat of enabledCats) {
    const uVal = userLineup.totals[cat.key] ?? 0;
    const oVal = oppLineup.totals[cat.key] ?? 0;
    let winner = "tie";
    if (Math.abs(uVal - oVal) < (cat.isRate ? 0.002 : 0.35)) {
      ties += 1;
    } else if (cat.isRate && (uVal === 0 || oVal === 0)) {
      if (uVal > 0 && oVal === 0) { winner = "user"; userWins += 1; }
      else if (oVal > 0 && uVal === 0) { winner = "opp"; oppWins += 1; }
      else ties += 1;
    } else {
      const uBetter = cat.higherIsBetter ? uVal > oVal : uVal < oVal;
      winner = uBetter ? "user" : "opp";
      uBetter ? (userWins += 1) : (oppWins += 1);
    }
    const diff = uVal - oVal;
    const absDiff = Math.abs(diff);
    const isClose = cat.isRate
      ? absDiff <= (cat.key === "ERA" ? 0.32 : cat.key === "WHIP" ? 0.07 : 0.015)
      : absDiff <= (cat.key === "HR" || cat.key === "SB" || cat.key === "W" || cat.key === "SV" || cat.key === "QS" ? 1.8 : 6.5);
    const sign = diff > 0 ? "+" : diff < 0 ? "-" : "";
    const marginText = absDiff < (cat.isRate ? 0.002 : 0.35)
      ? "TIE"
      : `${sign}${cat.decimals !== void 0 ? absDiff.toFixed(cat.decimals) : absDiff.toFixed(1).replace(/\.0$/, "")}`;
    rows.push({ category: cat, userVal: uVal, oppVal: oVal, winner, isClose, marginText });
  }
  return {
    userWins,
    oppWins,
    ties,
    rows,
    swingCategories: rows.filter((x) => x.isClose),
    isPredictive: !0,
    usingLiveSchedule: !!scheduleData?.isLiveSchedule,
    weekInfo,
    userLineup,
    oppLineup
  };
}

// ============================================================================
// Season Archive & New-Season Rollover (2026 -> 2027 -> 2028 -> ...)
// ============================================================================
function createSeasonArchive(league) {
  const playerCount = (league.teams || []).reduce((sum, t) => sum + (t.roster?.length || 0), 0);
  const notesCount = Object.keys(league.playerNotes || {}).length + (league.leagueNotes?.length || 0);
  return {
    id: `arch-${league.season}-${Date.now()}`,
    season: league.season,
    archivedAt: new Date().toISOString(),
    leagueName: league.leagueName,
    teamCount: league.teams?.length || 0,
    playerCount,
    notesCount,
    watchlistCount: league.watchlist?.length || 0,
    snapshot: {
      season: league.season,
      leagueName: league.leagueName,
      yahooLeagueId: league.yahooLeagueId || "",
      enabledCategoryKeys: [...(league.enabledCategoryKeys || [])],
      keeperRules: { ...(league.keeperRules || {}) },
      teams: JSON.parse(JSON.stringify(league.teams || [])),
      draftPlan: JSON.parse(JSON.stringify(league.draftPlan || {})),
      playerNotes: JSON.parse(JSON.stringify(league.playerNotes || {})),
      leagueNotes: JSON.parse(JSON.stringify(league.leagueNotes || [])),
      watchlist: [...(league.watchlist || [])],
      savedTrades: JSON.parse(JSON.stringify(league.savedTrades || []))
    }
  };
}

function rolloverToNextSeason(league, opts = {}) {
  const nextSeason = Number(opts.nextSeason) || (Number(league.season) || new Date().getFullYear()) + 1;
  const keepArchive = opts.archiveFirst !== !1;
  const clearRosters = opts.clearRosters !== !1;
  const removeOppTeams = !!opts.removeOpponentTeams;
  const clearDraft = opts.clearDraft !== !1;
  const clearNotesWatch = opts.clearNotesWatchlist !== !1;

  const prevArchives = Array.isArray(league.seasonArchives) ? league.seasonArchives : [];
  const nextArchives = keepArchive ? [createSeasonArchive(league), ...prevArchives] : prevArchives;

  const baseTeams = removeOppTeams
    ? (league.teams || []).filter((t) => t.isUser)
    : (league.teams || []);
  const nextTeams = (baseTeams.length > 0 ? baseTeams : league.teams.slice(0, 1)).map((t) => ({
    ...t,
    wins: 0,
    losses: 0,
    ties: 0,
    roster: clearRosters ? [] : t.roster
  }));

  const sched = generateFantasySchedule(nextSeason, {});
  const w1 = sched[0];
  return {
    ...league,
    season: nextSeason,
    updatedAt: new Date().toISOString(),
    teams: nextTeams,
    seasonArchives: nextArchives,
    weekDateOverrides: { ...(league.weekDateOverrides || {}) },
    activeMatchup: {
      opponentTeamId: nextTeams.find((t) => !t.isUser)?.id || "",
      weekNum: 1,
      startDate: w1.startDate,
      endDate: w1.endDate,
      weekLabel: w1.label
    },
    draftPlan: clearDraft
      ? { rounds: 18, draftSlot: 1, snake: !0, syncKeepers: !0, myPicks: {}, takenIds: [], queueIds: [], otherKeepers: [], cheatSheet: [] }
      : league.draftPlan,
    savedTrades: clearDraft ? [] : (league.savedTrades || []),
    playerNotes: clearNotesWatch ? {} : (league.playerNotes || {}),
    leagueNotes: clearNotesWatch ? [] : (league.leagueNotes || []),
    watchlist: clearNotesWatch ? [] : (league.watchlist || [])
  };
}
function Wh(o, y, f, r, S, T, B, A) {
  const _=new Set;
  for(const j of y)for(const O of j.roster)_.add(O.playerId);
  const g=T.get(f.id), d=new Set(g?.needs??[]), h=new Set(B), p=new Set(A?.watchlistIds??[]), w=new Map(o.map(j=>[j.id, j])), H=f.roster.filter(j=>!["IL", "IL10", "IL15", "IL60"].includes((j.slot||"").toUpperCase())).map(j=>({player:w.get(j.playerId),evaluation:S.get(j.playerId)})).filter(j=>!!(j.player&&j.evaluation)).sort((j, O)=>j.evaluation.compositeScore-O.evaluation.compositeScore), U=[];
  for(const j of o) {
    if(_.has(j.id)||A?.watchlistOnly&&!p.has(j.id)||A?.prospectsOnly&&!j.isProspect||A?.positionFilter&&A.positionFilter!=="ALL"&&!j.positions.includes(A.positionFilter))continue;
    if(A?.searchQuery) {
      const oe=A.searchQuery.toLowerCase();
      if(!j.name.toLowerCase().includes(oe)&&!j.proTeam.toLowerCase().includes(oe)&&!j.positions.some(ge=>ge.toLowerCase().includes(oe)))continue
    }else if(j.volume.pa<25&&j.volume.ip<8&&!p.has(j.id))continue;
    const O=S.get(j.id);
    if(!O)continue;
    let J=O.compositeScore*.88;
    const $=[], k=[], ue=[];
    for(const[oe, ge]of Object.entries(O.categoryZ))ge>=.45&&(d.has(oe)&&(J+=Math.min(8, ge*4), k.push(oe)), h.has(oe)&&(J+=Math.min(7, ge*3.8), ue.push(oe)));
    if(ue.length>0&&$.push(`Targets active swing categories: ${ue.join(", ")}`), k.length>0&&$.push(`Fills team needs: ${k.join(", ")}`), O.isHot&&(J+=6, $.push("Hot over recent stretch")), $.length===0) {
      const oe=Object.entries(O.categoryZ).filter(([, ge])=>ge>=.5).sort((ge, V)=>V[1]-ge[1]).slice(0, 3).map(([ge])=>ge);
      $.push(oe.length>0?`Strong live MLB production in ${oe.join(", ")}`:`Rank #${O.impliedRank} overall MLB value (${O.tier})`)
    }
    const G=H[0], z=H.find(oe=>oe.player.isPitcher===j.isPitcher), X=z&&G&&z.evaluation.compositeScore<=G.evaluation.compositeScore+12?z:G, ee=X? {
      player:X.player, evaluation:X.evaluation, netGain:Math.round(O.compositeScore-X.evaluation.compositeScore)
    }:void 0;
    ee&&ee.netGain>4&&(J+=Math.min(7, ee.netGain*.45));
    const he=Math.round(Bi(J, 12, 99)), xe=he>=82?"Must Add":he>=68?"Strong Add":he>=54?"Streamer / Spec":"Watchlist", Be=xe==="Must Add"?"High Priority Waiver Claim":xe==="Strong Add"?"Solid Waiver Add":"Free Agent / Speculative Add";
    U.push({
      player:j, evaluation:O, pickupScore:he, priorityTier:xe, reasons:$, helpedCategories:k, swingHits:ue, suggestedDrop:ee, claimAdvice:Be
    })
  }
  return U.sort((j, O)=>O.pickupScore-j.pickupScore), U.slice(0, A?.limit??60)
}
function to(o, y, f, r, S) {
  const maxHit=Math.max(0, Number(f?.maxHittingKeepers??Math.ceil((f?.maxKeepers??10)/2)));
  const maxPit=Math.max(0, Number(f?.maxPitchingKeepers??Math.floor((f?.maxKeepers??10)/2)));
  const totalMax=maxHit+maxPit;
  const B=[];
  for(const p of o.roster) {
    const w=y.get(p.playerId);
    if(!w)continue;
    const H=r.get(w.id)?? {
      playerId:w.id, compositeScore:50, totalZ:0, categoryZ:{}, tier:"Solid", impliedRank:150, isHot:!1
    };
    const isPitOnly=w.isPitcher&&!w.isHitter;
    const X=H.compositeScore;
    const ee=`${H.compositeScore}/100 value (${H.tier})`;
    B.push({
      entry:p, player:w, evaluation:H, isPitcherGroup:isPitOnly, selected:!!(p.selectedKeeper||p.isKeeper), eligible:!0, keeperCost:0, marketValue:H.compositeScore, surplusScore:X, surplusLabel:ee
    });
  }
  B.sort((a, b)=>b.surplusScore-a.surplusScore);
  const A=B.filter(p=>p.selected);
  const selectedHitters=A.filter(p=>!p.isPitcherGroup);
  const selectedPitchers=A.filter(p=>p.isPitcherGroup);
  const _=Number(A.reduce((sum, w)=>sum+w.surplusScore, 0).toFixed(1));
  return {
    evaluations:B,
    hitterEvals:B.filter(p=>!p.isPitcherGroup),
    pitcherEvals:B.filter(p=>p.isPitcherGroup),
    selectedKeepers:A,
    selectedHitters,
    selectedPitchers,
    maxHittingKeepers:maxHit,
    maxPitchingKeepers:maxPit,
    totalMaxKeepers:totalMax,
    totalSurplus:_,
    totalSalaryUsed:0,
    remainingSalary:0,
    roundConflicts:[],
    isOverHitterLimit:selectedHitters.length>maxHit,
    isOverPitcherLimit:selectedPitchers.length>maxPit,
    isOverLimit:selectedHitters.length>maxHit||selectedPitchers.length>maxPit||A.length>totalMax,
    isOverBudget:!1
  }
}
function Ep(o, y) {
  const maxHit=Math.max(0, Number(y?.maxHittingKeepers??Math.ceil((y?.maxKeepers??10)/2)));
  const maxPit=Math.max(0, Number(y?.maxPitchingKeepers??Math.floor((y?.maxKeepers??10)/2)));
  const sorted=[...o].sort((a, b)=>b.surplusScore-a.surplusScore);
  const topHit=sorted.filter(x=>!x.isPitcherGroup).slice(0, maxHit).map(x=>x.player.id);
  const topPit=sorted.filter(x=>x.isPitcherGroup).slice(0, maxPit).map(x=>x.player.id);
  return [...topHit, ...topPit];
}
function Lh(o) {
  return!o||o<1||o>20?0:Math.round(92*Math.exp(-.15*(o-1)))
}
function Ph(o, y, f, r, S, T, B, A, _, g) {
  const d=no(o, T, B, A), h=new Set(d.get(y.id)?.needs??[]), p=new Set(d.get(f.id)?.needs??[]), w=r.map(P=>T.get(P)).filter(P=>!!P), H=S.map(P=>T.get(P)).filter(P=>!!P);
  const myKept=y.roster.filter(P=>P.selectedKeeper||P.isKeeper).map(P=>T.get(P.playerId)).filter(Boolean);
  const openPosSet=myKept.length>0?new Set(computeKeeperCoreAnalysis(myKept, B, A).posCoverage.filter(x=>x.missing>0).map(x=>x.pos)):new Set;
  const sumBy=(arr, fn)=>arr.reduce((acc, pl)=>acc+fn(pl), 0);
  const projGive=Math.round(sumBy(w, pl=>pl.projScore??A.get(pl.id)?.projOnlyScore??50)), projRec=Math.round(sumBy(H, pl=>pl.projScore??A.get(pl.id)?.projOnlyScore??50));
  const ecrGive=Math.round(sumBy(w, pl=>pl.ecrScore??50)), ecrRec=Math.round(sumBy(H, pl=>pl.ecrScore??50));
  const scarGive=Number(sumBy(w, pl=>pl.scarcityBonus??0).toFixed(1)), scarRec=Number(sumBy(H, pl=>pl.scarcityBonus??0).toFixed(1));
  const dynGive=Math.round(sumBy(w, pl=>pl.dynastyScore??50)), dynRec=Math.round(sumBy(H, pl=>pl.dynastyScore??50));
  const expGive=Math.round(sumBy(w, pl=>pl.grades?.expectedScore??50)), expRec=Math.round(sumBy(H, pl=>pl.grades?.expectedScore??50));
  const posNeedHits=H.filter(pl=>pl.positions.some(ps=>openPosSet.has(ps))).length-w.filter(pl=>pl.positions.some(ps=>openPosSet.has(ps))).length;
  const U=w.reduce((P, je)=>P+(A.get(je.id)?.compositeScore??50), 0), j=H.reduce((P, je)=>P+(A.get(je.id)?.compositeScore??50), 0), O=w.length>H.length&&H.length===1?6:H.length>w.length&&w.length===1?-6:0, needsAdj=Math.round(posNeedHits*3.5), J=Math.round(U+Lh(g?.givePickRound)), $=Math.round(j+Lh(g?.receivePickRound)+O+needsAdj), k=$-J, ue=Math.max(10, Math.min(100, Math.round(100-Math.abs(k)/Math.max(40, (J+$)/2)*165)));
  let G="Fair Deal";
  k>=14?G="Clear Win":k>=5?G="Slight Edge":k<=-14?G="Avoid":k<=-5&&(G="Slight Overpay");
  const z=y.roster.map(P=>P.playerId), X=[...z.filter(P=>!r.includes(P)), ...S], ee=f.roster.map(P=>P.playerId), he=[...ee.filter(P=>!S.includes(P)), ...r], be=qa(z, T, B), xe=qa(X, T, B), Be=qa(ee, T, B), oe=qa(he, T, B), ge=(P, je, I)=>B.map(fe=> {
    const ht=P[fe.key]??0, Yt=je[fe.key]??0, Ct=Yt-ht, ft=fe.higherIsBetter?Ct>5e-4:Ct<-5e-4;
    return {
      category:fe, before:ht, after:Yt, delta:Ct, improved:ft, beforeFormatted:ya(ht, fe), afterFormatted:ya(Yt, fe), wasNeed:I.has(fe.key)
    }
  }), V=ge(be, xe, h), te=ge(Be, oe, p), ie=to(y, T, _, A, o.length), ye=to(f, T, _, A, o.length), Se=w.reduce((P, je)=>P+Math.max(0, ie.evaluations.find(I=>I.player.id===je.id)?.surplusScore??0), 0), tt=H.reduce((P, je)=>P+Math.max(0, ye.evaluations.find(I=>I.player.id===je.id)?.surplusScore??0), 0), Q=Number((tt-Se).toFixed(1)), re=[], v=V.filter(P=>P.improved&&P.wasNeed).map(P=>P.category.key), Z=te.filter(P=>P.improved&&P.wasNeed).map(P=>P.category.key);
  v.length>0&&re.push(`Directly upgrades your team weaknesses in ${v.join(", ")}.`), Z.length>0&&re.push(`Strong acceptance appeal: boosts ${f.name}'s weak spots in ${Z.join(", ")}.`), Q>=2?re.push(`Keeper win: adds +${Q} keeper surplus value.`):Q<=-2&&re.push(`Keeper caution: gives away ${Math.abs(Q)} keeper surplus value.`), w.length>H.length&&H.length>0&&re.push("Consolidates roster spots so you can scoop a top free agent.");
  const ce=[...w.map(P=>P.name), ...g?.givePickRound?[`Rd ${g.givePickRound} Pick`]:[]].join(" + "), ae=[...H.map(P=>P.name), ...g?.receivePickRound?[`Rd ${g.receivePickRound} Pick`]:[]].join(" + "), Ee=`Hey ${f.manager||f.name} — looks like your squad could use a boost in ${Z.length>0?Z.join("/"):"category balance"}. Would you consider ${ce||"my side"} for ${ae||"your side"}? Helps both of us where we're thin.`;
  const breakdown= {
    projDelta:projRec-projGive, ecrDelta:ecrRec-ecrGive, scarcityDelta:Number((scarRec-scarGive).toFixed(1)), dynastyDelta:dynRec-dynGive, expectedDelta:expRec-expGive, posNeedHits, needsHits:v.length
  };
  Math.abs(breakdown.expectedDelta)>=6&&re.push(breakdown.expectedDelta>0?`Expected performance win (+${breakdown.expectedDelta} xStats/Statcast edge — strong buy-low upside).`:`Expected performance caution (${breakdown.expectedDelta} xStats/Statcast edge — watch for regression).`);
  Math.abs(breakdown.scarcityDelta)>=2&&re.push(breakdown.scarcityDelta>0?`Position scarcity win (+${breakdown.scarcityDelta}): acquiring scarcer positional eligibility.`:`Position scarcity cost (${breakdown.scarcityDelta}): giving up scarcer positions.`);
  Math.abs(breakdown.ecrDelta)>=6&&re.push(breakdown.ecrDelta>0?`ECR consensus edge (+${breakdown.ecrDelta} ECR value).`:`ECR consensus caution (${breakdown.ecrDelta} ECR value).`);
  posNeedHits>0&&re.push(`Fills ${posNeedHits} open post-keeper roster position${posNeedHits>1?"s":""}.`);
  return {
    givePlayers:w, receivePlayers:H, breakdown, givePickRound:g?.givePickRound, receivePickRound:g?.receivePickRound, giveValue:J, receiveValue:$, netValueDelta:k, fairnessScore:ue, verdict:G, userCategoryDeltas:V, partnerCategoryDeltas:te, keeperSurplusDelta:Q, insights:re, pitchText:Ee
  }
}
function buildYahooLeagueUrl(rawId) {
  const s = String(rawId || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  const digits = s.replace(/[^0-9]/g, "");
  return digits ? `https://baseball.fantasysports.yahoo.com/b1/${digits}` : "";
}
function Ap(o, y, f, r, S, T) {
  const B=no(o, f, r, S), A=new Set(B.get(y.id)?.needs??[]), _=new Set(B.get(y.id)?.strengths??[]), g=[];
  const byVal=(a, b)=>(S.get(b.id)?.compositeScore??0)-(S.get(a.id)?.compositeScore??0);
  const d=y.roster.map(h=>f.get(h.playerId)).filter(h=>!!(h&&(S.get(h.id)?.compositeScore??0)>=44)).sort(byVal).slice(0, 14);
  const makePairs=(arr, maxPairs=28)=> {
    const out=[];
    for(let i=0; i<arr.length; i++) {
      for(let j=i+1; j<arr.length; j++) {
        const va=S.get(arr[i].id)?.compositeScore??50, vb=S.get(arr[j].id)?.compositeScore??50;
        out.push({players:[arr[i], arr[j]], totalVal:va+vb});
      }
    }
    return out.sort((a, b)=>b.totalVal-a.totalVal).slice(0, maxPairs);
  };
  const makeTrios=(arr, maxTrios=12)=> {
    const out=[];
    const sub=arr.slice(0, 8);
    for(let i=0; i<sub.length; i++) {
      for(let j=i+1; j<sub.length; j++) {
        for(let k=j+1; k<sub.length; k++) {
          const v=(S.get(sub[i].id)?.compositeScore??50)+(S.get(sub[j].id)?.compositeScore??50)+(S.get(sub[k].id)?.compositeScore??50);
          out.push({players:[sub[i], sub[j], sub[k]], totalVal:v});
        }
      }
    }
    return out.sort((a, b)=>b.totalVal-a.totalVal).slice(0, maxTrios);
  };
  const evalPkg=(h, pNeeds, giveArr, recArr, dealType, structureGroup)=> {
    const sumZ=(arr, key)=>arr.reduce((acc, pl)=>acc+(S.get(pl.id)?.categoryZ?.[key]??0), 0);
    let myGain=0, partGain=0;
    const ue=[], G=[];
    for(const he of r) {
      const recZ=sumZ(recArr, he.key), givZ=sumZ(giveArr, he.key);
      if(A.has(he.key)&&recZ-givZ>=0.38){myGain+=recZ-givZ;ue.push(he.key)}
      if(pNeeds.has(he.key)&&givZ-recZ>=0.38){partGain+=givZ-recZ;G.push(he.key)}
      if(_.has(he.key)&&givZ>=0.65&&pNeeds.has(he.key)){partGain+=0.3}
    }
    if(myGain<=0.25&&A.size>0)return null;
    const z=Ph(o, y, h, giveArr.map(x=>x.id), recArr.map(x=>x.id), f, r, S, T);
    if(z.fairnessScore<62)return null;
    const X=Math.min(98, Math.round(z.fairnessScore*0.44+Math.min(34, myGain*12)+Math.min(24, partGain*10)+(z.netValueDelta>=0?4:0)+(giveArr.length>recArr.length?2:0)));
    const recNames=recArr.map(x=>x.name).join(" + "), givNames=giveArr.map(x=>x.name).join(" + ");
    return {
      id:`sug-${h.id}-${dealType}-${giveArr.map(x=>x.id).join("_")}-${recArr.map(x=>x.id).join("_")}`,
      partnerTeam:h, givePlayers:giveArr, receivePlayers:recArr, dealType, structureGroup, fitScore:X, analysis:z,
      headline:ue.length>0?`${dealType}: Get ${recNames} for ${ue.slice(0,3).join(", ")}`:`${dealType}: Swap ${givNames} for ${recNames}`,
      whyPartnerAccepts:G.length>0?`${h.name} needs ${G.slice(0,3).join(", ")} and gains immediate value from ${givNames}.`:`Balanced ${dealType} deal (${z.fairnessScore}% fair) upgrading both rosters.`
    };
  };

  const myPairs=makePairs(d, 26);
  const myTrios=makeTrios(d.slice(2), 10);

  for(const h of o) {
    if(h.id===y.id||h.roster.length===0)continue;
    const p=new Set(B.get(h.id)?.needs??[]);
    const w=h.roster.map(U=>f.get(U.playerId)).filter(U=>!!(U&&(S.get(U.id)?.compositeScore??0)>=45)).sort(byVal).slice(0, 14);
    if(w.length===0)continue;
    const oppPairs=makePairs(w, 26);
    const oppTrios=makeTrios(w.slice(2), 10);
    const bestByGroup={};
    const consider=cand=> {
      if(!cand)return;
      const cur=bestByGroup[cand.structureGroup];
      if(!cur||cand.fitScore>cur.fitScore)bestByGroup[cand.structureGroup]=cand;
    };

    // 1) 1-for-1
    for(const U of d) {
      const vU=S.get(U.id)?.compositeScore??50;
      for(const O of w) {
        const vO=S.get(O.id)?.compositeScore??50;
        if(Math.abs(vU-vO)>15)continue;
        consider(evalPkg(h, p, [U], [O], "1-for-1", "1-for-1"));
      }
    }
    // 2) Many-for-1 (2-for-1 consolidation for a star)
    for(const O of w.slice(0, 7)) {
      const vO=S.get(O.id)?.compositeScore??50;
      if(vO<66)continue;
      for(const pair of myPairs) {
        // Account for realistic 2-for-1 premium (2 good players for 1 star)
        const diff=(vO+6)-pair.totalVal;
        if(diff<-42||diff>16)continue;
        consider(evalPkg(h, p, pair.players, [O], "2-for-1", "many-for-1"));
      }
    }
    // 3) 1-for-Many (1-for-2 splitting a star into 2 needed starters)
    for(const U of d.slice(0, 7)) {
      const vU=S.get(U.id)?.compositeScore??50;
      if(vU<66)continue;
      for(const pair of oppPairs) {
        const diff=(pair.totalVal-6)-vU;
        if(diff<-16||diff>42)continue;
        consider(evalPkg(h, p, [U], pair.players, "1-for-2", "1-for-many"));
      }
    }
    // 4) Many-for-Many (2-for-2, 3-for-2, 2-for-3)
    for(const mp of myPairs.slice(0, 16)) {
      for(const op of oppPairs.slice(0, 16)) {
        if(Math.abs(mp.totalVal-op.totalVal)>16)continue;
        consider(evalPkg(h, p, mp.players, op.players, "2-for-2", "many-for-many"));
      }
    }
    for(const mt of myTrios.slice(0, 8)) {
      for(const op of oppPairs.slice(0, 10)) {
        if(Math.abs(mt.totalVal-op.totalVal)>26)continue;
        consider(evalPkg(h, p, mt.players, op.players, "3-for-2", "many-for-many"));
      }
    }
    for(const mp of myPairs.slice(0, 10)) {
      for(const ot of oppTrios.slice(0, 8)) {
        if(Math.abs(mp.totalVal-ot.totalVal)>26)continue;
        consider(evalPkg(h, p, mp.players, ot.players, "2-for-3", "many-for-many"));
      }
    }

    for(const deal of Object.values(bestByGroup))g.push(deal);
  }
  return g.sort((a, b)=>b.fitScore-a.fitScore).slice(0, 36);
}
const _p = "https://www.googleapis.com/auth/drive.file";
const qh = "https://accounts.google.com/gsi/client";
const GDRIVE_TOKEN_KEY = "rosteriq_gdrive_token_v1";
let Ui = null;
let hu = 0;
function restoreDriveToken() {
  try {
    const raw = localStorage.getItem(GDRIVE_TOKEN_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed?.accessToken && Number(parsed.expiresAt) > Date.now() + 60000) {
      Ui = parsed.accessToken;
      hu = Number(parsed.expiresAt);
    }
  } catch {}
}
restoreDriveToken();
function persistDriveToken(token, expiresAt) {
  Ui = token;
  hu = expiresAt;
  try {
    if (token && expiresAt) {
      localStorage.setItem(GDRIVE_TOKEN_KEY, JSON.stringify({ accessToken: token, expiresAt }));
    } else {
      localStorage.removeItem(GDRIVE_TOKEN_KEY);
    }
  } catch {}
}
function Dp() {
  return window.google?.accounts?.oauth2
  ? Promise.resolve()
  : new Promise((o, y) => {
    const f = document.querySelector(`script[src="${qh}"]`);
    if (f) {
      f.addEventListener("load", () => o(), { once: !0 });
      f.addEventListener("error", () => y(new Error("Failed to load Google Sign-In script.")), { once: !0 });
      return;
    }
    const r = document.createElement("script");
    r.src = qh;
    r.async = !0;
    r.defer = !0;
    r.onload = () => o();
    r.onerror = () => y(new Error("Failed to load Google Identity Services script."));
    document.head.appendChild(r);
  });
}
function Op() {
  if (!Ui) restoreDriveToken();
  return !!(Ui && Date.now() < hu - 30000);
}
function Rp() {
  persistDriveToken(null, 0);
}
async function fetchDriveUserEmail(token) {
  try {
    const res = await fetch("https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)", {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return data?.user?.emailAddress || null;
  } catch {
    return null;
  }
}
async function ey(o, y = !0, loginHint = "") {
  if (!o.trim()) throw new Error("Enter your Google OAuth Client ID first.");
  if (!Ui) restoreDriveToken();
  if (Ui && Date.now() < hu - 60000) return Ui;
  await Dp();
  const f = window.google?.accounts?.oauth2;
  if (!f) throw new Error("Google Identity Services failed to initialize.");
  return new Promise((r, S) => {
    const opts = {
      client_id: o.trim(), scope: _p, callback: (B) => {
        if (B.error || !B.access_token) {
          S(new Error(B.error_description || B.error || "Google sign-in was cancelled or failed."));
          return;
        }
        const exp = Date.now() + Number(B.expires_in || 3500) * 1000;
        persistDriveToken(B.access_token, exp);
        r(B.access_token);
      }, error_callback: (err) => {
        S(new Error(err?.message || err?.type || "Google sign-in popup was blocked or cancelled."));
      }
    };
    if (loginHint) opts.hint = loginHint;
    f.initTokenClient(opts).requestAccessToken({ prompt: y ? "select_account" : "" });
  });
}
async function ty(o, y) {
  const f=encodeURIComponent(`name='${y.replace(/'/g,"\\'")}' and trashed=false`),r=await fetch(`https://www.googleapis.com/drive/v3/files?q=${f}&fields=files(id,name,modifiedTime)&spaces=drive`,{headers:{Authorization:`Bearer ${o}`}});if(!r.ok){const T=await r.json().catch(()=>({}));throw new Error(T.error?.message||`Google Drive search failed (HTTP ${r.status})`)}return(await r.json()).files?.[0]?.id??null}async function Yh(o,y,f=!0){const r=await ey(o.clientId,f,o.loginHint||""),S=o.fileName||"rosteriq-mlb-league.json";let T=o.fileId||await ty(r,S);const ts=y.updatedAt&&y.updatedAt!=="1970-01-01T00:00:00.000Z"?y.updatedAt:new Date().toISOString(),B=JSON.stringify({...y,appVersion:APP_VERSION,updatedAt:ts},null,2);if(T){const A=await fetch(`https://www.googleapis.com/upload/drive/v3/files/${T}?uploadType=media`,{method:"PATCH",headers:{Authorization:`Bearer ${r}`,"Content-Type":"application/json"},body:B});if(A.status===404)T=null;else if(!A.ok){const _=await A.json().catch(()=>({}));throw new Error(_.error?.message||`Google Drive save failed (HTTP ${A.status})`)}}if(!T){const A="rosteriq_drive_boundary_"+Date.now(),_=JSON.stringify({name:S,mimeType:"application/json"}),g=`--${A}\r
Content-Type: application/json; charset=UTF-8\r
\r
${_}\r
--${A}\r
Content-Type: application/json\r
\r
${B}\r
--${A}--`,d=await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id",{method:"POST",headers:{Authorization:`Bearer ${r}`,"Content-Type":`multipart/related; boundary=${A}`},body:g}),h=await d.json().catch(()=>({}));if(!d.ok||!h.id)throw new Error(h.error?.message||`Google Drive create file failed (HTTP ${d.status})`);T=h.id}return{fileId:T,syncedAt:new Date().toISOString()}}async function Bp(o,y=!0){const f=await ey(o.clientId,y,o.loginHint||""),r=o.fileName||"rosteriq-mlb-league.json",S=o.fileId||await ty(f,r);if(!S)return{fileId:null,state:null};const T=await fetch(`https://www.googleapis.com/drive/v3/files/${S}?alt=media`,{headers:{Authorization:`Bearer ${f}`}});if(!T.ok){const A=await T.json().catch(()=>({}));throw new Error(A.error?.message||`Google Drive load failed (HTTP ${T.status})`)}const B=await T.json();return{fileId:S,state:B}}
function leagueHasUserData(st){
  if(!st||typeof st!="object")return!1;
  if(Array.isArray(st.teams)&&(st.teams.length>1||st.teams.some(t=>Array.isArray(t.roster)&&t.roster.length>0)))return!0;
  if(st.draftPlan&&((st.draftPlan.cheatSheet?.length||0)>0||(st.draftPlan.otherKeepers?.length||0)>0||(st.draftPlan.queueIds?.length||0)>0||Object.keys(st.draftPlan.myPicks||{}).length>0))return!0;
  if((st.watchlist?.length||0)>0||(st.leagueNotes?.length||0)>0||Object.keys(st.playerNotes||{}).length>0)return!0;
  return!1;
}
function parseSyncTs(v){const t=v?Date.parse(v):0;return Number.isFinite(t)?t:0}
async function smartSyncDrive(cfg,localState,interactive=!0){
  const tok=await ey(cfg.clientId,interactive,cfg.loginHint||"");const userEmail=cfg.loginHint||await fetchDriveUserEmail(tok);
  const fname=cfg.fileName||"rosteriq-mlb-league.json";
  let fid=cfg.fileId||await ty(tok,fname);
  let remoteState=null,remoteMetaTs=0;
  if(fid){
    const metaRes=await fetch(`https://www.googleapis.com/drive/v3/files/${fid}?fields=id,modifiedTime,trashed`,{headers:{Authorization:`Bearer ${tok}`}});
    if(metaRes.status===404){fid=null}
    else if(metaRes.ok){
      const meta=await metaRes.json().catch(()=>({}));
      if(meta.trashed){fid=null}else{remoteMetaTs=parseSyncTs(meta.modifiedTime)}
    }
  }
  if(fid){
    const dl=await fetch(`https://www.googleapis.com/drive/v3/files/${fid}?alt=media`,{headers:{Authorization:`Bearer ${tok}`}});
    if(dl.status===404){fid=null}
    else if(!dl.ok){const e=await dl.json().catch(()=>({}));throw new Error(e.error?.message||`Google Drive read failed (HTTP ${dl.status})`)}
    else{remoteState=await dl.json().catch(()=>null)}
  }
  const localHas=leagueHasUserData(localState);
  const remoteHas=leagueHasUserData(remoteState);
  const localTs=localHas?parseSyncTs(localState?.updatedAt):0;
  const remoteTs=remoteState?Math.max(parseSyncTs(remoteState.updatedAt),remoteMetaTs):0;

  if(remoteState&&remoteHas&&(!localHas||remoteTs>localTs+1500)){
    const mergedTs=remoteState.updatedAt||new Date(remoteTs).toISOString();
    return{action:"pulled",fileId:fid,loginHint:userEmail||cfg.loginHint||"",state:{...remoteState,updatedAt:mergedTs},syncedAt:new Date().toISOString(),remoteUpdatedAt:mergedTs};
  }
  if(!remoteState||localTs>remoteTs+1500||(localHas&&!remoteHas)){
    const pushState={...localState,updatedAt:localTs?localState.updatedAt:new Date().toISOString()};
    const saved=await Yh({...cfg,fileId:fid||cfg.fileId},pushState,!1);
    return{action:"pushed",fileId:saved.fileId,loginHint:userEmail||cfg.loginHint||"",state:pushState,syncedAt:saved.syncedAt,remoteUpdatedAt:pushState.updatedAt};
  }
  return{action:"up_to_date",fileId:fid,loginHint:userEmail||cfg.loginHint||"",state:localState,syncedAt:new Date().toISOString(),remoteUpdatedAt:remoteState?.updatedAt||localState?.updatedAt};
}const ly="rosteriq_mlb_league_v2",ay="rosteriq_gdrive_config_v2",ny="rosteriq_mlb_live_cache_v2";function wp(){const o=new Date,y=o.getDay(),f=y===0?-6:1-y,r=new Date(o);r.setDate(o.getDate()+f);const S=new Date(r);S.setDate(r.getDate()+6);const T=B=>B.toISOString().slice(0,10);return{startDate:T(r),endDate:T(S)}}function iy(){const{startDate:o,endDate:y}=wp();return{version:2,updatedAt:"1970-01-01T00:00:00.000Z",leagueName:"My MLB Keeper League",yahooLeagueId:"",season:new Date().getFullYear(),format:"h2h_categories",enabledCategoryKeys:[...bp],keeperRules:{mode:"flat_count",maxHittingKeepers:5,maxPitchingKeepers:5,maxKeepers:10},teams:[{id:"team-my-squad",name:"My Team",manager:"Me",isUser:!0,wins:0,losses:0,ties:0,faabRemaining:100,waiverPriority:1,roster:[]}],activeMatchup:{opponentTeamId:"",weekNum:1,startDate:o,endDate:y,weekLabel:"Week 1"},weekDateOverrides:{},seasonArchives:[],playerNotes:{},leagueNotes:[],watchlist:[],savedTrades:[]}}function Up(){const o=iy();try{const y=localStorage.getItem(ly);if(!y)return o;const f=JSON.parse(y),r=Array.isArray(f.teams)&&f.teams.length>0?f.teams:o.teams;const krRaw=f.keeperRules||{};const mh=krRaw.maxHittingKeepers??Math.ceil((krRaw.maxKeepers??10)/2);const mp=krRaw.maxPitchingKeepers??Math.floor((krRaw.maxKeepers??10)/2);return r.some(S=>S.isUser)||(r[0].isUser=!0),{...o,...f,teams:r,enabledCategoryKeys:Array.isArray(f.enabledCategoryKeys)&&f.enabledCategoryKeys.length>0?f.enabledCategoryKeys:o.enabledCategoryKeys,keeperRules:{...o.keeperRules,...krRaw,mode:"flat_count",maxHittingKeepers:mh,maxPitchingKeepers:mp,maxKeepers:mh+mp},activeMatchup:{...o.activeMatchup,...f.activeMatchup??{}},weekDateOverrides:f.weekDateOverrides??{},seasonArchives:Array.isArray(f.seasonArchives)?f.seasonArchives:[],playerNotes:f.playerNotes??{},leagueNotes:f.leagueNotes??[],watchlist:f.watchlist??[],savedTrades:f.savedTrades??[],yahooPositions:f.yahooPositions??{},draftPlan:{rounds:18,draftSlot:1,snake:!0,syncKeepers:!0,myPicks:{},takenIds:[],queueIds:[],otherKeepers:[],cheatSheet:[],...f.draftPlan??{}}}}catch{return o}}function Hp(o){try{localStorage.setItem(ly,JSON.stringify(o))}catch{}}function Lp(){const m=(document.querySelector('meta[name="google-client-id"]')?.getAttribute("content")||"").trim();let h="";try{const p=new URLSearchParams((window.location.hash||"").replace(/^#/,""));h=(p.get("driveClientId")||"").trim();if(h){p.delete("driveClientId");const r=p.toString();window.history.replaceState(null,"",window.location.pathname+window.location.search+(r?"#"+r:""))}}catch{}const o={clientId:h||m,fileName:"rosteriq-mlb-league.json",autoSync:!0};try{const y=localStorage.getItem(ay),c=y?{...o,...JSON.parse(y)}:o;return h?(c.clientId=h,localStorage.setItem(ay,JSON.stringify(c))):!c.clientId&&m&&(c.clientId=m),c}catch{return o}}function Gh(o){try{localStorage.setItem(ay,JSON.stringify(o))}catch{}}function qp(){try{const o=localStorage.getItem(ny);if(!o)return null;const y=JSON.parse(o);return!Array.isArray(y.players)||y.players.length===0?null:y}catch{return null}}function Yp(o){try{localStorage.setItem(ny,JSON.stringify(o))}catch{}}function Gp(o){return JSON.stringify(o,null,2)}function kp(o){const y=JSON.parse(o);if(!y||typeof y!="object"||!Array.isArray(y.teams))throw new Error("Invalid RosterIQ league backup file.");const krRaw=y.keeperRules||{};const mh=krRaw.maxHittingKeepers??Math.ceil((krRaw.maxKeepers??10)/2);const mp=krRaw.maxPitchingKeepers??Math.floor((krRaw.maxKeepers??10)/2);return{...iy(),...y,keeperRules:{...iy().keeperRules,...krRaw,mode:"flat_count",maxHittingKeepers:mh,maxPitchingKeepers:mp,maxKeepers:mh+mp},version:2,updatedAt:new Date().toISOString()}}

export {
  APP_VERSION,
  APP_BUILD_DATE,
  TWO_WAY_PITCHER_ID_OFFSET,
  getMlbPlayerId,
  stripTwoWaySuffix,
  splitTwoWayPlayers,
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
  parseFantasyProsPlayersArray,
  parseFantasyProsMlbProjections,
  parseFantasyProsEcrHtml,
  parseFantasyProsAdpHtml,
  parseFantasyProsProjectionsHtml,
  parseFantasyProsCsv,
  parseFanGraphsProjections,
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
};
