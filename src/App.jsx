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
import PirinolaEspiralGame from './PirinolaEspiralGame';
import SerpientesEscalerasGame from './SerpientesEscalerasGame';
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
import FashionStudioGame from './FashionStudioGame';
import CakeDecorGame from './CakeDecorGame';
import NailArtGame from './NailArtGame';
import PetCareGame from './PetCareGame';
import BeadCraftGame from './BeadCraftGame';

const CATEGORIES = ['Todos', '2 Jugadores', 'Arcade', 'Acción', 'Aventura 3D', 'Moda & Estilo'];

const DIFFICULTIES = [
  { id: 'easy', label: 'Fácil', color: '#16a34a', bg: '#dcfce7' },
  { id: 'normal', label: 'Normal', color: '#0284c7', bg: '#e0f2fe' },
  { id: 'hard', label: 'Difícil', color: '#dc2626', bg: '#fee2e2' },
];

const GAMES = [
  // AVENTURA 3D (1)
  { id: 'blockcraft', title: 'Block Craft 3D', category: 'Aventura 3D', description: 'Mundo 1000x1000, animales, misiones y construcción.', icon: '⛏️', iconBg: '#dcfce7', totalLevels: 100, unlocked: true },

  // MODA & ESTILO (5)
  { id: 'fashion', title: 'Estudio de Moda', category: 'Moda & Estilo', description: 'Combina peinados, vestidos, extras y zapatos.', icon: '👗', iconBg: '#fce7f3', totalLevels: 100, unlocked: true },
  { id: 'cake', title: 'Salón de Pasteles', category: 'Moda & Estilo', description: 'Arma y decora pasteles 3D por pisos.', icon: '🎂', iconBg: '#ffe4e6', totalLevels: 100, unlocked: true },
  { id: 'nails', title: 'Salón de Uñas', category: 'Moda & Estilo', description: 'Pinta uñas brillantes y agrega stickers.', icon: '💅', iconBg: '#f3e8ff', totalLevels: 100, unlocked: true },
  { id: 'petcare', title: 'Cuidado de Mascota', category: 'Moda & Estilo', description: 'Alimenta, baña y juega con tu gatito.', icon: '🐱', iconBg: '#ccfbf1', totalLevels: 100, unlocked: true },
  { id: 'beads', title: 'Taller de Pulseras', category: 'Moda & Estilo', description: 'Ensarta cuentas 3D siguiendo patrones.', icon: '📿', iconBg: '#fdf2f8', totalLevels: 100, unlocked: true },

  // ARCADE (11)
  { id: 'pirinola', title: 'Pirinola Navideña', category: 'Arcade', description: 'Gira la pirinola 3D y gana todas las monedas.', icon: '🎄', iconBg: '#dcfce7', totalLevels: 1, unlocked: true, multiplayer: true },
  { id: 'pirinola_espiral', title: 'Pirinola Espiral', category: 'Arcade', description: 'Tablero navideño en espiral hacia el arbolito.', icon: '🎄', iconBg: '#fef3c7', totalLevels: 1, unlocked: true, multiplayer: true },
  { id: 'serpientes', title: 'Serpientes y Escaleras', category: 'Arcade', description: 'Tablero clásico de 60 casillas con serpientes y escaleras.', icon: '🐍', iconBg: '#d1fae5', totalLevels: 1, unlocked: true, multiplayer: true },
  { id: 'snake', title: 'Snake 360° PRO', category: 'Arcade', description: 'Control 360° manual, turbo y presas móviles.', icon: '🐍', iconBg: '#dcfce7', totalLevels: 100, unlocked: true },
  { id: 'breakout', title: 'Brick Breaker', category: 'Arcade', description: 'Rompe bloques 3D con física ágil.', icon: '🧱', iconBg: '#dbeafe', totalLevels: 100, unlocked: true },
  { id: 'pong', title: 'Pong Arcade', category: 'Arcade', description: 'Duelo clásico contra IA o 2 jugadores.', icon: '🏓', iconBg: '#f3e8ff', totalLevels: 100, unlocked: true, multiplayer: true },
  { id: 'pacman', title: 'Pac-Maze', category: 'Arcade', description: 'Come puntos y huye en laberintos.', icon: '🟡', iconBg: '#fef08a', totalLevels: 100, unlocked: true },
  { id: 'flappy', title: 'Jump Bird', category: 'Arcade', description: 'Esquiva tuberías 3D y obstáculos.', icon: '🐦', iconBg: '#ffedd5', totalLevels: 100, unlocked: true },
  { id: 'frogger', title: 'Road Hopper', category: 'Arcade', description: 'Cruza tráfico impredecible con autos turbo.', icon: '🐸', iconBg: '#dcfce7', totalLevels: 100, unlocked: true },
  { id: 'doodle', title: 'Sky Jump', category: 'Arcade', description: 'Salta plataformas móviles hacia el cielo.', icon: '⬆️', iconBg: '#e0f2fe', totalLevels: 100, unlocked: true },
  { id: 'airhockey', title: 'Air Hockey', category: 'Arcade', description: 'Hockey de mesa a alta velocidad.', icon: '🏒', iconBg: '#fee2e2', totalLevels: 100, unlocked: true, multiplayer: true },
  { id: 'pinball', title: 'Mini Pinball', category: 'Arcade', description: 'Rebotes, rampas y combos en mesa retro.', icon: '🔮', iconBg: '#f3e8ff', totalLevels: 100, unlocked: true },
  { id: 'whack', title: 'Golpea al Topo', category: 'Arcade', description: 'Reflejos rápidos con topos 3D.', icon: '🔨', iconBg: '#fef3c7', totalLevels: 100, unlocked: true, multiplayer: true },

  // ACCIÓN Y DISPAROS (10)
  { id: 'space', title: 'Space Invaders', category: 'Acción', description: 'Oleadas espaciales 3D con auto-disparo.', icon: '👾', iconBg: '#e0e7ff', totalLevels: 100, unlocked: true },
  { id: 'asteroids', title: 'Asteroids', category: 'Acción', description: 'Destruye rocas en el espacio 360°.', icon: '☄️', iconBg: '#f1f5f9', totalLevels: 100, unlocked: true },
  { id: 'galaga', title: 'Star Force', category: 'Acción', description: 'Combate aéreo vertical.', icon: '🚀', iconBg: '#dbeafe', totalLevels: 100, unlocked: true },
  { id: 'dino', title: 'Dino Run', category: 'Acción', description: 'Corre y salta cactus 3D en el desierto.', icon: '🦖', iconBg: '#dcfce7', totalLevels: 100, unlocked: true },
  { id: 'tanks', title: 'Tank Battle', category: 'Acción', description: 'Duelo de tanques 3D contra IA o 2J.', icon: '🛡️', iconBg: '#e2e8f0', totalLevels: 100, unlocked: true, multiplayer: true },
  { id: 'dodge', title: 'Meteor Dodge', category: 'Acción', description: 'Sobrevive a la lluvia de meteoros.', icon: '🔥', iconBg: '#ffedd5', totalLevels: 100, unlocked: true },
  { id: 'archery', title: 'Tiro al Blanco', category: 'Acción', description: 'Puntería con dianas móviles.', icon: '🎯', iconBg: '#fee2e2', totalLevels: 100, unlocked: true, multiplayer: true },
  { id: 'helicopter', title: 'Copter Cave', category: 'Acción', description: 'Vuela por cuevas estrechas.', icon: '🚁', iconBg: '#cffafe', totalLevels: 100, unlocked: true },
  { id: 'ninja', title: 'Fruit Slice', category: 'Acción', description: 'Corta frutas 3D en el aire.', icon: '🍉', iconBg: '#fce7f3', totalLevels: 100, unlocked: true },
  { id: 'bomber', title: 'Bomb Maze', category: 'Acción', description: 'Abre camino y elimina enemigos con bombas.', icon: '💥', iconBg: '#fef9c3', totalLevels: 100, unlocked: true, multiplayer: true },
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
      case 'blockcraft': return <BlockCraftGame {...commonProps} />;
      case 'fashion': return <FashionStudioGame {...commonProps} />;
      case 'pirinola_espiral': return <PirinolaEspiralGame {...commonProps} />;
      case 'serpientes': return <SerpientesEscalerasGame {...commonProps} />;
      case 'cake': return <CakeDecorGame {...commonProps} />;
      case 'nails': return <NailArtGame {...commonProps} />;
      case 'petcare': return <PetCareGame {...commonProps} />;
      case 'beads': return <BeadCraftGame {...commonProps} />;
      case 'pirinola': return <PirinolaGame {...commonProps} />;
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
                {GAMES.length} juegos listos • 100 niveles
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

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {filteredGames.map((game) => {
                const stats =
                  progress[game.id]?.[selectedDifficulty] || createEmptyStats();
                return (
                  <button
                    key={game.id}
                    onClick={() => setActiveGameId(game.id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      backgroundColor: '#ffffff',
                      border: '1px solid #bae6fd',
                      borderRadius: '16px',
                      padding: '16px',
                      boxShadow: '0 2px 8px rgba(2, 132, 199, 0.08)',
                      cursor: 'pointer',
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
                      {game.icon}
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
                        {game.description}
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
