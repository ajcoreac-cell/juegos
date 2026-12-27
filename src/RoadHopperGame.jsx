import { useState, useEffect, useRef, useCallback } from 'react';

const COLS = 9;
const ROWS = 10;

const DIFF_CFG = {
  easy: { speedMult: 0.78, lives: 4, turboChance: 0.1 },
  normal: { speedMult: 1.05, lives: 3, turboChance: 0.25 },
  hard: { speedMult: 1.42, lives: 2, turboChance: 0.45 },
};

const CAR_PALETTES = [
  ['#fca5a5', '#ef4444', '#7f1d1d'],
  ['#fdba74', '#f97316', '#7c2d12'],
  ['#93c5fd', '#3b82f6', '#1e3a8a'],
  ['#fde047', '#eab308', '#713f12'],
  ['#d8b4fe', '#a855f7', '#581c87'],
];

const randomCarSpeed = (baseSpeed, speedMult, turboChance) => {
  const isTurbo = Math.random() < turboChance;
  const variance = 0.75 + Math.random() * 0.65;
  return baseSpeed * speedMult * variance * (isTurbo ? 1.45 : 1);
};

const createCars = (level, cfg) => {
  const lanes = [
    { row: 1, dir: 1, baseSpeed: 0.032 },
    { row: 2, dir: -1, baseSpeed: 0.041 },
    { row: 3, dir: 1, baseSpeed: 0.036 },
    { row: 5, dir: -1, baseSpeed: 0.044 },
    { row: 6, dir: 1, baseSpeed: 0.034 },
    { row: 7, dir: -1, baseSpeed: 0.039 },
    { row: 8, dir: 1, baseSpeed: 0.029 },
  ];

  const cars = [];
  lanes.forEach((lane, idx) => {
    const extra = level >= 8 && idx % 2 === 0 ? 1 : 0;
    const count = Math.min(3, 2 + extra);
    const levelBoost = Math.min(0.038, level * 0.0008);
    let cursor = Math.random() * COLS;

    for (let i = 0; i < count; i++) {
      // Espaciado irregular para romper el patrón predecible
      const gap = 2.1 + Math.random() * 2.4;
      cursor = (cursor + gap) % COLS;
      const isTurbo = Math.random() < cfg.turboChance;
      const speed = (lane.baseSpeed + levelBoost) * cfg.speedMult * (0.8 + Math.random() * 0.5) * (isTurbo ? 1.38 : 1);

      cars.push({
        id: `${lane.row}-${i}`,
        row: lane.row,
        x: cursor,
        dir: Math.random() < 0.15 ? -lane.dir : lane.dir,
        baseSpeed: lane.baseSpeed + levelBoost,
        speed,
        turbo: isTurbo,
        palette: isTurbo
          ? ['#fef08a', '#f59e0b', '#78350f']
          : CAR_PALETTES[(idx + i) % CAR_PALETTES.length],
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

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [frog, setFrog] = useState({ x: 4, y: 9 });
  const [cars, setCars] = useState([]);
  const [lives, setLives] = useState(cfg.lives);

  const touchStartRef = useRef(null);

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
    setCars(createCars(safeLevel, cfg));
    setLives(cfg.lives);
    setMode('playing');
  };

  const moveFrog = useCallback(
    (dx, dy) => {
      if (mode !== 'playing') return;
      setFrog((prev) => {
        const nx = Math.max(0, Math.min(COLS - 1, prev.x + dx));
        const ny = Math.max(0, Math.min(ROWS - 1, prev.y + dy));
        if (ny === 0) setTimeout(() => finishGame('won', lives), 40);
        return { x: nx, y: ny };
      });
    },
    [mode, lives, finishGame]
  );

  // Movimiento con cambios de velocidad y reaparición impredecible
  useEffect(() => {
    if (mode !== 'playing') return;
    const timer = setInterval(() => {
      setCars((prevCars) =>
        prevCars.map((c) => {
          let nx = c.x + c.dir * c.speed;
          let nextSpeed = c.speed;
          let nextTurbo = c.turbo;

          if (nx > COLS + 0.8) {
            nx = -1 - Math.random() * 1.4;
            nextSpeed = randomCarSpeed(c.baseSpeed, cfg.speedMult, cfg.turboChance);
            nextTurbo = nextSpeed > c.baseSpeed * cfg.speedMult * 1.28;
          } else if (nx < -1.8) {
            nx = COLS + Math.random() * 1.4;
            nextSpeed = randomCarSpeed(c.baseSpeed, cfg.speedMult, cfg.turboChance);
            nextTurbo = nextSpeed > c.baseSpeed * cfg.speedMult * 1.28;
          } else if (Math.random() < 0.008) {
            // Pequeño cambio de ritmo aleatorio en pleno carril
            nextSpeed = randomCarSpeed(c.baseSpeed, cfg.speedMult, cfg.turboChance);
          }

          return {
            ...c,
            x: nx,
            speed: nextSpeed,
            turbo: nextTurbo,
            palette: nextTurbo ? ['#fef08a', '#f59e0b', '#78350f'] : c.palette,
          };
        })
      );
    }, 30);
    return () => clearInterval(timer);
  }, [mode, cfg.speedMult, cfg.turboChance]);

  useEffect(() => {
    if (mode !== 'playing') return;
    const hit = cars.some((c) => c.row === frog.y && Math.abs(c.x - frog.x) < 0.72);
    if (hit) {
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) finishGame('gameover', 0);
      else setFrog({ x: 4, y: 9 });
    }
  }, [cars, frog, mode, lives, finishGame]);

  const handleTouchStart = (e) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };
  const handleTouchMove = (e) => {
    if (!touchStartRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    if (Math.abs(dx) >= 24 || Math.abs(dy) >= 24) {
      if (Math.abs(dx) > Math.abs(dy)) moveFrog(dx > 0 ? 1 : -1, 0);
      else moveFrog(0, dy > 0 ? 1 : -1);
      touchStartRef.current = { x: t.clientX, y: t.clientY };
    }
  };
  const handleTouchEnd = () => {
    touchStartRef.current = null;
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🐸</div>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#16a34a' }}>▶ Jugar Nivel {level}</button>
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
        <span>{'❤️'.repeat(Math.max(0, lives))}</span>
      </div>

      <div style={{
        position: 'relative',
        width: 'min(96vw, 420px)',
        aspectRatio: `${COLS} / ${ROWS}`,
        maxHeight: '78dvh',
        margin: '0 auto',
        borderRadius: '16px',
        overflow: 'hidden',
        border: '3px solid #22c55e',
        backgroundColor: '#1e293b',
        boxShadow: '0 12px 30px rgba(0,0,0,0.55)',
      }}>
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
                background: r === 0
                  ? 'linear-gradient(180deg, #16a34a, #15803d)'
                  : isSafe
                  ? 'linear-gradient(180deg, #86efac, #4ade80)'
                  : 'linear-gradient(180deg, #334155, #1e293b)',
                borderBottom: isSafe ? '2px solid rgba(20,83,45,0.25)' : '1px dashed rgba(255,255,255,0.22)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontSize: '11px',
                fontWeight: 'bold',
              }}
            >
              {r === 0 ? '🏁 META 🏁' : ''}
            </div>
          );
        })}

        {cars.map((c) => (
          <div
            key={c.id}
            style={{
              position: 'absolute',
              left: `${(c.x / COLS) * 100}%`,
              top: `${(c.row / ROWS) * 100 + 1.2}%`,
              width: `${(0.86 / COLS) * 100}%`,
              height: `${100 / ROWS - 2.4}%`,
              background: `linear-gradient(180deg, ${c.palette[0]} 0%, ${c.palette[1]} 45%, ${c.palette[2]} 100%)`,
              borderRadius: '7px',
              boxShadow: c.turbo
                ? '0 0 10px rgba(250,204,21,0.75), 0 4px 6px rgba(0,0,0,0.55)'
                : '0 4px 6px rgba(0,0,0,0.55), inset 0 2px 3px rgba(255,255,255,0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div style={{
              width: '54%', height: '60%', borderRadius: '4px',
              background: 'linear-gradient(180deg, rgba(255,255,255,0.55), rgba(15,23,42,0.45))',
            }} />
          </div>
        ))}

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
            transition: 'left 0.08s, top 0.08s',
          }}
        >
          <div style={{
            width: '74%', height: '74%', borderRadius: '50%',
            background: 'radial-gradient(circle at 32% 28%, #bbf7d0, #22c55e 52%, #14532d 100%)',
            boxShadow: '0 4px 6px rgba(0,0,0,0.55)',
            display: 'flex', alignItems: 'flex-start', justifyContent: 'center', gap: '20%', paddingTop: '12%'
          }}>
            <div style={{ width: '24%', height: '24%', borderRadius: '50%', backgroundColor: '#fff', border: '1px solid #052e16' }} />
            <div style={{ width: '24%', height: '24%', borderRadius: '50%', backgroundColor: '#fff', border: '1px solid #052e16' }} />
          </div>
        </div>
      </div>

      {mode === 'playing' && <p style={hintStyle}>Desliza en cualquier dirección • ¡Cuidado con los autos turbo amarillos!</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : '¡Sin vidas! Intenta de nuevo'}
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
