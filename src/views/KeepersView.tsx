import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck, Wand2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { evaluateKeepers, recommendOptimalKeeperIds } from '../engine/keepers';
import type { KeeperRuleMode } from '../types/fantasy';

export function KeepersView() {
  const {
    activeLeague,
    userTeam,
    getEffectiveKeeperRules,
    updateKeeperRules,
    getLeagueKeeperOverrides,
    updateKeeperOverride,
    applyKeeperSelectionIds,
    setInspectedPlayer,
  } = useApp();

  const rules = getEffectiveKeeperRules();
  const overrides = getLeagueKeeperOverrides();

  const plan = useMemo(
    () => evaluateKeepers(activeLeague, userTeam, rules, overrides),
    [activeLeague, userTeam, rules, overrides]
  );

  const handleOptimize = () => {
    const optimalIds = recommendOptimalKeeperIds(plan.evaluations, rules);
    applyKeeperSelectionIds(optimalIds);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {/* Keeper Rules Configuration Card */}
      <section className="card">
        <div className="card-header">
          <div>
            <h1 className="card-title">
              <ShieldCheck size={18} className="text-green" />
              Keeper Planner — {activeLeague.name}
            </h1>
            <p className="card-subtitle">
              Customize your league&apos;s keeper rules, edit any player&apos;s draft round or salary cost, and maximize
              surplus value heading into next season&apos;s draft.
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleOptimize}>
            <Wand2 size={15} />
            Auto-Pick Optimal Keepers
          </button>
        </div>

        {/* Rule Controls */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '0.65rem',
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem' }}>
            <span className="muted">Keeper Format</span>
            <select
              className="select"
              value={rules.mode}
              onChange={(e) => updateKeeperRules({ ...rules, mode: e.target.value as KeeperRuleMode })}
            >
              <option value="round_cost">Draft Round Cost</option>
              <option value="auction_salary">Auction Salary ($)</option>
              <option value="flat_count">Flat Count (Best N)</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem' }}>
            <span className="muted">Max Keepers</span>
            <input
              type="number"
              className="input tabular"
              min={1}
              max={20}
              value={rules.maxKeepers}
              onChange={(e) => updateKeeperRules({ ...rules, maxKeepers: Math.max(1, Number(e.target.value) || 1) })}
            />
          </label>

          {rules.mode === 'round_cost' && (
            <>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem' }}>
                <span className="muted">Round Penalty / Yr</span>
                <input
                  type="number"
                  className="input tabular"
                  min={0}
                  max={5}
                  value={rules.roundPenalty}
                  onChange={(e) =>
                    updateKeeperRules({ ...rules, roundPenalty: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem' }}>
                <span className="muted">Undrafted FA Round</span>
                <input
                  type="number"
                  className="input tabular"
                  min={1}
                  max={25}
                  value={rules.undraftedRound}
                  onChange={(e) =>
                    updateKeeperRules({ ...rules, undraftedRound: Math.max(1, Number(e.target.value) || 15) })
                  }
                />
              </label>
            </>
          )}

          {rules.mode === 'auction_salary' && (
            <>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem' }}>
                <span className="muted">Yearly Inflation ($)</span>
                <input
                  type="number"
                  className="input tabular"
                  min={0}
                  max={30}
                  value={rules.salaryInflation}
                  onChange={(e) =>
                    updateKeeperRules({ ...rules, salaryInflation: Math.max(0, Number(e.target.value) || 0) })
                  }
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem' }}>
                <span className="muted">Total Auction Budget ($)</span>
                <input
                  type="number"
                  className="input tabular"
                  min={100}
                  max={1000}
                  value={rules.salaryBudget}
                  onChange={(e) =>
                    updateKeeperRules({ ...rules, salaryBudget: Math.max(100, Number(e.target.value) || 260) })
                  }
                />
              </label>
            </>
          )}

          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem' }}>
            <span className="muted">Max Years Kept</span>
            <input
              type="number"
              className="input tabular"
              min={1}
              max={10}
              value={rules.maxYearsKept}
              onChange={(e) =>
                updateKeeperRules({ ...rules, maxYearsKept: Math.max(1, Number(e.target.value) || 3) })
              }
            />
          </label>
        </div>

        {/* Keeper KPIs */}
        <div className="kpi-grid">
          <div className="kpi-tile">
            <span className="kpi-label">Keepers Selected</span>
            <span className={`kpi-value tabular ${plan.isOverLimit ? 'text-rose' : 'text-green'}`}>
              {plan.selectedKeepers.length} / {rules.maxKeepers}
            </span>
            <span className="kpi-sub">
              {plan.isOverLimit ? 'Over keeper limit!' : `${rules.maxKeepers - plan.selectedKeepers.length} slots open`}
            </span>
          </div>

          <div className="kpi-tile">
            <span className="kpi-label">Total Keeper Surplus</span>
            <span className={`kpi-value tabular ${plan.totalSurplus >= 0 ? 'text-green' : 'text-rose'}`}>
              {rules.mode === 'auction_salary'
                ? `${plan.totalSurplus >= 0 ? '+' : '-'}$${Math.abs(plan.totalSurplus)}`
                : rules.mode === 'round_cost'
                  ? `${plan.totalSurplus >= 0 ? '+' : ''}${plan.totalSurplus} rds`
                  : `${plan.totalSurplus} pts`}
            </span>
            <span className="kpi-sub">Value gained vs open draft</span>
          </div>

          <div className="kpi-tile">
            <span className="kpi-label">
              {rules.mode === 'auction_salary' ? 'Budget Remaining' : 'Round Conflicts'}
            </span>
            <span
              className={`kpi-value tabular ${
                rules.mode === 'auction_salary'
                  ? plan.isOverBudget
                    ? 'text-rose'
                    : 'text-sky'
                  : plan.roundConflicts.length > 0
                    ? 'text-amber'
                    : 'text-green'
              }`}
            >
              {rules.mode === 'auction_salary' ? `$${plan.remainingSalary}` : plan.roundConflicts.length}
            </span>
            <span className="kpi-sub">
              {rules.mode === 'auction_salary'
                ? `$${plan.totalSalaryUsed} committed of $${rules.salaryBudget}`
                : plan.roundConflicts.length > 0
                  ? 'Same-round keepers bump up 1 rd'
                  : 'No round collisions'}
            </span>
          </div>

          <div className="kpi-tile">
            <span className="kpi-label">Best Keeper Theft</span>
            <span className="kpi-value" style={{ fontSize: '1.05rem' }}>
              {plan.evaluations[0]?.player.name || '—'}
            </span>
            <span className="kpi-sub">{plan.evaluations[0]?.surplusLabel || ''}</span>
          </div>
        </div>

        {/* Conflict & Limit Warnings */}
        {plan.roundConflicts.length > 0 && (
          <div className="banner banner-warn">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <AlertTriangle size={16} className="text-amber" />
              <strong>Round Conflict:</strong>{' '}
              {plan.roundConflicts
                .map((c) => `Round ${c.round} (${c.playerNames.join(' & ')})`)
                .join(' • ')}
            </span>
          </div>
        )}
      </section>

      {/* Selected Keepers Visual Chips */}
      {plan.selectedKeepers.length > 0 && (
        <section className="card">
          <h2 className="card-title" style={{ fontSize: '0.96rem' }}>
            <CheckCircle2 size={16} className="text-green" />
            Your Locked Keeper Core ({plan.selectedKeepers.length})
          </h2>
          <div className="filter-row">
            {plan.selectedKeepers.map((k) => (
              <span key={k.player.id} className="badge badge-green" style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}>
                {k.player.name} •{' '}
                {rules.mode === 'round_cost'
                  ? `Rd ${k.keeperCost}`
                  : rules.mode === 'auction_salary'
                    ? `$${k.keeperCost}`
                    : `${k.evaluation.compositeScore} val`}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Full Roster Keeper Evaluation Table */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Roster Keeper Surplus Board</h2>
            <p className="card-subtitle">
              Sorted by Surplus Value. Edit any player&apos;s base draft round / salary inline to match your league history.
            </p>
          </div>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Keeper planner table">
          <table className="data-table">
            <thead>
              <tr>
                <th>Player</th>
                <th>Keep?</th>
                <th>Pos</th>
                <th>Value</th>
                <th>{rules.mode === 'auction_salary' ? 'Prior $' : 'Draft Rd'}</th>
                <th>Yrs Kept</th>
                <th>Next Cost</th>
                <th>Market</th>
                <th>Surplus Verdict</th>
              </tr>
            </thead>
            <tbody>
              {plan.evaluations.map((k) => (
                <tr key={k.player.id} style={{ opacity: k.eligible ? 1 : 0.55 }}>
                  <th>
                    <button
                      type="button"
                      className="player-btn"
                      onClick={() => setInspectedPlayer(k.player)}
                    >
                      {k.player.name}
                    </button>
                  </th>
                  <td>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={k.selected}
                        disabled={!k.eligible}
                        aria-label={`Keep ${k.player.name}`}
                        onChange={(e) => updateKeeperOverride(k.player.id, { selected: e.target.checked })}
                      />
                    </label>
                  </td>
                  <td>
                    <span className="badge badge-neutral">{k.player.positions.join('/')}</span>
                  </td>
                  <td className="tabular">{k.evaluation.compositeScore}</td>
                  <td>
                    {rules.mode === 'auction_salary' ? (
                      <input
                        type="number"
                        className="input tabular"
                        style={{ width: 72, padding: '0.25rem 0.45rem' }}
                        min={1}
                        max={200}
                        aria-label={`${k.player.name} prior salary`}
                        value={k.auctionSalaryRaw ?? 10}
                        onChange={(e) =>
                          updateKeeperOverride(k.player.id, { auctionSalary: Number(e.target.value) || 1 })
                        }
                      />
                    ) : (
                      <input
                        type="number"
                        className="input tabular"
                        style={{ width: 66, padding: '0.25rem 0.45rem' }}
                        min={1}
                        max={25}
                        placeholder="FA"
                        aria-label={`${k.player.name} draft round`}
                        value={k.draftRoundRaw ?? ''}
                        onChange={(e) =>
                          updateKeeperOverride(k.player.id, {
                            draftRound: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                      />
                    )}
                  </td>
                  <td>
                    <input
                      type="number"
                      className="input tabular"
                      style={{ width: 58, padding: '0.25rem 0.45rem' }}
                      min={0}
                      max={10}
                      aria-label={`${k.player.name} years kept`}
                      value={k.yearsKept}
                      onChange={(e) =>
                        updateKeeperOverride(k.player.id, { yearsKept: Math.max(0, Number(e.target.value) || 0) })
                      }
                    />
                  </td>
                  <td className="tabular" style={{ fontWeight: 700 }}>
                    {rules.mode === 'round_cost'
                      ? `Rd ${k.keeperCost}`
                      : rules.mode === 'auction_salary'
                        ? `$${k.keeperCost}`
                        : 'Free'}
                  </td>
                  <td className="tabular muted">
                    {rules.mode === 'round_cost'
                      ? `Rd ${k.marketValue}`
                      : rules.mode === 'auction_salary'
                        ? `$${k.marketValue}`
                        : `${k.marketValue}/100`}
                  </td>
                  <td>
                    {!k.eligible ? (
                      <span className="badge badge-rose">{k.ineligibleReason}</span>
                    ) : (
                      <span
                        className={`badge ${
                          k.surplusScore >= 4
                            ? 'badge-green'
                            : k.surplusScore >= 0
                              ? 'badge-sky'
                              : 'badge-rose'
                        }`}
                      >
                        {k.surplusLabel}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
