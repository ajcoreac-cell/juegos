import { useState, useEffect, useRef, useCallback } from 'react';

const BOARD_W = 320;
const BOARD_H = 420;
const BALL_R = 8;
const PADDLE_H = 14;
const BRICK_COLS = 7;
const BRICK_PADDING = 5;
const BRICK_OFFSET_TOP = 34;
const BRICK_OFFSET_LEFT = 10;
const BRICK_H = 18;

const DIFF_CONFIG = {
  easy: { paddleW: 94, speed: 3.2, lives: 4 },
  normal: { paddleW: 76, speed: 4.1, lives: 3 },
  hard: { paddleW: 58, speed: 5.1, lives: 2 },
};

const BRICK_COLORS = [
  ['#fca5a5', '#ef4444', '#7f1d1d'],
  ['#fdba74', '#f97316', '#7c2d12'],
  ['#fde047', '#eab308', '#713f12'],
  ['#86efac', '#22c55e', '#14532d'],
  ['#67e8f9', '#06b6d4', '#164e63'],
  ['#93c5fd', '#3b82f6', '#1e3a8a'],
  ['#c4b5fd', '#8b5cf6', '#4c1d95'],
];

const generateBricks = (level) => {
  const rows = Math.min(7, 3 + Math.floor(level / 4));
  const brickW = (BOARD_W - BRICK_OFFSET_LEFT * 2 - BRICK_PADDING * (BRICK_COLS - 1)) / BRICK_COLS;
  const bricks = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      const pattern = (level + r + c) % (level % 3 === 0 ? 4 : 7);
      if (level > 1 && pattern === 0 && r > 0 && r < rows - 1) continue;
      let hp = 1;
      if (level >= 5 && r === 0) hp = 2;
      if (level >= 15 && (r + c + level) % 5 === 0) hp = 2;
      if (level >= 35 && r === 0) hp = 3;

      bricks.push({
        id: `${r}-${c}`,
        x: BRICK_OFFSET_LEFT + c * (brickW + BRICK_PADDING),
        y: BRICK_OFFSET_TOP + r * (BRICK_H + BRICK_PADDING),
        w: brickW,
        h: BRICK_H,
        hp,
        maxHp: hp,
        palette: BRICK_COLORS[(r + level) % BRICK_COLORS.length],
      });
    }
  }
  return bricks;
};

export default function BreakoutGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CONFIG[difficulty] || DIFF_CONFIG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(cfg.lives);
  const [bricksLeft, setBricksLeft] = useState(0);

  const canvasRef = useRef(null);
  const touchRef = useRef({ lastX: null });
  const stateRef = useRef({
    paddleX: (BOARD_W - cfg.paddleW) / 2,
    ballX: BOARD_W / 2,
    ballY: BOARD_H - 55,
    dx: cfg.speed * 0.75,
    dy: -cfg.speed,
    bricks: [],
    lives: cfg.lives,
    score: 0,
    running: false,
  });

  const finishGame = useCallback(
    (status, finalScore, finalLives) => {
      stateRef.current.running = false;
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: finalScore,
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? Math.max(1, Math.min(3, finalLives)) : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    const speedBoost = Math.min(2.2, (safeLevel - 1) * 0.04);
    const ballSpeed = cfg.speed + speedBoost;
    const newBricks = generateBricks(safeLevel);

    stateRef.current = {
      paddleX: (BOARD_W - cfg.paddleW) / 2,
      ballX: BOARD_W / 2,
      ballY: BOARD_H - 55,
      dx: (Math.random() > 0.5 ? 1 : -1) * ballSpeed * 0.72,
      dy: -ballSpeed,
      bricks: newBricks,
      lives: cfg.lives,
      score: 0,
      running: true,
    };

    setLevel(safeLevel);
    setScore(0);
    setLives(cfg.lives);
    setBricksLeft(newBricks.length);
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

      s.ballX += s.dx;
      s.ballY += s.dy;

      if (s.ballX + BALL_R > BOARD_W || s.ballX - BALL_R < 0) {
        s.dx = -s.dx;
        s.ballX = Math.max(BALL_R, Math.min(BOARD_W - BALL_R, s.ballX));
      }
      if (s.ballY - BALL_R < 0) {
        s.dy = -s.dy;
        s.ballY = BALL_R;
      }

      const paddleY = BOARD_H - PADDLE_H - 18;
      if (
        s.dy > 0 &&
        s.ballY + BALL_R >= paddleY &&
        s.ballY - BALL_R <= paddleY + PADDLE_H &&
        s.ballX >= s.paddleX - BALL_R &&
        s.ballX <= s.paddleX + cfg.paddleW + BALL_R
      ) {
        const hitPos = (s.ballX - (s.paddleX + cfg.paddleW / 2)) / (cfg.paddleW / 2);
        const speed = Math.hypot(s.dx, s.dy);
        const angle = hitPos * (Math.PI / 3);
        s.dx = speed * Math.sin(angle);
        s.dy = -Math.abs(speed * Math.cos(angle));
        s.ballY = paddleY - BALL_R;
      }

      let aliveCount = 0;
      for (let i = 0; i < s.bricks.length; i++) {
        const b = s.bricks[i];
        if (b.hp <= 0) continue;
        aliveCount++;
        if (
          s.ballX + BALL_R > b.x &&
          s.ballX - BALL_R < b.x + b.w &&
          s.ballY + BALL_R > b.y &&
          s.ballY - BALL_R < b.y + b.h
        ) {
          s.dy = -s.dy;
          b.hp -= 1;
          s.score += b.hp === 0 ? 15 : 5;
          setScore(s.score);
          if (b.hp === 0) aliveCount--;
          break;
        }
      }
      setBricksLeft(aliveCount);

      if (aliveCount === 0) {
        finishGame('won', s.score, s.lives);
        return;
      }

      if (s.ballY - BALL_R > BOARD_H) {
        s.lives -= 1;
        setLives(s.lives);
        if (s.lives <= 0) {
          finishGame('gameover', s.score, 0);
          return;
        }
        s.ballX = s.paddleX + cfg.paddleW / 2;
        s.ballY = paddleY - BALL_R - 4;
        const speed = Math.hypot(s.dx, s.dy);
        s.dx = (Math.random() > 0.5 ? 1 : -1) * speed * 0.65;
        s.dy = -speed * 0.76;
      }

      // Fondo con profundidad
      const bg = ctx.createLinearGradient(0, 0, 0, BOARD_H);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#1e293b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, BOARD_W, BOARD_H);

      // Ladrillos 3D biselados con sombra
      s.bricks.forEach((b) => {
        if (b.hp <= 0) return;
        const [light, mid, dark] = b.palette;
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.roundRect(b.x + 2, b.y + 3, b.w, b.h, 4);
        ctx.fill();

        const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
        grad.addColorStop(0, light);
        grad.addColorStop(0.45, mid);
        grad.addColorStop(1, dark);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 4);
        ctx.fill();

        // Brillo superior
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(b.x + 3, b.y + 2, b.w - 6, 3);

        if (b.hp > 1) {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(b.hp, b.x + b.w / 2, b.y + b.h / 2 + 3.5);
        }
      });

      // Paleta 3D metálica con sombra
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(s.paddleX + 2, paddleY + 5, cfg.paddleW, PADDLE_H, 7);
      ctx.fill();

      const padGrad = ctx.createLinearGradient(s.paddleX, paddleY, s.paddleX, paddleY + PADDLE_H);
      padGrad.addColorStop(0, '#bae6fd');
      padGrad.addColorStop(0.5, '#0284c7');
      padGrad.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = padGrad;
      ctx.beginPath();
      ctx.roundRect(s.paddleX, paddleY, cfg.paddleW, PADDLE_H, 7);
      ctx.fill();

      // Bola 3D brillante con sombra
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(s.ballX + 3, s.ballY + 4, BALL_R, 0, Math.PI * 2);
      ctx.fill();

      const ballGrad = ctx.createRadialGradient(s.ballX - 2.5, s.ballY - 2.5, 1, s.ballX, s.ballY, BALL_R);
      ballGrad.addColorStop(0, '#ffffff');
      ballGrad.addColorStop(0.5, '#bae6fd');
      ballGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, BALL_R, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg.paddleW, finishGame]);

  const handleTouchStart = (e) => {
    touchRef.current.lastX = e.touches ? e.touches[0].clientX : e.clientX;
  };
  const handleTouchMove = (e) => {
    if (touchRef.current.lastX === null) return;
    const x = e.touches ? e.touches[0].clientX : e.clientX;
    const dx = x - touchRef.current.lastX;
    touchRef.current.lastX = x;
    const s = stateRef.current;
    s.paddleX = Math.max(0, Math.min(BOARD_W - cfg.paddleW, s.paddleX + deltaScale(dx)));
  };
  const deltaScale = (dx) => dx * 1.25;
  const handleTouchEnd = () => {
    touchRef.current.lastX = null;
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🧱</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Brick Breaker</h2>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#0284c7' }}>▶ Jugar Nivel {level}</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} style={playScreenStyle}>
      <div style={hudStyle}>
        <button onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level} • {bricksLeft} 🧱</span>
        <span>{'❤️'.repeat(Math.max(0, lives))}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={BOARD_W}
        height={BOARD_H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #38bdf8', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && <p style={hintStyle}>Desliza en cualquier parte para mover la barra</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Sin vidas! Puntos: ${score}`}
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
