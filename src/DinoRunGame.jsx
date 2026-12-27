import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 260;
const GROUND_Y = 210;
const DINO_X = 52;
const DINO_SIZE = 28;

const DIFF_CFG = {
  easy: { speed: 4.0, gravity: 0.56, jump: -10.8, gapMult: 1.25 },
  normal: { speed: 5.0, gravity: 0.64, jump: -11.4, gapMult: 1.0 },
  hard: { speed: 6.2, gravity: 0.72, jump: -11.9, gapMult: 0.88 },
};

export default function DinoRunGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [dist, setDist] = useState(0);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    dinoY: GROUND_Y - DINO_SIZE,
    vy: 0,
    onGround: true,
    cacti: [],
    dist: 0,
    frame: 0,
    running: false,
  });

  const targetDist = 400 + level * 80;

  const finishGame = useCallback(
    (status, finalDist) => {
      stateRef.current.running = false;
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: Math.floor(finalDist / 5) + (isWin ? level * 15 : 0),
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? 3 : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    stateRef.current = {
      dinoY: GROUND_Y - DINO_SIZE,
      vy: 0,
      onGround: true,
      cacti: [],
      dist: 0,
      frame: 0,
      running: true,
    };
    setLevel(safeLevel);
    setDist(0);
    setMode('playing');
  };

  const jump = () => {
    if (mode !== 'playing' || !stateRef.current.running) return;
    if (stateRef.current.onGround) {
      stateRef.current.vy = cfg.jump;
      stateRef.current.onGround = false;
    }
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const speed = cfg.speed + Math.min(2.6, (level - 1) * 0.03);
    // Distancia mínima calculada según la velocidad para asegurar tiempo de caída y salto
    const minSpawn = Math.max(150, Math.floor(speed * 36 * cfg.gapMult));
    const randomExtra = 95;

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;
      s.frame++;
      s.dist += speed * 0.4;
      setDist(Math.floor(s.dist));

      if (s.dist >= targetDist) {
        finishGame('won', s.dist);
        return;
      }

      // Gravedad y salto
      s.vy += cfg.gravity;
      s.dinoY += s.vy;
      if (s.dinoY >= GROUND_Y - DINO_SIZE) {
        s.dinoY = GROUND_Y - DINO_SIZE;
        s.vy = 0;
        s.onGround = true;
      }

      // Generar cactus con separación justa
      const last = s.cacti[s.cacti.length - 1];
      if (!last || W - last.x > last.nextGap) {
        const h = 24 + Math.random() * 16;
        s.cacti.push({
          x: W + 20,
          w: 16,
          h,
          nextGap: minSpawn + Math.random() * randomExtra,
        });
      }

      // Mover cactus y detectar choque
      for (let i = s.cacti.length - 1; i >= 0; i--) {
        const c = s.cacti[i];
        c.x -= speed;

        const hitX = DINO_X + DINO_SIZE - 6 > c.x && DINO_X + 6 < c.x + c.w;
        const hitY = s.dinoY + DINO_SIZE - 4 > GROUND_Y - c.h;
        if (hitX && hitY) {
          finishGame('gameover', s.dist);
          return;
        }

        if (c.x + c.w < -10) s.cacti.splice(i, 1);
      }

      // Dibujo cielo y arena
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

      // Cactus
      ctx.fillStyle = '#15803d';
      s.cacti.forEach((c) => {
        ctx.beginPath();
        ctx.roundRect(c.x, GROUND_Y - c.h, c.w, c.h, 4);
        ctx.fill();
      });

      // Dino
      ctx.fillStyle = '#166534';
      ctx.beginPath();
      ctx.roundRect(DINO_X, s.dinoY, DINO_SIZE, DINO_SIZE, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(DINO_X + 18, s.dinoY + 6, 4, 4);

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level, targetDist, finishGame]);

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={cardStyle}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🦖</div>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Dino Run</h2>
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
    <div
      onPointerDown={jump}
      style={{
        ...cardStyle,
        padding: '14px',
        touchAction: 'none',
        userSelect: 'none',
        minHeight: '72vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '13px', fontWeight: 'bold' }}>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => { stateRef.current.running = false; setMode('menu'); }}
          style={exitBtn}
        >
          ← Salir
        </button>
        <span>Nv. {level}</span>
        <span style={{ color: '#15803d' }}>Meta: {dist}/{targetDist}m</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: '100%', maxWidth: `${W + 40}px`, borderRadius: '12px', border: '2px solid #16a34a', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && (
        <p style={{ fontSize: '12px', color: '#64748b', margin: '10px 0 0' }}>
          Toca en cualquier parte de la pantalla para saltar
        </p>
      )}

      {(mode === 'won' || mode === 'gameover') && (
        <div onPointerDown={(e) => e.stopPropagation()} style={{ marginTop: '14px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 10px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Chocaste! Distancia: ${dist}/${targetDist}m`}
          </p>
          {mode === 'won' && level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 20px' }}>
              Siguiente Nivel ({level + 1}) →
            </button>
          ) : (
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '12px 20px' }}>
              🔄 Reintentar
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const cardStyle = { backgroundColor: '#ffffff', border: '1px solid #bae6fd', borderRadius: '16px', padding: '20px', textAlign: 'center', boxShadow: '0 2px 8px rgba(2, 132, 199, 0.08)' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer' };
