import type { GitHubSyncConfig, UserPersistedState } from '../types/fantasy';
import { detectGitHubRepoFromLocation } from './githubSync';

const STATE_KEY = 'rosteriq_user_state_v1';
const GITHUB_SYNC_KEY = 'rosteriq_github_sync_v1';

export const DEFAULT_USER_STATE: UserPersistedState = {
  version: 1,
  updatedAt: new Date().toISOString(),
  playerNotes: {
    'demo-mlb-keeper:mlb-p-1': {
      playerId: 'mlb-p-1',
      playerName: 'Elly De La Cruz',
      leagueId: 'demo-mlb-keeper',
      text: 'Locked Rd 8 keeper — elite SB anchor. Do NOT trade unless getting top-5 hitter + closer.',
      tags: ['Keep'],
      updatedAt: new Date().toISOString(),
    },
    'demo-mlb-keeper:mlb-p-14': {
      playerId: 'mlb-p-14',
      playerName: 'Paul Skenes',
      leagueId: 'demo-mlb-keeper',
      text: 'Rd 12 keeper theft. Aces ERA/WHIP/K every week.',
      tags: ['Keep'],
      updatedAt: new Date().toISOString(),
    },
    'demo-mlb-keeper:mlb-fa-1': {
      playerId: 'mlb-fa-1',
      playerName: 'Mason Miller',
      leagueId: 'demo-mlb-keeper',
      text: 'Monitor saves role — huge K/9 and SV boost for close H2H weeks.',
      tags: ['Target'],
      updatedAt: new Date().toISOString(),
    },
  },
  leagueNotes: [
    {
      id: 'ln-1',
      leagueId: 'demo-mlb-keeper',
      title: '2026 Keeper Deadline Strategy',
      text: 'Keepers lock 1 week before draft. Prioritize surplus rounds (Rd 8+ players with top-40 ADP) over keeping Rd 1-2 stars at market cost. Need to protect at least 1 elite SP and 1 SB source.',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'ln-2',
      leagueId: 'demo-mlb-keeper',
      title: 'Trade Partner Tendencies',
      text: 'Bronx Bombers always overpay for saves in June. Bay Area Sluggers has 4 closers and desperately needs HR/RBI — prime trade target.',
      updatedAt: new Date().toISOString(),
    },
  ],
  watchlist: {
    'demo-mlb-keeper': ['mlb-fa-1', 'mlb-fa-3', 'mlb-fa-5'],
    'demo-nfl-ppr': ['nfl-fa-1', 'nfl-fa-2'],
  },
  keeperOverrides: {
    'demo-mlb-keeper': {
      'mlb-p-1': { selected: true },
      'mlb-p-14': { selected: true },
      'mlb-p-2': { selected: true },
      'mlb-p-5': { selected: true },
      'mlb-p-15': { selected: true },
    },
  },
  keeperRulesOverrides: {},
  savedTrades: [],
};

export function getDefaultGitHubConfig(): GitHubSyncConfig {
  return {
    githubRepo: detectGitHubRepoFromLocation() || 'barnettjr/FanSportsApp',
    githubToken: '',
    gistId: '',
    yahooClientId: '',
  };
}

export function loadUserState(): UserPersistedState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return DEFAULT_USER_STATE;
    const parsed = JSON.parse(raw) as Partial<UserPersistedState>;
    return {
      ...DEFAULT_USER_STATE,
      ...parsed,
      playerNotes: parsed.playerNotes ?? DEFAULT_USER_STATE.playerNotes,
      leagueNotes: parsed.leagueNotes ?? DEFAULT_USER_STATE.leagueNotes,
      watchlist: parsed.watchlist ?? DEFAULT_USER_STATE.watchlist,
      keeperOverrides: parsed.keeperOverrides ?? DEFAULT_USER_STATE.keeperOverrides,
      keeperRulesOverrides: parsed.keeperRulesOverrides ?? {},
      savedTrades: parsed.savedTrades ?? [],
    };
  } catch {
    return DEFAULT_USER_STATE;
  }
}

export function saveUserState(state: UserPersistedState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify({ ...state, updatedAt: new Date().toISOString() }));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGitHubSyncConfig(): GitHubSyncConfig {
  const defaults = getDefaultGitHubConfig();
  try {
    const raw = localStorage.getItem(GITHUB_SYNC_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GitHubSyncConfig>;
    return {
      ...defaults,
      ...parsed,
      githubRepo: parsed.githubRepo || defaults.githubRepo,
    };
  } catch {
    return defaults;
  }
}

export function saveGitHubSyncConfig(config: GitHubSyncConfig): void {
  try {
    localStorage.setItem(GITHUB_SYNC_KEY, JSON.stringify(config));
  } catch {
    // Ignore
  }
}

export function exportUserStateJson(state: UserPersistedState): string {
  return JSON.stringify(state, null, 2);
}

export function importUserStateJson(rawJson: string): UserPersistedState {
  const parsed = JSON.parse(rawJson) as Partial<UserPersistedState>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup JSON format.');
  }
  return {
    ...DEFAULT_USER_STATE,
    ...parsed,
    version: 1,
    updatedAt: new Date().toISOString(),
  };
}
