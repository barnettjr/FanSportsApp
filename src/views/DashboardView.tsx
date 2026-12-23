import React from 'react';
import { ArrowRight, Flame, Sparkles, Trophy, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { findUserMatchup, formatStatValue, getSwingCategories } from '../engine/scoring';
import { getWaiverRecommendations } from '../engine/waivers';

export function DashboardView() {
  const { activeLeague, userTeam, teamProfiles, setActiveTab, setInspectedPlayer } = useApp();

  const userMatchup = findUserMatchup(activeLeague, userTeam.id);
  const opponentTeam = userMatchup
    ? activeLeague.teams.find(
        (t) => t.id === (userMatchup.teamAId === userTeam.id ? userMatchup.teamBId : userMatchup.teamAId)
      )
    : undefined;

  const userIsA = userMatchup ? userMatchup.teamAId === userTeam.id : true;
  const userScore = userMatchup ? (userIsA ? userMatchup.teamAScore : userMatchup.teamBScore) : 0;
  const oppScore = userMatchup ? (userIsA ? userMatchup.teamBScore : userMatchup.teamAScore) : 0;
  const swings = getSwingCategories(activeLeague, userTeam.id);
  const userProfile = teamProfiles.get(userTeam.id);
  const topWaivers = getWaiverRecommendations(activeLeague, userTeam).slice(0, 3);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {/* Top KPI Row */}
      <section className="kpi-grid" aria-label="Team summary">
        <div className="kpi-tile">
          <span className="kpi-label">Standing</span>
          <span className="kpi-value tabular">
            #{userTeam.rank} <span className="muted" style={{ fontSize: '0.85rem' }}>/ {activeLeague.totalTeams}</span>
          </span>
          <span className="kpi-sub tabular">
            Record: {userTeam.wins}-{userTeam.losses}
            {userTeam.ties ? `-${userTeam.ties}` : ''}
          </span>
        </div>

        <div className="kpi-tile">
          <span className="kpi-label">Week {activeLeague.currentWeek} Live</span>
          <span className={`kpi-value tabular ${userScore > oppScore ? 'text-green' : userScore < oppScore ? 'text-rose' : ''}`}>
            {activeLeague.format === 'h2h_points'
              ? `${userScore.toFixed(1)} – ${oppScore.toFixed(1)}`
              : `${userScore}-${oppScore}${userMatchup?.ties ? `-${userMatchup.ties}` : ''}`}
          </span>
          <span className="kpi-sub">vs {opponentTeam?.name || 'Opponent'}</span>
        </div>

        <div className="kpi-tile">
          <span className="kpi-label">{userTeam.faabRemaining !== undefined ? 'FAAB Budget' : 'Waiver Priority'}</span>
          <span className="kpi-value tabular">
            {userTeam.faabRemaining !== undefined ? `$${userTeam.faabRemaining}` : `#${userTeam.waiverPriority ?? '—'}`}
          </span>
          <span className="kpi-sub">
            {userTeam.waiverPriority ? `Waiver Priority #${userTeam.waiverPriority}` : 'Read-only live sync'}
          </span>
        </div>

        <div className="kpi-tile">
          <span className="kpi-label">
            {activeLeague.format === 'h2h_categories' ? 'Swing Categories' : 'Top Waiver Edge'}
          </span>
          <span className="kpi-value tabular text-amber">
            {activeLeague.format === 'h2h_categories' ? swings.length : `${topWaivers[0]?.pickupScore ?? 0}/100`}
          </span>
          <span className="kpi-sub">
            {activeLeague.format === 'h2h_categories'
              ? swings
                  .filter((s) => s.status !== 'leading_close')
                  .slice(0, 3)
                  .map((s) => s.categoryKey)
                  .join(', ') || 'All safe'
              : topWaivers[0]?.player.name || 'No FAs loaded'}
          </span>
        </div>
      </section>

      {/* Live Matchup Center */}
      {userMatchup && opponentTeam && (
        <section className="card" aria-label="Current matchup scoreboard">
          <div className="card-header">
            <div>
              <h1 className="card-title">
                <Zap size={18} className="text-green" />
                Week {userMatchup.week} Matchup: {userTeam.name} vs {opponentTeam.name}
              </h1>
              <p className="card-subtitle">
                {activeLeague.format === 'h2h_categories'
                  ? 'Amber outline marks flippable Swing Categories — target these on waivers or streaming.'
                  : `Projected finish: ${userIsA ? userMatchup.teamAProjected?.toFixed(1) : userMatchup.teamBProjected?.toFixed(1)} vs ${userIsA ? userMatchup.teamBProjected?.toFixed(1) : userMatchup.teamAProjected?.toFixed(1)}`}
              </p>
            </div>
            <span className="badge badge-green">
              {userMatchup.status === 'live' ? 'LIVE' : userMatchup.status.toUpperCase()}
            </span>
          </div>

          {activeLeague.format === 'h2h_categories' && userMatchup.categories ? (
            <>
              <div className="category-board">
                {userMatchup.categories.map((mc) => {
                  const cat = activeLeague.categories.find((c) => c.key === mc.categoryKey);
                  const myVal = userIsA ? mc.teamAValue : mc.teamBValue;
                  const theirVal = userIsA ? mc.teamBValue : mc.teamAValue;
                  const state =
                    mc.winner === 'tie'
                      ? 'tie'
                      : (userIsA && mc.winner === 'A') || (!userIsA && mc.winner === 'B')
                        ? 'win'
                        : 'loss';

                  return (
                    <div
                      key={mc.categoryKey}
                      className={`cat-tile ${state} ${mc.isClose ? 'swing' : ''}`}
                    >
                      <div className="cat-tile-top">
                        <span>{mc.categoryKey}</span>
                        {mc.isClose ? (
                          <span className="text-amber">SWING</span>
                        ) : (
                          <span className={state === 'win' ? 'text-green' : state === 'loss' ? 'text-rose' : 'muted'}>
                            {state.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="cat-tile-scores tabular">
                        <span className={state === 'win' ? 'text-green' : state === 'loss' ? 'text-rose' : ''}>
                          {cat ? formatStatValue(myVal, cat) : myVal}
                        </span>
                        <span className="cat-opp-val">
                          {cat ? formatStatValue(theirVal, cat) : theirVal}
                        </span>
                      </div>
                      <div className="kpi-sub tabular">Margin: {mc.marginText}</div>
                    </div>
                  );
                })}
              </div>

              {swings.some((s) => s.status === 'trailing_close' || s.status === 'tied') && (
                <div className="banner banner-warn">
                  <span>
                    <strong>Flippable this week:</strong>{' '}
                    {swings
                      .filter((s) => s.status !== 'leading_close')
                      .map((s) => `${s.categoryKey} (${s.marginText})`)
                      .join(' • ')}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setActiveTab('waivers')}
                  >
                    Find Pickups <ArrowRight size={14} />
                  </button>
                </div>
              )}
            </>
          ) : (
            /* H2H Points Matchup Bar */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{userTeam.name}</div>
                  <div className="kpi-value tabular text-green">{userScore.toFixed(1)} pts</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{opponentTeam.name}</div>
                  <div className="kpi-value tabular">{oppScore.toFixed(1)} pts</div>
                </div>
              </div>
              <div className="strength-bar-track" style={{ blockSize: 12 }}>
                <div
                  className="strength-bar-fill"
                  style={{
                    inlineSize: `${Math.min(95, Math.max(5, (userScore / Math.max(1, userScore + oppScore)) * 100))}%`,
                    background: userScore >= oppScore ? 'var(--accent)' : 'var(--rose)',
                  }}
                />
              </div>
            </div>
          )}
        </section>
      )}

      {/* Split Grid: Top Recommended Pickups + Standings & Scoreboard */}
      <div className="split-grid">
        {/* Actionable Free Agent Picks */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Sparkles size={18} className="text-sky" />
                Top Free Agent / Waiver Targets
              </h2>
              <p className="card-subtitle">
                Tailored to your roster needs
                {userProfile?.needs.length ? ` (${userProfile.needs.slice(0, 4).join(', ')})` : ''}
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab('waivers')}>
              All Pickups <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {topWaivers.map((rec) => (
              <div
                key={rec.player.id}
                style={{
                  background: 'var(--surface-elev)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.75rem 0.9rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="player-btn"
                      onClick={() => setInspectedPlayer(rec.player)}
                    >
                      {rec.player.name}
                    </button>
                    <span className="badge badge-sky">{rec.player.positions.join('/')}</span>
                    <span className="badge badge-neutral">{rec.player.proTeam}</span>
                    {rec.evaluation.recentTrend === 'hot' && (
                      <span className="badge badge-amber">
                        <Flame size={11} /> Hot
                      </span>
                    )}
                  </div>
                  <span className="badge badge-green tabular">{rec.pickupScore} Fit</span>
                </div>

                <div className="card-subtitle">{rec.reasons[0]}</div>
                {rec.suggestedDrop && (
                  <div className="kpi-sub">
                    Suggested Drop: <strong>{rec.suggestedDrop.player.name}</strong> (
                    <span className={rec.suggestedDrop.netGain >= 0 ? 'text-green' : 'text-rose'}>
                      {rec.suggestedDrop.netGain >= 0 ? `+${rec.suggestedDrop.netGain}` : rec.suggestedDrop.netGain} net
                    </span>
                    ) • {rec.faabSuggestion}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* League Standings */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Trophy size={18} className="text-amber" />
                League Standings
              </h2>
              <p className="card-subtitle">All teams pulled from {activeLeague.name}</p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab('roster')}>
              Spy Rosters <ArrowRight size={14} />
            </button>
          </div>

          <div className="table-wrapper" tabIndex={0} role="region" aria-label="League standings">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Team</th>
                  <th>Rank</th>
                  <th>W-L-T</th>
                  <th>Power</th>
                </tr>
              </thead>
              <tbody>
                {activeLeague.teams.map((t) => {
                  const prof = teamProfiles.get(t.id);
                  return (
                    <tr key={t.id}>
                      <th>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          {t.name}
                          {t.isUser && <span className="badge badge-green">YOU</span>}
                        </span>
                      </th>
                      <td className="tabular">#{t.rank}</td>
                      <td className="tabular">
                        {t.wins}-{t.losses}
                        {t.ties ? `-${t.ties}` : ''}
                      </td>
                      <td className="tabular">{prof?.totalValue ?? '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
