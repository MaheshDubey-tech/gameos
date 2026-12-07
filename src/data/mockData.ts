import {
  GamePreset,
  TaskItem,
  GraphNode,
  GraphEdge,
  CombatSimParams,
  IntegrationConfig,
} from '../types';

export const DEFAULT_INTEGRATIONS: IntegrationConfig[] = [
  { id: 'int-reddit', name: 'Reddit Community Stream', category: 'Signals', connected: true, details: 'Ingesting r/Helldivers & r/gaming sentiment threads', lastSync: '2m ago' },
  { id: 'int-steam', name: 'SteamCharts & Reviews API', category: 'Signals', connected: true, details: 'Live CCU concurrency + verified review sentiment', lastSync: '5m ago' },
  { id: 'int-discord', name: 'Discord Guild Webhook', category: 'Signals', connected: true, details: '#feedback, #balance, and #bug-reports channels', lastSync: '1m ago' },
  { id: 'int-telemetry', name: 'Unreal / Engine Telemetry', category: 'Telemetry', connected: true, details: 'Match abandonment, crash vectors, economy sinks', lastSync: 'Live' },
  { id: 'int-jira', name: 'Jira / Linear Sync', category: 'PM & Code', connected: true, details: 'Two-way ticket push from 10×10 Backlog Radar', lastSync: '12m ago' },
  { id: 'int-agones', name: 'Agones Fleet Controller', category: 'Infrastructure', connected: true, details: 'Zero-downtime live-ops config & hotfix rollout', lastSync: 'Live' },
];

export const INITIAL_TASKS: TaskItem[] = [
  {
    id: "task-1",
    title: "Beacons for ordnance impact zones",
    source: "Player Feedback (Reddit)",
    category: "Mechanics",
    priority: "Critical",
    status: "In Progress",
    horizon: "Now",
    impact: 9,
    effort: 3,
    assignee: "Studio Lead",
    description: "Light and sound beams that clearly telegraph where high-yield orbital strikes will land, cutting friendly-fire frustration while keeping chaotic spectacle intact.",
    evidence: "Reddit thread #842 (4.2k upvotes): 'Squad wipes from un-telegraphed eagle clusters ruin extraction runs.'",
    codeRef: "Source/Game/Ordnance/OrbitalStrikeTelegraph.cpp:L142",
    testValidation: "Playtest Wave 2: -41% accidental teamkills, +18% mission completion",
    tags: ["Mechanics", "UX", "P0"],
    updated: "2h ago"
  },
  {
    id: "task-2",
    title: "Massive nests with premium rewards",
    source: "RACK Feature Synthesizer",
    category: "Mechanics",
    priority: "Critical",
    status: "To Do",
    horizon: "Now",
    impact: 18,
    effort: 5,
    assignee: "Mahesh (Systems Architect)",
    description: "High-risk optional megastructures that drop rare samples and currency, giving veteran squads an endgame objective beyond medal caps.",
    evidence: "Playtest cohort + Discord veterans asking for high-stakes optional objectives.",
    codeRef: "Source/Game/World/MegaNestEncounter.cpp",
    testValidation: "Simulated +24% session length in veteran squads",
    tags: ["Mechanics", "Endgame", "Rewards"],
    updated: "4h ago"
  },
  {
    id: "task-3",
    title: "Full ammo on resupply",
    source: "Steam Community",
    category: "Mechanics",
    priority: "High",
    status: "In Progress",
    horizon: "Now",
    impact: 9,
    effort: 4,
    assignee: "Taha (Physics Lead)",
    description: "An empty gun gets a full reload and full reserves from resupply pods, restoring power fantasy without trivializing ammo economy.",
    evidence: "Steam review cluster criticizing awkward half-empty support weapon reloads.",
    codeRef: "Source/Game/Weapons/AmmoEconomyComponent.cpp:L88",
    testValidation: "RACK Sim: +14% satisfaction score across Support mains",
    tags: ["Mechanics", "Economy", "PowerFantasy"],
    updated: "1d ago"
  },
  {
    id: "task-4",
    title: "Glowing supply boxes",
    source: "UX & Telemetry",
    category: "Mechanics",
    priority: "High",
    status: "To Do",
    horizon: "Next",
    impact: 9,
    effort: 4,
    assignee: "Riya (Product Lead)",
    description: "Easier to spot in night/fog chaos with extra packs for coordinated 4-player squads.",
    evidence: "Telemetry shows 27% of dropped supply crates go unlooted during storm weather.",
    codeRef: "Content/Props/SupplyBox_Emissive.uasset",
    testValidation: "Playtest visibility uplift: +62% pickup rate",
    tags: ["Mechanics", "Visibility"],
    updated: "1d ago"
  },
  {
    id: "task-5",
    title: "Ribbon rack for campaign service",
    source: "Live Ops Strategy",
    category: "Live service",
    priority: "High",
    status: "Completed",
    horizon: "Next",
    impact: 9,
    effort: 5,
    assignee: "Live Ops Team",
    description: "Prestige ribbons on player banners showing which major galactic campaigns a player fought in — zero pay-to-win, high retention prestige.",
    evidence: "High demand from lore patriots & medal-capped veterans for non-currency progression.",
    codeRef: "Source/Game/Profile/CampaignRibbonService.cpp",
    testValidation: "Cohort retention uplift +19% among 100h+ players",
    tags: ["Live service", "Retention", "Prestige"],
    updated: "Verified"
  },
  {
    id: "task-6",
    title: "Squad stims and ammo at a glance",
    source: "Discord Community",
    category: "Mechanics",
    priority: "Medium",
    status: "To Do",
    horizon: "Later",
    impact: 9,
    effort: 5,
    assignee: "UI Engineering",
    description: "Display teammates' remaining stims and ammo as segmented HUD icons to boost silent co-op coordination.",
    evidence: "Top-voted QOL request in #feedback (1.9k reactions).",
    codeRef: "Source/Game/UI/SquadStatusHUDWidget.cpp",
    testValidation: "Squad survivability +11% in random matchmaking",
    tags: ["Mechanics", "HUD", "Co-op"],
    updated: "2d ago"
  }
];

export const WEAPON_PRESETS: { [key: string]: CombatSimParams } = {
  "RS-422 Railgun": {
    weapon: "RS-422 Railgun",
    target: "Bile Titan",
    distance: 35,
    damage: 600,
    falloff: 65,
    armorPen: 6,
    ping: 28
  },
  "AC-8 Autocannon": {
    weapon: "AC-8 Autocannon",
    target: "Automaton Hulk",
    distance: 45,
    damage: 260,
    falloff: 80,
    armorPen: 4,
    ping: 32
  },
  "SG-225 Breaker": {
    weapon: "SG-225 Breaker",
    target: "Charger",
    distance: 12,
    damage: 330,
    falloff: 20,
    armorPen: 2,
    ping: 24
  },
  "AR-23 Liberator": {
    weapon: "AR-23 Liberator",
    target: "Devastator",
    distance: 25,
    damage: 60,
    falloff: 40,
    armorPen: 2,
    ping: 30
  }
};

export const INITIAL_GRAPH_NODES: GraphNode[] = [
  { id: "sig-1", label: "Reddit: Railgun Nerf Backlash", type: "signal", x: 60, y: 80, details: "Community thread with 4.8k comments protesting armor damage reduction." },
  { id: "sig-2", label: "Steam: Bile Titan Impasse", type: "signal", x: 60, y: 190, details: "Reviews reporting inability to kill Bile Titans without coordinated stratagems." },
  { id: "code-1", label: "BaseWeapon.h", type: "ast_class", x: 260, y: 60, details: "Core weapon base class defining penetration tiers and damage falloff curves." },
  { id: "code-2", label: "ArmorPenetrationComponent.cpp", type: "ast_class", x: 260, y: 160, details: "Deterministic calculation for deflection angles and heavy armor resistance." },
  { id: "ini-1", label: "DefaultGame.ini [CombatSettings]", type: "config_ini", x: 260, y: 260, details: "Live-configurable weapon balance constants and falloff multipliers." },
  { id: "sim-1", label: "10k Match Q32.32 Sim", type: "sim_result", x: 470, y: 110, details: "Headless Monte Carlo simulation: TTK stabilized at 4.2s (Design DNA Corridor compliant)." },
  { id: "fleet-1", label: "Agones Fleet Hotfix <5ms", type: "hotfix", x: 470, y: 230, details: "Live zero-downtime hotfix dispatched to 1,250 pods with zero server restart." }
];

export const INITIAL_GRAPH_EDGES: GraphEdge[] = [
  { from: "sig-1", to: "code-2", label: "maps to" },
  { from: "sig-2", to: "code-1", label: "maps to" },
  { from: "code-1", to: "ini-1", label: "configured by" },
  { from: "code-2", to: "sim-1", label: "verified in" },
  { from: "ini-1", to: "sim-1", label: "input into" },
  { from: "sim-1", to: "fleet-1", label: "deployed via" }
];

export const GAME_PRESETS: GamePreset[] = [
  {
    id: 'helldivers2',
    name: 'Helldivers II: Pelican & Warbond Drop',
    genre: 'Co-op Extraction Shooter',
    studio: 'Arrowhead Game Studios',
    status: 'Case Study Validated',
    signalsCount: 14250,
    initialSentiment: 68,
    platform: 'PC Steam / PS5',
    engine: 'Autodesk Stingray (Custom)',
    monetizationModel: 'Paid ($40) + Optional Warbond Passes',
    stage: 'Live-Ops Active (Post-Launch)',
    primaryFriction: 'Heavy weapon armor-penetration nerfs & late-match extraction abandonment spikes.',
    designCorridorMin: 3.2,
    designCorridorMax: 5.4,
    kpis: {
      dau: 245000,
      arppu: 14.8,
      d7Retention: 58,
      trustScore: 94,
      crashRate: 1.2
    },
    weapons: Object.values(WEAPON_PRESETS),
    tasks: INITIAL_TASKS,
    overviewMetrics: {
      livePlayers: 32076,
      livePeak24h: 49488,
      avg30dPlayers: 40808,
      avg30dDeltaPct: -9.6,
      peak30dPlayers: 92006,
      allTimePeak: 458208,
      allTimePeakLabel: 'February 2024',
      recentReviewsPct: 61,
      recentReviewsBaselineNote: 'up from 37% in May',
      communityMood: -0.12,
      communityMoodDelta: 0.21,
      milestoneBanner: 'Skyfall wave 2 wraps in 9 days',
      moodHistory: [
        { date: 'Aug 24', value: 0.14 },
        { date: 'Aug 31', value: 0.08 },
        { date: 'Sep 7', value: -0.02, marker: 'Balance patch' },
        { date: 'Sep 14', value: -0.14 },
        { date: 'Sep 21', value: -0.18 },
        { date: 'Sep 28', value: -0.11 },
        { date: 'Oct 5', value: -0.10 },
        { date: 'Oct 12', value: -0.12 },
      ],
    },
    needsYourCall: [
      {
        id: 'nyc-1',
        title: 'Balance is the loudest topic again',
        description: '"Nerf" is in one of every nine posts on the subreddit this week. Veterans are leading it.',
        actionLabel: 'Open in Signals',
        targetSection: 'SIGNALS',
        severity: 'critical',
      },
      {
        id: 'nyc-2',
        title: 'Medal-cap posts up four weeks running',
        description: 'Capped veterans say there is nothing left to spend medals on after completing Warbonds.',
        actionLabel: 'Simulate a medal sink',
        targetSection: 'SIMULATOR',
        severity: 'warning',
      },
      {
        id: 'nyc-3',
        title: 'Exosuit paid Warbond backlash risk',
        description: 'Cohort simulation flags 31/100 score if heavy traversal hardware is locked behind premium currency.',
        actionLabel: 'Review in Boardroom',
        targetSection: 'BOARDROOM',
        severity: 'warning',
      },
    ],
    decisionsInFlight: [
      {
        id: 'dec-1',
        decision: 'Railgun nerf',
        category: 'Balance',
        call: 'Likely to backfire',
        score: 23,
        owner: 'Rohan Deshmukh',
        ownerInitials: 'RD',
        ownerColor: '#0F766E',
        updated: '2h ago',
        summary: 'Reducing armor pen violates co-op power fantasy against heavy elites and triggers veteran churn.',
      },
      {
        id: 'dec-2',
        decision: 'Exosuit in a paid Warbond',
        category: 'Monetization',
        call: 'Likely to backfire',
        score: 31,
        owner: 'Sanika Sawant',
        ownerInitials: 'SS',
        ownerColor: '#1D4ED8',
        updated: 'Yesterday',
        summary: 'Gameplay-defining mech locked behind premium tier triggers P2W backlash on Steam & Reddit.',
      },
      {
        id: 'dec-3',
        decision: 'Project Skyfall event',
        category: 'Live Event',
        call: 'Strong',
        score: 86,
        owner: 'Riya Sharma',
        ownerInitials: 'RS',
        ownerColor: '#C5A880',
        updated: 'Yesterday',
        summary: 'Dynamic orbital extraction surge lifts squad DAU and session completion across all 4 player cohorts.',
      },
      {
        id: 'dec-4',
        decision: 'Medal cap sink (Squad Boosts)',
        category: 'Economy',
        call: 'Risky as written',
        score: 46,
        owner: 'Rohan Gunjar',
        ownerInitials: 'RG',
        ownerColor: '#0F1D38',
        updated: '3h ago',
        summary: 'Good veteran sink idea, but pricing needs tuning so casual weekend players do not feel locked out.',
      },
      {
        id: 'dec-5',
        decision: 'Preventable bug breaches',
        category: 'Feature',
        call: 'Strong',
        score: 79,
        owner: 'Rohan Deshmukh',
        ownerInitials: 'RD',
        ownerColor: '#0F766E',
        updated: 'Last week',
        summary: 'Telegraphed breach cues increase tactical counterplay and reduce frustration deaths by 28%.',
      },
    ],
    playtests: [
      {
        id: 'pt-1',
        name: 'Skyfall Wave 2 — Session 3',
        cohort: 'BITS Goa & Veteran Mixed Cohort',
        date: 'Yesterday',
        participants: 140,
        completionRate: 88,
        funScore: 8.6,
        keyFinding: 'Ordnance impact beacons reduced accidental squad wipes by 41% without lowering intensity.',
        status: 'Active',
      },
      {
        id: 'pt-2',
        name: 'Medal Sink Economy Stress Test',
        cohort: '100h+ Maxed Veterans',
        date: '3 days ago',
        participants: 85,
        completionRate: 74,
        funScore: 7.1,
        keyFinding: 'Veterans loved donating overflow medals to Planetary Liberation buffs, but cap of 250 still felt tight.',
        status: 'Completed',
      },
      {
        id: 'pt-3',
        name: 'Mega-Nest Endgame Prototype',
        cohort: 'Co-op Tactical 4-Stacks',
        date: 'Next Tuesday',
        participants: 120,
        completionRate: 0,
        funScore: 0,
        keyFinding: 'Testing multi-stage hive destruction & rare sample payout curve.',
        status: 'Scheduled',
      },
    ],
    activityFeed: [
      { id: 'act-1', actor: 'GameOS', initials: 'OS', color: '#0F1D38', action: 'read 6,912 new posts from r/Helldivers and Steam overnight', timestamp: '2h ago' },
      { id: 'act-2', actor: 'Rohan Gunjar', initials: 'RG', color: '#10B981', action: 're-ran the medal-cap simulation with October data', timestamp: '3h ago' },
      { id: 'act-3', actor: 'Sanika Sawant', initials: 'SS', color: '#2563EB', action: 'asked the Boardroom about exosuits in paid Warbonds', timestamp: 'Yesterday' },
      { id: 'act-4', actor: 'BITS Goa Cohort', initials: 'BG', color: '#0F766E', action: 'finished Skyfall wave 2, session 3 playtest', timestamp: 'Yesterday' },
      { id: 'act-5', actor: 'GameOS', initials: 'OS', color: '#C5A880', action: 're-scored 52 backlog ideas against this month\'s signals', timestamp: 'Mon' },
    ],
    integrations: DEFAULT_INTEGRATIONS,
    outcomes: [
      { id: 'out-1', decisionTitle: 'Dynamic Pelican Extraction Surge', shippedDate: 'Last Month', predictedImpact: '+25% Session Retention', actualImpact: '+30% DAU & +25m session length', accuracyPct: 94, status: 'Validated Win' },
      { id: 'out-2', decisionTitle: '15-Piece Extended Warbond Pacing', shippedDate: '3 Weeks Ago', predictedImpact: '+15–20% ARPPU', actualImpact: '+18.4% ARPPU with 0 review-bomb', accuracyPct: 92, status: 'Validated Win' },
      { id: 'out-3', decisionTitle: 'Armor Penetration Restore Hotfix', shippedDate: '5 Days Ago', predictedImpact: '+0.21 Community Mood', actualImpact: 'Steam recent reviews rose 37% -> 61%', accuracyPct: 95, status: 'Validated Win' },
    ],
    sampleSignals: [
      {
        id: 'sig-1',
        source: 'reddit',
        author: 'u/DemocracyBringer',
        sentiment: 'critical',
        text: 'The weapon nerf in the new patch breaks implicit promise of co-op power fantasy. Fix the armor pen!',
        upvotes: 4210,
        timestamp: '14m ago'
      },
      {
        id: 'sig-2',
        source: 'discord',
        author: 'VanguardCadet#8812',
        sentiment: 'negative',
        text: 'Pelican extraction timing feels unfair when bile titans spawn directly on landing pad without warning.',
        upvotes: 890,
        timestamp: '32m ago'
      },
      {
        id: 'sig-3',
        source: 'steam',
        author: 'FreedomFighter99',
        sentiment: 'positive',
        text: 'The new environmental hazard fire effects look stunning, but Warbond progression is starting to feel grindy.',
        upvotes: 1540,
        timestamp: '1h ago'
      },
      {
        id: 'sig-4',
        source: 'gameplay',
        author: 'Telemetry-Cluster-EU',
        sentiment: 'critical',
        text: 'Telemetry anomaly: 34% early match abandonment when extraction beacon timer exceeds 3 minutes under swarm conditions.',
        upvotes: 9999,
        timestamp: 'Live'
      }
    ],
    archetypes: [
      {
        id: 'arch-1',
        name: 'The Tactician Grinder',
        share: 38,
        sentimentScore: 74,
        churnRisk: 18,
        primaryMotivation: 'Optimized weapon synergy & milestone unlock speed',
        predictedReaction: 'High conversion to optional Platinum Warbond fast-tracks if rewards feel earned rather than pay-to-win.',
        avatarColor: '#0F1D38'
      },
      {
        id: 'arch-2',
        name: 'The Co-op Socialite',
        share: 34,
        sentimentScore: 82,
        churnRisk: 12,
        primaryMotivation: 'Hilarious emergent chaos with friends & squad survivability',
        predictedReaction: 'Extended session length (+24%) during dynamic Pelican event drops with shared squad cosmetics.',
        avatarColor: '#C5A880'
      },
      {
        id: 'arch-3',
        name: 'The Lore & Galactic War Patriot',
        share: 18,
        sentimentScore: 91,
        churnRisk: 8,
        primaryMotivation: 'Major Order community progression & galactic map shifts',
        predictedReaction: 'Massive organic advocacy on Reddit/X when planetary defense directives have clear narrative stakes.',
        avatarColor: '#10B981'
      },
      {
        id: 'arch-4',
        name: 'The Casual Weekend Recruit',
        share: 10,
        sentimentScore: 61,
        churnRisk: 39,
        primaryMotivation: 'Low-friction fun without steep punishing grind',
        predictedReaction: 'Risk of early abandonment if difficulty spikes are unresolved at difficulty 6+.',
        avatarColor: '#F59E0B'
      }
    ],
    recommendations: [
      {
        id: 'rec-1',
        title: 'Dynamic Pelican Extraction Surge Drops',
        category: 'Live Event',
        priority: 'CRITICAL',
        impactMetric: '+30% DAU / Session length +25 min',
        devTimeSaved: 'Event deployed in 1 day vs 2-3 week cycle (80% cost reduction)',
        solution: 'Inject random high-tier reinforcement supplies near extraction with scarcity mechanics and limited-time cosmetics.',
        riskAvoided: 'Prevents 34% drop-off during late-match beacon defense fatigue.'
      },
      {
        id: 'rec-2',
        title: '15-Piece Extended Milestone Warbond Pacing',
        category: 'Retention Loop',
        priority: 'HIGH',
        impactMetric: '15-22% ARPPU increase & 18-20% conversion uplift',
        devTimeSaved: 'Pre-validated telemetry saves 4 weeks of tuning iterations',
        solution: 'Structure battle-pass tier progression with alternating cosmetic and functional rewards with transparent currency accrual.',
        riskAvoided: 'Prevents review-bomb backlash over perceived aggressive monetization.'
      },
      {
        id: 'rec-3',
        title: 'Implicit Promise Armor Penetration Buffs',
        category: 'Weapon Balance',
        priority: 'HIGH',
        impactMetric: '94% Community Trust Accuracy score restored',
        devTimeSaved: 'Saves estimated $4.2M in avoided player churn',
        solution: 'Rebalance heavy weapons to preserve power fantasy against armored units while increasing horde volume.',
        riskAvoided: 'Reverses negative sentiment spiral in Discord and Reddit.'
      }
    ]
  },
  {
    id: 'concord',
    name: 'Sony Concord: Disaster Post-Mortem & Fix',
    genre: '5v5 Hero Shooter',
    studio: 'Firewalk Studios / PlayStation',
    status: 'Industry Crisis Example',
    signalsCount: 38400,
    initialSentiment: 23,
    platform: 'PC Steam / PS5',
    engine: 'Unreal Engine 5',
    monetizationModel: '$40 Premium Buy-to-Play',
    stage: 'Post-Launch Crisis Audit',
    primaryFriction: '$40 upfront paywall in a saturated free-to-play 5v5 hero shooter market with sub-700 CCU.',
    designCorridorMin: 2.0,
    designCorridorMax: 3.8,
    kpis: {
      dau: 697,
      arppu: 40.0,
      d7Retention: 11,
      trustScore: 24,
      crashRate: 2.4
    },
    weapons: [
      { weapon: 'Starburst Pulse Rifle', target: 'Tank Vanguard', distance: 24, damage: 185, falloff: 42, armorPen: 3, ping: 26 },
      { weapon: 'Valkyrie Rail Carbine', target: 'Flanker DPS', distance: 32, damage: 240, falloff: 55, armorPen: 4, ping: 24 }
    ],
    overviewMetrics: {
      livePlayers: 620,
      livePeak24h: 697,
      avg30dPlayers: 540,
      avg30dDeltaPct: -64.0,
      peak30dPlayers: 697,
      allTimePeak: 697,
      allTimePeakLabel: 'Launch Week',
      recentReviewsPct: 24,
      recentReviewsBaselineNote: 'down from 41% Beta',
      communityMood: -0.74,
      communityMoodDelta: -0.38,
      milestoneBanner: 'Emergency F2P Pivot Review',
      moodHistory: [
        { date: 'Wk 1', value: -0.21 },
        { date: 'Wk 2', value: -0.45, marker: '$40 Launch' },
        { date: 'Wk 3', value: -0.68 },
        { date: 'Wk 4', value: -0.74 },
      ],
    },
    needsYourCall: [
      {
        id: 'nyc-c1',
        title: 'Matchmaking pool collapsed (<700 CCU)',
        description: '$40 paywall blocks critical queue density in a free-to-play dominated hero shooter genre.',
        actionLabel: 'Simulate F2P Transition',
        targetSection: 'SIMULATOR',
        severity: 'critical',
      },
    ],
    decisionsInFlight: [
      {
        id: 'dec-c1',
        decision: '$40 Upfront Paywall Launch',
        category: 'Monetization',
        call: 'Likely to backfire',
        score: 14,
        owner: 'Studio Lead',
        ownerInitials: 'SL',
        ownerColor: '#EF4444',
        updated: 'Post-Launch',
        summary: 'Market rejection against Overwatch 2 / Valorant / Marvel Rivals zero-dollar entry.',
      },
      {
        id: 'dec-c2',
        decision: 'Emergency F2P + Founder Cosmetics',
        category: 'Monetization',
        call: 'Strong',
        score: 84,
        owner: 'RACK AI',
        ownerInitials: 'RK',
        ownerColor: '#10B981',
        updated: 'Recommended',
        summary: 'Predicted 10x matchmaking expansion while honoring Day-1 buyers.',
      },
    ],
    playtests: [
      {
        id: 'pt-c1',
        name: 'Open Beta Retention Audit',
        cohort: 'F2P Hero Shooter Regulars',
        date: 'Pre-Launch',
        participants: 2400,
        completionRate: 34,
        funScore: 5.2,
        keyFinding: '68% stated they would play regularly if free-to-play, only 7% willing to pay $40.',
        status: 'Completed',
      },
    ],
    activityFeed: [
      { id: 'act-c1', actor: 'GameOS', initials: 'OS', color: '#EF4444', action: 'flagged critical CCU collapse on Steam (<700 concurrent)', timestamp: 'Live' },
    ],
    integrations: DEFAULT_INTEGRATIONS,
    outcomes: [
      { id: 'out-c1', decisionTitle: 'Pre-Mortem Paywall Risk Alert', shippedDate: 'Audit', predictedImpact: 'High Churn Risk (94%)', actualImpact: 'Validated post-mortem ($400M write-down)', accuracyPct: 97, status: 'Mitigated Risk' },
    ],
    tasks: [
      {
        id: 'conc-task-1',
        title: 'Pivot to Free-to-Play Onboarding Tier + Legacy Founder Rewards',
        source: 'Steam & Reddit Crisis Ingress',
        priority: 'Critical',
        status: 'In Progress',
        horizon: 'Now',
        impact: 10,
        effort: 5,
        assignee: 'Monetization Lead',
        description: 'Eliminate $40 barrier to entry immediately to expand matchmaking queues above critical concurrency threshold.',
        evidence: 'Steam peak CCU dropped to 697 concurrent players in launch week.',
        codeRef: 'Source/Game/Store/EntitlementGateSubsystem.cpp:L44',
        testValidation: 'Predicted 10x matchmaking pool expansion in RACK Cohort Sim.',
        tags: ['F2P', 'Monetization', 'Critical'],
        updated: '1h ago'
      },
      {
        id: 'conc-task-2',
        title: 'Compress Hero TTK Variance & Buff Mobility Kits',
        source: 'Playtest Telemetry',
        priority: 'High',
        status: 'To Do',
        horizon: 'Next',
        impact: 8,
        effort: 3,
        assignee: 'Combat Balance Team',
        description: 'Tighten hero TTK inside 2.0s–3.8s competitive corridor to improve duel responsiveness.',
        evidence: '64% of beta churn occurred in low-mobility tank matchups.',
        codeRef: 'Config/DefaultCombatBalance.ini',
        testValidation: 'Pending Q32.32 simulation pass.',
        tags: ['Balance', 'TTK'],
        updated: '3h ago'
      }
    ],
    sampleSignals: [
      {
        id: 'sig-c1',
        source: 'reddit',
        author: 'u/HeroShooterVet',
        sentiment: 'critical',
        text: 'Why would anyone pay $40 upfront for a genre dominated by free-to-play giants with 10x the content?',
        upvotes: 12500,
        timestamp: 'Post-launch'
      },
      {
        id: 'sig-c2',
        source: 'steam',
        author: 'SteamCuratorPro',
        sentiment: 'critical',
        text: 'Player count peaked below 700 concurrent players. Character designs do not resonate with the core target audience.',
        upvotes: 8700,
        timestamp: 'Day 3'
      }
    ],
    archetypes: [
      {
        id: 'arch-c1',
        name: 'The Free-to-Play Competitive Main',
        share: 52,
        sentimentScore: 19,
        churnRisk: 94,
        primaryMotivation: 'Ranked ladders, prestige skins, high population pools',
        predictedReaction: 'Zero adoption at $40 paywall. Total rejection without F2P on-ramp.',
        avatarColor: '#EF4444'
      },
      {
        id: 'arch-c2',
        name: 'The Character/Lore Loyalist',
        share: 26,
        sentimentScore: 34,
        churnRisk: 78,
        primaryMotivation: 'Expressive charismatic hero identities & cutscenes',
        predictedReaction: 'Alienated by lack of strong iconic visual silhouettes and disparate weekly vignette storytelling.',
        avatarColor: '#C5A880'
      }
    ],
    recommendations: [
      {
        id: 'rec-c1',
        title: 'Emergency Transition to F2P with Founder Battle Pass',
        category: 'Monetization',
        priority: 'CRITICAL',
        impactMetric: '10x Matchmaking pool expansion',
        devTimeSaved: 'Could have saved Sony $400M write-down if pre-validated in pre-production',
        solution: 'Pivot immediately to free-to-play with exclusive cosmetic legacy rewards for original purchasers.',
        riskAvoided: 'Averts total game shutdown and studio closure.'
      }
    ]
  },
  {
    id: 'suicidesquad',
    name: 'Suicide Squad: Kill the Justice League',
    genre: 'Live-Service Looter Shooter',
    studio: 'Rocksteady / WB Games',
    status: '$200M Loss Pre-Mortem',
    signalsCount: 42100,
    initialSentiment: 28,
    platform: 'PC / PS5 / Xbox Series X',
    engine: 'Unreal Engine 4',
    monetizationModel: '$70 AAA + Live Seasonal Battle Pass',
    stage: 'Post-Launch Recovery',
    primaryFriction: 'Generic live-service gunplay alienated single-player Arkham audience; 92% Day-30 drop-off.',
    designCorridorMin: 2.4,
    designCorridorMax: 4.5,
    kpis: {
      dau: 1800,
      arppu: 70.0,
      d7Retention: 16,
      trustScore: 29,
      crashRate: 3.1
    },
    weapons: [
      { weapon: 'Deadshot Sniper Rig', target: 'Brute Infused', distance: 50, damage: 440, falloff: 70, armorPen: 5, ping: 30 },
      { weapon: 'Boomerang Speed Gauntlet', target: 'Shield Trooper', distance: 12, damage: 290, falloff: 25, armorPen: 4, ping: 22 }
    ],
    overviewMetrics: {
      livePlayers: 1420,
      livePeak24h: 1800,
      avg30dPlayers: 2100,
      avg30dDeltaPct: -78.0,
      peak30dPlayers: 13459,
      allTimePeak: 13459,
      allTimePeakLabel: 'Launch Day',
      recentReviewsPct: 29,
      recentReviewsBaselineNote: 'Arkham purist backlash',
      communityMood: -0.66,
      communityMoodDelta: -0.29,
      milestoneBanner: 'Season Recovery Plan',
      moodHistory: [
        { date: 'Wk 1', value: -0.35, marker: 'Launch' },
        { date: 'Wk 2', value: -0.58 },
        { date: 'Wk 3', value: -0.66 },
      ],
    },
    needsYourCall: [
      {
        id: 'nyc-s1',
        title: '92% Day-30 player drop-off',
        description: 'Single-player Arkham audience rejected homogeneous gunplay & live-service grind.',
        actionLabel: 'Simulate Melee Identity Kit',
        targetSection: 'SIMULATOR',
        severity: 'critical',
      },
    ],
    decisionsInFlight: [
      {
        id: 'dec-s1',
        decision: 'Hero-Specific Melee & Traversal Overhaul',
        category: 'Feature',
        call: 'Strong',
        score: 85,
        owner: 'Combat Lead',
        ownerInitials: 'CL',
        ownerColor: '#0F1D38',
        updated: 'Today',
        summary: 'Restores character identity and addresses #1 community criticism.',
      },
    ],
    playtests: [
      {
        id: 'pt-s1',
        name: 'Single-Player Offline Mode Validation',
        cohort: 'Arkham Trilogy Veterans',
        date: 'Last Week',
        participants: 320,
        completionRate: 79,
        funScore: 7.4,
        keyFinding: 'Adding offline solo pacing lifted positive sentiment by +26 points.',
        status: 'Completed',
      },
    ],
    activityFeed: [
      { id: 'act-s1', actor: 'GameOS', initials: 'OS', color: '#0F1D38', action: 'clustered 18.4k Arkham reviews into Hero Identity backlog', timestamp: '4h ago' },
    ],
    integrations: DEFAULT_INTEGRATIONS,
    outcomes: [],
    tasks: [
      {
        id: 'ss-task-1',
        title: 'Restore Character-Specific Melee & Traversal Combat Identity',
        source: 'Reddit Sentiment Cluster',
        priority: 'Critical',
        status: 'In Progress',
        horizon: 'Now',
        impact: 10,
        effort: 6,
        assignee: 'Combat Design',
        description: 'Differentiate melee/traversal kits instead of universal floating gunplay.',
        evidence: '18.4k upvotes criticizing generic purple-weakpoint gun loop.',
        codeRef: 'Source/Game/Heroes/MeleeComboGraphComponent.cpp',
        testValidation: 'Target +85% combat satisfaction score.',
        tags: ['Combat', 'Identity', 'Critical'],
        updated: '2h ago'
      }
    ],
    sampleSignals: [
      {
        id: 'sig-s1',
        source: 'reddit',
        author: 'u/ArkhamKnightFan',
        sentiment: 'critical',
        text: 'Rocksteady spent 8 years to turn Batman Arkham legendary free-flow combat into generic floating guns with purple weak spots.',
        upvotes: 18400,
        timestamp: 'Review'
      }
    ],
    archetypes: [
      {
        id: 'arch-s1',
        name: 'The Arkham Single-Player Purist',
        share: 48,
        sentimentScore: 21,
        churnRisk: 92,
        primaryMotivation: 'Deep narrative, Batman mythos, hand-to-hand mastery',
        predictedReaction: 'Violent rejection of repetitive live-service gear grind and disrespectful narrative beats.',
        avatarColor: '#EF4444'
      }
    ],
    recommendations: [
      {
        id: 'rec-s1',
        title: 'Hero-Specific Melee & Traversal Specialization',
        category: 'Weapon Balance',
        priority: 'CRITICAL',
        impactMetric: '+85% Combat satisfaction rating',
        devTimeSaved: 'Prevents 18% WB stock decline ($200M direct loss)',
        solution: 'Replace homogenous gunplay with character-defining kits: Boomerang melee agility, King Shark brutality, Deadshot pinpoint snipes.',
        riskAvoided: 'Halts 92% Day-30 retention collapse.'
      }
    ]
  }
];

export const CRISIS_FAILURES_2024 = [
  {
    name: 'Sony Concord',
    studio: 'Firewalk Studios',
    stockImpact: '-12% Stock Drop',
    financialLoss: '$400M Loss',
    cause: 'Speed over accuracy, ignored player psychology, $40 paywall in saturated F2P market',
    retention: 'Offline in 14 days (<700 CCU)'
  },
  {
    name: 'WB Games Suicide Squad',
    studio: 'Rocksteady',
    stockImpact: '-18% Stock Drop',
    financialLoss: '$200M Loss',
    cause: 'Forced live-service onto single-player pedigree, generic looter mechanics',
    retention: '92% player drop-off by Day 30'
  },
  {
    name: 'Ubisoft Skull & Bones',
    studio: 'Ubisoft Singapore',
    stockImpact: '-22% Stock Drop',
    financialLoss: '$120M Loss',
    cause: '$70 "AAAA" claim vs shallow gameplay loop and endless development hell',
    retention: 'Stagnant content & community backlash'
  }
];

export const RACK_STEPS = [
  {
    num: 1,
    title: 'Signal Input',
    sub: 'Capture the chaos',
    icon: 'Radio',
    color: '#0F1D38',
    items: ['Social chatter (Reddit, X)', 'Gameplay logs & telemetry', 'Community feedback (Discord)', 'In-game player behavior']
  },
  {
    num: 2,
    title: 'AI Analysis',
    sub: 'Find the patterns',
    icon: 'Cpu',
    color: '#C5A880',
    items: ['Pattern recognition', 'Sentiment analysis', 'Behavioral modeling', 'Prediction engine']
  },
  {
    num: 3,
    title: 'Strategic Clarity',
    sub: 'Know what to do',
    icon: 'Compass',
    color: '#0F1D38',
    items: ['Feature priorities', 'Risk assessment', 'Player personas', 'Action plans']
  },
  {
    num: 4,
    title: 'Implement',
    sub: 'Execute right',
    icon: 'Wrench',
    color: '#10B981',
    items: ['Build what matters', 'Avoid waste & rework', 'Align cross-functional teams', 'Deploy & iterate safely']
  },
  {
    num: 5,
    title: 'Business Impact',
    sub: 'Measurable results',
    icon: 'TrendingUp',
    color: '#C5A880',
    items: ['15-22% Revenue uplift', '+30% Player retention', '80% Faster dev speed', '94% Community trust']
  }
];

export const PARTNERSHIP_TIERS = [
  {
    id: 'feature',
    title: 'Feature-Focused Simulation',
    subtitle: 'Surgical Intervention',
    timeline: '2–4 weeks',
    tag: '$',
    bestFor: 'De-risking specific, high-stakes content drops and achieving quick, measurable wins in design and player sentiment.',
    deliverables: [
      'Risk assessment matrix',
      'Player response predictions',
      'Design optimization recommendations',
      'Telemetry pre-validation'
    ],
    highlight: 'Ideal for Upcoming Battle Pass or Weapon Rebalance'
  },
  {
    id: 'domain',
    title: 'Domain-Scoped Deep Dive',
    subtitle: 'Targeted Systemic Improvement',
    timeline: '12–24 weeks',
    tag: '$$',
    bestFor: 'Fixing broken player progression loops, redesigning underperforming monetization systems, or resolving core narrative-gameplay conflicts.',
    deliverables: [
      'Full system architecture analysis',
      'Redesign recommendations & specs',
      'Implementation roadmap with milestones',
      'KPI optimization & monetization modeling',
      'Player psychology mapping'
    ],
    highlight: 'Most Popular for Mid-Sized Live Services',
    popular: true
  },
  {
    id: 'retainer',
    title: 'Strategic Operations Retainer',
    subtitle: 'Full-Spectrum Partnership',
    timeline: '1 year to ∞',
    tag: '$$$ PREMIUM',
    bestFor: 'Studios managing high-stakes live-service titles requiring constant market intelligence and player behavior prediction.',
    deliverables: [
      'Everything in Feature + Domain tiers',
      'Continuous sentiment monitoring (24/7)',
      'Real-time trend & exploit alerts',
      'Monthly strategic executive briefings',
      'Quarterly roadmap optimization',
      'Dedicated GameOS PM Architect squad'
    ],
    highlight: 'Embedded Foresight Division for AAA Studios'
  }
];

export const TEAM_MEMBERS = [
  { name: 'Mahesh Dubey', role: 'Systems Architecture & PM Strategy', org: 'GameOS Co-Founder' },
  { name: 'Riya Sharma', role: 'Cognitive Simulation & Behavioral Modeling', org: 'GameOS Co-Founder' },
  { name: 'Team Member', role: 'Live-Service Operations & Signal Intelligence', org: 'GameOS Co-Founder' },
  { name: 'Mohammad Taha Kazi', role: 'Telemetry Analytics & GTM Engineering', org: 'GameOS Co-Founder' }
];
