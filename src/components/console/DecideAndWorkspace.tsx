import React, { useMemo, useState } from 'react';
import {
  ListTodo,
  Plus,
  Search,
  Map,
  Layers,
  Server,
  Zap,
  CalendarClock,
  Target,
  Plug,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import {
  CombatSimParams,
  CombatSimResult,
  GamePreset,
  GraphNode,
  OutcomeRecord,
  TaskItem,
} from '../../types';
import { soundEngine } from '../AudioEngine';
import { buildDynamicGraph } from '../../utils/gameEngine';
import { LiveGameStudioPanel } from '../LiveGameStudioPanel';

interface Props {
  mode: 'BACKLOG' | 'ROADMAP' | 'LIVE_OPS' | 'OUTCOMES' | 'INTEGRATIONS' | 'SETTINGS';
  activeGame: GamePreset;
  simParams: CombatSimParams;
  simResult: CombatSimResult;
  fleetStatus: {
    activePods: number;
    tier1HotfixesDispatched: number;
    lastDeployLatency: string;
  };
  hotfixWaveActive: boolean;
  onTriggerFleetHotfix: () => void;
  onUpdateGame: (updated: GamePreset) => void;
  onSelectTaskDossier: (task: TaskItem) => void;
  onLaunchWeaponInSim: (weapon: CombatSimParams) => void;
  onResetWorkspace: () => void;
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'warning') => void;
}

export const DecideAndWorkspace: React.FC<Props> = ({
  mode,
  activeGame,
  simParams,
  simResult,
  fleetStatus,
  hotfixWaveActive,
  onTriggerFleetHotfix,
  onUpdateGame,
  onSelectTaskDossier,
  onLaunchWeaponInSim,
  onResetWorkspace,
  onNotify,
}) => {
  const tasks = activeGame.tasks || [];
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('Mechanics');
  const [newTaskImpact, setNewTaskImpact] = useState(9);
  const [newTaskEffort, setNewTaskEffort] = useState(3);
  const [radarFilter, setRadarFilter] = useState<'All' | 'Now' | 'Next' | 'Later'>('All');

  // GraphRAG state
  const dynamicGraph = useMemo(
    () => buildDynamicGraph(activeGame, simResult, simParams.weapon, fleetStatus.tier1HotfixesDispatched),
    [activeGame, simResult, simParams.weapon, fleetStatus.tier1HotfixesDispatched]
  );
  const [selectedNodeId, setSelectedNodeId] = useState('sig-1');
  const selectedNode: GraphNode | undefined =
    dynamicGraph.nodes.find((n) => n.id === selectedNodeId) || dynamicGraph.nodes[0];

  // Live Ops event scheduler
  const [eventTitle, setEventTitle] = useState('');
  const [eventDays, setEventDays] = useState(7);

  // Outcomes logger
  const [outcomeTitle, setOutcomeTitle] = useState('');
  const [outcomePredicted, setOutcomePredicted] = useState('');
  const [outcomeActual, setOutcomeActual] = useState('');

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    soundEngine.playSuccess();
    const task: TaskItem = {
      id: `task-${Date.now()}`,
      title: newTaskTitle.trim(),
      source: 'Studio Backlog',
      category: newTaskCategory,
      priority: newTaskImpact >= 9 ? 'Critical' : newTaskImpact >= 6 ? 'High' : 'Medium',
      status: 'To Do',
      horizon: newTaskImpact >= 8 ? 'Now' : 'Next',
      impact: newTaskImpact,
      effort: newTaskEffort,
      assignee: `${activeGame.studio} PM`,
      description: `Studio idea (${newTaskCategory}) for ${activeGame.name}. Priority P = ${((newTaskImpact * newTaskImpact) / newTaskEffort).toFixed(1)}.`,
      evidence: 'Added directly in live workspace.',
      codeRef: `Source/${activeGame.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}/${newTaskCategory.replace(/\s+/g, '')}.cpp`,
      testValidation: 'Ready for Q32.32 & Cohort simulation',
      tags: [newTaskCategory, 'LiveInput'],
      updated: 'Just now',
    };
    onUpdateGame({
      ...activeGame,
      tasks: [task, ...tasks],
      activityFeed: [
        {
          id: `act-${Date.now()}`,
          actor: 'Studio PM',
          initials: 'SP',
          color: '#0F1D38',
          action: `created backlog ticket "${task.title}"`,
          timestamp: 'Just now',
        },
        ...(activeGame.activityFeed || []),
      ],
    });
    setNewTaskTitle('');
    onNotify('Backlog Updated', `"${task.title}" added to ${task.horizon} Sprint.`);
  };

  const moveHorizon = (id: string, horizon: TaskItem['horizon']) => {
    soundEngine.playClick(460);
    onUpdateGame({
      ...activeGame,
      tasks: tasks.map((t) => (t.id === id ? { ...t, horizon, updated: 'Just now' } : t)),
    });
  };

  // --- BACKLOG VIEW ---
  if (mode === 'BACKLOG') {
    const categories = ['All', ...Array.from(new Set(tasks.map((t) => t.category || t.tags[0] || 'System')))];
    const filtered = tasks.filter((t) => {
      const cat = t.category || t.tags[0] || 'System';
      const matchesCat = categoryFilter === 'All' || cat === categoryFilter;
      const matchesQuery =
        !searchQuery.trim() ||
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesQuery;
    });

    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="clay-card-light p-6 border border-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#DCE4ED]">
            <div className="flex items-center gap-2">
              <ListTodo className="w-5 h-5 text-royal-goldDark" />
              <div>
                <h2 className="text-xl font-black text-royal-navy font-heading">
                  Scored Product Backlog — {activeGame.name}
                </h2>
                <p className="text-xs text-royal-slate">
                  Every idea scored by community impact, engineering effort, and cohort validation.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold bg-royal-champagne text-royal-navy px-3 py-1 rounded-full">
              {filtered.length} Ideas
            </span>
          </div>

          <form onSubmit={handleAddTask} className="clay-inset-light p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
            <div className="sm:col-span-5">
              <label className="text-[11px] font-bold text-royal-navy block mb-1">New Backlog Idea</label>
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="e.g. Squad stims & ammo HUD indicator..."
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="text-[11px] font-bold text-royal-navy block mb-1">Category</label>
              <select
                value={newTaskCategory}
                onChange={(e) => setNewTaskCategory(e.target.value)}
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
              <label className="text-[11px] font-bold text-royal-navy block mb-1">
                Imp {newTaskImpact} / Eff {newTaskEffort}
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={newTaskImpact}
                  onChange={(e) => setNewTaskImpact(Number(e.target.value))}
                  className="w-1/2 bg-white border border-slate-300 rounded-xl px-2 py-2 font-mono font-bold text-royal-navy"
                />
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={newTaskEffort}
                  onChange={(e) => setNewTaskEffort(Number(e.target.value))}
                  className="w-1/2 bg-white border border-slate-300 rounded-xl px-2 py-2 font-mono font-bold text-royal-navy"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="clay-btn clay-btn-navy w-full py-2 text-xs font-bold flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" />
                <span>Add Idea</span>
              </button>
            </div>
          </form>

          {/* Search & Category Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-3.5 h-3.5 text-royal-slate absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter backlog ideas..."
                className="w-full bg-white border border-slate-300 rounded-xl pl-8 pr-3 py-2 text-xs text-royal-navy"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                    categoryFilter === cat ? 'clay-btn-navy text-white' : 'clay-card-sm text-royal-slate'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((task, idx) => (
              <button
                key={task.id}
                onClick={() => onSelectTaskDossier(task)}
                className="clay-card-sm p-4 border border-white text-left hover:border-royal-gold transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] font-mono mb-1.5">
                    <span className="text-royal-goldDark font-bold">#{idx + 1} • {task.horizon}</span>
                    <span className="px-2 py-0.5 rounded-full bg-royal-champagne text-royal-navy font-bold">{task.status}</span>
                  </div>
                  <h3 className="text-sm font-bold text-royal-navy">{task.title}</h3>
                  <p className="text-xs text-royal-slate mt-1 line-clamp-2">{task.description}</p>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-mono pt-2 border-t border-slate-200/80">
                  <span>Impact <strong className="text-emerald-700">{task.impact}</strong></span>
                  <span>Effort <strong className="text-royal-goldDark">{task.effort}</strong></span>
                  <span className="ml-auto font-bold text-royal-navy">{task.category || task.tags[0]}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- ROADMAP VIEW (10x10 RADAR + KANBAN + GRAPHRAG) ---
  if (mode === 'ROADMAP') {
    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="clay-card-light p-6 border border-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#DCE4ED]">
            <div className="flex items-center gap-2">
              <Map className="w-5 h-5 text-royal-goldDark" />
              <div>
                <h2 className="text-xl font-black text-royal-navy font-heading">
                  10×10 Prioritization Radar & Sprint Roadmap — {activeGame.name}
                </h2>
                <p className="text-xs text-royal-slate">
                  Plot ideas by P = Impact² / Effort and drag priorities across Now / Next / Later horizons.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold bg-royal-champagne text-royal-goldDark px-3 py-1 rounded-full">
              P = Impact² / Effort
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 clay-card-sm p-5 border border-white">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono font-bold text-royal-navy uppercase">Cartesian Matrix</span>
                <div className="flex gap-1 text-[10px] font-mono">
                  {(['All', 'Now', 'Next', 'Later'] as const).map((h) => (
                    <button
                      key={h}
                      onClick={() => setRadarFilter(h)}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        radarFilter === h ? 'bg-royal-navy text-white' : 'text-royal-slate'
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative w-full aspect-square clay-inset-light rounded-2xl p-4 overflow-hidden">
                <div className="absolute top-2 left-2 text-[9px] font-mono text-emerald-700 font-bold">QUICK WINS</div>
                <div className="absolute top-2 right-2 text-[9px] font-mono text-royal-navy font-bold">STRATEGIC</div>
                <div className="absolute bottom-2 left-2 text-[9px] font-mono text-royal-slate">FILL-IN</div>
                <div className="absolute bottom-2 right-2 text-[9px] font-mono text-rose-600">TIME SINK</div>
                <div className="absolute top-0 bottom-0 left-1/2 w-px bg-slate-300" />
                <div className="absolute left-0 right-0 top-1/2 h-px bg-slate-300" />

                {tasks
                  .filter((t) => radarFilter === 'All' || t.horizon === radarFilter)
                  .map((t) => {
                    const posX = ((Math.min(10, t.effort) - 1) / 9) * 82 + 9;
                    const posY = (1 - (Math.min(10, t.impact) - 1) / 9) * 82 + 9;
                    const score = ((t.impact * t.impact) / t.effort).toFixed(0);
                    return (
                      <button
                        key={t.id}
                        onClick={() => onSelectTaskDossier(t)}
                        style={{ left: `${posX}%`, top: `${posY}%` }}
                        className="absolute w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full clay-btn-navy text-[10px] font-mono font-bold text-white shadow cursor-pointer hover:scale-125 transition-transform"
                        title={`${t.title} (P=${score})`}
                      >
                        {score}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {(['Now', 'Next', 'Later'] as const).map((horizon) => {
                const col = tasks.filter((t) => t.horizon === horizon);
                return (
                  <div key={horizon} className="clay-card-sm p-4 border border-white flex flex-col">
                    <div className="flex items-center justify-between pb-2 mb-3 border-b border-[#DCE4ED]">
                      <span className="text-xs font-mono font-bold uppercase text-royal-navy">{horizon}</span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full clay-inset-light">{col.length}</span>
                    </div>
                    <div className="space-y-2.5">
                      {col.map((task) => (
                        <div
                          key={task.id}
                          onClick={() => onSelectTaskDossier(task)}
                          className="bg-white/90 p-3 rounded-xl border border-slate-200 text-xs cursor-pointer hover:border-royal-gold"
                        >
                          <div className="font-bold text-royal-navy leading-snug">{task.title}</div>
                          <div className="flex justify-between items-center mt-2 pt-1.5 border-t border-slate-100 text-[10px] font-mono">
                            {horizon !== 'Now' ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveHorizon(task.id, horizon === 'Later' ? 'Next' : 'Now');
                                }}
                                className="text-royal-navy font-bold cursor-pointer"
                              >
                                ← Pull
                              </button>
                            ) : (
                              <span className="text-emerald-700 font-bold">{task.status}</span>
                            )}
                            {horizon !== 'Later' && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveHorizon(task.id, horizon === 'Now' ? 'Next' : 'Later');
                                }}
                                className="text-royal-slate hover:text-royal-navy font-bold cursor-pointer"
                              >
                                Push →
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dynamic GraphRAG AST Topology */}
        <div className="clay-card-light p-6 border border-white space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-royal-navy" />
              <h3 className="text-base font-bold text-royal-navy font-heading">
                GraphRAG Code & Live-Ops Dependency Map
              </h3>
            </div>
            <span className="text-xs font-mono font-bold bg-royal-champagne text-royal-navy px-3 py-1 rounded-full">
              Tarjan SCC Condensed DAG
            </span>
          </div>

          <div className="relative w-full h-[290px] clay-inset-light rounded-2xl p-4 overflow-hidden border border-white">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
              {dynamicGraph.edges.map((edge, idx) => {
                const from = dynamicGraph.nodes.find((n) => n.id === edge.from);
                const to = dynamicGraph.nodes.find((n) => n.id === edge.to);
                if (!from || !to) return null;
                return (
                  <line
                    key={idx}
                    x1={from.x + 12}
                    y1={from.y + 8}
                    x2={to.x + 2}
                    y2={to.y + 8}
                    stroke="#C5A880"
                    strokeWidth="0.7"
                    strokeDasharray="2 1.2"
                  />
                );
              })}
            </svg>
            {dynamicGraph.nodes.map((node) => {
              const isSelected = selectedNode?.id === node.id;
              return (
                <button
                  key={node.id}
                  onClick={() => {
                    soundEngine.playClick(450);
                    setSelectedNodeId(node.id);
                  }}
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                  className={`absolute px-3 py-2 rounded-xl text-xs font-bold max-w-[26%] text-left cursor-pointer border transition-all ${
                    isSelected ? 'clay-btn-navy text-white ring-2 ring-royal-gold z-10' : 'bg-white text-royal-navy border-slate-300'
                  }`}
                >
                  <div className="text-[9px] font-mono opacity-75 uppercase">{node.type}</div>
                  <div className="truncate">{node.label}</div>
                </button>
              );
            })}
          </div>

          {selectedNode && (
            <div className="clay-card-sm p-3.5 text-xs border border-white">
              <div className="font-bold text-royal-navy">{selectedNode.label}</div>
              <div className="text-royal-slate mt-0.5">{selectedNode.details}</div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- LIVE OPS VIEW ---
  if (mode === 'LIVE_OPS') {
    const handleScheduleEvent = (e: React.FormEvent) => {
      e.preventDefault();
      if (!eventTitle.trim()) return;
      soundEngine.playSuccess();
      const banner = `${eventTitle.trim()} launches in ${eventDays} days`;
      onUpdateGame({
        ...activeGame,
        overviewMetrics: activeGame.overviewMetrics
          ? { ...activeGame.overviewMetrics, milestoneBanner: banner }
          : activeGame.overviewMetrics,
        activityFeed: [
          {
            id: `act-${Date.now()}`,
            actor: 'Live Ops',
            initials: 'LO',
            color: '#C5A880',
            action: `scheduled live event "${eventTitle.trim()}" (${eventDays}d window)`,
            timestamp: 'Just now',
          },
          ...(activeGame.activityFeed || []),
        ],
      });
      setEventTitle('');
      onNotify('Live Event Scheduled', `Overview milestone updated to "${banner}".`);
    };

    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 clay-card-light p-6 border border-white space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE4ED]">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-royal-goldDark" />
                <h2 className="text-lg font-black text-royal-navy font-heading">
                  Live Ops Event Scheduler — {activeGame.name}
                </h2>
              </div>
              <span className="text-xs font-mono text-royal-navy font-bold">
                Active: {activeGame.overviewMetrics?.milestoneBanner}
              </span>
            </div>

            <form onSubmit={handleScheduleEvent} className="clay-inset-light p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
              <div className="sm:col-span-6">
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Live Event / Campaign Name</label>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="e.g. Pelican Surge Weekend"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Countdown (Days)</label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={eventDays}
                  onChange={(e) => setEventDays(Number(e.target.value))}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold text-royal-navy"
                />
              </div>
              <div className="sm:col-span-3">
                <button type="submit" className="clay-btn clay-btn-navy w-full py-2 text-xs font-bold">
                  Set Active Event
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {activeGame.recommendations.map((rec) => (
                <div key={rec.id} className="clay-card-sm p-4 border border-white text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-royal-navy text-sm">{rec.title}</span>
                    <span className="text-[10px] font-mono font-bold text-emerald-700">{rec.impactMetric}</span>
                  </div>
                  <p className="text-royal-slate">{rec.solution}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 clay-card-light p-6 border border-white flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#DCE4ED]">
                <div className="flex items-center gap-2">
                  <Server className="w-5 h-5 text-royal-navy" />
                  <h3 className="text-base font-bold text-royal-navy font-heading">Agones Fleet Dispatch</h3>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {hotfixWaveActive ? 'Rolling Update' : 'Fleet Healthy'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center mb-4">
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] font-mono text-royal-slate">Pods</div>
                  <div className="text-lg font-black text-royal-navy font-heading">{fleetStatus.activePods}</div>
                </div>
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] font-mono text-royal-slate">Hotfixes</div>
                  <div className="text-lg font-black text-royal-goldDark font-heading">{fleetStatus.tier1HotfixesDispatched}</div>
                </div>
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] font-mono text-royal-slate">Latency</div>
                  <div className="text-lg font-black text-emerald-700 font-heading">{fleetStatus.lastDeployLatency}</div>
                </div>
              </div>

              <div className="clay-inset-light p-3 rounded-2xl">
                <div className="grid grid-cols-10 gap-1">
                  {Array.from({ length: 60 }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-full aspect-square rounded-sm ${
                        hotfixWaveActive && idx % 3 === 0 ? 'bg-amber-400 animate-ping' : 'bg-emerald-600/85 animate-pulse'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={onTriggerFleetHotfix}
              className="clay-btn clay-btn-navy w-full py-3 text-xs font-bold flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4 text-royal-goldLight" />
              <span>Dispatch Tier-1 Hotfix (&lt; 5ms Zero-Downtime)</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- OUTCOMES VIEW ---
  if (mode === 'OUTCOMES') {
    const outcomes = activeGame.outcomes || [];
    const handleAddOutcome = (e: React.FormEvent) => {
      e.preventDefault();
      if (!outcomeTitle.trim()) return;
      soundEngine.playSuccess();
      const rec: OutcomeRecord = {
        id: `out-${Date.now()}`,
        decisionTitle: outcomeTitle.trim(),
        shippedDate: 'Just logged',
        predictedImpact: outcomePredicted.trim() || '+15% Retention',
        actualImpact: outcomeActual.trim() || '+17% Retention observed',
        accuracyPct: 93,
        status: 'Validated Win',
      };
      onUpdateGame({ ...activeGame, outcomes: [rec, ...outcomes] });
      setOutcomeTitle('');
      setOutcomePredicted('');
      setOutcomeActual('');
      onNotify('Outcome Recorded', 'Prediction vs Actual scorecard updated.');
    };

    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="clay-card-light p-6 border border-white space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-[#DCE4ED]">
            <Target className="w-5 h-5 text-emerald-700" />
            <div>
              <h2 className="text-xl font-black text-royal-navy font-heading">
                Shipped Decision Outcomes — {activeGame.name}
              </h2>
              <p className="text-xs text-royal-slate">
                Close the loop by comparing GameOS forecasts against post-ship telemetry.
              </p>
            </div>
          </div>

          <form onSubmit={handleAddOutcome} className="clay-inset-light p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
            <div className="sm:col-span-4">
              <label className="text-[11px] font-bold text-royal-navy block mb-1">Shipped Decision</label>
              <input
                type="text"
                value={outcomeTitle}
                onChange={(e) => setOutcomeTitle(e.target.value)}
                placeholder="e.g. Full ammo on resupply"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="text-[11px] font-bold text-royal-navy block mb-1">Predicted Impact</label>
              <input
                type="text"
                value={outcomePredicted}
                onChange={(e) => setOutcomePredicted(e.target.value)}
                placeholder="e.g. +14% Satisfaction"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="text-[11px] font-bold text-royal-navy block mb-1">Actual Observed Impact</label>
              <input
                type="text"
                value={outcomeActual}
                onChange={(e) => setOutcomeActual(e.target.value)}
                placeholder="e.g. +16% Positive Steam"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy"
              />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="clay-btn clay-btn-navy w-full py-2 text-xs font-bold">
                Log Outcome
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {outcomes.map((o) => (
              <div key={o.id} className="clay-card-sm p-4 border border-white space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {o.accuracyPct}% Model Accuracy
                  </span>
                  <span className="text-[10px] font-mono text-royal-slate">{o.shippedDate}</span>
                </div>
                <h3 className="text-sm font-bold text-royal-navy">{o.decisionTitle}</h3>
                <div className="text-[11px] text-royal-slate">
                  <strong>Predicted:</strong> {o.predictedImpact}
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold">
                  <strong>Actual:</strong> {o.actualImpact}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- INTEGRATIONS VIEW ---
  if (mode === 'INTEGRATIONS') {
    const integrations = activeGame.integrations || [];
    const toggleIntegration = (id: string) => {
      soundEngine.playClick(520);
      const next = integrations.map((int) =>
        int.id === id ? { ...int, connected: !int.connected, lastSync: !int.connected ? 'Just now' : 'Paused' } : int
      );
      onUpdateGame({ ...activeGame, integrations: next });
      onNotify('Integration Updated', 'Data pipeline connection toggled.');
    };

    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="clay-card-light p-6 border border-white space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-[#DCE4ED]">
            <Plug className="w-5 h-5 text-royal-goldDark" />
            <div>
              <h2 className="text-xl font-black text-royal-navy font-heading">
                Workspace Integrations — {activeGame.name}
              </h2>
              <p className="text-xs text-royal-slate">
                Connect or pause signal crawlers, telemetry streams, PM ticketing, and live server orchestration.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {integrations.map((int) => (
              <div key={int.id} className="clay-card-sm p-4 border border-white flex flex-col justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono font-bold uppercase text-royal-goldDark">{int.category}</span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        int.connected ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {int.connected ? 'Connected' : 'Paused'}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-royal-navy">{int.name}</h3>
                  <p className="text-royal-slate mt-1">{int.details}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200/80">
                  <span className="text-[10px] font-mono text-royal-slate">Sync: {int.lastSync}</span>
                  <button
                    onClick={() => toggleIntegration(int.id)}
                    className={`clay-btn px-3 py-1 text-[11px] font-bold ${
                      int.connected ? 'clay-btn-white text-royal-navy border border-white' : 'clay-btn-navy'
                    }`}
                  >
                    {int.connected ? 'Pause' : 'Connect'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- SETTINGS (FULL REAL-TIME GAME PROFILE & INPUTS) ---
  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex justify-end">
        <button
          onClick={() => {
            onResetWorkspace();
            onNotify('Workspace Reset', 'Restored default game presets.', 'info');
          }}
          className="clay-btn clay-btn-white px-4 py-2 text-xs font-bold text-royal-slate hover:text-royal-navy border border-white flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Workspace Data to Defaults</span>
        </button>
      </div>

      <LiveGameStudioPanel
        activeGame={activeGame}
        onUpdateGame={onUpdateGame}
        onLaunchWeaponInSim={onLaunchWeaponInSim}
        onPromoteRecommendationToTask={(task) => {
          onUpdateGame({ ...activeGame, tasks: [task, ...tasks] });
          onNotify('Promoted to Backlog', `"${task.title}" added to ${task.horizon} sprint.`);
        }}
        onNotify={onNotify}
      />
    </div>
  );
};
