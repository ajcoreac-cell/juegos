import { useState, useEffect, useRef, useCallback } from 'react';

const SIZE = 11;

const DIFF_CFG = {
  easy: { ghostSpeed: 560, extraGhosts: 0 },
  normal: { ghostSpeed: 420, extraGhosts: 1 },
  hard: { ghostSpeed: 300, extraGhosts: 2 },
};

const buildMaze = (level) => {
  const walls = new Set();
  for (let y = 1; y < SIZE - 1; y++) {
    for (let x = 1; x < SIZE - 1; x++) {
      if ((x === 1 && y === 1) || (x === SIZE - 2 && y === SIZE - 2)) continue;
      if ((x === 1 && y === SIZE - 2) || (x === SIZE - 2 && y === 1)) continue;
      if (x % 2 === 0 && y % 2 === 0) walls.add(`${x},${y}`);
      else if ((x * 3 + y * 5 + level) % 9 === 0) walls.add(`${x},${y}`);
    }
  }
  return walls;
};

const buildDots = (walls) => {
  const dots = new Set();
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const k = `${x},${y}`;
      if (!walls.has(k) && !(x === 1 && y === 1)) dots.add(k);
    }
  }
  return dots;
};

export default function PacMazeGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [walls, setWalls] = useState(() => buildMaze(1));
  const [dots, setDots] = useState(() => new Set());
  const [player, setPlayer] = useState({ x: 1, y: 1 });
  const [dir, setDir] = useState({ x: 1, y: 0 });
  const [ghosts, setGhosts] = useState([]);
  const [score, setScore] = useState(0);
  const [mouthOpen, setMouthOpen] = useState(true);

  const touchStartRef = useRef(null);
  const playerRef = useRef(player);
  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  const finishGame = useCallback(
    (status, finalScore) => {
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: finalScore,
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? 3 : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    const newWalls = buildMaze(safeLevel);
    const newDots = buildDots(newWalls);

    const ghostCount = Math.min(4, 1 + cfg.extraGhosts + Math.floor(safeLevel / 15));
    const spawnPoints = [
      { x: SIZE - 2, y: SIZE - 2, colors: ['#fca5a5', '#ef4444', '#7f1d1d'] },
      { x: SIZE - 2, y: 1, colors: ['#f9a8d4', '#ec4899', '#831843'] },
      { x: 1, y: SIZE - 2, colors: ['#67e8f9', '#06b6d4', '#164e63'] },
      { x: Math.floor(SIZE / 2), y: Math.floor(SIZE / 2), colors: ['#fdba74', '#f97316', '#7c2d12'] },
    ];

    setLevel(safeLevel);
    setWalls(newWalls);
    setDots(newDots);
    setPlayer({ x: 1, y: 1 });
    setDir({ x: 1, y: 0 });
    setGhosts(spawnPoints.slice(0, ghostCount));
    setScore(0);
    setMode('playing');
  };

  // Movimiento de Pac-Man + animación de boca
  useEffect(() => {
    if (mode !== 'playing') return;
    const timer = setInterval(() => {
      setMouthOpen((m) => !m);
      setPlayer((prev) => {
        const nx = prev.x + dir.x;
        const ny = prev.y + dir.y;
        if (nx < 0 || nx >= SIZE || ny < 0 || ny >= SIZE || walls.has(`${nx},${ny}`)) return prev;
        const key = `${nx},${ny}`;
        setDots((prevDots) => {
          if (prevDots.has(key)) {
            const copy = new Set(prevDots);
            copy.delete(key);
            setScore((s) => {
              const next = s + 10;
              if (copy.size === 0) setTimeout(() => finishGame('won', next + level * 20), 50);
              return next;
            });
            return copy;
          }
          return prevDots;
        });
        return { x: nx, y: ny };
      });
    }, 220);
    return () => clearInterval(timer);
  }, [mode, dir, walls, level, finishGame]);

  // Movimiento continuo de fantasmas (sin depender de `player`)
  useEffect(() => {
    if (mode !== 'playing') return;
    const speed = Math.max(180, cfg.ghostSpeed - level * 2);
    const timer = setInterval(() => {
      setGhosts((prevGhosts) =>
        prevGhosts.map((g) => {
          const moves = [
            { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
          ].filter((m) => {
            const nx = g.x + m.x;
            const ny = g.y + m.y;
            return nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && !walls.has(`${nx},${ny}`);
          });
          if (moves.length === 0) return g;
          const p = playerRef.current;
          moves.sort((a, b) => {
            const da = Math.abs(g.x + a.x - p.x) + Math.abs(g.y + a.y - p.y);
            const db = Math.abs(g.x + b.x - p.x) + Math.abs(g.y + b.y - p.y);
            return da - db;
          });
          const pick = Math.random() < 0.6 ? moves[0] : moves[Math.floor(Math.random() * moves.length)];
          return { ...g, x: g.x + pick.x, y: g.y + pick.y };
        })
      );
    }, speed);
    return () => clearInterval(timer);
  }, [mode, walls, cfg.ghostSpeed, level]);

  useEffect(() => {
    if (mode !== 'playing') return;
    if (ghosts.some((g) => g.x === player.x && g.y === player.y)) {
      finishGame('gameover', score);
    }
  }, [ghosts, player, mode, score, finishGame]);

  const handleTouchStart = (e) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };
  const handleTouchMove = (e) => {
    if (!touchStartRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    if (Math.abs(dx) >= 18 || Math.abs(dy) >= 18) {
      if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
      else setDir(dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
      touchStartRef.current = { x: t.clientX, y: t.clientY };
    }
  };
  const handleTouchEnd = () => {
    touchStartRef.current = null;
  };

  // Ángulo de rotación según hacia dónde mira Pac-Man
  const pacRotation = dir.x === 1 ? 0 : dir.x === -1 ? 180 : dir.y === 1 ? 90 : -90;

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🟡</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Pac-Maze</h2>
          <p style={{ margin: '4px 0 8px', fontSize: '13px', color: '#64748b' }}>
            Dificultad: <strong>{difficulty.toUpperCase()}</strong> • Récord: {stats.record}
          </p>
          <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#0284c7', fontWeight: 'bold' }}>
            🔓 Desbloqueados: {maxUnlocked} / 100
          </p>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '18px' }}>
            <button onClick={() => setLevel((l) => Math.max(1, l - 1))} disabled={level <= 1} style={{ ...levelBtnStyle, opacity: level <= 1 ? 0.4 : 1 }}>-</button>
            <span style={{ fontWeight: 'bold', fontSize: '16px', minWidth: '110px' }}>Nivel {level} / 100</span>
            <button onClick={() => setLevel((l) => Math.min(maxUnlocked, l + 1))} disabled={!canGoNext} style={{ ...levelBtnStyle, opacity: !canGoNext ? 0.4 : 1 }}>
              {canGoNext ? '+' : '🔒'}
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#eab308', color: '#0f172a' }}>▶ Jugar Nivel {level}</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} style={playScreenStyle}>
      <div style={hudStyle}>
        <button onClick={() => setMode('menu')} style={exitBtn}>← Salir</button>
        <span>Nv. {level}</span>
        <span style={{ color: '#facc15' }}>• {dots.size} | {score} pts</span>
      </div>

      {/* Contenedor centrado que garantiza proporción 1:1 estricta sin estirar */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${SIZE}, 1fr)`,
          gridTemplateRows: `repeat(${SIZE}, 1fr)`,
          width: 'min(94vw, 72dvh)',
          height: 'min(94vw, 72dvh)',
          flexShrink: 0,
          background: 'radial-gradient(circle at 50% 45%, #1e293b 0%, #020617 100%)',
          borderRadius: '16px',
          overflow: 'hidden',
          border: '3px solid #eab308',
          boxShadow: '0 12px 30px rgba(0,0,0,0.55)',
          boxSizing: 'border-box',
        }}>
          {Array.from({ length: SIZE * SIZE }).map((_, idx) => {
            const x = idx % SIZE;
            const y = Math.floor(idx / SIZE);
            const key = `${x},${y}`;
            const isWall = walls.has(key);
            const isPlayer = player.x === x && player.y === y;
            const ghost = ghosts.find((g) => g.x === x && g.y === y);
            const hasDot = dots.has(key);

            return (
              <div
                key={idx}
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isWall ? 'linear-gradient(145deg, #3b82f6, #1d4ed8 55%, #172554)' : 'transparent',
                  boxShadow: isWall ? 'inset 0 2px 3px rgba(255,255,255,0.35), 0 3px 5px rgba(0,0,0,0.5)' : 'none',
                  borderRadius: isWall ? '4px' : 0,
                }}
              >
                {isPlayer ? (
                  <div style={{
                    width: '78%',
                    height: '78%',
                    borderRadius: '50%',
                    transform: `rotate(${pacRotation}deg)`,
                    background: mouthOpen
                      ? 'conic-gradient(from 40deg, #facc15 0deg, #eab308 260deg, #ca8a04 280deg, transparent 280deg, transparent 360deg)'
                      : 'radial-gradient(circle at 32% 30%, #fef9c3, #facc15 50%, #ca8a04 100%)',
                    filter: 'drop-shadow(0 0 6px rgba(250,204,21,0.75))',
                  }} />
                ) : ghost ? (
                  <div style={{
                    width: '74%',
                    height: '78%',
                    borderRadius: '50% 50% 18% 18%',
                    background: `radial-gradient(circle at 32% 28%, ${ghost.colors[0]}, ${ghost.colors[1]} 52%, ${ghost.colors[2]} 100%)`,
                    boxShadow: '0 3px 6px rgba(0,0,0,0.55)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '14%',
                    paddingBottom: '12%',
                  }}>
                    <div style={{ width: '24%', height: '28%', borderRadius: '50%', backgroundColor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ width: '50%', height: '50%', borderRadius: '50%', backgroundColor: '#1e3a8a' }} />
                    </div>
                    <div style={{ width: '24%', height: '28%', borderRadius: '50%', backgroundColor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ width: '50%', height: '50%', borderRadius: '50%', backgroundColor: '#1e3a8a' }} />
                    </div>
                  </div>
                ) : hasDot ? (
                  <div style={{
                    width: '26%',
                    height: '26%',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle at 35% 35%, #ffffff, #fef08a)',
                    boxShadow: '0 0 6px rgba(254,240,138,0.85)',
                  }} />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {mode === 'playing' && <p style={hintStyle}>Desliza en cualquier parte para girar</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : '¡Te atrapó un fantasma!'}
          </p>
          {mode === 'won' && level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 22px' }}>Siguiente Nivel ({level + 1}) →</button>
          ) : (
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '12px 22px' }}>🔄 Reintentar</button>
          )}
        </div>
      )}
    </div>
  );
}

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.35)' };
const playScreenStyle = { flex: 1, width: '100%', minHeight: '100dvh', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '12px 8px 16px', backgroundColor: '#0f172a', color: '#f8fafc', touchAction: 'none', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', gap: '8px' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '0 6px' };
const hintStyle = { fontSize: '12px', color: '#94a3b8', margin: 0 };
const overlayStyle = { padding: '6px 0' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
