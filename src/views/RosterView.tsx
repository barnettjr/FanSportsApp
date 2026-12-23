import React, { useMemo, useState } from 'react';
import { Flame, StickyNote, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatStatValue, isPitcherPlayer } from '../engine/scoring';

export function RosterView() {
  const {
    activeLeague,
    userTeam,
    playerEvals,
    teamProfiles,
    getPlayerNote,
    setInspectedPlayer,
  } = useApp();

  const [selectedTeamId, setSelectedTeamId] = useState<string>(userTeam.id);
  const [groupFilter, setGroupFilter] = useState<'all' | 'hitters' | 'pitchers'>('all');

  const viewedTeam = useMemo(() => {
    return activeLeague.teams.find((t) => t.id === selectedTeamId) ?? userTeam;
  }, [activeLeague.teams, selectedTeamId, userTeam]);

  const profile = teamProfiles.get(viewedTeam.id);

  const filteredRoster = useMemo(() => {
    return viewedTeam.roster.filter((p) => {
      if (activeLeague.sport !== 'mlb' || groupFilter === 'all') return true;
      const pitcher = isPitcherPlayer(p);
      return groupFilter === 'pitchers' ? pitcher : !pitcher;
    });
  }, [activeLeague.sport, groupFilter, viewedTeam.roster]);

  const displayedCategories = useMemo(() => {
    if (activeLeague.sport !== 'mlb') return activeLeague.categories.slice(0, 6);
    if (groupFilter === 'pitchers') return activeLeague.categories.filter((c) => c.group === 'pitching');
    if (groupFilter === 'hitters') return activeLeague.categories.filter((c) => c.group === 'batting');
    return activeLeague.categories.slice(0, 6);
  }, [activeLeague.categories, activeLeague.sport, groupFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {/* Team Switcher — Spy on Every Team in Your League */}
      <section className="card">
        <div className="card-header">
          <div>
            <h1 className="card-title">
              <Users size={18} className="text-sky" />
              League Rosters &amp; Team Strength Profile
            </h1>
            <p className="card-subtitle">
              Switch between your squad and any league opponent to inspect rosters, keeper assets, and category gaps.
            </p>
          </div>
        </div>

        <div className="filter-row" role="tablist" aria-label="Select team">
          {activeLeague.teams.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={viewedTeam.id === t.id}
              className={`pill-btn ${viewedTeam.id === t.id ? 'active' : ''}`}
              onClick={() => setSelectedTeamId(t.id)}
            >
              #{t.rank} {t.isUser ? `★ ${t.name}` : t.name}
            </button>
          ))}
        </div>

        {/* Category Strength / Weakness Bars */}
        {profile && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.55rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2 style={{ fontSize: '0.92rem' }}>
                {viewedTeam.name} — League Category Ranks
              </h2>
              <div className="filter-row">
                <span className="badge badge-green">Strengths: {profile.strengths.join(', ') || 'Balanced'}</span>
                <span className="badge badge-rose">Needs: {profile.needs.join(', ') || 'None'}</span>
              </div>
            </div>

            <div className="category-board">
              {profile.categories.map((cs) => {
                const pct = Math.max(
                  12,
                  Math.min(100, ((activeLeague.teams.length - cs.rank + 1) / activeLeague.teams.length) * 100)
                );
                const color =
                  cs.status === 'strength'
                    ? 'var(--accent)'
                    : cs.status === 'need'
                      ? 'var(--rose)'
                      : 'var(--sky)';
                return (
                  <div key={cs.category.id} className="cat-tile">
                    <div className="cat-tile-top">
                      <span>{cs.category.key}</span>
                      <span className="tabular" style={{ color }}>
                        #{cs.rank}
                      </span>
                    </div>
                    <div className="tabular" style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                      {formatStatValue(cs.teamTotal, cs.category)}
                    </div>
                    <div className="strength-bar-track">
                      <div className="strength-bar-fill" style={{ inlineSize: `${pct}%`, background: color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Roster Table */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              {viewedTeam.name} Roster ({filteredRoster.length})
            </h2>
            <p className="card-subtitle">
              Tap any player to view full category Z-scores, add personal notes/tags, or open in Yahoo.
            </p>
          </div>
          {activeLeague.sport === 'mlb' && (
            <div className="subtabs">
              <button
                type="button"
                className={`subtab ${groupFilter === 'all' ? 'active' : ''}`}
                onClick={() => setGroupFilter('all')}
              >
                All
              </button>
              <button
                type="button"
                className={`subtab ${groupFilter === 'hitters' ? 'active' : ''}`}
                onClick={() => setGroupFilter('hitters')}
              >
                Hitters
              </button>
              <button
                type="button"
                className={`subtab ${groupFilter === 'pitchers' ? 'active' : ''}`}
                onClick={() => setGroupFilter('pitchers')}
              >
                Pitchers
              </button>
            </div>
          )}
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-label={`${viewedTeam.name} roster`}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Player</th>
                <th>Slot</th>
                <th>Pos</th>
                <th>Value</th>
                <th>Keeper</th>
                {displayedCategories.map((cat) => (
                  <th key={cat.id}>{cat.key}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRoster.map((player) => {
                const ev = playerEvals.get(player.id);
                const note = getPlayerNote(player.id);
                return (
                  <tr key={player.id}>
                    <th>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="player-btn"
                          onClick={() => setInspectedPlayer(player)}
                        >
                          {player.name}
                        </button>
                        <span className="muted" style={{ fontSize: '0.75rem' }}>
                          {player.proTeam}
                        </span>
                        {player.status !== 'healthy' && (
                          <span className="badge badge-rose">{player.status}</span>
                        )}
                        {ev?.recentTrend === 'hot' && <Flame size={13} className="text-amber" />}
                        {note && (
                          <span className="badge badge-purple" title={note.text}>
                            <StickyNote size={11} />
                            {note.tags[0] || 'Note'}
                          </span>
                        )}
                      </div>
                    </th>
                    <td className="muted">{player.rosterSlot || '—'}</td>
                    <td>
                      <span className="badge badge-neutral">{player.positions.join('/')}</span>
                    </td>
                    <td className="tabular">
                      <span
                        className={`badge ${
                          (ev?.compositeScore ?? 50) >= 82
                            ? 'badge-green'
                            : (ev?.compositeScore ?? 50) >= 65
                              ? 'badge-sky'
                              : 'badge-neutral'
                        }`}
                      >
                        {ev?.compositeScore ?? '—'}
                      </span>
                    </td>
                    <td className="tabular muted">
                      {player.keeper?.draftRound ? `Rd ${player.keeper.draftRound}` : 'FA'}
                    </td>
                    {displayedCategories.map((cat) => (
                      <td key={cat.id} className="tabular">
                        {formatStatValue(player.stats.season[cat.key], cat)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
