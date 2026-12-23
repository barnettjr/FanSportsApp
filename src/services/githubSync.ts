import type { GitHubSyncConfig, League, Player, Team, UserPersistedState } from '../types/fantasy';

const GITHUB_HEADERS = (token: string) => ({
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
});

/**
 * Auto-detects `owner/repo` when hosted on GitHub Pages (https://<owner>.github.io/<repo>/).
 */
export function detectGitHubRepoFromLocation(): string {
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname;
  if (host.endsWith('.github.io')) {
    const owner = host.replace('.github.io', '');
    const segments = window.location.pathname.split('/').filter(Boolean);
    const repo = segments[0] || '';
    if (owner && repo) return `${owner}/${repo}`;
  }
  return '';
}

export function getAppRedirectUri(): string {
  if (typeof window === 'undefined') return 'oob';
  return `${window.location.origin}${window.location.pathname}`;
}

/**
 * Builds the read-only (fspt-r) Yahoo OAuth authorization URL that returns ?code=... straight back to GitHub Pages.
 */
export function buildYahooAuthorizeUrl(yahooClientId: string): string {
  const url = new URL('https://api.login.yahoo.com/oauth2/request_auth');
  url.searchParams.set('client_id', yahooClientId.trim());
  url.searchParams.set('redirect_uri', getAppRedirectUri());
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'fspt-r');
  return url.toString();
}

/**
 * Captures the one-time Yahoo OAuth `?code=...` returned to GitHub Pages and strips it from the address bar.
 */
export function parseYahooAuthCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  if (!code) return null;
  params.delete('code');
  params.delete('state');
  const nextSearch = params.toString();
  const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', cleanUrl);
  return code;
}

export function buildYahooAddPlayerUrl(league: League, player: Player): string {
  if (player.yahooUrl) return player.yahooUrl;
  const sportPath = league.sport === 'mlb' ? 'baseball' : 'football';
  const leagueNum = league.yahooLeagueKey?.split('.l.')[1];
  const playerNum = player.yahooPlayerKey?.split('.p.')[1];
  if (leagueNum && playerNum) {
    return `https://${sportPath}.fantasysports.yahoo.com/${league.sport === 'mlb' ? 'b1' : 'f1'}/${leagueNum}/addplayer?apid=${playerNum}`;
  }
  return `https://${sportPath}.fantasysports.yahoo.com/${league.sport === 'mlb' ? 'b1' : 'f1'}`;
}

export function buildYahooProposeTradeUrl(league: League, partnerTeam?: Team): string {
  const sportPath = league.sport === 'mlb' ? 'baseball' : 'football';
  const leagueNum = league.yahooLeagueKey?.split('.l.')[1];
  const teamNum = partnerTeam?.yahooTeamKey?.split('.t.')[1];
  if (leagueNum && teamNum) {
    return `https://${sportPath}.fantasysports.yahoo.com/${league.sport === 'mlb' ? 'b1' : 'f1'}/${leagueNum}/proposetrade?stage=1&mid2=${teamNum}`;
  }
  if (leagueNum) {
    return `https://${sportPath}.fantasysports.yahoo.com/${league.sport === 'mlb' ? 'b1' : 'f1'}/${leagueNum}`;
  }
  return `https://${sportPath}.fantasysports.yahoo.com/`;
}

/**
 * 1-click helper to create a brand-new PRIVATE (secret) GitHub Gist for storing synced leagues & notes.
 */
export async function createPrivateSyncGist(
  githubToken: string
): Promise<{ gistId: string; htmlUrl: string }> {
  const res = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: {
      ...GITHUB_HEADERS(githubToken.trim()),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      description: 'RosterIQ Private Yahoo Fantasy Sync & Notes (Do NOT make public)',
      public: false,
      files: {
        'rosteriq-info.txt': {
          content: 'Private storage for RosterIQ synced Yahoo leagues, notes, and keeper plans.',
        },
      },
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; html_url?: string; message?: string };
  if (!res.ok || !data.id) {
    throw new Error(data.message || `Could not create private Gist (HTTP ${res.status}). Check token 'gist' scope.`);
  }
  return { gistId: data.id, htmlUrl: data.html_url || '' };
}

/**
 * Verifies GitHub token + private Gist + repository access.
 */
export async function testGitHubSyncConnection(config: GitHubSyncConfig): Promise<{
  ok: boolean;
  hasLeagues: boolean;
  hasYahooTokens: boolean;
  syncedAt?: string;
  error?: string;
}> {
  if (!config.githubToken || !config.gistId) {
    return { ok: false, hasLeagues: false, hasYahooTokens: false, error: 'Enter your GitHub Token and Private Gist ID.' };
  }
  try {
    const res = await fetch(`https://api.github.com/gists/${config.gistId.trim()}`, {
      headers: GITHUB_HEADERS(config.githubToken.trim()),
      cache: 'no-store',
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string };
      return { ok: false, hasLeagues: false, hasYahooTokens: false, error: err.message || `GitHub Gist error (${res.status})` };
    }
    const gist = (await res.json()) as {
      files?: Record<string, { content?: string }>;
    };
    const leaguesRaw = gist.files?.['leagues.json']?.content;
    const hasYahooTokens = Boolean(gist.files?.['yahoo-tokens.json']?.content);
    let syncedAt: string | undefined;
    let hasLeagues = false;
    if (leaguesRaw) {
      try {
        const parsed = JSON.parse(leaguesRaw) as { syncedAt?: string; leagues?: League[] };
        syncedAt = parsed.syncedAt;
        hasLeagues = Array.isArray(parsed.leagues) && parsed.leagues.length > 0;
      } catch {
        // Ignore malformed JSON
      }
    }
    return { ok: true, hasLeagues, hasYahooTokens, syncedAt };
  } catch (err) {
    return {
      ok: false,
      hasLeagues: false,
      hasYahooTokens: false,
      error: err instanceof Error ? err.message : 'Network error contacting GitHub API.',
    };
  }
}

/**
 * Reads the latest synced Yahoo leagues from the user's private GitHub Gist (< 1 second).
 */
export async function fetchLeaguesFromGist(
  config: GitHubSyncConfig
): Promise<{ syncedAt?: string; leagues: League[]; hasYahooTokens: boolean }> {
  const res = await fetch(`https://api.github.com/gists/${config.gistId.trim()}?t=${Date.now()}`, {
    headers: GITHUB_HEADERS(config.githubToken.trim()),
    cache: 'no-store',
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(err.message || `Failed to read private Gist (${res.status})`);
  }
  const gist = (await res.json()) as { files?: Record<string, { content?: string }> };
  const hasYahooTokens = Boolean(gist.files?.['yahoo-tokens.json']?.content);
  const raw = gist.files?.['leagues.json']?.content;
  if (!raw) return { leagues: [], hasYahooTokens };
  const parsed = JSON.parse(raw) as { syncedAt?: string; leagues?: League[] };
  return {
    syncedAt: parsed.syncedAt,
    leagues: Array.isArray(parsed.leagues) ? parsed.leagues : [],
    hasYahooTokens,
  };
}

/**
 * Triggers `.github/workflows/sync-yahoo.yml` on GitHub Actions on demand (from Phone or Mac).
 */
export async function triggerYahooSyncWorkflow(
  config: GitHubSyncConfig,
  opts?: { authCode?: string; redirectUri?: string }
): Promise<void> {
  const repo = config.githubRepo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '');
  if (!repo.includes('/')) {
    throw new Error('GitHub Repo must be in "username/repo" format (e.g. barnettjr/FanSportsApp).');
  }
  const res = await fetch(
    `https://api.github.com/repos/${repo}/actions/workflows/sync-yahoo.yml/dispatches`,
    {
      method: 'POST',
      headers: {
        ...GITHUB_HEADERS(config.githubToken.trim()),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ref: 'main',
        inputs: {
          auth_code: opts?.authCode || '',
          redirect_uri: opts?.redirectUri || getAppRedirectUri(),
        },
      }),
    }
  );
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(
      err.message ||
        `Could not trigger GitHub Action (${res.status}). Ensure your GitHub token has 'workflow' (or Actions Read/Write) permission.`
    );
  }
}

/**
 * Polls the private Gist until the GitHub Action writes a newer `syncedAt` timestamp.
 */
export async function pollForUpdatedGistLeagues(
  config: GitHubSyncConfig,
  previousSyncedAt?: string,
  timeoutMs = 70_000
): Promise<{ syncedAt?: string; leagues: League[]; updated: boolean }> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    await new Promise((r) => setTimeout(r, 4500));
    const latest = await fetchLeaguesFromGist(config);
    if (latest.syncedAt && latest.syncedAt !== previousSyncedAt) {
      return { syncedAt: latest.syncedAt, leagues: latest.leagues, updated: true };
    }
  }
  const fallback = await fetchLeaguesFromGist(config);
  return { syncedAt: fallback.syncedAt, leagues: fallback.leagues, updated: false };
}

/**
 * Syncs personal notes, tags, watchlist, keeper plans, and saved trades to `user-state.json` in the private Gist.
 */
export async function pushStateToGist(
  config: GitHubSyncConfig,
  state: UserPersistedState
): Promise<{ ok: boolean; error?: string }> {
  if (!config.githubToken || !config.gistId) {
    return { ok: false, error: 'Configure your GitHub Token & Private Gist ID first.' };
  }
  try {
    const res = await fetch(`https://api.github.com/gists/${config.gistId.trim()}`, {
      method: 'PATCH',
      headers: {
        ...GITHUB_HEADERS(config.githubToken.trim()),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        files: {
          'user-state.json': { content: JSON.stringify(state, null, 2) },
        },
      }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string };
      return { ok: false, error: err.message || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function pullStateFromGist(
  config: GitHubSyncConfig
): Promise<{ ok: boolean; state?: UserPersistedState | null; error?: string }> {
  if (!config.githubToken || !config.gistId) {
    return { ok: false, error: 'Configure your GitHub Token & Private Gist ID first.' };
  }
  try {
    const res = await fetch(`https://api.github.com/gists/${config.gistId.trim()}?t=${Date.now()}`, {
      headers: GITHUB_HEADERS(config.githubToken.trim()),
      cache: 'no-store',
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string };
      return { ok: false, error: err.message || `HTTP ${res.status}` };
    }
    const gist = (await res.json()) as { files?: Record<string, { content?: string }> };
    const raw = gist.files?.['user-state.json']?.content;
    if (!raw) return { ok: true, state: null };
    return { ok: true, state: JSON.parse(raw) as UserPersistedState };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}
