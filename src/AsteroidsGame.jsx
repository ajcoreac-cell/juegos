import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 440;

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
    const dist = 120 + Math.random() * 60;
    const spd = baseSpeed + Math.min(1.2, level * 0.015);
    rocks.push({
      x: (W / 2 + Math.cos(angle) * dist + W) % W,
      y: (H / 2 + Math.sin(angle) * dist + H) % H,
      vx: Math.cos(Math.random() * Math.PI * 2) * spd,
      vy: Math.sin(Math.random() * Math.PI * 2) * spd,
      r: 23,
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

      if (s.frame % 13 === 0) {
        s.bullets.push({
          x: sx + Math.cos(s.angle) * 18,
          y: sy + Math.sin(s.angle) * 18,
          vx: Math.cos(s.angle) * 6.8,
          vy: Math.sin(s.angle) * 6.8,
          life: 60,
        });
      }

      for (let i = s.bullets.length - 1; i >= 0; i--) {
        const b = s.bullets[i];
        b.x += b.vx;
        b.y += b.vy;
        b.life--;
        if (b.life <= 0 || b.x < 0 || b.x > W || b.y < 0 || b.y > H) s.bullets.splice(i, 1);
      }

      s.rocks.forEach((r) => {
        r.x = (r.x + r.vx + W) % W;
        r.y = (r.y + r.vy + H) % H;
      });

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
                  x: r.x, y: r.y,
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

      if (s.invuln === 0 && s.rocks.some((r) => Math.hypot(r.x - sx, r.y - sy) < r.r + 12)) {
        s.lives -= 1;
        s.invuln = 80;
        setLives(s.lives);
        if (s.lives <= 0) {
          finishGame('gameover', s.score, 0);
          return;
        }
      }

      // Espacio profundo
      const bg = ctx.createRadialGradient(W / 2, H / 2, 15, W / 2, H / 2, H * 0.72);
      bg.addColorStop(0, '#1e293b');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Rocas 3D con volumen y cráteres
      s.rocks.forEach((r) => {
        const rg = ctx.createRadialGradient(r.x - r.r * 0.3, r.y - r.r * 0.3, r.r * 0.15, r.x, r.y, r.r);
        rg.addColorStop(0, '#cbd5e1');
        rg.addColorStop(0.55, '#64748b');
        rg.addColorStop(1, '#1e293b');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(15,23,42,0.38)';
        ctx.beginPath();
        ctx.arc(r.x + r.r * 0.25, r.y + r.r * 0.2, r.r * 0.24, 0, Math.PI * 2);
        ctx.fill();
      });

      // Balas luminosas
      ctx.fillStyle = '#fef08a';
      s.bullets.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Nave 3D central
      if (s.invuln % 10 < 5) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(s.angle);
        const sg = ctx.createLinearGradient(18, -10, -12, 10);
        sg.addColorStop(0, '#bae6fd');
        sg.addColorStop(0.5, '#0284c7');
        sg.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-12, -11);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-12, 11);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg.rockSpeed, level, finishGame]);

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
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>☄️</div>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#475569' }}>▶ Jugar Nivel {level}</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div onTouchStart={aimAtTouch} onTouchMove={aimAtTouch} style={playScreenStyle}>
      <div style={hudStyle}>
        <button onTouchStart={(e) => e.stopPropagation()} onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level} • ☄️ {rocksLeft}</span>
        <span>{'❤️'.repeat(Math.max(0, lives))}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #64748b', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && <p style={hintStyle}>Toca o arrastra para apuntar la nave (auto-disparo)</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div onTouchStart={(e) => e.stopPropagation()} style={overlayStyle}>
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
