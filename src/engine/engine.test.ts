import { describe, expect, it } from 'vitest';
import { DEMO_LEAGUES } from '../data/demoLeagues';
import { evaluateAllTeams, evaluateLeaguePlayers, getSwingCategories } from './scoring';
import { getWaiverRecommendations } from './waivers';
import { evaluateKeepers, recommendOptimalKeeperIds } from './keepers';
import { analyzeTrade, findTradeSuggestions } from './trades';

describe('RosterIQ Analytics Engine', () => {
  const mlbLeague = DEMO_LEAGUES[0];
  const mlbUserTeam = mlbLeague.teams.find((t) => t.isUser)!;

  const nflLeague = DEMO_LEAGUES[1];
  const nflUserTeam = nflLeague.teams.find((t) => t.isUser)!;

  it('evaluates MLB H2H Categories players with valid z-scores and tiers', () => {
    const evals = evaluateLeaguePlayers(mlbLeague);
    expect(evals.size).toBeGreaterThan(30);
    const judge = evals.get('mlb-p-3');
    const skenes = evals.get('mlb-p-14');
    const gorman = evals.get('mlb-p-11');
    expect(judge).toBeDefined();
    expect(skenes).toBeDefined();
    expect(gorman).toBeDefined();
    expect(judge!.compositeScore).toBeGreaterThan(gorman!.compositeScore);
    expect(skenes!.compositeScore).toBeGreaterThan(75);
  });

  it('computes team strengths, needs, and live swing categories for MLB H2H', () => {
    const profiles = evaluateAllTeams(mlbLeague);
    const userProfile = profiles.get(mlbUserTeam.id);
    expect(userProfile).toBeDefined();
    expect(userProfile!.categories.length).toBe(12);

    const swings = getSwingCategories(mlbLeague, mlbUserTeam.id);
    expect(swings.length).toBeGreaterThan(0);
    expect(swings.some((s) => s.status === 'trailing_close')).toBe(true);
  });

  it('recommends MLB free agents targeting swing categories & pairs drop candidates', () => {
    const recs = getWaiverRecommendations(mlbLeague, mlbUserTeam);
    expect(recs.length).toBe(mlbLeague.freeAgents.length);
    // Top recommendations should include high-impact relievers / 2-start SP / speedsters
    expect(recs[0].pickupScore).toBeGreaterThanOrEqual(75);
    expect(recs[0].suggestedDrop).toBeDefined();
    expect(recs[0].reasons.length).toBeGreaterThan(0);
  });

  it('calculates keeper surplus, detects round conflicts, and optimizes keepers', () => {
    const rules = mlbLeague.keeperRules;
    const plan = evaluateKeepers(mlbLeague, mlbUserTeam, rules, {
      'mlb-p-1': { selected: true }, // Elly Rd 9 -> Rd 8
      'mlb-p-14': { selected: true }, // Skenes Rd 13 -> Rd 12
      'mlb-p-12': { selected: true, draftRound: 9 }, // Intentional Rd 8 conflict!
    });

    expect(plan.roundConflicts.length).toBe(1);
    expect(plan.roundConflicts[0].round).toBe(8);

    const optimalIds = recommendOptimalKeeperIds(plan.evaluations, rules);
    expect(optimalIds.length).toBe(rules.maxKeepers);
    // High-surplus young stars like Skenes, Elly, Chourio, Crochet should be in optimal set
    expect(optimalIds).toContain('mlb-p-14');
    expect(optimalIds).toContain('mlb-p-1');
  });

  it('analyzes MLB trades with category deltas and generates league-wide trade suggestions', () => {
    const partner = mlbLeague.teams.find((t) => t.id === 'mlb-t-2')!;
    const analysis = analyzeTrade(
      mlbLeague,
      mlbUserTeam,
      partner,
      ['mlb-p-7'], // Matt Olson (HR/RBI)
      ['mlb-o2-6'], // Emmanuel Clase (SV/ERA/WHIP)
      { keeperRules: mlbLeague.keeperRules }
    );

    expect(analysis.userCategoryDeltas.length).toBe(12);
    const svDelta = analysis.userCategoryDeltas.find((d) => d.category.key === 'SV');
    expect(svDelta?.improved).toBe(true);
    expect(analysis.pitchText).toContain(partner.manager);

    const suggestions = findTradeSuggestions(mlbLeague, mlbUserTeam, mlbLeague.keeperRules);
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions[0].fitScore).toBeGreaterThan(50);
  });

  it('evaluates NFL H2H PPR Points league waivers and trades', () => {
    const evals = evaluateLeaguePlayers(nflLeague);
    const bijan = evals.get('nfl-p-2');
    const warren = evals.get('nfl-p-11');
    expect(bijan!.compositeScore).toBeGreaterThan(warren!.compositeScore);

    const recs = getWaiverRecommendations(nflLeague, nflUserTeam);
    expect(recs.length).toBe(nflLeague.freeAgents.length);
    expect(recs[0].suggestedDrop).toBeDefined();

    const suggestions = findTradeSuggestions(nflLeague, nflUserTeam, nflLeague.keeperRules);
    expect(suggestions.length).toBeGreaterThan(0);
  });
});
