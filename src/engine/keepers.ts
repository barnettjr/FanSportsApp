import type { KeeperOverride, KeeperRules, League, Player, Team } from '../types/fantasy';
import { evaluateLeaguePlayers, type PlayerEvaluation } from './scoring';

export interface KeeperEvaluation {
  player: Player;
  evaluation: PlayerEvaluation;
  selected: boolean;
  eligible: boolean;
  ineligibleReason?: string;
  /** Next season cost: round number (for round_cost) or $ salary (for auction_salary) */
  keeperCost: number;
  /** Estimated open-market round (1..22) or auction $ value */
  marketValue: number;
  /** Positive = great keeper surplus! (Rounds saved, $ saved, or composite value for flat_count) */
  surplusScore: number;
  surplusLabel: string;
  yearsKept: number;
  yearsRemaining: number;
  draftRoundRaw?: number;
  auctionSalaryRaw?: number;
}

export interface KeeperPlanSummary {
  evaluations: KeeperEvaluation[];
  selectedKeepers: KeeperEvaluation[];
  totalSurplus: number;
  totalSalaryUsed: number;
  remainingSalary: number;
  roundConflicts: Array<{ round: number; playerNames: string[] }>;
  isOverLimit: boolean;
  isOverBudget: boolean;
}

function adpToRound(adp: number, totalTeams: number): number {
  return Math.max(1, Math.min(22, Math.ceil(adp / Math.max(8, totalTeams))));
}

function adpToAuctionValue(adp: number, budget: number): number {
  // Realistic exponential decay curve for auction dollars
  const scale = budget / 260;
  const base = Math.max(1, Math.round((56 * Math.exp(-0.018 * (adp - 1)) + 1) * scale));
  return base;
}

export function evaluateKeepers(
  league: League,
  userTeam: Team,
  rules: KeeperRules,
  overrides: Record<string, KeeperOverride> = {}
): KeeperPlanSummary {
  const playerEvals = evaluateLeaguePlayers(league);
  const evaluations: KeeperEvaluation[] = [];

  for (const player of userTeam.roster) {
    const evaluation = playerEvals.get(player.id) ?? {
      playerId: player.id,
      compositeScore: 50,
      totalZ: 0,
      categoryZ: {},
      recentTrend: 'steady' as const,
      tier: 'Solid' as const,
      isPitcher: false,
    };

    const ov = overrides[player.id] ?? {};
    const draftRoundRaw = ov.draftRound ?? player.keeper?.draftRound;
    const auctionSalaryRaw = ov.auctionSalary ?? player.keeper?.auctionSalary ?? adpToAuctionValue(player.adp, rules.salaryBudget);
    const yearsKept = ov.yearsKept ?? player.keeper?.yearsKept ?? 0;
    const yearsRemaining = Math.max(0, rules.maxYearsKept - yearsKept);

    let eligible = player.keeper?.eligible ?? true;
    let ineligibleReason: string | undefined;

    if (yearsKept >= rules.maxYearsKept) {
      eligible = false;
      ineligibleReason = `Reached max keeper term (${rules.maxYearsKept} yrs)`;
    }

    // Blend ADP and current performance evaluation for fair market value
    const perfImpliedAdp = Math.max(1, Math.round((100 - evaluation.compositeScore) * 2.4));
    const blendedAdp = Math.round(player.adp * 0.65 + perfImpliedAdp * 0.35);

    let keeperCost = 0;
    let marketValue = 0;
    let surplusScore = 0;
    let surplusLabel = '';

    if (rules.mode === 'round_cost') {
      const baseRound = draftRoundRaw ?? rules.undraftedRound;
      const nextRound = baseRound - rules.roundPenalty;
      if (nextRound < 1) {
        eligible = false;
        ineligibleReason = `Cannot keep Rd ${baseRound} player with -${rules.roundPenalty} rd penalty`;
        keeperCost = 1;
      } else {
        keeperCost = nextRound;
      }
      marketValue = adpToRound(blendedAdp, league.totalTeams);
      // Surplus = rounds saved, weighted slightly toward top-tier talent
      const roundsSaved = keeperCost - marketValue;
      const talentBonus = evaluation.compositeScore >= 82 ? 1.5 : evaluation.compositeScore >= 70 ? 0.5 : 0;
      surplusScore = Number((roundsSaved + talentBonus).toFixed(1));
      surplusLabel =
        roundsSaved > 0
          ? `+${roundsSaved} rd value (Rd ${keeperCost} vs Rd ${marketValue} ADP)`
          : roundsSaved === 0
            ? `Market value (Rd ${keeperCost})`
            : `${roundsSaved} rd overpay (Rd ${keeperCost} vs Rd ${marketValue})`;
    } else if (rules.mode === 'auction_salary') {
      keeperCost = auctionSalaryRaw + rules.salaryInflation;
      marketValue = adpToAuctionValue(blendedAdp, rules.salaryBudget);
      surplusScore = marketValue - keeperCost;
      surplusLabel =
        surplusScore >= 0
          ? `+$${surplusScore} surplus ($${keeperCost} vs $${marketValue} value)`
          : `-$${Math.abs(surplusScore)} overpay ($${keeperCost} vs $${marketValue})`;
    } else {
      // Flat count: simply maximize player talent / composite score
      keeperCost = 0;
      marketValue = evaluation.compositeScore;
      surplusScore = evaluation.compositeScore;
      surplusLabel = `${evaluation.compositeScore}/100 overall value (${evaluation.tier})`;
    }

    evaluations.push({
      player,
      evaluation,
      selected: Boolean(ov.selected) && eligible,
      eligible,
      ineligibleReason,
      keeperCost,
      marketValue,
      surplusScore,
      surplusLabel,
      yearsKept,
      yearsRemaining,
      draftRoundRaw,
      auctionSalaryRaw,
    });
  }

  evaluations.sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    return b.surplusScore - a.surplusScore;
  });

  const selectedKeepers = evaluations.filter((e) => e.selected);
  const totalSurplus = Number(
    selectedKeepers.reduce((acc, k) => acc + k.surplusScore, 0).toFixed(1)
  );
  const totalSalaryUsed =
    rules.mode === 'auction_salary'
      ? selectedKeepers.reduce((acc, k) => acc + k.keeperCost, 0)
      : 0;
  const remainingSalary = Math.max(0, rules.salaryBudget - totalSalaryUsed);

  // Detect draft round conflicts in round_cost mode
  const roundConflicts: Array<{ round: number; playerNames: string[] }> = [];
  if (rules.mode === 'round_cost') {
    const byRound = new Map<number, string[]>();
    for (const k of selectedKeepers) {
      const list = byRound.get(k.keeperCost) ?? [];
      list.push(k.player.name);
      byRound.set(k.keeperCost, list);
    }
    byRound.forEach((names, round) => {
      if (names.length > 1) {
        roundConflicts.push({ round, playerNames: names });
      }
    });
    roundConflicts.sort((a, b) => a.round - b.round);
  }

  return {
    evaluations,
    selectedKeepers,
    totalSurplus,
    totalSalaryUsed,
    remainingSalary,
    roundConflicts,
    isOverLimit: selectedKeepers.length > rules.maxKeepers,
    isOverBudget: rules.mode === 'auction_salary' && totalSalaryUsed > rules.salaryBudget,
  };
}

/**
 * Computes the mathematically optimal keeper selection respecting maxKeepers & budget.
 */
export function recommendOptimalKeeperIds(
  evaluations: KeeperEvaluation[],
  rules: KeeperRules
): string[] {
  const eligible = evaluations
    .filter((e) => e.eligible && (rules.mode === 'flat_count' || e.surplusScore > -1))
    .sort((a, b) => b.surplusScore - a.surplusScore);

  const chosen: string[] = [];
  let salarySpent = 0;

  for (const cand of eligible) {
    if (chosen.length >= rules.maxKeepers) break;
    if (rules.mode === 'auction_salary' && salarySpent + cand.keeperCost > rules.salaryBudget * 0.7) {
      continue;
    }
    chosen.push(cand.player.id);
    salarySpent += cand.keeperCost;
  }

  return chosen;
}
