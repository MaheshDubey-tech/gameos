export interface PlayerSignal {
  id: string;
  source: 'reddit' | 'discord' | 'steam' | 'gameplay';
  author: string;
  sentiment: 'positive' | 'neutral' | 'negative' | 'critical';
  text: string;
  upvotes: number;
  timestamp: string;
}

export interface PlayerArchetype {
  id: string;
  name: string;
  share: number;
  sentimentScore: number;
  churnRisk: number;
  primaryMotivation: string;
  predictedReaction: string;
  avatarColor: string;
}

export interface BacklogRecommendation {
  id: string;
  title: string;
  category: 'Monetization' | 'Progression' | 'Weapon Balance' | 'Retention Loop' | 'Live Event' | 'Mechanics' | 'Live service';
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  impactMetric: string;
  devTimeSaved: string;
  solution: string;
  riskAvoided: string;
}

export interface GameKPIs {
  dau: number;
  arppu: number;
  d7Retention: number;
  trustScore: number;
  crashRate: number;
}

export interface OverviewMetrics {
  livePlayers: number;
  livePeak24h: number;
  avg30dPlayers: number;
  avg30dDeltaPct: number;
  peak30dPlayers: number;
  allTimePeak: number;
  allTimePeakLabel: string;
  recentReviewsPct: number;
  recentReviewsBaselineNote: string;
  communityMood: number; // e.g. -0.12
  communityMoodDelta: number;
  milestoneBanner: string;
  moodHistory: { date: string; value: number; marker?: string }[];
}

export interface NeedsYourCallItem {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  targetSection: ConsoleSection;
  severity: 'critical' | 'warning' | 'info';
}

export interface DecisionInFlight {
  id: string;
  decision: string;
  category: 'Balance' | 'Monetization' | 'Live Event' | 'Economy' | 'Feature';
  call: 'Strong' | 'Risky as written' | 'Likely to backfire';
  score: number;
  owner: string;
  ownerInitials: string;
  ownerColor: string;
  updated: string;
  summary: string;
}

export interface PlaytestSession {
  id: string;
  name: string;
  cohort: string;
  date: string;
  participants: number;
  completionRate: number;
  funScore: number;
  keyFinding: string;
  status: 'Active' | 'Completed' | 'Scheduled';
}

export interface ActivityLogItem {
  id: string;
  actor: string;
  initials: string;
  color: string;
  action: string;
  timestamp: string;
}

export interface IntegrationConfig {
  id: string;
  name: string;
  category: 'Signals' | 'Telemetry' | 'PM & Code' | 'Infrastructure';
  connected: boolean;
  details: string;
  lastSync: string;
}

export interface OutcomeRecord {
  id: string;
  decisionTitle: string;
  shippedDate: string;
  predictedImpact: string;
  actualImpact: string;
  accuracyPct: number;
  status: 'Validated Win' | 'Mitigated Risk' | 'Monitoring';
}

export type ConsoleSection =
  | 'OVERVIEW'
  | 'BOARDROOM'
  | 'BACKLOG'
  | 'REPORTS'
  | 'SIGNALS'
  | 'PLAYERS'
  | 'PLAYTESTS'
  | 'SIMULATOR'
  | 'ROADMAP'
  | 'LIVE_OPS'
  | 'OUTCOMES'
  | 'INTEGRATIONS'
  | 'SETTINGS';

export interface CombatSimParams {
  weapon: string;
  target: string;
  distance: number;
  damage: number;
  falloff: number;
  armorPen: number;
  ping: number;
}

export interface CombatSimResult {
  ttkSeconds: number;
  winratePct: number;
  headshotPct: number;
  entropyScore: number;
  latencyMs: number;
  corridorBreach: boolean;
  traceLogs: string[];
}

export interface FeatureSimInput {
  title: string;
  category: 'Feature' | 'Balance Patch' | 'Monetization' | 'Economy' | 'Live Event';
  description: string;
  monetizationPressure: number; // 0 (free/generous) to 10 (aggressive paywall)
  grindHoursRequired: number; // 0 to 20
  powerFantasyDelta: number; // -5 (heavy nerf) to +5 (buff)
  engineeringEffort: number; // 1 to 10
}

export interface FeatureSimResult {
  score: number; // 0 to 100
  call: 'Strong' | 'Risky as written' | 'Likely to backfire';
  moodDelta: number;
  retentionDeltaPct: number;
  arppuDeltaPct: number;
  summary: string;
  cohortReactions: { name: string; reaction: string; sentimentDelta: number }[];
}

export interface TaskItem {
  id: string;
  title: string;
  source: string;
  category?: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  status: 'In Progress' | 'To Do' | 'In Review' | 'Completed';
  horizon: 'Now' | 'Next' | 'Later';
  impact: number; // 1-20 scale supported
  effort: number; // 1-10
  assignee: string;
  description: string;
  evidence: string;
  codeRef: string;
  testValidation: string;
  tags: string[];
  updated: string;
}

export interface GraphNode {
  id: string;
  label: string;
  type: 'signal' | 'ast_class' | 'config_ini' | 'sim_result' | 'hotfix';
  x: number;
  y: number;
  details: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  label: string;
}

export interface CopilotMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  proposal?: {
    title: string;
    targetWeapon: string;
    diffSnippet: string;
    predictedTtkDelta: string;
    suggestedParams?: Partial<CombatSimParams>;
  };
}

export interface GamePreset {
  id: string;
  name: string;
  genre: string;
  studio: string;
  status: string;
  signalsCount: number;
  initialSentiment: number;
  sampleSignals: PlayerSignal[];
  archetypes: PlayerArchetype[];
  recommendations: BacklogRecommendation[];
  isCustom?: boolean;
  platform?: string;
  engine?: string;
  monetizationModel?: string;
  stage?: string;
  primaryFriction?: string;
  designCorridorMin?: number;
  designCorridorMax?: number;
  kpis?: GameKPIs;
  weapons?: CombatSimParams[];
  tasks?: TaskItem[];
  overviewMetrics?: OverviewMetrics;
  needsYourCall?: NeedsYourCallItem[];
  decisionsInFlight?: DecisionInFlight[];
  playtests?: PlaytestSession[];
  activityFeed?: ActivityLogItem[];
  integrations?: IntegrationConfig[];
  outcomes?: OutcomeRecord[];
}
