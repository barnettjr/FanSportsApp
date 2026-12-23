import type { League, Player, StatCategory, Team } from '../types/fantasy';

export const MLB_H2H_CATEGORIES: StatCategory[] = [
  { id: 'c-r', key: 'R', label: 'Runs', group: 'batting', higherIsBetter: true, yahooStatId: '7' },
  { id: 'c-hr', key: 'HR', label: 'Home Runs', group: 'batting', higherIsBetter: true, yahooStatId: '12' },
  { id: 'c-rbi', key: 'RBI', label: 'RBI', group: 'batting', higherIsBetter: true, yahooStatId: '13' },
  { id: 'c-sb', key: 'SB', label: 'Stolen Bases', group: 'batting', higherIsBetter: true, yahooStatId: '16' },
  { id: 'c-avg', key: 'AVG', label: 'AVG', group: 'batting', higherIsBetter: true, isRate: true, decimals: 3, yahooStatId: '3' },
  { id: 'c-ops', key: 'OPS', label: 'OPS', group: 'batting', higherIsBetter: true, isRate: true, decimals: 3, yahooStatId: '55' },
  { id: 'c-w', key: 'W', label: 'Wins', group: 'pitching', higherIsBetter: true, yahooStatId: '28' },
  { id: 'c-qs', key: 'QS', label: 'Quality Starts', group: 'pitching', higherIsBetter: true, yahooStatId: '83' },
  { id: 'c-sv', key: 'SV', label: 'Saves', group: 'pitching', higherIsBetter: true, yahooStatId: '32' },
  { id: 'c-k', key: 'K', label: 'Strikeouts', group: 'pitching', higherIsBetter: true, yahooStatId: '42' },
  { id: 'c-era', key: 'ERA', label: 'ERA', group: 'pitching', higherIsBetter: false, isRate: true, decimals: 2, yahooStatId: '26' },
  { id: 'c-whip', key: 'WHIP', label: 'WHIP', group: 'pitching', higherIsBetter: false, isRate: true, decimals: 2, yahooStatId: '27' },
];

export const NFL_POINTS_CATEGORIES: StatCategory[] = [
  { id: 'n-pts', key: 'PTS', label: 'Fantasy Pts', group: 'offense', higherIsBetter: true, decimals: 1 },
  { id: 'n-pass', key: 'PASS_YD', label: 'Pass Yds', group: 'offense', higherIsBetter: true, yahooStatId: '4' },
  { id: 'n-rush', key: 'RUSH_YD', label: 'Rush Yds', group: 'offense', higherIsBetter: true, yahooStatId: '9' },
  { id: 'n-rec', key: 'REC', label: 'Receptions', group: 'offense', higherIsBetter: true, yahooStatId: '11' },
  { id: 'n-recyd', key: 'REC_YD', label: 'Rec Yds', group: 'offense', higherIsBetter: true, yahooStatId: '12' },
  { id: 'n-td', key: 'TD', label: 'Total TD', group: 'offense', higherIsBetter: true },
];

function mlbBatter(
  id: string,
  name: string,
  proTeam: string,
  positions: string[],
  rosterSlot: string | undefined,
  availability: 'rostered' | 'FA' | 'W',
  adp: number,
  percentOwned: number,
  stats: { R: number; HR: number; RBI: number; SB: number; AVG: number; OPS: number; ab?: number },
  opts?: {
    draftRound?: number;
    auctionSalary?: number;
    yearsKept?: number;
    status?: Player['status'];
    statusNote?: string;
    recentBoost?: number;
    nextMatchup?: string;
    age?: number;
  }
): Player {
  const boost = opts?.recentBoost ?? 1;
  const season = { R: stats.R, HR: stats.HR, RBI: stats.RBI, SB: stats.SB, AVG: stats.AVG, OPS: stats.OPS };
  const recent = {
    R: Math.round((stats.R / 10) * boost),
    HR: Math.round((stats.HR / 10) * boost),
    RBI: Math.round((stats.RBI / 10) * boost),
    SB: Math.round((stats.SB / 10) * boost),
    AVG: Number(Math.min(0.41, Math.max(0.16, stats.AVG * (0.94 + boost * 0.06))).toFixed(3)),
    OPS: Number(Math.min(1.25, Math.max(0.55, stats.OPS * (0.93 + boost * 0.07))).toFixed(3)),
  };
  return {
    id,
    name,
    sport: 'mlb',
    proTeam,
    positions,
    rosterSlot,
    status: opts?.status ?? 'healthy',
    statusNote: opts?.statusNote,
    availability,
    percentOwned,
    adp,
    age: opts?.age ?? 26,
    nextMatchup: opts?.nextMatchup ?? '6 games (4 vs RHP)',
    stats: {
      season,
      recent,
      projected: season,
      volume: { ab: stats.ab ?? 560 },
    },
    keeper: {
      draftRound: opts?.draftRound,
      auctionSalary: opts?.auctionSalary ?? Math.max(2, Math.round(52 - adp * 0.24)),
      yearsKept: opts?.yearsKept ?? 0,
      eligible: true,
    },
  };
}

function mlbPitcher(
  id: string,
  name: string,
  proTeam: string,
  positions: string[],
  rosterSlot: string | undefined,
  availability: 'rostered' | 'FA' | 'W',
  adp: number,
  percentOwned: number,
  stats: { W: number; QS: number; SV: number; K: number; ERA: number; WHIP: number; ip?: number },
  opts?: {
    draftRound?: number;
    auctionSalary?: number;
    yearsKept?: number;
    status?: Player['status'];
    statusNote?: string;
    recentBoost?: number;
    nextMatchup?: string;
    twoStartWeek?: boolean;
    age?: number;
  }
): Player {
  const boost = opts?.recentBoost ?? 1;
  const season = { W: stats.W, QS: stats.QS, SV: stats.SV, K: stats.K, ERA: stats.ERA, WHIP: stats.WHIP };
  const recent = {
    W: Math.round((stats.W / 9) * boost),
    QS: Math.round((stats.QS / 9) * boost),
    SV: Math.round((stats.SV / 9) * boost),
    K: Math.round((stats.K / 9) * boost),
    ERA: Number(Math.max(0.9, stats.ERA / boost).toFixed(2)),
    WHIP: Number(Math.max(0.65, stats.WHIP / (0.95 + boost * 0.05)).toFixed(2)),
  };
  return {
    id,
    name,
    sport: 'mlb',
    proTeam,
    positions,
    rosterSlot,
    status: opts?.status ?? 'healthy',
    statusNote: opts?.statusNote,
    availability,
    percentOwned,
    adp,
    age: opts?.age ?? 27,
    twoStartWeek: opts?.twoStartWeek ?? false,
    nextMatchup: opts?.nextMatchup ?? (opts?.twoStartWeek ? '2 starts (@ PIT, vs MIA)' : '1 start (vs CIN)'),
    stats: {
      season,
      recent,
      projected: season,
      volume: { ip: stats.ip ?? (positions.includes('SP') ? 172 : 64) },
    },
    keeper: {
      draftRound: opts?.draftRound,
      auctionSalary: opts?.auctionSalary ?? Math.max(2, Math.round(48 - adp * 0.22)),
      yearsKept: opts?.yearsKept ?? 0,
      eligible: true,
    },
  };
}

function nflPlayer(
  id: string,
  name: string,
  proTeam: string,
  positions: string[],
  rosterSlot: string | undefined,
  availability: 'rostered' | 'FA' | 'W',
  adp: number,
  percentOwned: number,
  ptsPerGame: number,
  extra: { PASS_YD?: number; RUSH_YD?: number; REC?: number; REC_YD?: number; TD?: number },
  opts?: {
    draftRound?: number;
    status?: Player['status'];
    nextMatchup?: string;
    recentBoost?: number;
  }
): Player {
  const boost = opts?.recentBoost ?? 1;
  const season = {
    PTS: Number((ptsPerGame * 17).toFixed(1)),
    PASS_YD: extra.PASS_YD ?? 0,
    RUSH_YD: extra.RUSH_YD ?? 0,
    REC: extra.REC ?? 0,
    REC_YD: extra.REC_YD ?? 0,
    TD: extra.TD ?? 6,
  };
  const recent = {
    ...season,
    PTS: Number((ptsPerGame * 17 * boost).toFixed(1)),
  };
  return {
    id,
    name,
    sport: 'nfl',
    proTeam,
    positions,
    rosterSlot,
    status: opts?.status ?? 'healthy',
    availability,
    percentOwned,
    adp,
    projectedPoints: Number(ptsPerGame.toFixed(1)),
    nextMatchup: opts?.nextMatchup ?? 'vs ARI (Top-5 matchup)',
    stats: {
      season,
      recent,
      projected: season,
      volume: { games: 17 },
    },
    keeper: {
      draftRound: opts?.draftRound,
      auctionSalary: Math.max(2, Math.round(55 - adp * 0.3)),
      yearsKept: 0,
      eligible: true,
    },
  };
}

// ============================================================
// DEMO LEAGUE 1: MLB H2H CATEGORIES KEEPER LEAGUE (Primary Focus)
// ============================================================
const mlbUserRoster: Player[] = [
  mlbBatter('mlb-p-1', 'Elly De La Cruz', 'CIN', ['SS'], 'SS', 'rostered', 6, 100, { R: 108, HR: 27, RBI: 82, SB: 62, AVG: 0.264, OPS: 0.835 }, { draftRound: 9, yearsKept: 1, recentBoost: 1.15, age: 24 }),
  mlbBatter('mlb-p-2', 'Gunnar Henderson', 'BAL', ['SS', '3B'], '3B', 'rostered', 7, 100, { R: 112, HR: 35, RBI: 96, SB: 21, AVG: 0.281, OPS: 0.892 }, { draftRound: 6, yearsKept: 1, recentBoost: 1.08, age: 25 }),
  mlbBatter('mlb-p-3', 'Aaron Judge', 'NYY', ['OF'], 'OF', 'rostered', 2, 100, { R: 118, HR: 49, RBI: 122, SB: 8, AVG: 0.298, OPS: 1.065 }, { draftRound: 1, yearsKept: 0, recentBoost: 1.12, age: 34 }),
  mlbBatter('mlb-p-4', 'Kyle Tucker', 'CHC', ['OF'], 'OF', 'rostered', 8, 100, { R: 98, HR: 31, RBI: 99, SB: 24, AVG: 0.286, OPS: 0.918 }, { draftRound: 2, yearsKept: 0, recentBoost: 1.04, age: 29 }),
  mlbBatter('mlb-p-5', 'Jackson Chourio', 'MIL', ['OF'], 'OF', 'rostered', 22, 99, { R: 92, HR: 25, RBI: 86, SB: 28, AVG: 0.278, OPS: 0.824 }, { draftRound: 14, yearsKept: 1, recentBoost: 1.18, age: 22 }),
  mlbBatter('mlb-p-6', 'William Contreras', 'MIL', ['C'], 'C', 'rostered', 38, 99, { R: 88, HR: 24, RBI: 88, SB: 7, AVG: 0.282, OPS: 0.845 }, { draftRound: 5, yearsKept: 0, age: 28 }),
  mlbBatter('mlb-p-7', 'Matt Olson', 'ATL', ['1B'], '1B', 'rostered', 32, 99, { R: 91, HR: 36, RBI: 106, SB: 1, AVG: 0.261, OPS: 0.868 }, { draftRound: 3, yearsKept: 0, age: 32 }),
  mlbBatter('mlb-p-8', 'Ketel Marte', 'ARI', ['2B'], '2B', 'rostered', 28, 99, { R: 94, HR: 29, RBI: 89, SB: 9, AVG: 0.285, OPS: 0.888 }, { draftRound: 4, yearsKept: 0, age: 32 }),
  mlbBatter('mlb-p-9', 'Wyatt Langford', 'TEX', ['OF'], 'Util', 'rostered', 44, 96, { R: 84, HR: 24, RBI: 81, SB: 22, AVG: 0.268, OPS: 0.818 }, { draftRound: 11, yearsKept: 0, recentBoost: 1.14, age: 24 }),
  mlbBatter('mlb-p-10', 'Vinnie Pasquantino', 'KC', ['1B'], 'Util', 'rostered', 112, 86, { R: 72, HR: 22, RBI: 88, SB: 1, AVG: 0.274, OPS: 0.802 }, { draftRound: 10, yearsKept: 0, age: 28 }),
  mlbBatter('mlb-p-11', 'Nolan Gorman', 'STL', ['2B', '3B'], 'BN', 'rostered', 218, 41, { R: 58, HR: 21, RBI: 62, SB: 4, AVG: 0.214, OPS: 0.712 }, { draftRound: 18, yearsKept: 0, recentBoost: 0.82, age: 26 }),
  mlbBatter('mlb-p-12', 'Mike Trout', 'LAA', ['OF'], 'IL10', 'rostered', 95, 92, { R: 68, HR: 26, RBI: 66, SB: 7, AVG: 0.262, OPS: 0.885 }, { draftRound: 8, yearsKept: 0, status: 'IL10', statusNote: 'Knee soreness — expected back in 9 days', age: 34 }),
  mlbPitcher('mlb-p-14', 'Paul Skenes', 'PIT', ['SP'], 'SP', 'rostered', 14, 100, { W: 15, QS: 24, SV: 0, K: 228, ERA: 2.42, WHIP: 0.96, ip: 192 }, { draftRound: 13, yearsKept: 1, twoStartWeek: true, recentBoost: 1.15, age: 24 }),
  mlbPitcher('mlb-p-15', 'Garrett Crochet', 'BOS', ['SP'], 'SP', 'rostered', 26, 99, { W: 14, QS: 21, SV: 0, K: 235, ERA: 2.98, WHIP: 1.05, ip: 182 }, { draftRound: 15, yearsKept: 0, recentBoost: 1.1, age: 27 }),
  mlbPitcher('mlb-p-16', 'Logan Gilbert', 'SEA', ['SP'], 'SP', 'rostered', 30, 99, { W: 13, QS: 23, SV: 0, K: 212, ERA: 3.08, WHIP: 0.94, ip: 198 }, { draftRound: 4, yearsKept: 0, age: 29 }),
  mlbPitcher('mlb-p-17', 'Hunter Greene', 'CIN', ['SP'], 'SP', 'rostered', 68, 94, { W: 12, QS: 18, SV: 0, K: 204, ERA: 3.24, WHIP: 1.08, ip: 170 }, { draftRound: 7, yearsKept: 0, twoStartWeek: true, age: 26 }),
  mlbPitcher('mlb-p-18', 'Devin Williams', 'NYY', ['RP'], 'RP', 'rostered', 54, 98, { W: 4, QS: 0, SV: 34, K: 96, ERA: 2.15, WHIP: 0.95, ip: 62 }, { draftRound: 5, yearsKept: 0, age: 31 }),
  mlbPitcher('mlb-p-19', 'A.J. Puk', 'ARI', ['RP'], 'RP', 'rostered', 175, 58, { W: 4, QS: 0, SV: 6, K: 84, ERA: 3.12, WHIP: 1.09, ip: 66 }, { draftRound: 16, yearsKept: 0, recentBoost: 0.9, age: 31 }),
  mlbPitcher('mlb-p-20', 'Mitch Keller', 'PIT', ['SP'], 'BN', 'rostered', 195, 52, { W: 9, QS: 14, SV: 0, K: 148, ERA: 4.35, WHIP: 1.32, ip: 168 }, { draftRound: 17, yearsKept: 0, recentBoost: 0.85, age: 30 }),
  mlbPitcher('mlb-p-21', 'Brayan Bello', 'BOS', ['SP'], 'BN', 'rostered', 208, 46, { W: 10, QS: 13, SV: 0, K: 138, ERA: 4.48, WHIP: 1.35, ip: 162 }, { draftRound: 19, yearsKept: 0, recentBoost: 0.88, age: 27 }),
];

const mlbOtherTeams: Team[] = [
  {
    id: 'mlb-t-2',
    name: 'Bay Area Sluggers',
    manager: 'Marcus',
    isUser: false,
    rank: 1,
    wins: 72,
    losses: 46,
    ties: 8,
    faabRemaining: 64,
    waiverPriority: 9,
    roster: [
      mlbBatter('mlb-o2-1', 'Shohei Ohtani', 'LAD', ['Util', 'OF'], 'Util', 'rostered', 1, 100, { R: 124, HR: 48, RBI: 118, SB: 42, AVG: 0.302, OPS: 1.028 }, { draftRound: 1 }),
      mlbBatter('mlb-o2-2', 'Mookie Betts', 'LAD', ['SS', '2B', 'OF'], 'SS', 'rostered', 9, 100, { R: 106, HR: 26, RBI: 88, SB: 18, AVG: 0.292, OPS: 0.896 }, { draftRound: 2 }),
      mlbBatter('mlb-o2-3', 'Steven Kwan', 'CLE', ['OF'], 'OF', 'rostered', 86, 93, { R: 90, HR: 11, RBI: 48, SB: 16, AVG: 0.304, OPS: 0.798 }, { draftRound: 8 }),
      mlbBatter('mlb-o2-4', 'Luis Arraez', 'SD', ['1B', '2B'], '1B', 'rostered', 108, 88, { R: 78, HR: 6, RBI: 46, SB: 8, AVG: 0.318, OPS: 0.768 }, { draftRound: 10 }),
      mlbBatter('mlb-o2-5', 'Brice Turang', 'MIL', ['2B'], '2B', 'rostered', 114, 85, { R: 76, HR: 9, RBI: 54, SB: 44, AVG: 0.259, OPS: 0.692 }, { draftRound: 11 }),
      mlbPitcher('mlb-o2-6', 'Emmanuel Clase', 'CLE', ['RP'], 'RP', 'rostered', 36, 100, { W: 5, QS: 0, SV: 44, K: 72, ERA: 1.65, WHIP: 0.84, ip: 72 }, { draftRound: 4 }),
      mlbPitcher('mlb-o2-7', 'Josh Hader', 'HOU', ['RP'], 'RP', 'rostered', 48, 99, { W: 5, QS: 0, SV: 38, K: 104, ERA: 2.45, WHIP: 0.94, ip: 68 }, { draftRound: 5 }),
      mlbPitcher('mlb-o2-8', 'Ryan Helsley', 'STL', ['RP'], 'P', 'rostered', 58, 99, { W: 4, QS: 0, SV: 39, K: 86, ERA: 2.38, WHIP: 1.02, ip: 66 }, { draftRound: 6 }),
      mlbPitcher('mlb-o2-9', 'Jhoan Duran', 'MIN', ['RP'], 'BN', 'rostered', 76, 95, { W: 4, QS: 0, SV: 28, K: 84, ERA: 2.75, WHIP: 1.04, ip: 63 }, { draftRound: 7 }),
      mlbPitcher('mlb-o2-10', 'Tarik Skubal', 'DET', ['SP'], 'SP', 'rostered', 10, 100, { W: 16, QS: 24, SV: 0, K: 226, ERA: 2.55, WHIP: 0.94, ip: 194 }, { draftRound: 3 }),
      mlbPitcher('mlb-o2-11', 'Zack Wheeler', 'PHI', ['SP'], 'SP', 'rostered', 16, 100, { W: 15, QS: 25, SV: 0, K: 218, ERA: 2.74, WHIP: 0.97, ip: 200 }, { draftRound: 2 }),
    ],
  },
  {
    id: 'mlb-t-3',
    name: 'Bronx Bombers',
    manager: 'Devon',
    isUser: false,
    rank: 3,
    wins: 66,
    losses: 52,
    ties: 8,
    faabRemaining: 42,
    waiverPriority: 6,
    roster: [
      mlbBatter('mlb-o3-1', 'Juan Soto', 'NYM', ['OF'], 'OF', 'rostered', 4, 100, { R: 116, HR: 38, RBI: 108, SB: 9, AVG: 0.289, OPS: 0.995 }, { draftRound: 1 }),
      mlbBatter('mlb-o3-2', 'Yordan Alvarez', 'HOU', ['OF', 'Util'], 'OF', 'rostered', 12, 100, { R: 94, HR: 38, RBI: 106, SB: 3, AVG: 0.301, OPS: 0.972 }, { draftRound: 2 }),
      mlbBatter('mlb-o3-3', 'Vladimir Guerrero Jr.', 'TOR', ['1B'], '1B', 'rostered', 15, 100, { R: 96, HR: 32, RBI: 104, SB: 4, AVG: 0.308, OPS: 0.922 }, { draftRound: 3 }),
      mlbBatter('mlb-o3-4', 'Rafael Devers', 'BOS', ['3B'], '3B', 'rostered', 24, 100, { R: 90, HR: 33, RBI: 100, SB: 4, AVG: 0.278, OPS: 0.884 }, { draftRound: 3 }),
      mlbBatter('mlb-o3-5', 'Corbin Carroll', 'ARI', ['OF'], 'OF', 'rostered', 18, 100, { R: 102, HR: 23, RBI: 74, SB: 42, AVG: 0.264, OPS: 0.822 }, { draftRound: 2 }),
      mlbPitcher('mlb-o3-6', 'Corbin Burnes', 'ARI', ['SP'], 'SP', 'rostered', 20, 100, { W: 14, QS: 23, SV: 0, K: 196, ERA: 3.04, WHIP: 1.06, ip: 196 }, { draftRound: 2 }),
      mlbPitcher('mlb-o3-7', 'Félix Bautista', 'BAL', ['RP'], 'RP', 'rostered', 66, 94, { W: 4, QS: 0, SV: 33, K: 102, ERA: 2.30, WHIP: 0.98, ip: 62 }, { draftRound: 7 }),
      mlbPitcher('mlb-o3-8', 'Raisel Iglesias', 'ATL', ['RP'], 'RP', 'rostered', 72, 95, { W: 4, QS: 0, SV: 34, K: 74, ERA: 2.68, WHIP: 0.96, ip: 65 }, { draftRound: 7 }),
      mlbPitcher('mlb-o3-9', 'Sonny Gray', 'STL', ['SP'], 'SP', 'rostered', 88, 92, { W: 12, QS: 18, SV: 0, K: 192, ERA: 3.48, WHIP: 1.12, ip: 174 }, { draftRound: 8 }),
    ],
  },
  {
    id: 'mlb-t-4',
    name: 'Wrigley Ivy Crew',
    manager: 'Hannah',
    isUser: false,
    rank: 4,
    wins: 64,
    losses: 56,
    ties: 6,
    faabRemaining: 81,
    waiverPriority: 4,
    roster: [
      mlbBatter('mlb-o4-1', 'Bobby Witt Jr.', 'KC', ['SS'], 'SS', 'rostered', 3, 100, { R: 118, HR: 33, RBI: 105, SB: 38, AVG: 0.312, OPS: 0.942 }, { draftRound: 1 }),
      mlbBatter('mlb-o4-2', 'Julio Rodríguez', 'SEA', ['OF'], 'OF', 'rostered', 13, 100, { R: 94, HR: 27, RBI: 88, SB: 30, AVG: 0.276, OPS: 0.824 }, { draftRound: 2 }),
      mlbBatter('mlb-o4-3', 'CJ Abrams', 'WSH', ['SS'], 'Util', 'rostered', 46, 97, { R: 88, HR: 20, RBI: 68, SB: 36, AVG: 0.256, OPS: 0.768 }, { draftRound: 5 }),
      mlbBatter('mlb-o4-4', 'Oneil Cruz', 'PIT', ['SS', 'OF'], 'OF', 'rostered', 42, 97, { R: 84, HR: 28, RBI: 84, SB: 26, AVG: 0.254, OPS: 0.805 }, { draftRound: 5 }),
      mlbPitcher('mlb-o4-5', 'Dylan Cease', 'SD', ['SP'], 'SP', 'rostered', 34, 99, { W: 14, QS: 20, SV: 0, K: 222, ERA: 3.35, WHIP: 1.10, ip: 188 }, { draftRound: 4 }),
      mlbPitcher('mlb-o4-6', 'Andrés Muñoz', 'SEA', ['RP'], 'RP', 'rostered', 74, 96, { W: 3, QS: 0, SV: 32, K: 88, ERA: 2.28, WHIP: 0.98, ip: 64 }, { draftRound: 8 }),
      mlbPitcher('mlb-o4-7', 'Cole Ragans', 'KC', ['SP'], 'SP', 'rostered', 29, 99, { W: 13, QS: 21, SV: 0, K: 224, ERA: 3.10, WHIP: 1.09, ip: 186 }, { draftRound: 4 }),
      mlbPitcher('mlb-o4-8', 'Robert Suarez', 'SD', ['RP'], 'RP', 'rostered', 82, 93, { W: 4, QS: 0, SV: 35, K: 68, ERA: 2.85, WHIP: 1.06, ip: 64 }, { draftRound: 9 }),
    ],
  },
  {
    id: 'mlb-t-5',
    name: 'Southside Aces',
    manager: 'Chris',
    isUser: false,
    rank: 5,
    wins: 59,
    losses: 61,
    ties: 6,
    faabRemaining: 55,
    waiverPriority: 3,
    roster: [
      mlbBatter('mlb-o5-1', 'José Ramírez', 'CLE', ['3B'], '3B', 'rostered', 5, 100, { R: 106, HR: 34, RBI: 108, SB: 34, AVG: 0.281, OPS: 0.884 }, { draftRound: 1 }),
      mlbBatter('mlb-o5-2', 'Bryce Harper', 'PHI', ['1B'], '1B', 'rostered', 17, 100, { R: 94, HR: 31, RBI: 96, SB: 9, AVG: 0.286, OPS: 0.912 }, { draftRound: 2 }),
      mlbBatter('mlb-o5-3', 'Jarren Duran', 'BOS', ['OF'], 'OF', 'rostered', 25, 99, { R: 104, HR: 21, RBI: 74, SB: 36, AVG: 0.284, OPS: 0.838 }, { draftRound: 6 }),
      mlbBatter('mlb-o5-4', 'Adley Rutschman', 'BAL', ['C'], 'C', 'rostered', 62, 97, { R: 78, HR: 21, RBI: 82, SB: 2, AVG: 0.272, OPS: 0.812 }, { draftRound: 6 }),
      mlbPitcher('mlb-o5-5', 'Chris Sale', 'ATL', ['SP'], 'SP', 'rostered', 27, 99, { W: 15, QS: 21, SV: 0, K: 218, ERA: 2.88, WHIP: 1.02, ip: 176 }, { draftRound: 5 }),
      mlbPitcher('mlb-o5-6', 'Blake Snell', 'LAD', ['SP'], 'SP', 'rostered', 39, 98, { W: 13, QS: 18, SV: 0, K: 215, ERA: 3.05, WHIP: 1.09, ip: 168 }, { draftRound: 5 }),
      mlbPitcher('mlb-o5-7', 'Camilo Doval', 'SF', ['RP'], 'RP', 'rostered', 124, 78, { W: 3, QS: 0, SV: 24, K: 76, ERA: 3.45, WHIP: 1.24, ip: 60 }, { draftRound: 11 }),
    ],
  },
  {
    id: 'mlb-t-6',
    name: 'Mile High Mashers',
    manager: 'Taylor',
    isUser: false,
    rank: 6,
    wins: 51,
    losses: 69,
    ties: 6,
    faabRemaining: 90,
    waiverPriority: 1,
    roster: [
      mlbBatter('mlb-o6-1', 'Fernando Tatis Jr.', 'SD', ['OF'], 'OF', 'rostered', 11, 100, { R: 100, HR: 32, RBI: 90, SB: 26, AVG: 0.279, OPS: 0.884 }, { draftRound: 1 }),
      mlbBatter('mlb-o6-2', 'Freddie Freeman', 'LAD', ['1B'], '1B', 'rostered', 19, 100, { R: 98, HR: 25, RBI: 98, SB: 12, AVG: 0.296, OPS: 0.892 }, { draftRound: 2 }),
      mlbBatter('mlb-o6-3', 'Brenton Doyle', 'COL', ['OF'], 'OF', 'rostered', 78, 92, { R: 82, HR: 23, RBI: 74, SB: 30, AVG: 0.262, OPS: 0.778 }, { draftRound: 9 }),
      mlbPitcher('mlb-o6-4', 'Edwin Díaz', 'NYM', ['RP'], 'RP', 'rostered', 56, 98, { W: 4, QS: 0, SV: 35, K: 96, ERA: 2.55, WHIP: 0.99, ip: 62 }, { draftRound: 6 }),
      mlbPitcher('mlb-o6-5', 'Roki Sasaki', 'LAD', ['SP'], 'SP', 'rostered', 52, 97, { W: 12, QS: 17, SV: 0, K: 194, ERA: 3.18, WHIP: 1.07, ip: 156 }, { draftRound: 8 }),
      mlbPitcher('mlb-o6-6', 'George Kirby', 'SEA', ['SP'], 'SP', 'rostered', 40, 99, { W: 13, QS: 21, SV: 0, K: 178, ERA: 3.22, WHIP: 1.02, ip: 188 }, { draftRound: 4 }),
    ],
  },
];

const mlbFreeAgents: Player[] = [
  mlbPitcher('mlb-fa-1', 'Mason Miller', 'ATH', ['RP'], undefined, 'W', 62, 74, { W: 3, QS: 0, SV: 31, K: 104, ERA: 2.18, WHIP: 0.89, ip: 65 }, { recentBoost: 1.24, nextMatchup: '6 team games (High SV opp)', age: 27 }),
  mlbPitcher('mlb-fa-2', 'Jeff Hoffman', 'TOR', ['RP'], undefined, 'FA', 118, 54, { W: 4, QS: 0, SV: 27, K: 88, ERA: 2.52, WHIP: 0.98, ip: 64 }, { recentBoost: 1.18, nextMatchup: '7 team games (Closer)', age: 33 }),
  mlbBatter('mlb-fa-3', 'Victor Robles', 'SEA', ['OF'], undefined, 'FA', 155, 42, { R: 74, HR: 8, RBI: 42, SB: 38, AVG: 0.278, OPS: 0.742 }, { recentBoost: 1.22, nextMatchup: '7 games (Leadoff)', age: 29 }),
  mlbPitcher('mlb-fa-4', 'Spencer Schwellenbach', 'ATL', ['SP'], undefined, 'W', 96, 63, { W: 12, QS: 19, SV: 0, K: 178, ERA: 3.16, WHIP: 1.03, ip: 174 }, { twoStartWeek: true, recentBoost: 1.2, nextMatchup: '2 starts (vs WSH, @ MIA)', age: 26 }),
  mlbBatter('mlb-fa-5', 'Junior Caminero', 'TB', ['3B'], undefined, 'W', 84, 68, { R: 78, HR: 29, RBI: 88, SB: 6, AVG: 0.268, OPS: 0.828 }, { recentBoost: 1.25, nextMatchup: '6 games (Cleanup)', age: 22 }),
  mlbPitcher('mlb-fa-6', 'Taj Bradley', 'TB', ['SP'], undefined, 'FA', 142, 47, { W: 11, QS: 16, SV: 0, K: 186, ERA: 3.58, WHIP: 1.14, ip: 164 }, { twoStartWeek: true, recentBoost: 1.12, nextMatchup: '2 starts (vs CWS, vs DET)', age: 25 }),
  mlbBatter('mlb-fa-7', 'Masyn Winn', 'STL', ['SS'], undefined, 'FA', 148, 49, { R: 84, HR: 16, RBI: 62, SB: 19, AVG: 0.274, OPS: 0.764 }, { recentBoost: 1.14, nextMatchup: '7 games (Leadoff)', age: 24 }),
  mlbPitcher('mlb-fa-8', 'Lucas Erceg', 'KC', ['RP'], undefined, 'FA', 136, 51, { W: 4, QS: 0, SV: 24, K: 80, ERA: 2.86, WHIP: 1.04, ip: 64 }, { recentBoost: 1.15, nextMatchup: '6 team games (Closer)', age: 31 }),
  mlbBatter('mlb-fa-9', 'Dylan Crews', 'WSH', ['OF'], undefined, 'W', 126, 57, { R: 76, HR: 18, RBI: 64, SB: 26, AVG: 0.258, OPS: 0.758 }, { recentBoost: 1.16, nextMatchup: '6 games (2-hole)', age: 24 }),
  mlbPitcher('mlb-fa-10', 'Jared Jones', 'PIT', ['SP'], undefined, 'FA', 132, 53, { W: 10, QS: 16, SV: 0, K: 188, ERA: 3.62, WHIP: 1.12, ip: 160 }, { twoStartWeek: true, recentBoost: 1.18, nextMatchup: '2 starts (vs COL, @ STL)', age: 24 }),
  mlbBatter('mlb-fa-11', 'Xavier Edwards', 'MIA', ['SS', '2B'], undefined, 'FA', 162, 39, { R: 74, HR: 3, RBI: 38, SB: 36, AVG: 0.296, OPS: 0.744 }, { recentBoost: 1.1, nextMatchup: '6 games (Leadoff)', age: 26 }),
  mlbBatter('mlb-fa-12', 'Yainer Diaz', 'HOU', ['C', '1B'], undefined, 'FA', 92, 66, { R: 72, HR: 22, RBI: 84, SB: 2, AVG: 0.286, OPS: 0.806 }, { recentBoost: 1.08, nextMatchup: '6 games (Everyday C)', age: 27 }),
  mlbPitcher('mlb-fa-13', 'Clarke Schmidt', 'NYY', ['SP'], undefined, 'FA', 168, 36, { W: 11, QS: 15, SV: 0, K: 162, ERA: 3.44, WHIP: 1.16, ip: 158 }, { twoStartWeek: true, recentBoost: 1.09, nextMatchup: '2 starts (@ OAK, vs TB)', age: 30 }),
  mlbPitcher('mlb-fa-14', 'Griffin Jax', 'MIN', ['RP'], undefined, 'FA', 178, 34, { W: 5, QS: 0, SV: 14, K: 96, ERA: 2.32, WHIP: 0.91, ip: 70 }, { recentBoost: 1.17, nextMatchup: 'Elite ratios + K', age: 31 }),
];

const mlbDemoLeague: League = {
  id: 'demo-mlb-keeper',
  name: 'Diamond Dynasty Keepers (12-Team)',
  sport: 'mlb',
  season: 2026,
  format: 'h2h_categories',
  currentWeek: 11,
  totalTeams: 12,
  isDemo: true,
  lastSyncedAt: new Date().toISOString(),
  categories: MLB_H2H_CATEGORIES,
  rosterPositions: ['C', '1B', '2B', '3B', 'SS', 'OF', 'OF', 'OF', 'Util', 'Util', 'SP', 'SP', 'SP', 'SP', 'RP', 'RP', 'BN', 'BN', 'BN', 'IL10'],
  keeperRules: {
    mode: 'round_cost',
    maxKeepers: 5,
    roundPenalty: 1,
    undraftedRound: 15,
    salaryInflation: 5,
    salaryBudget: 260,
    maxYearsKept: 3,
  },
  teams: [
    {
      id: 'mlb-t-1',
      name: 'Your Squad (Dugout Kings)',
      manager: 'You',
      isUser: true,
      rank: 2,
      wins: 69,
      losses: 49,
      ties: 8,
      faabRemaining: 78,
      waiverPriority: 5,
      roster: mlbUserRoster,
    },
    ...mlbOtherTeams,
  ],
  freeAgents: mlbFreeAgents,
  matchups: [
    {
      id: 'mlb-m-1',
      week: 11,
      teamAId: 'mlb-t-1',
      teamBId: 'mlb-t-2',
      teamAScore: 6,
      teamBScore: 5,
      ties: 1,
      status: 'live',
      categories: [
        { categoryKey: 'R', teamAValue: 34, teamBValue: 32, winner: 'A', isClose: true, marginText: '+2' },
        { categoryKey: 'HR', teamAValue: 13, teamBValue: 9, winner: 'A', isClose: false, marginText: '+4' },
        { categoryKey: 'RBI', teamAValue: 39, teamBValue: 31, winner: 'A', isClose: false, marginText: '+8' },
        { categoryKey: 'SB', teamAValue: 5, teamBValue: 7, winner: 'B', isClose: true, marginText: '-2' },
        { categoryKey: 'AVG', teamAValue: 0.278, teamBValue: 0.286, winner: 'B', isClose: true, marginText: '-.008' },
        { categoryKey: 'OPS', teamAValue: 0.884, teamBValue: 0.842, winner: 'A', isClose: false, marginText: '+.042' },
        { categoryKey: 'W', teamAValue: 4, teamBValue: 4, winner: 'tie', isClose: true, marginText: 'TIE' },
        { categoryKey: 'QS', teamAValue: 6, teamBValue: 5, winner: 'A', isClose: true, marginText: '+1' },
        { categoryKey: 'SV', teamAValue: 2, teamBValue: 4, winner: 'B', isClose: true, marginText: '-2' },
        { categoryKey: 'K', teamAValue: 58, teamBValue: 51, winner: 'A', isClose: false, marginText: '+7' },
        { categoryKey: 'ERA', teamAValue: 3.18, teamBValue: 2.94, winner: 'B', isClose: true, marginText: '+0.24' },
        { categoryKey: 'WHIP', teamAValue: 1.09, teamBValue: 1.04, winner: 'B', isClose: true, marginText: '+0.05' },
      ],
    },
    {
      id: 'mlb-m-2',
      week: 11,
      teamAId: 'mlb-t-3',
      teamBId: 'mlb-t-4',
      teamAScore: 7,
      teamBScore: 4,
      ties: 1,
      status: 'live',
    },
    {
      id: 'mlb-m-3',
      week: 11,
      teamAId: 'mlb-t-5',
      teamBId: 'mlb-t-6',
      teamAScore: 8,
      teamBScore: 4,
      ties: 0,
      status: 'live',
    },
  ],
};

// ============================================================
// DEMO LEAGUE 2: NFL H2H PPR POINTS LEAGUE
// ============================================================
const nflUserRoster: Player[] = [
  nflPlayer('nfl-p-1', 'Josh Allen', 'BUF', ['QB'], 'QB', 'rostered', 18, 100, 24.6, { PASS_YD: 4120, RUSH_YD: 580, TD: 41 }, { draftRound: 2, nextMatchup: 'vs MIA' }),
  nflPlayer('nfl-p-2', 'Bijan Robinson', 'ATL', ['RB'], 'RB', 'rostered', 5, 100, 19.8, { RUSH_YD: 1380, REC: 64, REC_YD: 510, TD: 14 }, { draftRound: 1, nextMatchup: 'vs CAR' }),
  nflPlayer('nfl-p-3', 'Jahmyr Gibbs', 'DET', ['RB'], 'RB', 'rostered', 9, 100, 19.2, { RUSH_YD: 1240, REC: 58, REC_YD: 495, TD: 15 }, { draftRound: 4, nextMatchup: '@ CHI', recentBoost: 1.12 }),
  nflPlayer('nfl-p-4', 'Amon-Ra St. Brown', 'DET', ['WR'], 'WR', 'rostered', 7, 100, 19.4, { REC: 114, REC_YD: 1320, TD: 11 }, { draftRound: 3, nextMatchup: '@ CHI' }),
  nflPlayer('nfl-p-5', 'Garrett Wilson', 'NYJ', ['WR'], 'WR', 'rostered', 22, 99, 15.8, { REC: 96, REC_YD: 1160, TD: 8 }, { draftRound: 2, nextMatchup: 'vs NE' }),
  nflPlayer('nfl-p-6', 'Trey McBride', 'ARI', ['TE'], 'TE', 'rostered', 34, 99, 14.9, { REC: 98, REC_YD: 1040, TD: 6 }, { draftRound: 7, nextMatchup: '@ LAR', recentBoost: 1.1 }),
  nflPlayer('nfl-p-7', 'Brian Thomas Jr.', 'JAX', ['WR'], 'W/R/T', 'rostered', 28, 98, 16.4, { REC: 84, REC_YD: 1240, TD: 10 }, { draftRound: 10, nextMatchup: 'vs IND', recentBoost: 1.18 }),
  nflPlayer('nfl-p-8', 'Chuba Hubbard', 'CAR', ['RB'], 'BN', 'rostered', 68, 91, 13.8, { RUSH_YD: 1080, REC: 38, REC_YD: 240, TD: 8 }, { draftRound: 9, nextMatchup: '@ ATL' }),
  nflPlayer('nfl-p-9', 'Rome Odunze', 'CHI', ['WR'], 'BN', 'rostered', 82, 84, 12.1, { REC: 68, REC_YD: 920, TD: 6 }, { draftRound: 8, nextMatchup: 'vs DET', recentBoost: 1.08 }),
  nflPlayer('nfl-p-10', 'Rico Dowdle', 'DAL', ['RB'], 'BN', 'rostered', 112, 64, 10.6, { RUSH_YD: 820, REC: 32, REC_YD: 210, TD: 5 }, { draftRound: 12, nextMatchup: 'vs NYG', recentBoost: 0.9 }),
  nflPlayer('nfl-p-11', 'Jaylen Warren', 'PIT', ['RB'], 'BN', 'rostered', 135, 55, 9.4, { RUSH_YD: 640, REC: 44, REC_YD: 310, TD: 3 }, { draftRound: 13, nextMatchup: '@ CLE', recentBoost: 0.88 }),
];

const nflOtherTeams: Team[] = [
  {
    id: 'nfl-t-2',
    name: 'Gridiron Reapers',
    manager: 'Sam',
    isUser: false,
    rank: 1,
    wins: 10,
    losses: 3,
    ties: 0,
    pointsFor: 1712.4,
    faabRemaining: 35,
    roster: [
      nflPlayer('nfl-o2-1', 'Lamar Jackson', 'BAL', ['QB'], 'QB', 'rostered', 20, 100, 25.1, { PASS_YD: 3980, RUSH_YD: 820, TD: 40 }, { draftRound: 3 }),
      nflPlayer('nfl-o2-2', 'Ja\'Marr Chase', 'CIN', ['WR'], 'WR', 'rostered', 2, 100, 22.4, { REC: 118, REC_YD: 1580, TD: 15 }, { draftRound: 1 }),
      nflPlayer('nfl-o2-3', 'Justin Jefferson', 'MIN', ['WR'], 'WR', 'rostered', 3, 100, 20.6, { REC: 106, REC_YD: 1520, TD: 11 }, { draftRound: 1 }),
      nflPlayer('nfl-o2-4', 'Saquon Barkley', 'PHI', ['RB'], 'RB', 'rostered', 6, 100, 20.8, { RUSH_YD: 1560, REC: 42, REC_YD: 320, TD: 15 }, { draftRound: 2 }),
      nflPlayer('nfl-o2-5', 'Tony Pollard', 'TEN', ['RB'], 'RB', 'rostered', 72, 89, 12.6, { RUSH_YD: 980, REC: 40, REC_YD: 260, TD: 6 }, { draftRound: 6 }),
      nflPlayer('nfl-o2-6', 'Brock Bowers', 'LV', ['TE'], 'TE', 'rostered', 24, 100, 16.2, { REC: 104, REC_YD: 1140, TD: 7 }, { draftRound: 8 }),
    ],
  },
  {
    id: 'nfl-t-3',
    name: 'Fourth & Long',
    manager: 'Alex',
    isUser: false,
    rank: 3,
    wins: 8,
    losses: 5,
    ties: 0,
    pointsFor: 1598.2,
    faabRemaining: 58,
    roster: [
      nflPlayer('nfl-o3-1', 'Jayden Daniels', 'WSH', ['QB'], 'QB', 'rostered', 36, 99, 22.8, { PASS_YD: 3720, RUSH_YD: 790, TD: 32 }, { draftRound: 9 }),
      nflPlayer('nfl-o3-2', 'CeeDee Lamb', 'DAL', ['WR'], 'WR', 'rostered', 4, 100, 19.6, { REC: 108, REC_YD: 1380, TD: 10 }, { draftRound: 1 }),
      nflPlayer('nfl-o3-3', 'Puka Nacua', 'LAR', ['WR'], 'WR', 'rostered', 12, 100, 18.9, { REC: 102, REC_YD: 1340, TD: 8 }, { draftRound: 5 }),
      nflPlayer('nfl-o3-4', 'Bucky Irving', 'TB', ['RB'], 'RB', 'rostered', 38, 97, 16.4, { RUSH_YD: 1140, REC: 52, REC_YD: 410, TD: 10 }, { draftRound: 11 }),
      nflPlayer('nfl-o3-5', 'De\'Von Achane', 'MIA', ['RB'], 'RB', 'rostered', 14, 100, 18.4, { RUSH_YD: 1040, REC: 74, REC_YD: 580, TD: 13 }, { draftRound: 2 }),
      nflPlayer('nfl-o3-6', 'George Kittle', 'SF', ['TE'], 'TE', 'rostered', 48, 98, 14.6, { REC: 74, REC_YD: 1020, TD: 9 }, { draftRound: 5 }),
    ],
  },
];

const nflFreeAgents: Player[] = [
  nflPlayer('nfl-fa-1', 'Jauan Jennings', 'SF', ['WR'], undefined, 'W', 96, 61, 14.2, { REC: 78, REC_YD: 1010, TD: 7 }, { recentBoost: 1.22, nextMatchup: 'vs SEA (High target share)' }),
  nflPlayer('nfl-fa-2', 'Tyrone Tracy Jr.', 'NYG', ['RB'], undefined, 'W', 92, 58, 13.4, { RUSH_YD: 940, REC: 42, REC_YD: 310, TD: 7 }, { recentBoost: 1.18, nextMatchup: 'vs NO (Lead back)' }),
  nflPlayer('nfl-fa-3', 'Tucker Kraft', 'GB', ['TE'], undefined, 'FA', 110, 52, 11.8, { REC: 62, REC_YD: 780, TD: 8 }, { recentBoost: 1.16, nextMatchup: '@ MIN (Red-zone target)' }),
  nflPlayer('nfl-fa-4', 'Bo Nix', 'DEN', ['QB'], undefined, 'FA', 118, 54, 19.4, { PASS_YD: 3750, RUSH_YD: 460, TD: 30 }, { recentBoost: 1.15, nextMatchup: 'vs LV (Streaming QB1)' }),
  nflPlayer('nfl-fa-5', 'Rashid Shaheed', 'NO', ['WR'], undefined, 'FA', 124, 44, 12.6, { REC: 60, REC_YD: 940, TD: 6 }, { recentBoost: 1.12, nextMatchup: 'vs NYG (Deep threat)' }),
  nflPlayer('nfl-fa-6', 'Isaac Guerendo', 'SF', ['RB'], undefined, 'FA', 132, 38, 11.9, { RUSH_YD: 760, REC: 28, REC_YD: 240, TD: 6 }, { recentBoost: 1.25, nextMatchup: 'Handcuff + Flex upside' }),
];

const nflDemoLeague: League = {
  id: 'demo-nfl-ppr',
  name: 'Sunday Gridiron PPR (12-Team)',
  sport: 'nfl',
  season: 2026,
  format: 'h2h_points',
  currentWeek: 14,
  totalTeams: 12,
  isDemo: true,
  lastSyncedAt: new Date().toISOString(),
  categories: NFL_POINTS_CATEGORIES,
  rosterPositions: ['QB', 'RB', 'RB', 'WR', 'WR', 'TE', 'W/R/T', 'BN', 'BN', 'BN', 'BN'],
  keeperRules: {
    mode: 'round_cost',
    maxKeepers: 2,
    roundPenalty: 2,
    undraftedRound: 12,
    salaryInflation: 8,
    salaryBudget: 200,
    maxYearsKept: 2,
  },
  teams: [
    {
      id: 'nfl-t-1',
      name: 'Your Squad (Endzone IQ)',
      manager: 'You',
      isUser: true,
      rank: 2,
      wins: 9,
      losses: 4,
      ties: 0,
      pointsFor: 1684.8,
      faabRemaining: 46,
      waiverPriority: 7,
      roster: nflUserRoster,
    },
    ...nflOtherTeams,
  ],
  freeAgents: nflFreeAgents,
  matchups: [
    {
      id: 'nfl-m-1',
      week: 14,
      teamAId: 'nfl-t-1',
      teamBId: 'nfl-t-2',
      teamAScore: 118.4,
      teamBScore: 112.9,
      teamAProjected: 138.6,
      teamBProjected: 134.2,
      status: 'live',
    },
    {
      id: 'nfl-m-2',
      week: 14,
      teamAId: 'nfl-t-3',
      teamBId: 'nfl-t-2',
      teamAScore: 124.2,
      teamBScore: 109.5,
      teamAProjected: 131.0,
      teamBProjected: 126.4,
      status: 'final',
    },
  ],
};

export const DEMO_LEAGUES: League[] = [mlbDemoLeague, nflDemoLeague];
