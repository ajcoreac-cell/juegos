import { useState, useEffect, useRef, useCallback } from 'react';

const GRID = 9;

const DIFF_CFG = {
  easy: { enemyMs: 720, enemies: 1 },
  normal: { enemyMs: 520, enemies: 2 },
  hard: { enemyMs: 360, enemies: 3 },
};

const createMap = (level) => {
  const walls = new Set();
  const bricks = new Set();
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (x % 2 === 1 && y % 2 === 1) {
        walls.add(`${x},${y}`);
      } else {
        const safeP1 = x <= 1 && y <= 1;
        const safeE = x >= GRID - 2 && y >= GRID - 2;
        if (!safeP1 && !safeE && (x * 7 + y * 3 + level) % 3 === 0) {
          bricks.add(`${x},${y}`);
        }
      }
    }
  }
  return { walls, bricks };
};

export default function BombMazeGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [walls, setWalls] = useState(new Set());
  const [bricks, setBricks] = useState(new Set());
  const [player, setPlayer] = useState({ x: 0, y: 0 });
  const [enemies, setEnemies] = useState([]);
  const [bombs, setBombs] = useState([]);
  const [blasts, setBlasts] = useState(new Set());
  const [score, setScore] = useState(0);

  const touchStartRef = useRef(null);
  const stateRef = useRef({ walls: new Set(), bricks: new Set(), bombs: [] });

  useEffect(() => {
    stateRef.current.walls = walls;
    stateRef.current.bricks = bricks;
    stateRef.current.bombs = bombs;
  }, [walls, bricks, bombs]);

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
    const { walls: w, bricks: b } = createMap(safeLevel);
    const spawns = [
      { id: 1, x: GRID - 1, y: GRID - 1 },
      { id: 2, x: GRID - 1, y: 0 },
      { id: 3, x: 0, y: GRID - 1 },
    ];
    const count = Math.min(3, cfg.enemies + Math.floor(safeLevel / 20));

    setLevel(safeLevel);
    setWalls(w);
    setBricks(b);
    setPlayer({ x: 0, y: 0 });
    setEnemies(spawns.slice(0, count));
    setBombs([]);
    setBlasts(new Set());
    setScore(0);
    setMode('playing');
  };

  const movePlayer = (dx, dy) => {
    if (mode !== 'playing') return;
    setPlayer((p) => {
      const nx = p.x + dx;
      const ny = p.y + dy;
      const k = `${nx},${ny}`;
      if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) return p;
      if (stateRef.current.walls.has(k) || stateRef.current.bricks.has(k)) return p;
      return { x: nx, y: ny };
    });
  };

  const dropBomb = () => {
    if (mode !== 'playing') return;
    const { x, y } = player;
    if (bombs.some((b) => b.x === x && b.y === y)) return;

    const id = Date.now() + Math.random();
    setBombs((prev) => [...prev, { id, x, y }]);

    setTimeout(() => {
      const cells = new Set([`${x},${y}`]);
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      dirs.forEach(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        const k = `${nx},${ny}`;
        if (nx >= 0 && nx < GRID && ny >= 0 && ny < GRID && !stateRef.current.walls.has(k)) {
          cells.add(k);
        }
      });

      setBombs((prev) => prev.filter((b) => b.id !== id));
      setBlasts(cells);

      // Romper bloques
      setBricks((prev) => {
        const copy = new Set(prev);
        let broke = 0;
        cells.forEach((c) => {
          if (copy.has(c)) {
            copy.delete(c);
            broke++;
          }
        });
        if (broke > 0) setScore((s) => s + broke * 15);
        return copy;
      });

      // Eliminar enemigos alcanzados
      setEnemies((prev) => {
        const remaining = prev.filter((e) => !cells.has(`${e.x},${e.y}`));
        if (remaining.length < prev.length) {
          setScore((s) => s + (prev.length - remaining.length) * 50);
        }
        if (remaining.length === 0) {
          setTimeout(() => finishGame('won', score + level * 25), 120);
        }
        return remaining;
      });

      // Verificar si la explosión alcanzó al jugador
      setPlayer((cur) => {
        if (cells.has(`${cur.x},${cur.y}`)) {
          setTimeout(() => finishGame('gameover', score), 80);
        }
        return cur;
      });

      setTimeout(() => setBlasts(new Set()), 320);
    }, 1150);
  };

  // Movimiento continuo de enemigos
  useEffect(() => {
    if (mode !== 'playing') return;
    const speed = Math.max(240, cfg.enemyMs - level * 2);
    const timer = setInterval(() => {
      setEnemies((prev) =>
        prev.map((e) => {
          const moves = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => {
            const nx = e.x + dx;
            const ny = e.y + dy;
            const k = `${nx},${ny}`;
            return (
              nx >= 0 && nx < GRID && ny >= 0 && ny < GRID &&
              !stateRef.current.walls.has(k) &&
              !stateRef.current.bricks.has(k)
            );
          });
          if (moves.length === 0) return e;
          const [dx, dy] = moves[Math.floor(Math.random() * moves.length)];
          return { ...e, x: e.x + dx, y: e.y + dy };
        })
      );
    }, speed);
    return () => clearInterval(timer);
  }, [mode, cfg.enemyMs, level]);

  useEffect(() => {
    if (mode !== 'playing') return;
    if (enemies.some((e) => e.x === player.x && e.y === player.y)) {
      finishGame('gameover', score);
    }
  }, [enemies, player, mode, score, finishGame]);

  const handleTouchStart = (e) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, moved: false };
  };
  const handleTouchMove = (e) => {
    if (!touchStartRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    if (Math.abs(dx) >= 24 || Math.abs(dy) >= 24) {
      touchStartRef.current.moved = true;
      if (Math.abs(dx) > Math.abs(dy)) movePlayer(dx > 0 ? 1 : -1, 0);
      else movePlayer(0, dy > 0 ? 1 : -1);
      touchStartRef.current.x = t.clientX;
      touchStartRef.current.y = t.clientY;
    }
  };
  const handleTouchEnd = () => {
    if (touchStartRef.current && !touchStartRef.current.moved) {
      dropBomb();
    }
    touchStartRef.current = null;
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>💥</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Bomb Maze</h2>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#ca8a04' }}>▶ Jugar Nivel {level}</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} style={playScreenStyle}>
      <div style={hudStyle}>
        <button onTouchStart={(e) => e.stopPropagation()} onClick={() => setMode('menu')} style={exitBtn}>← Salir</button>
        <span>Nv. {level} • 👾 {enemies.length}</span>
        <span style={{ color: '#facc15' }}>{score} pts</span>
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${GRID}, 1fr)`,
          gridTemplateRows: `repeat(${GRID}, 1fr)`,
          width: 'min(94vw, 72dvh)',
          height: 'min(94vw, 72dvh)',
          flexShrink: 0,
          background: 'linear-gradient(160deg, #1e293b 0%, #0f172a 100%)',
          borderRadius: '16px',
          overflow: 'hidden',
          border: '3px solid #eab308',
          boxShadow: '0 12px 30px rgba(0,0,0,0.55)',
          boxSizing: 'border-box',
        }}>
          {Array.from({ length: GRID * GRID }).map((_, idx) => {
            const x = idx % GRID;
            const y = Math.floor(idx / GRID);
            const k = `${x},${y}`;
            const isWall = walls.has(k);
            const isBrick = bricks.has(k);
            const isBlast = blasts.has(k);
            const isBomb = bombs.some((b) => b.x === x && b.y === y);
            const isP = player.x === x && player.y === y;
            const hasE = enemies.some((e) => e.x === x && e.y === y);

            return (
              <div
                key={idx}
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isBlast
                    ? 'radial-gradient(circle, #fef08a, #f97316, #dc2626)'
                    : isWall
                    ? 'linear-gradient(145deg, #94a3b8, #475569 55%, #1e293b)'
                    : isBrick
                    ? 'linear-gradient(145deg, #fdba74, #c2410c 55%, #7c2d12)'
                    : 'transparent',
                  border: '1px solid rgba(255,255,255,0.04)',
                  borderRadius: isWall || isBrick ? '4px' : 0,
                }}
              >
                {isP ? (
                  <div style={{
                    width: '74%', height: '74%', borderRadius: '50%',
                    background: 'radial-gradient(circle at 32% 28%, #bae6fd, #0284c7 55%, #0c4a6e 100%)',
                    boxShadow: '0 3px 6px rgba(0,0,0,0.5)',
                  }} />
                ) : hasE ? (
                  <div style={{
                    width: '74%', height: '74%', borderRadius: '50%',
                    background: 'radial-gradient(circle at 32% 28%, #fca5a5, #ef4444 55%, #7f1d1d 100%)',
                    boxShadow: '0 3px 6px rgba(0,0,0,0.5)',
                  }} />
                ) : isBomb ? (
                  <div style={{
                    width: '66%', height: '66%', borderRadius: '50%',
                    background: 'radial-gradient(circle at 32% 28%, #64748b, #0f172a)',
                    border: '2px solid #facc15',
                    boxShadow: '0 0 10px rgba(250,204,21,0.75)',
                  }} />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {mode === 'playing' && <p style={hintStyle}>Desliza para moverte • Toca para soltar bomba</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div onTouchStart={(e) => e.stopPropagation()} style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : '¡Explosión o enemigo! Intenta de nuevo'}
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
