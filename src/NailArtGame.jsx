import { useState, useCallback } from 'react';

const POLISHES = [
  { id: 'pink', label: 'Rosa', color: '#ec4899', light: '#f9a8d4' },
  { id: 'purple', label: 'Lila', color: '#9333ea', light: '#d8b4fe' },
  { id: 'sky', label: 'Cielo', color: '#0ea5e9', light: '#bae6fd' },
  { id: 'red', label: 'Rojo', color: '#ef4444', light: '#fca5a5' },
  { id: 'gold', label: 'Oro', color: '#eab308', light: '#fef08a' },
];

const STICKERS = ['', '⭐', '💖', '🌸', '✨'];

const makeTarget = (level) =>
  Array.from({ length: 5 }, (_, i) => POLISHES[(level + i) % POLISHES.length]);

export default function NailArtGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const maxUnlocked = stats.maxLevel || 1;
  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [selectedColor, setSelectedColor] = useState(POLISHES[0]);
  const [selectedSticker, setSelectedSticker] = useState('⭐');
  const [nails, setNails] = useState(Array(5).fill({ color: '#e2e8f0', light: '#ffffff', id: 'none', sticker: '' }));
  const [msg, setMsg] = useState('');

  const target = makeTarget(level);

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    setLevel(safeLevel);
    setNails(Array(5).fill({ color: '#e2e8f0', light: '#ffffff', id: 'none', sticker: '' }));
    setMsg('');
    setMode('playing');
  };

  const paintNail = (idx) => {
    if (mode !== 'playing') return;
    setNails((prev) =>
      prev.map((n, i) => (i === idx ? { ...selectedColor, sticker: selectedSticker } : n))
    );
  };

  const finishDesign = useCallback(() => {
    let matches = 0;
    nails.forEach((n, i) => {
      if (n.id === target[i].id) matches++;
    });
    const req = difficulty === 'easy' ? 3 : difficulty === 'normal' ? 4 : 5;
    if (matches >= req) {
      setMode('won');
      onSaveProgress?.({
        score: matches * 40 + level * 20,
        passedLevel: level,
        starsEarned: Math.min(3, Math.max(1, matches - 2)),
      });
    } else {
      setMsg(`¡Tienes ${matches}/5 colores! Necesitas al menos ${req}/5.`);
    }
  }, [nails, target, difficulty, level, onSaveProgress]);

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>💅</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Salón de Uñas</h2>
          <p style={{ margin: '4px 0 8px', fontSize: '13px', color: '#64748b' }}>
            Dificultad: <strong>{difficulty.toUpperCase()}</strong> • Récord: {stats.record}
          </p>
          <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#9333ea', fontWeight: 'bold' }}>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#9333ea' }}>▶ Jugar Nivel {level}</button>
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
        <span style={{ color: '#e9d5ff' }}>Nv. {level} • Nail Art</span>
        <button onClick={finishDesign} style={{ ...exitBtn, backgroundColor: '#9333ea', borderColor: '#c084fc' }}>✨ Listo</button>
      </div>

      {/* Patrón objetivo */}
      <div style={{ margin: '6px 12px 0', padding: '8px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.1)' }}>
        <div style={{ fontSize: '11px', color: '#e9d5ff', marginBottom: '6px', fontWeight: 'bold' }}>Diseño pedido:</div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
          {target.map((t, i) => (
            <div key={i} style={{ width: '24px', height: '30px', borderRadius: '12px 12px 6px 6px', backgroundColor: t.color, border: '1px solid #fff' }} />
          ))}
        </div>
      </div>

      {msg && <div style={{ marginTop: '6px', color: '#fde047', fontSize: '12px', fontWeight: 'bold' }}>{msg}</div>}

      {/* Mano y 5 uñas 3D tocables */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        background: 'radial-gradient(circle at 50% 45%, #faf5ff 0%, #e9d5ff 55%, #581c87 100%)',
        margin: '8px 10px',
        borderRadius: '22px',
        padding: '0 10px',
      }}>
        {nails.map((n, idx) => (
          <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: idx === 2 ? '-28px' : idx === 0 || idx === 4 ? '28px' : '0px' }}>
            <button
              onClick={() => paintNail(idx)}
              style={{
                width: '48px',
                height: '66px',
                borderRadius: '24px 24px 10px 10px',
                border: '2px solid rgba(255,255,255,0.7)',
                background: `linear-gradient(125deg, ${n.light} 0%, ${n.color} 55%)`,
                boxShadow: '0 6px 14px rgba(0,0,0,0.3), inset 2px 3px 6px rgba(255,255,255,0.55)',
                fontSize: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              {n.sticker}
            </button>
            <div style={{ width: '40px', height: '58px', background: 'linear-gradient(180deg, #fed7aa, #f59e0b)', borderRadius: '0 0 18px 18px', marginTop: '-6px', opacity: 0.9 }} />
          </div>
        ))}
      </div>

      {/* Paleta de esmaltes y stickers */}
      {mode === 'playing' && (
        <div style={{ padding: '6px 10px 12px', display: 'flex', flexDirection: 'column', gap: '8px', backgroundColor: '#0f172a' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
            {POLISHES.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedColor(p)}
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  backgroundColor: p.color,
                  border: selectedColor.id === p.id ? '3px solid #facc15' : '2px solid #fff',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
            {STICKERS.map((st, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedSticker(st)}
                style={{
                  minWidth: '46px',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: selectedSticker === st ? '#6b21a8' : '#1e293b',
                  border: selectedSticker === st ? '2px solid #facc15' : '1px solid #475569',
                  color: '#fff',
                  fontSize: '18px',
                  cursor: 'pointer',
                }}
              >
                {st || '✖'}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === 'won' && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#e9d5ff', margin: '0 0 8px' }}>
            ¡Manicura perfecta en Nivel {level}! 💅
          </p>
          {level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 22px' }}>Siguiente Nivel ({level + 1}) →</button>
          ) : (
            <button onClick={() => startGame(1)} style={{ ...primaryBtn, backgroundColor: '#9333ea', padding: '12px 22px' }}>🔄 Jugar de nuevo</button>
          )}
        </div>
      )}
    </div>
  );
}

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #581c87 0%, #0f172a 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.35)' };
const playScreenStyle = { flex: 1, width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#0f172a', color: '#f8fafc', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', overflow: 'hidden' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '8px 10px', backgroundColor: '#0f172a' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #e9d5ff', backgroundColor: '#faf5ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
