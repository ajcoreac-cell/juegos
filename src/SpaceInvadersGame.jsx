import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 440;
const SHIP_W = 38;

const DIFF_CFG = {
  easy: { alienSpeed: 0.45 },
  normal: { alienSpeed: 0.72 },
  hard: { alienSpeed: 1.05 },
};

const ALIEN_PALETTES = [
  ['#86efac', '#22c55e', '#14532d'],
  ['#bae6fd', '#0ea5e9', '#0c4a6e'],
  ['#d8b4fe', '#a855f7', '#581c87'],
  ['#fde68a', '#f59e0b', '#78350f'],
  ['#fca5a5', '#ef4444', '#7f1d1d'],
];

const createAliens = (level) => {
  const rows = Math.min(5, 2 + Math.floor(level / 5));
  const cols = 6;
  const list = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      list.push({
        x: 34 + c * 42,
        y: 38 + r * 34,
        alive: true,
        palette: ALIEN_PALETTES[r % ALIEN_PALETTES.length],
      });
    }
  }
  return list;
};

export default function SpaceInvadersGame({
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
  const [aliensLeft, setAliensLeft] = useState(0);

  const canvasRef = useRef(null);
  const touchRef = useRef(null);
  const stateRef = useRef({
    shipX: W / 2 - SHIP_W / 2,
    bullets: [],
    aliens: [],
    dir: 1,
    score: 0,
    frame: 0,
    running: false,
  });

  const finishGame = useCallback(
    (status, finalScore) => {
      stateRef.current.running = false;
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: finalScore,
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? 3 : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    const aliens = createAliens(safeLevel);
    stateRef.current = {
      shipX: W / 2 - SHIP_W / 2,
      bullets: [],
      aliens,
      dir: 1,
      score: 0,
      frame: 0,
      running: true,
    };
    setLevel(safeLevel);
    setScore(0);
    setAliensLeft(aliens.length);
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const speed = cfg.alienSpeed + Math.min(1.1, (level - 1) * 0.015);

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;
      s.frame++;

      if (s.frame % 15 === 0) {
        s.bullets.push({ x: s.shipX + SHIP_W / 2, y: H - 44 });
      }

      for (let i = s.bullets.length - 1; i >= 0; i--) {
        s.bullets[i].y -= 7;
        if (s.bullets[i].y < 0) s.bullets.splice(i, 1);
      }

      let hitEdge = false;
      let aliveCount = 0;
      s.aliens.forEach((a) => {
        if (!a.alive) return;
        aliveCount++;
        a.x += s.dir * speed;
        if (a.x < 10 || a.x + 26 > W - 10) hitEdge = true;
      });
      if (hitEdge) {
        s.dir = -s.dir;
        s.aliens.forEach((a) => {
          if (a.alive) a.y += 14;
        });
      }

      for (let i = s.bullets.length - 1; i >= 0; i--) {
        const b = s.bullets[i];
        let hit = false;
        for (let j = 0; j < s.aliens.length; j++) {
          const a = s.aliens[j];
          if (!a.alive) continue;
          if (b.x > a.x && b.x < a.x + 26 && b.y > a.y && b.y < a.y + 20) {
            a.alive = false;
            hit = true;
            aliveCount--;
            s.score += 20;
            setScore(s.score);
            break;
          }
        }
        if (hit) s.bullets.splice(i, 1);
      }

      setAliensLeft(aliveCount);
      if (aliveCount === 0) {
        finishGame('won', s.score + level * 20);
        return;
      }

      if (s.aliens.some((a) => a.alive && a.y + 20 >= H - 44)) {
        finishGame('gameover', s.score);
        return;
      }

      // Espacio profundo con estrellas
      const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, H * 0.72);
      bg.addColorStop(0, '#1e1b4b');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 22; i++) {
        ctx.fillRect((i * 53) % W, (s.frame * 0.6 + i * 41) % H, 2, 2);
      }

      // Alienígenas 3D con volumen y ojos brillantes
      s.aliens.forEach((a) => {
        if (!a.alive) return;
        const [light, mid, dark] = a.palette;
        const ag = ctx.createRadialGradient(a.x + 9, a.y + 6, 2, a.x + 13, a.y + 10, 16);
        ag.addColorStop(0, light);
        ag.addColorStop(0.55, mid);
        ag.addColorStop(1, dark);
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.roundRect(a.x, a.y, 26, 20, [8, 8, 4, 4]);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(a.x + 8, a.y + 9, 2.5, 0, Math.PI * 2);
        ctx.arc(a.x + 18, a.y + 9, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Láseres neón
      ctx.fillStyle = '#fef08a';
      s.bullets.forEach((b) => {
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 8;
        ctx.fillRect(b.x - 2, b.y, 4, 12);
      });
      ctx.shadowBlur = 0;

      // Nave 3D con cabina y propulsor
      const cx = s.shipX + SHIP_W / 2;
      const sg = ctx.createLinearGradient(s.shipX, H - 44, s.shipX + SHIP_W, H - 16);
      sg.addColorStop(0, '#bae6fd');
      sg.addColorStop(0.5, '#0284c7');
      sg.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(cx, H - 46);
      ctx.lineTo(s.shipX + SHIP_W, H - 16);
      ctx.lineTo(cx, H - 22);
      ctx.lineTo(s.shipX, H - 16);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(cx, H - 28, 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level, finishGame]);

  const handleTouchStart = (e) => {
    touchRef.current = e.touches[0].clientX;
  };
  const handleTouchMove = (e) => {
    if (touchRef.current === null) return;
    const x = e.touches[0].clientX;
    const dx = x - touchRef.current;
    touchRef.current = x;
    stateRef.current.shipX = Math.max(0, Math.min(W - SHIP_W, stateRef.current.shipX + dx * 1.3));
  };
  const handleTouchEnd = () => {
    touchRef.current = null;
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>👾</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Space Invaders</h2>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#4f46e5' }}>▶ Jugar Nivel {level}</button>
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
        <span>Nv. {level} • 👾 {aliensLeft}</span>
        <span style={{ color: '#818cf8' }}>{score} pts</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #6366f1', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && <p style={hintStyle}>Desliza en cualquier parte (disparo automático)</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Invadieron tu base! Puntos: ${score}`}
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
