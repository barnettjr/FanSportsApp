import type { League, Player, Team } from '../types/fantasy';
import {
  evaluateAllTeams,
  evaluateLeaguePlayers,
  getSwingCategories,
  isPitcherPlayer,
  type PlayerEvaluation,
} from './scoring';

export interface WaiverRecommendation {
  player: Player;
  evaluation: PlayerEvaluation;
  pickupScore: number; // 0..100 tailored to YOUR roster & matchup
  reasons: string[];
  helpedCategories: string[];
  swingMatchCategories: string[];
  suggestedDrop?: {
    player: Player;
    evaluation: PlayerEvaluation;
    netGain: number;
  };
  faabSuggestion: string;
  priorityTier: 'Must Add' | 'Strong Add' | 'Streamer / Spec' | 'Watchlist';
}

export function getWaiverRecommendations(
  league: League,
  userTeam: Team,
  options?: {
    positionFilter?: string;
    onlyTwoStart?: boolean;
    onlyAvailableStatus?: 'ALL' | 'FA' | 'W';
    searchQuery?: string;
  }
): WaiverRecommendation[] {
  const playerEvals = evaluateLeaguePlayers(league);
  const teamProfiles = evaluateAllTeams(league, playerEvals);
  const userProfile = teamProfiles.get(userTeam.id);
  const swings = getSwingCategories(league, userTeam.id);
  const trailingOrTiedSwings = new Set(
    swings.filter((s) => s.status === 'trailing_close' || s.status === 'tied').map((s) => s.categoryKey)
  );
  const userNeeds = new Set(userProfile?.needs ?? []);

  // Rank droppable candidates on user's roster (exclude IL players and elite/core keepers)
  const droppablePool = userTeam.roster
    .filter((p) => !['IL', 'IL10', 'IL15', 'IL60', 'IR'].includes(p.rosterSlot || ''))
    .map((p) => ({
      player: p,
      evaluation: playerEvals.get(p.id)!,
    }))
    .filter((x) => Boolean(x.evaluation))
    .sort((a, b) => a.evaluation.compositeScore - b.evaluation.compositeScore);

  const recs: WaiverRecommendation[] = [];

  for (const fa of league.freeAgents) {
    if (options?.onlyAvailableStatus && options.onlyAvailableStatus !== 'ALL') {
      if (fa.availability !== options.onlyAvailableStatus) continue;
    }
    if (options?.positionFilter && options.positionFilter !== 'ALL') {
      if (!fa.positions.includes(options.positionFilter)) continue;
    }
    if (options?.onlyTwoStart && !fa.twoStartWeek) continue;
    if (options?.searchQuery) {
      const q = options.searchQuery.toLowerCase();
      if (
        !fa.name.toLowerCase().includes(q) &&
        !fa.proTeam.toLowerCase().includes(q) &&
        !fa.positions.some((p) => p.toLowerCase().includes(q))
      ) {
        continue;
      }
    }

    const evaluation = playerEvals.get(fa.id);
    if (!evaluation) continue;

    let pickupScore = evaluation.compositeScore * 0.88;
    const reasons: string[] = [];
    const helpedCategories: string[] = [];
    const swingMatchCategories: string[] = [];

    if (league.format === 'h2h_categories' || league.format === 'roto') {
      for (const [catKey, z] of Object.entries(evaluation.categoryZ)) {
        if (z >= 0.45) {
          if (userNeeds.has(catKey)) {
            pickupScore += Math.min(9, z * 4.5);
            helpedCategories.push(catKey);
          }
          if (trailingOrTiedSwings.has(catKey)) {
            pickupScore += Math.min(8, z * 4.2);
            swingMatchCategories.push(catKey);
          }
        }
      }

      if (swingMatchCategories.length > 0) {
        reasons.push(`Targets Week ${league.currentWeek} swing cats: ${swingMatchCategories.join(', ')}`);
      }
      if (helpedCategories.length > 0) {
        reasons.push(`Boosts team weak spots: ${helpedCategories.join(', ')}`);
      }
    } else {
      // H2H Points positional upgrade check
      const primaryPos = fa.positions[0];
      const samePosRoster = userTeam.roster
        .filter((p) => p.positions.includes(primaryPos))
        .map((p) => p.projectedPoints ?? 0)
        .sort((a, b) => a - b);
      const weakestAtPos = samePosRoster[0] ?? 0;
      const faPts = fa.projectedPoints ?? 0;
      if (faPts > weakestAtPos) {
        const diff = faPts - weakestAtPos;
        pickupScore += Math.min(18, diff * 3.5);
        reasons.push(`+${diff.toFixed(1)} proj pts/wk upgrade over your weakest ${primaryPos}`);
      } else {
        reasons.push(`Strong ${primaryPos} depth (${faPts.toFixed(1)} proj pts/wk)`);
      }
    }

    if (evaluation.recentTrend === 'hot') {
      pickupScore += 6.5;
      reasons.push('Trending hot over recent stretch');
    }

    if (fa.twoStartWeek) {
      pickupScore += 7.5;
      reasons.push(`2-start week (${fa.nextMatchup || 'extra volume for W/QS/K'})`);
    }

    if (fa.percentOwned >= 55 && fa.availability !== 'rostered') {
      pickupScore += 4;
      reasons.push(`High market consensus (${fa.percentOwned}% rostered)`);
    }

    if (reasons.length === 0) {
      reasons.push(`Solid floor (${evaluation.tier} tier) available on ${fa.availability === 'W' ? 'Waivers' : 'Free Agency'}`);
    }

    // Find best matching drop candidate (prefer same side: hitter for hitter, pitcher for pitcher in MLB)
    const faIsPitcher = isPitcherPlayer(fa);
    const sameSideDrop =
      league.sport === 'mlb'
        ? droppablePool.find((d) => isPitcherPlayer(d.player) === faIsPitcher)
        : droppablePool.find((d) => d.player.positions.some((pos) => fa.positions.includes(pos)));

    const bestDrop = sameSideDrop ?? droppablePool[0];
    const suggestedDrop = bestDrop
      ? {
          player: bestDrop.player,
          evaluation: bestDrop.evaluation,
          netGain: Math.round(evaluation.compositeScore - bestDrop.evaluation.compositeScore),
        }
      : undefined;

    if (suggestedDrop && suggestedDrop.netGain > 4) {
      pickupScore += Math.min(8, suggestedDrop.netGain * 0.5);
    }

    const finalScore = Math.max(15, Math.min(99, Math.round(pickupScore)));
    const faabRemaining = userTeam.faabRemaining ?? 100;

    let priorityTier: WaiverRecommendation['priorityTier'] = 'Watchlist';
    let faabSuggestion = '$0 FA / Monitor';
    if (finalScore >= 82) {
      priorityTier = 'Must Add';
      faabSuggestion =
        fa.availability === 'W'
          ? `High Priority • ${Math.max(8, Math.round(faabRemaining * 0.18))}–${Math.max(12, Math.round(faabRemaining * 0.25))}% FAAB`
          : 'Immediate FA Pickup ($0)';
    } else if (finalScore >= 68) {
      priorityTier = 'Strong Add';
      faabSuggestion =
        fa.availability === 'W'
          ? `Mid Claim • ${Math.max(4, Math.round(faabRemaining * 0.08))}–${Math.max(7, Math.round(faabRemaining * 0.14))}% FAAB`
          : 'Add Before Lock ($0)';
    } else if (finalScore >= 54) {
      priorityTier = 'Streamer / Spec';
      faabSuggestion = fa.availability === 'W' ? 'Low Claim • 1–4% FAAB' : 'Free Agent Stream ($0)';
    }

    recs.push({
      player: fa,
      evaluation,
      pickupScore: finalScore,
      reasons,
      helpedCategories,
      swingMatchCategories,
      suggestedDrop,
      faabSuggestion,
      priorityTier,
    });
  }

  return recs.sort((a, b) => b.pickupScore - a.pickupScore);
}
