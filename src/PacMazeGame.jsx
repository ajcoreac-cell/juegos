import { useState, useEffect, useRef, useCallback } from 'react';

const SIZE = 11;

const DIFF_CFG = {
  easy: { ghostSpeed: 560, extraGhosts: 0 },
  normal: { ghostSpeed: 420, extraGhosts: 1 },
  hard: { ghostSpeed: 300, extraGhosts: 2 },
};

// Genera un laberinto distinto según el nivel (1 a 100)
const buildMaze = (level) => {
  const walls = new Set();
  for (let y = 1; y < SIZE - 1; y++) {
    for (let x = 1; x < SIZE - 1; x++) {
      // Mantiene libres las esquinas de inicio (jugador y fantasmas)
      if ((x === 1 && y === 1) || (x === SIZE - 2 && y === SIZE - 2)) continue;
      if ((x === 1 && y === SIZE - 2) || (x === SIZE - 2 && y === 1)) continue;

      if (x % 2 === 0 && y % 2 === 0) {
        walls.add(`${x},${y}`);
      } else if ((x * 3 + y * 5 + level) % 9 === 0) {
        walls.add(`${x},${y}`);
      }
    }
  }
  return walls;
};

const buildDots = (walls) => {
  const dots = new Set();
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const k = `${x},${y}`;
      if (!walls.has(k) && !(x === 1 && y === 1)) {
        dots.add(k);
      }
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

  const [mode, setMode] = useState('menu'); // 'menu' | 'playing' | 'won' | 'gameover'
  const [level, setLevel] = useState(maxUnlocked);
  const [walls, setWalls] = useState(() => buildMaze(1));
  const [dots, setDots] = useState(() => new Set());
  const [player, setPlayer] = useState({ x: 1, y: 1 });
  const [dir, setDir] = useState({ x: 1, y: 0 });
  const [ghosts, setGhosts] = useState([]);
  const [score, setScore] = useState(0);

  const trackStartRef = useRef({ x: 0, y: 0, active: false });
  const [thumb, setThumb] = useState({ x: 0, y: 0, active: false });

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
      { x: SIZE - 2, y: SIZE - 2, color: '#ef4444' },
      { x: SIZE - 2, y: 1, color: '#ec4899' },
      { x: 1, y: SIZE - 2, color: '#06b6d4' },
      { x: Math.floor(SIZE / 2), y: Math.floor(SIZE / 2), color: '#f97316' },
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

  // Movimiento del jugador
  useEffect(() => {
    if (mode !== 'playing') return;
    const timer = setInterval(() => {
      setPlayer((prev) => {
        const nx = prev.x + dir.x;
        const ny = prev.y + dir.y;
        if (nx < 0 || nx >= SIZE || ny < 0 || ny >= SIZE || walls.has(`${nx},${ny}`)) {
          return prev;
        }
        const key = `${nx},${ny}`;
        setDots((prevDots) => {
          if (prevDots.has(key)) {
            const copy = new Set(prevDots);
            copy.delete(key);
            setScore((s) => {
              const next = s + 10;
              if (copy.size === 0) {
                setTimeout(() => finishGame('won', next + level * 20), 50);
              }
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

  // Movimiento de los fantasmas
  useEffect(() => {
    if (mode !== 'playing') return;
    const speed = Math.max(180, cfg.ghostSpeed - level * 2);
    const timer = setInterval(() => {
      setGhosts((prevGhosts) =>
        prevGhosts.map((g) => {
          const moves = [
            { x: 1, y: 0 },
            { x: -1, y: 0 },
            { x: 0, y: 1 },
            { x: 0, y: -1 },
          ].filter((m) => {
            const nx = g.x + m.x;
            const ny = g.y + m.y;
            return nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && !walls.has(`${nx},${ny}`);
          });

          if (moves.length === 0) return g;
          // 60% de probabilidad de acercarse al jugador
          moves.sort((a, b) => {
            const da = Math.abs(g.x + a.x - player.x) + Math.abs(g.y + a.y - player.y);
            const db = Math.abs(g.x + b.x - player.x) + Math.abs(g.y + b.y - player.y);
            return da - db;
          });
          const pick = Math.random() < 0.6 ? moves[0] : moves[Math.floor(Math.random() * moves.length)];
          return { ...g, x: g.x + pick.x, y: g.y + pick.y };
        })
      );
    }, speed);

    return () => clearInterval(timer);
  }, [mode, walls, player, cfg.ghostSpeed, level]);

  // Detectar choque con fantasma
  useEffect(() => {
    if (mode !== 'playing') return;
    if (ghosts.some((g) => g.x === player.x && g.y === player.y)) {
      finishGame('gameover', score);
    }
  }, [ghosts, player, mode, score, finishGame]);

  // Trackpad táctil
  const handleStart = (e) => {
    const t = e.touches ? e.touches[0] : e;
    trackStartRef.current = { x: t.clientX, y: t.clientY, active: true };
    setThumb({ x: 0, y: 0, active: true });
  };
  const handleMove = (e) => {
    if (!trackStartRef.current.active) return;
    const t = e.touches ? e.touches[0] : e;
    const dx = t.clientX - trackStartRef.current.x;
    const dy = t.clientY - trackStartRef.current.y;
    const dist = Math.hypot(dx, dy);
    const max = 26;
    setThumb({
      x: dist > max ? (dx / dist) * max : dx,
      y: dist > max ? (dy / dist) * max : dy,
      active: true,
    });
    if (Math.abs(dx) > 14 || Math.abs(dy) > 14) {
      if (Math.abs(dx) > Math.abs(dy)) {
        setDir(dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
      } else {
        setDir(dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
      }
      trackStartRef.current.x = t.clientX;
      trackStartRef.current.y = t.clientY;
    }
  };
  const handleEnd = () => {
    trackStartRef.current.active = false;
    setThumb({ x: 0, y: 0, active: false });
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={cardStyle}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🟡</div>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Pac-Maze</h2>
        <p style={{ margin: '4px 0 8px', fontSize: '13px', color: '#64748b' }}>
          Dificultad: <strong>{difficulty.toUpperCase()}</strong> • Récord: {stats.record}
        </p>
        <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#0284c7', fontWeight: 'bold' }}>
          🔓 Desbloqueados: {maxUnlocked} / 100
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '18px' }}>
          <button
            onClick={() => setLevel((l) => Math.max(1, l - 1))}
            disabled={level <= 1}
            style={{ ...levelBtnStyle, opacity: level <= 1 ? 0.4 : 1 }}
          >
            -
          </button>
          <span style={{ fontWeight: 'bold', fontSize: '16px', minWidth: '110px' }}>
            Nivel {level} / 100
          </span>
          <button
            onClick={() => setLevel((l) => Math.min(maxUnlocked, l + 1))}
            disabled={!canGoNext}
            style={{ ...levelBtnStyle, opacity: !canGoNext ? 0.4 : 1 }}
          >
            {canGoNext ? '+' : '🔒'}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#eab308', color: '#0f172a' }}>
            ▶ Jugar Nivel {level}
          </button>
          <button onClick={onBack} style={backBtn}>
            ← Volver al catálogo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...cardStyle, padding: '12px', touchAction: 'none', userSelect: 'none' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '13px', fontWeight: 'bold' }}>
        <button onClick={() => setMode('menu')} style={exitBtn}>← Salir</button>
        <span>Nv. {level}</span>
        <span style={{ color: '#ca8a04' }}>• {dots.size} | {score} pts</span>
      </div>

      {/* Laberinto */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${SIZE}, 1fr)`,
        width: '100%',
        maxWidth: '330px',
        aspectRatio: '1 / 1',
        margin: '0 auto',
        backgroundColor: '#0f172a',
        borderRadius: '10px',
        overflow: 'hidden',
        border: '2px solid #eab308'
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
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isWall ? '#1e3a8a' : 'transparent',
                border: isWall ? '1px solid #3b82f6' : 'none',
                fontSize: '16px'
              }}
            >
              {isPlayer ? (
                <div style={{ width: '75%', height: '75%', borderRadius: '50%', backgroundColor: '#facc15' }} />
              ) : ghost ? (
                <div style={{ width: '70%', height: '70%', borderRadius: '50% 50% 20% 20%', backgroundColor: ghost.color }} />
              ) : hasDot ? (
                <div style={{ width: '24%', height: '24%', borderRadius: '50%', backgroundColor: '#fef08a' }} />
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Trackpad táctil */}
      {mode === 'playing' && (
        <div
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '330px',
            height: '115px',
            margin: '12px auto 0',
            backgroundColor: '#fef9c3',
            border: '2px dashed #eab308',
            borderRadius: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            touchAction: 'none',
            overflow: 'hidden'
          }}
        >
          <span style={{ position: 'absolute', top: '6px', fontSize: '12px', opacity: 0.4 }}>▲</span>
          <span style={{ position: 'absolute', bottom: '6px', fontSize: '12px', opacity: 0.4 }}>▼</span>
          <span style={{ position: 'absolute', left: '10px', fontSize: '12px', opacity: 0.4 }}>◄</span>
          <span style={{ position: 'absolute', right: '10px', fontSize: '12px', opacity: 0.4 }}>►</span>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            backgroundColor: '#ca8a04',
            opacity: thumb.active ? 0.85 : 0.25,
            transform: `translate(${thumb.x}px, ${thumb.y}px) scale(${thumb.active ? 1.15 : 1})`,
            transition: thumb.active ? 'none' : 'transform 0.15s ease',
            pointerEvents: 'none'
          }} />
        </div>
      )}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={{ marginTop: '12px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 10px' }}>
            {mode === 'won'
              ? `¡Nivel ${level} superado! Nivel ${Math.min(level + 1, 100)} desbloqueado`
              : '¡Te atrapó un fantasma!'}
          </p>
          {mode === 'won' && level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '10px 20px' }}>
              Siguiente Nivel ({level + 1}) →
            </button>
          ) : (
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '10px 20px' }}>
              🔄 Reintentar
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const cardStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #bae6fd',
  borderRadius: '16px',
  padding: '20px',
  textAlign: 'center',
  boxShadow: '0 2px 8px rgba(2, 132, 199, 0.08)',
};
const levelBtnStyle = {
  width: '40px',
  height: '40px',
  borderRadius: '10px',
  border: '1px solid #bae6fd',
  backgroundColor: '#f0f9ff',
  fontSize: '20px',
  fontWeight: 'bold',
  cursor: 'pointer',
};
const primaryBtn = {
  padding: '14px',
  borderRadius: '12px',
  border: 'none',
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: 'bold',
  cursor: 'pointer',
};
const backBtn = {
  padding: '12px',
  borderRadius: '12px',
  border: '1px solid #cbd5e1',
  backgroundColor: '#ffffff',
  color: '#475569',
  fontSize: '14px',
  fontWeight: 'bold',
  cursor: 'pointer',
};
const exitBtn = {
  border: '1px solid #cbd5e1',
  backgroundColor: '#f8fafc',
  borderRadius: '8px',
  padding: '6px 10px',
  cursor: 'pointer',
};
