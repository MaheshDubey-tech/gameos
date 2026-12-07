import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Bell,
  Plus,
  FileText,
  Volume2,
  VolumeX,
  Menu,
  X,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  CombatSimParams,
  CombatSimResult,
  ConsoleSection,
  GamePreset,
  TaskItem,
} from '../types';
import { WEAPON_PRESETS } from '../data/mockData';
import { soundEngine } from './AudioEngine';
import { ensureGameDefaults, exportAuditDossierMarkdown, runCombatSimulation } from '../utils/gameEngine';
import { SidebarNav } from './console/SidebarNav';
import { OverviewSection } from './console/OverviewSection';
import { BoardroomAndSimulator } from './console/BoardroomAndSimulator';
import { PlayersAndPlaytests } from './console/PlayersAndPlaytests';
import { DecideAndWorkspace } from './console/DecideAndWorkspace';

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

const SECTION_LABELS: Record<ConsoleSection, string> = {
  OVERVIEW: 'Overview',
  BOARDROOM: 'Boardroom',
  BACKLOG: 'Backlog',
  REPORTS: 'Reports',
  SIGNALS: 'Signals',
  PLAYERS: 'Players',
  PLAYTESTS: 'Playtests',
  SIMULATOR: 'Simulator',
  ROADMAP: 'Roadmap',
  LIVE_OPS: 'Live Ops',
  OUTCOMES: 'Outcomes',
  INTEGRATIONS: 'Integrations',
  SETTINGS: 'Settings & Game Inputs',
};

export const MainExecutionPage: React.FC<Props> = ({
  activeGame: rawActiveGame,
  gamesList,
  onSelectGame,
  onUpdateGame,
  onDeleteGame,
  onResetWorkspace,
  onOpenNewGameSetup,
  onNavigateToExamples,
  onBackToIntro,
}) => {
  const activeGame = useMemo(() => ensureGameDefaults(rawActiveGame), [rawActiveGame]);
  const [activeSection, setActiveSection] = useState<ConsoleSection>('OVERVIEW');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [queuedBoardroomPrompt, setQueuedBoardroomPrompt] = useState<string>('');
  const [selectedTaskForDossier, setSelectedTaskForDossier] = useState<TaskItem | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(soundEngine.enabled);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Shared Combat Sim & Fleet state across Overview, Simulator, Roadmap, Live Ops
  const gameWeapons = useMemo(
    () => (activeGame.weapons && activeGame.weapons.length > 0 ? activeGame.weapons : Object.values(WEAPON_PRESETS)),
    [activeGame.weapons]
  );
  const corridorMin = activeGame.designCorridorMin ?? 3.2;
  const corridorMax = activeGame.designCorridorMax ?? 5.4;

  const [simParams, setSimParams] = useState<CombatSimParams>(gameWeapons[0]);
  const [simResult, setSimResult] = useState<CombatSimResult>(() =>
    runCombatSimulation(gameWeapons[0], corridorMin, corridorMax)
  );
  const [hotfixWaveActive, setHotfixWaveActive] = useState(false);
  const [fleetStatus, setFleetStatus] = useState({
    activePods: 1250,
    tier1HotfixesDispatched: 4,
    lastDeployLatency: '3.4ms',
  });

  useEffect(() => {
    const first = gameWeapons[0];
    setSimParams((prev) => {
      const existing = gameWeapons.find((w) => w.weapon === prev.weapon) || first;
      setSimResult(runCombatSimulation(existing, corridorMin, corridorMax));
      return existing;
    });
  }, [activeGame.id, gameWeapons, corridorMin, corridorMax]);

  const pushToast = (title: string, message: string, tone: 'success' | 'info' | 'warning' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const toggleSound = () => {
    soundEngine.enabled = !soundEngine.enabled;
    setSoundEnabled(soundEngine.enabled);
    if (soundEngine.enabled) soundEngine.playClick(560);
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) return;
    setQueuedBoardroomPrompt(q);
    setActiveSection('BOARDROOM');
    setGlobalSearch('');
  };

  const handleTriggerFleetHotfix = () => {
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
      `Hotfix pushed to ${fleetStatus.activePods} pods for ${activeGame.name} in ${latency}.`
    );
    setTimeout(() => setHotfixWaveActive(false), 2600);
  };

  const tasks = activeGame.tasks || [];

  const updateTaskStatus = (taskId: string, status: TaskItem['status']) => {
    soundEngine.playClick(520);
    onUpdateGame({
      ...activeGame,
      tasks: tasks.map((t) => (t.id === taskId ? { ...t, status, updated: 'Just now' } : t)),
    });
    if (selectedTaskForDossier?.id === taskId) {
      setSelectedTaskForDossier({ ...selectedTaskForDossier, status });
    }
  };

  const deleteTask = (taskId: string) => {
    soundEngine.playClick(380);
    onUpdateGame({
      ...activeGame,
      tasks: tasks.filter((t) => t.id !== taskId),
    });
    if (selectedTaskForDossier?.id === taskId) setSelectedTaskForDossier(null);
    pushToast('Task Removed', 'Backlog ticket removed.', 'info');
  };

  return (
    <div className="min-h-screen bg-[#EEF2F6] text-[#0F1D38] flex selection:bg-[#C5A880] selection:text-[#0F1D38]">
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

      {/* LEFT SIDEBAR NAVIGATION */}
      <SidebarNav
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        activeGame={activeGame}
        gamesList={gamesList}
        onSelectGame={onSelectGame}
        onOpenNewGameSetup={onOpenNewGameSetup}
        onDeleteGame={(id) => {
          onDeleteGame(id);
          pushToast('Custom Game Removed', 'Returned to active studio title.', 'info');
        }}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* RIGHT MAIN CONSOLE AREA */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* TOP UTILITY BAR */}
        <header className="sticky top-0 z-30 bg-[#EEF2F6]/95 backdrop-blur-md border-b border-[#D6E0EC] px-4 sm:px-8 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileSidebarOpen(true)}
                className="lg:hidden clay-btn clay-btn-white p-2 border border-white text-royal-navy"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-royal-champagne text-royal-goldDark border border-royal-gold/30">
                  {activeGame.isCustom ? 'Custom' : 'Live'}
                </span>
                <span className="text-sm font-black text-royal-navy font-heading">
                  {SECTION_LABELS[activeSection]}
                </span>
                <span className="hidden md:inline text-xs font-mono text-royal-slate">
                  • {activeGame.studio} · {activeGame.name}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <form onSubmit={handleGlobalSearchSubmit} className="relative hidden sm:block">
                <Search className="w-3.5 h-3.5 text-royal-slate absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search or ask Boardroom..."
                  className="bg-white/90 border border-slate-300 rounded-full pl-8 pr-3 py-1.5 text-xs text-royal-navy w-52 lg:w-64 focus:outline-none focus:ring-2 focus:ring-royal-gold"
                />
              </form>

              <button
                onClick={() => setActiveSection('OVERVIEW')}
                title="Active Alerts"
                className="clay-btn clay-btn-white p-2 text-royal-navy border border-white relative"
              >
                <Bell className="w-3.5 h-3.5" />
                {(activeGame.needsYourCall?.length ?? 0) > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-royal-goldDark" />
                )}
              </button>

              <button
                onClick={toggleSound}
                title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
                className="clay-btn clay-btn-white p-2 text-royal-navy border border-white"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
              </button>

              <button
                onClick={onBackToIntro}
                className="text-xs font-bold text-royal-slate hover:text-royal-navy px-2 cursor-pointer"
              >
                ← Back to site
              </button>

              <button
                onClick={onOpenNewGameSetup}
                className="clay-btn clay-btn-gold px-3.5 py-1.5 text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 text-royal-navy" />
                <span>New Game</span>
              </button>

              <button
                onClick={onNavigateToExamples}
                className="clay-btn clay-btn-navy px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-royal-goldLight" />
                <span className="hidden md:inline">Cases Archive</span>
              </button>
            </div>
          </div>
        </header>

        {/* SECTION CONTENT */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 pb-20">
          {activeSection === 'OVERVIEW' && (
            <OverviewSection
              activeGame={activeGame}
              onUpdateGame={onUpdateGame}
              onNavigateSection={setActiveSection}
              onAskBoardroom={(q) => {
                setQueuedBoardroomPrompt(q);
                setActiveSection('BOARDROOM');
              }}
              onSelectTaskDossier={setSelectedTaskForDossier}
              onNotify={pushToast}
            />
          )}

          {(activeSection === 'BOARDROOM' || activeSection === 'SIMULATOR' || activeSection === 'REPORTS') && (
            <BoardroomAndSimulator
              mode={activeSection}
              activeGame={activeGame}
              initialBoardroomPrompt={queuedBoardroomPrompt}
              onClearBoardroomPrompt={() => setQueuedBoardroomPrompt('')}
              simParams={simParams}
              simResult={simResult}
              onChangeSimParams={(next, res) => {
                setSimParams(next);
                setSimResult(res);
              }}
              onUpdateGame={onUpdateGame}
              onTriggerFleetHotfix={handleTriggerFleetHotfix}
              onNotify={pushToast}
            />
          )}

          {(activeSection === 'SIGNALS' || activeSection === 'PLAYERS' || activeSection === 'PLAYTESTS') && (
            <PlayersAndPlaytests
              mode={activeSection}
              activeGame={activeGame}
              onUpdateGame={onUpdateGame}
              onConvertSignalToTask={(task) => {
                onUpdateGame({ ...activeGame, tasks: [task, ...tasks] });
                pushToast('Signal Converted', `"${task.title}" added to Backlog & Roadmap.`);
              }}
              onNotify={pushToast}
            />
          )}

          {(activeSection === 'BACKLOG' ||
            activeSection === 'ROADMAP' ||
            activeSection === 'LIVE_OPS' ||
            activeSection === 'OUTCOMES' ||
            activeSection === 'INTEGRATIONS' ||
            activeSection === 'SETTINGS') && (
            <DecideAndWorkspace
              mode={activeSection}
              activeGame={activeGame}
              simParams={simParams}
              simResult={simResult}
              fleetStatus={fleetStatus}
              hotfixWaveActive={hotfixWaveActive}
              onTriggerFleetHotfix={handleTriggerFleetHotfix}
              onUpdateGame={onUpdateGame}
              onSelectTaskDossier={setSelectedTaskForDossier}
              onLaunchWeaponInSim={(w) => {
                setSimParams(w);
                setSimResult(runCombatSimulation(w, corridorMin, corridorMax));
                setActiveSection('SIMULATOR');
              }}
              onResetWorkspace={onResetWorkspace}
              onNotify={pushToast}
            />
          )}
        </main>
      </div>

      {/* TASK DOSSIER MODAL */}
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
                <span className="font-bold text-royal-navy">Validation & Playtest Evidence:</span>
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
