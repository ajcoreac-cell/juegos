import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 440;

const DIFF_CFG = {
  easy: { spawnRate: 52, enemySpeed: 1.9, lives: 4 },
  normal: { spawnRate: 38, enemySpeed: 2.5, lives: 3 },
  hard: { spawnRate: 26, enemySpeed: 3.3, lives: 2 },
};

const ENEMY_PALETTES = [
  ['#fca5a5', '#ef4444', '#7f1d1d'],
  ['#fdba74', '#f97316', '#7c2d12'],
  ['#d8b4fe', '#a855f7', '#581c87'],
];

export default function StarForceGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [kills, setKills] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(cfg.lives);

  const canvasRef = useRef(null);
  const touchRef = useRef(null);
  const stateRef = useRef({
    px: W / 2, py: H - 62,
    bullets: [], enemies: [],
    kills: 0, score: 0, lives: cfg.lives,
    frame: 0, running: false,
  });

  const targetKills = 10 + Math.floor(level * 0.8);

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
    stateRef.current = {
      px: W / 2, py: H - 62,
      bullets: [], enemies: [],
      kills: 0, score: 0, lives: cfg.lives,
      frame: 0, running: true,
    };
    setLevel(safeLevel);
    setKills(0);
    setScore(0);
    setLives(cfg.lives);
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const spawnEvery = Math.max(16, cfg.spawnRate - Math.floor(level / 4));
    const speed = cfg.enemySpeed + Math.min(1.8, level * 0.02);

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;
      s.frame++;

      if (s.frame % 11 === 0) {
        s.bullets.push({ x: s.px - 8, y: s.py - 16 });
        s.bullets.push({ x: s.px + 8, y: s.py - 16 });
      }

      if (s.frame % spawnEvery === 0) {
        s.enemies.push({
          x: 24 + Math.random() * (W - 48),
          y: -22,
          vx: (Math.random() - 0.5) * 1.4,
          vy: speed + Math.random() * 0.8,
          r: 15,
          palette: ENEMY_PALETTES[Math.floor(Math.random() * ENEMY_PALETTES.length)],
        });
      }

      for (let i = s.bullets.length - 1; i >= 0; i--) {
        s.bullets[i].y -= 7.8;
        if (s.bullets[i].y < -12) s.bullets.splice(i, 1);
      }

      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const e = s.enemies[i];
        e.x += e.vx;
        e.y += e.vy;
        if (e.x < 18 || e.x > W - 18) e.vx = -e.vx;

        if (e.y > H + 26) {
          s.enemies.splice(i, 1);
          continue;
        }

        if (Math.hypot(e.x - s.px, e.y - s.py) < e.r + 13) {
          s.enemies.splice(i, 1);
          s.lives -= 1;
          setLives(s.lives);
          if (s.lives <= 0) {
            finishGame('gameover', s.score, 0);
            return;
          }
          continue;
        }

        let hit = false;
        for (let j = s.bullets.length - 1; j >= 0; j--) {
          const b = s.bullets[j];
          if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 4) {
            s.bullets.splice(j, 1);
            hit = true;
            break;
          }
        }
        if (hit) {
          s.enemies.splice(i, 1);
          s.kills += 1;
          s.score += 25;
          setKills(s.kills);
          setScore(s.score);
          if (s.kills >= targetKills) {
            finishGame('won', s.score + level * 20, s.lives);
            return;
          }
        }
      }

      const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, H * 0.72);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 20; i++) {
        ctx.fillRect((i * 53) % W, (s.frame * 2.2 + i * 37) % H, 2, 2);
      }

      // Enemigos 3D con volumen
      s.enemies.forEach((e) => {
        const eg = ctx.createLinearGradient(e.x, e.y - e.r, e.x, e.y + e.r);
        eg.addColorStop(0, e.palette[0]);
        eg.addColorStop(0.5, e.palette[1]);
        eg.addColorStop(1, e.palette[2]);
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y + e.r);
        ctx.lineTo(e.x - e.r, e.y - e.r);
        ctx.lineTo(e.x, e.y - e.r * 0.45);
        ctx.lineTo(e.x + e.r, e.y - e.r);
        ctx.closePath();
        ctx.fill();
      });

      // Balas neón
      ctx.fillStyle = '#bae6fd';
      s.bullets.forEach((b) => {
        ctx.fillRect(b.x - 2, b.y, 4, 11);
      });

      // Nave jugador 3D
      const sg = ctx.createLinearGradient(s.px - 16, s.py - 18, s.px + 16, s.py + 14);
      sg.addColorStop(0, '#bbf7d0');
      sg.addColorStop(0.5, '#22c55e');
      sg.addColorStop(1, '#14532d');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(s.px, s.py - 19);
      ctx.lineTo(s.px + 16, s.py + 12);
      ctx.lineTo(s.px, s.py + 5);
      ctx.lineTo(s.px - 16, s.py + 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(s.px, s.py - 2, 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level, targetKills, finishGame]);

  const handleTouchStart = (e) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
  };
  const handleTouchMove = (e) => {
    if (!touchRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - touchRef.current.x;
    const dy = t.clientY - touchRef.current.y;
    touchRef.current = { x: t.clientX, y: t.clientY };
    const s = stateRef.current;
    s.px = Math.max(18, Math.min(W - 18, s.px + dx * 1.25));
    s.py = Math.max(40, Math.min(H - 22, s.py + dy * 1.25));
  };
  const handleTouchEnd = () => {
    touchRef.current = null;
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🚀</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Star Force</h2>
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
        <button onTouchStart={(e) => e.stopPropagation()} onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level} • 🚀 {kills}/{targetKills}</span>
        <span>{'❤️'.repeat(Math.max(0, lives))}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #38bdf8', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && <p style={hintStyle}>Desliza en cualquier parte para pilotar tu nave</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div onTouchStart={(e) => e.stopPropagation()} style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Derribado! Puntos: ${score}`}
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
