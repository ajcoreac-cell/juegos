import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 400;
const BALL_R = 8;

const DIFF_CFG = {
  easy: { gravity: 0.19, bounce: 1.08, balls: 4 },
  normal: { gravity: 0.24, bounce: 1.04, balls: 3 },
  hard: { gravity: 0.30, bounce: 1.0, balls: 2 },
};

const createBumpers = (level) => {
  const base = [
    { x: 95, y: 115, r: 22, pts: 25, color: '#ec4899' },
    { x: 225, y: 115, r: 22, pts: 25, color: '#8b5cf6' },
    { x: 160, y: 185, r: 24, pts: 40, color: '#06b6d4' },
  ];
  if (level >= 3) {
    base.push({ x: 75, y: 235, r: 16, pts: 30, color: '#f59e0b' });
    base.push({ x: 245, y: 235, r: 16, pts: 30, color: '#f59e0b' });
  }
  return base;
};

export default function PinballGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [score, setScore] = useState(0);
  const [balls, setBalls] = useState(cfg.balls);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    bx: W / 2, by: 60, vx: 2.2, vy: 1,
    leftUp: false, rightUp: false,
    bumpers: [],
    score: 0,
    balls: cfg.balls,
    hitFlash: -1,
    running: false,
  });

  const targetScore = 200 + level * 90;

  const finishGame = useCallback(
    (status, finalScore, finalBalls) => {
      stateRef.current.running = false;
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: finalScore,
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? Math.max(1, Math.min(3, finalBalls)) : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    stateRef.current = {
      bx: W / 2 + (Math.random() - 0.5) * 40,
      by: 55,
      vx: (Math.random() > 0.5 ? 1 : -1) * (2.3 + Math.min(1.5, safeLevel * 0.02)),
      vy: 0.5,
      leftUp: false,
      rightUp: false,
      bumpers: createBumpers(safeLevel),
      score: 0,
      balls: cfg.balls,
      hitFlash: -1,
      running: true,
    };
    setLevel(safeLevel);
    setScore(0);
    setBalls(cfg.balls);
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;

      s.vy += cfg.gravity;
      s.bx += s.vx;
      s.by += s.vy;

      // Paredes laterales y techo
      if (s.bx - BALL_R < 0) { s.bx = BALL_R; s.vx = Math.abs(s.vx) * 0.92; }
      if (s.bx + BALL_R > W) { s.bx = W - BALL_R; s.vx = -Math.abs(s.vx) * 0.92; }
      if (s.by - BALL_R < 0) { s.by = BALL_R; s.vy = Math.abs(s.vy) * 0.9; }

      // Colisión con bumpers
      s.bumpers.forEach((b, idx) => {
        const dx = s.bx - b.x;
        const dy = s.by - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < b.r + BALL_R && dist > 0) {
          const nx = dx / dist;
          const ny = dy / dist;
          s.bx = b.x + nx * (b.r + BALL_R + 1);
          s.by = b.y + ny * (b.r + BALL_R + 1);
          const spd = Math.min(8.5, Math.max(4.8, Math.hypot(s.vx, s.vy) * cfg.bounce));
          s.vx = nx * spd;
          s.vy = ny * spd;
          s.score += b.pts;
          s.hitFlash = idx;
          setScore(s.score);
          if (s.score >= targetScore) {
            finishGame('won', s.score, s.balls);
          }
        }
      });

      // Flippers (izquierdo y derecho)
      const fy = H - 46;
      const inLeft = s.bx > 42 && s.bx < 142 && s.by + BALL_R > fy - (s.leftUp ? 16 : 2) && s.by - BALL_R < fy + 16;
      const inRight = s.bx > W - 142 && s.bx < W - 42 && s.by + BALL_R > fy - (s.rightUp ? 16 : 2) && s.by - BALL_R < fy + 16;

      if (inLeft && s.vy > 0) {
        s.by = fy - (s.leftUp ? 18 : 4) - BALL_R;
        s.vy = s.leftUp ? -9.2 : -4.2;
        s.vx = s.leftUp ? 2.5 + Math.random() * 2 : s.vx + 0.8;
      }
      if (inRight && s.vy > 0) {
        s.by = fy - (s.rightUp ? 18 : 4) - BALL_R;
        s.vy = s.rightUp ? -9.2 : -4.2;
        s.vx = s.rightUp ? -(2.5 + Math.random() * 2) : s.vx - 0.8;
      }

      // Bola perdida abajo
      if (s.by - BALL_R > H) {
        s.balls -= 1;
        setBalls(s.balls);
        if (s.balls <= 0) {
          finishGame('gameover', s.score, 0);
          return;
        }
        s.bx = W / 2 + (Math.random() - 0.5) * 50;
        s.by = 55;
        s.vx = (Math.random() > 0.5 ? 1 : -1) * 2.5;
        s.vy = 0.5;
      }

      // Dibujo
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      // Bumpers
      s.bumpers.forEach((b, idx) => {
        ctx.fillStyle = s.hitFlash === idx ? '#ffffff' : b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 3;
        ctx.stroke();
      });
      s.hitFlash = -1;

      // Flipper izquierdo
      ctx.save();
      ctx.translate(48, fy);
      ctx.rotate(s.leftUp ? -0.45 : 0.25);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(0, -7, 88, 14, 7);
      ctx.fill();
      ctx.restore();

      // Flipper derecho
      ctx.save();
      ctx.translate(W - 48, fy);
      ctx.rotate(s.rightUp ? 0.45 : -0.25);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(-88, -7, 88, 14, 7);
      ctx.fill();
      ctx.restore();

      // Bola
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(s.bx, s.by, BALL_R, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, targetScore, finishGame]);

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={cardStyle}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🔮</div>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Mini Pinball</h2>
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
          <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#7c3aed' }}>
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
        <button onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level} • {score}/{targetScore}</span>
        <span>{'⚪'.repeat(Math.max(0, balls))}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: '100%', maxWidth: `${W}px`, borderRadius: '12px', border: '2px solid #8b5cf6', display: 'block', margin: '0 auto' }}
      />

      {mode === 'playing' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '10px', maxWidth: `${W}px`, marginLeft: 'auto', marginRight: 'auto' }}>
          <button
            onPointerDown={() => { stateRef.current.leftUp = true; }}
            onPointerUp={() => { stateRef.current.leftUp = false; }}
            onPointerLeave={() => { stateRef.current.leftUp = false; }}
            style={{ ...flipperBtn, backgroundColor: '#e0f2fe', color: '#0369a1', border: '2px solid #38bdf8' }}
          >
            ◀ IZQ
          </button>
          <button
            onPointerDown={() => { stateRef.current.rightUp = true; }}
            onPointerUp={() => { stateRef.current.rightUp = false; }}
            onPointerLeave={() => { stateRef.current.rightUp = false; }}
            style={{ ...flipperBtn, backgroundColor: '#f3e8ff', color: '#7e22ce', border: '2px solid #a855f7' }}
          >
            DER ▶
          </button>
        </div>
      )}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={{ marginTop: '12px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 10px' }}>
            {mode === 'won'
              ? `¡Nivel ${level} superado! Nivel ${Math.min(level + 1, 100)} desbloqueado`
              : `¡Sin bolas! Puntos: ${score}/${targetScore}`}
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
const flipperBtn = { height: '72px', borderRadius: '14px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', touchAction: 'manipulation' };
