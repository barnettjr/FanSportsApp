import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CloudDownload,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  LogIn,
  PlusCircle,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildYahooAuthorizeUrl,
  createPrivateSyncGist,
  getAppRedirectUri,
  testGitHubSyncConnection,
} from '../services/githubSync';
import { exportUserStateJson, importUserStateJson } from '../services/storage';

export function SyncSettingsModal() {
  const {
    isSyncModalOpen,
    setSyncModalOpen,
    githubConfig,
    updateGitHubConfig,
    pendingYahooAuthCode,
    clearPendingYahooAuthCode,
    isSyncingYahoo,
    loadLatestFromGist,
    triggerLiveYahooSync,
    pushCloudNotes,
    pullCloudNotes,
    userState,
    replaceUserState,
  } = useApp();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [githubRepo, setGithubRepo] = useState(githubConfig.githubRepo);
  const [githubToken, setGithubToken] = useState(githubConfig.githubToken);
  const [gistId, setGistId] = useState(githubConfig.gistId);
  const [yahooClientId, setYahooClientId] = useState(githubConfig.yahooClientId);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusOk, setStatusOk] = useState<boolean | null>(null);
  const [creatingGist, setCreatingGist] = useState(false);
  const [copiedRedirect, setCopiedRedirect] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isSyncModalOpen) {
      setGithubRepo(githubConfig.githubRepo);
      setGithubToken(githubConfig.githubToken);
      setGistId(githubConfig.gistId);
      setYahooClientId(githubConfig.yahooClientId);
      setStatusMsg(null);
      setStatusOk(null);
      setBackupMessage(null);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isSyncModalOpen, githubConfig]);

  // Safari light-dismiss fallback
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const currentFormConfig = () => ({
    ...githubConfig,
    githubRepo: githubRepo.trim(),
    githubToken: githubToken.trim(),
    gistId: gistId.trim(),
    yahooClientId: yahooClientId.trim(),
  });

  const handleSave = () => {
    const next = currentFormConfig();
    updateGitHubConfig(next);
    setStatusOk(true);
    setStatusMsg('Saved GitHub & Yahoo settings to this device.');
    return next;
  };

  const handleCreatePrivateGist = async () => {
    if (!githubToken.trim()) {
      setStatusOk(false);
      setStatusMsg('Paste your GitHub Personal Access Token (with gist + workflow scopes) first.');
      return;
    }
    setCreatingGist(true);
    setStatusMsg(null);
    try {
      const created = await createPrivateSyncGist(githubToken.trim());
      setGistId(created.gistId);
      updateGitHubConfig({ ...currentFormConfig(), gistId: created.gistId });
      setStatusOk(true);
      setStatusMsg(
        `Created private Gist! Copy this ID into your GitHub Repo Secret SYNC_GIST_ID: ${created.gistId}`
      );
    } catch (err) {
      setStatusOk(false);
      setStatusMsg(err instanceof Error ? err.message : 'Failed to create private Gist.');
    } finally {
      setCreatingGist(false);
    }
  };

  const handleTestConnection = async () => {
    const next = handleSave();
    const res = await testGitHubSyncConnection(next);
    if (res.ok) {
      setStatusOk(true);
      setStatusMsg(
        `Private Gist Connected! Yahoo Auth: ${res.hasYahooTokens ? 'Ready' : 'Needs Step 3 Sign-In'} • Live Leagues: ${
          res.hasLeagues ? `Synced (${res.syncedAt ? new Date(res.syncedAt).toLocaleString() : 'ready'})` : 'Not synced yet'
        }`
      );
    } else {
      setStatusOk(false);
      setStatusMsg(res.error || 'Connection test failed.');
    }
  };

  const handleAuthorizeYahoo = () => {
    const next = handleSave();
    if (!next.yahooClientId) {
      setStatusOk(false);
      setStatusMsg('Enter your Yahoo Client ID first.');
      return;
    }
    window.location.href = buildYahooAuthorizeUrl(next.yahooClientId);
  };

  const handleCopyRedirectUri = async () => {
    try {
      await navigator.clipboard.writeText(getAppRedirectUri());
      setCopiedRedirect(true);
      setTimeout(() => setCopiedRedirect(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleExportBackup = () => {
    const json = exportUserStateJson(userState);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rosteriq-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Downloaded JSON backup of all notes, keepers, watchlist, and saved trades.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = importUserStateJson(text);
      replaceUserState(imported);
      setBackupMessage('Imported backup successfully!');
    } catch (err) {
      setBackupMessage(err instanceof Error ? err.message : 'Failed to parse JSON backup.');
    }
  };

  const redirectUri = getAppRedirectUri();

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="sync-dialog-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        setSyncModalOpen(false);
      }}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <div>
          <h1 id="sync-dialog-title" className="dialog-title">
            100% GitHub-Only Yahoo Sync
          </h1>
          <p className="card-subtitle">
            Zero Cloudflare, zero local server. Powered by GitHub Actions + your Private Gist (<code>fspt-r</code> read-only).
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close sync settings"
        >
          <X size={18} />
        </button>
      </div>

      <div className="dialog-body">
        {pendingYahooAuthCode && (
          <div className="banner banner-warn">
            <span>
              <strong>Yahoo Auth Code Received!</strong> Click below to finish signing in via GitHub Actions and pull
              your live leagues.
            </span>
            <div className="filter-row">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isSyncingYahoo}
                onClick={() => {
                  handleSave();
                  void triggerLiveYahooSync(pendingYahooAuthCode);
                }}
              >
                Finish Sign-In &amp; Sync
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearPendingYahooAuthCode}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Step 1: GitHub Connection */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <h2 style={{ fontSize: '0.95rem' }}>1. Connect Your GitHub Repo &amp; Private Gist</h2>
          <p className="card-subtitle">
            Your leagues, notes, and Yahoo token live in a <strong>private (secret) GitHub Gist</strong> — never in
            the public repo. Create a classic GitHub Token with <code>gist</code> + <code>workflow</code> scopes.
          </p>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.8rem' }}>
            <span className="muted">GitHub Repo (username/repo)</span>
            <input
              type="text"
              className="input"
              placeholder="barnettjr/FanSportsApp"
              value={githubRepo}
              onChange={(e) => setGithubRepo(e.target.value)}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.8rem' }}>
            <span className="muted">GitHub Personal Access Token (stored only in this browser)</span>
            <input
              type="password"
              className="input"
              placeholder="ghp_xxxxxxxxxxxx"
              value={githubToken}
              onChange={(e) => setGithubToken(e.target.value)}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.8rem' }}>
            <span className="muted">Private Sync Gist ID</span>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <input
                type="text"
                className="input"
                placeholder="Click 'Create Private Gist' or paste existing Gist ID"
                value={gistId}
                onChange={(e) => setGistId(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ flexShrink: 0 }}
                disabled={creatingGist}
                onClick={() => void handleCreatePrivateGist()}
              >
                <PlusCircle size={15} />
                {creatingGist ? 'Creating…' : 'Create Private Gist'}
              </button>
            </div>
          </label>

          <div className="filter-row">
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleSave}>
              Save Settings
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleTestConnection()}>
              Test Connection
            </button>
            <a
              href="https://github.com/settings/tokens/new?description=RosterIQ+Fantasy+Sync&scopes=gist,workflow"
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost btn-sm"
              style={{ textDecoration: 'none' }}
            >
              <ExternalLink size={14} /> Create GitHub Token
            </a>
          </div>

          {statusMsg && <div className={`banner ${statusOk ? 'banner-info' : 'banner-error'}`}>{statusMsg}</div>}
        </section>

        {/* Step 2: Yahoo OAuth */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <h2 style={{ fontSize: '0.95rem' }}>2. Authorize Yahoo Fantasy (Read-Only, One Time)</h2>
          <p className="card-subtitle">
            In your free Yahoo Developer App, add this exact <strong>Redirect URI</strong> (and put your{' '}
            <code>YAHOO_CLIENT_ID</code>, <code>YAHOO_CLIENT_SECRET</code>, <code>SYNC_GIST_ID</code>, and{' '}
            <code>GIST_PAT</code> into your repo&apos;s GitHub Secrets):
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              background: 'var(--surface-elev)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.45rem 0.7rem',
              fontSize: '0.8rem',
            }}
          >
            <code>{redirectUri}</code>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleCopyRedirectUri()}>
              {copiedRedirect ? <Check size={14} /> : <Copy size={14} />}
              {copiedRedirect ? 'Copied' : 'Copy'}
            </button>
          </div>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.8rem' }}>
            <span className="muted">Yahoo Client ID (public)</span>
            <input
              type="text"
              className="input"
              placeholder="Paste your Yahoo App Client ID"
              value={yahooClientId}
              onChange={(e) => setYahooClientId(e.target.value)}
            />
          </label>

          <div className="filter-row">
            <button type="button" className="btn btn-primary btn-sm" onClick={handleAuthorizeYahoo}>
              <LogIn size={15} />
              Sign In with Yahoo (Read-Only)
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={isSyncingYahoo}
              onClick={() => {
                handleSave();
                void triggerLiveYahooSync();
              }}
            >
              <RefreshCw size={15} className={isSyncingYahoo ? 'spin' : ''} />
              Live Pull Now (~30s)
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={isSyncingYahoo}
              onClick={() => {
                handleSave();
                void loadLatestFromGist();
              }}
            >
              Read Latest Snapshot (&lt;1s)
            </button>
          </div>
        </section>

        {/* Step 3: Mac <-> Phone Sync for Notes & Keepers */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <h2 style={{ fontSize: '0.95rem' }}>3. Sync Notes, Keepers &amp; Trades (Mac ↔ Phone)</h2>
          <p className="card-subtitle">
            Saves your personal notes, watchlist, keeper overrides, and trade scenarios to your private GitHub Gist so
            your iPhone and Mac stay in sync.
          </p>
          <div className="filter-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                handleSave();
                void pushCloudNotes();
              }}
            >
              <CloudUpload size={15} />
              Push This Device
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                handleSave();
                void pullCloudNotes();
              }}
            >
              <CloudDownload size={15} />
              Pull From GitHub
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleExportBackup}>
              <Download size={14} /> Export JSON
            </button>
            <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> Import JSON
              <input
                type="file"
                accept="application/json"
                onChange={(e) => void handleImportBackup(e)}
                style={{ display: 'none' }}
              />
            </label>
          </div>
          {backupMessage && <div className="card-subtitle text-green">{backupMessage}</div>}
        </section>
      </div>

      <div className="dialog-footer">
        <a
          href="https://developer.yahoo.com/apps/create/"
          target="_blank"
          rel="noreferrer"
          className="btn btn-secondary btn-sm"
          style={{ textDecoration: 'none' }}
        >
          <ExternalLink size={14} /> Yahoo Developer Portal
        </a>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => dialogRef.current?.close()}>
          Done
        </button>
      </div>
    </dialog>
  );
}
