import type { KeeperOverride, KeeperRules, League, Player, StatCategory, Team } from '../types/fantasy';
import {
  computeTeamCategoryTotals,
  evaluateAllTeams,
  evaluateLeaguePlayers,
  formatStatValue,
} from './scoring';
import { evaluateKeepers } from './keepers';

export interface CategoryTradeDelta {
  category: StatCategory;
  before: number;
  after: number;
  delta: number;
  improved: boolean;
  beforeFormatted: string;
  afterFormatted: string;
  wasNeed: boolean;
}

export interface TradeAnalysis {
  givePlayers: Player[];
  receivePlayers: Player[];
  givePickRound?: number;
  receivePickRound?: number;
  giveValue: number;
  receiveValue: number;
  netValueDelta: number; // positive = favors YOU
  fairnessScore: number; // 0..100 (100 = dead even)
  verdict: 'Clear Win' | 'Slight Edge' | 'Fair Deal' | 'Slight Overpay' | 'Avoid';
  userCategoryDeltas: CategoryTradeDelta[];
  partnerCategoryDeltas: CategoryTradeDelta[];
  keeperSurplusDelta: number;
  insights: string[];
  pitchText: string;
}

export interface TradeSuggestion {
  id: string;
  partnerTeam: Team;
  givePlayers: Player[];
  receivePlayers: Player[];
  fitScore: number; // 0..100 win-win fit
  analysis: TradeAnalysis;
  headline: string;
  whyPartnerAccepts: string;
}

/** Convert a draft pick round (1..18) into comparable composite value points */
export function draftPickTradeValue(round?: number): number {
  if (!round || round < 1 || round > 20) return 0;
  return Math.round(92 * Math.exp(-0.15 * (round - 1)));
}

export function analyzeTrade(
  league: League,
  userTeam: Team,
  partnerTeam: Team,
  givePlayerIds: string[],
  receivePlayerIds: string[],
  opts?: {
    givePickRound?: number;
    receivePickRound?: number;
    keeperRules?: KeeperRules;
    keeperOverrides?: Record<string, KeeperOverride>;
  }
): TradeAnalysis {
  const playerEvals = evaluateLeaguePlayers(league);
  const teamProfiles = evaluateAllTeams(league, playerEvals);
  const userProfile = teamProfiles.get(userTeam.id);
  const partnerProfile = teamProfiles.get(partnerTeam.id);

  const givePlayers = givePlayerIds
    .map((id) => userTeam.roster.find((p) => p.id === id))
    .filter((p): p is Player => Boolean(p));
  const receivePlayers = receivePlayerIds
    .map((id) => partnerTeam.roster.find((p) => p.id === id))
    .filter((p): p is Player => Boolean(p));

  const givePlayersVal = givePlayers.reduce(
    (sum, p) => sum + (playerEvals.get(p.id)?.compositeScore ?? 50),
    0
  );
  const receivePlayersVal = receivePlayers.reduce(
    (sum, p) => sum + (playerEvals.get(p.id)?.compositeScore ?? 50),
    0
  );

  // Add subtle "best player in the deal" consolidation bonus for 2-for-1 trades
  const consolidationBonus =
    givePlayers.length > receivePlayers.length && receivePlayers.length === 1
      ? 6
      : receivePlayers.length > givePlayers.length && givePlayers.length === 1
        ? -6
        : 0;

  const givePickVal = draftPickTradeValue(opts?.givePickRound);
  const receivePickVal = draftPickTradeValue(opts?.receivePickRound);

  const giveValue = Math.round(givePlayersVal + givePickVal);
  const receiveValue = Math.round(receivePlayersVal + receivePickVal + consolidationBonus);
  const netValueDelta = receiveValue - giveValue;

  const denom = Math.max(40, (giveValue + receiveValue) / 2);
  const pctGap = Math.abs(netValueDelta) / denom;
  const fairnessScore = Math.max(10, Math.min(100, Math.round(100 - pctGap * 165)));

  let verdict: TradeAnalysis['verdict'] = 'Fair Deal';
  if (netValueDelta >= 14) verdict = 'Clear Win';
  else if (netValueDelta >= 5) verdict = 'Slight Edge';
  else if (netValueDelta <= -14) verdict = 'Avoid';
  else if (netValueDelta <= -5) verdict = 'Slight Overpay';

  // Category deltas for BOTH teams
  const userAfterRoster = [
    ...userTeam.roster.filter((p) => !givePlayerIds.includes(p.id)),
    ...receivePlayers,
  ];
  const partnerAfterRoster = [
    ...partnerTeam.roster.filter((p) => !receivePlayerIds.includes(p.id)),
    ...givePlayers,
  ];

  const userBeforeCats = computeTeamCategoryTotals(league, userTeam.roster);
  const userAfterCats = computeTeamCategoryTotals(league, userAfterRoster);
  const partnerBeforeCats = computeTeamCategoryTotals(league, partnerTeam.roster);
  const partnerAfterCats = computeTeamCategoryTotals(league, partnerAfterRoster);

  const userNeeds = new Set(userProfile?.needs ?? []);
  const partnerNeeds = new Set(partnerProfile?.needs ?? []);

  const buildDeltas = (
    beforeMap: Record<string, number>,
    afterMap: Record<string, number>,
    needsSet: Set<string>
  ): CategoryTradeDelta[] =>
    league.categories.map((cat) => {
      const before = beforeMap[cat.key] ?? 0;
      const after = afterMap[cat.key] ?? 0;
      const delta = after - before;
      const improved = cat.higherIsBetter ? delta > 0.0005 : delta < -0.0005;
      return {
        category: cat,
        before,
        after,
        delta,
        improved,
        beforeFormatted: formatStatValue(before, cat),
        afterFormatted: formatStatValue(after, cat),
        wasNeed: needsSet.has(cat.key),
      };
    });

  const userCategoryDeltas = buildDeltas(userBeforeCats, userAfterCats, userNeeds);
  const partnerCategoryDeltas = buildDeltas(partnerBeforeCats, partnerAfterCats, partnerNeeds);

  // Keeper surplus impact
  let keeperSurplusDelta = 0;
  if (opts?.keeperRules) {
    const userKeepers = evaluateKeepers(league, userTeam, opts.keeperRules, opts.keeperOverrides);
    const partnerKeepers = evaluateKeepers(league, partnerTeam, opts.keeperRules, {});
    const giveSurplus = givePlayers.reduce(
      (s, p) => s + Math.max(0, userKeepers.evaluations.find((e) => e.player.id === p.id)?.surplusScore ?? 0),
      0
    );
    const recvSurplus = receivePlayers.reduce(
      (s, p) => s + Math.max(0, partnerKeepers.evaluations.find((e) => e.player.id === p.id)?.surplusScore ?? 0),
      0
    );
    keeperSurplusDelta = Number((recvSurplus - giveSurplus).toFixed(1));
  }

  // Build actionable insights
  const insights: string[] = [];
  const improvedNeeds = userCategoryDeltas.filter((d) => d.improved && d.wasNeed).map((d) => d.category.key);
  const improvedAll = userCategoryDeltas.filter((d) => d.improved).map((d) => d.category.key);
  const partnerImprovedNeeds = partnerCategoryDeltas
    .filter((d) => d.improved && d.wasNeed)
    .map((d) => d.category.key);

  if (improvedNeeds.length > 0) {
    insights.push(`Directly addresses your team weaknesses in ${improvedNeeds.join(', ')}.`);
  } else if (improvedAll.length > 0) {
    insights.push(`Upgrades your roster totals in ${improvedAll.slice(0, 4).join(', ')}.`);
  }

  if (partnerImprovedNeeds.length > 0) {
    insights.push(
      `High acceptance odds: fills ${partnerTeam.name}'s holes in ${partnerImprovedNeeds.join(', ')}.`
    );
  } else if (fairnessScore < 65 && netValueDelta > 0) {
    insights.push(`${partnerTeam.name} may reject as lopsided — consider adding a late pick or depth piece.`);
  }

  if (keeperSurplusDelta >= 2) {
    insights.push(`Keeper win: gains +${keeperSurplusDelta} net keeper surplus value for next season.`);
  } else if (keeperSurplusDelta <= -2) {
    insights.push(`Keeper caution: gives away ${Math.abs(keeperSurplusDelta)} keeper surplus value.`);
  }

  if (givePlayers.length > receivePlayers.length && receivePlayers.length > 0) {
    insights.push(`2-for-1 consolidation opens a roster spot for a top waiver/FA pickup.`);
  }

  const giveNames = [
    ...givePlayers.map((p) => p.name),
    ...(opts?.givePickRound ? [`Rd ${opts.givePickRound} Pick`] : []),
  ].join(' + ');
  const recvNames = [
    ...receivePlayers.map((p) => p.name),
    ...(opts?.receivePickRound ? [`Rd ${opts.receivePickRound} Pick`] : []),
  ].join(' + ');

  const pitchText = `Hey ${partnerTeam.manager} — saw your squad could use a boost in ${
    partnerImprovedNeeds.length > 0 ? partnerImprovedNeeds.join('/') : 'lineup balance'
  }. Would you consider ${giveNames || 'my side'} for ${recvNames || 'your side'}? Helps both of us where we're thin.`;

  return {
    givePlayers,
    receivePlayers,
    givePickRound: opts?.givePickRound,
    receivePickRound: opts?.receivePickRound,
    giveValue,
    receiveValue,
    netValueDelta,
    fairnessScore,
    verdict,
    userCategoryDeltas,
    partnerCategoryDeltas,
    keeperSurplusDelta,
    insights,
    pitchText,
  };
}

/**
 * Scans every other team in the league to discover realistic, mutually beneficial trade proposals.
 */
export function findTradeSuggestions(
  league: League,
  userTeam: Team,
  keeperRules?: KeeperRules,
  keeperOverrides?: Record<string, KeeperOverride>
): TradeSuggestion[] {
  const playerEvals = evaluateLeaguePlayers(league);
  const teamProfiles = evaluateAllTeams(league, playerEvals);
  const userProfile = teamProfiles.get(userTeam.id);
  const userNeeds = new Set(userProfile?.needs ?? []);
  const userStrengths = new Set(userProfile?.strengths ?? []);

  const suggestions: TradeSuggestion[] = [];
  const otherTeams = league.teams.filter((t) => t.id !== userTeam.id);

  // Select tradeable players on user's roster (skip lowest bench scraps)
  const userCandidates = userTeam.roster
    .filter((p) => (playerEvals.get(p.id)?.compositeScore ?? 0) >= 50)
    .slice(0, 14);

  for (const partner of otherTeams) {
    const partnerProfile = teamProfiles.get(partner.id);
    const partnerNeeds = new Set(partnerProfile?.needs ?? []);

    const partnerCandidates = partner.roster
      .filter((p) => (playerEvals.get(p.id)?.compositeScore ?? 0) >= 52)
      .slice(0, 12);

    let bestForPartner: TradeSuggestion | null = null;

    for (const give of userCandidates) {
      const giveEval = playerEvals.get(give.id);
      if (!giveEval) continue;

      for (const recv of partnerCandidates) {
        const recvEval = playerEvals.get(recv.id);
        if (!recvEval) continue;

        // Require close fair market value for realistic 1-for-1 trades
        const valGap = Math.abs(giveEval.compositeScore - recvEval.compositeScore);
        if (valGap > 14) continue;

        // Check category complementarity
        let userNeedHit = 0;
        let partnerNeedHit = 0;
        const userHelped: string[] = [];
        const partnerHelped: string[] = [];

        if (league.format === 'h2h_categories' || league.format === 'roto') {
          for (const cat of league.categories) {
            const recvZ = recvEval.categoryZ[cat.key] ?? 0;
            const giveZ = giveEval.categoryZ[cat.key] ?? 0;
            if (userNeeds.has(cat.key) && recvZ - giveZ >= 0.45) {
              userNeedHit += recvZ - giveZ;
              userHelped.push(cat.key);
            }
            if (partnerNeeds.has(cat.key) && giveZ - recvZ >= 0.45) {
              partnerNeedHit += giveZ - recvZ;
              partnerHelped.push(cat.key);
            }
            // Extra bonus if giving from user's surplus category
            if (userStrengths.has(cat.key) && giveZ >= 0.6 && partnerNeeds.has(cat.key)) {
              partnerNeedHit += 0.35;
            }
          }
          if (userNeedHit <= 0.35) continue;
        } else {
          // For NFL H2H Points: look for cross-position swaps where user trades from depth to upgrade starter
          if (give.positions[0] === recv.positions[0]) continue;
          const userDepthAtGive = userTeam.roster.filter((p) => p.positions[0] === give.positions[0]).length;
          const partnerDepthAtRecv = partner.roster.filter((p) => p.positions[0] === recv.positions[0]).length;
          if (userDepthAtGive < 3 || partnerDepthAtRecv < 2) continue;
          userNeedHit = 1.6;
          partnerNeedHit = 1.4;
          userHelped.push(recv.positions[0]);
          partnerHelped.push(give.positions[0]);
        }

        const analysis = analyzeTrade(league, userTeam, partner, [give.id], [recv.id], {
          keeperRules,
          keeperOverrides,
        });

        const fitScore = Math.min(
          98,
          Math.round(
            analysis.fairnessScore * 0.45 +
              Math.min(35, userNeedHit * 14) +
              Math.min(25, partnerNeedHit * 11) +
              (analysis.netValueDelta >= 0 ? 4 : 0)
          )
        );

        const candidate: TradeSuggestion = {
          id: `sug-${partner.id}-${give.id}-${recv.id}`,
          partnerTeam: partner,
          givePlayers: [give],
          receivePlayers: [recv],
          fitScore,
          analysis,
          headline:
            userHelped.length > 0
              ? `Acquire ${recv.name} to boost ${userHelped.slice(0, 3).join(', ')}`
              : `Swap ${give.name} for ${recv.name}`,
          whyPartnerAccepts:
            partnerHelped.length > 0
              ? `${partner.name} ranks near the bottom in ${partnerHelped.slice(0, 3).join(', ')} and gets an immediate boost from ${give.name}.`
              : `Balanced fair-value swap (${analysis.fairnessScore}% fairness) that reshapes both rosters.`,
        };

        if (!bestForPartner || candidate.fitScore > bestForPartner.fitScore) {
          bestForPartner = candidate;
        }
      }
    }

    if (bestForPartner) {
      suggestions.push(bestForPartner);
    }
  }

  return suggestions.sort((a, b) => b.fitScore - a.fitScore);
}
