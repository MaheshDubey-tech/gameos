import React, { useState } from 'react';
import {
  Send,
  Bell,
  Calendar,
  ArrowRight,
  Sliders,
  Plus,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  Edit3,
} from 'lucide-react';
import { ConsoleSection, GamePreset, OverviewMetrics, TaskItem } from '../../types';
import { soundEngine } from '../AudioEngine';

interface Props {
  activeGame: GamePreset;
  onUpdateGame: (updated: GamePreset) => void;
  onNavigateSection: (section: ConsoleSection) => void;
  onAskBoardroom: (question: string) => void;
  onSelectTaskDossier: (task: TaskItem) => void;
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'warning') => void;
}

function MiniSparkline({ color, points }: { color: string; points: number[] }) {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = Math.max(0.01, max - min);
  const coords = points
    .map((p, idx) => {
      const x = (idx / Math.max(1, points.length - 1)) * 64;
      const y = 24 - ((p - min) / range) * 20 - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width="64" height="26" viewBox="0 0 64 26" className="flex-shrink-0">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
}

export const OverviewSection: React.FC<Props> = ({
  activeGame,
  onUpdateGame,
  onNavigateSection,
  onAskBoardroom,
  onSelectTaskDossier,
  onNotify,
}) => {
  const [boardroomQuestion, setBoardroomQuestion] = useState('');
  const [editingMetrics, setEditingMetrics] = useState(false);
  const [showAddBacklog, setShowAddBacklog] = useState(false);
  const [newIdeaTitle, setNewIdeaTitle] = useState('');
  const [newIdeaCategory, setNewIdeaCategory] = useState('Mechanics');
  const [newIdeaImpact, setNewIdeaImpact] = useState(9);
  const [newIdeaEffort, setNewIdeaEffort] = useState(3);

  const metrics: OverviewMetrics = activeGame.overviewMetrics!;
  const tasks = activeGame.tasks || [];
  const decisions = activeGame.decisionsInFlight || [];
  const needsCall = activeGame.needsYourCall || [];
  const activity = activeGame.activityFeed || [];

  const updateOverviewMetric = <K extends keyof OverviewMetrics>(key: K, value: OverviewMetrics[K]) => {
    onUpdateGame({
      ...activeGame,
      overviewMetrics: {
        ...metrics,
        [key]: value,
      },
    });
  };

  const handleBoardroomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardroomQuestion.trim()) return;
    soundEngine.playClick(580);
    onAskBoardroom(boardroomQuestion.trim());
    setBoardroomQuestion('');
  };

  const handleQuickAddIdea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIdeaTitle.trim()) return;
    soundEngine.playSuccess();

    const newTask: TaskItem = {
      id: `task-ov-${Date.now()}`,
      title: newIdeaTitle.trim(),
      source: 'Studio Backlog Ingress',
      category: newIdeaCategory,
      priority: newIdeaImpact >= 9 ? 'Critical' : 'High',
      status: 'To Do',
      horizon: newIdeaImpact >= 8 ? 'Now' : 'Next',
      impact: newIdeaImpact,
      effort: newIdeaEffort,
      assignee: `${activeGame.studio} PM`,
      description: `Added directly from ${activeGame.name} Overview dashboard (${newIdeaCategory}).`,
      evidence: `Live studio ideation input • P = ${((newIdeaImpact * newIdeaImpact) / newIdeaEffort).toFixed(1)}`,
      codeRef: `Source/${activeGame.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}/${newIdeaCategory.replace(/\s+/g, '')}.cpp`,
      testValidation: 'Ready for Boardroom & Simulator scoring',
      tags: [newIdeaCategory, 'LiveInput'],
      updated: 'Just now',
    };

    const nextActivity = [
      {
        id: `act-${Date.now()}`,
        actor: 'Studio Lead',
        initials: 'SL',
        color: '#0F1D38',
        action: `added "${newTask.title}" (${newIdeaCategory}) to backlog`,
        timestamp: 'Just now',
      },
      ...activity,
    ];

    onUpdateGame({
      ...activeGame,
      tasks: [newTask, ...tasks],
      activityFeed: nextActivity,
    });

    setNewIdeaTitle('');
    setShowAddBacklog(false);
    onNotify('Backlog Idea Scored', `"${newTask.title}" added to Top of the Backlog & 10×10 Radar.`);
  };

  // Mood Chart Geometry
  const moodPoints = metrics.moodHistory;
  const chartW = 540;
  const chartH = 165;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const mapMoodY = (val: number) => {
    const clamped = Math.max(-0.8, Math.min(0.4, val));
    const norm = (clamped - -0.8) / (0.4 - -0.8);
    return padT + (1 - norm) * innerH;
  };

  const moodPolyline = moodPoints
    .map((pt, idx) => {
      const x = padL + (idx / Math.max(1, moodPoints.length - 1)) * innerW;
      const y = mapMoodY(pt.value);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. GREETING & LIVE MILESTONE HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-royal-navy font-heading tracking-tight uppercase">
            GOOD MORNING, STUDIO.
          </h1>
          <p className="text-xs sm:text-sm text-royal-slate mt-1">
            Built from live community data, Steam telemetry, and playtest waves for{' '}
            <strong className="text-royal-navy">{activeGame.name}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="clay-card-sm px-3.5 py-2 border border-white flex items-center gap-2 text-xs">
            <Calendar className="w-3.5 h-3.5 text-royal-goldDark" />
            <span className="font-semibold text-royal-navy">{metrics.milestoneBanner}</span>
          </div>

          <button
            onClick={() => {
              soundEngine.playClick(500);
              setEditingMetrics(!editingMetrics);
            }}
            className={`clay-btn px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 border ${
              editingMetrics ? 'clay-btn-gold' : 'clay-btn-white text-royal-navy border-white'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{editingMetrics ? 'Done Editing KPIs' : 'Edit Live Numbers'}</span>
          </button>
        </div>
      </div>

      {/* 2. BOARDROOM QUICK-ASK BAR */}
      <form
        onSubmit={handleBoardroomSubmit}
        className="clay-card-light p-2.5 pl-4 border border-white flex items-center gap-3"
      >
        <Sparkles className="w-4 h-4 text-royal-goldDark flex-shrink-0" />
        <input
          type="text"
          value={boardroomQuestion}
          onChange={(e) => setBoardroomQuestion(e.target.value)}
          placeholder={`Ask the Boardroom about a feature, a patch, monetization, or an event for ${activeGame.name}...`}
          className="flex-1 bg-transparent text-xs sm:text-sm text-royal-navy placeholder:text-royal-slate/70 font-medium focus:outline-none"
        />
        <button
          type="submit"
          className="clay-btn clay-btn-navy px-4 py-2 text-xs font-bold flex items-center gap-1.5 flex-shrink-0"
        >
          <Send className="w-3.5 h-3.5 text-royal-goldLight" />
          <span>Ask</span>
        </button>
      </form>

      {/* OPTIONAL REAL-TIME KPI INLINE EDITOR */}
      {editingMetrics && (
        <div className="clay-card-light p-5 border-2 border-royal-gold/40 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-bold text-royal-goldDark uppercase">
              Real-Time Overview Metrics Editor (Changes Sync Instantly)
            </span>
            <button
              onClick={() => setEditingMetrics(false)}
              className="text-royal-navy font-bold underline cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <div>
              <label className="text-[10px] font-mono text-royal-slate block mb-1">Players Right Now</label>
              <input
                type="number"
                value={metrics.livePlayers}
                onChange={(e) => updateOverviewMetric('livePlayers', Math.max(0, Number(e.target.value)))}
                className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 font-mono font-bold text-royal-navy"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-royal-slate block mb-1">30-Day Avg</label>
              <input
                type="number"
                value={metrics.avg30dPlayers}
                onChange={(e) => updateOverviewMetric('avg30dPlayers', Math.max(0, Number(e.target.value)))}
                className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 font-mono font-bold text-royal-navy"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-royal-slate block mb-1">30-Day Peak</label>
              <input
                type="number"
                value={metrics.peak30dPlayers}
                onChange={(e) => updateOverviewMetric('peak30dPlayers', Math.max(0, Number(e.target.value)))}
                className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 font-mono font-bold text-royal-navy"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-royal-slate block mb-1">Recent Reviews (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={metrics.recentReviewsPct}
                onChange={(e) => updateOverviewMetric('recentReviewsPct', Math.min(100, Math.max(0, Number(e.target.value))))}
                className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 font-mono font-bold text-royal-navy"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-royal-slate block mb-1">Community Mood (-1..1)</label>
              <input
                type="number"
                step={0.05}
                min={-1}
                max={1}
                value={metrics.communityMood}
                onChange={(e) => updateOverviewMetric('communityMood', Math.min(1, Math.max(-1, Number(e.target.value))))}
                className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 font-mono font-bold text-royal-navy"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-royal-slate block mb-1">Milestone Banner</label>
              <input
                type="text"
                value={metrics.milestoneBanner}
                onChange={(e) => updateOverviewMetric('milestoneBanner', e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 font-semibold text-royal-navy"
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. 6 KPI SPARKLINE CARDS (2x3 GRID) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="clay-card-light p-5 border border-white flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-royal-slate">Players right now</div>
            <div className="text-2xl sm:text-3xl font-black text-royal-navy font-heading mt-1">
              {metrics.livePlayers.toLocaleString()}
            </div>
            <div className="text-[11px] font-mono text-royal-slate mt-1">
              24h peak {metrics.livePeak24h.toLocaleString()}
            </div>
          </div>
          <MiniSparkline color="#0F1D38" points={[28, 34, 30, 39, 35, 32]} />
        </div>

        <div className="clay-card-light p-5 border border-white flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-royal-slate">30-day average</div>
            <div className="text-2xl sm:text-3xl font-black text-royal-navy font-heading mt-1">
              {metrics.avg30dPlayers.toLocaleString()}
            </div>
            <div
              className={`text-[11px] font-mono font-bold mt-1 ${
                metrics.avg30dDeltaPct < 0 ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {metrics.avg30dDeltaPct >= 0 ? `+${metrics.avg30dDeltaPct}%` : `${metrics.avg30dDeltaPct}%`} vs prior month
            </div>
          </div>
          <MiniSparkline
            color={metrics.avg30dDeltaPct < 0 ? '#EF4444' : '#10B981'}
            points={metrics.avg30dDeltaPct < 0 ? [48, 43, 39, 36, 44, 41] : [32, 35, 34, 38, 42, 44]}
          />
        </div>

        <div className="clay-card-light p-5 border border-white flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-royal-slate">Peak in the last 30 days</div>
            <div className="text-2xl sm:text-3xl font-black text-royal-navy font-heading mt-1">
              {metrics.peak30dPlayers.toLocaleString()}
            </div>
            <div className="text-[11px] font-mono text-royal-slate mt-1">Live concurrent</div>
          </div>
          <MiniSparkline color="#0F766E" points={[54, 58, 52, 61, 88, 72]} />
        </div>

        <div className="clay-card-light p-5 border border-white flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-royal-slate">All-time peak</div>
            <div className="text-2xl sm:text-3xl font-black text-royal-navy font-heading mt-1">
              {metrics.allTimePeak.toLocaleString()}
            </div>
            <div className="text-[11px] font-mono text-royal-slate mt-1">{metrics.allTimePeakLabel}</div>
          </div>
          <MiniSparkline color="#C5A880" points={[95, 76, 62, 54, 48, 45]} />
        </div>

        <div className="clay-card-light p-5 border border-white flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-royal-slate">Recent reviews (est.)</div>
            <div className="text-2xl sm:text-3xl font-black text-royal-navy font-heading mt-1">
              {metrics.recentReviewsPct}%
            </div>
            <div className="text-[11px] font-mono text-emerald-700 font-bold mt-1">
              {metrics.recentReviewsBaselineNote}
            </div>
          </div>
          <MiniSparkline color="#10B981" points={[37, 42, 49, 58, 63, metrics.recentReviewsPct]} />
        </div>

        <div className="clay-card-light p-5 border border-white flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-royal-slate">Community mood (est.)</div>
            <div className="text-2xl sm:text-3xl font-black text-royal-navy font-heading mt-1">
              {metrics.communityMood >= 0 ? `+${metrics.communityMood.toFixed(2)}` : metrics.communityMood.toFixed(2)}
            </div>
            <div className="text-[11px] font-mono text-emerald-700 font-bold mt-1">
              {metrics.communityMoodDelta >= 0 ? `+${metrics.communityMoodDelta}` : metrics.communityMoodDelta} trend delta
            </div>
          </div>
          <MiniSparkline color="#10B981" points={[-0.33, -0.28, -0.19, -0.14, -0.11, metrics.communityMood]} />
        </div>
      </div>

      {/* 4. NEEDS YOUR CALL + COMMUNITY MOOD 8-WEEK CHART */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Needs Your Call */}
        <div className="lg:col-span-7 clay-card-light p-6 border border-white space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-royal-goldDark" />
              <h2 className="text-sm font-bold text-royal-navy font-heading">Needs your call</h2>
            </div>
            <span className="text-[11px] font-mono text-royal-slate">{needsCall.length} active flags</span>
          </div>

          <div className="space-y-3">
            {needsCall.map((item) => (
              <div
                key={item.id}
                className={`clay-card-sm p-4 border-l-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  item.severity === 'critical'
                    ? 'border-l-rose-500'
                    : item.severity === 'warning'
                    ? 'border-l-royal-goldDark'
                    : 'border-l-royal-navy'
                }`}
              >
                <div className="space-y-1">
                  <div
                    className={`text-xs font-bold ${
                      item.severity === 'critical'
                        ? 'text-rose-700'
                        : item.severity === 'warning'
                        ? 'text-royal-goldDark'
                        : 'text-royal-navy'
                    }`}
                  >
                    {item.title}
                  </div>
                  <p className="text-xs text-royal-slate leading-relaxed">{item.description}</p>
                </div>

                <button
                  onClick={() => {
                    soundEngine.playClick(520);
                    onNavigateSection(item.targetSection);
                  }}
                  className="clay-btn clay-btn-white px-3.5 py-2 text-xs font-bold text-royal-navy border border-white flex items-center gap-1.5 flex-shrink-0"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-royal-goldDark" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Community Mood Last 8 Weeks */}
        <div className="lg:col-span-5 clay-card-light p-6 border border-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-royal-navy font-heading">Community mood, last 8 weeks (est.)</h2>
              <span
                className={`text-xs font-mono font-bold ${
                  metrics.communityMood < 0 ? 'text-rose-600' : 'text-emerald-700'
                }`}
              >
                {metrics.communityMood.toFixed(2)}
              </span>
            </div>

            <div className="clay-inset-light p-3 rounded-2xl">
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-44">
                {/* Zero baseline */}
                <line
                  x1={padL}
                  y1={mapMoodY(0)}
                  x2={chartW - padR}
                  y2={mapMoodY(0)}
                  stroke="#CBD5E1"
                  strokeDasharray="3 3"
                />
                <text x="6" y={mapMoodY(0.38)} fontSize="10" fill="#64748B" fontFamily="monospace">
                  +0.4
                </text>
                <text x="16" y={mapMoodY(0) + 3} fontSize="10" fill="#64748B" fontFamily="monospace">
                  0
                </text>
                <text x="6" y={mapMoodY(-0.78)} fontSize="10" fill="#64748B" fontFamily="monospace">
                  -0.8
                </text>

                {/* Marker Vertical Lines */}
                {moodPoints.map((pt, idx) => {
                  if (!pt.marker) return null;
                  const x = padL + (idx / Math.max(1, moodPoints.length - 1)) * innerW;
                  return (
                    <g key={pt.date}>
                      <line
                        x1={x}
                        y1={padT}
                        x2={x}
                        y2={chartH - padB}
                        stroke="#9A7C52"
                        strokeWidth="1.2"
                        strokeDasharray="3 3"
                      />
                      <text x={x + 4} y={padT + 8} fontSize="10" fill="#9A7C52" fontWeight="bold" fontFamily="monospace">
                        {pt.marker}
                      </text>
                    </g>
                  );
                })}

                {/* Mood Line */}
                <polyline
                  fill="none"
                  stroke="#0F766E"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={moodPolyline}
                />

                {/* X Labels */}
                {moodPoints.map((pt, idx) => {
                  const x = padL + (idx / Math.max(1, moodPoints.length - 1)) * innerW;
                  return (
                    <text
                      key={pt.date}
                      x={x}
                      y={chartH - 8}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="#64748B"
                      fontFamily="monospace"
                    >
                      {pt.date}
                    </text>
                  );
                })}
              </svg>
            </div>
          </div>

          <p className="text-xs text-royal-slate mt-3 leading-relaxed">
            Live sentiment trajectory tracks patch drops, balance debates, and Warbond/economy perception across community channels.
          </p>
        </div>
      </div>

      {/* 5. TOP OF THE BACKLOG (6-CARD GRID) */}
      <div className="clay-card-light p-6 border border-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-royal-goldDark" />
            <h2 className="text-sm font-bold text-royal-navy font-heading">Top of the backlog</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAddBacklog(!showAddBacklog)}
              className="clay-btn clay-btn-gold px-3 py-1.5 text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Idea</span>
            </button>
            <button
              onClick={() => onNavigateSection('BACKLOG')}
              className="clay-btn clay-btn-white px-3 py-1.5 text-xs font-bold text-royal-navy border border-white flex items-center gap-1"
            >
              <span>All {tasks.length} ideas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {showAddBacklog && (
          <form onSubmit={handleQuickAddIdea} className="clay-inset-light p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
            <div className="sm:col-span-5">
              <label className="text-[11px] font-bold text-royal-navy block mb-1">Feature / Improvement Idea</label>
              <input
                type="text"
                value={newIdeaTitle}
                onChange={(e) => setNewIdeaTitle(e.target.value)}
                placeholder="e.g. Squad medal donation sink for planetary buffs..."
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="text-[11px] font-bold text-royal-navy block mb-1">Category</label>
              <select
                value={newIdeaCategory}
                onChange={(e) => setNewIdeaCategory(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold"
              >
                <option value="Mechanics">Mechanics</option>
                <option value="Live service">Live service</option>
                <option value="Economy">Economy</option>
                <option value="Monetization">Monetization</option>
                <option value="UX & HUD">UX & HUD</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-royal-navy block mb-1">Impact {newIdeaImpact} / Eff {newIdeaEffort}</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={newIdeaImpact}
                  onChange={(e) => setNewIdeaImpact(Number(e.target.value))}
                  className="w-1/2 bg-white border border-slate-300 rounded-xl px-2 py-2 font-mono font-bold text-royal-navy"
                />
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={newIdeaEffort}
                  onChange={(e) => setNewIdeaEffort(Number(e.target.value))}
                  className="w-1/2 bg-white border border-slate-300 rounded-xl px-2 py-2 font-mono font-bold text-royal-navy"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="clay-btn clay-btn-navy w-full py-2 text-xs font-bold">
                Score & Save
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tasks.slice(0, 6).map((task, idx) => (
            <button
              key={task.id}
              onClick={() => {
                soundEngine.playClick(460);
                onSelectTaskDossier(task);
              }}
              className="clay-card-sm p-4 border border-white text-left hover:border-royal-gold transition-all cursor-pointer flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start gap-2.5">
                  <span className="text-xs font-mono font-bold text-royal-goldDark mt-0.5">{idx + 1}</span>
                  <div>
                    <h3 className="text-sm font-bold text-royal-navy leading-snug">{task.title}</h3>
                    <p className="text-xs text-royal-slate mt-1 line-clamp-2">{task.description}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-[11px] font-mono pt-2 border-t border-slate-200/80">
                <span className="text-royal-slate">
                  Impact <strong className="text-emerald-700">{task.impact}</strong>
                </span>
                <span className="text-royal-slate">
                  Effort <strong className="text-royal-goldDark">{task.effort}</strong>
                </span>
                <span className="text-royal-navy font-semibold ml-auto">
                  {task.category || task.tags[0] || 'System'}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 6. DECISIONS IN FLIGHT + LIVE ACTIVITY FEED */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Decisions in Flight */}
        <div className="lg:col-span-7 clay-card-light p-6 border border-white space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-royal-navy font-heading">Decisions in flight</h2>
            <button
              onClick={() => onNavigateSection('SIMULATOR')}
              className="text-xs font-mono font-bold text-royal-goldDark hover:text-royal-navy cursor-pointer"
            >
              {decisions.length} open • Simulate new →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DCE4ED] text-[10px] font-mono uppercase text-royal-slate">
                  <th className="py-2 pr-3">Decision</th>
                  <th className="py-2 px-3">Call</th>
                  <th className="py-2 px-3 text-right">Score</th>
                  <th className="py-2 pl-3 text-right">Owner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {decisions.map((dec) => (
                  <tr
                    key={dec.id}
                    onClick={() => onNavigateSection('SIMULATOR')}
                    className="hover:bg-white/60 transition-colors cursor-pointer"
                  >
                    <td className="py-3 pr-3">
                      <div className="font-bold text-royal-navy">{dec.decision}</div>
                      <div className="text-[10px] font-mono text-royal-slate">{dec.updated} • {dec.category}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          dec.call === 'Strong'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : dec.call === 'Risky as written'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}
                      >
                        {dec.call === 'Strong' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : dec.call === 'Risky as written' ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        {dec.call}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-black text-royal-navy">{dec.score}</td>
                    <td className="py-3 pl-3 text-right">
                      <span
                        className="inline-flex w-7 h-7 rounded-full items-center justify-center text-[10px] font-bold text-white"
                        style={{ backgroundColor: dec.ownerColor }}
                        title={dec.owner}
                      >
                        {dec.ownerInitials}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Activity Stream */}
        <div className="lg:col-span-5 clay-card-light p-6 border border-white space-y-4">
          <h2 className="text-sm font-bold text-royal-navy font-heading">Activity</h2>
          <div className="space-y-3.5">
            {activity.map((act) => (
              <div key={act.id} className="flex items-start gap-3 text-xs">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: act.color }}
                >
                  {act.initials}
                </div>
                <div>
                  <p className="text-royal-slate leading-snug">
                    <strong className="text-royal-navy">{act.actor}</strong> {act.action}
                  </p>
                  <span className="text-[10px] font-mono text-slate-400">{act.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
