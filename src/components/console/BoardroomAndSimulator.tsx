import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  Crosshair,
  Sliders,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Download,
  FileBarChart,
  Zap,
  Users,
} from 'lucide-react';
import {
  CombatSimParams,
  CombatSimResult,
  CopilotMessage,
  DecisionInFlight,
  FeatureSimInput,
  GamePreset,
  TaskItem,
} from '../../types';
import { soundEngine } from '../AudioEngine';
import {
  generateCopilotResponse,
  runCombatSimulation,
  simulateFeatureDecision,
} from '../../utils/gameEngine';

interface Props {
  mode: 'BOARDROOM' | 'SIMULATOR' | 'REPORTS';
  activeGame: GamePreset;
  initialBoardroomPrompt?: string;
  onClearBoardroomPrompt?: () => void;
  simParams: CombatSimParams;
  simResult: CombatSimResult;
  onChangeSimParams: (next: CombatSimParams, nextResult: CombatSimResult) => void;
  onUpdateGame: (updated: GamePreset) => void;
  onTriggerFleetHotfix: () => void;
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'warning') => void;
}

export const BoardroomAndSimulator: React.FC<Props> = ({
  mode,
  activeGame,
  initialBoardroomPrompt,
  onClearBoardroomPrompt,
  simParams,
  simResult,
  onChangeSimParams,
  onUpdateGame,
  onTriggerFleetHotfix,
  onNotify,
}) => {
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [promptInput, setPromptInput] = useState('');

  useEffect(() => {
    setMessages([
      {
        id: `br-init-${activeGame.id}`,
        sender: 'assistant',
        text: `Boardroom AI connected to "${activeGame.name}" (${activeGame.studio}). Ask about any feature, balance patch, medal/economy sink, live event, or monetization shift.`,
        timestamp: 'Live',
      },
    ]);
  }, [activeGame.id]);

  const submitBoardroomMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: CopilotMessage = {
      id: `br-u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: 'Just now',
    };
    setMessages((prev) => [...prev, userMsg]);
    soundEngine.playClick(550);

    setTimeout(() => {
      const response = generateCopilotResponse(trimmed, activeGame, simParams, simResult);
      const assistantMsg: CopilotMessage = {
        id: `br-a-${Date.now() + 1}`,
        sender: 'assistant',
        text: response.text,
        timestamp: 'Just now',
        proposal: response.proposal,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      soundEngine.playSuccess();
    }, 350);
  };

  useEffect(() => {
    if (mode === 'BOARDROOM' && initialBoardroomPrompt) {
      submitBoardroomMessage(initialBoardroomPrompt);
      onClearBoardroomPrompt?.();
    }
  }, [mode, initialBoardroomPrompt]);

  const [simSubTab, setSimSubTab] = useState<'DECISION' | 'COMBAT'>('DECISION');
  const [featureInput, setFeatureInput] = useState<FeatureSimInput>({
    title: 'Medal Cap Sink — Planetary Liberation Squad Boosts',
    category: 'Economy',
    description: 'Let capped veterans spend overflow medals on temporary squad-wide mission buffs and campaign banners.',
    monetizationPressure: 1,
    grindHoursRequired: 4,
    powerFantasyDelta: 2,
    engineeringEffort: 3,
  });

  const featureResult = simulateFeatureDecision(featureInput, activeGame);

  const handleSaveDecisionInFlight = () => {
    soundEngine.playSuccess();
    const nextDecision: DecisionInFlight = {
      id: `dec-${Date.now()}`,
      decision: featureInput.title.trim() || 'Untitled Simulation',
      category: featureInput.category === 'Balance Patch' ? 'Balance' : featureInput.category,
      call: featureResult.call,
      score: featureResult.score,
      owner: 'Studio PM',
      ownerInitials: 'SP',
      ownerColor: '#0F1D38',
      updated: 'Just now',
      summary: featureResult.summary,
    };

    const nextActivity = [
      {
        id: `act-${Date.now()}`,
        actor: 'Studio PM',
        initials: 'SP',
        color: '#0F1D38',
        action: `simulated "${nextDecision.decision}" -> ${nextDecision.call} (${nextDecision.score}/100)`,
        timestamp: 'Just now',
      },
      ...(activeGame.activityFeed || []),
    ];

    onUpdateGame({
      ...activeGame,
      decisionsInFlight: [nextDecision, ...(activeGame.decisionsInFlight || [])],
      activityFeed: nextActivity,
    });

    onNotify(
      'Saved to Decisions in Flight',
      `"${nextDecision.decision}" scored ${nextDecision.score}/100 (${nextDecision.call}).`
    );
  };

  const handlePushFeatureToBacklog = () => {
    soundEngine.playSuccess();
    const newTask: TaskItem = {
      id: `task-sim-${Date.now()}`,
      title: featureInput.title.trim() || 'Simulated Feature',
      source: 'Decision Simulator',
      category: featureInput.category,
      priority: featureResult.score >= 72 ? 'High' : 'Medium',
      status: 'To Do',
      horizon: featureResult.score >= 72 ? 'Now' : 'Next',
      impact: Math.max(1, Math.min(20, Math.round(featureResult.score / 8))),
      effort: featureInput.engineeringEffort,
      assignee: `${activeGame.studio} PM`,
      description: featureInput.description,
      evidence: `Simulated Score: ${featureResult.score}/100 (${featureResult.call}) • Retention ${featureResult.retentionDeltaPct >= 0 ? '+' : ''}${featureResult.retentionDeltaPct}%`,
      codeRef: `Source/${activeGame.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}/SimulatedFeature.cpp`,
      testValidation: featureResult.summary,
      tags: [featureInput.category, featureResult.call],
      updated: 'Just now',
    };

    onUpdateGame({
      ...activeGame,
      tasks: [newTask, ...(activeGame.tasks || [])],
    });
    onNotify('Pushed to Backlog', `"${newTask.title}" added to ${newTask.horizon} sprint.`);
  };

  const [isCombatSimRunning, setIsCombatSimRunning] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const corridorMin = activeGame.designCorridorMin ?? 3.2;
  const corridorMax = activeGame.designCorridorMax ?? 5.4;
  const weapons = activeGame.weapons || [simParams];

  useEffect(() => {
    if (mode === 'SIMULATOR' && simSubTab === 'COMBAT' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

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
  }, [mode, simSubTab, simResult, corridorMin, corridorMax]);

  const runCombatNow = (params: CombatSimParams = simParams) => {
    setIsCombatSimRunning(true);
    soundEngine.playClick(600);
    setTimeout(() => {
      const res = runCombatSimulation(params, corridorMin, corridorMax);
      onChangeSimParams(params, res);
      setIsCombatSimRunning(false);
      if (!res.corridorBreach) soundEngine.playSuccess();
      else soundEngine.playAlert();
    }, 220);
  };

  if (mode === 'BOARDROOM') {
    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="clay-card-light p-6 border border-white">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DCE4ED] mb-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-royal-goldDark" />
              <div>
                <h2 className="text-xl font-black text-royal-navy font-heading">
                  GameOS Boardroom — {activeGame.name}
                </h2>
                <p className="text-xs text-royal-slate">
                  Ask executive product, monetization, live-ops, or combat balance questions backed by live cohort models.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold bg-royal-champagne text-royal-goldDark px-3 py-1 rounded-full border border-royal-gold/30">
              Multi-Cohort AI Advisory
            </span>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {[
              `Should we put an Exosuit or premium unit in a paid Warbond for ${activeGame.name}?`,
              `Simulate a medal / progression cap sink for capped veterans`,
              `How do we fix: ${activeGame.primaryFriction || 'late-game churn'}?`,
              `Rebalance ${simParams.weapon} inside the Design Corridor`,
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => submitBoardroomMessage(chip)}
                className="text-[11px] font-mono px-3 py-1.5 rounded-full clay-card-sm text-royal-navy hover:text-royal-goldDark cursor-pointer"
              >
                + {chip}
              </button>
            ))}
          </div>

          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 mb-4 clay-inset-light p-4 rounded-2xl">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3.5 rounded-2xl text-xs ${
                  msg.sender === 'user'
                    ? 'clay-btn-navy text-white ml-auto max-w-[80%]'
                    : 'clay-card-sm text-royal-navy mr-auto max-w-[92%] border border-white'
                }`}
              >
                <p className="leading-relaxed">{msg.text}</p>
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
                          onClick={() => {
                            const next = { ...simParams, ...msg.proposal!.suggestedParams! };
                            const res = runCombatSimulation(next, corridorMin, corridorMax);
                            onChangeSimParams(next, res);
                            onNotify('Applied to Simulator', `${next.weapon} updated -> TTK ${res.ttkSeconds}s`);
                          }}
                          className="clay-btn clay-btn-gold px-3.5 py-1.5 text-xs font-bold flex items-center gap-1"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                          <span>Apply Diff to Simulator</span>
                        </button>
                      )}
                      <button
                        onClick={onTriggerFleetHotfix}
                        className="clay-btn clay-btn-navy px-3.5 py-1.5 text-xs font-bold flex items-center gap-1"
                      >
                        <Zap className="w-3.5 h-3.5 text-royal-goldLight" />
                        <span>Dispatch Hotfix</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitBoardroomMessage(promptInput);
              setPromptInput('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder={`Ask the Boardroom anything about ${activeGame.name}...`}
              className="flex-1 text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy focus:outline-none focus:ring-2 focus:ring-royal-gold"
            />
            <button type="submit" className="clay-btn clay-btn-navy px-5 py-3 text-xs font-bold flex items-center gap-1.5">
              <Send className="w-4 h-4 text-royal-goldLight" />
              <span>Ask</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (mode === 'REPORTS') {
    const downloadExecutiveReport = () => {
      const kpis = activeGame.kpis!;
      const md = `# GameOS Executive Brief — ${activeGame.name}

- **Studio:** ${activeGame.studio}
- **Genre / Stage:** ${activeGame.genre} • ${activeGame.stage}
- **DAU:** ${kpis.dau.toLocaleString()} | **ARPPU:** $${kpis.arppu.toFixed(2)} | **D7 Retention:** ${kpis.d7Retention}%
- **Community Mood:** ${activeGame.overviewMetrics?.communityMood ?? 0} | **Recent Reviews:** ${activeGame.overviewMetrics?.recentReviewsPct ?? 60}%

## Top Decisions in Flight
${(activeGame.decisionsInFlight || []).map((d) => `- **${d.decision}** — ${d.call} (${d.score}/100): ${d.summary}`).join('\n')}

## Top Priority Backlog
${(activeGame.tasks || []).slice(0, 6).map((t, i) => `${i + 1}. **${t.title}** [Impact ${t.impact} / Effort ${t.effort}] — ${t.description}`).join('\n')}
`;
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeGame.id}-executive-brief.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      soundEngine.playSuccess();
      onNotify('Executive Report Exported', `Downloaded ${activeGame.id}-executive-brief.md`);
    };

    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="clay-card-light p-6 border border-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DCE4ED]">
            <div className="flex items-center gap-2.5">
              <FileBarChart className="w-5 h-5 text-royal-goldDark" />
              <div>
                <h2 className="text-xl font-black text-royal-navy font-heading">
                  Executive & Boardroom Reports — {activeGame.name}
                </h2>
                <p className="text-xs text-royal-slate">
                  Auto-compiled snapshot of live KPIs, Decisions in Flight, Player Cohorts, and Shipped Outcomes.
                </p>
              </div>
            </div>
            <button onClick={downloadExecutiveReport} className="clay-btn clay-btn-navy px-4 py-2 text-xs font-bold flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5 text-royal-goldLight" />
              <span>Download Executive Brief (.md)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="clay-card-sm p-4 border border-white">
              <div className="font-mono text-[10px] uppercase text-royal-slate">Decisions Tracked</div>
              <div className="text-2xl font-black text-royal-navy font-heading mt-1">
                {(activeGame.decisionsInFlight || []).length}
              </div>
              <div className="text-[11px] text-emerald-700 mt-1">
                {(activeGame.decisionsInFlight || []).filter((d) => d.call === 'Strong').length} Strong •{' '}
                {(activeGame.decisionsInFlight || []).filter((d) => d.call === 'Likely to backfire').length} Flagged Backfire
              </div>
            </div>
            <div className="clay-card-sm p-4 border border-white">
              <div className="font-mono text-[10px] uppercase text-royal-slate">Scored Backlog Ideas</div>
              <div className="text-2xl font-black text-royal-navy font-heading mt-1">
                {(activeGame.tasks || []).length}
              </div>
              <div className="text-[11px] text-royal-goldDark mt-1">Prioritized by Impact² / Effort</div>
            </div>
            <div className="clay-card-sm p-4 border border-white">
              <div className="font-mono text-[10px] uppercase text-royal-slate">Playtest Waves Logged</div>
              <div className="text-2xl font-black text-royal-navy font-heading mt-1">
                {(activeGame.playtests || []).length}
              </div>
              <div className="text-[11px] text-royal-slate mt-1">Live behavioral verification</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="clay-card-light p-2 border border-white flex flex-wrap gap-2">
        <button
          onClick={() => {
            soundEngine.playClick(480);
            setSimSubTab('DECISION');
          }}
          className={`flex-1 min-w-[220px] py-2.5 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
            simSubTab === 'DECISION' ? 'clay-btn-navy text-white shadow-sm' : 'text-royal-slate hover:text-royal-navy'
          }`}
        >
          <Sliders className="w-4 h-4 text-royal-goldLight" />
          <span>Feature, Economy & Monetization Decision Simulator</span>
        </button>

        <button
          onClick={() => {
            soundEngine.playClick(480);
            setSimSubTab('COMBAT');
          }}
          className={`flex-1 min-w-[220px] py-2.5 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
            simSubTab === 'COMBAT' ? 'clay-btn-navy text-white shadow-sm' : 'text-royal-slate hover:text-royal-navy'
          }`}
        >
          <Crosshair className="w-4 h-4 text-royal-goldLight" />
          <span>Combat & Ballistics Kernel (Q32.32 TTK)</span>
        </button>
      </div>

      {simSubTab === 'DECISION' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 clay-card-light p-6 border border-white space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE4ED]">
              <h2 className="text-lg font-black text-royal-navy font-heading">
                Test Any Game Decision Before Shipping
              </h2>
              <span className="text-[10px] font-mono font-bold text-royal-goldDark bg-royal-champagne px-2.5 py-1 rounded-full">
                Live Cohort Engine
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() =>
                  setFeatureInput({
                    title: 'Medal Cap Sink — Squad Boosts',
                    category: 'Economy',
                    description: 'Spend overflow medals on shared planetary squad buffs.',
                    monetizationPressure: 1,
                    grindHoursRequired: 4,
                    powerFantasyDelta: 2,
                    engineeringEffort: 3,
                  })
                }
                className="clay-card-sm px-2.5 py-1 font-bold text-royal-navy hover:text-royal-goldDark cursor-pointer"
              >
                Medal Sink
              </button>
              <button
                type="button"
                onClick={() =>
                  setFeatureInput({
                    title: 'Exosuit in a Paid Warbond',
                    category: 'Monetization',
                    description: 'Lock major traversal & combat mech exclusively inside premium paid pass.',
                    monetizationPressure: 9,
                    grindHoursRequired: 12,
                    powerFantasyDelta: 1,
                    engineeringEffort: 6,
                  })
                }
                className="clay-card-sm px-2.5 py-1 font-bold text-rose-700 cursor-pointer"
              >
                Paid Exosuit
              </button>
              <button
                type="button"
                onClick={() =>
                  setFeatureInput({
                    title: 'Project Skyfall Extraction Event',
                    category: 'Live Event',
                    description: 'Dynamic orbital drops & limited prestige banner rewards.',
                    monetizationPressure: 2,
                    grindHoursRequired: 3,
                    powerFantasyDelta: 4,
                    engineeringEffort: 4,
                  })
                }
                className="clay-card-sm px-2.5 py-1 font-bold text-emerald-700 cursor-pointer"
              >
                Live Event Surge
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Decision / Proposal Title</label>
                <input
                  type="text"
                  value={featureInput.title}
                  onChange={(e) => setFeatureInput({ ...featureInput, title: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-royal-navy block mb-1">Decision Category</label>
                  <select
                    value={featureInput.category}
                    onChange={(e) =>
                      setFeatureInput({
                        ...featureInput,
                        category: e.target.value as FeatureSimInput['category'],
                      })
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold"
                  >
                    <option value="Feature">Feature</option>
                    <option value="Economy">Economy</option>
                    <option value="Monetization">Monetization</option>
                    <option value="Live Event">Live Event</option>
                    <option value="Balance Patch">Balance Patch</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-royal-navy block mb-1">
                    Engineering Effort: {featureInput.engineeringEffort}/10
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={featureInput.engineeringEffort}
                    onChange={(e) => setFeatureInput({ ...featureInput, engineeringEffort: Number(e.target.value) })}
                    className="w-full accent-royal-navy mt-2 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Proposal Description</label>
                <textarea
                  rows={2}
                  value={featureInput.description}
                  onChange={(e) => setFeatureInput({ ...featureInput, description: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy resize-none"
                />
              </div>

              <div className="clay-inset-light p-4 rounded-2xl space-y-3">
                <div>
                  <div className="flex justify-between font-mono font-bold mb-1">
                    <span className="text-royal-slate">Monetization Paywall Pressure:</span>
                    <span className="text-royal-navy">{featureInput.monetizationPressure} / 10</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={featureInput.monetizationPressure}
                    onChange={(e) => setFeatureInput({ ...featureInput, monetizationPressure: Number(e.target.value) })}
                    className="w-full accent-royal-navy cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between font-mono font-bold mb-1">
                    <span className="text-royal-slate">Grind / Unlock Time Required:</span>
                    <span className="text-royal-navy">{featureInput.grindHoursRequired} hours</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    value={featureInput.grindHoursRequired}
                    onChange={(e) => setFeatureInput({ ...featureInput, grindHoursRequired: Number(e.target.value) })}
                    className="w-full accent-royal-goldDark cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between font-mono font-bold mb-1">
                    <span className="text-royal-slate">Player Power Fantasy Delta:</span>
                    <span className={featureInput.powerFantasyDelta < 0 ? 'text-rose-600' : 'text-emerald-700'}>
                      {featureInput.powerFantasyDelta >= 0 ? `+${featureInput.powerFantasyDelta}` : featureInput.powerFantasyDelta}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-5}
                    max={5}
                    value={featureInput.powerFantasyDelta}
                    onChange={(e) => setFeatureInput({ ...featureInput, powerFantasyDelta: Number(e.target.value) })}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 clay-card-light p-6 border border-white flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#DCE4ED]">
                <div>
                  <div className="text-[10px] font-mono uppercase text-royal-slate">Predicted Decision Call</div>
                  <div className="mt-1 flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                        featureResult.call === 'Strong'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : featureResult.call === 'Risky as written'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}
                    >
                      {featureResult.call === 'Strong' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : featureResult.call === 'Risky as written' ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {featureResult.call}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[10px] font-mono uppercase text-royal-slate">Ship Score</div>
                  <div
                    className={`text-4xl font-black font-heading ${
                      featureResult.score >= 72
                        ? 'text-emerald-700'
                        : featureResult.score >= 45
                        ? 'text-royal-goldDark'
                        : 'text-rose-600'
                    }`}
                  >
                    {featureResult.score}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] font-mono text-royal-slate">Mood Delta</div>
                  <div className={`text-lg font-black font-heading ${featureResult.moodDelta >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {featureResult.moodDelta >= 0 ? `+${featureResult.moodDelta}` : featureResult.moodDelta}
                  </div>
                </div>
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] font-mono text-royal-slate">Retention Impact</div>
                  <div className={`text-lg font-black font-heading ${featureResult.retentionDeltaPct >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {featureResult.retentionDeltaPct >= 0 ? `+${featureResult.retentionDeltaPct}%` : `${featureResult.retentionDeltaPct}%`}
                  </div>
                </div>
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] font-mono text-royal-slate">ARPPU Impact</div>
                  <div className={`text-lg font-black font-heading ${featureResult.arppuDeltaPct >= 0 ? 'text-royal-navy' : 'text-rose-600'}`}>
                    {featureResult.arppuDeltaPct >= 0 ? `+${featureResult.arppuDeltaPct}%` : `${featureResult.arppuDeltaPct}%`}
                  </div>
                </div>
              </div>

              <p className="text-xs text-royal-navy clay-inset-light p-3.5 rounded-xl leading-relaxed font-medium">
                {featureResult.summary}
              </p>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-royal-navy">
                  <Users className="w-3.5 h-3.5 text-royal-goldDark" />
                  <span>Predicted Cohort Reactions ({activeGame.name}):</span>
                </div>
                {featureResult.cohortReactions.map((cr) => (
                  <div key={cr.name} className="clay-card-sm p-3 text-xs border border-white flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-royal-navy">{cr.name}</div>
                      <div className="text-royal-slate text-[11px] mt-0.5">{cr.reaction}</div>
                    </div>
                    <span
                      className={`font-mono font-bold text-[11px] flex-shrink-0 ${
                        cr.sentimentDelta >= 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {cr.sentimentDelta >= 0 ? `+${cr.sentimentDelta}` : cr.sentimentDelta}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                onClick={handleSaveDecisionInFlight}
                className="clay-btn clay-btn-navy flex-1 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-royal-goldLight" />
                <span>Save to Decisions in Flight</span>
              </button>
              <button
                onClick={handlePushFeatureToBacklog}
                className="clay-btn clay-btn-gold flex-1 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-royal-navy" />
                <span>Push to Backlog</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {simSubTab === 'COMBAT' && (
        <div className="space-y-6">
          <div className="clay-card-light p-6 border border-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DCE4ED]">
              <div>
                <h2 className="text-xl font-black text-royal-navy font-heading">
                  Combat & Ballistics Kernel: {simParams.weapon} vs {simParams.target}
                </h2>
                <p className="text-xs text-royal-slate">
                  10,000-match Q32.32 Monte Carlo TTK simulator for weapon & encounter balance.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold font-mono border ${
                    simResult.corridorBreach
                      ? 'bg-rose-100 text-rose-800 border-rose-300'
                      : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  }`}
                >
                  {simResult.corridorBreach ? '⚠ CORRIDOR BREACH' : '✓ CORRIDOR PASS'}
                </span>
                <button
                  onClick={() => runCombatNow()}
                  disabled={isCombatSimRunning}
                  className="clay-btn clay-btn-navy px-4 py-2 text-xs font-bold flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCombatSimRunning ? 'animate-spin' : ''}`} />
                  <span>Run 10,000 Matches</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-4 flex-wrap">
              <span className="text-xs font-mono text-royal-slate font-bold">Loadouts:</span>
              {weapons.map((w) => (
                <button
                  key={w.weapon}
                  onClick={() => runCombatNow(w)}
                  className={`px-3 py-1 text-xs font-bold rounded-full cursor-pointer ${
                    simParams.weapon === w.weapon ? 'clay-btn-navy text-white' : 'clay-card-sm text-royal-slate'
                  }`}
                >
                  {w.weapon}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 clay-card-light p-6 border border-white space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-mono text-royal-slate block mb-1">Weapon / Skill</label>
                  <input
                    type="text"
                    value={simParams.weapon}
                    onChange={(e) => onChangeSimParams({ ...simParams, weapon: e.target.value }, simResult)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 font-semibold text-royal-navy"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-royal-slate block mb-1">Target</label>
                  <input
                    type="text"
                    value={simParams.target}
                    onChange={(e) => onChangeSimParams({ ...simParams, target: e.target.value }, simResult)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 font-semibold text-royal-navy"
                  />
                </div>
              </div>

              {[
                { label: 'Engagement Distance', key: 'distance' as const, min: 5, max: 100, step: 1, unit: 'm' },
                { label: 'Base Damage', key: 'damage' as const, min: 20, max: 800, step: 10, unit: ' HP' },
                { label: 'Falloff Range', key: 'falloff' as const, min: 10, max: 100, step: 1, unit: 'm' },
                { label: 'Armor Penetration', key: 'armorPen' as const, min: 1, max: 6, step: 1, unit: ' Tier' },
                { label: 'Netcode Ping', key: 'ping' as const, min: 5, max: 150, step: 1, unit: 'ms' },
              ].map((ctrl) => (
                <div key={ctrl.key}>
                  <div className="flex justify-between font-mono font-bold mb-1">
                    <span className="text-royal-slate">{ctrl.label}:</span>
                    <span className="text-royal-navy">
                      {simParams[ctrl.key]}
                      {ctrl.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={simParams[ctrl.key]}
                    onChange={(e) => {
                      const next = { ...simParams, [ctrl.key]: Number(e.target.value) };
                      onChangeSimParams(next, runCombatSimulation(next, corridorMin, corridorMax));
                    }}
                    className="w-full accent-royal-navy cursor-pointer"
                  />
                </div>
              ))}
            </div>

            <div className="lg:col-span-7 clay-card-light p-6 border border-white flex flex-col justify-between space-y-4">
              <div className="clay-inset-light p-2 rounded-2xl">
                <canvas ref={canvasRef} width={560} height={210} className="w-full h-48 block" />
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] font-mono text-royal-slate">Mean TTK</div>
                  <div className={`text-xl font-black font-heading ${simResult.corridorBreach ? 'text-rose-600' : 'text-royal-navy'}`}>
                    {simResult.ttkSeconds}s
                  </div>
                </div>
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] font-mono text-royal-slate">Winrate</div>
                  <div className="text-xl font-black text-emerald-700 font-heading">{simResult.winratePct}%</div>
                </div>
                <div className="clay-card-sm p-3">
                  <div className="text-[10px] font-mono text-royal-slate">Entropy</div>
                  <div className="text-xl font-black text-royal-goldDark font-heading">{simResult.entropyScore}</div>
                </div>
              </div>

              <div className="clay-inset-light p-3 rounded-xl space-y-1 font-mono text-[10px] text-royal-navy">
                {simResult.traceLogs.map((log, i) => (
                  <div key={i}>{log}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
