import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 440;

const DIFF_CFG = {
  easy: { spawnEvery: 52, bombChance: 0.14, lives: 4 },
  normal: { spawnEvery: 38, bombChance: 0.22, lives: 3 },
  hard: { spawnEvery: 28, bombChance: 0.30, lives: 2 },
};

const FRUITS = [
  { colors: ['#fca5a5', '#ef4444', '#7f1d1d'], r: 22 }, // sandía/manzana
  { colors: ['#fde047', '#f59e0b', '#78350f'], r: 20 }, // naranja/mango
  { colors: ['#bef264', '#84cc16', '#365314'], r: 19 }, // lima
  { colors: ['#d8b4fe', '#a855f7', '#581c87'], r: 21 }, // uva/ciruela
];

export default function FruitSliceGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [sliced, setSliced] = useState(0);
  const [lives, setLives] = useState(cfg.lives);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    items: [],
    trail: [],
    particles: [],
    sliced: 0,
    lives: cfg.lives,
    frame: 0,
    running: false,
  });

  const targetSlice = 10 + Math.floor(level * 0.8);

  const finishGame = useCallback(
    (status, finalSliced, finalLives) => {
      stateRef.current.running = false;
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: finalSliced * 15 + (isWin ? level * 15 : 0),
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? Math.max(1, Math.min(3, finalLives)) : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    stateRef.current = {
      items: [],
      trail: [],
      particles: [],
      sliced: 0,
      lives: cfg.lives,
      frame: 0,
      running: true,
    };
    setLevel(safeLevel);
    setSliced(0);
    setLives(cfg.lives);
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const spawnEvery = Math.max(18, cfg.spawnEvery - Math.floor(level / 5));

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;
      s.frame++;

      if (s.frame % spawnEvery === 0) {
        const isBomb = Math.random() < cfg.bombChance;
        const fruit = FRUITS[Math.floor(Math.random() * FRUITS.length)];
        const x = 44 + Math.random() * (W - 88);
        s.items.push({
          x,
          y: H + 26,
          vx: (W / 2 - x) * 0.014 + (Math.random() - 0.5) * 1.4,
          vy: -(10.2 + Math.random() * 2.2),
          r: isBomb ? 20 : fruit.r,
          isBomb,
          colors: isBomb ? ['#64748b', '#1e293b', '#020617'] : fruit.colors,
        });
      }

      for (let i = s.items.length - 1; i >= 0; i--) {
        const it = s.items[i];
        it.vy += 0.24;
        it.x += it.vx;
        it.y += it.vy;
        if (it.y > H + 48 && it.vy > 0) s.items.splice(i, 1);
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.18;
        p.life--;
        if (p.life <= 0) s.particles.splice(i, 1);
      }

      if (s.trail.length > 0) {
        s.trail.forEach((pt) => pt.life--);
        s.trail = s.trail.filter((pt) => pt.life > 0);
      }

      // Fondo madera/dojo oscuro
      const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, H * 0.72);
      bg.addColorStop(0, '#451a03');
      bg.addColorStop(1, '#1c0a00');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Frutas y bombas 3D
      s.items.forEach((it) => {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.arc(it.x + 3, it.y + 6, it.r, 0, Math.PI * 2);
        ctx.fill();

        const g = ctx.createRadialGradient(it.x - 6, it.y - 6, 2, it.x, it.y, it.r);
        g.addColorStop(0, it.colors[0]);
        g.addColorStop(0.55, it.colors[1]);
        g.addColorStop(1, it.colors[2]);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
        ctx.fill();

        if (it.isBomb) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(it.x, it.y - it.r - 2, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.beginPath();
          ctx.ellipse(it.x - 6, it.y - 7, 5, 3, -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Partículas de jugo
      s.particles.forEach((p) => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 24;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Estela de la cuchilla táctil
      if (s.trail.length > 1) {
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.trail[0].x, s.trail[0].y);
        for (let i = 1; i < s.trail.length; i++) {
          ctx.lineTo(s.trail[i].x, s.trail[i].y);
        }
        ctx.stroke();
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level]);

  const handleSlice = (e) => {
    if (mode !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    const tx = ((t.clientX - rect.left) / rect.width) * W;
    const ty = ((t.clientY - rect.top) / rect.height) * H;
    const s = stateRef.current;

    s.trail.push({ x: tx, y: ty, life: 8 });
    if (s.trail.length > 12) s.trail.shift();

    for (let i = s.items.length - 1; i >= 0; i--) {
      const it = s.items[i];
      if (Math.hypot(tx - it.x, ty - it.y) <= it.r + 10) {
        s.items.splice(i, 1);

        // Efecto de partículas
        for (let k = 0; k < 8; k++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 2 + Math.random() * 3.5;
          s.particles.push({
            x: it.x, y: it.y,
            vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
            r: 3 + Math.random() * 3,
            color: it.isBomb ? '#ef4444' : it.colors[1],
            life: 24,
          });
        }

        if (it.isBomb) {
          s.lives -= 1;
          setLives(s.lives);
          if (s.lives <= 0) {
            finishGame('gameover', s.sliced, 0);
            return;
          }
        } else {
          s.sliced += 1;
          setSliced(s.sliced);
          if (s.sliced >= targetSlice) {
            finishGame('won', s.sliced, s.lives);
            return;
          }
        }
      }
    }
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🍉</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Fruit Slice</h2>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#db2777' }}>▶ Jugar Nivel {level}</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div onTouchMove={handleSlice} onPointerMove={(e) => e.buttons === 1 && handleSlice(e)} style={playScreenStyle}>
      <div style={hudStyle}>
        <button onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level} • 🍉 {sliced}/{targetSlice}</span>
        <span>{'❤️'.repeat(Math.max(0, lives))}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #ec4899', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && <p style={hintStyle}>Desliza el dedo para cortar las frutas • ¡Evita bombas!</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Cortaste una bomba! Lograste ${sliced}/${targetSlice}`}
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
