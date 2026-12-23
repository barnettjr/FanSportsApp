import type { League, Matchup, Player, StatCategory, Team } from '../types/fantasy';

export interface PlayerEvaluation {
  playerId: string;
  compositeScore: number; // Normalized 0..100
  totalZ: number;
  categoryZ: Record<string, number>;
  recentTrend: 'hot' | 'steady' | 'cold';
  tier: 'Elite' | 'Core' | 'Solid' | 'Depth' | 'Stream';
  isPitcher: boolean;
}

export interface CategoryStrength {
  category: StatCategory;
  teamTotal: number;
  leagueAvg: number;
  rank: number; // 1 = best in league
  zScore: number;
  status: 'strength' | 'neutral' | 'need';
}

export interface TeamProfile {
  teamId: string;
  totalValue: number;
  categories: CategoryStrength[];
  strengths: string[]; // category keys
  needs: string[]; // category keys
  positionCounts: Record<string, number>;
}

export interface SwingCategory {
  categoryKey: string;
  label: string;
  userValue: number;
  opponentValue: number;
  status: 'trailing_close' | 'tied' | 'leading_close';
  marginText: string;
}

export function isPitcherPlayer(player: Player): boolean {
  if (player.sport !== 'mlb') return false;
  return player.positions.some((p) => p === 'SP' || p === 'RP' || p === 'P');
}

export function isHitterPlayer(player: Player): boolean {
  if (player.sport !== 'mlb') return false;
  return !isPitcherPlayer(player) || player.positions.includes('Util') || player.positions.includes('OF');
}

export function formatStatValue(val: number | undefined, cat: StatCategory): string {
  if (val === undefined || Number.isNaN(val)) return '—';
  if (cat.decimals !== undefined) {
    if ((cat.key === 'AVG' || cat.key === 'OBP' || cat.key === 'SLG' || cat.key === 'OPS') && val < 1 && val > 0) {
      return val.toFixed(cat.decimals).replace(/^0/, '');
    }
    return val.toFixed(cat.decimals);
  }
  return String(Math.round(val));
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function meanAndStd(values: number[]): { mean: number; std: number } {
  if (values.length === 0) return { mean: 0, std: 1 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / Math.max(1, values.length);
  const std = Math.sqrt(variance) || 1;
  return { mean, std };
}

/**
 * Evaluates every player in the league (rostered + free agents) against the rostered player pool.
 */
export function evaluateLeaguePlayers(league: League): Map<string, PlayerEvaluation> {
  const rostered = league.teams.flatMap((t) => t.roster);
  const allPlayers = [...rostered, ...league.freeAgents];
  const results = new Map<string, PlayerEvaluation>();

  if (league.format === 'h2h_points') {
    const ptsValues = rostered.map((p) => p.projectedPoints ?? (p.stats.season.PTS || 0) / 17);
    const { mean, std } = meanAndStd(ptsValues);

    // Position baselines for VORP
    const posGroups = new Map<string, number[]>();
    for (const p of rostered) {
      const pos = p.positions[0] || 'FLEX';
      const pts = p.projectedPoints ?? (p.stats.season.PTS || 0) / 17;
      const arr = posGroups.get(pos) ?? [];
      arr.push(pts);
      posGroups.set(pos, arr);
    }
    const replacementByPos = new Map<string, number>();
    posGroups.forEach((arr, pos) => {
      const sorted = [...arr].sort((a, b) => b - a);
      const replIdx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.72));
      replacementByPos.set(pos, sorted[replIdx] ?? mean * 0.7);
    });

    for (const p of allPlayers) {
      const pos = p.positions[0] || 'FLEX';
      const pts = p.projectedPoints ?? (p.stats.season.PTS || 0) / 17;
      const repl = replacementByPos.get(pos) ?? mean * 0.75;
      const vorp = pts - repl;
      const z = clamp((pts - mean) / std + vorp / Math.max(4, std * 1.4), -3.5, 5.5);

      const recentPts = (p.stats.recent.PTS ?? p.stats.season.PTS ?? 0) / 17;
      const trendRatio = pts > 0 ? recentPts / pts : 1;
      const recentTrend: PlayerEvaluation['recentTrend'] =
        trendRatio >= 1.1 ? 'hot' : trendRatio <= 0.9 ? 'cold' : 'steady';

      const compositeScore = Math.round(clamp(52 + z * 11.5, 8, 99));
      results.set(p.id, {
        playerId: p.id,
        compositeScore,
        totalZ: Number(z.toFixed(2)),
        categoryZ: { PTS: Number(z.toFixed(2)) },
        recentTrend,
        tier:
          compositeScore >= 85
            ? 'Elite'
            : compositeScore >= 72
              ? 'Core'
              : compositeScore >= 58
                ? 'Solid'
                : compositeScore >= 42
                  ? 'Depth'
                  : 'Stream',
        isPitcher: false,
      });
    }
    return results;
  }

  // H2H Categories / Roto Z-score evaluation
  const catStats = new Map<string, { mean: number; std: number }>();

  for (const cat of league.categories) {
    const relevant = rostered.filter((p) => {
      if (league.sport === 'mlb') {
        if (cat.group === 'batting') return isHitterPlayer(p) && p.stats.season[cat.key] !== undefined;
        if (cat.group === 'pitching') {
          if (!isPitcherPlayer(p) || p.stats.season[cat.key] === undefined) return false;
          const isPureRP = p.positions.includes('RP') && !p.positions.includes('SP');
          const isPureSP = p.positions.includes('SP') && !p.positions.includes('RP');
          if (cat.key === 'QS' && isPureRP) return false;
          if ((cat.key === 'SV' || cat.key === 'HLD' || cat.key === 'SVH') && isPureSP) return false;
          return true;
        }
      }
      return p.stats.season[cat.key] !== undefined;
    });

    // For ERA/WHIP exclude zero values (hitters / zero IP)
    const vals = relevant
      .map((p) => p.stats.season[cat.key])
      .filter((v) => v !== undefined && (!cat.isRate || v > 0));

    catStats.set(cat.key, meanAndStd(vals));
  }

  for (const p of allPlayers) {
    const pitcher = isPitcherPlayer(p);
    const hitter = isHitterPlayer(p);
    const categoryZ: Record<string, number> = {};
    let totalZ = 0;
    let countedCats = 0;
    let recentDeltaSum = 0;

    const isPureRP = p.positions.includes('RP') && !p.positions.includes('SP');
    const isPureSP = p.positions.includes('SP') && !p.positions.includes('RP');

    for (const cat of league.categories) {
      if (league.sport === 'mlb') {
        if (cat.group === 'batting' && !hitter) continue;
        if (cat.group === 'pitching' && !pitcher) continue;
        if ((cat.key === 'QS' || cat.key === 'W') && isPureRP) continue;
        if ((cat.key === 'SV' || cat.key === 'HLD' || cat.key === 'SVH') && isPureSP) continue;
      }
      const val = p.stats.season[cat.key];
      if (val === undefined || (cat.isRate && val <= 0)) continue;

      const dist = catStats.get(cat.key);
      if (!dist) continue;

      let z = (val - dist.mean) / dist.std;
      if (!cat.higherIsBetter) z = -z;

      // Volume-weight MLB rate stats so low-IP/AB players don't dominate artificially
      if (cat.isRate && league.sport === 'mlb') {
        if (cat.group === 'batting' && p.stats.volume?.ab) {
          z *= clamp(p.stats.volume.ab / 520, 0.55, 1.15);
        } else if (cat.group === 'pitching' && p.stats.volume?.ip) {
          z *= clamp(p.stats.volume.ip / 130, 0.55, 1.25);
        }
      }

      z = clamp(z, -3.0, 3.6);
      categoryZ[cat.key] = Number(z.toFixed(2));
      totalZ += z;
      countedCats += 1;

      // Check recent hot/cold signal
      const recentVal = p.stats.recent[cat.key];
      if (recentVal !== undefined && val > 0) {
        if (cat.isRate) {
          const ratio = cat.higherIsBetter ? recentVal / val : val / Math.max(0.01, recentVal);
          recentDeltaSum += ratio - 1;
        } else {
          // Compare recent pace (~1/10 of season) vs season pace
          const paceRatio = recentVal / Math.max(0.5, val / 10);
          recentDeltaSum += (paceRatio - 1) * 0.25;
        }
      }
    }

    // Normalize across hitters & pitchers (pitchers have 6 cats, hitters 6 cats; normalize if unequal)
    const normalizedZ = countedCats > 0 ? (totalZ / Math.sqrt(countedCats)) * 2.2 : 0;
    const compositeScore = Math.round(clamp(54 + normalizedZ * 6.8, 10, 99));

    const avgRecentSignal = countedCats > 0 ? recentDeltaSum / countedCats : 0;
    const recentTrend: PlayerEvaluation['recentTrend'] =
      avgRecentSignal >= 0.05 ? 'hot' : avgRecentSignal <= -0.05 ? 'cold' : 'steady';

    results.set(p.id, {
      playerId: p.id,
      compositeScore,
      totalZ: Number(totalZ.toFixed(2)),
      categoryZ,
      recentTrend,
      tier:
        compositeScore >= 86
          ? 'Elite'
          : compositeScore >= 73
            ? 'Core'
            : compositeScore >= 58
              ? 'Solid'
              : compositeScore >= 42
                ? 'Depth'
                : 'Stream',
      isPitcher: pitcher,
    });
  }

  return results;
}

/**
 * Aggregate a team's category totals across its roster (weighted averages for rate stats).
 */
export function computeTeamCategoryTotals(league: League, roster: Player[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const cat of league.categories) {
    if (cat.isRate) {
      let weightedSum = 0;
      let totalWeight = 0;
      for (const p of roster) {
        const v = p.stats.season[cat.key];
        if (v === undefined || v <= 0) continue;
        if (league.sport === 'mlb' && cat.group === 'batting' && !isHitterPlayer(p)) continue;
        if (league.sport === 'mlb' && cat.group === 'pitching' && !isPitcherPlayer(p)) continue;
        const w =
          cat.group === 'batting'
            ? p.stats.volume?.ab || 450
            : p.stats.volume?.ip || (p.positions.includes('SP') ? 160 : 62);
        weightedSum += v * w;
        totalWeight += w;
      }
      totals[cat.key] = totalWeight > 0 ? weightedSum / totalWeight : 0;
    } else {
      let sum = 0;
      for (const p of roster) {
        const v = p.stats.season[cat.key];
        if (v !== undefined) sum += v;
      }
      totals[cat.key] = sum;
    }
  }
  return totals;
}

/**
 * Computes full team profiles (category ranks, strengths, needs, positional depth) across every team.
 */
export function evaluateAllTeams(
  league: League,
  playerEvals?: Map<string, PlayerEvaluation>
): Map<string, TeamProfile> {
  const evals = playerEvals ?? evaluateLeaguePlayers(league);
  const rawTotalsByTeam = new Map<string, Record<string, number>>();

  for (const t of league.teams) {
    rawTotalsByTeam.set(t.id, computeTeamCategoryTotals(league, t.roster));
  }

  const profiles = new Map<string, TeamProfile>();

  // Precompute mean/std and rankings per category across teams
  const catRankings = new Map<
    string,
    { mean: number; std: number; orderedTeamIds: string[] }
  >();

  for (const cat of league.categories) {
    const entries = league.teams.map((t) => ({
      teamId: t.id,
      val: rawTotalsByTeam.get(t.id)?.[cat.key] ?? 0,
    }));
    const { mean, std } = meanAndStd(entries.map((e) => e.val));
    const ordered = [...entries]
      .sort((a, b) => (cat.higherIsBetter ? b.val - a.val : a.val - b.val))
      .map((e) => e.teamId);
    catRankings.set(cat.key, { mean, std, orderedTeamIds: ordered });
  }

  const teamCount = Math.max(1, league.teams.length);
  const strongCutoff = Math.max(1, Math.ceil(teamCount / 3));
  const weakCutoff = Math.max(strongCutoff + 1, Math.ceil((teamCount * 2) / 3));

  for (const t of league.teams) {
    const totals = rawTotalsByTeam.get(t.id) ?? {};
    const categories: CategoryStrength[] = [];
    const strengths: string[] = [];
    const needs: string[] = [];

    for (const cat of league.categories) {
      const dist = catRankings.get(cat.key)!;
      const val = totals[cat.key] ?? 0;
      let z = (val - dist.mean) / dist.std;
      if (!cat.higherIsBetter) z = -z;
      const rank = dist.orderedTeamIds.indexOf(t.id) + 1;
      const status: CategoryStrength['status'] =
        rank <= strongCutoff ? 'strength' : rank > weakCutoff ? 'need' : 'neutral';
      if (status === 'strength') strengths.push(cat.key);
      if (status === 'need') needs.push(cat.key);
      categories.push({
        category: cat,
        teamTotal: val,
        leagueAvg: dist.mean,
        rank,
        zScore: Number(z.toFixed(2)),
        status,
      });
    }

    const positionCounts: Record<string, number> = {};
    let totalValue = 0;
    for (const p of t.roster) {
      totalValue += evals.get(p.id)?.compositeScore ?? 50;
      const primary = p.positions[0] || 'UTIL';
      positionCounts[primary] = (positionCounts[primary] || 0) + 1;
    }

    profiles.set(t.id, {
      teamId: t.id,
      totalValue: Math.round(totalValue),
      categories,
      strengths,
      needs,
      positionCounts,
    });
  }

  return profiles;
}

export function findUserMatchup(league: League, userTeamId: string): Matchup | undefined {
  return league.matchups.find((m) => m.teamAId === userTeamId || m.teamBId === userTeamId);
}

/**
 * Identifies close / flippable "Swing Categories" in the user's current H2H Categories matchup.
 */
export function getSwingCategories(league: League, userTeamId: string): SwingCategory[] {
  if (league.format !== 'h2h_categories') return [];
  const matchup = findUserMatchup(league, userTeamId);
  if (!matchup?.categories) return [];

  const userIsA = matchup.teamAId === userTeamId;
  const swings: SwingCategory[] = [];

  for (const mc of matchup.categories) {
    if (!mc.isClose) continue;
    const cat = league.categories.find((c) => c.key === mc.categoryKey);
    const userVal = userIsA ? mc.teamAValue : mc.teamBValue;
    const oppVal = userIsA ? mc.teamBValue : mc.teamAValue;
    const userWins = (userIsA && mc.winner === 'A') || (!userIsA && mc.winner === 'B');
    const status: SwingCategory['status'] =
      mc.winner === 'tie' ? 'tied' : userWins ? 'leading_close' : 'trailing_close';

    swings.push({
      categoryKey: mc.categoryKey,
      label: cat?.label || mc.categoryKey,
      userValue: userVal,
      opponentValue: oppVal,
      status,
      marginText: mc.marginText,
    });
  }

  // Sort trailing/tied first because those are highest-leverage pickups!
  const order = { trailing_close: 0, tied: 1, leading_close: 2 };
  return swings.sort((a, b) => order[a.status] - order[b.status]);
}
