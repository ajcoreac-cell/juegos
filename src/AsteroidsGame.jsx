import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 380;

const DIFF_CFG = {
  easy: { rockSpeed: 1.1, lives: 4 },
  normal: { rockSpeed: 1.55, lives: 3 },
  hard: { rockSpeed: 2.05, lives: 2 },
};

const createRocks = (level, baseSpeed) => {
  const count = Math.min(12, 3 + Math.floor(level / 3));
  const rocks = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 110 + Math.random() * 55;
    const spd = baseSpeed + Math.min(1.2, level * 0.015);
    rocks.push({
      x: (W / 2 + Math.cos(angle) * dist + W) % W,
      y: (H / 2 + Math.sin(angle) * dist + H) % H,
      vx: Math.cos(Math.random() * Math.PI * 2) * spd,
      vy: Math.sin(Math.random() * Math.PI * 2) * spd,
      r: 22,
    });
  }
  return rocks;
};

export default function AsteroidsGame({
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
  const [lives, setLives] = useState(cfg.lives);
  const [rocksLeft, setRocksLeft] = useState(0);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    angle: -Math.PI / 2,
    bullets: [],
    rocks: [],
    score: 0,
    lives: cfg.lives,
    invuln: 0,
    frame: 0,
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
    const rocks = createRocks(safeLevel, cfg.rockSpeed);
    stateRef.current = {
      angle: -Math.PI / 2,
      bullets: [],
      rocks,
      score: 0,
      lives: cfg.lives,
      invuln: 60,
      frame: 0,
      running: true,
    };
    setLevel(safeLevel);
    setScore(0);
    setLives(cfg.lives);
    setRocksLeft(rocks.length);
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const sx = W / 2;
    const sy = H / 2;

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;
      s.frame++;
      if (s.invuln > 0) s.invuln--;

      // Auto-disparo
      if (s.frame % 14 === 0) {
        s.bullets.push({
          x: sx + Math.cos(s.angle) * 16,
          y: sy + Math.sin(s.angle) * 16,
          vx: Math.cos(s.angle) * 6.5,
          vy: Math.sin(s.angle) * 6.5,
          life: 55,
        });
      }

      // Mover balas
      for (let i = s.bullets.length - 1; i >= 0; i--) {
        const b = s.bullets[i];
        b.x += b.vx;
        b.y += b.vy;
        b.life--;
        if (b.life <= 0 || b.x < 0 || b.x > W || b.y < 0 || b.y > H) {
          s.bullets.splice(i, 1);
        }
      }

      // Mover asteroides
      s.rocks.forEach((r) => {
        r.x = (r.x + r.vx + W) % W;
        r.y = (r.y + r.vy + H) % H;
      });

      // Colisiones bala-asteroide
      for (let i = s.bullets.length - 1; i >= 0; i--) {
        const b = s.bullets[i];
        for (let j = s.rocks.length - 1; j >= 0; j--) {
          const r = s.rocks[j];
          if (Math.hypot(b.x - r.x, b.y - r.y) < r.r + 3) {
            s.bullets.splice(i, 1);
            s.rocks.splice(j, 1);
            s.score += r.r > 15 ? 20 : 35;
            setScore(s.score);

            if (r.r > 15) {
              for (let k = 0; k < 2; k++) {
                const a = Math.random() * Math.PI * 2;
                s.rocks.push({
                  x: r.x,
                  y: r.y,
                  vx: Math.cos(a) * (cfg.rockSpeed + 0.7),
                  vy: Math.sin(a) * (cfg.rockSpeed + 0.7),
                  r: 12,
                });
              }
            }
            break;
          }
        }
      }

      setRocksLeft(s.rocks.length);
      if (s.rocks.length === 0) {
        finishGame('won', s.score + level * 20, s.lives);
        return;
      }

      // Colisión asteroide-nave
      if (s.invuln === 0) {
        const hitShip = s.rocks.some((r) => Math.hypot(r.x - sx, r.y - sy) < r.r + 11);
        if (hitShip) {
          s.lives -= 1;
          s.invuln = 80;
          setLives(s.lives);
          if (s.lives <= 0) {
            finishGame('gameover', s.score, 0);
            return;
          }
        }
      }

      // Dibujo
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      // Asteroides
      s.rocks.forEach((r) => {
        ctx.strokeStyle = '#94a3b8';
        ctx.fillStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Balas
      ctx.fillStyle = '#facc15';
      s.bullets.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Nave central
      if (s.invuln % 10 < 5) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(s.angle);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-11, -10);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-11, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg.rockSpeed, level, finishGame]);

  // Apuntar la nave directo hacia el dedo en tiempo real
  const aimAtTouch = (e) => {
    if (mode !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    const tx = ((t.clientX - rect.left) / rect.width) * W;
    const ty = ((t.clientY - rect.top) / rect.height) * H;
    stateRef.current.angle = Math.atan2(ty - H / 2, tx - W / 2);
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={cardStyle}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>☄️</div>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Asteroids</h2>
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
          <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#475569' }}>
            ▶ Jugar Nivel {level}
          </button>
          <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
        </div>
      </div>
    );
  }

  return (
    <div
      onTouchStart={aimAtTouch}
      onTouchMove={aimAtTouch}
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
          onTouchStart={(e) => e.stopPropagation()}
          onClick={() => { stateRef.current.running = false; setMode('menu'); }}
          style={exitBtn}
        >
          ← Salir
        </button>
        <span>Nv. {level} • ☄️ {rocksLeft}</span>
        <span>{'❤️'.repeat(Math.max(0, lives))}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: '100%', maxWidth: `${W + 40}px`, borderRadius: '12px', border: '2px solid #475569', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && (
        <p style={{ fontSize: '12px', color: '#64748b', margin: '10px 0 0' }}>
          Toca o arrastra el dedo para apuntar la nave (auto-disparo)
        </p>
      )}

      {(mode === 'won' || mode === 'gameover') && (
        <div onTouchStart={(e) => e.stopPropagation()} style={{ marginTop: '14px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 10px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Sin vidas! Puntos: ${score}`}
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
