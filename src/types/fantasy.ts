export type Sport = 'mlb' | 'nfl';

export type ScoringFormat = 'h2h_categories' | 'h2h_points' | 'roto';

export type KeeperRuleMode = 'round_cost' | 'auction_salary' | 'flat_count';

export type PlayerNoteTag = 'Keep' | 'Trade Block' | 'Target' | 'Injury Watch' | 'Stream' | 'Sleeper';

export interface StatCategory {
  id: string;
  key: string; // e.g. 'R', 'HR', 'RBI', 'SB', 'AVG', 'OPS', 'W', 'QS', 'SV', 'K', 'ERA', 'WHIP', 'PTS'
  label: string;
  group: 'batting' | 'pitching' | 'offense' | 'defense';
  higherIsBetter: boolean;
  isRate?: boolean; // e.g., AVG, OPS, ERA, WHIP
  decimals?: number;
  weight?: number; // for H2H points or custom importance
  yahooStatId?: string;
}

export interface PlayerStats {
  /** Season-to-date or current projection values keyed by StatCategory.key */
  season: Record<string, number>;
  /** Last 14 days (MLB) or Last 3 weeks (NFL) rolling stats */
  recent: Record<string, number>;
  /** Rest-of-season projected stats */
  projected: Record<string, number>;
  /** Volume denominator for rate stats (AB/PA for hitters, IP for pitchers) */
  volume?: {
    ab?: number;
    ip?: number;
    games?: number;
  };
}

export interface KeeperMeta {
  draftRound?: number; // Round originally drafted (e.g., 1..23). Undefined = undrafted FA
  auctionSalary?: number; // Auction cost in $
  yearsKept: number; // How many times already kept
  eligible: boolean;
}

export interface Player {
  id: string;
  yahooPlayerKey?: string;
  name: string;
  sport: Sport;
  proTeam: string; // e.g., 'LAD', 'NYY', 'KC', 'BUF'
  positions: string[]; // Eligible positions, e.g. ['SS', '2B'] or ['SP', 'RP'] or ['WR']
  rosterSlot?: string; // Active slot ('C', '1B', 'OF', 'SP', 'BN', 'IL', etc.)
  status: 'healthy' | 'DTD' | 'IL10' | 'IL15' | 'IL60' | 'Q' | 'O' | 'IR' | 'NA';
  statusNote?: string;
  availability: 'rostered' | 'FA' | 'W';
  waiverClearDate?: string;
  percentOwned: number;
  adp: number; // Consensus ADP (overall pick)
  projectedPoints?: number; // For H2H Points leagues
  age?: number;
  batsThrows?: string; // e.g., 'L/R'
  nextMatchup?: string; // e.g., 'vs COL (2 starts)' or '@ CIN'
  twoStartWeek?: boolean; // MLB streaming flag
  stats: PlayerStats;
  keeper?: KeeperMeta;
  yahooUrl?: string;
}

export interface Team {
  id: string;
  yahooTeamKey?: string;
  name: string;
  manager: string;
  isUser: boolean;
  rank: number;
  wins: number;
  losses: number;
  ties: number;
  pointsFor?: number;
  faabRemaining?: number;
  waiverPriority?: number;
  roster: Player[];
}

export interface MatchupCategoryScore {
  categoryKey: string;
  teamAValue: number;
  teamBValue: number;
  winner: 'A' | 'B' | 'tie';
  isClose: boolean; // Swing category flag
  marginText: string;
}

export interface Matchup {
  id: string;
  week: number;
  teamAId: string;
  teamBId: string;
  teamAScore: number; // Category wins (for H2H Cat) or Fantasy Points (for H2H Pts)
  teamBScore: number;
  ties?: number;
  teamAProjected?: number;
  teamBProjected?: number;
  categories?: MatchupCategoryScore[];
  status: 'live' | 'upcoming' | 'final';
}

export interface KeeperRules {
  mode: KeeperRuleMode;
  maxKeepers: number;
  roundPenalty: number; // e.g., 1 = move up 1 round per year kept
  undraftedRound: number; // e.g., 15 = FA pickups cost Round 15
  salaryInflation: number; // e.g., $5 per year
  salaryBudget: number; // e.g., $260 total auction budget
  maxYearsKept: number; // e.g., 3 years max
}

export interface League {
  id: string;
  yahooLeagueKey?: string;
  yahooLeagueUrl?: string;
  name: string;
  sport: Sport;
  season: number;
  format: ScoringFormat;
  currentWeek: number;
  totalTeams: number;
  isDemo: boolean;
  lastSyncedAt: string;
  categories: StatCategory[];
  rosterPositions: string[];
  keeperRules: KeeperRules;
  teams: Team[];
  freeAgents: Player[];
  matchups: Matchup[];
}

export interface PlayerNote {
  playerId: string;
  playerName: string;
  leagueId: string;
  text: string;
  tags: PlayerNoteTag[];
  updatedAt: string;
}

export interface LeagueNote {
  id: string;
  leagueId: string;
  title: string;
  text: string;
  updatedAt: string;
}

export interface KeeperOverride {
  selected?: boolean;
  draftRound?: number;
  auctionSalary?: number;
  yearsKept?: number;
}

export interface SavedTradeScenario {
  id: string;
  leagueId: string;
  name: string;
  partnerTeamId: string;
  givePlayerIds: string[];
  receivePlayerIds: string[];
  givePickRound?: number;
  receivePickRound?: number;
  notes?: string;
  createdAt: string;
}

export interface GitHubSyncConfig {
  githubRepo: string; // e.g. 'barnettjr/FanSportsApp'
  githubToken: string; // Personal Access Token with gist + workflow scopes (stored only on your device)
  gistId: string; // Private GitHub Gist ID storing leagues.json, user-state.json, and yahoo-tokens.json
  yahooClientId: string; // Public Yahoo App Client ID (Client Secret stays only in GitHub Secrets!)
  lastSyncedAt?: string;
}

export interface UserPersistedState {
  version: number;
  updatedAt: string;
  activeLeagueId?: string;
  playerNotes: Record<string, PlayerNote>; // key: `${leagueId}:${playerId}`
  leagueNotes: LeagueNote[];
  watchlist: Record<string, string[]>; // leagueId -> playerId[]
  keeperOverrides: Record<string, Record<string, KeeperOverride>>; // leagueId -> playerId -> override
  keeperRulesOverrides: Record<string, KeeperRules>; // leagueId -> custom keeper rules
  savedTrades: SavedTradeScenario[];
}
