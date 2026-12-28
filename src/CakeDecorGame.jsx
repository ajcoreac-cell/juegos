import { useState, useEffect, useRef, useCallback } from 'react';

const BASES = [
  { id: 'vanilla', label: 'Vainilla', top: '#fef3c7', side: '#f59e0b', dark: '#92400e' },
  { id: 'choco', label: 'Chocolate', top: '#b45309', side: '#78350f', dark: '#451a03' },
  { id: 'straw', label: 'Fresa', top: '#fbcfe8', side: '#f472b6', dark: '#9d174d' },
];

const FROSTINGS = [
  { id: 'cream', label: 'Crema', color: '#ffffff' },
  { id: 'pink', label: 'Rosa', color: '#f472b6' },
  { id: 'mint', label: 'Menta', color: '#6ee7b7' },
  { id: 'sky', label: 'Cielo', color: '#7dd3fc' },
];

const TOPPINGS = [
  { id: 'straw', label: '🍓', name: 'Fresas' },
  { id: 'cherry', label: '🍒', name: 'Cerezas' },
  { id: 'stars', label: '⭐', name: 'Estrellas' },
  { id: 'candles', label: '🕯️', name: 'Velas' },
];

const getOrder = (level) => ({
  base: BASES[level % BASES.length],
  frost: FROSTINGS[(level * 2) % FROSTINGS.length],
  top: TOPPINGS[(level * 3) % TOPPINGS.length],
});

export default function CakeDecorGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const maxUnlocked = stats.maxLevel || 1;
  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [base, setBase] = useState(BASES[0]);
  const [frost, setFrost] = useState(FROSTINGS[0]);
  const [top, setTop] = useState(TOPPINGS[0]);
  const [placedTops, setPlacedTops] = useState([]);
  const [msg, setMsg] = useState('');

  const canvasRef = useRef(null);
  const stateRef = useRef({ base, frost, placedTops, frame: 0 });
  const order = getOrder(level);

  useEffect(() => {
    stateRef.current.base = base;
    stateRef.current.frost = frost;
    stateRef.current.placedTops = placedTops;
  }, [base, frost, placedTops]);

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    setLevel(safeLevel);
    setBase(BASES[(safeLevel + 1) % BASES.length]);
    setFrost(FROSTINGS[(safeLevel + 1) % FROSTINGS.length]);
    setTop(TOPPINGS[(safeLevel + 1) % TOPPINGS.length]);
    setPlacedTops([]);
    setMsg('');
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing' && mode !== 'won') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const drawCylinder = (cx, cy, rx, ry, h, bStyle, fColor) => {
      // Sombra lateral
      const sideG = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy);
      sideG.addColorStop(0, bStyle.dark);
      sideG.addColorStop(0.28, bStyle.top);
      sideG.addColorStop(0.68, bStyle.side);
      sideG.addColorStop(1, bStyle.dark);

      ctx.fillStyle = sideG;
      ctx.beginPath();
      ctx.ellipse(cx, cy + h, rx, ry, 0, 0, Math.PI);
      ctx.lineTo(cx - rx, cy);
      ctx.lineTo(cx + rx, cy);
      ctx.closePath();
      ctx.fill();

      // Tapa superior de betún
      ctx.fillStyle = fColor;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Gotas de betún (drip cake 3D)
      for (let i = -3; i <= 3; i++) {
        const dx = cx + (i * rx) / 3.8;
        const dripH = 12 + Math.abs(Math.sin(i * 1.9)) * 18;
        ctx.fillStyle = fColor;
        ctx.beginPath();
        ctx.roundRect(dx - 8, cy + ry * 0.45, 16, dripH, 8);
        ctx.fill();
      }
    };

    const loop = () => {
      const s = stateRef.current;
      s.frame++;
      const dpr = window.devicePixelRatio || 1;
      const vw = canvas.clientWidth;
      const vh = canvas.clientHeight;
      if (vw === 0 || vh === 0) {
        animId = requestAnimationFrame(loop);
        return;
      }
      if (canvas.width !== Math.floor(vw * dpr) || canvas.height !== Math.floor(vh * dpr)) {
        canvas.width = Math.floor(vw * dpr);
        canvas.height = Math.floor(vh * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const bg = ctx.createRadialGradient(vw / 2, vh * 0.35, 10, vw / 2, vh * 0.5, vh * 0.8);
      bg.addColorStop(0, '#fff1f2');
      bg.addColorStop(0.55, '#fda4af');
      bg.addColorStop(1, '#881337');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      const cx = vw / 2;
      const baseY = vh * 0.66;

      // Sombra y plato 3D
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 42, 132, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      const plateG = ctx.createLinearGradient(cx - 125, baseY + 10, cx + 125, baseY + 45);
      plateG.addColorStop(0, '#e2e8f0');
      plateG.addColorStop(0.5, '#ffffff');
      plateG.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = plateG;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 26, 126, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // Piso inferior y piso superior 3D
      drawCylinder(cx, baseY - 40, 96, 26, 66, s.base, s.frost.color);
      drawCylinder(cx, baseY - 102, 68, 20, 56, s.base, s.frost.color);

      // Toppings colocados con el dedo
      ctx.font = '28px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      s.placedTops.forEach((pt) => {
        ctx.fillText(pt.emoji, pt.rx * vw, pt.ry * vh);
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode]);

  const handleCakeTap = (e) => {
    if (mode !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    setPlacedTops((prev) => [...prev.slice(-11), { rx, ry, emoji: top.label, id: top.id }]);
  };

  const serveCake = useCallback(() => {
    let ok = 0;
    if (base.id === order.base.id) ok++;
    if (frost.id === order.frost.id) ok++;
    const hasTop = placedTops.some((p) => p.id === order.top.id);
    if (hasTop) ok++;

    const req = difficulty === 'easy' ? 2 : 3;
    if (ok >= req) {
      setMode('won');
      onSaveProgress?.({
        score: ok * 65 + placedTops.length * 5 + level * 20,
        passedLevel: level,
        starsEarned: Math.min(3, ok),
      });
    } else {
      setMsg(`¡Acertaste ${ok}/3! Toca el pastel para poner ${order.top.name}.`);
    }
  }, [base, frost, placedTops, order, difficulty, level, onSaveProgress]);

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🎂</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Salón de Pasteles PRO</h2>
          <p style={{ margin: '4px 0 8px', fontSize: '13px', color: '#64748b' }}>
            Dificultad: <strong>{difficulty.toUpperCase()}</strong> • Récord: {stats.record}
          </p>
          <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#db2777', fontWeight: 'bold' }}>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#ec4899' }}>▶ Jugar Nivel {level}</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={playScreenStyle}>
      <div style={hudStyle}>
        <button onClick={() => setMode('menu')} style={exitBtn}>← Salir</button>
        <span style={{ color: '#fbcfe8' }}>Nv. {level} • Pastelería 3D</span>
        <button onClick={serveCake} style={{ ...exitBtn, backgroundColor: '#16a34a', borderColor: '#4ade80' }}>🍽️ Servir</button>
      </div>

      <div style={{
        margin: '4px 8px',
        padding: '6px 10px',
        borderRadius: '10px',
        backgroundColor: 'rgba(255,255,255,0.1)',
        border: '1px solid rgba(251,207,232,0.5)',
        fontSize: '11px',
        display: 'flex',
        justifyContent: 'center',
        gap: '10px',
      }}>
        <span>Sabor: <strong>{order.base.label}</strong></span>
        <span>Betún: <strong>{order.frost.label}</strong></span>
        <span>Top: <strong>{order.top.label} {order.top.name}</strong></span>
      </div>

      {msg && <div style={{ color: '#fde047', fontSize: '12px', fontWeight: 'bold', marginBottom: '4px' }}>{msg}</div>}

      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          onPointerDown={handleCakeTap}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'manipulation' }}
        />
      </div>

      {mode === 'playing' && (
        <div style={{ padding: '6px 8px 12px', display: 'flex', flexDirection: 'column', gap: '6px', backgroundColor: '#0f172a' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
            {BASES.map((b) => <button key={b.id} onClick={() => setBase(b)} style={chipBtn(base.id === b.id, b.side)}>{b.label}</button>)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
            {FROSTINGS.map((f) => <button key={f.id} onClick={() => setFrost(f)} style={{ ...chipBtn(frost.id === f.id, f.color), color: f.id === 'cream' ? '#0f172a' : '#fff', textShadow: 'none' }}>{f.label}</button>)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
            {TOPPINGS.map((t) => <button key={t.id} onClick={() => setTop(t)} style={chipBtn(top.id === t.id, '#db2777')}>{t.label} {t.name}</button>)}
          </div>
        </div>
      )}

      {mode === 'won' && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#fbcfe8', margin: '0 0 8px' }}>
            ¡Pastel de lujo en Nivel {level}! 🎂
          </p>
          {level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 22px' }}>Siguiente Nivel ({level + 1}) →</button>
          ) : (
            <button onClick={() => startGame(1)} style={{ ...primaryBtn, backgroundColor: '#ec4899', padding: '12px 22px' }}>🔄 Jugar de nuevo</button>
          )}
        </div>
      )}
    </div>
  );
}

const chipBtn = (active, bg) => ({
  padding: '8px 4px',
  borderRadius: '10px',
  border: active ? '2px solid #facc15' : '1px solid rgba(255,255,255,0.2)',
  backgroundColor: bg,
  color: '#ffffff',
  fontSize: '11px',
  fontWeight: 'bold',
  textShadow: '0 1px 2px rgba(0,0,0,0.45)',
  cursor: 'pointer',
});

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #9f1239 0%, #0f172a 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.35)' };
const playScreenStyle = { flex: 1, width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#0f172a', color: '#f8fafc', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', overflow: 'hidden' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '8px 10px', backgroundColor: '#0f172a' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #fbcfe8', backgroundColor: '#fdf2f8', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
