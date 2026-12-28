import { useState, useCallback } from 'react';

const BASES = [
  { id: 'vanilla', label: 'Vainilla', top: '#fef3c7', mid: '#fde68a', dark: '#d97706' },
  { id: 'choco', label: 'Chocolate', top: '#b45309', mid: '#78350f', dark: '#451a03' },
  { id: 'straw', label: 'Fresa', top: '#fbcfe8', mid: '#f472b6', dark: '#be185d' },
];

const FROSTINGS = [
  { id: 'cream', label: 'Crema', color: '#ffffff' },
  { id: 'pink', label: 'Rosa', color: '#f472b6' },
  { id: 'mint', label: 'Menta', color: '#6ee7b7' },
  { id: 'sky', label: 'Cielo', color: '#7dd3fc' },
];

const TOPPINGS = [
  { id: 'straw', label: '🍓 Fresas' },
  { id: 'cherry', label: '🍒 Cerezas' },
  { id: 'stars', label: '⭐ Estrellas' },
  { id: 'candles', label: '🕯️ Velas' },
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
  const [msg, setMsg] = useState('');

  const order = getOrder(level);

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    setLevel(safeLevel);
    setBase(BASES[(safeLevel + 1) % BASES.length]);
    setFrost(FROSTINGS[(safeLevel + 1) % FROSTINGS.length]);
    setTop(TOPPINGS[(safeLevel + 1) % TOPPINGS.length]);
    setMsg('');
    setMode('playing');
  };

  const serveCake = useCallback(() => {
    let ok = 0;
    if (base.id === order.base.id) ok++;
    if (frost.id === order.frost.id) ok++;
    if (top.id === order.top.id) ok++;

    const req = difficulty === 'easy' ? 2 : 3;
    if (ok >= req) {
      setMode('won');
      onSaveProgress?.({
        score: ok * 60 + level * 20,
        passedLevel: level,
        starsEarned: Math.min(3, ok),
      });
    } else {
      setMsg(`¡Acertaste ${ok}/3! Revisa el pedido de arriba.`);
    }
  }, [base, frost, top, order, difficulty, level, onSaveProgress]);

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🎂</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Salón de Pasteles</h2>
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

  const topEmoji = top.id === 'straw' ? '🍓' : top.id === 'cherry' ? '🍒' : top.id === 'stars' ? '⭐' : '🕯️';

  return (
    <div style={playScreenStyle}>
      <div style={hudStyle}>
        <button onClick={() => setMode('menu')} style={exitBtn}>← Salir</button>
        <span style={{ color: '#fbcfe8' }}>Nv. {level} • Pastelería</span>
        <button onClick={serveCake} style={{ ...exitBtn, backgroundColor: '#16a34a', borderColor: '#4ade80' }}>🍽️ Servir</button>
      </div>

      {/* Pedido */}
      <div style={{
        margin: '6px 10px 0',
        padding: '8px 12px',
        borderRadius: '12px',
        backgroundColor: 'rgba(255,255,255,0.1)',
        border: '1px solid rgba(251,207,232,0.5)',
        fontSize: '12px',
        display: 'flex',
        justifyContent: 'center',
        gap: '12px',
      }}>
        <span>Sabor: <strong>{order.base.label}</strong></span>
        <span>Betún: <strong>{order.frost.label}</strong></span>
        <span>Top: <strong>{order.top.label}</strong></span>
      </div>

      {msg && <div style={{ marginTop: '6px', color: '#fde047', fontSize: '12px', fontWeight: 'bold' }}>{msg}</div>}

      {/* Pastel 3D en el plato */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at 50% 40%, #fff1f2 0%, #fecdd3 55%, #9f1239 100%)',
        margin: '8px 10px',
        borderRadius: '22px',
        position: 'relative',
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* Toppings */}
          <div style={{ display: 'flex', gap: '10px', fontSize: '28px', marginBottom: '-12px', zIndex: 4 }}>
            <span>{topEmoji}</span>
            <span>{topEmoji}</span>
            <span>{topEmoji}</span>
          </div>

          {/* Piso superior 3D */}
          <div style={{
            width: '130px',
            height: '58px',
            borderRadius: '18px 18px 12px 12px',
            background: `linear-gradient(125deg, ${base.top}, ${base.mid} 55%, ${base.dark})`,
            boxShadow: '0 8px 16px rgba(0,0,0,0.28)',
            position: 'relative',
            overflow: 'hidden',
            zIndex: 3,
          }}>
            <div style={{ height: '22px', backgroundColor: frost.color, borderRadius: '0 0 18px 18px', boxShadow: '0 2px 4px rgba(0,0,0,0.15)' }} />
          </div>

          {/* Piso inferior 3D */}
          <div style={{
            width: '185px',
            height: '72px',
            marginTop: '-6px',
            borderRadius: '20px 20px 14px 14px',
            background: `linear-gradient(125deg, ${base.top}, ${base.mid} 55%, ${base.dark})`,
            boxShadow: '0 10px 22px rgba(0,0,0,0.34)',
            position: 'relative',
            overflow: 'hidden',
            zIndex: 2,
          }}>
            <div style={{ height: '24px', backgroundColor: frost.color, borderRadius: '0 0 22px 22px', boxShadow: '0 2px 4px rgba(0,0,0,0.15)' }} />
          </div>

          {/* Plato */}
          <div style={{
            width: '230px',
            height: '22px',
            marginTop: '-4px',
            borderRadius: '50%',
            background: 'linear-gradient(180deg, #ffffff, #cbd5e1)',
            boxShadow: '0 8px 18px rgba(0,0,0,0.35)',
            zIndex: 1,
          }} />
        </div>
      </div>

      {/* Controles de ingredientes */}
      {mode === 'playing' && (
        <div style={{ padding: '6px 10px 12px', display: 'flex', flexDirection: 'column', gap: '6px', backgroundColor: '#0f172a' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
            {BASES.map((b) => (
              <button key={b.id} onClick={() => setBase(b)} style={chipBtn(base.id === b.id, b.mid)}>{b.label}</button>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
            {FROSTINGS.map((f) => (
              <button key={f.id} onClick={() => setFrost(f)} style={{ ...chipBtn(frost.id === f.id, f.color), color: f.id === 'cream' ? '#0f172a' : '#fff', textShadow: 'none' }}>{f.label}</button>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
            {TOPPINGS.map((t) => (
              <button key={t.id} onClick={() => setTop(t)} style={chipBtn(top.id === t.id, '#db2777')}>{t.label}</button>
            ))}
          </div>
        </div>
      )}

      {mode === 'won' && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#fbcfe8', margin: '0 0 8px' }}>
            ¡Pastel delicioso en Nivel {level}! 🎂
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
  padding: '9px 4px',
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
