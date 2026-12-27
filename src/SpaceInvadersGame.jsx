import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 380;
const SHIP_W = 36;

const DIFF_CFG = {
  easy: { alienSpeed: 0.45 },
  normal: { alienSpeed: 0.72 },
  hard: { alienSpeed: 1.05 },
};

const createAliens = (level) => {
  const rows = Math.min(5, 2 + Math.floor(level / 5));
  const cols = 6;
  const list = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      list.push({
        x: 34 + c * 42,
        y: 36 + r * 30,
        alive: true,
        color: ['#22c55e', '#38bdf8', '#a855f7', '#f59e0b', '#ef4444'][r % 5],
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

      if (s.frame % 16 === 0) {
        s.bullets.push({ x: s.shipX + SHIP_W / 2, y: H - 36 });
      }

      for (let i = s.bullets.length - 1; i >= 0; i--) {
        s.bullets[i].y -= 6.5;
        if (s.bullets[i].y < 0) s.bullets.splice(i, 1);
      }

      let hitEdge = false;
      let aliveCount = 0;
      s.aliens.forEach((a) => {
        if (!a.alive) return;
        aliveCount++;
        a.x += s.dir * speed;
        if (a.x < 10 || a.x + 24 > W - 10) hitEdge = true;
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
          if (b.x > a.x && b.x < a.x + 24 && b.y > a.y && b.y < a.y + 18) {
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

      if (s.aliens.some((a) => a.alive && a.y + 18 >= H - 36)) {
        finishGame('gameover', s.score);
        return;
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      s.aliens.forEach((a) => {
        if (!a.alive) return;
        ctx.fillStyle = a.color;
        ctx.beginPath();
        ctx.roundRect(a.x, a.y, 24, 18, 4);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(a.x + 5, a.y + 5, 4, 4);
        ctx.fillRect(a.x + 15, a.y + 5, 4, 4);
      });

      ctx.fillStyle = '#facc15';
      s.bullets.forEach((b) => {
        ctx.fillRect(b.x - 2, b.y, 4, 10);
      });

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(s.shipX + SHIP_W / 2, H - 38);
      ctx.lineTo(s.shipX + SHIP_W, H - 16);
      ctx.lineTo(s.shipX, H - 16);
      ctx.closePath();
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
      <div style={cardStyle}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>👾</div>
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
          <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#4f46e5' }}>
            ▶ Jugar Nivel {level}
          </button>
          <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
        </div>
      </div>
    );
  }

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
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
        <button onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level} • 👾 {aliensLeft}</span>
        <span style={{ color: '#4f46e5' }}>{score} pts</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: '100%', maxWidth: `${W + 40}px`, borderRadius: '12px', border: '2px solid #6366f1', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && (
        <p style={{ fontSize: '12px', color: '#64748b', margin: '10px 0 0' }}>
          Desliza tu dedo en cualquier parte (disparo automático)
        </p>
      )}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={{ marginTop: '14px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 10px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Invadieron tu base! Puntos: ${score}`}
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
