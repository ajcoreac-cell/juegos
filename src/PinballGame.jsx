import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 440;
const BALL_R = 9;
const FLIPPER_Y = H - 54;

const DIFF_CFG = {
  easy: { gravity: 0.19, bounce: 1.08, balls: 4 },
  normal: { gravity: 0.24, bounce: 1.04, balls: 3 },
  hard: { gravity: 0.30, bounce: 1.0, balls: 2 },
};

const createBumpers = (level) => {
  const base = [
    { x: 95, y: 120, r: 24, pts: 25, palette: ['#f9a8d4', '#ec4899', '#831843'] },
    { x: 225, y: 120, r: 24, pts: 25, palette: ['#d8b4fe', '#8b5cf6', '#4c1d95'] },
    { x: 160, y: 195, r: 26, pts: 40, palette: ['#67e8f9', '#06b6d4', '#164e63'] },
  ];
  if (level >= 3) {
    base.push({ x: 75, y: 250, r: 18, pts: 30, palette: ['#fde68a', '#f59e0b', '#78350f'] });
    base.push({ x: 245, y: 250, r: 18, pts: 30, palette: ['#fde68a', '#f59e0b', '#78350f'] });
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
  const containerRef = useRef(null);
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
      vx: (Math.random() > 0.5 ? 1 : -1) * (2.4 + Math.min(1.5, safeLevel * 0.02)),
      vy: 0.6,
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

    // Rampa inclinada para que la bola NUNCA se cuele por los costados
    const collideRamp = (x1, y1, x2, y2) => {
      const s = stateRef.current;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      const t = Math.max(0, Math.min(1, ((s.bx - x1) * dx + (s.by - y1) * dy) / lenSq));
      const cx = x1 + t * dx;
      const cy = y1 + t * dy;
      const distX = s.bx - cx;
      const distY = s.by - cy;
      const dist = Math.hypot(distX, distY);
      const minDist = BALL_R + 5;
      if (dist < minDist && dist > 0) {
        const nx = distX / dist;
        const ny = distY / dist;
        s.bx = cx + nx * minDist;
        s.by = cy + ny * minDist;
        const dot = s.vx * nx + s.vy * ny;
        if (dot < 0) {
          s.vx = (s.vx - 2 * dot * nx) * 0.85;
          s.vy = (s.vy - 2 * dot * ny) * 0.85;
        }
      }
    };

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

      // Guías/rampas laterales inclinadas que llevan la bola directo a los flippers
      collideRamp(0, FLIPPER_Y - 78, 52, FLIPPER_Y + 2);
      collideRamp(W, FLIPPER_Y - 78, W - 52, FLIPPER_Y + 2);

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
          const spd = Math.min(8.8, Math.max(5.0, Math.hypot(s.vx, s.vy) * cfg.bounce));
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

      // Flippers más largos que cubren mejor el canal central
      const inLeft = s.bx > 42 && s.bx < 146 && s.by + BALL_R > FLIPPER_Y - (s.leftUp ? 18 : 2) && s.by - BALL_R < FLIPPER_Y + 18;
      const inRight = s.bx > W - 146 && s.bx < W - 42 && s.by + BALL_R > FLIPPER_Y - (s.rightUp ? 18 : 2) && s.by - BALL_R < FLIPPER_Y + 18;

      if (inLeft && s.vy > 0) {
        s.by = FLIPPER_Y - (s.leftUp ? 20 : 4) - BALL_R;
        s.vy = s.leftUp ? -9.8 : -4.4;
        s.vx = s.leftUp ? 2.4 + Math.random() * 2.2 : s.vx + 0.9;
      }
      if (inRight && s.vy > 0) {
        s.by = FLIPPER_Y - (s.rightUp ? 20 : 4) - BALL_R;
        s.vy = s.rightUp ? -9.8 : -4.4;
        s.vx = s.rightUp ? -(2.4 + Math.random() * 2.2) : s.vx - 0.9;
      }

      // Bola perdida por el centro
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
        s.vy = 0.6;
      }

      // Fondo mesa 3D
      const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, H * 0.72);
      bg.addColorStop(0, '#1e1b4b');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Dibujar rampas/guías laterales 3D
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, FLIPPER_Y - 78);
      ctx.lineTo(52, FLIPPER_Y + 2);
      ctx.moveTo(W, FLIPPER_Y - 78);
      ctx.lineTo(W - 52, FLIPPER_Y + 2);
      ctx.stroke();

      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, FLIPPER_Y - 80);
      ctx.lineTo(52, FLIPPER_Y);
      ctx.moveTo(W, FLIPPER_Y - 80);
      ctx.lineTo(W - 52, FLIPPER_Y);
      ctx.stroke();

      // Bumpers 3D luminosos
      s.bumpers.forEach((b, idx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.arc(b.x + 2, b.y + 5, b.r, 0, Math.PI * 2);
        ctx.fill();

        const grad = ctx.createRadialGradient(b.x - 6, b.y - 6, 3, b.x, b.y, b.r);
        if (s.hitFlash === idx) {
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(1, '#facc15');
        } else {
          grad.addColorStop(0, b.palette[0]);
          grad.addColorStop(0.55, b.palette[1]);
          grad.addColorStop(1, b.palette[2]);
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      });
      s.hitFlash = -1;

      // Flipper izquierdo 3D
      ctx.save();
      ctx.translate(48, FLIPPER_Y);
      ctx.rotate(s.leftUp ? -0.45 : 0.25);
      const fgL = ctx.createLinearGradient(0, -8, 0, 8);
      fgL.addColorStop(0, '#bae6fd');
      fgL.addColorStop(0.5, '#0284c7');
      fgL.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = fgL;
      ctx.beginPath();
      ctx.roundRect(0, -8, 92, 16, 8);
      ctx.fill();
      ctx.restore();

      // Flipper derecho 3D
      ctx.save();
      ctx.translate(W - 48, FLIPPER_Y);
      ctx.rotate(s.rightUp ? 0.45 : -0.25);
      const fgR = ctx.createLinearGradient(0, -8, 0, 8);
      fgR.addColorStop(0, '#bae6fd');
      fgR.addColorStop(0.5, '#0284c7');
      fgR.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = fgR;
      ctx.beginPath();
      ctx.roundRect(-92, -8, 92, 16, 8);
      ctx.fill();
      ctx.restore();

      // Bola metálica 3D con sombra
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.arc(s.bx + 3, s.by + 4, BALL_R, 0, Math.PI * 2);
      ctx.fill();

      const bgBall = ctx.createRadialGradient(s.bx - 3, s.by - 3, 1.5, s.bx, s.by, BALL_R);
      bgBall.addColorStop(0, '#ffffff');
      bgBall.addColorStop(0.55, '#cbd5e1');
      bgBall.addColorStop(1, '#475569');
      ctx.fillStyle = bgBall;
      ctx.beginPath();
      ctx.arc(s.bx, s.by, BALL_R, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, targetScore, finishGame]);

  const updateFlippers = (e) => {
    if (mode !== 'playing' || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const midX = rect.left + rect.width / 2;
    let left = false;
    let right = false;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].clientX < midX) left = true;
      else right = true;
    }
    stateRef.current.leftUp = left;
    stateRef.current.rightUp = right;
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🔮</div>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#7c3aed' }}>▶ Jugar Nivel {level}</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onTouchStart={updateFlippers}
      onTouchMove={updateFlippers}
      onTouchEnd={updateFlippers}
      onTouchCancel={updateFlippers}
      style={playScreenStyle}
    >
      <div style={hudStyle}>
        <button onTouchStart={(e) => e.stopPropagation()} onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level} • {score}/{targetScore}</span>
        <span>{'⚪'.repeat(Math.max(0, balls))}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #8b5cf6', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto' }}
      />

      {mode === 'playing' && <p style={hintStyle}>Toca izquierda o derecha para activar los flippers</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div onTouchStart={(e) => e.stopPropagation()} style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Sin bolas! Puntos: ${score}/${targetScore}`}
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
