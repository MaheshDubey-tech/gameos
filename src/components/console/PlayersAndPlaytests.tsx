import React, { useState } from 'react';
import {
  Radio,
  Users,
  FlaskConical,
  Plus,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  GamePreset,
  PlayerArchetype,
  PlayerSignal,
  PlaytestSession,
  TaskItem,
} from '../../types';
import { soundEngine } from '../AudioEngine';
import { analyzePlayerSignal } from '../../utils/gameEngine';

interface Props {
  mode: 'SIGNALS' | 'PLAYERS' | 'PLAYTESTS';
  activeGame: GamePreset;
  onUpdateGame: (updated: GamePreset) => void;
  onConvertSignalToTask: (task: TaskItem) => void;
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'warning') => void;
}

export const PlayersAndPlaytests: React.FC<Props> = ({
  mode,
  activeGame,
  onUpdateGame,
  onConvertSignalToTask,
  onNotify,
}) => {
  // SIGNALS STATE
  const [rawFeedbackInput, setRawFeedbackInput] = useState('');
  const [feedbackSource, setFeedbackSource] = useState<PlayerSignal['source']>('reddit');
  const [sanitizerState, setSanitizerState] = useState({
    sanitized: `Stream active for ${activeGame.name}. Defensive prompt-injection filter running.`,
    injections: 0,
    polarity: Number((((activeGame.initialSentiment - 50) / 50)).toFixed(2)),
    tokens: 38,
  });

  // PLAYERS ADD COHORT STATE
  const [newCohortName, setNewCohortName] = useState('');
  const [newCohortMotivation, setNewCohortMotivation] = useState('');
  const [newCohortShare, setNewCohortShare] = useState(15);

  // PLAYTESTS ADD WAVE STATE
  const [ptName, setPtName] = useState('');
  const [ptCohort, setPtCohort] = useState('');
  const [ptParticipants] = useState(100);
  const [ptCompletion, setPtCompletion] = useState(82);
  const [ptFunScore, setPtFunScore] = useState(8.2);
  const [ptFinding, setPtFinding] = useState('');

  const handleIngestSignal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawFeedbackInput.trim()) return;

    const analysis = analyzePlayerSignal(rawFeedbackInput);
    const sig: PlayerSignal = {
      id: `sig-${Date.now()}`,
      source: feedbackSource,
      author: 'Operator_' + Math.floor(Math.random() * 800 + 100),
      sentiment: analysis.sentiment,
      text: analysis.sanitized || '[Blocked Malicious / Empty Signal]',
      upvotes: 1,
      timestamp: 'Live Ingress',
    };

    const nextSentiment = Math.max(5, Math.min(99, activeGame.initialSentiment + Math.round(analysis.polarity * 8)));
    const nextMood = Number((((nextSentiment - 50) / 50)).toFixed(2));
    const kpis = activeGame.kpis!;

    onUpdateGame({
      ...activeGame,
      sampleSignals: [sig, ...activeGame.sampleSignals],
      signalsCount: activeGame.signalsCount + 1,
      initialSentiment: nextSentiment,
      kpis: {
        ...kpis,
        trustScore: Math.max(5, Math.min(99, kpis.trustScore + Math.round(analysis.polarity * 4))),
      },
      overviewMetrics: activeGame.overviewMetrics
        ? {
            ...activeGame.overviewMetrics,
            communityMood: nextMood,
          }
        : activeGame.overviewMetrics,
      activityFeed: [
        {
          id: `act-${Date.now()}`,
          actor: 'Signal Engine',
          initials: 'SE',
          color: '#0F766E',
          action: `ingested ${feedbackSource} signal (${analysis.sentiment}) for ${activeGame.name}`,
          timestamp: 'Just now',
        },
        ...(activeGame.activityFeed || []),
      ],
    });

    setSanitizerState({
      sanitized: analysis.sanitized,
      injections: analysis.injections,
      polarity: analysis.polarity,
      tokens: analysis.tokenCount,
    });

    setRawFeedbackInput('');
    if (analysis.injections > 0) {
      soundEngine.playAlert();
      onNotify('Injection Blocked', `Stripped ${analysis.injections} unsafe instruction/HTML token.`, 'warning');
    } else {
      soundEngine.playSuccess();
      onNotify('Signal Ingested', `Classified as ${analysis.sentiment.toUpperCase()} -> Sentiment ${nextSentiment}%.`);
    }
  };

  const handlePromoteSignal = (sig: PlayerSignal) => {
    soundEngine.playClick(600);
    const task: TaskItem = {
      id: `task-sig-${Date.now()}`,
      title: `Investigate ${sig.source.toUpperCase()}: ${sig.text.slice(0, 48)}${sig.text.length > 48 ? '…' : ''}`,
      source: `${sig.source} Ingress`,
      category: 'Live service',
      priority: sig.sentiment === 'critical' ? 'Critical' : 'High',
      status: 'To Do',
      horizon: sig.sentiment === 'critical' ? 'Now' : 'Next',
      impact: sig.sentiment === 'critical' ? 9 : 7,
      effort: 3,
      assignee: `${activeGame.studio} PM`,
      description: sig.text,
      evidence: `${sig.author} (${sig.upvotes} upvotes)`,
      codeRef: `Source/${activeGame.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}/SignalTriage.cpp`,
      testValidation: 'Queued for RACK Simulation',
      tags: [sig.source, sig.sentiment],
      updated: 'Just now',
    };
    onConvertSignalToTask(task);
  };

  if (mode === 'SIGNALS') {
    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="clay-card-light p-6 border border-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#DCE4ED]">
            <div className="flex items-center gap-2">
              <Radio className="w-5 h-5 text-royal-goldDark" />
              <div>
                <h2 className="text-xl font-black text-royal-navy font-heading">
                  Community Signals & NLP Stream — {activeGame.name}
                </h2>
                <p className="text-xs text-royal-slate">
                  Real-time Discord, Reddit, Steam & Telemetry ingress with automatic prompt-injection sanitization.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              VULN-02 Shield Active
            </span>
          </div>

          <form onSubmit={handleIngestSignal} className="clay-inset-light p-4 rounded-2xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-royal-navy">Stream New Player Feedback Signal:</span>
              <select
                value={feedbackSource}
                onChange={(e) => setFeedbackSource(e.target.value as PlayerSignal['source'])}
                className="bg-white border border-slate-300 text-royal-navy text-xs rounded-xl px-3 py-1.5 font-bold"
              >
                <option value="reddit">Reddit Subreddit</option>
                <option value="discord">Discord Official Guild</option>
                <option value="steam">Steam Verified Reviews</option>
                <option value="gameplay">Gameplay Telemetry</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={rawFeedbackInput}
              onChange={(e) => setRawFeedbackInput(e.target.value)}
              placeholder={`Paste player post or telemetry alert for ${activeGame.name}...`}
              className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy font-medium resize-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-royal-slate">
                Sanitized Preview: <em className="text-royal-navy">{sanitizerState.sanitized.slice(0, 65)}</em>
              </span>
              <button type="submit" className="clay-btn clay-btn-navy px-5 py-2 text-xs font-bold">
                Ingest & Score Signal
              </button>
            </div>
          </form>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
            <div className="clay-card-sm p-3">
              <div className="text-[10px] font-mono uppercase text-royal-slate">Injections Blocked</div>
              <div className="text-xl font-black text-emerald-700 font-heading">{sanitizerState.injections}</div>
            </div>
            <div className="clay-card-sm p-3">
              <div className="text-[10px] font-mono uppercase text-royal-slate">Signal Polarity</div>
              <div className={`text-xl font-black font-heading ${sanitizerState.polarity < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {sanitizerState.polarity}
              </div>
            </div>
            <div className="clay-card-sm p-3">
              <div className="text-[10px] font-mono uppercase text-royal-slate">Game Sentiment</div>
              <div className="text-xl font-black text-royal-navy font-heading">{activeGame.initialSentiment}%</div>
            </div>
            <div className="clay-card-sm p-3">
              <div className="text-[10px] font-mono uppercase text-royal-slate">Total Indexed</div>
              <div className="text-xl font-black text-royal-goldDark font-heading">{activeGame.signalsCount.toLocaleString()}</div>
            </div>
          </div>

          <div className="space-y-3">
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
                    onClick={() => handlePromoteSignal(sig)}
                    className="clay-btn clay-btn-white px-2.5 py-1 text-[10px] font-bold text-royal-navy border border-white"
                  >
                    → Backlog Task
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'PLAYERS') {
    const weightedChurn = activeGame.archetypes.length
      ? Math.round(activeGame.archetypes.reduce((sum, a) => sum + (a.churnRisk * a.share) / 100, 0))
      : 25;

    const handleAddCohort = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newCohortName.trim()) return;
      soundEngine.playSuccess();
      const cohort: PlayerArchetype = {
        id: `arch-${Date.now()}`,
        name: newCohortName.trim(),
        share: newCohortShare,
        sentimentScore: 70,
        churnRisk: 25,
        primaryMotivation: newCohortMotivation.trim() || 'Balanced progression & social play',
        predictedReaction: 'Added live to studio cohort model for simulation & decision scoring.',
        avatarColor: '#0F1D38',
      };
      onUpdateGame({
        ...activeGame,
        archetypes: [...activeGame.archetypes, cohort],
      });
      setNewCohortName('');
      setNewCohortMotivation('');
      onNotify('Player Cohort Added', `"${cohort.name}" is now active in the Simulator & Boardroom.`);
    };

    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="clay-card-light p-6 border border-white space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#DCE4ED]">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-royal-navy" />
              <div>
                <h2 className="text-xl font-black text-royal-navy font-heading">
                  Cognitive Player Cohorts — {activeGame.name}
                </h2>
                <p className="text-xs text-royal-slate">
                  Tune archetype shares, sentiment, or churn risk in real time, or add a custom player persona.
                </p>
              </div>
            </div>
            <div className="clay-inset-light px-3.5 py-1.5 rounded-xl text-xs font-mono">
              Weighted Churn Risk:{' '}
              <strong className={weightedChurn > 40 ? 'text-rose-600' : 'text-royal-navy'}>{weightedChurn}%</strong>
            </div>
          </div>

          <form onSubmit={handleAddCohort} className="clay-inset-light p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
            <div className="sm:col-span-4">
              <label className="text-[11px] font-bold text-royal-navy block mb-1">New Player Archetype Name</label>
              <input
                type="text"
                value={newCohortName}
                onChange={(e) => setNewCohortName(e.target.value)}
                placeholder="e.g. Solo Extraction Speedrunner"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="text-[11px] font-bold text-royal-navy block mb-1">Primary Motivation</label>
              <input
                type="text"
                value={newCohortMotivation}
                onChange={(e) => setNewCohortMotivation(e.target.value)}
                placeholder="e.g. High-skill solo risk/reward runs"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-royal-navy block mb-1">Share ({newCohortShare}%)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={newCohortShare}
                onChange={(e) => setNewCohortShare(Number(e.target.value))}
                className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 font-mono font-bold text-royal-navy"
              />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="clay-btn clay-btn-navy w-full py-2 text-xs font-bold flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" />
                <span>Add Cohort</span>
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeGame.archetypes.map((arch) => (
              <div key={arch.id} className="clay-card-sm p-4 border border-white space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: arch.avatarColor }} />
                    <span className="font-bold text-royal-navy text-sm">{arch.name}</span>
                  </div>
                  <span className="text-[11px] font-mono font-bold bg-royal-champagne text-royal-navy px-2.5 py-0.5 rounded-full">
                    {arch.share}% of Base
                  </span>
                </div>
                <div className="text-[11px] text-royal-slate">
                  <strong className="text-royal-navy">Motivation:</strong> {arch.primaryMotivation}
                </div>
                <p className="text-[11px] text-royal-slate leading-relaxed">{arch.predictedReaction}</p>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="flex justify-between text-[10px] font-mono mb-1">
                      <span>Sentiment</span>
                      <strong className="text-emerald-700">{arch.sentimentScore}%</strong>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={arch.sentimentScore}
                      onChange={(e) => {
                        const updated = activeGame.archetypes.map((a) =>
                          a.id === arch.id ? { ...a, sentimentScore: Number(e.target.value) } : a
                        );
                        onUpdateGame({ ...activeGame, archetypes: updated });
                      }}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono mb-1">
                      <span>Churn Risk</span>
                      <strong className={arch.churnRisk > 45 ? 'text-rose-600' : 'text-royal-navy'}>{arch.churnRisk}%</strong>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={99}
                      value={arch.churnRisk}
                      onChange={(e) => {
                        const updated = activeGame.archetypes.map((a) =>
                          a.id === arch.id ? { ...a, churnRisk: Number(e.target.value) } : a
                        );
                        onUpdateGame({ ...activeGame, archetypes: updated });
                      }}
                      className="w-full accent-rose-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {weightedChurn > 40 && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-900">
              <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>
                <strong>Cohort Churn Alert:</strong> Weighted churn risk is {weightedChurn}%. Test mitigations in the Simulator tab.
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- PLAYTESTS VIEW ---
  const playtests = activeGame.playtests || [];
  const handleAddPlaytest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ptName.trim()) return;
    soundEngine.playSuccess();
    const nextPt: PlaytestSession = {
      id: `pt-${Date.now()}`,
      name: ptName.trim(),
      cohort: ptCohort.trim() || `${activeGame.genre} Testers`,
      date: 'Today',
      participants: ptParticipants,
      completionRate: ptCompletion,
      funScore: ptFunScore,
      keyFinding: ptFinding.trim() || 'Live playtest metrics logged in studio console.',
      status: 'Completed',
    };
    onUpdateGame({
      ...activeGame,
      playtests: [nextPt, ...playtests],
      activityFeed: [
        {
          id: `act-${Date.now()}`,
          actor: nextPt.cohort,
          initials: 'PT',
          color: '#0F766E',
          action: `completed playtest "${nextPt.name}" (Fun ${nextPt.funScore}/10, Completion ${nextPt.completionRate}%)`,
          timestamp: 'Just now',
        },
        ...(activeGame.activityFeed || []),
      ],
    });
    setPtName('');
    setPtCohort('');
    setPtFinding('');
    onNotify('Playtest Logged', `"${nextPt.name}" saved with ${nextPt.participants} participants.`);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="clay-card-light p-6 border border-white space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#DCE4ED]">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-royal-goldDark" />
            <div>
              <h2 className="text-xl font-black text-royal-navy font-heading">
                Playtest Waves & Cohort Telemetry — {activeGame.name}
              </h2>
              <p className="text-xs text-royal-slate">
                Track active playtests, completion funnels, fun scores, and log new studio waves in real time.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold bg-royal-champagne text-royal-navy px-3 py-1 rounded-full">
            {playtests.length} Sessions Logged
          </span>
        </div>

        <form onSubmit={handleAddPlaytest} className="clay-inset-light p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
          <div className="sm:col-span-3">
            <label className="text-[11px] font-bold text-royal-navy block mb-1">Playtest Wave Name</label>
            <input
              type="text"
              value={ptName}
              onChange={(e) => setPtName(e.target.value)}
              placeholder="e.g. Skyfall Wave 3"
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold text-royal-navy block mb-1">Cohort</label>
            <input
              type="text"
              value={ptCohort}
              onChange={(e) => setPtCohort(e.target.value)}
              placeholder="e.g. Veterans"
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="text-[11px] font-bold text-royal-navy block mb-1">Key Finding</label>
            <input
              type="text"
              value={ptFinding}
              onChange={(e) => setPtFinding(e.target.value)}
              placeholder="What changed in player behavior?"
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold text-royal-navy block mb-1">
              Comp {ptCompletion}% / Fun {ptFunScore}
            </label>
            <div className="flex gap-1.5">
              <input
                type="number"
                min={0}
                max={100}
                value={ptCompletion}
                onChange={(e) => setPtCompletion(Number(e.target.value))}
                className="w-1/2 bg-white border border-slate-300 rounded-xl px-2 py-2 font-mono font-bold text-royal-navy"
              />
              <input
                type="number"
                min={1}
                max={10}
                step={0.1}
                value={ptFunScore}
                onChange={(e) => setPtFunScore(Number(e.target.value))}
                className="w-1/2 bg-white border border-slate-300 rounded-xl px-2 py-2 font-mono font-bold text-royal-navy"
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="clay-btn clay-btn-navy w-full py-2 text-xs font-bold flex items-center justify-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-royal-goldLight" />
              <span>Log Playtest</span>
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {playtests.map((pt) => (
            <div key={pt.id} className="clay-card-sm p-4 border border-white space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-royal-champagne text-royal-goldDark">
                  {pt.status}
                </span>
                <span className="text-[10px] font-mono text-royal-slate">{pt.date}</span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-royal-navy">{pt.name}</h3>
                <div className="text-[11px] text-royal-slate mt-0.5">{pt.cohort} • {pt.participants} players</div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center font-mono">
                <div className="clay-inset-light p-2 rounded-xl">
                  <span className="text-[10px] text-royal-slate block">Completion</span>
                  <strong className="text-royal-navy text-sm">{pt.completionRate}%</strong>
                </div>
                <div className="clay-inset-light p-2 rounded-xl">
                  <span className="text-[10px] text-royal-slate block">Fun Score</span>
                  <strong className="text-emerald-700 text-sm">{pt.funScore}/10</strong>
                </div>
              </div>
              <p className="text-[11px] text-royal-slate leading-relaxed">{pt.keyFinding}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
