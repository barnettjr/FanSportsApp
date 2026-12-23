import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEMO_LEAGUES } from '../data/demoLeagues';
import {
  evaluateAllTeams,
  evaluateLeaguePlayers,
  type PlayerEvaluation,
  type TeamProfile,
} from '../engine/scoring';
import {
  fetchLeaguesFromGist,
  parseYahooAuthCodeFromUrl,
  pollForUpdatedGistLeagues,
  pullStateFromGist,
  pushStateToGist,
  triggerYahooSyncWorkflow,
} from '../services/githubSync';
import {
  loadGitHubSyncConfig,
  loadUserState,
  saveGitHubSyncConfig,
  saveUserState,
} from '../services/storage';
import type {
  GitHubSyncConfig,
  KeeperOverride,
  KeeperRules,
  League,
  LeagueNote,
  Player,
  PlayerNote,
  PlayerNoteTag,
  SavedTradeScenario,
  Team,
  UserPersistedState,
} from '../types/fantasy';

export type NavTab = 'dashboard' | 'roster' | 'waivers' | 'keepers' | 'trades' | 'notes';

interface AppContextValue {
  leagues: League[];
  activeLeague: League;
  userTeam: Team;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  setActiveLeagueId: (id: string) => void;
  playerEvals: Map<string, PlayerEvaluation>;
  teamProfiles: Map<string, TeamProfile>;
  userState: UserPersistedState;
  githubConfig: GitHubSyncConfig;
  updateGitHubConfig: (next: GitHubSyncConfig) => void;
  pendingYahooAuthCode: string | null;
  clearPendingYahooAuthCode: () => void;
  isSyncingYahoo: boolean;
  syncError: string | null;
  syncNotice: string | null;
  clearNotices: () => void;
  loadLatestFromGist: () => Promise<void>;
  triggerLiveYahooSync: (authCodeOverride?: string) => Promise<void>;
  pushCloudNotes: () => Promise<void>;
  pullCloudNotes: () => Promise<void>;
  inspectedPlayer: Player | null;
  setInspectedPlayer: (player: Player | null) => void;
  isSyncModalOpen: boolean;
  setSyncModalOpen: (open: boolean) => void;
  getPlayerNote: (playerId: string) => PlayerNote | undefined;
  upsertPlayerNote: (player: Player, text: string, tags: PlayerNoteTag[]) => void;
  deletePlayerNote: (playerId: string) => void;
  addLeagueNote: (title: string, text: string) => void;
  deleteLeagueNote: (id: string) => void;
  isWatchlisted: (playerId: string) => boolean;
  toggleWatchlist: (playerId: string) => void;
  getEffectiveKeeperRules: (league?: League) => KeeperRules;
  updateKeeperRules: (rules: KeeperRules) => void;
  getLeagueKeeperOverrides: () => Record<string, KeeperOverride>;
  updateKeeperOverride: (playerId: string, patch: Partial<KeeperOverride>) => void;
  applyKeeperSelectionIds: (selectedIds: string[]) => void;
  saveTradeScenario: (scenario: Omit<SavedTradeScenario, 'id' | 'leagueId' | 'createdAt'>) => void;
  deleteTradeScenario: (id: string) => void;
  replaceUserState: (next: UserPersistedState) => void;
  pendingTradeDraft: {
    partnerTeamId: string;
    givePlayerIds: string[];
    receivePlayerIds: string[];
  } | null;
  setPendingTradeDraft: (
    draft: { partnerTeamId: string; givePlayerIds: string[]; receivePlayerIds: string[] } | null
  ) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [liveLeagues, setLiveLeagues] = useState<League[]>([]);
  const [userState, setUserState] = useState<UserPersistedState>(() => loadUserState());
  const [githubConfig, setGitHubConfig] = useState<GitHubSyncConfig>(() => loadGitHubSyncConfig());
  const [pendingYahooAuthCode, setPendingYahooAuthCode] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isSyncingYahoo, setIsSyncingYahoo] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [inspectedPlayer, setInspectedPlayer] = useState<Player | null>(null);
  const [isSyncModalOpen, setSyncModalOpen] = useState(false);
  const [pendingTradeDraft, setPendingTradeDraft] = useState<{
    partnerTeamId: string;
    givePlayerIds: string[];
    receivePlayerIds: string[];
  } | null>(null);

  const leagues = useMemo(() => [...liveLeagues, ...DEMO_LEAGUES], [liveLeagues]);

  const activeLeague = useMemo(() => {
    const found = leagues.find((l) => l.id === userState.activeLeagueId);
    return found ?? leagues[0];
  }, [leagues, userState.activeLeagueId]);

  const userTeam = useMemo(() => {
    return activeLeague.teams.find((t) => t.isUser) ?? activeLeague.teams[0];
  }, [activeLeague]);

  const playerEvals = useMemo(() => evaluateLeaguePlayers(activeLeague), [activeLeague]);
  const teamProfiles = useMemo(
    () => evaluateAllTeams(activeLeague, playerEvals),
    [activeLeague, playerEvals]
  );

  useEffect(() => {
    saveUserState(userState);
  }, [userState]);

  const updateGitHubConfig = useCallback((next: GitHubSyncConfig) => {
    setGitHubConfig(next);
    saveGitHubSyncConfig(next);
  }, []);

  const loadLatestFromGist = useCallback(async () => {
    const cfg = loadGitHubSyncConfig();
    if (!cfg.githubToken || !cfg.gistId) {
      setSyncNotice(
        `Demo Mode active (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}). Open GitHub & Yahoo Sync to connect your live leagues.`
      );
      return;
    }
    setIsSyncingYahoo(true);
    setSyncError(null);
    try {
      const result = await fetchLeaguesFromGist(cfg);
      if (result.leagues.length > 0) {
        setLiveLeagues(result.leagues);
        updateGitHubConfig({ ...cfg, lastSyncedAt: result.syncedAt });
        setUserState((prev) =>
          prev.activeLeagueId && result.leagues.some((l) => l.id === prev.activeLeagueId)
            ? prev
            : { ...prev, activeLeagueId: result.leagues[0].id }
        );
        const ts = result.syncedAt
          ? new Date(result.syncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'just now';
        setSyncNotice(`Loaded ${result.leagues.length} live Yahoo league(s) (synced at ${ts}).`);
      } else {
        setSyncNotice(
          result.hasYahooTokens
            ? 'Connected to Gist, but no leagues synced yet. Click "Live Sync from Yahoo" to pull your leagues.'
            : 'Private Gist connected! Complete Step 3 (Sign In with Yahoo) in Sync Settings to pull your leagues.'
        );
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Failed to load leagues from private Gist.');
    } finally {
      setIsSyncingYahoo(false);
    }
  }, [updateGitHubConfig]);

  const triggerLiveYahooSync = useCallback(
    async (authCodeOverride?: string) => {
      const cfg = loadGitHubSyncConfig();
      if (!cfg.githubToken || !cfg.gistId || !cfg.githubRepo) {
        setSyncModalOpen(true);
        return;
      }
      setIsSyncingYahoo(true);
      setSyncError(null);
      setSyncNotice(
        authCodeOverride
          ? 'Exchanging Yahoo authorization code via GitHub Actions & pulling your leagues (~30s)…'
          : 'Triggering live Yahoo pull via GitHub Actions (~30s)…'
      );
      try {
        const before = await fetchLeaguesFromGist(cfg).catch(() => ({ syncedAt: cfg.lastSyncedAt }));
        await triggerYahooSyncWorkflow(cfg, { authCode: authCodeOverride });
        const result = await pollForUpdatedGistLeagues(cfg, before.syncedAt, 75_000);
        if (result.leagues.length > 0) {
          setLiveLeagues(result.leagues);
          updateGitHubConfig({ ...cfg, lastSyncedAt: result.syncedAt });
          setUserState((prev) => ({ ...prev, activeLeagueId: result.leagues[0].id }));
          setPendingYahooAuthCode(null);
          setSyncNotice(
            `Synced ${result.leagues.length} live Yahoo league(s) at ${new Date(
              result.syncedAt || Date.now()
            ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}!`
          );
        } else if (!result.updated) {
          setSyncNotice(
            'GitHub Action was triggered and is still finishing. Check your repo Actions tab or tap Refresh in ~15 seconds.'
          );
        } else {
          setSyncNotice('Yahoo sync completed, but returned 0 active MLB/NFL leagues.');
        }
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Failed to trigger GitHub Actions Yahoo sync.');
      } finally {
        setIsSyncingYahoo(false);
      }
    },
    [updateGitHubConfig]
  );

  // On initial load: capture Yahoo ?code=... redirect OR auto-load latest synced leagues from private Gist
  useEffect(() => {
    const code = parseYahooAuthCodeFromUrl();
    const cfg = loadGitHubSyncConfig();
    if (code) {
      setPendingYahooAuthCode(code);
      setSyncModalOpen(true);
      if (cfg.githubToken && cfg.gistId && cfg.githubRepo) {
        void triggerLiveYahooSync(code);
      }
      return;
    }
    if (cfg.githubToken && cfg.gistId) {
      void loadLatestFromGist();
    }
  }, [loadLatestFromGist, triggerLiveYahooSync]);

  const pushCloudNotes = useCallback(async () => {
    setSyncError(null);
    const res = await pushStateToGist(githubConfig, userState);
    if (res.ok) {
      setSyncNotice('Saved notes, keeper plans, watchlist, and trades to your private GitHub Gist.');
    } else {
      setSyncError(res.error || 'Failed to save to private Gist.');
    }
  }, [githubConfig, userState]);

  const pullCloudNotes = useCallback(async () => {
    setSyncError(null);
    const res = await pullStateFromGist(githubConfig);
    if (res.ok && res.state) {
      setUserState(res.state);
      setSyncNotice('Loaded your synced notes, keeper plans, and watchlist from your private GitHub Gist.');
    } else if (res.ok) {
      setSyncNotice('Connected to private Gist, but no saved notes exist yet. Push from this device first.');
    } else {
      setSyncError(res.error || 'Failed to pull from private Gist.');
    }
  }, [githubConfig]);

  const setActiveLeagueId = useCallback((id: string) => {
    setUserState((prev) => ({ ...prev, activeLeagueId: id }));
  }, []);

  const getPlayerNote = useCallback(
    (playerId: string) => userState.playerNotes[`${activeLeague.id}:${playerId}`],
    [activeLeague.id, userState.playerNotes]
  );

  const upsertPlayerNote = useCallback(
    (player: Player, text: string, tags: PlayerNoteTag[]) => {
      const key = `${activeLeague.id}:${player.id}`;
      setUserState((prev) => {
        const nextNotes = { ...prev.playerNotes };
        if (!text.trim() && tags.length === 0) {
          delete nextNotes[key];
        } else {
          nextNotes[key] = {
            playerId: player.id,
            playerName: player.name,
            leagueId: activeLeague.id,
            text: text.trim(),
            tags,
            updatedAt: new Date().toISOString(),
          };
        }
        return { ...prev, playerNotes: nextNotes };
      });
    },
    [activeLeague.id]
  );

  const deletePlayerNote = useCallback(
    (playerId: string) => {
      const key = `${activeLeague.id}:${playerId}`;
      setUserState((prev) => {
        const nextNotes = { ...prev.playerNotes };
        delete nextNotes[key];
        return { ...prev, playerNotes: nextNotes };
      });
    },
    [activeLeague.id]
  );

  const addLeagueNote = useCallback(
    (title: string, text: string) => {
      if (!title.trim() && !text.trim()) return;
      const note: LeagueNote = {
        id: `ln-${Date.now()}`,
        leagueId: activeLeague.id,
        title: title.trim() || 'Strategy Note',
        text: text.trim(),
        updatedAt: new Date().toISOString(),
      };
      setUserState((prev) => ({ ...prev, leagueNotes: [note, ...prev.leagueNotes] }));
    },
    [activeLeague.id]
  );

  const deleteLeagueNote = useCallback((id: string) => {
    setUserState((prev) => ({
      ...prev,
      leagueNotes: prev.leagueNotes.filter((n) => n.id !== id),
    }));
  }, []);

  const isWatchlisted = useCallback(
    (playerId: string) => (userState.watchlist[activeLeague.id] ?? []).includes(playerId),
    [activeLeague.id, userState.watchlist]
  );

  const toggleWatchlist = useCallback(
    (playerId: string) => {
      setUserState((prev) => {
        const current = prev.watchlist[activeLeague.id] ?? [];
        const next = current.includes(playerId)
          ? current.filter((id) => id !== playerId)
          : [...current, playerId];
        return { ...prev, watchlist: { ...prev.watchlist, [activeLeague.id]: next } };
      });
    },
    [activeLeague.id]
  );

  const getEffectiveKeeperRules = useCallback(
    (league?: League) => {
      const target = league ?? activeLeague;
      return userState.keeperRulesOverrides[target.id] ?? target.keeperRules;
    },
    [activeLeague, userState.keeperRulesOverrides]
  );

  const updateKeeperRules = useCallback(
    (rules: KeeperRules) => {
      setUserState((prev) => ({
        ...prev,
        keeperRulesOverrides: { ...prev.keeperRulesOverrides, [activeLeague.id]: rules },
      }));
    },
    [activeLeague.id]
  );

  const getLeagueKeeperOverrides = useCallback(
    () => userState.keeperOverrides[activeLeague.id] ?? {},
    [activeLeague.id, userState.keeperOverrides]
  );

  const updateKeeperOverride = useCallback(
    (playerId: string, patch: Partial<KeeperOverride>) => {
      setUserState((prev) => {
        const leagueMap = prev.keeperOverrides[activeLeague.id] ?? {};
        return {
          ...prev,
          keeperOverrides: {
            ...prev.keeperOverrides,
            [activeLeague.id]: {
              ...leagueMap,
              [playerId]: { ...(leagueMap[playerId] ?? {}), ...patch },
            },
          },
        };
      });
    },
    [activeLeague.id]
  );

  const applyKeeperSelectionIds = useCallback(
    (selectedIds: string[]) => {
      const idSet = new Set(selectedIds);
      setUserState((prev) => {
        const existing = prev.keeperOverrides[activeLeague.id] ?? {};
        const nextLeagueMap: Record<string, KeeperOverride> = { ...existing };
        for (const p of userTeam.roster) {
          nextLeagueMap[p.id] = { ...(nextLeagueMap[p.id] ?? {}), selected: idSet.has(p.id) };
        }
        return {
          ...prev,
          keeperOverrides: { ...prev.keeperOverrides, [activeLeague.id]: nextLeagueMap },
        };
      });
    },
    [activeLeague.id, userTeam.roster]
  );

  const saveTradeScenario = useCallback(
    (scenario: Omit<SavedTradeScenario, 'id' | 'leagueId' | 'createdAt'>) => {
      const item: SavedTradeScenario = {
        ...scenario,
        id: `tr-${Date.now()}`,
        leagueId: activeLeague.id,
        createdAt: new Date().toISOString(),
      };
      setUserState((prev) => ({ ...prev, savedTrades: [item, ...prev.savedTrades] }));
    },
    [activeLeague.id]
  );

  const deleteTradeScenario = useCallback((id: string) => {
    setUserState((prev) => ({
      ...prev,
      savedTrades: prev.savedTrades.filter((t) => t.id !== id),
    }));
  }, []);

  const replaceUserState = useCallback((next: UserPersistedState) => {
    setUserState(next);
  }, []);

  const clearNotices = useCallback(() => {
    setSyncError(null);
    setSyncNotice(null);
  }, []);

  const clearPendingYahooAuthCode = useCallback(() => {
    setPendingYahooAuthCode(null);
  }, []);

  const value: AppContextValue = {
    leagues,
    activeLeague,
    userTeam,
    activeTab,
    setActiveTab,
    setActiveLeagueId,
    playerEvals,
    teamProfiles,
    userState,
    githubConfig,
    updateGitHubConfig,
    pendingYahooAuthCode,
    clearPendingYahooAuthCode,
    isSyncingYahoo,
    syncError,
    syncNotice,
    clearNotices,
    loadLatestFromGist,
    triggerLiveYahooSync,
    pushCloudNotes,
    pullCloudNotes,
    inspectedPlayer,
    setInspectedPlayer,
    isSyncModalOpen,
    setSyncModalOpen,
    getPlayerNote,
    upsertPlayerNote,
    deletePlayerNote,
    addLeagueNote,
    deleteLeagueNote,
    isWatchlisted,
    toggleWatchlist,
    getEffectiveKeeperRules,
    updateKeeperRules,
    getLeagueKeeperOverrides,
    updateKeeperOverride,
    applyKeeperSelectionIds,
    saveTradeScenario,
    deleteTradeScenario,
    replaceUserState,
    pendingTradeDraft,
    setPendingTradeDraft,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
