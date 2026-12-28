import { useState, useEffect, useCallback } from 'react';

export default function PetCareGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const maxUnlocked = stats.maxLevel || 1;
  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [hunger, setHunger] = useState(60);
  const [clean, setClean] = useState(60);
  const [happy, setHappy] = useState(60);
  const [mood, setMood] = useState('🐱');
  const [effect, setEffect] = useState('');

  const decay = difficulty === 'easy' ? 1.5 : difficulty === 'normal' ? 2.5 : 3.8;

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    setLevel(safeLevel);
    setHunger(45);
    setClean(45);
    setHappy(45);
    setMood('🐱');
    setEffect('');
    setMode('playing');
  };

  const checkWin = useCallback(
    (h, c, p) => {
      if (h >= 100 && c >= 100 && p >= 100) {
        setMode('won');
        onSaveProgress?.({
          score: 300 + level * 25,
          passedLevel: level,
          starsEarned: 3,
        });
      }
    },
    [level, onSaveProgress]
  );

  useEffect(() => {
    if (mode !== 'playing') return;
    const t = setInterval(() => {
      setHunger((h) => Math.max(0, h - decay));
      setClean((c) => Math.max(0, c - decay));
      setHappy((p) => Math.max(0, p - decay));
    }, 1000);
    return () => clearInterval(t);
  }, [mode, decay]);

  const doAction = (type) => {
    if (mode !== 'playing') return;
    let nextH = hunger;
    let nextC = clean;
    let nextP = happy;

    if (type === 'feed') {
      nextH = Math.min(100, hunger + 20);
      setHunger(nextH);
      setMood('😻');
      setEffect('🍰');
    } else if (type === 'bath') {
      nextC = Math.min(100, clean + 20);
      setClean(nextC);
      setMood('😺');
      setEffect('🫧');
    } else {
      nextP = Math.min(100, happy + 20);
      setHappy(nextP);
      setMood('😸');
      setEffect('💖');
    }

    setTimeout(() => setEffect(''), 450);
    checkWin(nextH, nextC, nextP);
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🐱</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Cuidado de Mascota</h2>
          <p style={{ margin: '4px 0 8px', fontSize: '13px', color: '#64748b' }}>
            Dificultad: <strong>{difficulty.toUpperCase()}</strong> • Récord: {stats.record}
          </p>
          <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#0d9488', fontWeight: 'bold' }}>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#0d9488' }}>▶ Jugar Nivel {level}</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  const Bar = ({ label, value, color }) => (
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: '11px', fontWeight: 'bold', marginBottom: '3px', color: '#e2e8f0' }}>{label} {Math.round(value)}%</div>
      <div style={{ height: '10px', borderRadius: '999px', backgroundColor: '#1e293b', overflow: 'hidden' }}>
        <div style={{ width: `${value}%`, height: '100%', backgroundColor: color, transition: 'width 0.2s' }} />
      </div>
    </div>
  );

  return (
    <div style={playScreenStyle}>
      <div style={hudStyle}>
        <button onClick={() => setMode('menu')} style={exitBtn}>← Salir</button>
        <span style={{ color: '#5eead4' }}>Nv. {level} • Mascota</span>
        <span style={{ fontSize: '12px', color: '#cbd5e1' }}>Llena 3 barras</span>
      </div>

      {/* Barras de estado */}
      <div style={{ display: 'flex', gap: '8px', padding: '8px 12px 0' }}>
        <Bar label="🍰 Hambre" value={hunger} color="#f59e0b" />
        <Bar label="🫧 Limpio" value={clean} color="#38bdf8" />
        <Bar label="💖 Feliz" value={happy} color="#ec4899" />
      </div>

      {/* Habitación 3D de la mascota */}
      <div style={{
        flex: 1,
        margin: '10px',
        borderRadius: '22px',
        background: 'radial-gradient(circle at 50% 45%, #ccfbf1 0%, #5eead4 50%, #115e59 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}>
        {effect && <div style={{ fontSize: '42px', position: 'absolute', top: '20%' }}>{effect}</div>}
        <button
          onClick={() => doAction('play')}
          style={{
            fontSize: '115px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.28))',
            touchAction: 'manipulation',
          }}
        >
          {mood}
        </button>
        <div style={{ width: '120px', height: '18px', borderRadius: '50%', backgroundColor: 'rgba(0,0,0,0.22)', marginTop: '-10px' }} />
      </div>

      {/* Botones de cuidado */}
      {mode === 'playing' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', padding: '6px 12px 16px' }}>
          <button onClick={() => doAction('feed')} style={{ ...primaryBtn, backgroundColor: '#f59e0b' }}>🍰 Comer</button>
          <button onClick={() => doAction('bath')} style={{ ...primaryBtn, backgroundColor: '#0284c7' }}>🫧 Bañar</button>
          <button onClick={() => doAction('play')} style={{ ...primaryBtn, backgroundColor: '#ec4899' }}>💖 Jugar</button>
        </div>
      )}

      {mode === 'won' && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#5eead4', margin: '0 0 8px' }}>
            ¡Tu mascota está súper feliz en Nivel {level}! 😻
          </p>
          {level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 22px' }}>Siguiente Nivel ({level + 1}) →</button>
          ) : (
            <button onClick={() => startGame(1)} style={{ ...primaryBtn, backgroundColor: '#0d9488', padding: '12px 22px' }}>🔄 Jugar de nuevo</button>
          )}
        </div>
      )}
    </div>
  );
}

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #115e59 0%, #0f172a 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.35)' };
const playScreenStyle = { flex: 1, width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#0f172a', color: '#f8fafc', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', overflow: 'hidden' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '8px 10px', backgroundColor: '#0f172a' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #99f6e4', backgroundColor: '#f0fdfa', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
