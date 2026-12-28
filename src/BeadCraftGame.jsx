import { useState, useEffect, useRef, useCallback } from 'react';

const BEADS = [
  { id: 'pink', label: 'Rosa', color: '#ec4899', light: '#fce7f3', dark: '#831843' },
  { id: 'gold', label: 'Oro', color: '#eab308', light: '#fef9c3', dark: '#713f12' },
  { id: 'sky', label: 'Cielo', color: '#0ea5e9', light: '#e0f2fe', dark: '#0c4a6e' },
  { id: 'purple', label: 'Lila', color: '#a855f7', light: '#f3e8ff', dark: '#581c87' },
  { id: 'mint', label: 'Menta', color: '#10b981', light: '#d1fae5', dark: '#064e3b' },
];

const makePattern = (level, difficulty) => {
  const len = difficulty === 'easy' ? 5 : difficulty === 'normal' ? 6 : 7;
  return Array.from({ length: len }, (_, i) => BEADS[(level * 2 + i) % BEADS.length]);
};

export default function BeadCraftGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const maxUnlocked = stats.maxLevel || 1;
  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [placed, setPlaced] = useState([]);
  const [msg, setMsg] = useState('');

  const canvasRef = useRef(null);
  const stateRef = useRef({ placed: [], pattern: [], frame: 0, won: false });
  const pattern = makePattern(level, difficulty);

  useEffect(() => {
    stateRef.current.placed = placed;
    stateRef.current.pattern = pattern;
    stateRef.current.won = mode === 'won';
  }, [placed, pattern, mode]);

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    setLevel(safeLevel);
    setPlaced([]);
    setMsg('');
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing' && mode !== 'won') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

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

      const bg = ctx.createRadialGradient(vw / 2, vh * 0.45, 20, vw / 2, vh * 0.5, vh * 0.8);
      bg.addColorStop(0, '#fdf2f8');
      bg.addColorStop(0.55, '#f472b6');
      bg.addColorStop(1, '#500724');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      const cx = vw / 2;
      const cy = vh * 0.5;
      const ringR = Math.min(vw, vh) * 0.31;

      // Hilo dorado 3D
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Cuentas 3D con brillo de perla
      const total = s.pattern.length;
      const rot = s.won ? s.frame * 0.02 : 0;

      for (let i = 0; i < total; i++) {
        const ang = (i / total) * Math.PI * 2 - Math.PI / 2 + rot;
        const bx = cx + Math.cos(ang) * ringR;
        const by = cy + Math.sin(ang) * ringR;
        const bead = s.placed[i];

        if (!bead) {
          ctx.fillStyle = 'rgba(15,23,42,0.22)';
          ctx.beginPath();
          ctx.arc(bx, by, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.arc(bx + 3, by + 5, 22, 0, Math.PI * 2);
          ctx.fill();

          const g = ctx.createRadialGradient(bx - 7, by - 7, 2, bx, by, 23);
          g.addColorStop(0, bead.light);
          g.addColorStop(0.45, bead.color);
          g.addColorStop(1, bead.dark);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(bx, by, 22, 0, Math.PI * 2);
          ctx.fill();

          // Brillo cristalino
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath();
          ctx.arc(bx - 7, by - 7, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode]);

  const addBead = useCallback(
    (bead) => {
      if (mode !== 'playing' || placed.length >= pattern.length) return;
      const next = [...placed, bead];
      setPlaced(next);
      setMsg('');

      if (next.length === pattern.length) {
        const correct = next.every((b, idx) => b.id === pattern[idx].id);
        if (correct) {
          setMode('won');
          onSaveProgress?.({
            score: pattern.length * 45 + level * 20,
            passedLevel: level,
            starsEarned: 3,
          });
        } else {
          setMsg('El orden no coincide. Pulsa "Deshacer" o "Limpiar".');
        }
      }
    },
    [mode, placed, pattern, level, onSaveProgress]
  );

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>📿</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Taller de Pulseras PRO</h2>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#be185d' }}>▶ Jugar Nivel {level}</button>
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
        <span style={{ color: '#fbcfe8' }}>Nv. {level} • Pulsera 3D</span>
        <span style={{ color: '#fde047' }}>{placed.length}/{pattern.length}</span>
      </div>

      <div style={{ margin: '6px 12px 0', padding: '8px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.1)' }}>
        <div style={{ fontSize: '11px', color: '#fbcfe8', fontWeight: 'bold', marginBottom: '6px' }}>Patrón pedido:</div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
          {pattern.map((b, i) => (
            <div
              key={i}
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: `radial-gradient(circle at 32% 30%, ${b.light}, ${b.color})`,
                boxShadow: '0 3px 6px rgba(0,0,0,0.4)',
                border: '1.5px solid rgba(255,255,255,0.65)',
              }}
            />
          ))}
        </div>
      </div>

      {msg && <div style={{ marginTop: '6px', color: '#fde047', fontSize: '12px', fontWeight: 'bold' }}>{msg}</div>}

      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
      </div>

      {mode === 'playing' && (
        <div style={{ padding: '6px 12px 14px', display: 'flex', flexDirection: 'column', gap: '8px', backgroundColor: '#0f172a' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
            {BEADS.map((b) => (
              <button
                key={b.id}
                onClick={() => addBead(b)}
                style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  background: `radial-gradient(circle at 32% 28%, ${b.light}, ${b.color})`,
                  border: '2px solid #fff',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.4)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
            <button onClick={() => setPlaced((p) => p.slice(0, -1))} style={exitBtn}>↩ Deshacer</button>
            <button onClick={() => setPlaced([])} style={exitBtn}>🗑️ Limpiar</button>
          </div>
        </div>
      )}

      {mode === 'won' && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#fbcfe8', margin: '0 0 8px' }}>
            ¡Pulsera brillante en Nivel {level}! 📿✨
          </p>
          {level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 22px' }}>Siguiente Nivel ({level + 1}) →</button>
          ) : (
            <button onClick={() => startGame(1)} style={{ ...primaryBtn, backgroundColor: '#be185d', padding: '12px 22px' }}>🔄 Jugar de nuevo</button>
          )}
        </div>
      )}
    </div>
  );
}

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #831843 0%, #0f172a 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.35)' };
const playScreenStyle = { flex: 1, width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#0f172a', color: '#f8fafc', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', overflow: 'hidden' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '8px 10px', backgroundColor: '#0f172a' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #fbcfe8', backgroundColor: '#fdf2f8', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
