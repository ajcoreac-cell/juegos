import { useState, useCallback } from 'react';

const HAIR_OPTIONS = [
  { id: 'pink', label: 'Rosa', color: '#ec4899', light: '#f9a8d4', dark: '#9d174d' },
  { id: 'blonde', label: 'Rubio', color: '#eab308', light: '#fef08a', dark: '#854d0e' },
  { id: 'brown', label: 'Castaño', color: '#92400e', light: '#d97706', dark: '#451a03' },
  { id: 'purple', label: 'Lila', color: '#9333ea', light: '#d8b4fe', dark: '#581c87' },
];

const DRESS_OPTIONS = [
  { id: 'gala_pink', label: 'Gala Rosa', color: '#f43f5e', light: '#fda4af', dark: '#9f1239' },
  { id: 'sky_blue', label: 'Cielo', color: '#0ea5e9', light: '#bae6fd', dark: '#0369a1' },
  { id: 'mint', label: 'Menta', color: '#10b981', light: '#6ee7b7', dark: '#047857' },
  { id: 'gold', label: 'Dorado', color: '#f59e0b', light: '#fde68a', dark: '#92400e' },
];

const ACC_OPTIONS = [
  { id: 'crown', label: '👑 Corona' },
  { id: 'bow', label: '🎀 Moño' },
  { id: 'glasses', label: '🕶️ Lentes' },
  { id: 'flower', label: '🌸 Flor' },
];

const SHOE_OPTIONS = [
  { id: 'red', label: 'Rojo', color: '#dc2626' },
  { id: 'pink', label: 'Rosa', color: '#ec4899' },
  { id: 'black', label: 'Negro', color: '#1e293b' },
  { id: 'gold', label: 'Dorado', color: '#d97706' },
];

const getGoal = (level) => {
  const h = HAIR_OPTIONS[level % HAIR_OPTIONS.length];
  const d = DRESS_OPTIONS[(level * 2) % DRESS_OPTIONS.length];
  const a = ACC_OPTIONS[(level * 3) % ACC_OPTIONS.length];
  const s = SHOE_OPTIONS[(level + 1) % SHOE_OPTIONS.length];
  return { hair: h, dress: d, acc: a, shoe: s };
};

export default function FashionStudioGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const maxUnlocked = stats.maxLevel || 1;
  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [tab, setTab] = useState('hair');
  const [hair, setHair] = useState(HAIR_OPTIONS[0]);
  const [dress, setDress] = useState(DRESS_OPTIONS[0]);
  const [acc, setAcc] = useState(ACC_OPTIONS[0]);
  const [shoe, setShoe] = useState(SHOE_OPTIONS[0]);
  const [feedback, setFeedback] = useState('');

  const goal = getGoal(level);

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    setLevel(safeLevel);
    setHair(HAIR_OPTIONS[(safeLevel + 1) % HAIR_OPTIONS.length]);
    setDress(DRESS_OPTIONS[(safeLevel + 2) % DRESS_OPTIONS.length]);
    setAcc(ACC_OPTIONS[(safeLevel + 1) % ACC_OPTIONS.length]);
    setShoe(SHOE_OPTIONS[(safeLevel + 2) % SHOE_OPTIONS.length]);
    setTab('hair');
    setFeedback('');
    setMode('playing');
  };

  const checkLook = useCallback(() => {
    let matches = 0;
    if (hair.id === goal.hair.id) matches++;
    if (dress.id === goal.dress.id) matches++;
    if (acc.id === goal.acc.id) matches++;
    if (shoe.id === goal.shoe.id) matches++;

    const needed = difficulty === 'easy' ? 2 : difficulty === 'normal' ? 3 : 4;
    if (matches >= needed) {
      const score = matches * 50 + level * 20;
      setMode('won');
      onSaveProgress?.({
        score,
        passedLevel: level,
        starsEarned: Math.min(3, Math.max(1, matches - 1)),
      });
    } else {
      setFeedback(`¡Tienes ${matches}/4! Necesitas al menos ${needed}/4 del estilo pedido.`);
    }
  }, [hair, dress, acc, shoe, goal, difficulty, level, onSaveProgress]);

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>👗</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Estudio de Moda</h2>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#db2777' }}>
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
      <div style={hudStyle}>
        <button onClick={() => setMode('menu')} style={exitBtn}>← Salir</button>
        <span style={{ color: '#f9a8d4' }}>Nv. {level} • Moda</span>
        <button onClick={checkLook} style={{ ...exitBtn, backgroundColor: '#db2777', borderColor: '#f472b6' }}>✨ Listo</button>
      </div>

      {/* Tarjeta de pedido del nivel */}
      <div style={{
        margin: '6px 10px 0',
        padding: '8px 12px',
        borderRadius: '12px',
        backgroundColor: 'rgba(255,255,255,0.1)',
        border: '1px solid rgba(244,114,182,0.5)',
        fontSize: '12px',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '10px',
      }}>
        <span>Pelo: <strong>{goal.hair.label}</strong></span>
        <span>Vestido: <strong>{goal.dress.label}</strong></span>
        <span>Extra: <strong>{goal.acc.label}</strong></span>
        <span>Zapatos: <strong>{goal.shoe.label}</strong></span>
      </div>

      {feedback && (
        <div style={{ margin: '6px 12px 0', fontSize: '12px', color: '#fde047', fontWeight: 'bold' }}>
          {feedback}
        </div>
      )}

      {/* Pasarela 3D con la modelo */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        background: 'radial-gradient(circle at 50% 35%, #fdf2f8 0%, #fbcfe8 48%, #9d174d 100%)',
        margin: '8px 10px',
        borderRadius: '22px',
        boxShadow: 'inset 0 0 28px rgba(0,0,0,0.22)',
        overflow: 'hidden',
      }}>
        {/* Base de pasarela */}
        <div style={{
          position: 'absolute',
          bottom: '18px',
          width: '150px',
          height: '26px',
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(0,0,0,0.35), transparent 72%)',
        }} />

        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* Accesorio superior */}
          {acc.id === 'crown' && <div style={{ fontSize: '30px', marginBottom: '-10px', zIndex: 4 }}>👑</div>}
          {acc.id === 'bow' && <div style={{ fontSize: '28px', marginBottom: '-10px', zIndex: 4 }}>🎀</div>}
          {acc.id === 'flower' && <div style={{ fontSize: '28px', marginBottom: '-10px', zIndex: 4 }}>🌸</div>}

          {/* Cabello y cabeza 3D */}
          <div style={{
            width: '74px',
            height: '74px',
            borderRadius: '50%',
            background: `radial-gradient(circle at 32% 28%, ${hair.light}, ${hair.color} 60%, ${hair.dark})`,
            boxShadow: '0 6px 14px rgba(0,0,0,0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2,
          }}>
            <div style={{
              width: '50px',
              height: '52px',
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 30%, #ffedd5, #fed7aa 65%, #f59e0b)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: '6px',
              position: 'relative',
            }}>
              {acc.id === 'glasses' ? (
                <div style={{ fontSize: '24px', lineHeight: 1 }}>🕶️</div>
              ) : (
                <div style={{ display: 'flex', gap: '12px', marginBottom: '4px' }}>
                  <div style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#1e293b' }} />
                  <div style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#1e293b' }} />
                </div>
              )}
              <div style={{ width: '14px', height: '6px', borderBottom: '2.5px solid #e11d48', borderRadius: '0 0 10px 10px' }} />
            </div>
          </div>

          {/* Vestido 3D con volumen */}
          <div style={{
            width: '104px',
            height: '120px',
            marginTop: '-6px',
            borderRadius: '26px 26px 14px 14px',
            clipPath: 'polygon(28% 0%, 72% 0%, 100% 100%, 0% 100%)',
            background: `linear-gradient(125deg, ${dress.light} 0%, ${dress.color} 45%, ${dress.dark} 100%)`,
            boxShadow: '0 10px 22px rgba(0,0,0,0.3)',
            zIndex: 1,
          }} />

          {/* Zapatos 3D */}
          <div style={{ display: 'flex', gap: '18px', marginTop: '-2px' }}>
            <div style={{ width: '24px', height: '14px', borderRadius: '8px 8px 4px 4px', backgroundColor: shoe.color, boxShadow: '0 3px 6px rgba(0,0,0,0.35)' }} />
            <div style={{ width: '24px', height: '14px', borderRadius: '8px 8px 4px 4px', backgroundColor: shoe.color, boxShadow: '0 3px 6px rgba(0,0,0,0.35)' }} />
          </div>
        </div>
      </div>

      {/* Controles inferiores por pestañas */}
      {mode === 'playing' && (
        <div style={{ padding: '6px 10px 12px', backgroundColor: '#0f172a' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', marginBottom: '8px' }}>
            {[
              { id: 'hair', label: '💇 Pelo' },
              { id: 'dress', label: '👗 Vestido' },
              { id: 'acc', label: '👑 Extra' },
              { id: 'shoe', label: '👠 Zapatos' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  padding: '8px 4px',
                  borderRadius: '10px',
                  border: tab === t.id ? '2px solid #f472b6' : '1px solid #334155',
                  backgroundColor: tab === t.id ? '#831843' : '#1e293b',
                  color: '#f8fafc',
                  fontSize: '11px',
                  fontWeight: 'bold',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
            {tab === 'hair' && HAIR_OPTIONS.map((o) => (
              <button key={o.id} onClick={() => setHair(o)} style={optBtn(hair.id === o.id, o.color)}>{o.label}</button>
            ))}
            {tab === 'dress' && DRESS_OPTIONS.map((o) => (
              <button key={o.id} onClick={() => setDress(o)} style={optBtn(dress.id === o.id, o.color)}>{o.label}</button>
            ))}
            {tab === 'acc' && ACC_OPTIONS.map((o) => (
              <button key={o.id} onClick={() => setAcc(o)} style={optBtn(acc.id === o.id, '#db2777')}>{o.label}</button>
            ))}
            {tab === 'shoe' && SHOE_OPTIONS.map((o) => (
              <button key={o.id} onClick={() => setShoe(o)} style={optBtn(shoe.id === o.id, o.color)}>{o.label}</button>
            ))}
          </div>
        </div>
      )}

      {mode === 'won' && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f9a8d4', margin: '0 0 8px' }}>
            ¡Look perfecto en Nivel {level}! ✨
          </p>
          {level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 22px' }}>
              Siguiente Nivel ({level + 1}) →
            </button>
          ) : (
            <button onClick={() => startGame(1)} style={{ ...primaryBtn, backgroundColor: '#db2777', padding: '12px 22px' }}>
              🔄 Jugar de nuevo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const optBtn = (active, accent) => ({
  padding: '10px 4px',
  borderRadius: '10px',
  border: active ? '2px solid #facc15' : '1px solid rgba(255,255,255,0.2)',
  backgroundColor: accent,
  color: '#ffffff',
  fontSize: '11px',
  fontWeight: 'bold',
  textShadow: '0 1px 2px rgba(0,0,0,0.5)',
  cursor: 'pointer',
});

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #831843 0%, #0f172a 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.35)' };
const playScreenStyle = { flex: 1, width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#0f172a', color: '#f8fafc', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', overflow: 'hidden' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '8px 10px', backgroundColor: '#0f172a' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #fbcfe8', backgroundColor: '#fdf2f8', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
