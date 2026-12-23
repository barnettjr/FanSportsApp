import React, { useMemo, useState } from 'react';
import { ExternalLink, Flame, Search, Sparkles, Star, StickyNote } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatStatValue, getSwingCategories } from '../engine/scoring';
import { getWaiverRecommendations } from '../engine/waivers';
import { buildYahooAddPlayerUrl } from '../services/githubSync';

export function WaiversView() {
  const {
    activeLeague,
    userTeam,
    isWatchlisted,
    toggleWatchlist,
    getPlayerNote,
    setInspectedPlayer,
  } = useApp();

  const [positionFilter, setPositionFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'FA' | 'W'>('ALL');
  const [onlyTwoStart, setOnlyTwoStart] = useState(false);
  const [onlyWatchlist, setOnlyWatchlist] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const positions =
    activeLeague.sport === 'mlb'
      ? ['ALL', 'C', '1B', '2B', '3B', 'SS', 'OF', 'SP', 'RP']
      : ['ALL', 'QB', 'RB', 'WR', 'TE'];

  const swings = useMemo(
    () => getSwingCategories(activeLeague, userTeam.id),
    [activeLeague, userTeam.id]
  );

  const recommendations = useMemo(() => {
    const base = getWaiverRecommendations(activeLeague, userTeam, {
      positionFilter,
      onlyTwoStart,
      onlyAvailableStatus: statusFilter,
      searchQuery,
    });
    if (onlyWatchlist) {
      return base.filter((r) => isWatchlisted(r.player.id));
    }
    return base;
  }, [activeLeague, userTeam, positionFilter, onlyTwoStart, statusFilter, searchQuery, onlyWatchlist, isWatchlisted]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <section className="card">
        <div className="card-header">
          <div>
            <h1 className="card-title">
              <Sparkles size={18} className="text-green" />
              Free Agent &amp; Waiver Wire Advisor
            </h1>
            <p className="card-subtitle">
              Ranked specifically for your roster gaps, current matchup swing categories, and best drop pairings. Tap
              &ldquo;Claim on Yahoo&rdquo; to add directly in Yahoo Fantasy.
            </p>
          </div>
          <span className="badge badge-neutral tabular">
            {recommendations.length} available shown
          </span>
        </div>

        {swings.length > 0 && (
          <div className="banner banner-info">
            <span>
              <strong>Week {activeLeague.currentWeek} Swing Boost Active:</strong> Prioritizing FAs who help{' '}
              {swings
                .filter((s) => s.status !== 'leading_close')
                .map((s) => s.categoryKey)
                .join(', ') || swings.map((s) => s.categoryKey).join(', ')}
              .
            </span>
          </div>
        )}

        {/* Search & Filter Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }}
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: '2.2rem' }}
              placeholder="Search free agents by name, MLB/NFL team, or position…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filter-row">
            {positions.map((pos) => (
              <button
                key={pos}
                type="button"
                className={`pill-btn ${positionFilter === pos ? 'active' : ''}`}
                onClick={() => setPositionFilter(pos)}
              >
                {pos}
              </button>
            ))}
          </div>

          <div className="filter-row">
            {(['ALL', 'W', 'FA'] as const).map((st) => (
              <button
                key={st}
                type="button"
                className={`pill-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'ALL' ? 'All Available' : st === 'W' ? 'Waivers (W)' : 'Free Agents (FA)'}
              </button>
            ))}

            {activeLeague.sport === 'mlb' && (
              <button
                type="button"
                className={`pill-btn ${onlyTwoStart ? 'active' : ''}`}
                onClick={() => setOnlyTwoStart((v) => !v)}
              >
                2-Start Pitchers Only
              </button>
            )}

            <button
              type="button"
              className={`pill-btn ${onlyWatchlist ? 'active' : ''}`}
              onClick={() => setOnlyWatchlist((v) => !v)}
            >
              <Star size={13} /> Watchlist Only
            </button>
          </div>
        </div>
      </section>

      {/* Pickup Recommendation Cards */}
      <div className="two-col-grid">
        {recommendations.map((rec) => {
          const watchlisted = isWatchlisted(rec.player.id);
          const note = getPlayerNote(rec.player.id);
          const isPitcher = rec.evaluation.isPitcher;
          const previewCats =
            activeLeague.sport === 'mlb'
              ? activeLeague.categories.filter((c) => c.group === (isPitcher ? 'pitching' : 'batting'))
              : activeLeague.categories.slice(0, 4);

          return (
            <article key={rec.player.id} className="card" style={{ gap: '0.65rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="player-btn"
                      style={{ fontSize: '1.02rem' }}
                      onClick={() => setInspectedPlayer(rec.player)}
                    >
                      {rec.player.name}
                    </button>
                    <span className="badge badge-sky">{rec.player.positions.join('/')}</span>
                    <span className="badge badge-neutral">{rec.player.proTeam}</span>
                    <span className={`badge ${rec.player.availability === 'W' ? 'badge-amber' : 'badge-green'}`}>
                      {rec.player.availability}
                    </span>
                  </div>
                  <div className="kpi-sub" style={{ marginTop: '0.2rem' }}>
                    {rec.player.percentOwned}% rostered • {rec.player.nextMatchup || 'Active'}
                  </div>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div
                    className={`badge ${
                      rec.priorityTier === 'Must Add'
                        ? 'badge-green'
                        : rec.priorityTier === 'Strong Add'
                          ? 'badge-sky'
                          : 'badge-neutral'
                    }`}
                  >
                    {rec.priorityTier}
                  </div>
                  <div className="tabular" style={{ fontWeight: 800, fontSize: '0.95rem', marginTop: '0.2rem' }}>
                    {rec.pickupScore}/100 Fit
                  </div>
                </div>
              </div>

              {/* Compact Stats Strip */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {previewCats.map((cat) => {
                  const val = rec.player.stats.season[cat.key];
                  if (val === undefined) return null;
                  const isSwingHit = rec.swingMatchCategories.includes(cat.key);
                  return (
                    <div
                      key={cat.id}
                      style={{
                        background: 'var(--surface-elev)',
                        border: isSwingHit ? '1px solid var(--amber)' : '1px solid var(--border)',
                        borderRadius: 8,
                        padding: '0.25rem 0.5rem',
                        fontSize: '0.78rem',
                      }}
                    >
                      <span className="muted">{cat.key} </span>
                      <strong className="tabular">{formatStatValue(val, cat)}</strong>
                    </div>
                  );
                })}
                {rec.evaluation.recentTrend === 'hot' && (
                  <span className="badge badge-amber">
                    <Flame size={12} /> Hot Streak
                  </span>
                )}
              </div>

              {/* Reasons & Suggested Drop */}
              <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.84rem', color: 'var(--muted)' }}>
                {rec.reasons.slice(0, 3).map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>

              {rec.suggestedDrop && (
                <div
                  style={{
                    background: 'var(--surface-elev)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.5rem 0.7rem',
                    fontSize: '0.82rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <span>
                    Drop candidate: <strong>{rec.suggestedDrop.player.name}</strong> (
                    <span className={rec.suggestedDrop.netGain >= 0 ? 'text-green' : 'text-rose'}>
                      {rec.suggestedDrop.netGain >= 0 ? `+${rec.suggestedDrop.netGain}` : rec.suggestedDrop.netGain} val
                    </span>
                    )
                  </span>
                  <span className="muted">{rec.faabSuggestion}</span>
                </div>
              )}

              {/* Action Row */}
              <div className="filter-row" style={{ marginTop: 'auto', paddingTop: '0.2rem' }}>
                <a
                  href={buildYahooAddPlayerUrl(activeLeague, rec.player)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-sm"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={14} />
                  Claim on Yahoo
                </a>
                <button
                  type="button"
                  className={`btn btn-sm ${watchlisted ? 'btn-secondary' : 'btn-ghost'}`}
                  onClick={() => toggleWatchlist(rec.player.id)}
                >
                  <Star size={14} className={watchlisted ? 'text-amber' : ''} />
                  {watchlisted ? 'Watchlisted' : 'Watch'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setInspectedPlayer(rec.player)}
                >
                  <StickyNote size={14} />
                  {note ? 'Edit Note' : 'Note'}
                </button>
              </div>
            </article>
          );
        })}

        {recommendations.length === 0 && (
          <div className="card">
            <p className="card-subtitle">No free agents match your current filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}
