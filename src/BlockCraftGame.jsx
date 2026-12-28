import { useState, useEffect, useRef, useCallback } from 'react';

const COLS = 40;
const ROWS = 22;
const TILE = 32;

const DIFF_CFG = {
  easy: { targetBase: 4, diamondBonus: 8 },
  normal: { targetBase: 6, diamondBonus: 4 },
  hard: { targetBase: 9, diamondBonus: 1 },
};

const BLOCKS = {
  0: null,
  1: { name: 'Pasto', top: '#4ade80', mid: '#16a34a', side: '#78350f', dark: '#451a03' },
  2: { name: 'Tierra', light: '#b45309', mid: '#78350f', dark: '#451a03' },
  3: { name: 'Piedra', light: '#cbd5e1', mid: '#64748b', dark: '#1e293b' },
  4: { name: 'Madera', light: '#d97706', mid: '#92400e', dark: '#451a03' },
  5: { name: 'Hojas', light: '#86efac', mid: '#22c55e', dark: '#14532d' },
  6: { name: 'Diamante', light: '#a5f3fc', mid: '#06b6d4', dark: '#164e63', ore: true },
  7: { name: 'Oro', light: '#fef08a', mid: '#eab308', dark: '#713f12', ore: true },
};

const HOTBAR = [
  { id: 'pick', label: '⛏️' },
  { id: 1, label: '🟩' },
  { id: 2, label: '🟫' },
  { id: 3, label: '⬜' },
  { id: 4, label: '🪵' },
];

const generateWorld = (level, diamondBonus) => {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  const surface = [];
  let h = 10;

  for (let x = 0; x < COLS; x++) {
    if (x > 2 && x < COLS - 2) {
      h = Math.max(7, Math.min(12, h + (Math.random() < 0.35 ? (Math.random() < 0.5 ? -1 : 1) : 0)));
    }
    surface.push(h);
    grid[h][x] = 1; // Pasto
    for (let y = h + 1; y < ROWS; y++) {
      grid[y][x] = y < h + 4 ? 2 : 3;
    }
  }

  // Árboles en la superficie
  for (let x = 4; x < COLS - 4; x += 5) {
    if (Math.random() < 0.75) {
      const sy = surface[x];
      if (sy - 1 >= 0) grid[sy - 1][x] = 4;
      if (sy - 2 >= 0) grid[sy - 2][x] = 4;
      for (let dx = -1; dx <= 1; dx++) {
        if (sy - 3 >= 0 && grid[sy - 3][x + dx] === 0) grid[sy - 3][x + dx] = 5;
        if (sy - 2 >= 0 && dx !== 0 && grid[sy - 2][x + dx] === 0) grid[sy - 2][x + dx] = 5;
      }
    }
  }

  // Diamantes bajo tierra
  const dCount = Math.min(35, 12 + diamondBonus + Math.floor(level / 3));
  let placed = 0;
  let tries = 0;
  while (placed < dCount && tries < 600) {
    tries++;
    const x = Math.floor(Math.random() * COLS);
    const y = 13 + Math.floor(Math.random() * (ROWS - 14));
    if (grid[y][x] === 3) {
      grid[y][x] = 6;
      placed++;
    }
  }

  // Oro
  for (let i = 0; i < 18; i++) {
    const x = Math.floor(Math.random() * COLS);
    const y = 12 + Math.floor(Math.random() * (ROWS - 13));
    if (grid[y][x] === 3) grid[y][x] = 7;
  }

  return { grid, spawnX: 5 * TILE, spawnY: (surface[5] - 2) * TILE };
};

export default function BlockCraftGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [tool, setTool] = useState('pick');
  const [diamonds, setDiamonds] = useState(0);
  const [score, setScore] = useState(0);
  const [inv, setInv] = useState({ 1: 6, 2: 12, 3: 6, 4: 8 });

  const canvasRef = useRef(null);
  const stateRef = useRef({
    world: [],
    px: 0,
    py: 0,
    vx: 0,
    vy: 0,
    onGround: false,
    facing: 1,
    walkFrame: 0,
    camX: 0,
    camY: 0,
    keys: { left: false, right: false, jump: false },
    running: false,
    tool: 'pick',
    inv: { 1: 6, 2: 12, 3: 6, 4: 8 },
    diamonds: 0,
    score: 0,
  });

  const targetDiamonds = cfg.targetBase + Math.floor(level * 0.4);

  useEffect(() => {
    stateRef.current.tool = tool;
  }, [tool]);

  const finishLevel = useCallback(
    (finalScore) => {
      stateRef.current.running = false;
      setMode('won');
      onSaveProgress?.({
        score: finalScore,
        passedLevel: level,
        starsEarned: 3,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    const { grid, spawnX, spawnY } = generateWorld(safeLevel, cfg.diamondBonus);
    const initInv = { 1: 6, 2: 12, 3: 6, 4: 8 };

    stateRef.current = {
      world: grid,
      px: spawnX,
      py: spawnY,
      vx: 0,
      vy: 0,
      onGround: false,
      facing: 1,
      walkFrame: 0,
      camX: 0,
      camY: 0,
      keys: { left: false, right: false, jump: false },
      running: true,
      tool: 'pick',
      inv: initInv,
      diamonds: 0,
      score: 0,
    };

    setLevel(safeLevel);
    setTool('pick');
    setDiamonds(0);
    setScore(0);
    setInv(initInv);
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const solidAt = (x, y) => {
      const gx = Math.floor(x / TILE);
      const gy = Math.floor(y / TILE);
      if (gx < 0 || gx >= COLS || gy >= ROWS) return true;
      if (gy < 0) return false;
      return stateRef.current.world[gy][gx] !== 0;
    };

    const drawBlock = (ctx, x, y, id) => {
      const b = BLOCKS[id];
      if (!b) return;
      if (b.top) {
        const g = ctx.createLinearGradient(x, y, x, y + TILE);
        g.addColorStop(0, b.top);
        g.addColorStop(0.28, b.mid);
        g.addColorStop(0.3, b.side);
        g.addColorStop(1, b.dark);
        ctx.fillStyle = g;
      } else {
        const g = ctx.createLinearGradient(x, y, x + TILE, y + TILE);
        g.addColorStop(0, b.light);
        g.addColorStop(0.55, b.mid);
        g.addColorStop(1, b.dark);
        ctx.fillStyle = g;
      }
      ctx.fillRect(x, y, TILE, TILE);

      // Borde biselado 3D
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, y + TILE - 3, TILE, 3);

      // Brillo mineral
      if (id === 6 || id === 7) {
        ctx.fillStyle = id === 6 ? '#67e8f9' : '#fef08a';
        ctx.fillRect(x + 6, y + 7, 7, 7);
        ctx.fillRect(x + 17, y + 17, 6, 6);
        ctx.fillRect(x + 18, y + 6, 5, 5);
      }
    };

    const drawPlayer = (ctx, x, y, facing, walkFrame, activeTool) => {
      ctx.save();
      ctx.translate(x + 10, y + 20);
      ctx.scale(facing, 1);

      const swing = Math.sin(walkFrame * 0.25) * 6;

      // Pierna trasera
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-4 - swing * 0.6, 4, 8, 16);

      // Cuerpo (camiseta estilo Steve)
      const bodyG = ctx.createLinearGradient(-7, -12, 7, 6);
      bodyG.addColorStop(0, '#38bdf8');
      bodyG.addColorStop(1, '#0369a1');
      ctx.fillStyle = bodyG;
      ctx.beginPath();
      ctx.roundRect(-7, -12, 14, 18, 2);
      ctx.fill();

      // Pierna delantera
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(-4 + swing * 0.6, 4, 8, 16);

      // Cabeza
      const headG = ctx.createLinearGradient(-8, -28, 8, -12);
      headG.addColorStop(0, '#fde68a');
      headG.addColorStop(1, '#d97706');
      ctx.fillStyle = headG;
      ctx.fillRect(-8, -28, 16, 16);

      // Cabello
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-8, -28, 16, 5);
      ctx.fillRect(-8, -23, 4, 5);

      // Ojo
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, -21, 3, 3);

      // Brazo y herramienta
      ctx.save();
      ctx.translate(2, -10);
      ctx.rotate((-swing * 0.05) + 0.15);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-3, 0, 6, 12);
      if (activeTool === 'pick') {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(1, 8, 14, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(11, 2, 4, 14);
      } else {
        const b = BLOCKS[activeTool];
        if (b) {
          ctx.fillStyle = b.mid;
          ctx.fillRect(3, 6, 9, 9);
        }
      }
      ctx.restore();

      ctx.restore();
    };

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;

      const dpr = window.devicePixelRatio || 1;
      const vw = canvas.clientWidth;
      const vh = canvas.clientHeight;
      if (canvas.width !== Math.floor(vw * dpr) || canvas.height !== Math.floor(vh * dpr)) {
        canvas.width = Math.floor(vw * dpr);
        canvas.height = Math.floor(vh * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Movimiento horizontal
      const pw = 20;
      const ph = 40;
      if (s.keys.left) {
        s.vx = -3.4;
        s.facing = -1;
        s.walkFrame++;
      } else if (s.keys.right) {
        s.vx = 3.4;
        s.facing = 1;
        s.walkFrame++;
      } else {
        s.vx = 0;
        s.walkFrame = 0;
      }

      // Colisión X
      let nextX = s.px + s.vx;
      if (s.vx > 0) {
        if (solidAt(nextX + pw, s.py + 4) || solidAt(nextX + pw, s.py + ph - 4)) {
          nextX = Math.floor((nextX + pw) / TILE) * TILE - pw - 0.1;
        }
      } else if (s.vx < 0) {
        if (solidAt(nextX, s.py + 4) || solidAt(nextX, s.py + ph - 4)) {
          nextX = (Math.floor(nextX / TILE) + 1) * TILE + 0.1;
        }
      }
      s.px = Math.max(2, Math.min(COLS * TILE - pw - 2, nextX));

      // Salto y gravedad
      if (s.keys.jump && s.onGround) {
        s.vy = -8.6;
        s.onGround = false;
      }
      s.vy = Math.min(11, s.vy + 0.42);

      // Colisión Y
      let nextY = s.py + s.vy;
      s.onGround = false;
      if (s.vy > 0) {
        if (solidAt(s.px + 2, nextY + ph) || solidAt(s.px + pw - 2, nextY + ph)) {
          nextY = Math.floor((nextY + ph) / TILE) * TILE - ph;
          s.vy = 0;
          s.onGround = true;
        }
      } else if (s.vy < 0) {
        if (solidAt(s.px + 2, nextY) || solidAt(s.px + pw - 2, nextY)) {
          nextY = (Math.floor(nextY / TILE) + 1) * TILE;
          s.vy = 0;
        }
      }
      s.py = nextY;

      // Cámara suave siguiendo al personaje
      const targetCamX = Math.max(0, Math.min(COLS * TILE - vw, s.px + pw / 2 - vw / 2));
      const targetCamY = Math.max(0, Math.min(ROWS * TILE - vh, s.py + ph / 2 - vh / 2));
      s.camX += (targetCamX - s.camX) * 0.14;
      s.camY += (targetCamY - s.camY) * 0.14;

      // Dibujar cielo
      const sky = ctx.createLinearGradient(0, 0, 0, vh);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.55, '#7dd3fc');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, vw, vh);

      // Sol
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(vw - 72, 26, 40, 40);

      // Mundo visible
      ctx.save();
      ctx.translate(-s.camX, -s.camY);

      const startC = Math.max(0, Math.floor(s.camX / TILE));
      const endC = Math.min(COLS - 1, Math.ceil((s.camX + vw) / TILE));
      const startR = Math.max(0, Math.floor(s.camY / TILE));
      const endR = Math.min(ROWS - 1, Math.ceil((s.camY + vh) / TILE));

      for (let r = startR; r <= endR; r++) {
        for (let c = startC; c <= endC; c++) {
          const id = s.world[r][c];
          if (id !== 0) drawBlock(ctx, c * TILE, r * TILE, id);
        }
      }

      // Personaje
      drawPlayer(ctx, s.px, s.py, s.facing, s.walkFrame, s.tool);

      ctx.restore();
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode]);

  // Tocar en el canvas para minar o construir bloques
  const handleCanvasTap = (e) => {
    if (mode !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const s = stateRef.current;
    const wx = e.clientX - rect.left + s.camX;
    const wy = e.clientY - rect.top + s.camY;
    const gx = Math.floor(wx / TILE);
    const gy = Math.floor(wy / TILE);

    if (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) return;

    // Rango de alcance del personaje (hasta 4.5 bloques)
    const pCx = s.px + 10;
    const pCy = s.py + 20;
    const dist = Math.hypot(wx - pCx, wy - pCy);
    if (dist > TILE * 4.8) return;

    const currentBlock = s.world[gy][gx];

    if (s.tool === 'pick') {
      if (currentBlock === 0) return;
      s.world[gy][gx] = 0;

      if (currentBlock === 6) {
        s.diamonds += 1;
        s.score += 50;
        setDiamonds(s.diamonds);
        setScore(s.score);
        if (s.diamonds >= targetDiamonds) {
          finishLevel(s.score + level * 20);
        }
      } else if (currentBlock === 7) {
        s.score += 25;
        setScore(s.score);
      } else {
        s.score += 5;
        setScore(s.score);
        if (currentBlock >= 1 && currentBlock <= 4) {
          s.inv[currentBlock] = (s.inv[currentBlock] || 0) + 1;
          setInv({ ...s.inv });
        }
      }
    } else {
      // Construir si está vacío y no encierra al personaje
      const blockX = gx * TILE;
      const blockY = gy * TILE;
      const overlapsPlayer =
        s.px < blockX + TILE &&
        s.px + 20 > blockX &&
        s.py < blockY + TILE &&
        s.py + 40 > blockY;

      if (currentBlock === 0 && !overlapsPlayer && (s.inv[s.tool] || 0) > 0) {
        s.world[gy][gx] = s.tool;
        s.inv[s.tool] -= 1;
        s.score += 3;
        setInv({ ...s.inv });
        setScore(s.score);
      }
    }
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>⛏️</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Block Craft</h2>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#16a34a' }}>
              ▶ Jugar Nivel {level}
            </button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={playScreenStyle}>
      {/* HUD superior */}
      <div style={hudStyle}>
        <button onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level} • 💎 {diamonds}/{targetDiamonds}</span>
        <span style={{ color: '#38bdf8' }}>{score} pts</span>
      </div>

      {/* Área de juego interactiva */}
      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasTap}
          style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
        />

        {/* Controles táctiles de movimiento sobre el mapa */}
        {mode === 'playing' && (
          <>
            <div style={{ position: 'absolute', bottom: '12px', left: '12px', display: 'flex', gap: '10px' }}>
              <button
                onPointerDown={(e) => { e.stopPropagation(); stateRef.current.keys.left = true; }}
                onPointerUp={() => { stateRef.current.keys.left = false; }}
                onPointerLeave={() => { stateRef.current.keys.left = false; }}
                onPointerCancel={() => { stateRef.current.keys.left = false; }}
                style={padBtnStyle}
              >
                ◀
              </button>
              <button
                onPointerDown={(e) => { e.stopPropagation(); stateRef.current.keys.right = true; }}
                onPointerUp={() => { stateRef.current.keys.right = false; }}
                onPointerLeave={() => { stateRef.current.keys.right = false; }}
                onPointerCancel={() => { stateRef.current.keys.right = false; }}
                style={padBtnStyle}
              >
                ▶
              </button>
            </div>

            <button
              onPointerDown={(e) => { e.stopPropagation(); stateRef.current.keys.jump = true; }}
              onPointerUp={() => { stateRef.current.keys.jump = false; }}
              onPointerLeave={() => { stateRef.current.keys.jump = false; }}
              onPointerCancel={() => { stateRef.current.keys.jump = false; }}
              style={{ ...padBtnStyle, position: 'absolute', bottom: '12px', right: '12px', width: '62px', height: '62px', borderRadius: '50%' }}
            >
              ⬆
            </button>
          </>
        )}
      </div>

      {/* Hotbar inferior */}
      {mode === 'playing' && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', padding: '8px 6px', backgroundColor: '#0f172a' }}>
          {HOTBAR.map((item) => {
            const active = tool === item.id;
            const qty = typeof item.id === 'number' ? inv[item.id] || 0 : null;
            return (
              <button
                key={item.id}
                onClick={() => setTool(item.id)}
                style={{
                  minWidth: '54px',
                  height: '48px',
                  borderRadius: '10px',
                  border: active ? '3px solid #facc15' : '2px solid #475569',
                  background: active ? '#334155' : '#1e293b',
                  color: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  cursor: 'pointer',
                }}
              >
                <span>{item.label}</span>
                {qty !== null && (
                  <span style={{ fontSize: '10px', fontWeight: 'bold', color: '#bae6fd', lineHeight: 1 }}>
                    {qty}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {mode === 'won' && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            ¡Nivel {level} superado! Minaste {diamonds} diamantes
          </p>
          {level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 22px' }}>
              Siguiente Nivel ({level + 1}) →
            </button>
          ) : (
            <button onClick={() => startGame(1)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '12px 22px' }}>
              🔄 Jugar de nuevo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.35)' };
const playScreenStyle = { flex: 1, width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#0f172a', color: '#f8fafc', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', overflow: 'hidden' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '8px 10px', backgroundColor: '#0f172a' };
const padBtnStyle = { width: '56px', height: '56px', borderRadius: '14px', border: '2px solid rgba(255,255,255,0.45)', backgroundColor: 'rgba(15,23,42,0.55)', color: '#ffffff', fontSize: '22px', fontWeight: 'bold', cursor: 'pointer', touchAction: 'none' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
