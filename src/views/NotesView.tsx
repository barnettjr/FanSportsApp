import React, { useMemo, useState } from 'react';
import { ExternalLink, Plus, Star, StickyNote, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildYahooAddPlayerUrl } from '../services/githubSync';
import type { Player, PlayerNoteTag } from '../types/fantasy';

const TAG_FILTERS: Array<'ALL' | PlayerNoteTag> = [
  'ALL',
  'Keep',
  'Target',
  'Trade Block',
  'Stream',
  'Sleeper',
  'Injury Watch',
];

export function NotesView() {
  const {
    activeLeague,
    userState,
    deletePlayerNote,
    addLeagueNote,
    deleteLeagueNote,
    toggleWatchlist,
    setInspectedPlayer,
  } = useApp();

  const [tagFilter, setTagFilter] = useState<'ALL' | PlayerNoteTag>('ALL');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');

  const allLeaguePlayers = useMemo(() => {
    const map = new Map<string, Player>();
    for (const t of activeLeague.teams) {
      for (const p of t.roster) map.set(p.id, p);
    }
    for (const fa of activeLeague.freeAgents) map.set(fa.id, fa);
    return map;
  }, [activeLeague]);

  const playerNotes = useMemo(() => {
    return Object.values(userState.playerNotes)
      .filter((n) => n.leagueId === activeLeague.id)
      .filter((n) => tagFilter === 'ALL' || n.tags.includes(tagFilter))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [userState.playerNotes, activeLeague.id, tagFilter]);

  const leagueNotes = useMemo(
    () => userState.leagueNotes.filter((n) => n.leagueId === activeLeague.id),
    [userState.leagueNotes, activeLeague.id]
  );

  const watchlistedPlayers = useMemo(() => {
    const ids = userState.watchlist[activeLeague.id] ?? [];
    return ids.map((id) => allLeaguePlayers.get(id)).filter((p): p is Player => Boolean(p));
  }, [userState.watchlist, activeLeague.id, allLeaguePlayers]);

  const handleCreateLeagueNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() && !newBody.trim()) return;
    addLeagueNote(newTitle, newBody);
    setNewTitle('');
    setNewBody('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <div className="split-grid">
        {/* Player Notes Hub */}
        <section className="card">
          <div className="card-header">
            <div>
              <h1 className="card-title">
                <StickyNote size={18} className="text-purple" />
                Player Scouting Notes
              </h1>
              <p className="card-subtitle">
                Tap any player anywhere in the app to attach notes &amp; tags. Syncs across Mac &amp; Phone via KV or
                JSON export.
              </p>
            </div>
          </div>

          <div className="filter-row">
            {TAG_FILTERS.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`pill-btn ${tagFilter === tag ? 'active' : ''}`}
                onClick={() => setTagFilter(tag)}
              >
                {tag}
              </button>
            ))}
          </div>

          {playerNotes.length === 0 ? (
            <p className="card-subtitle">
              No player notes matching this filter yet. Click any player name on Rosters, Waivers, or Keepers to add
              one!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {playerNotes.map((note) => {
                const playerObj = allLeaguePlayers.get(note.playerId);
                return (
                  <article
                    key={`${note.leagueId}:${note.playerId}`}
                    style={{
                      background: 'var(--surface-elev)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.75rem 0.9rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        {playerObj ? (
                          <button
                            type="button"
                            className="player-btn"
                            onClick={() => setInspectedPlayer(playerObj)}
                          >
                            {note.playerName}
                          </button>
                        ) : (
                          <strong>{note.playerName}</strong>
                        )}
                        {note.tags.map((t) => (
                          <span key={t} className="badge badge-purple">
                            {t}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label={`Delete note for ${note.playerName}`}
                        onClick={() => deletePlayerNote(note.playerId)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <p style={{ fontSize: '0.88rem' }}>{note.text}</p>
                    <span className="kpi-sub">Updated {new Date(note.updatedAt).toLocaleDateString()}</span>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Watchlist + League Strategy Notebook */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Watchlist */}
          <section className="card">
            <h2 className="card-title">
              <Star size={18} className="text-amber" />
              Watchlist ({watchlistedPlayers.length})
            </h2>
            {watchlistedPlayers.length === 0 ? (
              <p className="card-subtitle">Star players in Free Agents or Player Details to track them here.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {watchlistedPlayers.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.55rem 0.7rem',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface-elev)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <button type="button" className="player-btn" onClick={() => setInspectedPlayer(p)}>
                        {p.name}
                      </button>
                      <div className="kpi-sub">
                        {p.positions.join('/')} • {p.proTeam} • {p.availability}
                      </div>
                    </div>
                    <div className="filter-row">
                      <a
                        href={buildYahooAddPlayerUrl(activeLeague, p)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ textDecoration: 'none' }}
                      >
                        <ExternalLink size={13} /> Yahoo
                      </a>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label={`Remove ${p.name} from watchlist`}
                        onClick={() => toggleWatchlist(p.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* League Strategy Notebook */}
          <section className="card">
            <h2 className="card-title">League Strategy Notebook</h2>
            <form onSubmit={handleCreateLeagueNote} style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <input
                type="text"
                className="input"
                placeholder="Note title (e.g., Trade Deadline Targets, Draft Plan)…"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
              <textarea
                className="textarea"
                placeholder="Write league strategy notes, rival manager habits, keeper deadline dates…"
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={14} /> Add League Note
                </button>
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {leagueNotes.map((ln) => (
                <article
                  key={ln.id}
                  style={{
                    background: 'var(--surface-elev)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.7rem 0.85rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.3rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{ln.title}</strong>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Delete ${ln.title}`}
                      onClick={() => deleteLeagueNote(ln.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p className="card-subtitle" style={{ color: 'var(--text)' }}>
                    {ln.text}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
