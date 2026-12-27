import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 440;

const DIFF_CFG = {
  easy: { spawnEvery: 26, speed: 2.8, timeBase: 14, lives: 4 },
  normal: { spawnEvery: 18, speed: 3.7, timeBase: 16, lives: 3 },
  hard: { spawnEvery: 12, speed: 4.8, timeBase: 18, lives: 2 },
};

export default function MeteorDodgeGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [timeLeft, setTimeLeft] = useState(cfg.timeBase);
  const [lives, setLives] = useState(cfg.lives);

  const canvasRef = useRef(null);
  const touchRef = useRef(null);
  const stateRef = useRef({
    px: W / 2, py: H - 68,
    meteors: [],
    lives: cfg.lives,
    invuln: 0,
    frame: 0,
    running: false,
  });

  const targetTime = cfg.timeBase + Math.floor(level * 0.4);

  const finishGame = useCallback(
    (status, finalLives) => {
      stateRef.current.running = false;
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: isWin ? targetTime * 15 + finalLives * 25 : 0,
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? Math.max(1, Math.min(3, finalLives)) : 0,
      });
    },
    [level, targetTime, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    const t = cfg.timeBase + Math.floor(safeLevel * 0.4);
    stateRef.current = {
      px: W / 2, py: H - 68,
      meteors: [],
      lives: cfg.lives,
      invuln: 30,
      frame: 0,
      running: true,
    };
    setLevel(safeLevel);
    setTimeLeft(t);
    setLives(cfg.lives);
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          finishGame('won', stateRef.current.lives);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mode, finishGame]);

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const spawnEvery = Math.max(7, cfg.spawnEvery - Math.floor(level / 8));
    const speed = cfg.speed + Math.min(2.6, level * 0.03);

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;
      s.frame++;
      if (s.invuln > 0) s.invuln--;

      if (s.frame % spawnEvery === 0) {
        const r = 11 + Math.random() * 14;
        s.meteors.push({
          x: r + Math.random() * (W - r * 2),
          y: -r - 10,
          vx: (Math.random() - 0.5) * 1.6,
          vy: speed + Math.random() * 1.6,
          r,
        });
      }

      for (let i = s.meteors.length - 1; i >= 0; i--) {
        const m = s.meteors[i];
        m.x += m.vx;
        m.y += m.vy;

        if (m.y > H + m.r + 20) {
          s.meteors.splice(i, 1);
          continue;
        }

        if (s.invuln === 0 && Math.hypot(m.x - s.px, m.y - s.py) < m.r + 11) {
          s.meteors.splice(i, 1);
          s.lives -= 1;
          s.invuln = 55;
          setLives(s.lives);
          if (s.lives <= 0) {
            finishGame('gameover', 0);
            return;
          }
        }
      }

      // Fondo espacial
      const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, H * 0.72);
      bg.addColorStop(0, '#1e1b4b');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      for (let i = 0; i < 22; i++) {
        ctx.fillRect((i * 53) % W, (s.frame * 2.5 + i * 37) % H, 2, 2);
      }

      // Meteoros 3D con cola de fuego
      s.meteors.forEach((m) => {
        const trail = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 8, m.y - m.r * 2.5);
        trail.addColorStop(0, 'rgba(249,115,22,0.75)');
        trail.addColorStop(1, 'rgba(249,115,22,0)');
        ctx.fillStyle = trail;
        ctx.beginPath();
        ctx.moveTo(m.x - m.r * 0.8, m.y);
        ctx.lineTo(m.x - m.vx * 8, m.y - m.r * 2.5);
        ctx.lineTo(m.x + m.r * 0.8, m.y);
        ctx.closePath();
        ctx.fill();

        const mg = ctx.createRadialGradient(m.x - m.r * 0.3, m.y - m.r * 0.3, 2, m.x, m.y, m.r);
        mg.addColorStop(0, '#fef08a');
        mg.addColorStop(0.45, '#f97316');
        mg.addColorStop(1, '#7c2d12');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Nave 3D del jugador
      if (s.invuln % 8 < 4) {
        const sg = ctx.createLinearGradient(s.px - 15, s.py - 18, s.px + 15, s.py + 14);
        sg.addColorStop(0, '#bae6fd');
        sg.addColorStop(0.5, '#0284c7');
        sg.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(s.px, s.py - 18);
        ctx.lineTo(s.px + 14, s.py + 12);
        ctx.lineTo(s.px, s.py + 6);
        ctx.lineTo(s.px - 14, s.py + 12);
        ctx.closePath();
        ctx.fill();
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level, finishGame]);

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
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🔥</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Meteor Dodge</h2>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#ea580c' }}>▶ Jugar Nivel {level}</button>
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
        <span>Nv. {level} • ⏱ {timeLeft}s</span>
        <span>{'❤️'.repeat(Math.max(0, lives))}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #f97316', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && <p style={hintStyle}>Desliza el dedo para esquivar los meteoros</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Sobreviviste al nivel ${level}!` : '¡Te golpeó un meteoro!'}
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
