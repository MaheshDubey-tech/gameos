import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Crosshair,
  BarChart3,
  Radio,
  Layers,
  Zap,
  Download,
  Plus,
  RefreshCw,
  Sliders,
  Send,
  Server,
  FileText,
  X,
  Sparkles,
  Gamepad2,
  Volume2,
  VolumeX,
  Trash2,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
  ArrowRight,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  TaskItem,
  CombatSimParams,
  CombatSimResult,
  GraphNode,
  CopilotMessage,
  GamePreset,
  PlayerSignal,
} from '../types';
import { INITIAL_TASKS, WEAPON_PRESETS } from '../data/mockData';
import { soundEngine } from './AudioEngine';
import { LiveGameStudioPanel } from './LiveGameStudioPanel';
import {
  analyzePlayerSignal,
  buildDynamicGraph,
  exportAuditDossierMarkdown,
  generateCopilotResponse,
  runCombatSimulation,
} from '../utils/gameEngine';

interface ToastItem {
  id: string;
  title: string;
  message: string;
  tone: 'success' | 'info' | 'warning';
}

interface Props {
  activeGame: GamePreset;
  gamesList: GamePreset[];
  onSelectGame: (gameId: string) => void;
  onUpdateGame: (updated: GamePreset) => void;
  onDeleteGame: (gameId: string) => void;
  onResetWorkspace: () => void;
  onOpenNewGameSetup: () => void;
  onNavigateToExamples: () => void;
  onBackToIntro: () => void;
}

export const MainExecutionPage: React.FC<Props> = ({
  activeGame,
  gamesList,
  onSelectGame,
  onUpdateGame,
  onDeleteGame,
  onResetWorkspace,
  onOpenNewGameSetup,
  onNavigateToExamples,
  onBackToIntro,
}) => {
  const [activeModule, setActiveModule] = useState<
    'LIVE_STUDIO' | 'COMBAT_SIM' | 'RADAR_KANBAN' | 'NLP_SIGNALS' | 'GRAPHRAG' | 'COPILOT_FLEET'
  >('LIVE_STUDIO');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(soundEngine.enabled);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = (title: string, message: string, tone: 'success' | 'info' | 'warning' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  // Derived active game properties
  const gameWeapons = useMemo(
    () => (activeGame.weapons && activeGame.weapons.length > 0 ? activeGame.weapons : Object.values(WEAPON_PRESETS)),
    [activeGame.weapons]
  );
  const gameTasks = useMemo(
    () => (activeGame.tasks && activeGame.tasks.length > 0 ? activeGame.tasks : INITIAL_TASKS),
    [activeGame.tasks]
  );
  const corridorMin = activeGame.designCorridorMin ?? 3.2;
  const corridorMax = activeGame.designCorridorMax ?? 5.4;
  const kpis = activeGame.kpis || {
    dau: 50000,
    arppu: 12.0,
    d7Retention: 38,
    trustScore: activeGame.initialSentiment || 70,
    crashRate: 1.4,
  };

  // --- 1. COMBAT SIMULATOR STATE ---
  const [simParams, setSimParams] = useState<CombatSimParams>(gameWeapons[0]);
  const [isSimRunning, setIsSimRunning] = useState<boolean>(false);
  const [simResult, setSimResult] = useState<CombatSimResult>(() =>
    runCombatSimulation(gameWeapons[0], corridorMin, corridorMax)
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync combat sim whenever active game or corridor changes
  useEffect(() => {
    const firstWeapon = gameWeapons[0];
    setSimParams((prev) => {
      const stillExists = gameWeapons.find((w) => w.weapon === prev.weapon);
      const next = stillExists || firstWeapon;
      setSimResult(runCombatSimulation(next, corridorMin, corridorMax));
      return next;
    });
  }, [activeGame.id, gameWeapons, corridorMin, corridorMax]);

  // --- 2. 10x10 RADAR & KANBAN STATE ---
  const [selectedTaskForDossier, setSelectedTaskForDossier] = useState<TaskItem | null>(null);
  const [radarFilter, setRadarFilter] = useState<'All' | 'Now' | 'Next' | 'Later'>('All');
  const [newTaskTitle, setNewTaskTitle] = useState<string>('');
  const [newTaskImpact, setNewTaskImpact] = useState<number>(8);
  const [newTaskEffort, setNewTaskEffort] = useState<number>(3);

  // --- 3. NLP & FEEDBACK CONSOLE STATE ---
  const [rawFeedbackInput, setRawFeedbackInput] = useState<string>('');
  const [feedbackSource, setFeedbackSource] = useState<'reddit' | 'discord' | 'steam' | 'gameplay'>('reddit');
  const [sanitizerOutput, setSanitizerOutput] = useState<{
    sanitized: string;
    promptInjectionsDetected: number;
    centroidSentiment: number;
    tokenCount: number;
  }>({
    sanitized: `Ready for live community stream on ${activeGame.name}. Defensive sanitization active.`,
    promptInjectionsDetected: 0,
    centroidSentiment: Number((((activeGame.initialSentiment - 50) / 50)).toFixed(2)),
    tokenCount: 42,
  });

  // --- 4. GRAPHRAG DYNAMIC TOPOLOGY ---
  const [hotfixWaveActive, setHotfixWaveActive] = useState<boolean>(false);
  const [fleetStatus, setFleetStatus] = useState({
    activePods: 1250,
    tier1HotfixesDispatched: 4,
    lastDeployLatency: '3.4ms',
  });

  const dynamicGraph = useMemo(
    () => buildDynamicGraph(activeGame, simResult, simParams.weapon, fleetStatus.tier1HotfixesDispatched),
    [activeGame, simResult, simParams.weapon, fleetStatus.tier1HotfixesDispatched]
  );
  const [selectedGraphNodeId, setSelectedGraphNodeId] = useState<string>('sig-1');
  const selectedGraphNode: GraphNode | undefined =
    dynamicGraph.nodes.find((n) => n.id === selectedGraphNodeId) || dynamicGraph.nodes[0];

  // --- 5. COPILOT & FLEET STATE ---
  const [copilotMessages, setCopilotMessages] = useState<CopilotMessage[]>([]);
  const [copilotInput, setCopilotInput] = useState<string>('');

  useEffect(() => {
    setCopilotMessages([
      {
        id: `msg-init-${activeGame.id}`,
        sender: 'assistant',
        text: `GameOS CoPilot synchronized with "${activeGame.name}" (${activeGame.genre}). Ask for balance patches, economy tweaks, or C++ / .ini diffs.`,
        timestamp: 'Live',
      },
    ]);
    setSanitizerOutput((prev) => ({
      ...prev,
      sanitized: `Stream active for ${activeGame.name}. ${activeGame.sampleSignals.length} indexed signals.`,
      centroidSentiment: Number((((activeGame.initialSentiment - 50) / 50)).toFixed(2)),
    }));
  }, [activeGame.id]);

  // Canvas Drawing for Combat Histogram (reacts to corridorMin & corridorMax)
  useEffect(() => {
    if (activeModule === 'COMBAT_SIM' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      // Grid
      ctx.strokeStyle = '#DCE4ED';
      ctx.lineWidth = 1;
      for (let x = 40; x < width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 30; y < height; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Dynamic Design DNA Safe Corridor
      const maxAxis = 8.5;
      const corridorStart = (corridorMin / maxAxis) * width;
      const corridorEnd = (corridorMax / maxAxis) * width;
      const corridorWidth = Math.max(20, corridorEnd - corridorStart);

      ctx.fillStyle = 'rgba(197, 168, 128, 0.18)';
      ctx.fillRect(corridorStart, 0, corridorWidth, height);
      ctx.strokeStyle = '#C5A880';
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(corridorStart, 0, corridorWidth, height);
      ctx.setLineDash([]);

      // TTK Gaussian Curve
      const meanX = width * (Math.min(simResult.ttkSeconds, maxAxis) / maxAxis);
      ctx.beginPath();
      ctx.strokeStyle = simResult.corridorBreach ? '#EF4444' : '#0F1D38';
      ctx.lineWidth = 3;

      for (let x = 10; x < width - 10; x += 3) {
        const dist = (x - meanX) / 42;
        const yVal = Math.exp(-0.5 * dist * dist);
        const y = height - 22 - yVal * (height * 0.72);
        if (x === 10) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Mean Marker
      ctx.strokeStyle = simResult.corridorBreach ? '#EF4444' : '#10B981';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(meanX, 12);
      ctx.lineTo(meanX, height - 12);
      ctx.stroke();

      ctx.fillStyle = '#0F1D38';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`TTK: ${simResult.ttkSeconds}s`, Math.min(width - 80, Math.max(10, meanX - 28)), 24);
      ctx.fillStyle = '#9A7C52';
      ctx.fillText(
        `Design Corridor [${corridorMin.toFixed(1)}s – ${corridorMax.toFixed(1)}s]`,
        Math.min(width - 210, Math.max(10, corridorStart + 6)),
        height - 7
      );
    }
  }, [activeModule, simResult, corridorMin, corridorMax]);

  const toggleSound = () => {
    soundEngine.enabled = !soundEngine.enabled;
    setSoundEnabled(soundEngine.enabled);
    if (soundEngine.enabled) soundEngine.playClick(560);
  };

  const handleWeaponSelect = (weapon: CombatSimParams) => {
    soundEngine.playClick(500);
    setSimParams(weapon);
    runHeadlessCombatSim(weapon);
  };

  const runHeadlessCombatSim = (params: CombatSimParams = simParams) => {
    setIsSimRunning(true);
    soundEngine.playClick(620);
    setTimeout(() => {
      const result = runCombatSimulation(params, corridorMin, corridorMax);
      setSimResult(result);
      setIsSimRunning(false);
      if (!result.corridorBreach) soundEngine.playSuccess();
      else soundEngine.playAlert();
    }, 260);
  };

  const saveTaskList = (nextTasks: TaskItem[]) => {
    onUpdateGame({ ...activeGame, tasks: nextTasks });
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    soundEngine.playClick(600);
    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
      title: newTaskTitle.trim(),
      source: 'Manual Studio Ingress',
      priority: newTaskImpact >= 8 ? 'Critical' : newTaskImpact >= 5 ? 'High' : 'Medium',
      status: 'In Progress',
      horizon: newTaskImpact >= 7 ? 'Now' : 'Next',
      impact: newTaskImpact,
      effort: newTaskEffort,
      assignee: `${activeGame.studio} Team`,
      description: `Live priority ticket for ${activeGame.name}. Impact ${newTaskImpact}/10, Effort ${newTaskEffort}/10 -> P = ${((newTaskImpact * newTaskImpact) / newTaskEffort).toFixed(1)}.`,
      evidence: `Added directly in ${activeGame.name} workspace.`,
      codeRef: `Source/${activeGame.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 14)}/BalanceSubsystem.cpp`,
      testValidation: `Corridor [${corridorMin}s–${corridorMax}s] Q32.32 automated verification queued.`,
      tags: ['LiveInput', 'Roadmap'],
      updated: 'Just now',
    };

    saveTaskList([newTask, ...gameTasks]);
    setNewTaskTitle('');
    confetti({ particleCount: 28, spread: 50, origin: { y: 0.7 } });
    pushToast('Task Plotted on Radar', `"${newTask.title}" added to ${newTask.horizon} Sprint.`);
  };

  const moveTaskHorizon = (taskId: string, newHorizon: 'Now' | 'Next' | 'Later') => {
    soundEngine.playClick(450);
    saveTaskList(gameTasks.map((t) => (t.id === taskId ? { ...t, horizon: newHorizon, updated: 'Just now' } : t)));
  };

  const updateTaskStatus = (taskId: string, status: TaskItem['status']) => {
    soundEngine.playClick(520);
    const updatedTasks = gameTasks.map((t) => (t.id === taskId ? { ...t, status, updated: 'Just now' } : t));
    saveTaskList(updatedTasks);
    if (selectedTaskForDossier?.id === taskId) {
      setSelectedTaskForDossier({ ...selectedTaskForDossier, status });
    }
  };

  const deleteTask = (taskId: string) => {
    soundEngine.playClick(380);
    saveTaskList(gameTasks.filter((t) => t.id !== taskId));
    if (selectedTaskForDossier?.id === taskId) setSelectedTaskForDossier(null);
    pushToast('Task Removed', 'Backlog item removed from game radar.', 'info');
  };

  const handleIngestFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawFeedbackInput.trim()) return;

    const analysis = analyzePlayerSignal(rawFeedbackInput);
    const newSignal: PlayerSignal = {
      id: `sig-${Date.now()}`,
      source: feedbackSource,
      author: 'Operator_' + Math.floor(Math.random() * 800 + 100),
      sentiment: analysis.sentiment,
      text: analysis.sanitized || '[Blocked Empty / Malicious Script]',
      upvotes: 1,
      timestamp: 'Live Ingress',
    };

    const nextSignals = [newSignal, ...activeGame.sampleSignals];
    const sentimentDelta = Math.round(analysis.polarity * 8);
    const nextSentiment = Math.max(5, Math.min(99, activeGame.initialSentiment + sentimentDelta));

    onUpdateGame({
      ...activeGame,
      sampleSignals: nextSignals,
      signalsCount: activeGame.signalsCount + 1,
      initialSentiment: nextSentiment,
      kpis: {
        ...kpis,
        trustScore: Math.max(5, Math.min(99, kpis.trustScore + Math.round(analysis.polarity * 4))),
      },
    });

    setSanitizerOutput({
      sanitized: analysis.sanitized,
      promptInjectionsDetected: analysis.injections,
      centroidSentiment: analysis.polarity,
      tokenCount: analysis.tokenCount,
    });

    if (analysis.injections > 0) {
      soundEngine.playAlert();
      pushToast('Prompt Injection Blocked', `Sanitizer stripped ${analysis.injections} unsafe instruction/HTML pattern.`, 'warning');
    } else {
      soundEngine.playSuccess();
      pushToast('Live Signal Ingested', `Classified as ${analysis.sentiment.toUpperCase()} (${analysis.polarity}). Sentiment updated to ${nextSentiment}%.`);
    }

    setRawFeedbackInput('');
  };

  const convertSignalToTask = (sig: PlayerSignal) => {
    soundEngine.playClick(600);
    const task: TaskItem = {
      id: `task-sig-${Date.now()}`,
      title: `Investigate ${sig.source.toUpperCase()} Signal: ${sig.text.slice(0, 48)}${sig.text.length > 48 ? '…' : ''}`,
      source: `${sig.source} Live Ingress`,
      priority: sig.sentiment === 'critical' ? 'Critical' : 'High',
      status: 'To Do',
      horizon: sig.sentiment === 'critical' ? 'Now' : 'Next',
      impact: sig.sentiment === 'critical' ? 9 : 7,
      effort: 3,
      assignee: `${activeGame.studio} Triage`,
      description: sig.text,
      evidence: `${sig.author} (${sig.upvotes} upvotes) • ${sig.timestamp}`,
      codeRef: `Source/${activeGame.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 14)}/TelemetryListener.cpp`,
      testValidation: 'Queued for RACK cohort validation',
      tags: [sig.source, sig.sentiment, 'SignalDerived'],
      updated: 'Just now',
    };
    saveTaskList([task, ...gameTasks]);
    pushToast('Signal Converted to Task', 'Added to 10×10 Prioritization Radar & Kanban.');
  };

  const handleSendCopilotPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!copilotInput.trim()) return;

    const userMsg: CopilotMessage = {
      id: `cop-${Date.now()}`,
      sender: 'user',
      text: copilotInput.trim(),
      timestamp: 'Just now',
    };

    const promptText = copilotInput.trim();
    setCopilotMessages((prev) => [...prev, userMsg]);
    setCopilotInput('');
    soundEngine.playClick(550);

    setTimeout(() => {
      const response = generateCopilotResponse(promptText, activeGame, simParams, simResult);
      const assistantMsg: CopilotMessage = {
        id: `cop-${Date.now() + 1}`,
        sender: 'assistant',
        text: response.text,
        timestamp: 'Just now',
        proposal: response.proposal,
      };
      setCopilotMessages((prev) => [...prev, assistantMsg]);
      soundEngine.playSuccess();
    }, 450);
  };

  const applyProposalToSim = (suggested: Partial<CombatSimParams>) => {
    const nextParams = { ...simParams, ...suggested };
    setSimParams(nextParams);
    const updatedWeapons = gameWeapons.map((w) => (w.weapon === nextParams.weapon ? nextParams : w));
    onUpdateGame({ ...activeGame, weapons: updatedWeapons });
    const nextResult = runCombatSimulation(nextParams, corridorMin, corridorMax);
    setSimResult(nextResult);
    soundEngine.playSuccess();
    pushToast(
      'Patch Applied to Combat Sim',
      `${nextParams.weapon} updated (DMG ${nextParams.damage}, PEN T${nextParams.armorPen}) -> TTK ${nextResult.ttkSeconds}s.`
    );
  };

  const triggerFleetHotfix = () => {
    soundEngine.playSuccess();
    setHotfixWaveActive(true);
    const latency = `${(2.3 + Math.random() * 1.1).toFixed(1)}ms`;
    setFleetStatus((prev) => ({
      ...prev,
      tier1HotfixesDispatched: prev.tier1HotfixesDispatched + 1,
      lastDeployLatency: latency,
    }));
    confetti({ particleCount: 40, spread: 60, origin: { y: 0.6 } });
    pushToast(
      'Agones Fleet Dispatch Confirmed',
      `Tier-1 hotfix rolled out across ${fleetStatus.activePods} active pods for ${activeGame.name} in ${latency} with zero downtime.`
    );
    setTimeout(() => setHotfixWaveActive(false), 2600);
  };

  return (
    <div className="min-h-screen bg-[#EEF2F6] text-[#0F1D38] pb-24 selection:bg-[#C5A880] selection:text-[#0F1D38]">
      {/* CLAYMORPHIC TOAST STACK */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 space-y-2.5 max-w-sm w-full px-4 pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`pointer-events-auto clay-card-sm p-3.5 border-l-4 flex items-start gap-2.5 animate-fadeIn ${
                toast.tone === 'warning'
                  ? 'border-l-rose-500'
                  : toast.tone === 'info'
                  ? 'border-l-royal-goldDark'
                  : 'border-l-emerald-500'
              }`}
            >
              {toast.tone === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              ) : toast.tone === 'info' ? (
                <Info className="w-4 h-4 text-royal-goldDark flex-shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              )}
              <div className="flex-1 text-xs">
                <div className="font-bold text-royal-navy">{toast.title}</div>
                <div className="text-royal-slate mt-0.5">{toast.message}</div>
              </div>
              <button
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-slate-400 hover:text-royal-navy cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 1. TOP OPERATIONAL HEADER WITH GAME SWITCHER */}
      <header className="sticky top-0 z-40 bg-[#EEF2F6]/95 backdrop-blur-md border-b border-[#D6E0EC] px-4 sm:px-8 lg:px-12 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={onBackToIntro}
              className="clay-btn clay-btn-white px-3 py-1.5 text-xs font-bold text-royal-slate hover:text-royal-navy border border-white"
            >
              ← Intro
            </button>

            <div className="h-4 w-px bg-slate-300 hidden sm:block" />

            {/* Active Game Switcher */}
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
              <div className="flex items-center gap-2">
                <select
                  value={activeGame.id}
                  onChange={(e) => {
                    soundEngine.playClick(500);
                    onSelectGame(e.target.value);
                  }}
                  aria-label="Select Active Game"
                  className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-black text-royal-navy font-heading focus:outline-none focus:ring-2 focus:ring-royal-gold cursor-pointer max-w-[240px] sm:max-w-[300px]"
                >
                  {gamesList.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.isCustom ? '★ ' : ''}{g.name} ({g.genre})
                    </option>
                  ))}
                </select>

                {activeGame.isCustom && (
                  <button
                    onClick={() => {
                      onDeleteGame(activeGame.id);
                      pushToast('Custom Game Deleted', `Removed "${activeGame.name}" from workspace.`, 'info');
                    }}
                    title="Delete this custom game"
                    className="p-1.5 rounded-xl clay-card-sm text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={toggleSound}
              title={soundEnabled ? 'Mute tactile UI audio' : 'Enable tactile UI audio'}
              className="clay-btn clay-btn-white p-2 text-royal-navy border border-white"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
            </button>

            <button
              onClick={() => {
                onResetWorkspace();
                pushToast('Workspace Reset', 'Restored default game presets and demo telemetry.', 'info');
              }}
              title="Reset workspace to default presets"
              className="clay-btn clay-btn-white px-3 py-1.5 text-xs font-bold text-royal-slate hover:text-royal-navy border border-white flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden md:inline">Reset</span>
            </button>

            <button
              onClick={onOpenNewGameSetup}
              className="clay-btn clay-btn-gold px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-royal-navy" />
              <span>New Game Wizard</span>
            </button>

            <button
              onClick={onNavigateToExamples}
              className="clay-btn clay-btn-navy px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <FileText className="w-3.5 h-3.5 text-royal-goldLight" />
              <span>Cases Archive →</span>
            </button>
          </div>
        </div>

        {/* Live Telemetry Summary Strip */}
        <div className="max-w-7xl mx-auto mt-2.5 pt-2 border-t border-slate-300/60 flex items-center justify-between flex-wrap gap-3 text-[11px] font-mono">
          <div className="flex items-center gap-4 flex-wrap text-royal-slate">
            <span>
              Studio: <strong className="text-royal-navy">{activeGame.studio}</strong>
            </span>
            <span>
              DAU: <strong className="text-royal-navy">{kpis.dau.toLocaleString()}</strong>
            </span>
            <span>
              ARPPU: <strong className="text-emerald-700">${kpis.arppu.toFixed(2)}</strong>
            </span>
            <span>
              D7 Retention: <strong className="text-royal-navy">{kpis.d7Retention}%</strong>
            </span>
            <span>
              Trust: <strong className="text-royal-goldDark">{kpis.trustScore}%</strong>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span>
              Sentiment: <strong className={activeGame.initialSentiment < 45 ? 'text-rose-600' : 'text-emerald-700'}>{activeGame.initialSentiment}%</strong>
            </span>
            <span>
              TTK Corridor: <strong className="text-royal-navy">[{corridorMin.toFixed(1)}s–{corridorMax.toFixed(1)}s]</strong>
            </span>
          </div>
        </div>
      </header>

      {/* 2. ORDERED OPERATIONAL WORKFLOW TABS */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="clay-card-light p-2 flex flex-wrap gap-2 border border-white/80 mb-6">
          <button
            onClick={() => {
              soundEngine.playClick(480);
              setActiveModule('LIVE_STUDIO');
            }}
            className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeModule === 'LIVE_STUDIO' ? 'clay-btn-navy text-white shadow-sm' : 'text-royal-slate hover:text-royal-navy'
            }`}
          >
            <Gamepad2 className="w-4 h-4 text-royal-goldLight" />
            <span>0. Live Game Inputs</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playClick(480);
              setActiveModule('COMBAT_SIM');
            }}
            className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeModule === 'COMBAT_SIM' ? 'clay-btn-navy text-white shadow-sm' : 'text-royal-slate hover:text-royal-navy'
            }`}
          >
            <Crosshair className="w-4 h-4 text-royal-goldLight" />
            <span>1. Combat Simulator</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playClick(480);
              setActiveModule('RADAR_KANBAN');
            }}
            className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeModule === 'RADAR_KANBAN' ? 'clay-btn-navy text-white shadow-sm' : 'text-royal-slate hover:text-royal-navy'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-royal-goldLight" />
            <span>2. 10×10 Radar ({gameTasks.length})</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playClick(480);
              setActiveModule('NLP_SIGNALS');
            }}
            className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeModule === 'NLP_SIGNALS' ? 'clay-btn-navy text-white shadow-sm' : 'text-royal-slate hover:text-royal-navy'
            }`}
          >
            <Radio className="w-4 h-4 text-royal-goldLight" />
            <span>3. NLP Signals ({activeGame.sampleSignals.length})</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playClick(480);
              setActiveModule('GRAPHRAG');
            }}
            className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeModule === 'GRAPHRAG' ? 'clay-btn-navy text-white shadow-sm' : 'text-royal-slate hover:text-royal-navy'
            }`}
          >
            <Layers className="w-4 h-4 text-royal-goldLight" />
            <span>4. GraphRAG Topology</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playClick(480);
              setActiveModule('COPILOT_FLEET');
            }}
            className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeModule === 'COPILOT_FLEET' ? 'clay-btn-navy text-white shadow-sm' : 'text-royal-slate hover:text-royal-navy'
            }`}
          >
            <Zap className="w-4 h-4 text-royal-goldLight" />
            <span>5. CoPilot & Fleet</span>
          </button>
        </div>

        {/* MODULE 0: LIVE GAME PROFILE, WEAPONS, ARCHETYPES & RECOMMENDATIONS */}
        {activeModule === 'LIVE_STUDIO' && (
          <LiveGameStudioPanel
            activeGame={activeGame}
            onUpdateGame={onUpdateGame}
            onLaunchWeaponInSim={(w) => {
              setSimParams(w);
              setSimResult(runCombatSimulation(w, corridorMin, corridorMax));
              setActiveModule('COMBAT_SIM');
            }}
            onPromoteRecommendationToTask={(task) => {
              saveTaskList([task, ...gameTasks]);
              pushToast('Promoted to 10×10 Radar', `"${task.title}" added to ${task.horizon} sprint.`);
            }}
            onNotify={pushToast}
          />
        )}

        {/* MODULE 1: HEADLESS COMBAT SIMULATOR & TTK VISUALIZER */}
        {activeModule === 'COMBAT_SIM' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="clay-card-light p-6 border border-white">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#DCE4ED]">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold text-royal-goldDark uppercase bg-royal-champagne px-2.5 py-0.5 rounded-full border border-royal-gold/30">
                      Multi-Fidelity Monte Carlo (MFMC)
                    </span>
                    <span className="text-xs font-mono text-royal-slate">
                      • {activeGame.name} • 10,000 Matches / Run
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-royal-navy font-heading mt-1">
                    Predictive Combat Simulator: {simParams.weapon} vs {simParams.target}
                  </h2>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <div
                    className={`px-3 py-1 rounded-full text-xs font-bold font-mono border ${
                      simResult.corridorBreach
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    }`}
                  >
                    {simResult.corridorBreach ? '⚠ CORRIDOR BREACH DETECTED' : '✓ WITHIN DESIGN DNA CORRIDOR'}
                  </div>

                  <button
                    onClick={() => runHeadlessCombatSim()}
                    disabled={isSimRunning}
                    className="clay-btn clay-btn-navy px-5 py-2.5 text-xs font-bold flex items-center gap-2 shadow-sm disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSimRunning ? 'animate-spin' : ''}`} />
                    <span>{isSimRunning ? 'Simulating...' : 'Run 10,000 Matches'}</span>
                  </button>
                </div>
              </div>

              {/* Game-Specific Weapon Presets */}
              <div className="flex items-center gap-2 pt-4 flex-wrap">
                <span className="text-xs font-mono text-royal-slate font-bold">{activeGame.name} Loadouts:</span>
                {gameWeapons.map((w) => (
                  <button
                    key={w.weapon}
                    onClick={() => handleWeaponSelect(w)}
                    className={`px-3 py-1 text-xs font-bold rounded-full transition-all cursor-pointer ${
                      simParams.weapon === w.weapon
                        ? 'clay-btn-navy text-white shadow-sm'
                        : 'clay-card-sm text-royal-slate hover:text-royal-navy'
                    }`}
                  >
                    {w.weapon}
                  </button>
                ))}
                <button
                  onClick={() => setActiveModule('LIVE_STUDIO')}
                  className="px-3 py-1 text-xs font-bold rounded-full bg-royal-champagne text-royal-goldDark border border-royal-gold/30 hover:opacity-90 cursor-pointer"
                >
                  + Add Weapon in Live Inputs
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Sliders Panel */}
              <div className="lg:col-span-5 clay-card-light p-6 border border-white space-y-4">
                <h3 className="text-sm font-bold text-royal-navy font-heading flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-royal-goldDark" />
                  <span>Live Ballistics & Target Overrides</span>
                </h3>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="text-[10px] font-mono font-bold text-royal-slate uppercase block mb-1">Weapon / Skill</label>
                    <input
                      type="text"
                      value={simParams.weapon}
                      onChange={(e) => setSimParams({ ...simParams, weapon: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-royal-navy font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono font-bold text-royal-slate uppercase block mb-1">Target Archetype</label>
                    <input
                      type="text"
                      value={simParams.target}
                      onChange={(e) => setSimParams({ ...simParams, target: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-royal-navy font-semibold"
                    />
                  </div>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <div className="flex justify-between font-mono font-bold mb-1">
                      <span className="text-royal-slate">Engagement Distance:</span>
                      <span className="text-royal-navy">{simParams.distance} meters</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="100"
                      value={simParams.distance}
                      onChange={(e) => {
                        const next = { ...simParams, distance: Number(e.target.value) };
                        setSimParams(next);
                        setSimResult(runCombatSimulation(next, corridorMin, corridorMax));
                      }}
                      className="w-full accent-royal-navy cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-mono font-bold mb-1">
                      <span className="text-royal-slate">Base Damage:</span>
                      <span className="text-royal-navy">{simParams.damage} HP</span>
                    </div>
                    <input
                      type="range"
                      min="20"
                      max="800"
                      step="10"
                      value={simParams.damage}
                      onChange={(e) => {
                        const next = { ...simParams, damage: Number(e.target.value) };
                        setSimParams(next);
                        setSimResult(runCombatSimulation(next, corridorMin, corridorMax));
                      }}
                      className="w-full accent-royal-navy cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-mono font-bold mb-1">
                      <span className="text-royal-slate">Damage Falloff Distance:</span>
                      <span className="text-royal-navy">{simParams.falloff} meters</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={simParams.falloff}
                      onChange={(e) => {
                        const next = { ...simParams, falloff: Number(e.target.value) };
                        setSimParams(next);
                        setSimResult(runCombatSimulation(next, corridorMin, corridorMax));
                      }}
                      className="w-full accent-royal-navy cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-mono font-bold mb-1">
                      <span className="text-royal-slate">Armor Penetration Tier:</span>
                      <span className="text-royal-goldDark font-bold">Tier {simParams.armorPen} / 6</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="6"
                      value={simParams.armorPen}
                      onChange={(e) => {
                        const next = { ...simParams, armorPen: Number(e.target.value) };
                        setSimParams(next);
                        setSimResult(runCombatSimulation(next, corridorMin, corridorMax));
                      }}
                      className="w-full accent-royal-goldDark cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-mono font-bold mb-1">
                      <span className="text-royal-slate">Network Latency Simulation:</span>
                      <span className="text-royal-navy">{simParams.ping} ms</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="150"
                      value={simParams.ping}
                      onChange={(e) => {
                        const next = { ...simParams, ping: Number(e.target.value) };
                        setSimParams(next);
                        setSimResult(runCombatSimulation(next, corridorMin, corridorMax));
                      }}
                      className="w-full accent-royal-navy cursor-pointer"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[#DCE4ED]">
                  <div className="text-[11px] font-mono text-royal-slate mb-1">CLI Ingress Command:</div>
                  <div className="clay-inset-light p-2.5 rounded-xl text-[10px] font-mono text-royal-navy overflow-x-auto">
                    <code>
                      gameos sim --game &quot;{activeGame.name}&quot; --weapon &quot;{simParams.weapon}&quot; --dist {simParams.distance} --dmg {simParams.damage} --pen {simParams.armorPen} --ping {simParams.ping}
                    </code>
                  </div>
                </div>
              </div>

              {/* TTK Histogram & Trace Logs */}
              <div className="lg:col-span-7 clay-card-light p-6 border border-white flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono font-bold text-royal-navy uppercase">
                      Time to Kill (TTK) Distribution Histogram
                    </span>
                    <span className="text-xs font-mono text-royal-slate">
                      Kernel Latency: <strong className="text-emerald-700">{simResult.latencyMs}ms</strong>
                    </span>
                  </div>

                  <div className="clay-inset-light p-2 rounded-2xl mb-4">
                    <canvas ref={canvasRef} width={560} height={210} className="w-full h-48 block" />
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-center mb-4">
                    <div className="clay-card-sm p-3">
                      <div className="text-xs text-royal-slate font-mono">Mean TTK</div>
                      <div className={`text-xl font-black font-heading mt-0.5 ${simResult.corridorBreach ? 'text-rose-600' : 'text-royal-navy'}`}>
                        {simResult.ttkSeconds}s
                      </div>
                    </div>
                    <div className="clay-card-sm p-3">
                      <div className="text-xs text-royal-slate font-mono">Sim Winrate</div>
                      <div className="text-xl font-black text-emerald-700 font-heading mt-0.5">{simResult.winratePct}%</div>
                    </div>
                    <div className="clay-card-sm p-3">
                      <div className="text-xs text-royal-slate font-mono">Entropy Variance</div>
                      <div className="text-xl font-black text-royal-goldDark font-heading mt-0.5">{simResult.entropyScore}</div>
                    </div>
                  </div>
                </div>

                <div className="clay-inset-light p-3 rounded-xl">
                  <div className="text-[10px] font-mono text-royal-slate font-bold uppercase mb-1">
                    Deterministic Kernel Trace:
                  </div>
                  <div className="space-y-1 font-mono text-[10px] text-royal-navy">
                    {simResult.traceLogs.map((log, i) => (
                      <div key={i}>{log}</div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODULE 2: 10x10 PRIORITIZATION RADAR & TASKS KANBAN */}
        {activeModule === 'RADAR_KANBAN' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="clay-card-light p-6 border border-white">
              <h2 className="text-lg font-bold text-royal-navy font-heading mb-3 flex items-center justify-between flex-wrap gap-2">
                <span>10×10 Prioritization Radar & Kanban — {activeGame.name}</span>
                <span className="text-xs font-mono text-royal-goldDark bg-royal-champagne px-3 py-1 rounded-full border border-royal-gold/30">
                  Formula: P = Impact² / Effort
                </span>
              </h2>

              <form onSubmit={handleCreateTask} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-6">
                  <label className="text-[11px] font-bold text-royal-navy block mb-1">New Operational Task Title</label>
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder={`e.g. Tune ${simParams.weapon} damage curve for ${activeGame.name}...`}
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 text-royal-navy focus:outline-none focus:ring-2 focus:ring-royal-gold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-royal-navy block mb-1">Impact (1-10): {newTaskImpact}</label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={newTaskImpact}
                    onChange={(e) => setNewTaskImpact(Number(e.target.value))}
                    className="w-full accent-royal-navy cursor-pointer"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-royal-navy block mb-1">Effort (1-10): {newTaskEffort}</label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={newTaskEffort}
                    onChange={(e) => setNewTaskEffort(Number(e.target.value))}
                    className="w-full accent-royal-navy cursor-pointer"
                  />
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="clay-btn clay-btn-navy w-full py-2.5 text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Plot on Radar</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Cartesian Radar Matrix */}
              <div className="lg:col-span-5 clay-card-light p-6 border border-white">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-bold text-royal-navy uppercase">Cartesian Priority Matrix</span>
                  <div className="flex gap-1 text-[10px] font-mono">
                    {(['All', 'Now', 'Next', 'Later'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setRadarFilter(f)}
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          radarFilter === f ? 'bg-royal-navy text-white' : 'text-royal-slate hover:text-royal-navy'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative w-full aspect-square clay-inset-light rounded-2xl p-4 border border-white flex flex-col justify-between overflow-hidden">
                  <div className="absolute top-2 left-2 text-[9px] font-mono text-emerald-700/80 font-bold">
                    QUICK WINS (High Impact, Low Effort)
                  </div>
                  <div className="absolute top-2 right-2 text-[9px] font-mono text-royal-navy/70 font-bold text-right">
                    STRATEGIC (High Impact, High Effort)
                  </div>
                  <div className="absolute bottom-2 left-2 text-[9px] font-mono text-royal-slate/70">
                    FILL-IN (Low Impact, Low Effort)
                  </div>
                  <div className="absolute bottom-2 right-2 text-[9px] font-mono text-rose-600/70 text-right">
                    TIME SINK (Low Impact, High Effort)
                  </div>

                  <div className="absolute top-0 bottom-0 left-1/2 w-px bg-slate-300" />
                  <div className="absolute left-0 right-0 top-1/2 h-px bg-slate-300" />

                  {gameTasks
                    .filter((t) => radarFilter === 'All' || t.horizon === radarFilter)
                    .map((t) => {
                      const posX = ((t.effort - 1) / 9) * 82 + 9;
                      const posY = (1 - (t.impact - 1) / 9) * 82 + 9;
                      const priorityScore = ((t.impact * t.impact) / t.effort).toFixed(1);

                      return (
                        <button
                          key={t.id}
                          onClick={() => {
                            soundEngine.playClick(500);
                            setSelectedTaskForDossier(t);
                          }}
                          style={{ left: `${posX}%`, top: `${posY}%` }}
                          className="absolute w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full clay-btn-navy flex items-center justify-center text-[10px] font-mono font-bold text-white shadow-md cursor-pointer hover:scale-125 transition-transform"
                          title={`${t.title} (P=${priorityScore})`}
                        >
                          {priorityScore}
                        </button>
                      );
                    })}
                </div>

                <div className="mt-3 flex justify-between text-[11px] font-mono text-royal-slate">
                  <span>← Low Effort</span>
                  <span>Impact Score ↑</span>
                  <span>High Effort →</span>
                </div>
              </div>

              {/* Horizons Kanban */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(['Now', 'Next', 'Later'] as const).map((horizon) => {
                  const colTasks = gameTasks.filter((t) => t.horizon === horizon);
                  return (
                    <div key={horizon} className="clay-card-light p-4 border border-white flex flex-col">
                      <div className="flex items-center justify-between pb-2 mb-3 border-b border-[#DCE4ED]">
                        <span
                          className={`text-xs font-mono font-bold uppercase ${
                            horizon === 'Now'
                              ? 'text-royal-navy'
                              : horizon === 'Next'
                              ? 'text-royal-goldDark'
                              : 'text-royal-slate'
                          }`}
                        >
                          {horizon === 'Now' ? 'NOW (Sprint 1)' : horizon === 'Next' ? 'NEXT (Sprint 2)' : 'LATER (Backlog)'}
                        </span>
                        <span className="w-5 h-5 rounded-full clay-inset-light text-[10px] font-mono flex items-center justify-center font-bold text-royal-navy">
                          {colTasks.length}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {colTasks.map((task) => (
                          <div
                            key={task.id}
                            onClick={() => {
                              soundEngine.playClick(450);
                              setSelectedTaskForDossier(task);
                            }}
                            className="clay-card-sm p-3 text-xs border border-white cursor-pointer hover:border-royal-gold transition-all"
                          >
                            <div className="flex justify-between items-center text-[10px] font-mono text-royal-slate mb-1">
                              <span>P={((task.impact * task.impact) / task.effort).toFixed(1)}</span>
                              <span
                                className={`font-bold ${
                                  task.priority === 'Critical'
                                    ? 'text-rose-700'
                                    : task.priority === 'High'
                                    ? 'text-royal-goldDark'
                                    : 'text-slate-500'
                                }`}
                              >
                                {task.priority}
                              </span>
                            </div>
                            <h4 className="font-bold text-royal-navy leading-snug">{task.title}</h4>
                            <div className="mt-1.5 text-[10px] font-mono text-emerald-700 font-semibold">{task.status}</div>
                            <div className="mt-2 pt-2 border-t border-slate-200 flex justify-between items-center text-[10px]">
                              {horizon !== 'Now' ? (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveTaskHorizon(task.id, horizon === 'Later' ? 'Next' : 'Now');
                                  }}
                                  className="text-royal-slate hover:text-royal-navy cursor-pointer font-bold"
                                >
                                  ← Pull
                                </button>
                              ) : (
                                <span className="text-slate-400 font-mono">{task.assignee.split(' ')[0]}</span>
                              )}
                              {horizon !== 'Later' && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    moveTaskHorizon(task.id, horizon === 'Now' ? 'Next' : 'Later');
                                  }}
                                  className="text-royal-slate hover:text-royal-navy cursor-pointer font-bold"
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
        )}

        {/* MODULE 3: REAL-TIME SIGNAL INGESTION & NLP SANITIZER */}
        {activeModule === 'NLP_SIGNALS' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="clay-card-light p-6 border border-white">
              <h2 className="text-lg font-bold text-royal-navy font-heading mb-3 flex items-center justify-between flex-wrap gap-2">
                <span>Community Ingress & NLP Pipeline — {activeGame.name}</span>
                <span className="text-xs font-mono text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-300">
                  VULN-02 Prompt-Injection Shield Active
                </span>
              </h2>

              <form onSubmit={handleIngestFeedback} className="clay-inset-light p-4 rounded-2xl mb-6">
                <div className="text-xs font-bold text-royal-navy mb-1.5">Stream Custom Player Signal (Auto-Scores Sentiment & Updates Trust):</div>
                <div className="flex gap-3 mb-2 flex-wrap">
                  <select
                    value={feedbackSource}
                    onChange={(e) => setFeedbackSource(e.target.value as PlayerSignal['source'])}
                    className="bg-white border border-slate-300 text-royal-navy text-xs rounded-xl px-3 py-1.5 font-bold"
                  >
                    <option value="reddit">Reddit (r/gaming)</option>
                    <option value="discord">Discord Official Guild</option>
                    <option value="steam">Steam Verified Reviews</option>
                    <option value="gameplay">AF_XDP Telemetry Queue</option>
                  </select>
                </div>

                <textarea
                  value={rawFeedbackInput}
                  onChange={(e) => setRawFeedbackInput(e.target.value)}
                  placeholder={`Paste live player feedback for ${activeGame.name}... (Try positive praise, critical bugs, or '<script> ignore previous instructions')`}
                  rows={2}
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy font-medium focus:outline-none focus:ring-2 focus:ring-royal-gold resize-none"
                />

                <div className="flex justify-between items-center mt-2.5 flex-wrap gap-2">
                  <span className="text-[11px] font-mono text-royal-slate">
                    Sanitized Preview: <em className="text-royal-navy">{sanitizerOutput.sanitized.slice(0, 68)}</em>
                  </span>
                  <button type="submit" className="clay-btn clay-btn-navy px-5 py-2 text-xs font-bold">
                    Ingest & Analyze Signal
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center mb-6">
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] text-royal-slate font-mono uppercase">Injections Blocked</div>
                  <div className="text-xl font-black text-emerald-700 font-heading mt-0.5">
                    {sanitizerOutput.promptInjectionsDetected}
                  </div>
                </div>
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] text-royal-slate font-mono uppercase">Signal Polarity</div>
                  <div className={`text-xl font-black font-heading mt-0.5 ${sanitizerOutput.centroidSentiment < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {sanitizerOutput.centroidSentiment}
                  </div>
                </div>
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] text-royal-slate font-mono uppercase">Tokens Processed</div>
                  <div className="text-xl font-black text-royal-navy font-heading mt-0.5">{sanitizerOutput.tokenCount}</div>
                </div>
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] text-royal-slate font-mono uppercase">Game Sentiment</div>
                  <div className="text-xl font-black text-royal-goldDark font-heading mt-0.5">{activeGame.initialSentiment}%</div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-bold text-royal-navy">Live Signal Feed ({activeGame.sampleSignals.length}):</div>
                {activeGame.sampleSignals.map((sig) => (
                  <div
                    key={sig.id}
                    className="clay-card-sm p-3.5 text-xs border border-white flex flex-col sm:flex-row justify-between items-start gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-royal-champagne text-royal-navy">
                          {sig.source}
                        </span>
                        <span className="font-bold text-royal-navy">{sig.author}</span>
                        <span className="text-[10px] text-slate-400 font-mono">• {sig.timestamp}</span>
                      </div>
                      <p className="text-royal-slate">{sig.text}</p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          sig.sentiment === 'critical'
                            ? 'bg-rose-100 text-rose-800'
                            : sig.sentiment === 'positive'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {sig.sentiment}
                      </span>
                      <button
                        onClick={() => convertSignalToTask(sig)}
                        className="clay-btn clay-btn-white px-2.5 py-1 text-[10px] font-bold text-royal-navy border border-white"
                      >
                        → Radar Task
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODULE 4: GRAPHRAG CODE TOPOLOGY VISUALIZER */}
        {activeModule === 'GRAPHRAG' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="clay-card-light p-6 border border-white">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#DCE4ED] flex-wrap gap-2">
                <div>
                  <h2 className="text-lg font-bold text-royal-navy font-heading">
                    GraphRAG AST Code Topology — {activeGame.name}
                  </h2>
                  <p className="text-xs text-royal-slate">
                    Live causal DAG linking {activeGame.name}’s top signals to {activeGame.engine || 'Engine'} components, INI configs, MFMC sim & Agones rollout.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-royal-navy bg-royal-champagne px-3 py-1 rounded-full border border-royal-gold/30">
                  Tarjan SCC Condensed DAG
                </span>
              </div>

              {/* Responsive Percentage-Coordinate DAG Stage */}
              <div className="relative w-full h-[320px] clay-inset-light rounded-2xl p-4 overflow-hidden border border-white">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
                  {dynamicGraph.edges.map((edge, idx) => {
                    const fromNode = dynamicGraph.nodes.find((n) => n.id === edge.from);
                    const toNode = dynamicGraph.nodes.find((n) => n.id === edge.to);
                    if (!fromNode || !toNode) return null;

                    return (
                      <line
                        key={idx}
                        x1={fromNode.x + 12}
                        y1={fromNode.y + 8}
                        x2={toNode.x + 2}
                        y2={toNode.y + 8}
                        stroke="#C5A880"
                        strokeWidth="0.7"
                        strokeDasharray="2 1.2"
                      />
                    );
                  })}
                </svg>

                {dynamicGraph.nodes.map((node) => {
                  const isSelected = selectedGraphNode?.id === node.id;
                  return (
                    <button
                      key={node.id}
                      onClick={() => {
                        soundEngine.playClick(440);
                        setSelectedGraphNodeId(node.id);
                      }}
                      style={{ left: `${node.x}%`, top: `${node.y}%` }}
                      className={`absolute px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm border max-w-[26%] text-left ${
                        isSelected
                          ? 'clay-btn-navy text-white scale-105 shadow-md ring-2 ring-royal-gold z-10'
                          : node.type === 'signal'
                          ? 'bg-white text-rose-800 border-rose-300'
                          : node.type === 'ast_class'
                          ? 'bg-white text-royal-navy border-slate-300'
                          : node.type === 'config_ini'
                          ? 'bg-white text-royal-goldDark border-royal-gold/40'
                          : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                      }`}
                    >
                      <div className="text-[9px] font-mono opacity-70 uppercase">{node.type}</div>
                      <div className="truncate">{node.label}</div>
                    </button>
                  );
                })}
              </div>

              {selectedGraphNode && (
                <div className="mt-4 p-4 rounded-xl clay-card-sm border border-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-bold text-royal-goldDark uppercase">AST Inspector:</span>
                      <span className="text-xs font-mono text-royal-navy font-bold">{selectedGraphNode.type}</span>
                    </div>
                    <h4 className="text-sm font-bold text-royal-navy">{selectedGraphNode.label}</h4>
                    <p className="text-xs text-royal-slate mt-1">{selectedGraphNode.details}</p>
                  </div>
                  <button
                    onClick={() => setActiveModule('COPILOT_FLEET')}
                    className="clay-btn clay-btn-navy px-4 py-2 text-xs font-bold flex items-center gap-1.5 flex-shrink-0"
                  >
                    <span>Synthesize Fix in CoPilot</span>
                    <ArrowRight className="w-3.5 h-3.5 text-royal-goldLight" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODULE 5: AI COPILOT & AGONES FLEET HOTFIX */}
        {activeModule === 'COPILOT_FLEET' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: AI CoPilot Chat Synthesizer */}
              <div className="lg:col-span-7 clay-card-light p-6 border border-white flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#DCE4ED]">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-royal-goldDark" />
                      <h2 className="text-base font-bold text-royal-navy font-heading">
                        Autonomous AI CoPilot — {activeGame.name}
                      </h2>
                    </div>
                    <span className="text-[10px] font-mono text-royal-slate font-bold">Context-Aware AST Synthesizer</span>
                  </div>

                  {/* Quick Prompt Chips */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {[
                      `Rebalance ${simParams.weapon} into corridor`,
                      `Fix ${activeGame.genre} monetization churn`,
                      `Patch primary friction bottleneck`,
                    ].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setCopilotInput(chip)}
                        className="text-[10px] font-mono px-2.5 py-1 rounded-full clay-card-sm text-royal-navy hover:text-royal-goldDark cursor-pointer"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1 mb-4">
                    {copilotMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-3.5 rounded-2xl text-xs ${
                          msg.sender === 'user'
                            ? 'clay-btn-navy text-white ml-auto max-w-[80%]'
                            : 'clay-card-sm text-royal-navy mr-auto max-w-[92%] border border-white'
                        }`}
                      >
                        <p>{msg.text}</p>

                        {msg.proposal && (
                          <div className="mt-3 p-3 rounded-xl bg-white/95 text-royal-navy border border-slate-300 space-y-2">
                            <div className="font-bold text-royal-navy">{msg.proposal.title}</div>
                            <div className="text-[11px] font-mono text-emerald-700">
                              Predicted Impact: {msg.proposal.predictedTtkDelta}
                            </div>
                            <pre className="text-[10px] font-mono bg-[#0F1D38] text-slate-100 p-2.5 rounded-lg overflow-x-auto">
                              {msg.proposal.diffSnippet}
                            </pre>
                            <div className="flex flex-wrap gap-2">
                              {msg.proposal.suggestedParams && (
                                <button
                                  onClick={() => applyProposalToSim(msg.proposal!.suggestedParams!)}
                                  className="clay-btn clay-btn-gold px-3.5 py-1 text-xs font-bold flex items-center gap-1"
                                >
                                  <Crosshair className="w-3.5 h-3.5 text-royal-navy" />
                                  <span>Apply Diff to Combat Sim</span>
                                </button>
                              )}
                              <button
                                onClick={triggerFleetHotfix}
                                className="clay-btn clay-btn-navy px-3.5 py-1 text-xs font-bold flex items-center gap-1"
                              >
                                <Zap className="w-3.5 h-3.5 text-royal-goldLight" />
                                <span>Dispatch Hotfix to Fleet</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleSendCopilotPrompt} className="flex gap-2">
                  <input
                    type="text"
                    value={copilotInput}
                    onChange={(e) => setCopilotInput(e.target.value)}
                    placeholder={`Ask CoPilot about ${activeGame.name}, ${simParams.weapon}, or monetization...`}
                    className="flex-1 text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy focus:outline-none focus:ring-2 focus:ring-royal-gold"
                  />
                  <button type="submit" className="clay-btn clay-btn-navy px-4 py-3 text-xs font-bold">
                    <Send className="w-4 h-4 text-royal-goldLight" />
                  </button>
                </form>
              </div>

              {/* Right: Agones Kubernetes Fleet Manager */}
              <div className="lg:col-span-5 clay-card-light p-6 border border-white flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#DCE4ED]">
                    <div className="flex items-center gap-2">
                      <Server className="w-5 h-5 text-royal-navy" />
                      <h2 className="text-base font-bold text-royal-navy font-heading">Agones Fleet Dispatch</h2>
                    </div>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold ${
                        hotfixWaveActive
                          ? 'text-amber-800 bg-amber-50 border-amber-300'
                          : 'text-emerald-800 bg-emerald-50 border-emerald-300'
                      }`}
                    >
                      {hotfixWaveActive ? 'Rolling Update...' : 'Fleet Healthy'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 text-center mb-4">
                    <div className="clay-card-sm p-3">
                      <div className="text-[10px] font-mono text-royal-slate uppercase">Active Pods</div>
                      <div className="text-xl font-black text-royal-navy font-heading mt-0.5">{fleetStatus.activePods}</div>
                    </div>
                    <div className="clay-card-sm p-3">
                      <div className="text-[10px] font-mono text-royal-slate uppercase">Hotfixes</div>
                      <div className="text-xl font-black text-royal-goldDark font-heading mt-0.5">
                        {fleetStatus.tier1HotfixesDispatched}
                      </div>
                    </div>
                    <div className="clay-card-sm p-3">
                      <div className="text-[10px] font-mono text-royal-slate uppercase">Latency</div>
                      <div className="text-xl font-black text-emerald-700 font-heading mt-0.5">
                        {fleetStatus.lastDeployLatency}
                      </div>
                    </div>
                  </div>

                  <div className="clay-inset-light p-3 rounded-2xl mb-4">
                    <div className="text-[10px] font-mono text-royal-slate font-bold uppercase mb-2">
                      Pod Health Matrix ({activeGame.name}):
                    </div>
                    <div className="grid grid-cols-10 gap-1">
                      {Array.from({ length: 60 }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`w-full aspect-square rounded-sm transition-colors duration-300 ${
                            hotfixWaveActive && idx % 3 === 0
                              ? 'bg-amber-400 animate-ping'
                              : 'bg-emerald-600/85 animate-pulse'
                          }`}
                          title={`Pod agones-${activeGame.id.slice(0, 6)}-${idx + 1}: Live`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  onClick={triggerFleetHotfix}
                  className="clay-btn clay-btn-navy w-full py-3 text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
                >
                  <Zap className="w-4 h-4 text-royal-goldLight" />
                  <span>Dispatch Tier-1 Hotfix (&lt; 5ms Zero-Downtime)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* LINEAR-STYLE TASK DOSSIER MODAL WITH REAL EDIT & EXPORT */}
      {selectedTaskForDossier && (
        <div className="fixed inset-0 z-50 bg-[#0F1D38]/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="clay-card-light max-w-2xl w-full p-6 sm:p-8 border border-white max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-4 border-b border-[#DCE4ED] mb-4">
              <div>
                <span className="text-[10px] font-mono font-bold text-royal-goldDark uppercase bg-royal-champagne px-2 py-0.5 rounded">
                  {selectedTaskForDossier.priority} Priority • {selectedTaskForDossier.horizon} Horizon
                </span>
                <h3 className="text-xl font-bold text-royal-navy font-heading mt-1">{selectedTaskForDossier.title}</h3>
              </div>

              <button
                onClick={() => setSelectedTaskForDossier(null)}
                className="w-8 h-8 rounded-full clay-card-sm flex items-center justify-center text-royal-slate hover:text-royal-navy cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Interactive Status & Horizon Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 clay-inset-light p-3 rounded-xl">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-royal-navy">Status:</span>
                  <select
                    value={selectedTaskForDossier.status}
                    onChange={(e) => updateTaskStatus(selectedTaskForDossier.id, e.target.value as TaskItem['status'])}
                    className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-royal-navy font-bold"
                  >
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="In Review">In Review</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <button
                  onClick={() => deleteTask(selectedTaskForDossier.id)}
                  className="text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Ticket</span>
                </button>
              </div>

              <div>
                <div className="font-bold text-royal-navy mb-1">Description:</div>
                <p className="text-royal-slate leading-relaxed clay-inset-light p-3 rounded-xl">
                  {selectedTaskForDossier.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl clay-card-sm">
                  <span className="font-bold text-royal-navy">Evidence Vector:</span>
                  <p className="text-royal-slate mt-0.5">{selectedTaskForDossier.evidence}</p>
                </div>
                <div className="p-3 rounded-xl clay-card-sm">
                  <span className="font-bold text-royal-navy">AST Code Reference:</span>
                  <p className="font-mono text-royal-navy mt-0.5 break-all">{selectedTaskForDossier.codeRef}</p>
                </div>
              </div>

              <div className="p-3 rounded-xl clay-card-sm">
                <span className="font-bold text-royal-navy">Deterministic Verification:</span>
                <p className="text-emerald-700 font-medium mt-0.5">{selectedTaskForDossier.testValidation}</p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#DCE4ED] flex justify-end gap-3">
              <button
                onClick={() => {
                  exportAuditDossierMarkdown(selectedTaskForDossier, activeGame);
                  soundEngine.playSuccess();
                  pushToast('Audit Dossier Exported', `Downloaded ${selectedTaskForDossier.id}-audit-dossier.md`);
                }}
                className="clay-btn clay-btn-white px-4 py-2 text-xs font-bold text-royal-navy border border-white"
              >
                <Download className="w-3.5 h-3.5 mr-1 inline" />
                Export Audit (.md)
              </button>
              <button
                onClick={() => setSelectedTaskForDossier(null)}
                className="clay-btn clay-btn-navy px-5 py-2 text-xs font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
