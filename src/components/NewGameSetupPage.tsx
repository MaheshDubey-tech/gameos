import React, { useState } from 'react';
import {
  Sparkles,
  Gamepad2,
  ArrowRight,
  CheckCircle2,
  Radio,
  Cpu,
  Rocket,
  Crosshair,
  BarChart3,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { GamePreset } from '../types';
import { soundEngine } from './AudioEngine';
import { buildCustomGamePreset } from '../utils/gameEngine';

interface Props {
  onGameCreated: (newGame: GamePreset) => void;
  onCancel: () => void;
}

export const NewGameSetupPage: React.FC<Props> = ({ onGameCreated, onCancel }) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  // Step 1: Game Identity & Live Economics
  const [gameTitle, setGameTitle] = useState<string>('Project Vanguard: Eclipse');
  const [studioName, setStudioName] = useState<string>('Apex Interactive Studios');
  const [genre, setGenre] = useState<string>('Co-op Extraction Shooter');
  const [stage, setStage] = useState<string>('Beta / Pre-Launch');
  const [platform, setPlatform] = useState<string>('PC Steam / PS5 / Xbox');
  const [engine, setEngine] = useState<string>('Unreal Engine 5');
  const [monetization, setMonetization] = useState<string>('Free-to-Play Seasonal Battle Pass + Cosmetics');

  // Step 2: Live KPIs, Design Corridor, Weapon & Signals
  const [dau, setDau] = useState<number>(48000);
  const [arppu, setArppu] = useState<number>(12.5);
  const [d7Retention, setD7Retention] = useState<number>(36);
  const [corridorMin, setCorridorMin] = useState<number>(3.0);
  const [corridorMax, setCorridorMax] = useState<number>(5.0);
  const [customWeaponName, setCustomWeaponName] = useState<string>('Vanguard Arc Rifle');
  const [customTargetName, setCustomTargetName] = useState<string>('Siege Colossus');
  const [primaryFriction, setPrimaryFriction] = useState<string>(
    'Player churn spike between Day 3 and Day 7 due to steep endgame weapon upgrade wall.'
  );
  const [customSignal1, setCustomSignal1] = useState<string>(
    'Tier-4 weapon crafting requires 6 hours of repetitive mining. It feels like a second job.'
  );
  const [customSignal2, setCustomSignal2] = useState<string>(
    'Late-night solo matchmaking queues get crushed by coordinated squads.'
  );

  const handleCreateGame = () => {
    setIsGenerating(true);
    soundEngine.playClick(600);

    setTimeout(() => {
      const newGamePreset = buildCustomGamePreset({
        gameTitle,
        studioName,
        genre,
        stage,
        platform,
        engine,
        monetization,
        primaryFriction,
        customSignal1,
        customSignal2,
        dau,
        arppu,
        d7Retention,
        designCorridorMin: Math.min(corridorMin, corridorMax - 0.5),
        designCorridorMax: Math.max(corridorMax, corridorMin + 0.5),
        customWeaponName,
        customTargetName,
      });

      setIsGenerating(false);
      soundEngine.playSuccess();

      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#0F1D38', '#C5A880', '#10B981'],
      });

      onGameCreated(newGamePreset);
    }, 650);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      {/* Header Banner */}
      <div className="clay-card-light p-7 sm:p-9 mb-7 border border-white">
        <div className="flex items-center justify-between pb-5 border-b border-[#DCE4ED] flex-wrap gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-royal-champagne text-royal-goldDark text-xs font-mono font-bold uppercase mb-2 border border-royal-gold/20">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Studio Onboarding Engine</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-royal-navy font-heading">
              Configure Your Own Game System
            </h1>
            <p className="text-xs sm:text-sm text-royal-slate mt-1">
              Every field directly configures the live Combat Simulator, 10×10 Radar, NLP Ingress, GraphRAG, and AI CoPilot — and remains editable in real time inside the console.
            </p>
          </div>

          <button
            onClick={onCancel}
            className="clay-btn clay-btn-white px-4 py-2 text-xs font-bold text-royal-slate hover:text-royal-navy border border-white cursor-pointer"
          >
            ← Back to Console
          </button>
        </div>

        {/* 3 Step Pills */}
        <div className="grid grid-cols-3 gap-3 mt-6">
          {[
            { id: 1, label: 'Step 01', title: 'Game Identity & Stack' },
            { id: 2, label: 'Step 02', title: 'KPIs, Weapons & Signals' },
            { id: 3, label: 'Step 03', title: 'Review & Launch Live' },
          ].map((step) => (
            <button
              key={step.id}
              type="button"
              onClick={() => {
                soundEngine.playClick(460);
                setCurrentStep(step.id);
              }}
              className={`p-3 rounded-2xl cursor-pointer transition-all text-center border ${
                currentStep === step.id
                  ? 'clay-btn-navy text-white shadow-sm'
                  : 'clay-card-sm text-royal-slate hover:text-royal-navy'
              }`}
            >
              <div className="text-[10px] font-mono uppercase font-bold opacity-80">{step.label}</div>
              <div className="text-xs font-bold">{step.title}</div>
            </button>
          ))}
        </div>
      </div>

      {/* STEP 1: GAME IDENTITY */}
      {currentStep === 1 && (
        <div className="clay-card-light p-7 sm:p-8 border border-white space-y-6 animate-fadeIn">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-royal-navy" />
            <h2 className="text-lg font-bold text-royal-navy font-heading">
              Step 1: Game Identity, Engine & Monetization
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="text-xs font-bold text-royal-navy block mb-1.5">Game Title</label>
              <input
                type="text"
                value={gameTitle}
                onChange={(e) => setGameTitle(e.target.value)}
                placeholder="e.g. Project Vanguard: Eclipse"
                className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-royal-navy block mb-1.5">Studio / Publisher Name</label>
              <input
                type="text"
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                placeholder="e.g. Apex Interactive Studios"
                className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-royal-navy block mb-1.5">Genre Classification</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
              >
                <option value="Co-op Extraction Shooter">Co-op Extraction Shooter</option>
                <option value="5v5 Hero Shooter">5v5 Hero Shooter</option>
                <option value="Open World Survival MMO">Open World Survival MMO</option>
                <option value="Sci-Fi Battle Royale">Sci-Fi Battle Royale</option>
                <option value="Action RPG / Looter Slasher">Action RPG / Looter Slasher</option>
                <option value="Tactical FPS / Squad Military">Tactical FPS / Squad Military</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-royal-navy block mb-1.5">Production Stage</label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
              >
                <option value="Pre-Production Concept">Pre-Production Concept</option>
                <option value="Closed Alpha / Early Testing">Closed Alpha / Early Testing</option>
                <option value="Beta / Pre-Launch">Beta / Pre-Launch</option>
                <option value="Live-Ops Active (Post-Launch)">Live-Ops Active (Post-Launch)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-royal-navy block mb-1.5">Target Platforms</label>
              <input
                type="text"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder="e.g. PC Steam / PS5 / Xbox"
                className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-royal-navy block mb-1.5">Core Engine</label>
              <select
                value={engine}
                onChange={(e) => setEngine(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
              >
                <option value="Unreal Engine 5">Unreal Engine 5</option>
                <option value="Unity 6 / URP">Unity 6 / URP</option>
                <option value="Custom C++ / Rust Engine">Custom C++ / Rust Engine</option>
                <option value="Godot 4.x">Godot 4.x</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-royal-navy block mb-1.5">Monetization Architecture</label>
              <select
                value={monetization}
                onChange={(e) => setMonetization(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy font-semibold focus:outline-none focus:ring-2 focus:ring-royal-gold"
              >
                <option value="Free-to-Play Seasonal Battle Pass + Cosmetics">Free-to-Play Seasonal Battle Pass + Cosmetics</option>
                <option value="$40 Premium Buy-to-Play with Optional Cosmetic Fast-Tracks">$40 Premium Buy-to-Play with Optional Cosmetic Fast-Tracks</option>
                <option value="$70 Standard AAA with Live Expansion Drops">$70 Standard AAA with Live Expansion Drops</option>
                <option value="Hybrid Subscription + Battle Pass">Hybrid Subscription + Battle Pass</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-[#DCE4ED] flex justify-end">
            <button
              onClick={() => {
                soundEngine.playClick(500);
                setCurrentStep(2);
              }}
              className="clay-btn clay-btn-navy px-6 py-3 text-xs font-bold flex items-center gap-2 cursor-pointer shadow-clay-btn-navy"
            >
              <span>Next: KPIs, Weapons & Signals</span>
              <ArrowRight className="w-4 h-4 text-royal-goldLight" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: KPIS, WEAPONS & SIGNALS */}
      {currentStep === 2 && (
        <div className="clay-card-light p-7 sm:p-8 border border-white space-y-6 animate-fadeIn">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-royal-navy" />
            <h2 className="text-lg font-bold text-royal-navy font-heading">
              Step 2: Live Metrics, Combat DNA & Player Signals
            </h2>
          </div>

          {/* Live Economics & Corridor */}
          <div className="clay-inset-light p-5 rounded-2xl space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-royal-navy uppercase font-mono">
              <BarChart3 className="w-4 h-4 text-royal-goldDark" />
              <span>Baseline Telemetry & Design DNA Corridor</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Daily Active Users (DAU)</label>
                <input
                  type="number"
                  min={100}
                  step={500}
                  value={dau}
                  onChange={(e) => setDau(Math.max(100, Number(e.target.value)))}
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 text-royal-navy font-mono font-bold"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Current ARPPU ($)</label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={arppu}
                  onChange={(e) => setArppu(Math.max(0, Number(e.target.value)))}
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 text-royal-navy font-mono font-bold"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">Day-7 Retention (%)</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={d7Retention}
                  onChange={(e) => setD7Retention(Math.min(99, Math.max(1, Number(e.target.value))))}
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 text-royal-navy font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">
                  Primary Weapon / Ability (for Combat Sim)
                </label>
                <div className="flex items-center gap-2">
                  <Crosshair className="w-4 h-4 text-royal-goldDark flex-shrink-0" />
                  <input
                    type="text"
                    value={customWeaponName}
                    onChange={(e) => setCustomWeaponName(e.target.value)}
                    placeholder="e.g. Vanguard Arc Rifle"
                    className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 text-royal-navy font-semibold"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">
                  Target Enemy / Boss Archetype
                </label>
                <input
                  type="text"
                  value={customTargetName}
                  onChange={(e) => setCustomTargetName(e.target.value)}
                  placeholder="e.g. Siege Colossus"
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 text-royal-navy font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">
                  Target TTK Corridor Min: {corridorMin.toFixed(1)}s
                </label>
                <input
                  type="range"
                  min="1.0"
                  max="6.0"
                  step="0.2"
                  value={corridorMin}
                  onChange={(e) => setCorridorMin(Number(e.target.value))}
                  className="w-full accent-royal-navy cursor-pointer"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-royal-navy block mb-1">
                  Target TTK Corridor Max: {corridorMax.toFixed(1)}s
                </label>
                <input
                  type="range"
                  min="2.0"
                  max="8.0"
                  step="0.2"
                  value={corridorMax}
                  onChange={(e) => setCorridorMax(Number(e.target.value))}
                  className="w-full accent-royal-goldDark cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-royal-navy block mb-1.5">
                Primary Live-Service Symptom / Studio Bottleneck:
              </label>
              <textarea
                value={primaryFriction}
                onChange={(e) => setPrimaryFriction(e.target.value)}
                rows={2}
                placeholder="What is your biggest player retention, balance, or monetization bottleneck?"
                className="w-full text-xs bg-white border border-slate-300 rounded-xl p-3 text-royal-navy font-medium focus:outline-none focus:ring-2 focus:ring-royal-gold resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-royal-navy block mb-1">
                  Sample Reddit / Forum Criticism:
                </label>
                <textarea
                  value={customSignal1}
                  onChange={(e) => setCustomSignal1(e.target.value)}
                  rows={2}
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 text-royal-navy resize-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-royal-navy block mb-1">
                  Sample Discord / Telemetry Complaint:
                </label>
                <textarea
                  value={customSignal2}
                  onChange={(e) => setCustomSignal2(e.target.value)}
                  rows={2}
                  className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 text-royal-navy resize-none"
                />
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-royal-navy mb-2">Auto-Connected Ingestion Pipelines:</div>
              <div className="flex flex-wrap gap-2 text-xs">
                {[
                  'Discord Official Guild',
                  'Reddit Subreddit Crawler',
                  'Steam Review Feed',
                  'MFMC Telemetry Webhook',
                ].map((pipe) => (
                  <span key={pipe} className="clay-card-sm px-3 py-1 text-royal-navy font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    {pipe}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#DCE4ED] flex justify-between">
            <button
              onClick={() => setCurrentStep(1)}
              className="clay-btn clay-btn-white px-5 py-2.5 text-xs font-bold text-royal-navy cursor-pointer border border-white"
            >
              Back
            </button>
            <button
              onClick={() => {
                soundEngine.playClick(500);
                setCurrentStep(3);
              }}
              className="clay-btn clay-btn-navy px-6 py-3 text-xs font-bold flex items-center gap-2 cursor-pointer shadow-clay-btn-navy"
            >
              <span>Next: Review & Launch Live</span>
              <ArrowRight className="w-4 h-4 text-royal-goldLight" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: REVIEW & INITIALIZE */}
      {currentStep === 3 && (
        <div className="clay-card-light p-7 sm:p-8 border border-white space-y-6 animate-fadeIn">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-royal-goldDark" />
            <h2 className="text-lg font-bold text-royal-navy font-heading">
              Step 3: Review & Launch Live Studio Console
            </h2>
          </div>

          <div className="clay-inset-light p-6 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-[10px] font-mono text-royal-slate uppercase font-bold block">Game Title</span>
              <span className="text-base font-black text-royal-navy font-heading">{gameTitle}</span>
            </div>
            <div>
              <span className="text-[10px] font-mono text-royal-slate uppercase font-bold block">Studio & Engine</span>
              <span className="font-bold text-royal-navy">{studioName} • {engine}</span>
            </div>
            <div>
              <span className="text-[10px] font-mono text-royal-slate uppercase font-bold block">Genre & Stage</span>
              <span className="font-bold text-royal-navy">{genre} • {stage}</span>
            </div>
            <div>
              <span className="text-[10px] font-mono text-royal-slate uppercase font-bold block">Monetization</span>
              <span className="font-bold text-royal-navy">{monetization}</span>
            </div>
            <div>
              <span className="text-[10px] font-mono text-royal-slate uppercase font-bold block">Baseline KPIs</span>
              <span className="font-mono font-bold text-royal-navy">
                {dau.toLocaleString()} DAU • ${arppu.toFixed(2)} ARPPU • {d7Retention}% D7
              </span>
            </div>
            <div>
              <span className="text-[10px] font-mono text-royal-slate uppercase font-bold block">Weapon & Corridor</span>
              <span className="font-mono font-bold text-royal-goldDark">
                {customWeaponName} vs {customTargetName} [{corridorMin.toFixed(1)}s–{corridorMax.toFixed(1)}s]
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-royal-champagne border border-royal-gold/30 text-xs text-royal-navy leading-relaxed">
            <span className="font-bold">Live Persistence:</span> Your game will be saved locally in your studio workspace. Once inside the console, you can edit every parameter, add weapons, ingest live signals, promote AI recommendations to the 10×10 Radar, and see every module update in real time.
          </div>

          <div className="pt-4 border-t border-[#DCE4ED] flex justify-between">
            <button
              onClick={() => setCurrentStep(2)}
              className="clay-btn clay-btn-white px-5 py-2.5 text-xs font-bold text-royal-navy cursor-pointer border border-white"
            >
              Back
            </button>
            <button
              onClick={handleCreateGame}
              disabled={isGenerating}
              className="clay-btn clay-btn-navy px-8 py-3.5 text-xs font-bold flex items-center gap-2 cursor-pointer shadow-clay-btn-navy disabled:opacity-50"
            >
              <Rocket className={`w-4 h-4 text-royal-goldLight ${isGenerating ? 'animate-bounce' : ''}`} />
              <span>{isGenerating ? 'Compiling Studio Workspace...' : 'Launch Live Game Console'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
