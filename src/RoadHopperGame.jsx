import { useState, useEffect, useRef, useCallback } from 'react';

const COLS = 9;
const ROWS = 10;

const DIFF_CFG = {
  easy: { speedMult: 0.75, lives: 4 },
  normal: { speedMult: 1.0, lives: 3 },
  hard: { speedMult: 1.35, lives: 2 },
};

const createCars = (level, speedMult) => {
  const lanes = [
    { row: 1, dir: 1, baseSpeed: 0.028 },
    { row: 2, dir: -1, baseSpeed: 0.036 },
    { row: 3, dir: 1, baseSpeed: 0.032 },
    { row: 5, dir: -1, baseSpeed: 0.04 },
    { row: 6, dir: 1, baseSpeed: 0.03 },
    { row: 7, dir: -1, baseSpeed: 0.035 },
    { row: 8, dir: 1, baseSpeed: 0.025 },
  ];

  const cars = [];
  lanes.forEach((lane, idx) => {
    const count = 2 + (level > 10 && idx % 2 === 0 ? 1 : 0);
    const speed = (lane.baseSpeed + Math.min(0.035, level * 0.0007)) * speedMult;
    for (let i = 0; i < count; i++) {
      cars.push({
        id: `${lane.row}-${i}`,
        row: lane.row,
        x: (i * (COLS / count) + (level * 0.7)) % COLS,
        dir: lane.dir,
        speed,
        color: ['#ef4444', '#f97316', '#3b82f6', '#eab308', '#a855f7'][(idx + i) % 5],
      });
    }
  });
  return cars;
};

export default function RoadHopperGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu'); // 'menu' | 'playing' | 'won' | 'gameover'
  const [level, setLevel] = useState(maxUnlocked);
  const [frog, setFrog] = useState({ x: 4, y: 9 });
  const [cars, setCars] = useState([]);
  const [lives, setLives] = useState(cfg.lives);

  const trackStartRef = useRef({ x: 0, y: 0, active: false });
  const [thumb, setThumb] = useState({ x: 0, y: 0, active: false });

  const finishGame = useCallback(
    (status, finalLives) => {
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: isWin ? level * 25 + finalLives * 20 : 0,
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? Math.max(1, Math.min(3, finalLives)) : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    setLevel(safeLevel);
    setFrog({ x: 4, y: 9 });
    setCars(createCars(safeLevel, cfg.speedMult));
    setLives(cfg.lives);
    setMode('playing');
  };

  const moveFrog = useCallback(
    (dx, dy) => {
      if (mode !== 'playing') return;
      setFrog((prev) => {
        const nx = Math.max(0, Math.min(COLS - 1, prev.x + dx));
        const ny = Math.max(0, Math.min(ROWS - 1, prev.y + dy));
        if (ny === 0) {
          setTimeout(() => finishGame('won', lives), 40);
        }
        return { x: nx, y: ny };
      });
    },
    [mode, lives, finishGame]
  );

  // Movimiento de los autos y detección de atropello
  useEffect(() => {
    if (mode !== 'playing') return;
    const timer = setInterval(() => {
      setCars((prevCars) =>
        prevCars.map((c) => {
          let nx = c.x + c.dir * c.speed;
          if (nx > COLS) nx = -1;
          if (nx < -1) nx = COLS;
          return { ...c, x: nx };
        })
      );
    }, 30);
    return () => clearInterval(timer);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'playing') return;
    const hit = cars.some((c) => c.row === frog.y && Math.abs(c.x - frog.x) < 0.72);
    if (hit) {
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        finishGame('gameover', 0);
      } else {
        setFrog({ x: 4, y: 9 });
      }
    }
  }, [cars, frog, mode, lives, finishGame]);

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
    if (Math.abs(dx) > 22 || Math.abs(dy) > 22) {
      if (Math.abs(dx) > Math.abs(dy)) {
        moveFrog(dx > 0 ? 1 : -1, 0);
      } else {
        moveFrog(0, dy > 0 ? 1 : -1);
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
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🐸</div>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Road Hopper</h2>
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
          <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#16a34a' }}>
            ▶ Jugar Nivel {level}
          </button>
          <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...cardStyle, padding: '12px', touchAction: 'none', userSelect: 'none' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '13px', fontWeight: 'bold' }}>
        <button onClick={() => setMode('menu')} style={exitBtn}>← Salir</button>
        <span>Nv. {level}</span>
        <span>{'❤️'.repeat(Math.max(0, lives))}</span>
      </div>

      {/* Carretera */}
      <div style={{
        position: 'relative',
        width: '100%',
        maxWidth: '330px',
        aspectRatio: `${COLS} / ${ROWS}`,
        margin: '0 auto',
        borderRadius: '10px',
        overflow: 'hidden',
        border: '2px solid #16a34a',
        backgroundColor: '#334155'
      }}>
        {/* Carriles */}
        {Array.from({ length: ROWS }).map((_, r) => {
          const isSafe = r === 0 || r === 4 || r === 9;
          return (
            <div
              key={r}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${(r / ROWS) * 100}%`,
                height: `${100 / ROWS}%`,
                backgroundColor: r === 0 ? '#16a34a' : isSafe ? '#4ade80' : '#334155',
                borderBottom: isSafe ? 'none' : '1px dashed rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontSize: '10px',
                fontWeight: 'bold'
              }}
            >
              {r === 0 ? '🏁 META 🏁' : ''}
            </div>
          );
        })}

        {/* Autos */}
        {cars.map((c) => (
          <div
            key={c.id}
            style={{
              position: 'absolute',
              left: `${(c.x / COLS) * 100}%`,
              top: `${(c.row / ROWS) * 100 + 1.2}%`,
              width: `${(0.85 / COLS) * 100}%`,
              height: `${100 / ROWS - 2.4}%`,
              backgroundColor: c.color,
              borderRadius: '5px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.35)'
            }}
          />
        ))}

        {/* Rana */}
        <div
          style={{
            position: 'absolute',
            left: `${(frog.x / COLS) * 100}%`,
            top: `${(frog.y / ROWS) * 100}%`,
            width: `${100 / COLS}%`,
            height: `${100 / ROWS}%`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px',
            transition: 'left 0.08s, top 0.08s'
          }}
        >
          🐸
        </div>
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
            backgroundColor: '#dcfce7',
            border: '2px dashed #22c55e',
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
            backgroundColor: '#16a34a',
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
              : '¡Sin vidas! Intenta de nuevo'}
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
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer' };
