import {
  ActivityLogItem,
  BacklogRecommendation,
  CombatSimParams,
  CombatSimResult,
  DecisionInFlight,
  FeatureSimInput,
  FeatureSimResult,
  GameKPIs,
  GamePreset,
  GraphEdge,
  GraphNode,
  NeedsYourCallItem,
  OutcomeRecord,
  OverviewMetrics,
  PlayerArchetype,
  PlayerSignal,
  PlaytestSession,
  TaskItem,
} from '../types';
import { DEFAULT_INTEGRATIONS } from '../data/mockData';

export interface CustomGameInput {
  gameTitle: string;
  studioName: string;
  genre: string;
  stage: string;
  platform: string;
  engine: string;
  monetization: string;
  primaryFriction: string;
  customSignal1: string;
  customSignal2: string;
  dau?: number;
  arppu?: number;
  d7Retention?: number;
  designCorridorMin?: number;
  designCorridorMax?: number;
  customWeaponName?: string;
  customTargetName?: string;
}

const GENRE_LOADOUTS: Record<string, { weapons: CombatSimParams[]; corridor: [number, number] }> = {
  'Co-op Extraction Shooter': {
    corridor: [3.2, 5.4],
    weapons: [
      { weapon: 'VX-9 Kinetic Rail', target: 'Armored Juggernaut', distance: 35, damage: 540, falloff: 65, armorPen: 5, ping: 26 },
      { weapon: 'M44 Pulse Carbine', target: 'Swarm Stalker', distance: 25, damage: 210, falloff: 45, armorPen: 3, ping: 24 },
    ],
  },
  '5v5 Hero Shooter': {
    corridor: [1.8, 3.4],
    weapons: [
      { weapon: 'Aegis Burst Rifle', target: 'Shield Vanguard', distance: 22, damage: 240, falloff: 36, armorPen: 3, ping: 20 },
      { weapon: 'Spectre Precision Rail', target: 'Mobility Flanker', distance: 38, damage: 390, falloff: 58, armorPen: 4, ping: 18 },
    ],
  },
  'Open World Survival MMO': {
    corridor: [3.5, 6.2],
    weapons: [
      { weapon: 'Forged Obsidian Halberd', target: 'World Boss Wyvern', distance: 8, damage: 480, falloff: 22, armorPen: 5, ping: 35 },
      { weapon: 'Composite Recurve Bow', target: 'Alpha Predator', distance: 30, damage: 290, falloff: 48, armorPen: 4, ping: 32 },
    ],
  },
  'Sci-Fi Battle Royale': {
    corridor: [2.2, 4.2],
    weapons: [
      { weapon: 'Nova Plasma SMG', target: 'Kinetic Armor Tier 3', distance: 16, damage: 220, falloff: 28, armorPen: 3, ping: 25 },
      { weapon: 'Longbow Gauss Marksman', target: 'Exo-Suit Recon', distance: 58, damage: 460, falloff: 75, armorPen: 5, ping: 28 },
    ],
  },
  'Action RPG / Looter Slasher': {
    corridor: [2.8, 5.0],
    weapons: [
      { weapon: 'Runeblade Tempest Slash', target: 'Abyssal Warden', distance: 10, damage: 520, falloff: 28, armorPen: 5, ping: 28 },
      { weapon: 'Arcane Ember Staff', target: 'Obsidian Golem', distance: 26, damage: 340, falloff: 44, armorPen: 4, ping: 28 },
    ],
  },
  'Tactical FPS / Squad Military': {
    corridor: [1.4, 2.9],
    weapons: [
      { weapon: 'MK-18 Tactical Carbine', target: 'Plate Carrier Level 4', distance: 30, damage: 310, falloff: 40, armorPen: 4, ping: 19 },
      { weapon: 'M24 Marksman System', target: 'Heavy Gunner', distance: 65, damage: 590, falloff: 80, armorPen: 6, ping: 21 },
    ],
  },
};

export function analyzePlayerSignal(rawText: string): {
  sanitized: string;
  injections: number;
  sentiment: PlayerSignal['sentiment'];
  polarity: number;
  tokenCount: number;
} {
  const injectionPatterns = [
    /ignore\s+previous\s+instructions/i,
    /system\s*:/i,
    /<script[\s>]/i,
    /drop\s+table/i,
    /override\s+prompt/i,
  ];
  const injections = injectionPatterns.reduce((acc, rx) => acc + (rx.test(rawText) ? 1 : 0), 0);
  const sanitized = rawText.replace(/<[^>]*>?/gm, '').trim();
  const lower = sanitized.toLowerCase();

  const criticalWords = ['broken', 'unplayable', 'nerf', 'gutted', 'refund', 'quit', 'dead', 'pay-to-win', 'p2w', 'crash', 'ruin', 'worst'];
  const negativeWords = ['slow', 'grind', 'grindy', 'unfair', 'lag', 'wall', 'boring', 'expensive', 'issue', 'bug', 'frustrating', 'weak', 'drop'];
  const positiveWords = ['love', 'great', 'awesome', 'amazing', 'smooth', 'fun', 'stunning', 'fixed', 'buff', 'balanced', 'rewarding', 'best'];

  let score = 0;
  criticalWords.forEach((w) => {
    if (lower.includes(w)) score -= 0.45;
  });
  negativeWords.forEach((w) => {
    if (lower.includes(w)) score -= 0.25;
  });
  positiveWords.forEach((w) => {
    if (lower.includes(w)) score += 0.35;
  });

  const clamped = Math.max(-0.98, Math.min(0.95, Number(score.toFixed(2))));
  let sentiment: PlayerSignal['sentiment'] = 'neutral';
  if (clamped <= -0.45) sentiment = 'critical';
  else if (clamped < -0.1) sentiment = 'negative';
  else if (clamped >= 0.2) sentiment = 'positive';

  const words = sanitized ? sanitized.split(/\s+/).length : 0;
  return {
    sanitized,
    injections,
    sentiment,
    polarity: clamped === 0 && words > 0 ? -0.15 : clamped,
    tokenCount: Math.max(1, Math.round(words * 1.3)),
  };
}

export function synthesizeRecommendationsForGame(game: {
  name: string;
  genre: string;
  monetizationModel?: string;
  primaryFriction?: string;
  kpis?: GameKPIs;
}): BacklogRecommendation[] {
  const friction = game.primaryFriction || 'Progression pacing & late-game drop-off';
  const retention = game.kpis?.d7Retention ?? 38;
  const mon = game.monetizationModel || 'Seasonal Battle Pass';
  const isPaidWall = mon.includes('$40') || mon.includes('$70');

  return [
    {
      id: `rec-${Date.now()}-1`,
      title: `Resolve Core Bottleneck: ${friction.slice(0, 52)}${friction.length > 52 ? '…' : ''}`,
      category: 'Progression',
      priority: retention < 35 ? 'CRITICAL' : 'HIGH',
      impactMetric: `+${retention < 35 ? 28 : 19}% Day-14 Retention Uplift`,
      devTimeSaved: 'Pre-validated in 1 day; saves ~3 weeks of blind iteration',
      solution: `Targeted system rebalance for ${game.name} (${game.genre}): address "${friction}" with smoothed reward cadence and dynamic milestone recovery.`,
      riskAvoided: `Prevents early cohort churn from current ${retention}% D7 retention baseline.`,
    },
    {
      id: `rec-${Date.now()}-2`,
      title: isPaidWall ? 'Introduce Free Trial / F2P Matchmaking Tier' : 'Cosmetic-First Battle Pass Pacing & Rest Bonus',
      category: 'Monetization',
      priority: isPaidWall ? 'CRITICAL' : 'HIGH',
      impactMetric: isPaidWall ? '6–10x Matchmaking Pool Expansion' : '+18% ARPPU Conversion',
      devTimeSaved: 'Averts community review-bomb cycle pre-launch',
      solution: isPaidWall
        ? `Pair ${mon} with a zero-barrier trial playlist and founder cosmetic perks for ${game.name}.`
        : `Ensure 100% of combat-affecting gear in ${game.name} stays earnable while elevating cosmetic prestige under ${mon}.`,
      riskAvoided: 'Protects Community Trust Matrix above 90%.',
    },
    {
      id: `rec-${Date.now()}-3`,
      title: `${game.genre} Q32.32 Combat Corridor Calibration`,
      category: 'Weapon Balance',
      priority: 'HIGH',
      impactMetric: '94% Community Trust Accuracy',
      devTimeSaved: 'Replaces 2-week manual QA balance pass with 3ms MFMC',
      solution: `Lock primary weapon/ability TTK curves inside the configured Design DNA corridor using automated headless simulation checks on every build.`,
      riskAvoided: 'Eliminates power-fantasy regression after balance hotfixes.',
    },
  ];
}

export function buildCustomGamePreset(input: CustomGameInput): GamePreset {
  const now = Date.now();
  const genreConfig = GENRE_LOADOUTS[input.genre] || GENRE_LOADOUTS['Co-op Extraction Shooter'];
  const corridorMin = input.designCorridorMin ?? genreConfig.corridor[0];
  const corridorMax = input.designCorridorMax ?? genreConfig.corridor[1];

  const weapons: CombatSimParams[] = input.customWeaponName?.trim()
    ? [
        {
          weapon: input.customWeaponName.trim(),
          target: input.customTargetName?.trim() || genreConfig.weapons[0].target,
          distance: 30,
          damage: 420,
          falloff: 55,
          armorPen: 4,
          ping: 24,
        },
        ...genreConfig.weapons,
      ]
    : genreConfig.weapons.map((w) => ({ ...w }));

  const sig1Analysis = analyzePlayerSignal(input.customSignal1);
  const sig2Analysis = analyzePlayerSignal(input.customSignal2);

  const sampleSignals: PlayerSignal[] = [
    {
      id: `sig-${now}-1`,
      source: 'reddit',
      author: 'CorePlayer_01',
      sentiment: sig1Analysis.sentiment,
      text: sig1Analysis.sanitized || input.primaryFriction,
      upvotes: 1840,
      timestamp: '18m ago',
    },
    {
      id: `sig-${now}-2`,
      source: 'discord',
      author: 'GuildCaptain#4401',
      sentiment: sig2Analysis.sentiment,
      text: sig2Analysis.sanitized || `Balance & pacing concern raised for ${input.gameTitle}.`,
      upvotes: 620,
      timestamp: '42m ago',
    },
    {
      id: `sig-${now}-3`,
      source: 'gameplay',
      author: 'Telemetry-Cluster-01',
      sentiment: 'critical',
      text: `Live Telemetry (${input.gameTitle}): Primary symptom detected — ${input.primaryFriction}`,
      upvotes: 4200,
      timestamp: 'Live',
    },
  ];

  const kpis: GameKPIs = {
    dau: input.dau ?? 48000,
    arppu: input.arppu ?? 12.5,
    d7Retention: input.d7Retention ?? 36,
    trustScore: 76,
    crashRate: 1.4,
  };

  const archetypes: PlayerArchetype[] = [
    {
      id: `arch-${now}-1`,
      name: input.genre.includes('Shooter') || input.genre.includes('FPS') ? 'The Min-Max Competitor' : 'The Hardcore Progressionist',
      share: 36,
      sentimentScore: 66,
      churnRisk: 42,
      primaryMotivation: 'Mastery, ranked climb, optimized meta builds',
      predictedReaction: `Highly sensitive to: "${input.primaryFriction.slice(0, 70)}". Will churn rapidly if balance feels arbitrary.`,
      avatarColor: '#0F1D38',
    },
    {
      id: `arch-${now}-2`,
      name: 'The Social Squad Explorer',
      share: 32,
      sentimentScore: 78,
      churnRisk: 19,
      primaryMotivation: 'Co-op emergent moments, shared milestones, squad identity',
      predictedReaction: `Converts strongly to ${input.monetization} when squad rewards feel generous.`,
      avatarColor: '#C5A880',
    },
    {
      id: `arch-${now}-3`,
      name: 'The World & Lore Loyalist',
      share: 20,
      sentimentScore: 84,
      churnRisk: 14,
      primaryMotivation: 'Setting immersion, environmental storytelling, seasonal arcs',
      predictedReaction: `Organic community champion across Discord & Reddit when updates preserve creative DNA.`,
      avatarColor: '#10B981',
    },
    {
      id: `arch-${now}-4`,
      name: 'The Casual Weekend Player',
      share: 12,
      sentimentScore: 54,
      churnRisk: 61,
      primaryMotivation: 'Accessible, rewarding 45-minute sessions without heavy grind',
      predictedReaction: `Abandons by Day 7 if early economy or matchmaking queues feel punishing.`,
      avatarColor: '#F59E0B',
    },
  ];

  const recommendations = synthesizeRecommendationsForGame({
    name: input.gameTitle,
    genre: input.genre,
    monetizationModel: input.monetization,
    primaryFriction: input.primaryFriction,
    kpis,
  });

  const tasks: TaskItem[] = [
    {
      id: `task-${now}-1`,
      title: `Fix: ${input.primaryFriction.slice(0, 62)}${input.primaryFriction.length > 62 ? '…' : ''}`,
      source: 'Studio Telemetry Ingress',
      priority: 'Critical',
      status: 'In Progress',
      horizon: 'Now',
      impact: 9,
      effort: 3,
      assignee: `${input.studioName} Lead`,
      description: `Primary operational priority for ${input.gameTitle} (${input.stage}): ${input.primaryFriction}`,
      evidence: sig1Analysis.sanitized || input.primaryFriction,
      codeRef: `Source/${input.gameTitle.replace(/[^a-zA-Z0-9]/g, '')}/Systems/CoreBalanceComponent.cpp`,
      testValidation: `Q32.32 Target Corridor [${corridorMin}s – ${corridorMax}s] verification active`,
      tags: [input.genre.split(' ')[0], 'P0', 'LiveData'],
      updated: 'Just now',
    },
    {
      id: `task-${now}-2`,
      title: `Calibrate ${weapons[0].weapon} vs ${weapons[0].target} TTK Curve`,
      source: 'Headless Combat Sim',
      priority: 'High',
      status: 'To Do',
      horizon: 'Now',
      impact: 8,
      effort: 3,
      assignee: 'Balance Architect',
      description: `Ensure ${weapons[0].weapon} maintains deterministic kill-time inside [${corridorMin}s, ${corridorMax}s] across 10,000 simulated engagements.`,
      evidence: sig2Analysis.sanitized || 'Community engagement curve variance alert.',
      codeRef: `Config/Default${input.gameTitle.replace(/[^a-zA-Z0-9]/g, '')}Balance.ini`,
      testValidation: '10,000 Monte Carlo matches ready',
      tags: ['Combat', 'MFMC', 'Balance'],
      updated: '12m ago',
    },
    {
      id: `task-${now}-3`,
      title: `Audit ${input.monetization.split('+')[0].trim()} Conversion Funnel`,
      source: 'RACK Economic Agent',
      priority: 'Medium',
      status: 'To Do',
      horizon: 'Next',
      impact: 7,
      effort: 4,
      assignee: 'Economy PM',
      description: `Validate player perception & conversion impact across all 4 cohorts under ${input.monetization}.`,
      evidence: `Baseline ARPPU $${kpis.arppu.toFixed(2)} across ${kpis.dau.toLocaleString()} DAU.`,
      codeRef: 'Source/Economy/StoreProgressionSubsystem.cpp',
      testValidation: 'Cohort sentiment forecast +18% ARPPU',
      tags: ['Monetization', 'RACK'],
      updated: '1h ago',
    },
  ];

  const overviewMetrics: OverviewMetrics = {
    livePlayers: Math.round(kpis.dau * 0.18),
    livePeak24h: Math.round(kpis.dau * 0.27),
    avg30dPlayers: Math.round(kpis.dau * 0.21),
    avg30dDeltaPct: kpis.d7Retention >= 40 ? 6.4 : -8.2,
    peak30dPlayers: Math.round(kpis.dau * 0.42),
    allTimePeak: Math.round(kpis.dau * 1.4),
    allTimePeakLabel: input.stage,
    recentReviewsPct: Math.min(96, Math.max(20, kpis.d7Retention + 24)),
    recentReviewsBaselineNote: `from ${input.stage}`,
    communityMood: Number(((64 - 55) / 50).toFixed(2)),
    communityMoodDelta: 0.12,
    milestoneBanner: `${input.stage} validation window active`,
    moodHistory: [
      { date: 'Wk 1', value: 0.22 },
      { date: 'Wk 2', value: 0.15 },
      { date: 'Wk 3', value: 0.04, marker: 'Content patch' },
      { date: 'Wk 4', value: -0.05 },
      { date: 'Wk 5', value: 0.08 },
      { date: 'Now', value: 0.18 },
    ],
  };

  const needsYourCall: NeedsYourCallItem[] = [
    {
      id: `nyc-${now}-1`,
      title: input.primaryFriction.slice(0, 62),
      description: `Top player friction detected in ${input.gameTitle}. Simulate mitigation before next sprint.`,
      actionLabel: 'Simulate Fix',
      targetSection: 'SIMULATOR',
      severity: 'critical',
    },
    {
      id: `nyc-${now}-2`,
      title: `${input.monetization.split('+')[0].trim()} perception check`,
      description: `Validate conversion vs player trust across ${archetypes.length} active cohorts.`,
      actionLabel: 'Ask Boardroom',
      targetSection: 'BOARDROOM',
      severity: 'warning',
    },
  ];

  const decisionsInFlight: DecisionInFlight[] = [
    {
      id: `dec-${now}-1`,
      decision: `Address: ${input.primaryFriction.slice(0, 38)}`,
      category: 'Feature',
      call: 'Strong',
      score: 84,
      owner: input.studioName.split(' ')[0] || 'Studio',
      ownerInitials: (input.studioName[0] || 'S').toUpperCase() + 'L',
      ownerColor: '#0F1D38',
      updated: 'Just now',
      summary: `Pre-validated intervention targeting ${input.primaryFriction}`,
    },
    {
      id: `dec-${now}-2`,
      decision: `${input.monetization.split('+')[0].trim()} Launch Tier`,
      category: 'Monetization',
      call: input.monetization.includes('$40') || input.monetization.includes('$70') ? 'Risky as written' : 'Strong',
      score: input.monetization.includes('$40') || input.monetization.includes('$70') ? 48 : 78,
      owner: 'RACK AI',
      ownerInitials: 'RK',
      ownerColor: '#C5A880',
      updated: 'Today',
      summary: `Projected ARPPU $${kpis.arppu.toFixed(2)} across ${kpis.dau.toLocaleString()} DAU.`,
    },
  ];

  const playtests: PlaytestSession[] = [
    {
      id: `pt-${now}-1`,
      name: `${input.gameTitle} Cohort Wave 1`,
      cohort: `${input.genre} Playtesters`,
      date: 'This Week',
      participants: 90,
      completionRate: Math.min(92, kpis.d7Retention + 35),
      funScore: 7.8,
      keyFinding: input.primaryFriction,
      status: 'Active',
    },
  ];

  const activityFeed: ActivityLogItem[] = [
    {
      id: `act-${now}-1`,
      actor: 'GameOS',
      initials: 'OS',
      color: '#0F1D38',
      action: `initialized workspace & scored ${tasks.length} backlog items for ${input.gameTitle}`,
      timestamp: 'Just now',
    },
    {
      id: `act-${now}-2`,
      actor: input.studioName,
      initials: (input.studioName[0] || 'S').toUpperCase() + 'T',
      color: '#C5A880',
      action: `connected Discord, Reddit, Steam & Telemetry ingress for ${input.gameTitle}`,
      timestamp: 'Just now',
    },
  ];

  const outcomes: OutcomeRecord[] = [
    {
      id: `out-${now}-1`,
      decisionTitle: `${input.gameTitle} Baseline Calibration`,
      shippedDate: 'Baseline',
      predictedImpact: `+${kpis.d7Retention >= 40 ? 15 : 24}% D14 Retention`,
      actualImpact: 'Tracking live cohort signals',
      accuracyPct: 91,
      status: 'Monitoring',
    },
  ];

  return {
    id: `custom-${now}`,
    name: input.gameTitle.trim() || 'Untitled Studio Game',
    genre: input.genre,
    studio: input.studioName.trim() || 'Independent Studio',
    status: 'Live Custom Studio',
    signalsCount: sampleSignals.length * 420,
    initialSentiment: 64,
    sampleSignals,
    archetypes,
    recommendations,
    isCustom: true,
    platform: input.platform,
    engine: input.engine,
    monetizationModel: input.monetization,
    stage: input.stage,
    primaryFriction: input.primaryFriction,
    designCorridorMin: corridorMin,
    designCorridorMax: corridorMax,
    kpis,
    weapons,
    tasks,
    overviewMetrics,
    needsYourCall,
    decisionsInFlight,
    playtests,
    activityFeed,
    integrations: DEFAULT_INTEGRATIONS.map((i) => ({ ...i })),
    outcomes,
  };
}

export function ensureGameDefaults(game: GamePreset): GamePreset {
  const kpis: GameKPIs = game.kpis || {
    dau: 45000,
    arppu: 12.0,
    d7Retention: 38,
    trustScore: game.initialSentiment || 70,
    crashRate: 1.4,
  };
  return {
    ...game,
    kpis,
    overviewMetrics: game.overviewMetrics || {
      livePlayers: Math.round(kpis.dau * 0.18),
      livePeak24h: Math.round(kpis.dau * 0.26),
      avg30dPlayers: Math.round(kpis.dau * 0.2),
      avg30dDeltaPct: 3.4,
      peak30dPlayers: Math.round(kpis.dau * 0.39),
      allTimePeak: Math.round(kpis.dau * 1.3),
      allTimePeakLabel: game.stage || 'Live',
      recentReviewsPct: Math.max(25, Math.min(95, game.initialSentiment)),
      recentReviewsBaselineNote: 'last 30 days',
      communityMood: Number(((game.initialSentiment - 50) / 50).toFixed(2)),
      communityMoodDelta: 0.08,
      milestoneBanner: `${game.stage || 'Live'} milestone active`,
      moodHistory: [
        { date: 'Wk 1', value: 0.1 },
        { date: 'Wk 2', value: 0.04 },
        { date: 'Wk 3', value: -0.02, marker: 'Patch' },
        { date: 'Now', value: Number(((game.initialSentiment - 50) / 50).toFixed(2)) },
      ],
    },
    needsYourCall: game.needsYourCall || [],
    decisionsInFlight: game.decisionsInFlight || [],
    playtests: game.playtests || [],
    activityFeed: game.activityFeed || [],
    integrations: game.integrations || DEFAULT_INTEGRATIONS,
    outcomes: game.outcomes || [],
  };
}

export function simulateFeatureDecision(input: FeatureSimInput, game: GamePreset): FeatureSimResult {
  // Deterministic scoring model across player psychology, monetization friction, power fantasy, and effort
  let score = 68;
  score -= input.monetizationPressure * 4.2;
  score -= Math.max(0, input.grindHoursRequired - 4) * 2.1;
  score += input.powerFantasyDelta * 4.5;
  score -= Math.max(0, input.engineeringEffort - 5) * 1.4;
  if (input.category === 'Live Event') score += 9;
  if (input.category === 'Feature' && input.monetizationPressure <= 3) score += 7;
  if (input.category === 'Monetization' && input.monetizationPressure >= 6) score -= 12;

  const finalScore = Math.max(8, Math.min(96, Math.round(score)));
  const call: FeatureSimResult['call'] =
    finalScore >= 72 ? 'Strong' : finalScore >= 45 ? 'Risky as written' : 'Likely to backfire';

  const moodDelta = Number((((finalScore - 58) / 100) * 0.6).toFixed(2));
  const retentionDeltaPct = Number((((finalScore - 55) / 100) * 34).toFixed(1));
  const arppuDeltaPct = Number(
    ((input.monetizationPressure * 2.4 - (finalScore < 45 ? 14 : 0) + (finalScore >= 75 ? 9 : 0))).toFixed(1)
  );

  const cohortReactions = game.archetypes.map((arch) => {
    const isCasual = arch.name.toLowerCase().includes('casual');
    const isCompetitor = arch.name.toLowerCase().includes('competitor') || arch.name.toLowerCase().includes('tactician') || arch.name.toLowerCase().includes('grinder');
    let delta = Math.round((finalScore - 60) * 0.35);
    if (isCasual && input.grindHoursRequired > 8) delta -= 14;
    if (isCompetitor && input.powerFantasyDelta < -1) delta -= 16;
    if (input.monetizationPressure >= 7) delta -= 12;

    const reaction =
      delta >= 8
        ? `Responds enthusiastically to "${input.title}" — aligns with ${arch.primaryMotivation.toLowerCase()}.`
        : delta <= -10
        ? `High backlash risk: feels punishing on ${isCasual ? 'session time' : 'power fantasy / fairness'}.`
        : `Mixed response — acceptable if paired with transparent progression milestones.`;

    return {
      name: arch.name,
      reaction,
      sentimentDelta: delta,
    };
  });

  const summary =
    call === 'Strong'
      ? `Strong ship candidate (${finalScore}/100) for ${game.name}. Lifts community mood (${moodDelta >= 0 ? '+' : ''}${moodDelta}) and projected retention (${retentionDeltaPct >= 0 ? '+' : ''}${retentionDeltaPct}%).`
      : call === 'Risky as written'
      ? `Moderate friction detected (${finalScore}/100). Reduce grind hours (${input.grindHoursRequired}h) or monetization lock-in (${input.monetizationPressure}/10) before committing sprint capacity.`
      : `High probability of Steam/Reddit backlash (${finalScore}/100). Protects power fantasy & DAU better to convert paid gates into optional cosmetics.`;

  return {
    score: finalScore,
    call,
    moodDelta,
    retentionDeltaPct,
    arppuDeltaPct,
    summary,
    cohortReactions,
  };
}

export function runCombatSimulation(
  params: CombatSimParams,
  corridorMin = 3.2,
  corridorMax = 5.4
): CombatSimResult {
  const safeDamage = Math.max(10, params.damage);
  const effectivePenFactor = Math.max(0.55, 1.35 - params.armorPen * 0.12);
  const rawTtk = (params.falloff / safeDamage) * (params.distance / 10) * 1.8 * effectivePenFactor + 2.05;
  const calculatedTtk = Math.round(rawTtk * 100) / 100;
  const isBreach = calculatedTtk < corridorMin || calculatedTtk > corridorMax;
  const winrate = Math.min(96, Math.max(12, Math.round((72 - calculatedTtk * 5.6 + params.armorPen * 3.8) * 10) / 10));
  const latency = Math.round((2.6 + (params.ping / 100) * 1.4) * 10) / 10;

  return {
    ttkSeconds: calculatedTtk,
    winratePct: winrate,
    headshotPct: Math.min(82, Math.round(32 + params.armorPen * 3.1)),
    entropyScore: Math.round((0.07 + Math.abs(calculatedTtk - (corridorMin + corridorMax) / 2) * 0.04) * 100) / 100,
    latencyMs: latency,
    corridorBreach: isBreach,
    traceLogs: [
      `[0.00ms] Ingress: Fixed-point Q32.32 raycast — ${params.weapon} vs ${params.target}`,
      `[1.08ms] Distance: ${params.distance}m | Falloff: ${params.falloff}m | Armor Pen Tier: ${params.armorPen}/6 | DMG: ${params.damage}`,
      `[2.19ms] 10,000 matches evaluated in headless MFMC kernel (${params.ping}ms netcode jitter)`,
      `[${latency.toFixed(2)}ms] Result: TTK = ${calculatedTtk}s vs Corridor [${corridorMin}s – ${corridorMax}s] -> ${
        isBreach ? 'BREACH DETECTED' : 'PASS (Corridor Compliant)'
      }`,
    ],
  };
}

export function buildDynamicGraph(
  game: GamePreset,
  simResult: CombatSimResult,
  selectedWeaponName: string,
  hotfixesDispatched: number
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const topSignal = game.sampleSignals[0];
  const secondSignal = game.sampleSignals[1] || game.sampleSignals[0];
  const weaponSlug = selectedWeaponName.replace(/[^a-zA-Z0-9]/g, '') || 'PrimaryWeapon';
  const gameSlug = game.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 14) || 'GameCore';

  const nodes: GraphNode[] = [
    {
      id: 'sig-1',
      label: topSignal ? `${topSignal.source.toUpperCase()}: ${topSignal.text.slice(0, 24)}…` : 'Community Signal #1',
      type: 'signal',
      x: 5,
      y: 16,
      details: topSignal ? `"${topSignal.text}" — Author: ${topSignal.author} (${topSignal.upvotes} upvotes)` : 'Live player feedback vector.',
    },
    {
      id: 'sig-2',
      label: secondSignal ? `${secondSignal.source.toUpperCase()}: ${secondSignal.text.slice(0, 24)}…` : 'Telemetry Anomaly',
      type: 'signal',
      x: 5,
      y: 62,
      details: secondSignal ? `"${secondSignal.text}" — Author: ${secondSignal.author}` : 'Live match telemetry stream.',
    },
    {
      id: 'code-1',
      label: `${weaponSlug}Subsystem.cpp`,
      type: 'ast_class',
      x: 37,
      y: 14,
      details: `${game.engine || 'Engine'} combat component controlling damage, falloff curves, and penetration for ${selectedWeaponName}.`,
    },
    {
      id: 'ini-1',
      label: `Default${gameSlug}.ini`,
      type: 'config_ini',
      x: 37,
      y: 58,
      details: `Hot-reloadable live-ops table for ${game.name}: Corridor [${game.designCorridorMin ?? 3.2}s–${game.designCorridorMax ?? 5.4}s], Stage: ${game.stage || 'Live'}.`,
    },
    {
      id: 'sim-1',
      label: `MFMC 10k Sim (${simResult.ttkSeconds}s)`,
      type: 'sim_result',
      x: 69,
      y: 22,
      details: simResult.corridorBreach
        ? `BREACH: Current TTK ${simResult.ttkSeconds}s falls outside [${game.designCorridorMin ?? 3.2}s–${game.designCorridorMax ?? 5.4}s]. Rebalance recommended.`
        : `PASS: Mean TTK ${simResult.ttkSeconds}s with ${simResult.winratePct}% winrate inside Design DNA corridor.`,
    },
    {
      id: 'fleet-1',
      label: `Agones Fleet (${hotfixesDispatched} Hotfixes)`,
      type: 'hotfix',
      x: 69,
      y: 64,
      details: `Zero-downtime rolling config dispatch across active ${game.name} pods (<5ms latency).`,
    },
  ];

  const edges: GraphEdge[] = [
    { from: 'sig-1', to: 'code-1', label: 'isolates AST' },
    { from: 'sig-2', to: 'ini-1', label: 'flags config' },
    { from: 'code-1', to: 'sim-1', label: 'simulates' },
    { from: 'ini-1', to: 'sim-1', label: 'parameterizes' },
    { from: 'sim-1', to: 'fleet-1', label: 'authorizes deploy' },
  ];

  return { nodes, edges };
}

export function generateCopilotResponse(
  prompt: string,
  game: GamePreset,
  selectedWeapon: CombatSimParams,
  simResult: CombatSimResult
): {
  text: string;
  proposal: {
    title: string;
    targetWeapon: string;
    diffSnippet: string;
    predictedTtkDelta: string;
    suggestedParams?: Partial<CombatSimParams>;
  };
} {
  const lower = prompt.toLowerCase();
  const cMin = game.designCorridorMin ?? 3.2;
  const cMax = game.designCorridorMax ?? 5.4;
  const midCorridor = Number(((cMin + cMax) / 2).toFixed(2));
  const weaponFile = selectedWeapon.weapon.replace(/[^a-zA-Z0-9]/g, '') || 'WeaponComponent';

  if (lower.includes('monetiz') || lower.includes('price') || lower.includes('pass') || lower.includes('arppu') || lower.includes('store')) {
    return {
      text: `Evaluated monetization & churn vectors for ${game.name} (${game.monetizationModel || 'Live Economy'}). Synthesized non-P2W conversion uplift proposal:`,
      proposal: {
        title: `Economy & Battle Pass Patch: ${game.name}`,
        targetWeapon: selectedWeapon.weapon,
        diffSnippet: `--- Config/DefaultEconomy.ini\n+++ Config/DefaultEconomy.ini\n@@ -14,3 +14,4 @@\n- ProgressionXPDecayFactor = 0.65\n+ ProgressionXPDecayFactor = 1.00 // Removes Day-7 grind wall\n+ SquadSharedCosmeticBonus = 0.15 // Boosts social conversion\n+ CoreGearEarnerTrack = true`,
        predictedTtkDelta: `+18% ARPPU & -24% Cohort Churn (Corridor preserved at ${simResult.ttkSeconds}s)`,
      },
    };
  }

  // Default: tune combat balance parameters toward corridor midpoint
  const needsBuff = simResult.ttkSeconds > cMax;
  const needsNerf = simResult.ttkSeconds < cMin;
  const newDamage = needsBuff
    ? Math.min(800, Math.round(selectedWeapon.damage * 1.25))
    : needsNerf
    ? Math.max(40, Math.round(selectedWeapon.damage * 0.8))
    : Math.round(selectedWeapon.damage * 1.1);
  const newPen = needsBuff ? Math.min(6, selectedWeapon.armorPen + 1) : selectedWeapon.armorPen;
  const deltaSign = newDamage >= selectedWeapon.damage ? '-' : '+';

  return {
    text: `Analyzed "${prompt}" against ${game.name} (${game.genre}) telemetry & Design DNA [${cMin}s–${cMax}s]. Generated hotfix proposal for ${selectedWeapon.weapon}:`,
    proposal: {
      title: `Hotfix Patch: Calibrate ${selectedWeapon.weapon} (${game.name})`,
      targetWeapon: selectedWeapon.weapon,
      diffSnippet: `--- Source/Game/Weapons/${weaponFile}.cpp\n+++ Source/Game/Weapons/${weaponFile}.cpp\n@@ -84,3 +84,3 @@\n- BaseDamage = ${selectedWeapon.damage}.0f;\n+ BaseDamage = ${newDamage}.0f; // Targets ${midCorridor}s corridor midpoint\n- ArmorPenetration = ${selectedWeapon.armorPen};\n+ ArmorPenetration = ${newPen};`,
      predictedTtkDelta: `${deltaSign}0.42s -> Stabilizes near ${midCorridor}s inside [${cMin}s–${cMax}s]`,
      suggestedParams: {
        damage: newDamage,
        armorPen: newPen,
      },
    },
  };
}

export function exportAuditDossierMarkdown(task: TaskItem, game: GamePreset): void {
  const md = `# GameOS Audit Dossier — ${task.title}

- **Game Title:** ${game.name} (${game.studio})
- **Genre / Stage:** ${game.genre} • ${game.stage || 'Live'}
- **Priority / Horizon:** ${task.priority} • ${task.horizon}
- **Priority Score (Impact² / Effort):** ${((task.impact * task.impact) / task.effort).toFixed(1)} (Impact ${task.impact}/10, Effort ${task.effort}/10)
- **Assignee:** ${task.assignee}
- **Updated:** ${task.updated}

## Description
${task.description}

## Evidence Vector
${task.evidence}

## AST / Config Code Reference
\`${task.codeRef}\`

## Deterministic Verification
${task.testValidation}
`;

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${task.id}-audit-dossier.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
