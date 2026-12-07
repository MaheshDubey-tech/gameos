import React from 'react';
import {
  LayoutGrid,
  MessageSquare,
  ListTodo,
  FileBarChart,
  Radio,
  Users,
  FlaskConical,
  Sliders,
  Map,
  CalendarClock,
  Target,
  Plug,
  Settings,
  Gamepad2,
  Plus,
  Trash2,
} from 'lucide-react';
import { ConsoleSection, GamePreset } from '../../types';
import { soundEngine } from '../AudioEngine';

interface Props {
  activeSection: ConsoleSection;
  onSelectSection: (section: ConsoleSection) => void;
  activeGame: GamePreset;
  gamesList: GamePreset[];
  onSelectGame: (gameId: string) => void;
  onOpenNewGameSetup: () => void;
  onDeleteGame: (gameId: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const SidebarNav: React.FC<Props> = ({
  activeSection,
  onSelectSection,
  activeGame,
  gamesList,
  onSelectGame,
  onOpenNewGameSetup,
  onDeleteGame,
  mobileOpen,
  onCloseMobile,
}) => {
  const needsCount = activeGame.needsYourCall?.length ?? 0;

  const navGroups: {
    heading?: string;
    items: { id: ConsoleSection; label: string; icon: React.ReactNode; badge?: number }[];
  }[] = [
    {
      items: [
        { id: 'OVERVIEW', label: 'Overview', icon: <LayoutGrid className="w-4 h-4" />, badge: needsCount },
        { id: 'BOARDROOM', label: 'Boardroom', icon: <MessageSquare className="w-4 h-4" /> },
        { id: 'BACKLOG', label: 'Backlog', icon: <ListTodo className="w-4 h-4" /> },
        { id: 'REPORTS', label: 'Reports', icon: <FileBarChart className="w-4 h-4" /> },
      ],
    },
    {
      heading: 'PLAYERS',
      items: [
        { id: 'SIGNALS', label: 'Signals', icon: <Radio className="w-4 h-4" /> },
        { id: 'PLAYERS', label: 'Players', icon: <Users className="w-4 h-4" /> },
        { id: 'PLAYTESTS', label: 'Playtests', icon: <FlaskConical className="w-4 h-4" /> },
      ],
    },
    {
      heading: 'DECIDE',
      items: [
        { id: 'SIMULATOR', label: 'Simulator', icon: <Sliders className="w-4 h-4" /> },
        { id: 'ROADMAP', label: 'Roadmap', icon: <Map className="w-4 h-4" /> },
        { id: 'LIVE_OPS', label: 'Live Ops', icon: <CalendarClock className="w-4 h-4" /> },
        { id: 'OUTCOMES', label: 'Outcomes', icon: <Target className="w-4 h-4" /> },
      ],
    },
    {
      heading: 'WORKSPACE',
      items: [
        { id: 'INTEGRATIONS', label: 'Integrations', icon: <Plug className="w-4 h-4" /> },
        { id: 'SETTINGS', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
      ],
    },
  ];

  const handleNavClick = (id: ConsoleSection) => {
    soundEngine.playClick(480);
    onSelectSection(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-[#0F1D38]/40 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-20 h-screen w-64 flex-shrink-0 bg-[#EBF0F6] border-r border-[#D6E0EC] flex flex-col justify-between p-4 transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="space-y-4 overflow-y-auto pr-1">
          {/* Brand Logo */}
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl clay-card-sm flex items-center justify-center border border-white">
                <Gamepad2 className="w-4 h-4 text-royal-navy" />
              </div>
              <div>
                <div className="text-base font-black tracking-tight text-royal-navy font-heading leading-none">
                  GAME<span className="text-royal-goldDark">OS</span>
                </div>
                <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-royal-slate">
                  PM Decision OS
                </span>
              </div>
            </div>
          </div>

          {/* Game Switcher Card */}
          <div className="clay-card-sm p-3 border border-white space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-royal-slate">
                Active Game
              </span>
              {activeGame.isCustom && (
                <button
                  onClick={() => onDeleteGame(activeGame.id)}
                  title="Delete custom game"
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>

            <select
              value={activeGame.id}
              onChange={(e) => {
                soundEngine.playClick(500);
                onSelectGame(e.target.value);
              }}
              aria-label="Switch Active Game"
              className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold text-royal-navy focus:outline-none focus:ring-2 focus:ring-royal-gold cursor-pointer"
            >
              {gamesList.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.isCustom ? '★ ' : ''}{g.name}
                </option>
              ))}
            </select>

            <div className="flex items-center justify-between text-[10px] text-royal-slate font-mono px-0.5">
              <span className="truncate">{activeGame.studio}</span>
              <button
                onClick={onOpenNewGameSetup}
                className="text-royal-goldDark hover:text-royal-navy font-bold flex items-center gap-0.5 flex-shrink-0 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Navigation Groups */}
          <nav className="space-y-4">
            {navGroups.map((group, gIdx) => (
              <div key={gIdx} className="space-y-1">
                {group.heading && (
                  <div className="px-2.5 text-[10px] font-mono font-bold tracking-widest uppercase text-royal-slate/80 mb-1.5">
                    {group.heading}
                  </div>
                )}

                {group.items.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? 'clay-btn-navy text-white shadow-sm'
                          : 'text-royal-slate hover:text-royal-navy hover:bg-white/60'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className={isActive ? 'text-royal-goldLight' : 'text-royal-slate'}>
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </span>

                      {typeof item.badge === 'number' && item.badge > 0 && (
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                            isActive
                              ? 'bg-royal-gold text-royal-navy'
                              : 'bg-royal-champagne text-royal-goldDark border border-royal-gold/30'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Studio Lead Footer */}
        <div className="pt-3 border-t border-[#D6E0EC] mt-3">
          <button
            onClick={() => handleNavClick('SETTINGS')}
            className="w-full clay-card-sm p-2.5 border border-white flex items-center gap-2.5 text-left hover:border-royal-gold transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full clay-btn-navy text-royal-goldLight flex items-center justify-center text-xs font-black font-heading flex-shrink-0">
              RS
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-royal-navy truncate">Riya Sharma</div>
              <div className="text-[10px] font-mono text-royal-slate truncate">Studio PM • Live</div>
            </div>
          </button>
        </div>
      </aside>
    </>
  );
};
