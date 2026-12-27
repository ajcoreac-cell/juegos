import { useState, useEffect, useRef, useCallback } from 'react';

const BOARD_W = 320;
const BOARD_H = 380;
const BALL_R = 7;
const PADDLE_H = 12;
const BRICK_COLS = 7;
const BRICK_PADDING = 5;
const BRICK_OFFSET_TOP = 32;
const BRICK_OFFSET_LEFT = 10;
const BRICK_H = 16;

const DIFF_CONFIG = {
  easy: { paddleW: 92, speed: 3.1, lives: 4 },
  normal: { paddleW: 74, speed: 4.0, lives: 3 },
  hard: { paddleW: 58, speed: 5.0, lives: 2 },
};

const BRICK_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6'];

// Genera un patrón de ladrillos único según el nivel (1 a 100)
const generateBricks = (level) => {
  const rows = Math.min(7, 3 + Math.floor(level / 4));
  const brickW =
    (BOARD_W - BRICK_OFFSET_LEFT * 2 - BRICK_PADDING * (BRICK_COLS - 1)) / BRICK_COLS;
  const bricks = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      // Crea huecos geométricos en algunos niveles para variar el diseño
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
        color: BRICK_COLORS[(r + level) % BRICK_COLORS.length],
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

  const [mode, setMode] = useState('menu'); // 'menu' | 'playing' | 'won' | 'gameover'
  const [level, setLevel] = useState(maxUnlocked);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(cfg.lives);
  const [bricksLeft, setBricksLeft] = useState(0);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    paddleX: (BOARD_W - cfg.paddleW) / 2,
    ballX: BOARD_W / 2,
    ballY: BOARD_H - 45,
    dx: cfg.speed * 0.75,
    dy: -cfg.speed,
    bricks: [],
    lives: cfg.lives,
    score: 0,
    running: false,
  });

  const touchRef = useRef({ lastX: null });

  const finishGame = useCallback(
    (status, finalScore, finalLives) => {
      stateRef.current.running = false;
      setMode(status);
      const isWin = status === 'won';
      const starsEarned = isWin ? Math.max(1, Math.min(3, finalLives)) : 0;
      onSaveProgress?.({
        score: finalScore,
        passedLevel: isWin ? level : null,
        starsEarned,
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
      ballY: BOARD_H - 45,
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

  // Bucle de dibujo y física
  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;

      // Movimiento de la bola
      s.ballX += s.dx;
      s.ballY += s.dy;

      // Rebote en paredes
      if (s.ballX + BALL_R > BOARD_W || s.ballX - BALL_R < 0) {
        s.dx = -s.dx;
        s.ballX = Math.max(BALL_R, Math.min(BOARD_W - BALL_R, s.ballX));
      }
      if (s.ballY - BALL_R < 0) {
        s.dy = -s.dy;
        s.ballY = BALL_R;
      }

      // Rebote en la paleta
      const paddleY = BOARD_H - PADDLE_H - 12;
      if (
        s.dy > 0 &&
        s.ballY + BALL_R >= paddleY &&
        s.ballY - BALL_R <= paddleY + PADDLE_H &&
        s.ballX >= s.paddleX - BALL_R &&
        s.ballX <= s.paddleX + cfg.paddleW + BALL_R
      ) {
        const hitPos = (s.ballX - (s.paddleX + cfg.paddleW / 2)) / (cfg.paddleW / 2);
        const speed = Math.hypot(s.dx, s.dy);
        const angle = hitPos * (Math.PI / 3); // Máximo 60°
        s.dx = speed * Math.sin(angle);
        s.dy = -Math.abs(speed * Math.cos(angle));
        s.ballY = paddleY - BALL_R;
      }

      // Colisión con bloques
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

      // ¿Ganó el nivel?
      if (aliveCount === 0) {
        finishGame('won', s.score, s.lives);
        return;
      }

      // ¿Perdió una vida?
      if (s.ballY - BALL_R > BOARD_H) {
        s.lives -= 1;
        setLives(s.lives);
        if (s.lives <= 0) {
          finishGame('gameover', s.score, 0);
          return;
        }
        // Reinicia la bola sobre la paleta
        s.ballX = s.paddleX + cfg.paddleW / 2;
        s.ballY = paddleY - BALL_R - 4;
        const speed = Math.hypot(s.dx, s.dy);
        s.dx = (Math.random() > 0.5 ? 1 : -1) * speed * 0.65;
        s.dy = -speed * 0.76;
      }

      // Dibujo
      ctx.clearRect(0, 0, BOARD_W, BOARD_H);

      // Fondo oscuro
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, BOARD_W, BOARD_H);

      // Bloques
      s.bricks.forEach((b) => {
        if (b.hp <= 0) return;
        ctx.fillStyle = b.color;
        ctx.globalAlpha = b.hp === b.maxHp ? 1 : 0.6;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 4);
        ctx.fill();
        ctx.globalAlpha = 1;

        if (b.hp > 1) {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(b.hp, b.x + b.w / 2, b.y + b.h / 2 + 3.5);
        }
      });

      // Paleta
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(s.paddleX, paddleY, cfg.paddleW, PADDLE_H, 6);
      ctx.fill();

      // Bola
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, BALL_R, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg.paddleW, finishGame]);

  // Control táctil tipo trackpad (arrastrar izquierda/derecha)
  const handlePointerStart = (e) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    touchRef.current.lastX = clientX;
  };

  const handlePointerMove = (e) => {
    if (touchRef.current.lastX === null) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const deltaX = clientX - touchRef.current.lastX;
    touchRef.current.lastX = clientX;

    const s = stateRef.current;
    s.paddleX = Math.max(0, Math.min(BOARD_W - cfg.paddleW, s.paddleX + deltaX * 1.25));
  };

  const handlePointerEnd = () => {
    touchRef.current.lastX = null;
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #bae6fd',
        borderRadius: '16px',
        padding: '20px',
        textAlign: 'center',
        boxShadow: '0 2px 8px rgba(2, 132, 199, 0.08)'
      }}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🧱</div>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Brick Breaker</h2>
        <p style={{ margin: '4px 0 8px', fontSize: '13px', color: '#64748b' }}>
          Dificultad: <strong>{difficulty.toUpperCase()}</strong> • Récord: {stats.record}
        </p>
        <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#0284c7', fontWeight: 'bold' }}>
          🔓 Desbloqueados: {maxUnlocked} / 100
        </p>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          marginBottom: '18px'
        }}>
          <button
            onClick={() => setLevel((l) => Math.max(1, l - 1))}
            disabled={level <= 1}
            style={{
              ...levelBtnStyle,
              opacity: level <= 1 ? 0.4 : 1,
              cursor: level <= 1 ? 'not-allowed' : 'pointer',
            }}
          >
            -
          </button>
          <span style={{ fontWeight: 'bold', fontSize: '16px', minWidth: '110px' }}>
            Nivel {level} / 100
          </span>
          <button
            onClick={() => setLevel((l) => Math.min(maxUnlocked, l + 1))}
            disabled={!canGoNext}
            style={{
              ...levelBtnStyle,
              opacity: !canGoNext ? 0.4 : 1,
              cursor: !canGoNext ? 'not-allowed' : 'pointer',
            }}
          >
            {canGoNext ? '+' : '🔒'}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            onClick={() => startGame(level)}
            style={{
              padding: '14px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: '#0284c7',
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            ▶ Jugar Nivel {level}
          </button>
          <button
            onClick={onBack}
            style={{
              padding: '12px',
              borderRadius: '12px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: '14px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            ← Volver al catálogo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      backgroundColor: '#ffffff',
      border: '1px solid #bae6fd',
      borderRadius: '16px',
      padding: '12px',
      textAlign: 'center',
      touchAction: 'none',
      userSelect: 'none'
    }}>
      {/* Barra superior */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '8px',
        fontSize: '13px',
        fontWeight: 'bold'
      }}>
        <button
          onClick={() => {
            stateRef.current.running = false;
            setMode('menu');
          }}
          style={{
            border: '1px solid #cbd5e1',
            backgroundColor: '#f8fafc',
            borderRadius: '8px',
            padding: '6px 10px',
            cursor: 'pointer'
          }}
        >
          ← Salir
        </button>
        <span>Nv. {level} • {bricksLeft} 🧱</span>
        <span style={{ color: '#ef4444' }}>{'❤️'.repeat(Math.max(0, lives))}</span>
      </div>

      {/* Tablero Canvas */}
      <canvas
        ref={canvasRef}
        width={BOARD_W}
        height={BOARD_H}
        onTouchStart={handlePointerStart}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerEnd}
        style={{
          width: '100%',
          maxWidth: `${BOARD_W}px`,
          borderRadius: '10px',
          border: '2px solid #0284c7',
          display: 'block',
          margin: '0 auto',
          touchAction: 'none'
        }}
      />

      {/* Trackpad horizontal inferior */}
      {mode === 'playing' && (
        <div
          onTouchStart={handlePointerStart}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerEnd}
          onMouseDown={handlePointerStart}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerEnd}
          onMouseLeave={handlePointerEnd}
          style={{
            marginTop: '12px',
            height: '86px',
            width: '100%',
            maxWidth: `${BOARD_W}px`,
            marginLeft: 'auto',
            marginRight: 'auto',
            backgroundColor: '#dbeafe',
            border: '2px dashed #60a5fa',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#1d4ed8',
            fontSize: '13px',
            fontWeight: 'bold',
            touchAction: 'none',
            cursor: 'grab'
          }}
        >
          ◄  DESLIZA PARA MOVER  ►
        </div>
      )}

      {/* Mensaje al terminar */}
      {(mode === 'won' || mode === 'gameover') && (
        <div style={{ marginTop: '14px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 6px' }}>
            {mode === 'won'
              ? `¡Nivel ${level} superado! Desbloqueaste el Nivel ${Math.min(level + 1, 100)}`
              : '¡Sin vidas! Intenta de nuevo'}
          </p>
          <p style={{ fontSize: '13px', color: '#0284c7', margin: '0 0 10px', fontWeight: 'bold' }}>
            Puntos: {score}
          </p>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            {mode === 'won' && level < 100 ? (
              <button
                onClick={() => startGame(level + 1)}
                style={{
                  padding: '12px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#16a34a',
                  color: '#fff',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                Siguiente Nivel ({level + 1}) →
              </button>
            ) : (
              <button
                onClick={() => startGame(level)}
                style={{
                  padding: '12px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#0284c7',
                  color: '#fff',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                🔄 Reintentar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const levelBtnStyle = {
  width: '40px',
  height: '40px',
  borderRadius: '10px',
  border: '1px solid #bae6fd',
  backgroundColor: '#f0f9ff',
  fontSize: '20px',
  fontWeight: 'bold',
};
