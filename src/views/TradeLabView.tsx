import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { analyzeTrade, findTradeSuggestions } from '../engine/trades';
import { buildYahooProposeTradeUrl } from '../services/githubSync';

export function TradeLabView() {
  const {
    activeLeague,
    userTeam,
    playerEvals,
    getEffectiveKeeperRules,
    getLeagueKeeperOverrides,
    userState,
    saveTradeScenario,
    deleteTradeScenario,
    pendingTradeDraft,
    setPendingTradeDraft,
    setInspectedPlayer,
  } = useApp();

  const otherTeams = useMemo(
    () => activeLeague.teams.filter((t) => t.id !== userTeam.id),
    [activeLeague.teams, userTeam.id]
  );

  const [subTab, setSubTab] = useState<'analyzer' | 'finder' | 'saved'>('analyzer');
  const [partnerId, setPartnerId] = useState<string>(otherTeams[0]?.id ?? '');
  const [giveIds, setGiveIds] = useState<string[]>([]);
  const [receiveIds, setReceiveIds] = useState<string[]>([]);
  const [givePickRound, setGivePickRound] = useState<number | undefined>(undefined);
  const [receivePickRound, setReceivePickRound] = useState<number | undefined>(undefined);
  const [scenarioName, setScenarioName] = useState('');
  const [copiedPitch, setCopiedPitch] = useState(false);

  const keeperRules = getEffectiveKeeperRules();
  const keeperOverrides = getLeagueKeeperOverrides();

  // Keep partnerId valid when switching leagues
  useEffect(() => {
    if (!otherTeams.some((t) => t.id === partnerId)) {
      setPartnerId(otherTeams[0]?.id ?? '');
      setGiveIds([]);
      setReceiveIds([]);
    }
  }, [otherTeams, partnerId]);

  // Apply preloaded trade draft if triggered from Finder
  useEffect(() => {
    if (pendingTradeDraft) {
      setPartnerId(pendingTradeDraft.partnerTeamId);
      setGiveIds(pendingTradeDraft.givePlayerIds);
      setReceiveIds(pendingTradeDraft.receivePlayerIds);
      setSubTab('analyzer');
      setPendingTradeDraft(null);
    }
  }, [pendingTradeDraft, setPendingTradeDraft]);

  const partnerTeam = otherTeams.find((t) => t.id === partnerId) ?? otherTeams[0];

  const analysis = useMemo(() => {
    if (!partnerTeam) return null;
    if (giveIds.length === 0 && receiveIds.length === 0 && !givePickRound && !receivePickRound) return null;
    return analyzeTrade(activeLeague, userTeam, partnerTeam, giveIds, receiveIds, {
      givePickRound,
      receivePickRound,
      keeperRules,
      keeperOverrides,
    });
  }, [
    activeLeague,
    userTeam,
    partnerTeam,
    giveIds,
    receiveIds,
    givePickRound,
    receivePickRound,
    keeperRules,
    keeperOverrides,
  ]);

  const suggestions = useMemo(
    () => findTradeSuggestions(activeLeague, userTeam, keeperRules, keeperOverrides),
    [activeLeague, userTeam, keeperRules, keeperOverrides]
  );

  const savedForLeague = useMemo(
    () => userState.savedTrades.filter((s) => s.leagueId === activeLeague.id),
    [userState.savedTrades, activeLeague.id]
  );

  const toggleId = (list: string[], id: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleCopyPitch = async () => {
    if (!analysis) return;
    try {
      await navigator.clipboard.writeText(analysis.pitchText);
      setCopiedPitch(true);
      setTimeout(() => setCopiedPitch(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleSaveScenario = () => {
    if (!partnerTeam || (!giveIds.length && !receiveIds.length)) return;
    const defaultTitle =
      scenarioName.trim() ||
      `${giveIds.length}-for-${receiveIds.length} w/ ${partnerTeam.name}`;
    saveTradeScenario({
      name: defaultTitle,
      partnerTeamId: partnerTeam.id,
      givePlayerIds: giveIds,
      receivePlayerIds: receiveIds,
      givePickRound,
      receivePickRound,
    });
    setScenarioName('');
    setSubTab('saved');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {/* Header & Mode Switcher */}
      <section className="card">
        <div className="card-header">
          <div>
            <h1 className="card-title">
              <ArrowLeftRight size={18} className="text-sky" />
              Trade Lab — Analyzer &amp; Auto Trade Finder
            </h1>
            <p className="card-subtitle">
              Evaluate proposed or hypothetical trades with category-by-category impact &amp; keeper surplus, or let
              RosterIQ scan every other roster in your league for win-win deals.
            </p>
          </div>
          <div className="subtabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'analyzer'}
              className={`subtab ${subTab === 'analyzer' ? 'active' : ''}`}
              onClick={() => setSubTab('analyzer')}
            >
              Trade Analyzer
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'finder'}
              className={`subtab ${subTab === 'finder' ? 'active' : ''}`}
              onClick={() => setSubTab('finder')}
            >
              <Sparkles size={14} /> Trade Finder ({suggestions.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'saved'}
              className={`subtab ${subTab === 'saved' ? 'active' : ''}`}
              onClick={() => setSubTab('saved')}
            >
              Saved ({savedForLeague.length})
            </button>
          </div>
        </div>
      </section>

      {/* ============================================================
          TAB 1: PROPOSED / HYPOTHETICAL TRADE ANALYZER
          ============================================================ */}
      {subTab === 'analyzer' && partnerTeam && (
        <>
          <div className="two-col-grid">
            {/* Your Side (Giving) */}
            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title" style={{ fontSize: '0.98rem' }}>
                    You Give ({userTeam.name})
                  </h2>
                  <p className="card-subtitle">Select players and/or draft pick to offer</p>
                </div>
                {giveIds.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setGiveIds([]);
                      setGivePickRound(undefined);
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem' }}>
                <span className="muted">Include Draft Pick:</span>
                <select
                  className="select"
                  style={{ width: 'auto' }}
                  value={givePickRound ?? ''}
                  onChange={(e) => setGivePickRound(e.target.value ? Number(e.target.value) : undefined)}
                >
                  <option value="">None</option>
                  {Array.from({ length: 16 }, (_, i) => i + 1).map((rd) => (
                    <option key={rd} value={rd}>
                      Round {rd} Pick
                    </option>
                  ))}
                </select>
              </label>

              <div style={{ maxBlockSize: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {userTeam.roster.map((p) => {
                  const selected = giveIds.includes(p.id);
                  const ev = playerEvals.get(p.id);
                  return (
                    <label
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        padding: '0.45rem 0.65rem',
                        borderRadius: 'var(--radius-sm)',
                        background: selected ? 'color-mix(in srgb, var(--rose) 14%, transparent)' : 'var(--surface-elev)',
                        border: selected
                          ? '1px solid color-mix(in srgb, var(--rose) 45%, transparent)'
                          : '1px solid var(--border)',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', minInlineSize: 0 }}>
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleId(giveIds, p.id, setGiveIds)}
                        />
                        <span style={{ fontWeight: 600 }}>{p.name}</span>
                        <span className="badge badge-neutral">{p.positions.join('/')}</span>
                      </span>
                      <span className="tabular muted" style={{ fontSize: '0.8rem' }}>
                        {ev?.compositeScore ?? 50} val
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>

            {/* Partner Side (Receiving) */}
            <section className="card">
              <div className="card-header">
                <div style={{ flex: 1, minInlineSize: 0 }}>
                  <h2 className="card-title" style={{ fontSize: '0.98rem' }}>
                    You Receive From
                  </h2>
                  <select
                    className="select"
                    style={{ marginTop: '0.4rem' }}
                    aria-label="Select trade partner team"
                    value={partnerTeam.id}
                    onChange={(e) => {
                      setPartnerId(e.target.value);
                      setReceiveIds([]);
                    }}
                  >
                    {otherTeams.map((t) => (
                      <option key={t.id} value={t.id}>
                        #{t.rank} {t.name} ({t.manager})
                      </option>
                    ))}
                  </select>
                </div>
                {receiveIds.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setReceiveIds([]);
                      setReceivePickRound(undefined);
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem' }}>
                <span className="muted">Include Draft Pick:</span>
                <select
                  className="select"
                  style={{ width: 'auto' }}
                  value={receivePickRound ?? ''}
                  onChange={(e) => setReceivePickRound(e.target.value ? Number(e.target.value) : undefined)}
                >
                  <option value="">None</option>
                  {Array.from({ length: 16 }, (_, i) => i + 1).map((rd) => (
                    <option key={rd} value={rd}>
                      Round {rd} Pick
                    </option>
                  ))}
                </select>
              </label>

              <div style={{ maxBlockSize: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {partnerTeam.roster.map((p) => {
                  const selected = receiveIds.includes(p.id);
                  const ev = playerEvals.get(p.id);
                  return (
                    <label
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        padding: '0.45rem 0.65rem',
                        borderRadius: 'var(--radius-sm)',
                        background: selected ? 'color-mix(in srgb, var(--accent) 14%, transparent)' : 'var(--surface-elev)',
                        border: selected
                          ? '1px solid color-mix(in srgb, var(--accent) 45%, transparent)'
                          : '1px solid var(--border)',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', minInlineSize: 0 }}>
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleId(receiveIds, p.id, setReceiveIds)}
                        />
                        <span style={{ fontWeight: 600 }}>{p.name}</span>
                        <span className="badge badge-neutral">{p.positions.join('/')}</span>
                      </span>
                      <span className="tabular muted" style={{ fontSize: '0.8rem' }}>
                        {ev?.compositeScore ?? 50} val
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Instant Trade Analysis Output */}
          {analysis ? (
            <section className="card" aria-label="Trade evaluation breakdown">
              <div className="card-header">
                <div>
                  <h2 className="card-title">
                    Trade Verdict:{' '}
                    <span
                      className={
                        analysis.verdict === 'Clear Win' || analysis.verdict === 'Slight Edge'
                          ? 'text-green'
                          : analysis.verdict === 'Fair Deal'
                            ? 'text-sky'
                            : 'text-rose'
                      }
                    >
                      {analysis.verdict}
                    </span>
                  </h2>
                  <p className="card-subtitle">
                    Value Sent: <strong className="tabular">{analysis.giveValue}</strong> vs Value Received:{' '}
                    <strong className="tabular">{analysis.receiveValue}</strong> (Net{' '}
                    <strong className={analysis.netValueDelta >= 0 ? 'text-green' : 'text-rose'}>
                      {analysis.netValueDelta >= 0 ? `+${analysis.netValueDelta}` : analysis.netValueDelta}
                    </strong>
                    ) • Fairness: <strong className="tabular">{analysis.fairnessScore}%</strong>
                  </p>
                </div>

                <div className="filter-row">
                  <a
                    href={buildYahooProposeTradeUrl(activeLeague, partnerTeam)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-sm"
                    style={{ textDecoration: 'none' }}
                  >
                    <ExternalLink size={14} /> Propose on Yahoo
                  </a>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handleCopyPitch()}>
                    {copiedPitch ? <Check size={14} /> : <Copy size={14} />}
                    {copiedPitch ? 'Pitch Copied!' : 'Copy Pitch'}
                  </button>
                </div>
              </div>

              {/* Insights List */}
              {analysis.insights.length > 0 && (
                <ul style={{ margin: 0, paddingLeft: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.88rem' }}>
                  {analysis.insights.map((ins, i) => (
                    <li key={i}>{ins}</li>
                  ))}
                </ul>
              )}

              {/* Category-by-Category Impact Grid */}
              <div>
                <h3 style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                  Your Projected Category Impact ({userTeam.name})
                </h3>
                <div className="category-board">
                  {analysis.userCategoryDeltas.map((d) => {
                    const neutral = Math.abs(d.delta) < 0.001;
                    return (
                      <div
                        key={d.category.id}
                        className={`cat-tile ${neutral ? '' : d.improved ? 'win' : 'loss'}`}
                      >
                        <div className="cat-tile-top">
                          <span>{d.category.key}</span>
                          {d.wasNeed && <span className="text-amber">NEED</span>}
                        </div>
                        <div className="tabular" style={{ fontSize: '0.84rem' }}>
                          {d.beforeFormatted} →{' '}
                          <strong className={neutral ? '' : d.improved ? 'text-green' : 'text-rose'}>
                            {d.afterFormatted}
                          </strong>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Save Scenario & Pitch Preview */}
              <div
                style={{
                  background: 'var(--surface-elev)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.75rem 0.9rem',
                  fontSize: '0.84rem',
                  color: 'var(--muted)',
                }}
              >
                <strong>Ready-to-send pitch:</strong> &ldquo;{analysis.pitchText}&rdquo;
              </div>

              <div className="filter-row">
                <input
                  type="text"
                  className="input"
                  style={{ maxInlineSize: 300 }}
                  placeholder="Name this scenario to save…"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                />
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleSaveScenario}>
                  <Bookmark size={14} /> Save Scenario
                </button>
              </div>
            </section>
          ) : (
            <section className="card">
              <p className="card-subtitle">
                Check one or more players on each side above to evaluate category impact, keeper surplus, and trade
                fairness — or switch to <strong>Trade Finder</strong> to auto-generate deals!
              </p>
            </section>
          )}
        </>
      )}

      {/* ============================================================
          TAB 2: AUTO TRADE FINDER (SCANS ALL LEAGUE TEAMS)
          ============================================================ */}
      {subTab === 'finder' && (
        <div className="two-col-grid">
          {suggestions.map((sug) => (
            <article key={sug.id} className="card" style={{ gap: '0.65rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                <div>
                  <h2 style={{ fontSize: '0.98rem', fontWeight: 700 }}>{sug.headline}</h2>
                  <p className="kpi-sub">
                    Partner: <strong>{sug.partnerTeam.name}</strong> ({sug.partnerTeam.manager} • #{sug.partnerTeam.rank})
                  </p>
                </div>
                <span className="badge badge-green tabular">{sug.fitScore}% Fit</span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto 1fr',
                  alignItems: 'center',
                  gap: '0.6rem',
                  background: 'var(--surface-elev)',
                  padding: '0.65rem 0.8rem',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <div>
                  <div className="kpi-label">You Send</div>
                  {sug.givePlayers.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="player-btn"
                      onClick={() => setInspectedPlayer(p)}
                    >
                      {p.name} ({p.positions.join('/')})
                    </button>
                  ))}
                </div>
                <ArrowLeftRight size={16} className="muted" />
                <div>
                  <div className="kpi-label">You Get</div>
                  {sug.receivePlayers.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="player-btn text-green"
                      onClick={() => setInspectedPlayer(p)}
                    >
                      {p.name} ({p.positions.join('/')})
                    </button>
                  ))}
                </div>
              </div>

              <p className="card-subtitle">{sug.whyPartnerAccepts}</p>

              <div className="filter-row" style={{ marginTop: 'auto' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    setPendingTradeDraft({
                      partnerTeamId: sug.partnerTeam.id,
                      givePlayerIds: sug.givePlayers.map((p) => p.id),
                      receivePlayerIds: sug.receivePlayers.map((p) => p.id),
                    })
                  }
                >
                  Open in Analyzer &amp; Tweak
                </button>
                <span className="badge badge-sky tabular">
                  {sug.analysis.verdict} • {sug.analysis.fairnessScore}% Fair
                </span>
              </div>
            </article>
          ))}

          {suggestions.length === 0 && (
            <div className="card">
              <p className="card-subtitle">
                No automatic 1-for-1 matches found right now. Use the Trade Analyzer to build custom 2-for-1 or
                draft-pick offers!
              </p>
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          TAB 3: SAVED TRADE SCENARIOS
          ============================================================ */}
      {subTab === 'saved' && (
        <section className="card">
          <h2 className="card-title">Saved Hypothetical &amp; Proposed Trades</h2>
          {savedForLeague.length === 0 ? (
            <p className="card-subtitle">
              No saved scenarios yet. Build a trade in the Analyzer and click &ldquo;Save Scenario&rdquo; to track
              offers.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {savedForLeague.map((sc) => {
                const partner = activeLeague.teams.find((t) => t.id === sc.partnerTeamId);
                return (
                  <div
                    key={sc.id}
                    style={{
                      background: 'var(--surface-elev)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.75rem 0.9rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>{sc.name}</div>
                      <div className="kpi-sub">
                        With {partner?.name || 'Partner'} • Saved {new Date(sc.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="filter-row">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setPartnerId(sc.partnerTeamId);
                          setGiveIds(sc.givePlayerIds);
                          setReceiveIds(sc.receivePlayerIds);
                          setGivePickRound(sc.givePickRound);
                          setReceivePickRound(sc.receivePickRound);
                          setSubTab('analyzer');
                        }}
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        aria-label={`Delete ${sc.name}`}
                        onClick={() => deleteTradeScenario(sc.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
