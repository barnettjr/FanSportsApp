import React from 'react';
import {
  ArrowLeftRight,
  BookmarkCheck,
  Cloud,
  LayoutDashboard,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Users,
  X,
} from 'lucide-react';
import { useApp, type NavTab } from '../context/AppContext';

const NAV_ITEMS: Array<{ id: NavTab; label: string; shortLabel: string; icon: React.ComponentType<{ size?: number }> }> = [
  { id: 'dashboard', label: 'Scoreboard', shortLabel: 'Scores', icon: LayoutDashboard },
  { id: 'roster', label: 'Teams & Rosters', shortLabel: 'Teams', icon: Users },
  { id: 'waivers', label: 'Free Agents', shortLabel: 'Waivers', icon: Sparkles },
  { id: 'keepers', label: 'Keeper Planner', shortLabel: 'Keepers', icon: ShieldCheck },
  { id: 'trades', label: 'Trade Lab', shortLabel: 'Trades', icon: ArrowLeftRight },
  { id: 'notes', label: 'Notes & Watchlist', shortLabel: 'Notes', icon: StickyNote },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    leagues,
    activeLeague,
    activeTab,
    setActiveTab,
    setActiveLeagueId,
    githubConfig,
    isSyncingYahoo,
    syncError,
    syncNotice,
    clearNotices,
    loadLatestFromGist,
    triggerLiveYahooSync,
    setSyncModalOpen,
  } = useApp();

  const isConfigured = Boolean(githubConfig.githubToken && githubConfig.gistId);

  const handleRefreshClick = () => {
    if (!isConfigured) {
      void loadLatestFromGist();
      return;
    }
    if (activeLeague.isDemo) {
      void loadLatestFromGist();
    } else {
      void triggerLiveYahooSync();
    }
  };

  return (
    <div className="app-shell">
      {/* Desktop Left Sidebar */}
      <aside className="desktop-sidebar" aria-label="Primary navigation">
        <div className="brand-header">
          <img src="./icon.svg" alt="" className="brand-logo" />
          <div>
            <div className="brand-title">RosterIQ</div>
            <div className="brand-sub">MLB &amp; NFL Command Center</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                aria-current={activeTab === item.id ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="btn btn-secondary"
            style={{ justifyContent: 'space-between' }}
            onClick={() => setSyncModalOpen(true)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Cloud size={16} />
              GitHub &amp; Yahoo
            </span>
            <span className={`badge ${isConfigured && !activeLeague.isDemo ? 'badge-green' : 'badge-amber'}`}>
              {isConfigured && !activeLeague.isDemo ? 'Live' : 'Demo'}
            </span>
          </button>
          <div className="brand-sub" style={{ paddingInline: '0.25rem' }}>
            100% GitHub • Read-only (<code>fspt-r</code>)
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="main-column">
        <header className="top-bar">
          <div className="top-bar-left">
            <div className="mobile-brand-mark">
              <img src="./icon.svg" alt="RosterIQ" style={{ width: 28, height: 28, borderRadius: 7 }} />
            </div>

            <label htmlFor="league-switcher" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>
              Active Fantasy League
            </label>
            <select
              id="league-switcher"
              className="league-select"
              value={activeLeague.id}
              onChange={(e) => setActiveLeagueId(e.target.value)}
            >
              {leagues.map((l) => (
                <option key={l.id} value={l.id}>
                  [{l.sport.toUpperCase()}] {l.name} {l.isDemo ? '(Demo)' : '(Live)'}
                </option>
              ))}
            </select>

            <span className={`badge ${activeLeague.sport === 'mlb' ? 'badge-green' : 'badge-sky'}`}>
              {activeLeague.format === 'h2h_categories'
                ? 'H2H Cats'
                : activeLeague.format === 'roto'
                  ? 'Roto'
                  : 'H2H Pts'}
            </span>
          </div>

          <div className="top-bar-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleRefreshClick}
              disabled={isSyncingYahoo}
              title={isConfigured ? 'Sync latest live Yahoo scores, rosters & free agents' : 'Refresh data'}
            >
              <RefreshCw size={15} className={isSyncingYahoo ? 'spin' : ''} />
              <span>{isSyncingYahoo ? 'Syncing…' : 'Sync Yahoo'}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSyncModalOpen(true)}
              aria-label="GitHub and Yahoo connection settings"
            >
              <BookmarkCheck size={15} />
              <span>{isConfigured ? 'Sync Settings' : 'Connect Yahoo'}</span>
            </button>
          </div>
        </header>

        <main className="content-area">
          {activeLeague.isDemo && (
            <div className="banner banner-info">
              <span>
                <strong>Demo Mode:</strong> Exploring sample <strong>{activeLeague.name}</strong> data. Connect Yahoo
                via GitHub Actions (100% free, zero Cloudflare or local server needed).
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSyncModalOpen(true)}>
                Connect Yahoo
              </button>
            </div>
          )}

          {syncNotice && (
            <div className="banner banner-info" role="status">
              <span>{syncNotice}</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearNotices} aria-label="Dismiss notice">
                <X size={15} />
              </button>
            </div>
          )}

          {syncError && (
            <div className="banner banner-error" role="alert">
              <span>{syncError}</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearNotices} aria-label="Dismiss error">
                <X size={15} />
              </button>
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-tab ${activeTab === item.id ? 'active' : ''}`}
              aria-current={activeTab === item.id ? 'page' : undefined}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={19} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
