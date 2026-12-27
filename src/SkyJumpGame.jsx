import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 380;
const PLAYER_R = 12;
const PLAT_W = 58;
const PLAT_H = 12;

const DIFF_CFG = {
  easy: { gravity: 0.30, jump: -9.6, gapMax: 64 },
  normal: { gravity: 0.35, jump: -9.8, gapMax: 78 },
  hard: { gravity: 0.42, jump: -10.2, gapMax: 90 },
};

const createPlatforms = (level, gapMax) => {
  const plats = [];
  // Plataforma base segura
  plats.push({ x: W / 2 - PLAT_W / 2, y: H - 30, vx: 0, moving: false });

  let y = H - 30;
  for (let i = 0; i < 10; i++) {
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

  const [mode, setMode] = useState('menu'); // 'menu' | 'playing' | 'won' | 'gameover'
  const [level, setLevel] = useState(maxUnlocked);
  const [height, setHeight] = useState(0);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    px: W / 2,
    py: H - 55,
    vy: cfg.jump,
    plats: [],
    height: 0,
    running: false,
  });
  const touchRef = useRef(null);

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
      px: W / 2,
      py: H - 55,
      vy: cfg.jump,
      plats: createPlatforms(safeLevel, cfg.gapMax),
      height: 0,
      running: true,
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

      // Movimiento vertical
      s.vy += cfg.gravity;
      s.py += s.vy;

      // Envoltura horizontal (si sale por un lado aparece por el otro)
      if (s.px < 0) s.px = W;
      if (s.px > W) s.px = 0;

      // Mover plataformas móviles
      s.plats.forEach((p) => {
        if (p.moving) {
          p.x += p.vx;
          if (p.x <= 0 || p.x + PLAT_W >= W) p.vx = -p.vx;
        }
      });

      // Rebote al caer sobre una plataforma
      if (s.vy > 0) {
        for (let i = 0; i < s.plats.length; i++) {
          const p = s.plats[i];
          if (
            s.px + PLAYER_R * 0.6 >= p.x &&
            s.px - PLAYER_R * 0.6 <= p.x + PLAT_W &&
            s.py + PLAYER_R >= p.y &&
            s.py + PLAYER_R <= p.y + PLAT_H + s.vy
          ) {
            s.vy = cfg.jump;
            break;
          }
        }
      }

      // Scroll hacia arriba cuando sube de la mitad
      if (s.py < H * 0.45) {
        const diff = H * 0.45 - s.py;
        s.py = H * 0.45;
        s.height += diff;
        setHeight(Math.floor(s.height));

        if (s.height >= targetHeight) {
          finishGame('won', s.height);
          return;
        }

        s.plats.forEach((p) => {
          p.y += diff;
        });

        // Reciclar plataformas que salen por abajo
        s.plats = s.plats.filter((p) => p.y < H + 20);
        while (s.plats.length < 10) {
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

      // Cayó al vacío
      if (s.py - PLAYER_R > H) {
        finishGame('gameover', s.height);
        return;
      }

      // Dibujo
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0ea5e9');
      grad.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Plataformas
      s.plats.forEach((p) => {
        ctx.fillStyle = p.moving ? '#f59e0b' : '#22c55e';
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, PLAT_W, PLAT_H, 5);
        ctx.fill();
      });

      // Jugador
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(s.px, s.py, PLAYER_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.px - 4, s.py - 3, 3, 0, Math.PI * 2);
      ctx.arc(s.px + 4, s.py - 3, 3, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level, targetHeight, finishGame]);

  const handleStart = (e) => {
    const x = e.touches ? e.touches[0].clientX : e.clientX;
    touchRef.current = x;
  };
  const handleMove = (e) => {
    if (touchRef.current === null) return;
    const x = e.touches ? e.touches[0].clientX : e.clientX;
    const dx = x - touchRef.current;
    touchRef.current = x;
    stateRef.current.px += dx * 1.45;
  };
  const handleEnd = () => {
    touchRef.current = null;
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={cardStyle}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>⬆️</div>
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
          <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#0284c7' }}>
            ▶ Jugar Nivel {level}
          </button>
          <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...cardStyle, padding: '12px', touchAction: 'none', userSelect: 'none' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '13px', fontWeight: 'bold' }}>
        <button onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level}</span>
        <span style={{ color: '#0284c7' }}>Altura: {height}/{targetHeight}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onTouchStart={handleStart}
        onTouchMove={handleMove}
        onTouchEnd={handleEnd}
        style={{ width: '100%', maxWidth: `${W}px`, borderRadius: '10px', border: '2px solid #0284c7', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && (
        <div
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          style={{
            marginTop: '10px',
            height: '82px',
            width: '100%',
            maxWidth: `${W}px`,
            marginLeft: 'auto',
            marginRight: 'auto',
            backgroundColor: '#e0f2fe',
            border: '2px dashed #38bdf8',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#0369a1',
            fontSize: '13px',
            fontWeight: 'bold',
            touchAction: 'none'
          }}
        >
          ◄  DESLIZA PARA MOVER  ►
        </div>
      )}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={{ marginTop: '12px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 10px' }}>
            {mode === 'won'
              ? `¡Nivel ${level} superado! Nivel ${Math.min(level + 1, 100)} desbloqueado`
              : `¡Caíste! Llegaste a ${height}/${targetHeight}`}
          </p>
          {mode === 'won' && level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '10px 20px' }}>
              Siguiente Nivel ({level + 1}) →
            </button>
          ) : (
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '10px 20px' }}>
              🔄 Reintentar
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const cardStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #bae6fd',
  borderRadius: '16px',
  padding: '20px',
  textAlign: 'center',
  boxShadow: '0 2px 8px rgba(2, 132, 199, 0.08)',
};
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer' };
