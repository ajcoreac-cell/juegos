import { useState, useEffect } from 'react';
import SnakeGame from './SnakeGame';
import BreakoutGame from './BreakoutGame';
import PongGame from './PongGame';
import PacMazeGame from './PacMazeGame';
import JumpBirdGame from './JumpBirdGame';
import RoadHopperGame from './RoadHopperGame';
import SkyJumpGame from './SkyJumpGame';
import AirHockeyGame from './AirHockeyGame';
import PinballGame from './PinballGame';
import WhackGame from './WhackGame';
import BlockCraftGame from './BlockCraftGame';
import SpaceInvadersGame from './SpaceInvadersGame';
import AsteroidsGame from './AsteroidsGame';
import StarForceGame from './StarForceGame';
import DinoRunGame from './DinoRunGame';
import TankBattleGame from './TankBattleGame';
import MeteorDodgeGame from './MeteorDodgeGame';
import ArcheryGame from './ArcheryGame';
import CopterCaveGame from './CopterCaveGame';
import FruitSliceGame from './FruitSliceGame';
import BombMazeGame from './BombMazeGame';

const CATEGORIES = ['Todos', '2 Jugadores', 'Arcade', 'Puzzle', 'Acción', 'Mesa', 'Clásicos'];

const DIFFICULTIES = [
  { id: 'easy', label: 'Fácil', color: '#16a34a', bg: '#dcfce7' },
  { id: 'normal', label: 'Normal', color: '#0284c7', bg: '#e0f2fe' },
  { id: 'hard', label: 'Difícil', color: '#dc2626', bg: '#fee2e2' },
];

const GAMES = [
  // ARCADE (11)
  { id: 'snake', title: 'Snake Neo', category: 'Arcade', description: 'Serpiente con laberintos y velocidad.', icon: '🐍', iconBg: '#dcfce7', totalLevels: 100, unlocked: true, multiplayer: true },
  { id: 'breakout', title: 'Brick Breaker', category: 'Arcade', description: 'Rompe bloques con power-ups.', icon: '🧱', iconBg: '#dbeafe', totalLevels: 100, unlocked: true },
  { id: 'pong', title: 'Pong Arcade', category: 'Arcade', description: 'Duelo clásico contra IA o 2 jugadores.', icon: '🏓', iconBg: '#f3e8ff', totalLevels: 100, unlocked: true, multiplayer: true },
  { id: 'pacman', title: 'Pac-Maze', category: 'Arcade', description: 'Come puntos y huye en laberintos.', icon: '🟡', iconBg: '#fef08a', totalLevels: 100, unlocked: true },
  { id: 'flappy', title: 'Jump Bird', category: 'Arcade', description: 'Esquiva tuberías y obstáculos.', icon: '🐦', iconBg: '#ffedd5', totalLevels: 100, unlocked: true },
  { id: 'frogger', title: 'Road Hopper', category: 'Arcade', description: 'Cruza calles y ríos sin chocar.', icon: '🐸', iconBg: '#dcfce7', totalLevels: 100, unlocked: true },
  { id: 'doodle', title: 'Sky Jump', category: 'Arcade', description: 'Salta plataformas hacia el cielo.', icon: '⬆️', iconBg: '#e0f2fe', totalLevels: 100, unlocked: true },
  { id: 'airhockey', title: 'Air Hockey', category: 'Arcade', description: 'Hockey de mesa a alta velocidad.', icon: '🏒', iconBg: '#fee2e2', totalLevels: 100, unlocked: true, multiplayer: true },
  { id: 'pinball', title: 'Mini Pinball', category: 'Arcade', description: 'Rebotes y combos en mesa retro.', icon: '🔮', iconBg: '#f3e8ff', totalLevels: 100, unlocked: true },
  { id: 'whack', title: 'Golpea al Topo', category: 'Arcade', description: 'Reflejos rápidos por rondas.', icon: '🔨', iconBg: '#fef3c7', totalLevels: 100, unlocked: true, multiplayer: true },
  { id: 'blockcraft', title: 'Block Craft', category: 'Arcade', description: 'Recorre el mapa, mina diamantes y construye.', icon: '⛏️', iconBg: '#dcfce7', totalLevels: 100, unlocked: true },

  // ACCIÓN Y DISPAROS (10)
  { id: 'space', title: 'Space Invaders', category: 'Acción', description: 'Oleadas espaciales y jefes.', icon: '👾', iconBg: '#e0e7ff', totalLevels: 100, unlocked: true },
  { id: 'asteroids', title: 'Asteroids', category: 'Acción', description: 'Destruye rocas en el espacio.', icon: '☄️', iconBg: '#f1f5f9', totalLevels: 100, unlocked: true },
  { id: 'galaga', title: 'Star Force', category: 'Acción', description: 'Combate aéreo vertical.', icon: '🚀', iconBg: '#dbeafe', totalLevels: 100, unlocked: true },
  { id: 'dino', title: 'Dino Run', category: 'Acción', description: 'Corre y salta en el desierto.', icon: '🦖', iconBg: '#dcfce7', totalLevels: 100, unlocked: true },
  { id: 'tanks', title: 'Tank Battle', category: 'Acción', description: 'Defiende tu base o duelo de tanques.', icon: '🛡️', iconBg: '#e2e8f0', totalLevels: 100, unlocked: true, multiplayer: true },
  { id: 'dodge', title: 'Meteor Dodge', category: 'Acción', description: 'Sobrevive a la lluvia de meteoros.', icon: '🔥', iconBg: '#ffedd5', totalLevels: 100, unlocked: true },
  { id: 'archery', title: 'Tiro al Blanco', category: 'Acción', description: 'Puntería con objetivos móviles.', icon: '🎯', iconBg: '#fee2e2', totalLevels: 100, unlocked: true, multiplayer: true },
  { id: 'helicopter', title: 'Copter Cave', category: 'Acción', description: 'Vuela por cuevas estrechas.', icon: '🚁', iconBg: '#cffafe', totalLevels: 100, unlocked: true },
  { id: 'ninja', title: 'Fruit Slice', category: 'Acción', description: 'Corta objetivos en el aire.', icon: '🍉', iconBg: '#fce7f3', totalLevels: 100, unlocked: true },
  { id: 'bomber', title: 'Bomb Maze', category: 'Acción', description: 'Abre camino con bombas.', icon: '💥', iconBg: '#fef9c3', totalLevels: 100, unlocked: true, multiplayer: true },

  // PUZZLE Y LÓGICA (10)
  { id: 'tetris', title: 'Tetris Classic', category: 'Puzzle', description: 'Encaja bloques y limpia líneas.', icon: '🟦', iconBg: '#cffafe', totalLevels: 100, unlocked: false },
  { id: 'minesweeper', title: 'Buscaminas', category: 'Puzzle', description: 'Despeja tableros sin detonar.', icon: '💣', iconBg: '#f1f5f9', totalLevels: 100, unlocked: false },
  { id: 'game2048', title: '2048 Retro', category: 'Puzzle', description: 'Combina números y llega a la meta.', icon: '🔢', iconBg: '#fef9c3', totalLevels: 100, unlocked: false },
  { id: 'sudoku', title: 'Mini Sudoku', category: 'Puzzle', description: 'Lógica numérica por niveles.', icon: '🧮', iconBg: '#e0e7ff', totalLevels: 100, unlocked: false },
  { id: 'match3', title: 'Gem Match', category: 'Puzzle', description: 'Alinea 3 gemas del mismo color.', icon: '💎', iconBg: '#dbeafe', totalLevels: 100, unlocked: false },
  { id: 'columns', title: 'Color Drop', category: 'Puzzle', description: 'Ordena columnas de colores.', icon: '🌈', iconBg: '#fce7f3', totalLevels: 100, unlocked: false },
  { id: 'sokoban', title: 'Box Pusher', category: 'Puzzle', description: 'Empuja cajas a su destino.', icon: '📦', iconBg: '#ffedd5', totalLevels: 100, unlocked: false },
  { id: 'sliding', title: 'Puzzle 15', category: 'Puzzle', description: 'Ordena las fichas deslizando.', icon: '🧩', iconBg: '#dcfce7', totalLevels: 100, unlocked: false },
  { id: 'pipes', title: 'Pipe Connect', category: 'Puzzle', description: 'Conecta las tuberías antes de tiempo.', icon: '🔧', iconBg: '#e2e8f0', totalLevels: 100, unlocked: false },
  { id: 'lightsout', title: 'Lights Out', category: 'Puzzle', description: 'Apaga todas las luces del tablero.', icon: '💡', iconBg: '#fef08a', totalLevels: 100, unlocked: false },

  // MESA Y ESTRATEGIA (10)
  { id: 'tictactoe', title: 'Tres en Raya', category: 'Mesa', description: 'Clásico duelo X vs O.', icon: '❌', iconBg: '#fee2e2', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'connect4', title: 'Conecta 4', category: 'Mesa', description: 'Alinea 4 fichas para ganar.', icon: '🔴', iconBg: '#ffedd5', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'checkers', title: 'Damas', category: 'Mesa', description: 'Estrategia clásica en tablero.', icon: '⚫', iconBg: '#e2e8f0', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'chess', title: 'Ajedrez Blitz', category: 'Mesa', description: 'Retos y partidas rápidas.', icon: '♟️', iconBg: '#f1f5f9', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'reversi', title: 'Othello', category: 'Mesa', description: 'Voltea fichas y domina el tablero.', icon: '⚪', iconBg: '#e0f2fe', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'battleship', title: 'Batalla Naval', category: 'Mesa', description: 'Hunde la flota enemiga.', icon: '🚢', iconBg: '#dbeafe', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'solitaire', title: 'Solitario', category: 'Mesa', description: 'Ordena las cartas por palo.', icon: '🃏', iconBg: '#dcfce7', totalLevels: 100, unlocked: false },
  { id: 'blackjack', title: '21 Retro', category: 'Mesa', description: 'Llega a 21 sin pasarte.', icon: '🂡', iconBg: '#f3e8ff', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'domino', title: 'Dominó', category: 'Mesa', description: 'Empareja fichas contra la IA o amigo.', icon: '🁣', iconBg: '#fef9c3', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'mahjong', title: 'Mahjong Pairs', category: 'Mesa', description: 'Encuentra pares idénticos.', icon: '🀄', iconBg: '#fee2e2', totalLevels: 100, unlocked: false },

  // CLÁSICOS Y MEMORIA (10)
  { id: 'simon', title: 'Simon Pulse', category: 'Clásicos', description: 'Secuencias de luz y sonido.', icon: '🎛️', iconBg: '#fee2e2', totalLevels: 100, unlocked: false },
  { id: 'memory', title: 'Memorama', category: 'Clásicos', description: 'Encuentra los pares ocultos.', icon: '🧠', iconBg: '#fce7f3', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'hangman', title: 'Ahorcado', category: 'Clásicos', description: 'Adivina la palabra secreta.', icon: '📝', iconBg: '#fef3c7', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'wordsearch', title: 'Sopa de Letras', category: 'Clásicos', description: 'Encuentra palabras escondidas.', icon: '🔎', iconBg: '#e0e7ff', totalLevels: 100, unlocked: false },
  { id: 'trivia', title: 'Trivia Retro', category: 'Clásicos', description: 'Preguntas rápidas por rondas.', icon: '❓', iconBg: '#dbeafe', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'mathrush', title: 'Cálculo Veloz', category: 'Clásicos', description: 'Resuelve sumas contrarreloj.', icon: '➕', iconBg: '#dcfce7', totalLevels: 100, unlocked: false },
  { id: 'typing', title: 'Teclado Turbo', category: 'Clásicos', description: 'Escribe palabras a toda velocidad.', icon: '⌨️', iconBg: '#f1f5f9', totalLevels: 100, unlocked: false },
  { id: 'reaction', title: 'Test Reflejos', category: 'Clásicos', description: 'Toca justo cuando cambie de color.', icon: '⚡', iconBg: '#fef08a', totalLevels: 100, unlocked: false, multiplayer: true },
  { id: 'colorblind', title: 'Ojo de Águila', category: 'Clásicos', description: 'Encuentra el tono diferente.', icon: '👁️', iconBg: '#cffafe', totalLevels: 100, unlocked: false },
  { id: 'clicker', title: 'Tap Rush', category: 'Clásicos', description: 'Supera la meta de toques por segundo.', icon: '👆', iconBg: '#ffedd5', totalLevels: 100, unlocked: false, multiplayer: true },
];

const createEmptyStats = () => ({ maxLevel: 1, record: 0, stars: 0 });
const INITIAL_PROGRESS = GAMES.reduce((acc, game) => {
  acc[game.id] = {
    easy: createEmptyStats(),
    normal: createEmptyStats(),
    hard: createEmptyStats(),
  };
  return acc;
}, {});

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedDifficulty, setSelectedDifficulty] = useState('normal');
  const [activeGameId, setActiveGameId] = useState(null);
  const [progress, setProgress] = useState(() => {
    try {
      const saved = localStorage.getItem('retrobox_progress_v2');
      return saved ? { ...INITIAL_PROGRESS, ...JSON.parse(saved) } : INITIAL_PROGRESS;
    } catch {
      return INITIAL_PROGRESS;
    }
  });

  useEffect(() => {
    localStorage.setItem('retrobox_progress_v2', JSON.stringify(progress));
  }, [progress]);

  const globalScore = Object.values(progress).reduce((total, gameDiffs) => {
    return (
      total +
      (gameDiffs?.easy?.record || 0) +
      (gameDiffs?.normal?.record || 0) +
      (gameDiffs?.hard?.record || 0)
    );
  }, 0);

  const filteredGames = GAMES.filter((game) => {
    if (selectedCategory === 'Todos') return true;
    if (selectedCategory === '2 Jugadores') return game.multiplayer;
    return game.category === selectedCategory;
  });

  const currentDiffInfo = DIFFICULTIES.find((d) => d.id === selectedDifficulty);

  const handleSaveProgress = (gameId, { score = 0, passedLevel = null, starsEarned = 0 }) => {
    setProgress((prev) => {
      const gameData = prev[gameId] || {
        easy: createEmptyStats(),
        normal: createEmptyStats(),
        hard: createEmptyStats(),
      };
      const current = gameData[selectedDifficulty] || createEmptyStats();

      const nextMaxLevel =
        passedLevel && passedLevel >= current.maxLevel && passedLevel < 100
          ? passedLevel + 1
          : current.maxLevel;

      return {
        ...prev,
        [gameId]: {
          ...gameData,
          [selectedDifficulty]: {
            maxLevel: nextMaxLevel,
            record: Math.max(current.record, score),
            stars: current.stars + starsEarned,
          },
        },
      };
    });
  };

  const handleResetRecords = () => {
    if (window.confirm('¿Seguro que quieres borrar todos tus récords y niveles en las 3 dificultades?')) {
      setProgress(INITIAL_PROGRESS);
      localStorage.removeItem('retrobox_progress_v2');
      setMenuOpen(false);
    }
  };

  const renderActiveGame = () => {
    const commonProps = {
      difficulty: selectedDifficulty,
      stats: progress[activeGameId]?.[selectedDifficulty] || createEmptyStats(),
      onSaveProgress: (data) => handleSaveProgress(activeGameId, data),
      onBack: () => setActiveGameId(null),
    };

    switch (activeGameId) {
      case 'snake': return <SnakeGame {...commonProps} />;
      case 'breakout': return <BreakoutGame {...commonProps} />;
      case 'pong': return <PongGame {...commonProps} />;
      case 'pacman': return <PacMazeGame {...commonProps} />;
      case 'flappy': return <JumpBirdGame {...commonProps} />;
      case 'frogger': return <RoadHopperGame {...commonProps} />;
      case 'doodle': return <SkyJumpGame {...commonProps} />;
      case 'airhockey': return <AirHockeyGame {...commonProps} />;
      case 'pinball': return <PinballGame {...commonProps} />;
      case 'whack': return <WhackGame {...commonProps} />;
      case 'blockcraft': return <BlockCraftGame {...commonProps} />;
      case 'space': return <SpaceInvadersGame {...commonProps} />;
      case 'asteroids': return <AsteroidsGame {...commonProps} />;
      case 'galaga': return <StarForceGame {...commonProps} />;
      case 'dino': return <DinoRunGame {...commonProps} />;
      case 'tanks': return <TankBattleGame {...commonProps} />;
      case 'dodge': return <MeteorDodgeGame {...commonProps} />;
      case 'archery': return <ArcheryGame {...commonProps} />;
      case 'helicopter': return <CopterCaveGame {...commonProps} />;
      case 'ninja': return <FruitSliceGame {...commonProps} />;
      case 'bomber': return <BombMazeGame {...commonProps} />;
      default: return null;
    }
  };

  return (
    <div style={{
      minHeight: '100dvh',
      backgroundColor: activeGameId ? '#0f172a' : '#e0f2fe',
      color: '#0f172a',
      fontFamily: 'sans-serif',
      overflowX: 'hidden'
    }}>
      {/* Encabezado: solo visible en el catálogo para dar 100% de pantalla al juego */}
      {!activeGameId && (
        <header style={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#ffffff',
          padding: '12px 16px',
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={() => setMenuOpen(true)}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '8px',
                border: '1px solid #bae6fd',
                backgroundColor: '#f0f9ff',
                fontSize: '20px',
                color: '#0284c7',
                cursor: 'pointer'
              }}
            >
              ≡
            </button>

            <div>
              <h1 style={{ margin: 0, fontSize: '20px', lineHeight: 1 }}>
                Retro<span style={{ color: '#0284c7' }}>Box</span>
              </h1>
              <span style={{ fontSize: '11px', color: '#64748b' }}>
                {GAMES.length} juegos • 100 niveles • 3 dificultades
              </span>
            </div>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#f0f9ff',
            border: '1px solid #bae6fd',
            padding: '6px 12px',
            borderRadius: '999px'
          }}>
            <span>🏆</span>
            <div style={{ textAlign: 'right', lineHeight: 1.1 }}>
              <div style={{ fontSize: '9px', color: '#64748b', textTransform: 'uppercase', fontWeight: 'bold' }}>
                Global
              </div>
              <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#0369a1' }}>
                {globalScore}
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Fondo oscuro cuando el menú está abierto */}
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            zIndex: 40
          }}
        />
      )}

      {/* Menú lateral deslizable */}
      <aside style={{
        position: 'fixed',
        top: 0,
        left: 0,
        height: '100vh',
        width: '260px',
        backgroundColor: '#ffffff',
        boxShadow: '4px 0 15px rgba(0, 0, 0, 0.15)',
        zIndex: 50,
        transform: menuOpen ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.25s ease',
        display: 'flex',
        flexDirection: 'column'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px',
          borderBottom: '1px solid #e2e8f0'
        }}>
          <span style={{ fontWeight: 'bold', color: '#0284c7', fontSize: '16px' }}>
            Menú Arcade
          </span>
          <button
            onClick={() => setMenuOpen(false)}
            style={{
              border: 'none',
              background: 'none',
              fontSize: '18px',
              color: '#64748b',
              cursor: 'pointer'
            }}
          >
            ✕
          </button>
        </div>

        <nav style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            onClick={() => {
              setActiveGameId(null);
              setMenuOpen(false);
            }}
            style={{
              textAlign: 'left',
              padding: '12px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#e0f2fe',
              color: '#0369a1',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            🎮 Juegos ({GAMES.length})
          </button>
          <button
            onClick={() => alert('Próximamente')}
            style={{
              textAlign: 'left',
              padding: '12px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: 'transparent',
              color: '#334155',
              cursor: 'pointer'
            }}
          >
            🔊 Sonido: ON
          </button>
          <button
            onClick={handleResetRecords}
            style={{
              textAlign: 'left',
              padding: '12px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: 'transparent',
              color: '#dc2626',
              cursor: 'pointer'
            }}
          >
            🗑️ Borrar Récords
          </button>
        </nav>
      </aside>

      {/* Contenido principal: pantalla completa al jugar */}
      <main style={activeGameId ? {
        padding: 0,
        margin: 0,
        width: '100%',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#0f172a',
      } : {
        padding: '16px',
        maxWidth: '480px',
        margin: '0 auto',
      }}>
        {activeGameId ? (
          renderActiveGame()
        ) : (
          <>
            <h2 style={{ margin: '0 0 4px 0', fontSize: '18px', color: '#0f172a' }}>
              Elige un juego
            </h2>
            <p style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#475569' }}>
              {filteredGames.length} juegos • 100 niveles en modo {currentDiffInfo.label}.
            </p>

            {/* Selector de dificultad */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '8px',
              marginBottom: '12px'
            }}>
              {DIFFICULTIES.map((diff) => {
                const isActive = selectedDifficulty === diff.id;
                return (
                  <button
                    key={diff.id}
                    onClick={() => setSelectedDifficulty(diff.id)}
                    style={{
                      padding: '8px',
                      borderRadius: '10px',
                      border: `2px solid ${isActive ? diff.color : '#bae6fd'}`,
                      backgroundColor: isActive ? diff.bg : '#ffffff',
                      color: isActive ? diff.color : '#475569',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    {diff.label}
                  </button>
                );
              })}
            </div>

            {/* Filtro de categorías */}
            <div style={{
              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '12px',
              marginBottom: '8px'
            }}>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '999px',
                    border: '1px solid #bae6fd',
                    backgroundColor: selectedCategory === cat ? '#0284c7' : '#ffffff',
                    color: selectedCategory === cat ? '#ffffff' : '#0369a1',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    whiteSpace: 'nowrap',
                    cursor: 'pointer'
                  }}
                >
                  {cat === '2 Jugadores' ? '👥 2 Jugadores' : cat}
                </button>
              ))}
            </div>

            {/* Lista de juegos */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {filteredGames.map((game) => {
                const stats =
                  progress[game.id]?.[selectedDifficulty] || createEmptyStats();
                return (
                  <button
                    key={game.id}
                    onClick={() =>
                      game.unlocked
                        ? setActiveGameId(game.id)
                        : alert('Este juego se desbloqueará pronto')
                    }
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      backgroundColor: '#ffffff',
                      border: '1px solid #bae6fd',
                      borderRadius: '16px',
                      padding: '16px',
                      boxShadow: '0 2px 8px rgba(2, 132, 199, 0.08)',
                      cursor: game.unlocked ? 'pointer' : 'not-allowed',
                      opacity: game.unlocked ? 1 : 0.65,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px'
                    }}
                  >
                    <div style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '12px',
                      backgroundColor: game.iconBg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '28px',
                      flexShrink: 0
                    }}>
                      {game.unlocked ? game.icon : '🔒'}
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#0f172a' }}>
                          {game.title}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          {game.multiplayer && (
                            <span style={{
                              fontSize: '10px',
                              fontWeight: 'bold',
                              color: '#7c3aed',
                              backgroundColor: '#ede9fe',
                              padding: '2px 6px',
                              borderRadius: '999px'
                            }}>
                              👥 2J
                            </span>
                          )}
                          <span style={{
                            fontSize: '11px',
                            fontWeight: 'bold',
                            color: currentDiffInfo.color,
                            backgroundColor: currentDiffInfo.bg,
                            padding: '2px 8px',
                            borderRadius: '999px'
                          }}>
                            Nv. {stats.maxLevel}/{game.totalLevels}
                          </span>
                        </div>
                      </div>

                      <p style={{ margin: '4px 0 8px 0', fontSize: '12px', color: '#64748b' }}>
                        {game.unlocked ? game.description : `${game.category} • Próximamente`}
                      </p>

                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '12px',
                        fontWeight: 'bold',
                        borderTop: '1px solid #f1f5f9',
                        paddingTop: '6px'
                      }}>
                        <span style={{ color: '#d97706' }}>★ {stats.stars}</span>
                        <span style={{ color: '#0284c7' }}>Récord: {stats.record}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
