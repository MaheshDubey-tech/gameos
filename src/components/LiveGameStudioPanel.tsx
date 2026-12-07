import React, { useState } from 'react';
import {
  Sliders,
  Gamepad2,
  Plus,
  Trash2,
  Crosshair,
  Users,
  Sparkles,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import { BacklogRecommendation, CombatSimParams, GameKPIs, GamePreset, TaskItem } from '../types';
import { soundEngine } from './AudioEngine';
import { synthesizeRecommendationsForGame } from '../utils/gameEngine';

interface Props {
  activeGame: GamePreset;
  onUpdateGame: (updated: GamePreset) => void;
  onLaunchWeaponInSim: (weapon: CombatSimParams) => void;
  onPromoteRecommendationToTask: (task: TaskItem) => void;
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'warning') => void;
}

export const LiveGameStudioPanel: React.FC<Props> = ({
  activeGame,
  onUpdateGame,
  onLaunchWeaponInSim,
  onPromoteRecommendationToTask,
  onNotify,
}) => {
  const [newWeaponName, setNewWeaponName] = useState('');
  const [newTargetName, setNewTargetName] = useState('');
  const [newWeaponDmg, setNewWeaponDmg] = useState(380);
  const [newWeaponFalloff, setNewWeaponFalloff] = useState(50);
  const [newWeaponPen, setNewWeaponPen] = useState(4);

  const kpis: GameKPIs = activeGame.kpis || {
    dau: 50000,
    arppu: 12.0,
    d7Retention: 38,
    trustScore: activeGame.initialSentiment || 70,
    crashRate: 1.5,
  };

  const corridorMin = activeGame.designCorridorMin ?? 3.2;
  const corridorMax = activeGame.designCorridorMax ?? 5.4;
  const weapons = activeGame.weapons || [];

  const updateField = <K extends keyof GamePreset>(key: K, value: GamePreset[K]) => {
    onUpdateGame({ ...activeGame, [key]: value });
  };

  const updateKpi = <K extends keyof GameKPIs>(key: K, value: number) => {
    onUpdateGame({
      ...activeGame,
      kpis: { ...kpis, [key]: value },
    });
  };

  const handleAddWeapon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWeaponName.trim()) return;
    soundEngine.playSuccess();

    const newWeapon: CombatSimParams = {
      weapon: newWeaponName.trim(),
      target: newTargetName.trim() || 'Armored Boss',
      distance: 30,
      damage: newWeaponDmg,
      falloff: newWeaponFalloff,
      armorPen: newWeaponPen,
      ping: 24,
    };

    onUpdateGame({
      ...activeGame,
      weapons: [newWeapon, ...weapons],
    });

    setNewWeaponName('');
    setNewTargetName('');
    onNotify(
      'Weapon / Loadout Added',
      `${newWeapon.weapon} vs ${newWeapon.target} is now active in the Headless Combat Simulator.`
    );
  };

  const handleRemoveWeapon = (weaponName: string) => {
    if (weapons.length <= 1) {
      onNotify('Minimum 1 Loadout Required', 'Keep at least one weapon or ability for the Combat Simulator.', 'warning');
      return;
    }
    soundEngine.playClick(420);
    onUpdateGame({
      ...activeGame,
      weapons: weapons.filter((w) => w.weapon !== weaponName),
    });
  };

  const handleUpdateArchetype = (archId: string, patch: { churnRisk?: number; sentimentScore?: number; share?: number }) => {
    const updated = activeGame.archetypes.map((a) => (a.id === archId ? { ...a, ...patch } : a));
    const weightedSentiment = Math.round(
      updated.reduce((acc, a) => acc + (a.sentimentScore * a.share) / 100, 0)
    );
    onUpdateGame({
      ...activeGame,
      archetypes: updated,
      initialSentiment: Math.min(100, Math.max(0, weightedSentiment)),
    });
  };

  const handleResynthesizeRecs = () => {
    soundEngine.playSuccess();
    const fresh = synthesizeRecommendationsForGame(activeGame);
    onUpdateGame({
      ...activeGame,
      recommendations: fresh,
    });
    onNotify(
      'Recommendations Re-Synthesized',
      `Generated ${fresh.length} live PM recommendations tailored to ${activeGame.name}'s current parameters.`
    );
  };

  const handlePromoteRec = (rec: BacklogRecommendation) => {
    soundEngine.playClick(600);
    const priorityMap: Record<BacklogRecommendation['priority'], TaskItem['priority']> = {
      CRITICAL: 'Critical',
      HIGH: 'High',
      MEDIUM: 'Medium',
    };
    const task: TaskItem = {
      id: `task-rec-${Date.now()}`,
      title: rec.title,
      source: 'RACK Live Recommender',
      priority: priorityMap[rec.priority],
      status: 'To Do',
      horizon: rec.priority === 'CRITICAL' ? 'Now' : 'Next',
      impact: rec.priority === 'CRITICAL' ? 10 : 8,
      effort: 3,
      assignee: `${activeGame.studio} PM`,
      description: rec.solution,
      evidence: `${rec.impactMetric} • ${rec.riskAvoided}`,
      codeRef: `Source/${activeGame.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 14)}/LiveOpsPatch.cpp`,
      testValidation: rec.devTimeSaved,
      tags: [rec.category.replace(/\s+/g, ''), 'RACK', 'Promoted'],
      updated: 'Just now',
    };
    onPromoteRecommendationToTask(task);
  };

  // Real-time financial & churn impact calculation from live KPIs
  const weightedChurn = activeGame.archetypes.length
    ? Math.round(activeGame.archetypes.reduce((sum, a) => sum + (a.churnRisk * a.share) / 100, 0))
    : 28;
  const estMonthlyRevUsd = Math.round(kpis.dau * 0.08 * kpis.arppu * 30);
  const projectedUpliftUsd = Math.round(estMonthlyRevUsd * 0.18);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Banner with Real-Time Live Sync Badge */}
      <div className="clay-card-light p-6 border border-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#DCE4ED]">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                REAL-TIME GAME ENGINE BINDING
              </span>
              <span className="text-xs font-mono text-royal-slate">
                Edits instantly sync across Simulator, Radar, GraphRAG & CoPilot
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-royal-navy font-heading mt-2">
              Live Studio Game Inputs: {activeGame.name}
            </h2>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="clay-inset-light px-4 py-2 rounded-2xl text-right">
              <div className="text-[10px] font-mono text-royal-slate uppercase">Est. Monthly Uplift (+18%)</div>
              <div className="text-base font-black text-emerald-700 font-heading">
                +${projectedUpliftUsd.toLocaleString()}/mo
              </div>
            </div>
            <div className="clay-inset-light px-4 py-2 rounded-2xl text-right">
              <div className="text-[10px] font-mono text-royal-slate uppercase">Weighted Churn Risk</div>
              <div className={`text-base font-black font-heading ${weightedChurn > 40 ? 'text-rose-600' : 'text-royal-navy'}`}>
                {weightedChurn}%
              </div>
            </div>
          </div>
        </div>

        {/* Section 1: Real-Time Game Metadata & Telemetry Inputs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
          {/* Left: Game Identity Form */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-royal-navy font-heading">
              <Gamepad2 className="w-4 h-4 text-royal-goldDark" />
              <span>Game Parameters & Live Friction</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Game Title</label>
                <input
                  type="text"
                  value={activeGame.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Studio Name</label>
                <input
                  type="text"
                  value={activeGame.studio}
                  onChange={(e) => updateField('studio', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Genre</label>
                <select
                  value={activeGame.genre}
                  onChange={(e) => updateField('genre', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
                >
                  <option value="Co-op Extraction Shooter">Co-op Extraction Shooter</option>
                  <option value="5v5 Hero Shooter">5v5 Hero Shooter</option>
                  <option value="Open World Survival MMO">Open World Survival MMO</option>
                  <option value="Sci-Fi Battle Royale">Sci-Fi Battle Royale</option>
                  <option value="Action RPG / Looter Slasher">Action RPG / Looter Slasher</option>
                  <option value="Tactical FPS / Squad Military">Tactical FPS / Squad Military</option>
                  <option value="Live-Service Looter Shooter">Live-Service Looter Shooter</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Production Stage</label>
                <select
                  value={activeGame.stage || 'Live-Ops Active (Post-Launch)'}
                  onChange={(e) => updateField('stage', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
                >
                  <option value="Pre-Production Concept">Pre-Production Concept</option>
                  <option value="Closed Alpha / Early Testing">Closed Alpha / Early Testing</option>
                  <option value="Beta / Pre-Launch">Beta / Pre-Launch</option>
                  <option value="Live-Ops Active (Post-Launch)">Live-Ops Active (Post-Launch)</option>
                  <option value="Post-Launch Recovery">Post-Launch Recovery</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Engine</label>
                <input
                  type="text"
                  value={activeGame.engine || 'Unreal Engine 5'}
                  onChange={(e) => updateField('engine', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Monetization Model</label>
                <input
                  type="text"
                  value={activeGame.monetizationModel || 'Seasonal Battle Pass + Cosmetics'}
                  onChange={(e) => updateField('monetizationModel', e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold text-royal-navy block mb-1">
                  Primary Friction / Live-Ops Symptom (Drives Recommendations & CoPilot)
                </label>
                <textarea
                  rows={2}
                  value={activeGame.primaryFriction || ''}
                  onChange={(e) => updateField('primaryFriction', e.target.value)}
                  placeholder="Describe what is causing player churn, review drops, or balance complaints..."
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-medium focus:outline-none focus:ring-2 focus:ring-royal-gold resize-none"
                />
              </div>
            </div>
          </div>

          {/* Right: Live KPIs & Design DNA Corridor Sliders */}
          <div className="lg:col-span-5 clay-inset-light p-5 rounded-2xl space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-royal-navy font-heading">
              <Sliders className="w-4 h-4 text-royal-navy" />
              <span>Live Telemetry KPIs & Design DNA Corridor</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-mono font-bold text-royal-slate uppercase block mb-1">
                  Daily Active Users
                </label>
                <input
                  type="number"
                  min={100}
                  step={1000}
                  value={kpis.dau}
                  onChange={(e) => updateKpi('dau', Math.max(0, Number(e.target.value)))}
                  className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 font-mono font-bold text-royal-navy"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono font-bold text-royal-slate uppercase block mb-1">
                  ARPPU ($ USD)
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={kpis.arppu}
                  onChange={(e) => updateKpi('arppu', Math.max(0, Number(e.target.value)))}
                  className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 font-mono font-bold text-royal-navy"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono font-bold text-royal-slate uppercase block mb-1">
                  D7 Retention: {kpis.d7Retention}%
                </label>
                <input
                  type="range"
                  min={1}
                  max={95}
                  value={kpis.d7Retention}
                  onChange={(e) => updateKpi('d7Retention', Number(e.target.value))}
                  className="w-full accent-royal-navy cursor-pointer"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono font-bold text-royal-slate uppercase block mb-1">
                  Trust Score: {kpis.trustScore}%
                </label>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={kpis.trustScore}
                  onChange={(e) => updateKpi('trustScore', Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Design DNA TTK Corridor */}
            <div className="pt-3 border-t border-slate-300/70 space-y-2.5 text-xs">
              <div className="flex items-center justify-between font-mono font-bold">
                <span className="text-royal-navy">Combat TTK Design Corridor</span>
                <span className="text-royal-goldDark">
                  [{corridorMin.toFixed(1)}s – {corridorMax.toFixed(1)}s]
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono text-royal-slate block mb-1">
                    Min TTK: {corridorMin.toFixed(1)}s
                  </label>
                  <input
                    type="range"
                    min={1.0}
                    max={6.0}
                    step={0.1}
                    value={corridorMin}
                    onChange={(e) => {
                      const nextMin = Number(e.target.value);
                      onUpdateGame({
                        ...activeGame,
                        designCorridorMin: nextMin,
                        designCorridorMax: Math.max(corridorMax, Number((nextMin + 0.4).toFixed(1))),
                      });
                    }}
                    className="w-full accent-royal-navy cursor-pointer"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono text-royal-slate block mb-1">
                    Max TTK: {corridorMax.toFixed(1)}s
                  </label>
                  <input
                    type="range"
                    min={1.6}
                    max={8.0}
                    step={0.1}
                    value={corridorMax}
                    onChange={(e) => {
                      const nextMax = Number(e.target.value);
                      onUpdateGame({
                        ...activeGame,
                        designCorridorMax: nextMax,
                        designCorridorMin: Math.min(corridorMin, Number((nextMax - 0.4).toFixed(1))),
                      });
                    }}
                    className="w-full accent-royal-goldDark cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Custom Weapons / Abilities Builder for THIS Game */}
      <div className="clay-card-light p-6 border border-white space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#DCE4ED]">
          <div className="flex items-center gap-2">
            <Crosshair className="w-5 h-5 text-royal-goldDark" />
            <div>
              <h3 className="text-base font-bold text-royal-navy font-heading">
                Game Entities: Weapons, Abilities & Boss Targets
              </h3>
              <p className="text-xs text-royal-slate">
                Add your own game’s weapons/skills and immediately benchmark them in the Q32.32 Combat Simulator.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-royal-navy bg-royal-champagne px-3 py-1 rounded-full border border-royal-gold/30">
            {weapons.length} Configured Loadouts
          </span>
        </div>

        {/* Add Weapon Form */}
        <form onSubmit={handleAddWeapon} className="clay-inset-light p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-end text-xs">
          <div className="sm:col-span-3">
            <label className="text-[11px] font-bold text-royal-navy block mb-1">Weapon / Skill Name</label>
            <input
              type="text"
              value={newWeaponName}
              onChange={(e) => setNewWeaponName(e.target.value)}
              placeholder="e.g. Plasma Lance MK-II"
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="text-[11px] font-bold text-royal-navy block mb-1">Target Enemy / Boss</label>
            <input
              type="text"
              value={newTargetName}
              onChange={(e) => setNewTargetName(e.target.value)}
              placeholder="e.g. Apex Leviathan"
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-royal-navy font-semibold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold text-royal-navy block mb-1">Damage ({newWeaponDmg})</label>
            <input
              type="number"
              min={20}
              max={800}
              step={10}
              value={newWeaponDmg}
              onChange={(e) => setNewWeaponDmg(Number(e.target.value))}
              className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-royal-navy font-mono font-bold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[11px] font-bold text-royal-navy block mb-1">Falloff ({newWeaponFalloff}m) / Pen {newWeaponPen}</label>
            <div className="flex gap-1.5">
              <input
                type="number"
                min={10}
                max={100}
                value={newWeaponFalloff}
                onChange={(e) => setNewWeaponFalloff(Number(e.target.value))}
                className="w-1/2 bg-white border border-slate-300 rounded-xl px-2 py-2 text-royal-navy font-mono font-bold"
              />
              <input
                type="number"
                min={1}
                max={6}
                value={newWeaponPen}
                onChange={(e) => setNewWeaponPen(Math.min(6, Math.max(1, Number(e.target.value))))}
                className="w-1/2 bg-white border border-slate-300 rounded-xl px-2 py-2 text-royal-navy font-mono font-bold"
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="clay-btn clay-btn-navy w-full py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-royal-goldLight" />
              <span>Add Loadout</span>
            </button>
          </div>
        </form>

        {/* Active Weapons Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {weapons.map((w) => (
            <div key={w.weapon} className="clay-card-sm p-4 border border-white flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-royal-navy">{w.weapon}</div>
                    <div className="text-[11px] font-mono text-royal-slate">vs {w.target}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveWeapon(w.weapon)}
                    className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                    title="Remove loadout"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-3 text-[10px] font-mono">
                  <div className="clay-inset-light px-2 py-1.5 rounded-lg text-center">
                    <span className="text-royal-slate block">DMG</span>
                    <strong className="text-royal-navy">{w.damage}</strong>
                  </div>
                  <div className="clay-inset-light px-2 py-1.5 rounded-lg text-center">
                    <span className="text-royal-slate block">FALLOFF</span>
                    <strong className="text-royal-navy">{w.falloff}m</strong>
                  </div>
                  <div className="clay-inset-light px-2 py-1.5 rounded-lg text-center">
                    <span className="text-royal-slate block">PEN</span>
                    <strong className="text-royal-goldDark">T{w.armorPen}</strong>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onLaunchWeaponInSim(w)}
                className="clay-btn clay-btn-white w-full py-2 text-xs font-bold text-royal-navy border border-white flex items-center justify-center gap-1.5"
              >
                <span>Simulate in Combat Engine</span>
                <ArrowRight className="w-3.5 h-3.5 text-royal-goldDark" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Cognitive Player Archetypes & AI Backlog Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Player Archetypes (Live Editable Risk & Sentiment) */}
        <div className="lg:col-span-6 clay-card-light p-6 border border-white space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#DCE4ED]">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-royal-navy" />
              <h3 className="text-base font-bold text-royal-navy font-heading">
                Cognitive Player Archetypes (Live)
              </h3>
            </div>
            <span className="text-xs font-mono font-bold text-royal-slate">
              Avg Sentiment: <strong className="text-royal-navy">{activeGame.initialSentiment}%</strong>
            </span>
          </div>

          <div className="space-y-3">
            {activeGame.archetypes.map((arch) => (
              <div key={arch.id} className="clay-card-sm p-4 border border-white space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: arch.avatarColor }}
                    />
                    <span className="font-bold text-royal-navy">{arch.name}</span>
                  </div>
                  <span className="text-[11px] font-mono font-bold bg-royal-champagne text-royal-navy px-2 py-0.5 rounded-full">
                    {arch.share}% Share
                  </span>
                </div>

                <p className="text-[11px] text-royal-slate leading-relaxed">{arch.predictedReaction}</p>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="flex justify-between text-[10px] font-mono mb-0.5">
                      <span className="text-royal-slate">Sentiment</span>
                      <strong className="text-emerald-700">{arch.sentimentScore}%</strong>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={arch.sentimentScore}
                      onChange={(e) => handleUpdateArchetype(arch.id, { sentimentScore: Number(e.target.value) })}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono mb-0.5">
                      <span className="text-royal-slate">Churn Risk</span>
                      <strong className={arch.churnRisk > 45 ? 'text-rose-600' : 'text-royal-navy'}>
                        {arch.churnRisk}%
                      </strong>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={99}
                      value={arch.churnRisk}
                      onChange={(e) => handleUpdateArchetype(arch.id, { churnRisk: Number(e.target.value) })}
                      className="w-full accent-rose-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Dynamic Backlog Recommendations */}
        <div className="lg:col-span-6 clay-card-light p-6 border border-white space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DCE4ED] flex-wrap">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-royal-goldDark" />
              <h3 className="text-base font-bold text-royal-navy font-heading">
                RACK Backlog Recommendations
              </h3>
            </div>
            <button
              type="button"
              onClick={handleResynthesizeRecs}
              className="clay-btn clay-btn-white px-3 py-1.5 text-[11px] font-bold text-royal-navy border border-white flex items-center gap-1.5"
            >
              <RefreshCw className="w-3 h-3 text-royal-goldDark" />
              <span>Re-Synthesize from Live Inputs</span>
            </button>
          </div>

          <div className="space-y-3">
            {activeGame.recommendations.map((rec) => (
              <div key={rec.id} className="clay-card-sm p-4 border border-white space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-royal-champagne text-royal-goldDark">
                    {rec.category}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      rec.priority === 'CRITICAL'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {rec.priority}
                  </span>
                </div>

                <h4 className="font-bold text-royal-navy text-sm">{rec.title}</h4>
                <p className="text-royal-slate leading-relaxed">{rec.solution}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-emerald-700">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{rec.impactMetric}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePromoteRec(rec)}
                    className="clay-btn clay-btn-navy px-3 py-1.5 text-[11px] font-bold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3 text-royal-goldLight" />
                    <span>Push to 10×10 Radar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {weightedChurn > 40 && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-900">
              <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong>High Churn Warning ({weightedChurn}%):</strong> Promote the critical recommendations above to your 10×10 Radar and simulate fixes before next deployment.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
