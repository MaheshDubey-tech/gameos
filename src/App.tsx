import React, { useEffect, useState } from 'react';
import { LandingPage } from './components/LandingPage';
import { MainExecutionPage } from './components/MainExecutionPage';
import { ExamplesArchivePage } from './components/ExamplesArchivePage';
import { NewGameSetupPage } from './components/NewGameSetupPage';
import { GAME_PRESETS } from './data/mockData';
import { GamePreset } from './types';
import { ensureGameDefaults } from './utils/gameEngine';

const STORAGE_GAMES_KEY = 'gameos_studio_games_v2';
const STORAGE_ACTIVE_ID_KEY = 'gameos_active_game_id_v2';

function loadSavedGames(): GamePreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_GAMES_KEY);
    if (!raw) return GAME_PRESETS.map(ensureGameDefaults);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(ensureGameDefaults);
    }
  } catch {
    // fallback to defaults
  }
  return GAME_PRESETS.map(ensureGameDefaults);
}

export function App() {
  const [currentView, setCurrentView] = useState<'LANDING' | 'MAIN_EXECUTION' | 'EXAMPLES_ARCHIVE' | 'NEW_GAME_SETUP'>('LANDING');
  const [gamesList, setGamesList] = useState<GamePreset[]>(loadSavedGames);
  const [activeGameId, setActiveGameId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_ACTIVE_ID_KEY) || GAME_PRESETS[0].id;
    } catch {
      return GAME_PRESETS[0].id;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_GAMES_KEY, JSON.stringify(gamesList));
    } catch {
      // ignore storage quota errors
    }
  }, [gamesList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeGameId);
    } catch {
      // ignore
    }
  }, [activeGameId]);

  const activeGame = gamesList.find((g) => g.id === activeGameId) || gamesList[0] || GAME_PRESETS[0];

  const handleEnterMainExecution = () => {
    setCurrentView('MAIN_EXECUTION');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateToExamples = () => {
    setCurrentView('EXAMPLES_ARCHIVE');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNewGameSetup = () => {
    setCurrentView('NEW_GAME_SETUP');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToIntro = () => {
    setCurrentView('LANDING');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGameCreated = (newGame: GamePreset) => {
    setGamesList((prev) => [newGame, ...prev]);
    setActiveGameId(newGame.id);
    setCurrentView('MAIN_EXECUTION');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateActiveGame = (updatedGame: GamePreset) => {
    setGamesList((prev) => prev.map((g) => (g.id === updatedGame.id ? updatedGame : g)));
  };

  const handleDeleteGame = (gameId: string) => {
    setGamesList((prev) => {
      const remaining = prev.filter((g) => g.id !== gameId);
      const nextList = remaining.length > 0 ? remaining : GAME_PRESETS;
      if (activeGameId === gameId) {
        setActiveGameId(nextList[0].id);
      }
      return nextList;
    });
  };

  const handleResetWorkspace = () => {
    setGamesList(GAME_PRESETS);
    setActiveGameId(GAME_PRESETS[0].id);
  };

  if (currentView === 'NEW_GAME_SETUP') {
    return (
      <div className="min-h-screen bg-[#EEF2F6] text-[#0F1D38] pb-16">
        <NewGameSetupPage
          onGameCreated={handleGameCreated}
          onCancel={handleEnterMainExecution}
        />
      </div>
    );
  }

  if (currentView === 'EXAMPLES_ARCHIVE') {
    return (
      <ExamplesArchivePage
        onBackToMainExecution={handleEnterMainExecution}
        onBackToIntro={handleBackToIntro}
      />
    );
  }

  if (currentView === 'MAIN_EXECUTION') {
    return (
      <MainExecutionPage
        activeGame={activeGame}
        gamesList={gamesList}
        onSelectGame={(id) => setActiveGameId(id)}
        onUpdateGame={handleUpdateActiveGame}
        onDeleteGame={handleDeleteGame}
        onResetWorkspace={handleResetWorkspace}
        onOpenNewGameSetup={handleOpenNewGameSetup}
        onNavigateToExamples={handleNavigateToExamples}
        onBackToIntro={handleBackToIntro}
      />
    );
  }

  return (
    <LandingPage
      onEnterPlatform={handleEnterMainExecution}
      onCreateCustomGame={handleOpenNewGameSetup}
      onOpenExamples={handleNavigateToExamples}
    />
  );
}

export default App;
