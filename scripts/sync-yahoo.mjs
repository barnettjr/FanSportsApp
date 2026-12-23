#!/usr/bin/env node
/**
 * RosterIQ 100% GitHub-Only Yahoo Fantasy Sync Script (Read-Only: fspt-r)
 * Runs inside GitHub Actions on a schedule AND on-demand via workflow_dispatch.
 *
 * Environment Variables (GitHub Secrets):
 *  - YAHOO_CLIENT_ID
 *  - YAHOO_CLIENT_SECRET
 *  - SYNC_GIST_ID          (ID of your private GitHub Gist)
 *  - GIST_PAT              (Personal Access Token with gist scope)
 *
 * Optional Inputs (passed via workflow_dispatch on first login):
 *  - YAHOO_AUTH_CODE       (One-time OAuth code returned to your GitHub Pages URL)
 *  - YAHOO_REDIRECT_URI    (e.g. https://barnettjr.github.io/FanSportsApp/)
 */

const YAHOO_TOKEN_URL = 'https://api.login.yahoo.com/oauth2/get_token';
const YAHOO_FANTASY_BASE = 'https://fantasysports.yahooapis.com/fantasy/v2';

const CLIENT_ID = (process.env.YAHOO_CLIENT_ID || '').trim();
const CLIENT_SECRET = (process.env.YAHOO_CLIENT_SECRET || '').trim();
const GIST_ID = (process.env.SYNC_GIST_ID || '').trim();
const GIST_PAT = (process.env.GIST_PAT || '').trim();
const AUTH_CODE = (process.env.YAHOO_AUTH_CODE || '').trim();
const REDIRECT_URI = (process.env.YAHOO_REDIRECT_URI || 'oob').trim();

if (!CLIENT_ID || !CLIENT_SECRET || !GIST_ID || !GIST_PAT) {
  console.error(
    'Missing required secrets. Ensure YAHOO_CLIENT_ID, YAHOO_CLIENT_SECRET, SYNC_GIST_ID, and GIST_PAT are configured in GitHub Repository Secrets.'
  );
  process.exit(1);
}

const MLB_STAT_META = {
  '7': { key: 'R', label: 'Runs', group: 'batting', higherIsBetter: true },
  '8': { key: 'H', label: 'Hits', group: 'batting', higherIsBetter: true },
  '12': { key: 'HR', label: 'Home Runs', group: 'batting', higherIsBetter: true },
  '13': { key: 'RBI', label: 'RBI', group: 'batting', higherIsBetter: true },
  '16': { key: 'SB', label: 'Stolen Bases', group: 'batting', higherIsBetter: true },
  '18': { key: 'BB', label: 'Walks', group: 'batting', higherIsBetter: true },
  '3': { key: 'AVG', label: 'Batting Avg', group: 'batting', higherIsBetter: true, isRate: true, decimals: 3 },
  '4': { key: 'OBP', label: 'On-Base %', group: 'batting', higherIsBetter: true, isRate: true, decimals: 3 },
  '5': { key: 'SLG', label: 'Slugging %', group: 'batting', higherIsBetter: true, isRate: true, decimals: 3 },
  '55': { key: 'OPS', label: 'OPS', group: 'batting', higherIsBetter: true, isRate: true, decimals: 3 },
  '28': { key: 'W', label: 'Wins', group: 'pitching', higherIsBetter: true },
  '32': { key: 'SV', label: 'Saves', group: 'pitching', higherIsBetter: true },
  '42': { key: 'K', label: 'Strikeouts', group: 'pitching', higherIsBetter: true },
  '48': { key: 'HLD', label: 'Holds', group: 'pitching', higherIsBetter: true },
  '83': { key: 'QS', label: 'Quality Starts', group: 'pitching', higherIsBetter: true },
  '89': { key: 'SVH', label: 'Saves+Holds', group: 'pitching', higherIsBetter: true },
  '26': { key: 'ERA', label: 'ERA', group: 'pitching', higherIsBetter: false, isRate: true, decimals: 2 },
  '27': { key: 'WHIP', label: 'WHIP', group: 'pitching', higherIsBetter: false, isRate: true, decimals: 2 },
  '50': { key: 'IP', label: 'Innings Pitched', group: 'pitching', higherIsBetter: true, decimals: 1 },
};

const NFL_STAT_META = {
  '4': { key: 'PASS_YD', label: 'Pass Yds', group: 'offense', higherIsBetter: true },
  '5': { key: 'PASS_TD', label: 'Pass TD', group: 'offense', higherIsBetter: true },
  '6': { key: 'INT', label: 'INT', group: 'offense', higherIsBetter: false },
  '9': { key: 'RUSH_YD', label: 'Rush Yds', group: 'offense', higherIsBetter: true },
  '10': { key: 'RUSH_TD', label: 'Rush TD', group: 'offense', higherIsBetter: true },
  '11': { key: 'REC', label: 'Receptions', group: 'offense', higherIsBetter: true },
  '12': { key: 'REC_YD', label: 'Rec Yds', group: 'offense', higherIsBetter: true },
  '13': { key: 'REC_TD', label: 'Rec TD', group: 'offense', higherIsBetter: true },
};

async function readGist() {
  const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    headers: {
      Authorization: `Bearer ${GIST_PAT}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!res.ok) {
    throw new Error(`Failed to read private Gist (${res.status}). Check SYNC_GIST_ID and GIST_PAT.`);
  }
  return res.json();
}

async function patchGist(files) {
  const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${GIST_PAT}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ files }),
  });
  if (!res.ok) {
    throw new Error(`Failed to update private Gist (${res.status}).`);
  }
}

async function exchangeYahooToken(params) {
  const basicAuth = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
  const res = await fetch(YAHOO_TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(params),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`Yahoo OAuth error (${res.status}): ${data.error_description || data.error || 'Token request failed'}`);
  }
  console.log(
    `Yahoo OAuth token OK — token_type=${data.token_type || 'unknown'}, scope=${data.scope || '(not returned)'}, keys=[${Object.keys(data).filter((k) => !k.includes('token')).join(', ')}]`
  );
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + Number(data.expires_in || 3600) * 1000,
    redirect_uri: params.redirect_uri,
  };
}

async function getValidYahooTokens(gist) {
  let savedTokens = null;
  const tokenFile = gist.files?.['yahoo-tokens.json']?.content;
  if (tokenFile) {
    try {
      savedTokens = JSON.parse(tokenFile);
    } catch {
      savedTokens = null;
    }
  }

  // Case 1: One-time authorization code supplied via workflow_dispatch
  if (AUTH_CODE) {
    console.log('Exchanging one-time Yahoo authorization code for tokens...');
    return exchangeYahooToken({
      grant_type: 'authorization_code',
      code: AUTH_CODE,
      redirect_uri: REDIRECT_URI,
    });
  }

  // Case 2: Reuse cached access token if it still has >2 minutes remaining
  if (savedTokens?.access_token && savedTokens?.expires_at && Date.now() < savedTokens.expires_at - 120_000) {
    console.log('Reusing valid cached Yahoo access token...');
    return savedTokens;
  }

  // Case 3: Refresh expired access token using stored refresh token
  if (!savedTokens?.refresh_token) {
    console.log('No Yahoo refresh token saved yet. Authorize Yahoo in RosterIQ Sync Settings first.');
    return null;
  }

  console.log('Refreshing Yahoo OAuth access token...');
  const refreshed = await exchangeYahooToken({
    grant_type: 'refresh_token',
    refresh_token: savedTokens.refresh_token,
  });

  return {
    ...refreshed,
    refresh_token: refreshed.refresh_token || savedTokens.refresh_token,
    redirect_uri: savedTokens.redirect_uri || REDIRECT_URI,
  };
}

function yahooArray(obj) {
  if (!obj) return [];
  if (Array.isArray(obj)) return obj;
  if (typeof obj === 'object') {
    const items = [];
    for (const key of Object.keys(obj)) {
      if (/^\d+$/.test(key)) items.push(obj[key]);
    }
    return items;
  }
  return [];
}

function mergeYahooKeyValues(arr) {
  const result = {};
  if (!Array.isArray(arr)) return typeof arr === 'object' && arr ? arr : result;
  for (const item of arr) {
    if (item && typeof item === 'object' && !Array.isArray(item)) Object.assign(result, item);
  }
  return result;
}

async function yahooGet(accessToken, path) {
  const sep = path.includes('?') ? '&' : '?';
  const url = `${YAHOO_FANTASY_BASE}/${path}${sep}format=json`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Yahoo API GET ${path} failed (${res.status}): ${text.slice(0, 800)}`);
  }
  return res.json();
}

function parseYahooStatus(raw) {
  if (!raw) return 'healthy';
  const u = String(raw).toUpperCase();
  if (['DTD', 'IL10', 'IL15', 'IL60', 'Q', 'O', 'IR', 'NA'].includes(u)) return u;
  if (u === 'IL') return 'IL10';
  if (u === 'OUT') return 'O';
  return 'healthy';
}

function parseYahooPlayer(rawPlayerContainer, sport, availability, categories) {
  const playerWrapper = rawPlayerContainer?.player;
  if (!Array.isArray(playerWrapper)) return null;

  const meta = mergeYahooKeyValues(playerWrapper[0]);
  const extra = mergeYahooKeyValues(playerWrapper.slice(1));
  const playerKey = String(meta.player_key || '');
  const name = meta.name?.full || 'Unknown Player';
  if (!playerKey) return null;

  const positions = yahooArray(meta.eligible_positions)
    .map((p) => p.position)
    .filter((p) => p && !['Util', 'BN', 'IL', 'IL+'].includes(p));

  const selectedPosMeta = mergeYahooKeyValues(extra.selected_position || []);
  const rosterSlot = selectedPosMeta.position ? String(selectedPosMeta.position) : undefined;
  const percentOwned = Number(mergeYahooKeyValues(extra.percent_owned || []).value || 0);

  const statList = yahooArray(extra.player_stats?.stats);
  const seasonStats = {};
  const statIdToKey = new Map();
  for (const cat of categories) {
    if (cat.yahooStatId) statIdToKey.set(cat.yahooStatId, cat.key);
  }
  const fallbackMap = sport === 'mlb' ? MLB_STAT_META : NFL_STAT_META;

  let ab = 0;
  let ip = 0;
  for (const entry of statList) {
    const sid = String(entry.stat?.stat_id || '');
    const rawVal = String(entry.stat?.value || '0');
    const numVal = rawVal === '-' || rawVal === '' ? 0 : Number(rawVal.split('/')[0]);
    if (sid === '60' && rawVal.includes('/')) ab = Number(rawVal.split('/')[1]) || 0;
    if (sid === '50') ip = Number(rawVal) || 0;
    const key = statIdToKey.get(sid) || fallbackMap[sid]?.key;
    if (key && Number.isFinite(numVal)) seasonStats[key] = numVal;
  }

  const pointsTotal = Number(extra.player_points?.total || 0);
  if (pointsTotal > 0) seasonStats.PTS = pointsTotal;

  const keeperObj = meta.is_keeper || {};
  const keeperCost = keeperObj.cost ? Number(keeperObj.cost) : undefined;

  return {
    id: playerKey,
    yahooPlayerKey: playerKey,
    name,
    sport,
    proTeam: String(meta.editorial_team_abbr || 'FA').toUpperCase(),
    positions: positions.length > 0 ? positions : [String(meta.display_position || 'UTIL').split(',')[0]],
    rosterSlot,
    status: parseYahooStatus(meta.status),
    statusNote: meta.status_full ? String(meta.status_full) : undefined,
    availability,
    percentOwned,
    adp: Math.max(1, Math.round(280 - percentOwned * 2.5)),
    projectedPoints: pointsTotal > 0 ? pointsTotal : undefined,
    stats: {
      season: seasonStats,
      recent: seasonStats,
      projected: seasonStats,
      volume: { ab: ab || undefined, ip: ip || undefined },
    },
    keeper: {
      draftRound: keeperCost && keeperCost <= 30 ? keeperCost : undefined,
      auctionSalary: keeperCost && keeperCost > 30 ? keeperCost : undefined,
      yearsKept: keeperObj.kept ? 1 : 0,
      eligible: true,
    },
  };
}

async function hydrateLeague(accessToken, leagueKey, sport, season) {
  const [leagueData, teamsRosterData, faData] = await Promise.all([
    yahooGet(accessToken, `league/${leagueKey};out=settings,standings,scoreboard`),
    yahooGet(accessToken, `league/${leagueKey}/teams/roster/players;out=stats,percent_owned`),
    yahooGet(accessToken, `league/${leagueKey}/players;status=A;sort=OR;count=40;out=stats,percent_owned`),
  ]);

  const leagueNode = leagueData.fantasy_content?.league || [];
  const lMeta = mergeYahooKeyValues(leagueNode[0]);
  const lExtras = mergeYahooKeyValues(leagueNode.slice(1));

  const scoringTypeRaw = String(lMeta.scoring_type || 'head').toLowerCase();
  const format =
    scoringTypeRaw === 'headpoint' || scoringTypeRaw === 'point'
      ? 'h2h_points'
      : scoringTypeRaw === 'roto'
        ? 'roto'
        : 'h2h_categories';

  const settingsObj = mergeYahooKeyValues(lExtras.settings || []);
  const statCatsRaw = yahooArray(settingsObj.stat_categories?.stats);
  const fallbackMap = sport === 'mlb' ? MLB_STAT_META : NFL_STAT_META;

  const categories = [];
  for (const entry of statCatsRaw) {
    const st = entry.stat;
    if (!st || st.is_only_display_stat === '1' || st.is_only_display_stat === 1) continue;
    const sid = String(st.stat_id || '');
    const mapped = fallbackMap[sid];
    const key = mapped?.key || String(st.display_name || st.abbr || sid);
    categories.push({
      id: `cat-${sid}`,
      key,
      label: mapped?.label || String(st.name || key),
      group: mapped?.group || (sport === 'mlb' ? 'batting' : 'offense'),
      higherIsBetter: mapped !== undefined ? mapped.higherIsBetter : String(st.sort_order ?? '1') === '1',
      isRate: mapped?.isRate,
      decimals: mapped?.decimals,
      yahooStatId: sid,
    });
  }

  if (categories.length === 0) {
    categories.push({
      id: 'cat-pts',
      key: 'PTS',
      label: 'Fantasy Points',
      group: sport === 'mlb' ? 'batting' : 'offense',
      higherIsBetter: true,
      decimals: 1,
    });
  }

  const rosterPositions = yahooArray(settingsObj.roster_positions)
    .map((r) => r.roster_position?.position)
    .filter(Boolean);

  const standingsByKey = new Map();
  for (const t of yahooArray(lExtras.standings?.[0]?.teams)) {
    const tArr = t.team || [];
    const tMeta = mergeYahooKeyValues(tArr[0]);
    const tExtra = mergeYahooKeyValues(tArr.slice(1));
    const ts = tExtra.team_standings || {};
    const outcome = ts.outcome_totals || {};
    if (tMeta.team_key) {
      standingsByKey.set(String(tMeta.team_key), {
        rank: Number(ts.rank || 0),
        wins: Number(outcome.wins || 0),
        losses: Number(outcome.losses || 0),
        ties: Number(outcome.ties || 0),
        pointsFor: ts.points_for ? Number(ts.points_for) : undefined,
      });
    }
  }

  const teamsArr = yahooArray(teamsRosterData.fantasy_content?.league?.[1]?.teams);
  const teams = [];
  for (const t of teamsArr) {
    const tArr = t.team || [];
    const tMeta = mergeYahooKeyValues(tArr[0]);
    const tExtra = mergeYahooKeyValues(tArr.slice(1));
    const teamKey = String(tMeta.team_key || '');
    if (!teamKey) continue;

    const firstManager = yahooArray(tMeta.managers)[0]?.manager;
    const isUser = Boolean(tMeta.is_owned_by_current_login) || firstManager?.is_current_login === '1';

    const rosterPlayersRaw = yahooArray(tExtra.roster?.['0']?.players || tExtra.roster?.players);
    const roster = rosterPlayersRaw
      .map((p) => parseYahooPlayer(p, sport, 'rostered', categories))
      .filter(Boolean);

    const standing = standingsByKey.get(teamKey) || { rank: teams.length + 1, wins: 0, losses: 0, ties: 0 };
    teams.push({
      id: teamKey,
      yahooTeamKey: teamKey,
      name: String(tMeta.name || 'Team'),
      manager: firstManager?.nickname || 'Manager',
      isUser,
      rank: standing.rank || teams.length + 1,
      wins: standing.wins,
      losses: standing.losses,
      ties: standing.ties,
      pointsFor: standing.pointsFor,
      faabRemaining: tMeta.faab_balance !== undefined ? Number(tMeta.faab_balance) : undefined,
      waiverPriority: tMeta.waiver_priority !== undefined ? Number(tMeta.waiver_priority) : undefined,
      roster,
    });
  }

  if (teams.length > 0 && !teams.some((t) => t.isUser)) teams[0].isUser = true;
  teams.sort((a, b) => a.rank - b.rank);

  const scoreboard = lExtras.scoreboard || {};
  const matchupsRaw = yahooArray(scoreboard['0']?.matchups || scoreboard.matchups);
  const currentWeek = Number(lMeta.current_week || scoreboard.week || 1);

  const matchups = [];
  matchupsRaw.forEach((mEntry, idx) => {
    const m = mEntry.matchup;
    if (!m) return;
    const mTeams = yahooArray(m['0']?.teams || m.teams);
    if (mTeams.length < 2) return;

    const teamAMeta = mergeYahooKeyValues(mTeams[0].team?.[0]);
    const teamAExtra = mergeYahooKeyValues(mTeams[0].team?.slice(1));
    const teamBMeta = mergeYahooKeyValues(mTeams[1].team?.[0]);
    const teamBExtra = mergeYahooKeyValues(mTeams[1].team?.slice(1));

    const teamAId = String(teamAMeta.team_key || '');
    const teamBId = String(teamBMeta.team_key || '');

    const statWinners = yahooArray(m.stat_winners);
    const aBySid = new Map(
      yahooArray(teamAExtra.team_stats?.stats).map((s) => [String(s.stat?.stat_id || ''), Number(s.stat?.value || 0)])
    );
    const bBySid = new Map(
      yahooArray(teamBExtra.team_stats?.stats).map((s) => [String(s.stat?.stat_id || ''), Number(s.stat?.value || 0)])
    );

    let teamAScore = Number(teamAExtra.team_points?.total || 0);
    let teamBScore = Number(teamBExtra.team_points?.total || 0);
    let ties = 0;

    const categoryScores = [];
    if (format === 'h2h_categories' && statWinners.length > 0) {
      teamAScore = 0;
      teamBScore = 0;
      for (const sw of statWinners) {
        const sid = String(sw.stat_winner?.stat_id || '');
        const cat = categories.find((c) => c.yahooStatId === sid);
        if (!cat) continue;
        const valA = aBySid.get(sid) || 0;
        const valB = bBySid.get(sid) || 0;
        let winner = 'tie';
        if (sw.stat_winner?.is_tied) {
          ties += 1;
        } else if (sw.stat_winner?.winner_team_key === teamAId) {
          winner = 'A';
          teamAScore += 1;
        } else if (sw.stat_winner?.winner_team_key === teamBId) {
          winner = 'B';
          teamBScore += 1;
        }
        const diff = Math.abs(valA - valB);
        const isClose = cat.isRate ? diff <= (cat.key === 'AVG' || cat.key === 'OPS' ? 0.015 : 0.25) : diff <= 3;
        categoryScores.push({
          categoryKey: cat.key,
          teamAValue: valA,
          teamBValue: valB,
          winner,
          isClose,
          marginText: cat.decimals ? diff.toFixed(cat.decimals) : String(Math.round(diff)),
        });
      }
    }

    matchups.push({
      id: `${leagueKey}-w${currentWeek}-m${idx}`,
      week: currentWeek,
      teamAId,
      teamBId,
      teamAScore,
      teamBScore,
      ties,
      teamAProjected: teamAExtra.team_projected_points?.total ? Number(teamAExtra.team_projected_points.total) : undefined,
      teamBProjected: teamBExtra.team_projected_points?.total ? Number(teamBExtra.team_projected_points.total) : undefined,
      categories: categoryScores.length > 0 ? categoryScores : undefined,
      status: m.status === 'postevent' ? 'final' : m.status === 'preevent' ? 'upcoming' : 'live',
    });
  });

  const freeAgents = yahooArray(faData.fantasy_content?.league?.[1]?.players)
    .map((p) => parseYahooPlayer(p, sport, 'FA', categories))
    .filter(Boolean);

  return {
    id: leagueKey,
    yahooLeagueKey: leagueKey,
    yahooLeagueUrl: lMeta.url ? String(lMeta.url) : undefined,
    name: String(lMeta.name || 'Yahoo Fantasy League'),
    sport,
    season,
    format,
    currentWeek,
    totalTeams: Number(lMeta.num_teams || teams.length || 12),
    isDemo: false,
    lastSyncedAt: new Date().toISOString(),
    categories,
    rosterPositions,
    keeperRules: {
      mode: 'round_cost',
      maxKeepers: 5,
      roundPenalty: 1,
      undraftedRound: 15,
      salaryInflation: 5,
      salaryBudget: 260,
      maxYearsKept: 3,
    },
    teams,
    freeAgents,
    matchups,
  };
}

async function main() {
  const gist = await readGist();
  const tokens = await getValidYahooTokens(gist);
  if (!tokens) {
    process.exit(0);
  }

  // Save valid tokens immediately so refresh_token is preserved even if a later query fails
  await patchGist({
    'yahoo-tokens.json': { content: JSON.stringify(tokens, null, 2) },
  });

  // Diagnostic check: test OpenID userinfo + public Fantasy game metadata
  const userInfoRes = await fetch('https://api.login.yahoo.com/openid/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  console.log(`Diagnostic GET /openid/v1/userinfo -> HTTP ${userInfoRes.status}`);

  const publicGameRes = await fetch(`${YAHOO_FANTASY_BASE}/game/mlb?format=json`, {
    headers: { Authorization: `Bearer ${tokens.access_token}`, Accept: 'application/json' },
  });
  console.log(`Diagnostic GET /fantasy/v2/game/mlb -> HTTP ${publicGameRes.status}`);
  if (!publicGameRes.ok) {
    const diagText = await publicGameRes.text().catch(() => '');
    console.log(`Diagnostic /game/mlb body: ${diagText.slice(0, 400)}`);
  }

  console.log('Fetching MLB & NFL leagues from Yahoo Fantasy API (read-only)...');
  let discovery;
  try {
    discovery = await yahooGet(tokens.access_token, 'users;use_login=1/games;game_codes=mlb,nfl/leagues');
  } catch (err) {
    console.warn('Filtered game_codes query failed, trying all games discovery...', err instanceof Error ? err.message : err);
    discovery = await yahooGet(tokens.access_token, 'users;use_login=1/games/leagues');
  }
  const usersArr = yahooArray(discovery.fantasy_content?.users);
  const gamesArr = yahooArray(usersArr[0]?.user?.[1]?.games);

  const leagueRefs = [];
  for (const g of gamesArr) {
    const gArr = g.game || [];
    const gMeta = mergeYahooKeyValues(gArr[0]);
    const code = String(gMeta.code || '').toLowerCase();
    if (code !== 'mlb' && code !== 'nfl') continue;
    const season = Number(gMeta.season || new Date().getFullYear());
    for (const l of yahooArray(gArr[1]?.leagues)) {
      const lMeta = mergeYahooKeyValues(l.league?.[0]);
      if (lMeta.league_key) {
        leagueRefs.push({ key: String(lMeta.league_key), sport: code, season });
      }
    }
  }

  leagueRefs.sort((a, b) => b.season - a.season);
  const targets = leagueRefs.slice(0, 6);
  console.log(`Found ${leagueRefs.length} MLB/NFL leagues. Hydrating ${targets.length} most recent...`);

  const leagues = [];
  for (const ref of targets) {
    try {
      const hydrated = await hydrateLeague(tokens.access_token, ref.key, ref.sport, ref.season);
      leagues.push(hydrated);
      console.log(`  ✓ ${hydrated.sport.toUpperCase()} — ${hydrated.name} (${hydrated.teams.length} teams, ${hydrated.freeAgents.length} FAs)`);
    } catch (err) {
      console.warn(`  ! Skipped ${ref.key}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const payload = {
    syncedAt: new Date().toISOString(),
    leagues,
  };

  await patchGist({
    'yahoo-tokens.json': { content: JSON.stringify(tokens, null, 2) },
    'leagues.json': { content: JSON.stringify(payload, null, 2) },
  });

  console.log(`Saved ${leagues.length} league(s) to private GitHub Gist at ${payload.syncedAt}`);
}

main().catch((err) => {
  console.error('Sync failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
