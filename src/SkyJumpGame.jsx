import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 420;
const PLAYER_R = 13;
const PLAT_W = 60;
const PLAT_H = 14;

const DIFF_CFG = {
  easy: { gravity: 0.30, jump: -9.8, gapMax: 66 },
  normal: { gravity: 0.35, jump: -10.1, gapMax: 80 },
  hard: { gravity: 0.42, jump: -10.5, gapMax: 92 },
};

const createPlatforms = (level, gapMax) => {
  const plats = [{ x: W / 2 - PLAT_W / 2, y: H - 30, vx: 0, moving: false }];
  let y = H - 30;
  for (let i = 0; i < 11; i++) {
    y -= 42 + Math.random() * (gapMax - 42);
    const moving = level >= 3 && Math.random() < Math.min(0.65, level * 0.03);
    plats.push({
      x: Math.random() * (W - PLAT_W),
      y,
      vx: moving ? (Math.random() > 0.5 ? 1 : -1) * (0.9 + Math.min(1.6, level * 0.03)) : 0,
      moving,
    });
  }
  return plats;
};

export default function SkyJumpGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [height, setHeight] = useState(0);

  const canvasRef = useRef(null);
  const touchRef = useRef(null);
  const stateRef = useRef({
    px: W / 2, py: H - 55, vy: cfg.jump, plats: [], height: 0, running: false,
  });

  const targetHeight = 600 + level * 140;

  const finishGame = useCallback(
    (status, finalHeight) => {
      stateRef.current.running = false;
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: Math.floor(finalHeight / 10) + (isWin ? level * 15 : 0),
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? 3 : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    stateRef.current = {
      px: W / 2, py: H - 55, vy: cfg.jump,
      plats: createPlatforms(safeLevel, cfg.gapMax),
      height: 0, running: true,
    };
    setLevel(safeLevel);
    setHeight(0);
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
      s.py += s.vy;
      if (s.px < 0) s.px = W;
      if (s.px > W) s.px = 0;

      s.plats.forEach((p) => {
        if (p.moving) {
          p.x += p.vx;
          if (p.x <= 0 || p.x + PLAT_W >= W) p.vx = -p.vx;
        }
      });

      if (s.vy > 0) {
        for (let i = 0; i < s.plats.length; i++) {
          const p = s.plats[i];
          if (s.px + PLAYER_R * 0.6 >= p.x && s.px - PLAYER_R * 0.6 <= p.x + PLAT_W && s.py + PLAYER_R >= p.y && s.py + PLAYER_R <= p.y + PLAT_H + s.vy) {
            s.vy = cfg.jump;
            break;
          }
        }
      }

      if (s.py < H * 0.45) {
        const diff = H * 0.45 - s.py;
        s.py = H * 0.45;
        s.height += diff;
        setHeight(Math.floor(s.height));
        if (s.height >= targetHeight) {
          finishGame('won', s.height);
          return;
        }
        s.plats.forEach((p) => { p.y += diff; });
        s.plats = s.plats.filter((p) => p.y < H + 20);
        while (s.plats.length < 11) {
          const highestY = Math.min(...s.plats.map((p) => p.y));
          const moving = level >= 3 && Math.random() < Math.min(0.65, level * 0.03);
          s.plats.push({
            x: Math.random() * (W - PLAT_W),
            y: highestY - (42 + Math.random() * (cfg.gapMax - 42)),
            vx: moving ? (Math.random() > 0.5 ? 1 : -1) * (0.9 + Math.min(1.6, level * 0.03)) : 0,
            moving,
          });
        }
      }

      if (s.py - PLAYER_R > H) {
        finishGame('gameover', s.height);
        return;
      }

      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0369a1');
      sky.addColorStop(0.5, '#38bdf8');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Plataformas 3D con bisel y sombra
      s.plats.forEach((p) => {
        ctx.fillStyle = 'rgba(15,23,42,0.22)';
        ctx.beginPath();
        ctx.roundRect(p.x + 2, p.y + 4, PLAT_W, PLAT_H, 7);
        ctx.fill();

        const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + PLAT_H);
        if (p.moving) {
          g.addColorStop(0, '#fde68a');
          g.addColorStop(0.5, '#f59e0b');
          g.addColorStop(1, '#b45309');
        } else {
          g.addColorStop(0, '#bbf7d0');
          g.addColorStop(0.5, '#22c55e');
          g.addColorStop(1, '#15803d');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, PLAT_W, PLAT_H, 7);
        ctx.fill();
      });

      // Jugador esfera 3D
      const pg = ctx.createRadialGradient(s.px - 4, s.py - 4, 2, s.px, s.py, PLAYER_R);
      pg.addColorStop(0, '#bae6fd');
      pg.addColorStop(0.5, '#0284c7');
      pg.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(s.px, s.py, PLAYER_R, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.px - 4, s.py - 3, 3.2, 0, Math.PI * 2);
      ctx.arc(s.px + 4, s.py - 3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(s.px - 4, s.py - 3, 1.5, 0, Math.PI * 2);
      ctx.arc(s.px + 4, s.py - 3, 1.5, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level, targetHeight, finishGame]);

  const handleTouchStart = (e) => {
    touchRef.current = e.touches[0].clientX;
  };
  const handleTouchMove = (e) => {
    if (touchRef.current === null) return;
    const x = e.touches[0].clientX;
    const dx = x - touchRef.current;
    touchRef.current = x;
    stateRef.current.px += dx * 1.45;
  };
  const handleTouchEnd = () => {
    touchRef.current = null;
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>⬆️</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Sky Jump</h2>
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
        <span>Nv. {level}</span>
        <span style={{ color: '#38bdf8' }}>Altura: {height}/{targetHeight}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #38bdf8', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && <p style={hintStyle}>Desliza izquierda o derecha en cualquier parte</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Caíste! Llegaste a ${height}/${targetHeight}`}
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
