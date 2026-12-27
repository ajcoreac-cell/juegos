import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 420;
const HELI_X = 72;

const DIFF_CFG = {
  easy: { speed: 2.8, gravity: 0.28, lift: -0.52, gap: 155 },
  normal: { speed: 3.5, gravity: 0.34, lift: -0.62, gap: 132 },
  hard: { speed: 4.4, gravity: 0.40, lift: -0.72, gap: 112 },
};

export default function CopterCaveGame({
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
    hy: H / 2,
    vy: 0,
    holding: false,
    pillars: [],
    topPoints: [],
    botPoints: [],
    dist: 0,
    frame: 0,
    running: false,
  });

  const targetDist = 400 + level * 70;

  const finishGame = useCallback(
    (status, finalDist) => {
      stateRef.current.running = false;
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: Math.floor(finalDist / 4) + (isWin ? level * 15 : 0),
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? 3 : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    const gap = Math.max(96, cfg.gap - Math.floor(safeLevel / 10) * 2);
    const topPts = [];
    const botPts = [];
    for (let i = 0; i <= 18; i++) {
      topPts.push(48);
      botPts.push(48 + gap + 190);
    }
    stateRef.current = {
      hy: H / 2,
      vy: 0,
      holding: false,
      pillars: [],
      topPoints: topPts,
      botPoints: botPts,
      dist: 0,
      frame: 0,
      running: true,
    };
    setLevel(safeLevel);
    setDist(0);
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const speed = cfg.speed + Math.min(2.0, level * 0.02);
    const gap = Math.max(96, cfg.gap - Math.floor(level / 10) * 2);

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

      // Física vertical
      s.vy += s.holding ? cfg.lift : cfg.gravity;
      s.vy = Math.max(-5.8, Math.min(5.8, s.vy));
      s.hy += s.vy;

      // Actualizar túnel de la cueva
      if (s.frame % 6 === 0) {
        const lastTop = s.topPoints[s.topPoints.length - 1];
        const wave = Math.sin(s.frame * 0.06) * 20 + (Math.random() - 0.5) * 18;
        const nextTop = Math.max(24, Math.min(H - gap - 110, lastTop + wave));
        s.topPoints.shift();
        s.topPoints.push(nextTop);
        s.botPoints.shift();
        s.botPoints.push(nextTop + gap + 90);
      }

      // Obstáculos internos (rocas flotantes)
      if (s.frame % 68 === 0) {
        const topAtEnd = s.topPoints[s.topPoints.length - 1];
        const botAtEnd = s.botPoints[s.botPoints.length - 1];
        const rockH = 42 + Math.random() * 26;
        const rockY = topAtEnd + 16 + Math.random() * Math.max(10, botAtEnd - topAtEnd - rockH - 32);
        s.pillars.push({ x: W + 24, y: rockY, w: 24, h: rockH });
      }

      for (let i = s.pillars.length - 1; i >= 0; i--) {
        const p = s.pillars[i];
        p.x -= speed;
        if (HELI_X + 14 > p.x && HELI_X - 14 < p.x + p.w && s.hy + 9 > p.y && s.hy - 9 < p.y + p.h) {
          finishGame('gameover', s.dist);
          return;
        }
        if (p.x + p.w < -20) s.pillars.splice(i, 1);
      }

      // Colisión techo / suelo
      const idxAtHeli = Math.floor((HELI_X / W) * (s.topPoints.length - 1));
      const ceilY = s.topPoints[idxAtHeli] || 30;
      const floorY = s.botPoints[idxAtHeli] || H - 30;
      if (s.hy - 10 < ceilY || s.hy + 10 > floorY) {
        finishGame('gameover', s.dist);
        return;
      }

      // Fondo cueva profunda
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.5, '#164e63');
      bg.addColorStop(1, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Techo y suelo 3D rocosos
      const drawWall = (pts, isTop) => {
        const wg = ctx.createLinearGradient(0, isTop ? 0 : H, 0, isTop ? 160 : H - 160);
        wg.addColorStop(0, '#020617');
        wg.addColorStop(0.7, '#334155');
        wg.addColorStop(1, '#64748b');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.moveTo(0, isTop ? 0 : H);
        pts.forEach((py, i) => {
          ctx.lineTo((i / (pts.length - 1)) * W, py);
        });
        ctx.lineTo(W, isTop ? 0 : H);
        ctx.closePath();
        ctx.fill();
      };
      drawWall(s.topPoints, true);
      drawWall(s.botPoints, false);

      // Rocas 3D
      s.pillars.forEach((p) => {
        const rg = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y);
        rg.addColorStop(0, '#94a3b8');
        rg.addColorStop(0.5, '#475569');
        rg.addColorStop(1, '#1e293b');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 6);
        ctx.fill();
      });

      // Helicóptero 3D
      ctx.save();
      ctx.translate(HELI_X, s.hy);
      ctx.rotate(s.vy * 0.045);

      // Cola
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(-26, -2, 16, 5);
      // Hélice superior
      const bladeW = 18 + Math.sin(s.frame * 0.9) * 14;
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(-bladeW, -15, bladeW * 2, 3);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-2, -13, 4, 5);

      // Cabina 3D
      const hg = ctx.createRadialGradient(-4, -4, 2, 0, 0, 18);
      hg.addColorStop(0, '#67e8f9');
      hg.addColorStop(0.55, '#0284c7');
      hg.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cristal cabina
      ctx.fillStyle = 'rgba(224,242,254,0.8)';
      ctx.beginPath();
      ctx.ellipse(7, -2, 7, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level, targetDist, finishGame]);

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🚁</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Copter Cave</h2>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#0891b2' }}>▶ Jugar Nivel {level}</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onPointerDown={() => { stateRef.current.holding = true; }}
      onPointerUp={() => { stateRef.current.holding = false; }}
      onPointerCancel={() => { stateRef.current.holding = false; }}
      style={playScreenStyle}
    >
      <div style={hudStyle}>
        <button onPointerDown={(e) => e.stopPropagation()} onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level}</span>
        <span style={{ color: '#22d3ee' }}>Meta: {dist}/{targetDist}m</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #06b6d4', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && <p style={hintStyle}>Mantén pulsado para subir • Suelta para bajar</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div onPointerDown={(e) => e.stopPropagation()} style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Chocaste! Distancia: ${dist}/${targetDist}m`}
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
