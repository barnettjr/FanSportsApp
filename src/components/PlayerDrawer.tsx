import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Flame, Snowflake, Star, Tag, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatStatValue } from '../engine/scoring';
import { buildYahooAddPlayerUrl } from '../services/githubSync';
import type { PlayerNoteTag } from '../types/fantasy';

const ALL_TAGS: PlayerNoteTag[] = ['Keep', 'Target', 'Trade Block', 'Stream', 'Sleeper', 'Injury Watch'];

export function PlayerDrawer() {
  const {
    activeLeague,
    inspectedPlayer,
    setInspectedPlayer,
    playerEvals,
    getPlayerNote,
    upsertPlayerNote,
    isWatchlisted,
    toggleWatchlist,
  } = useApp();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [noteText, setNoteText] = useState('');
  const [tags, setTags] = useState<PlayerNoteTag[]>([]);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (inspectedPlayer) {
      const existing = getPlayerNote(inspectedPlayer.id);
      setNoteText(existing?.text ?? '');
      setTags(existing?.tags ?? []);
      setSavedToast(false);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [inspectedPlayer, getPlayerNote]);

  // Progressive light-dismiss fallback for browsers without native closedby="any" (e.g. Safari)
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

  const handleClose = () => {
    if (dialogRef.current) dialogRef.current.returnValue = '';
    setInspectedPlayer(null);
  };

  const toggleTag = (tag: PlayerNoteTag) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedPlayer) return;
    upsertPlayerNote(inspectedPlayer, noteText, tags);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const evaluation = inspectedPlayer ? playerEvals.get(inspectedPlayer.id) : undefined;
  const watchlisted = inspectedPlayer ? isWatchlisted(inspectedPlayer.id) : false;

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="player-dialog-title"
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {inspectedPlayer && (
        <>
          <div className="dialog-header">
            <div>
              <h1 id="player-dialog-title" className="dialog-title">
                {inspectedPlayer.name}
              </h1>
              <div className="filter-row" style={{ marginTop: '0.35rem' }}>
                <span className="badge badge-sky">{inspectedPlayer.positions.join(' / ')}</span>
                <span className="badge badge-neutral">{inspectedPlayer.proTeam}</span>
                {inspectedPlayer.status !== 'healthy' && (
                  <span className="badge badge-rose">{inspectedPlayer.status}</span>
                )}
                {evaluation && (
                  <span className="badge badge-green tabular">
                    Value {evaluation.compositeScore}/100 ({evaluation.tier})
                  </span>
                )}
                {evaluation?.recentTrend === 'hot' && (
                  <span className="badge badge-amber">
                    <Flame size={12} /> Hot
                  </span>
                )}
                {evaluation?.recentTrend === 'cold' && (
                  <span className="badge badge-neutral">
                    <Snowflake size={12} /> Cold
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close player details"
            >
              <X size={18} />
            </button>
          </div>

          <div className="dialog-body">
            {inspectedPlayer.statusNote && (
              <div className="banner banner-warn">{inspectedPlayer.statusNote}</div>
            )}

            {/* Quick metadata */}
            <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
              <div className="kpi-tile">
                <span className="kpi-label">Rostered</span>
                <span className="kpi-value tabular" style={{ fontSize: '1.15rem' }}>
                  {inspectedPlayer.percentOwned}%
                </span>
              </div>
              <div className="kpi-tile">
                <span className="kpi-label">ADP</span>
                <span className="kpi-value tabular" style={{ fontSize: '1.15rem' }}>
                  #{inspectedPlayer.adp}
                </span>
              </div>
              <div className="kpi-tile">
                <span className="kpi-label">Keeper Cost</span>
                <span className="kpi-value tabular" style={{ fontSize: '1.15rem' }}>
                  {inspectedPlayer.keeper?.draftRound
                    ? `Rd ${inspectedPlayer.keeper.draftRound}`
                    : inspectedPlayer.availability === 'rostered'
                      ? 'FA'
                      : inspectedPlayer.availability}
                </span>
              </div>
            </div>

            {inspectedPlayer.nextMatchup && (
              <div className="card-subtitle">
                <strong>Upcoming Schedule:</strong> {inspectedPlayer.nextMatchup}
              </div>
            )}

            {/* Category Stats & Z-Score Impact */}
            <div>
              <h2 style={{ fontSize: '0.92rem', marginBottom: '0.5rem' }}>
                Season Stats &amp; Category Z-Score Impact
              </h2>
              <div className="category-board" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(98px, 1fr))' }}>
                {activeLeague.categories.map((cat) => {
                  const val = inspectedPlayer.stats.season[cat.key];
                  if (val === undefined) return null;
                  const z = evaluation?.categoryZ[cat.key];
                  return (
                    <div key={cat.id} className="cat-tile">
                      <div className="cat-tile-top">
                        <span>{cat.key}</span>
                        {z !== undefined && (
                          <span className={z >= 0.4 ? 'text-green' : z <= -0.4 ? 'text-rose' : 'muted'}>
                            {z >= 0 ? `+${z}` : z}z
                          </span>
                        )}
                      </div>
                      <div className="tabular" style={{ fontWeight: 800, fontSize: '1rem' }}>
                        {formatStatValue(val, cat)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Personal Player Notes & Tags */}
            <form onSubmit={handleSaveNote} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ fontSize: '0.92rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Tag size={15} /> Personal Notes &amp; Tags
                </h2>
                {savedToast && <span className="badge badge-green">Saved!</span>}
              </div>

              <div className="filter-row">
                {ALL_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`pill-btn ${tags.includes(tag) ? 'active' : ''}`}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              <textarea
                className="textarea"
                placeholder="Add scouting notes, keeper reminders, trade value floor, injury updates…"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Player Note
                </button>
              </div>
            </form>
          </div>

          <div className="dialog-footer">
            <button
              type="button"
              className={`btn btn-sm ${watchlisted ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => toggleWatchlist(inspectedPlayer.id)}
            >
              <Star size={14} />
              {watchlisted ? 'On Watchlist' : 'Add to Watchlist'}
            </button>

            <a
              className="btn btn-secondary btn-sm"
              href={buildYahooAddPlayerUrl(activeLeague, inspectedPlayer)}
              target="_blank"
              rel="noreferrer"
              style={{ textDecoration: 'none' }}
            >
              <ExternalLink size={14} />
              Open in Yahoo
            </a>

            <button type="button" className="btn btn-ghost btn-sm" onClick={() => dialogRef.current?.close()}>
              Done
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
