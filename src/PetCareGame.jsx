import { useState, useEffect, useRef, useCallback } from 'react';

export default function PetCareGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const maxUnlocked = stats.maxLevel || 1;
  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [hunger, setHunger] = useState(45);
  const [clean, setClean] = useState(45);
  const [happy, setHappy] = useState(45);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    frame: 0,
    jumpY: 0,
    vy: 0,
    particles: [],
  });

  const decay = difficulty === 'easy' ? 1.4 : difficulty === 'normal' ? 2.4 : 3.6;

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    setLevel(safeLevel);
    setHunger(45);
    setClean(45);
    setHappy(45);
    stateRef.current.particles = [];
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

  useEffect(() => {
    if (mode !== 'playing' && mode !== 'won') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const loop = () => {
      const s = stateRef.current;
      s.frame++;

      if (s.jumpY < 0 || s.vy < 0) {
        s.vy += 0.7;
        s.jumpY += s.vy;
        if (s.jumpY >= 0) {
          s.jumpY = 0;
          s.vy = 0;
        }
      }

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

      // Habitación cálida 3D
      const bg = ctx.createRadialGradient(vw / 2, vh * 0.4, 20, vw / 2, vh * 0.55, vh * 0.8);
      bg.addColorStop(0, '#ccfbf1');
      bg.addColorStop(0.5, '#5eead4');
      bg.addColorStop(1, '#115e59');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      const cx = vw / 2;
      const baseY = vh * 0.68;

      // Alfombra y sombra
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 18, 128, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 16, 68, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Gatito 3D animado
      const breathe = Math.sin(s.frame * 0.08) * 2.5;
      const blink = s.frame % 160 < 8;
      ctx.save();
      ctx.translate(cx, baseY + s.jumpY);

      // Cola moviéndose
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(42, -16);
      ctx.quadraticCurveTo(78, -28 + Math.sin(s.frame * 0.12) * 18, 72, -62);
      ctx.stroke();

      // Cuerpo 3D
      const bodyG = ctx.createRadialGradient(-16, -42, 8, 0, -28, 62);
      bodyG.addColorStop(0, '#fed7aa');
      bodyG.addColorStop(0.55, '#fb923c');
      bodyG.addColorStop(1, '#c2410c');
      ctx.fillStyle = bodyG;
      ctx.beginPath();
      ctx.ellipse(0, -32 + breathe * 0.4, 52, 42 + breathe * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Patitas
      ctx.fillStyle = '#fff7ed';
      ctx.beginPath();
      ctx.ellipse(-24, 4, 14, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(24, 4, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Orejas 3D
      [[-36, -124], [36, -124]].forEach(([ex, ey]) => {
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex * 0.45, ey + 28);
        ctx.lineTo(ex * 1.15, ey + 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.moveTo(ex * 0.94, ey + 8);
        ctx.lineTo(ex * 0.62, ey + 26);
        ctx.lineTo(ex * 1.05, ey + 30);
        ctx.closePath();
        ctx.fill();
      });

      // Cabeza 3D
      const headG = ctx.createRadialGradient(-14, -98, 6, 0, -86, 52);
      headG.addColorStop(0, '#ffedd5');
      headG.addColorStop(0.55, '#fb923c');
      headG.addColorStop(1, '#c2410c');
      ctx.fillStyle = headG;
      ctx.beginPath();
      ctx.arc(0, -86, 46, 0, Math.PI * 2);
      ctx.fill();

      // Ojos con parpadeo
      [-18, 18].forEach((ex) => {
        if (blink) {
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(ex - 7, -88);
          ctx.lineTo(ex + 7, -88);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(ex, -88, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex - 2.5, -91, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Nariz y sonrisa
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(0, -76, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-5, -72, 5, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5, -72, 5, 0, Math.PI);
      ctx.stroke();

      ctx.restore();

      // Partículas (burbujas, corazones, estrellas)
      ctx.font = '24px serif';
      ctx.textAlign = 'center';
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        ctx.globalAlpha = Math.max(0, p.life / 45);
        ctx.fillText(p.emoji, p.x * vw, p.y * vh);
        if (p.life <= 0) s.particles.splice(i, 1);
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode]);

  const spawnEffect = (emoji) => {
    const s = stateRef.current;
    s.vy = -8.5;
    for (let i = 0; i < 6; i++) {
      s.particles.push({
        x: 0.35 + Math.random() * 0.3,
        y: 0.45 + Math.random() * 0.2,
        vx: (Math.random() - 0.5) * 0.005,
        vy: -(0.004 + Math.random() * 0.005),
        emoji,
        life: 45,
      });
    }
  };

  const doAction = (type) => {
    if (mode !== 'playing') return;
    let nextH = hunger;
    let nextC = clean;
    let nextP = happy;

    if (type === 'feed') {
      nextH = Math.min(100, hunger + 20);
      setHunger(nextH);
      spawnEffect('🍰');
    } else if (type === 'bath') {
      nextC = Math.min(100, clean + 20);
      setClean(nextC);
      spawnEffect('🫧');
    } else {
      nextP = Math.min(100, happy + 20);
      setHappy(nextP);
      spawnEffect('💖');
    }

    checkWin(nextH, nextC, nextP);
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🐱</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Cuidado de Mascota PRO</h2>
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
        <span style={{ color: '#5eead4' }}>Nv. {level} • Gatito 3D</span>
        <span style={{ fontSize: '11px', color: '#cbd5e1' }}>Llena 3 barras</span>
      </div>

      <div style={{ display: 'flex', gap: '8px', padding: '6px 12px 0' }}>
        <Bar label="🍰 Hambre" value={hunger} color="#f59e0b" />
        <Bar label="🫧 Limpio" value={clean} color="#38bdf8" />
        <Bar label="💖 Feliz" value={happy} color="#ec4899" />
      </div>

      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          onPointerDown={() => doAction('play')}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'manipulation' }}
        />
      </div>

      {mode === 'playing' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', padding: '8px 12px 14px', backgroundColor: '#0f172a' }}>
          <button onClick={() => doAction('feed')} style={{ ...primaryBtn, backgroundColor: '#f59e0b' }}>🍰 Comer</button>
          <button onClick={() => doAction('bath')} style={{ ...primaryBtn, backgroundColor: '#0284c7' }}>🫧 Bañar</button>
          <button onClick={() => doAction('play')} style={{ ...primaryBtn, backgroundColor: '#ec4899' }}>💖 Jugar</button>
        </div>
      )}

      {mode === 'won' && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#5eead4', margin: '0 0 8px' }}>
            ¡Gatito súper feliz en Nivel {level}! 😻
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
