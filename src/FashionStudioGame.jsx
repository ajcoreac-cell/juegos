import { useState, useEffect, useRef, useCallback } from 'react';

const HAIR_OPTIONS = [
  { id: 'pink', label: 'Rosa', color: '#ec4899', light: '#fce7f3', dark: '#831843' },
  { id: 'blonde', label: 'Rubio', color: '#eab308', light: '#fef9c3', dark: '#713f12' },
  { id: 'brown', label: 'Castaño', color: '#92400e', light: '#fde68a', dark: '#451a03' },
  { id: 'purple', label: 'Lila', color: '#9333ea', light: '#f3e8ff', dark: '#4c1d95' },
];

const DRESS_OPTIONS = [
  { id: 'gala_pink', label: 'Gala Rosa', color: '#f43f5e', light: '#ffe4e6', dark: '#881337' },
  { id: 'sky_blue', label: 'Cielo', color: '#0ea5e9', light: '#e0f2fe', dark: '#0c4a6e' },
  { id: 'mint', label: 'Menta', color: '#10b981', light: '#d1fae5', dark: '#064e3b' },
  { id: 'gold', label: 'Dorado', color: '#f59e0b', light: '#fef3c7', dark: '#78350f' },
];

const ACC_OPTIONS = [
  { id: 'crown', label: '👑 Corona' },
  { id: 'bow', label: '🎀 Moño' },
  { id: 'glasses', label: '🕶️ Lentes' },
  { id: 'flower', label: '🌸 Flor' },
];

const SHOE_OPTIONS = [
  { id: 'red', label: 'Rojo', color: '#dc2626', light: '#fca5a5' },
  { id: 'pink', label: 'Rosa', color: '#ec4899', light: '#f9a8d4' },
  { id: 'black', label: 'Negro', color: '#1e293b', light: '#64748b' },
  { id: 'gold', label: 'Dorado', color: '#d97706', light: '#fde047' },
];

const getGoal = (level) => ({
  hair: HAIR_OPTIONS[level % HAIR_OPTIONS.length],
  dress: DRESS_OPTIONS[(level * 2) % DRESS_OPTIONS.length],
  acc: ACC_OPTIONS[(level * 3) % ACC_OPTIONS.length],
  shoe: SHOE_OPTIONS[(level + 1) % SHOE_OPTIONS.length],
});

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

  const canvasRef = useRef(null);
  const stateRef = useRef({
    hair: HAIR_OPTIONS[0],
    dress: DRESS_OPTIONS[0],
    acc: ACC_OPTIONS[0],
    shoe: SHOE_OPTIONS[0],
    sparkles: [],
    flash: 0,
    spin: 0,
    frame: 0,
  });

  const goal = getGoal(level);

  useEffect(() => {
    const s = stateRef.current;
    s.hair = hair;
    s.dress = dress;
    s.acc = acc;
    s.shoe = shoe;
    s.spin = 1; // pequeño efecto de pose al cambiar prenda
    for (let i = 0; i < 10; i++) {
      s.sparkles.push({
        x: 0.35 + Math.random() * 0.3,
        y: 0.3 + Math.random() * 0.45,
        vy: -(0.002 + Math.random() * 0.004),
        vx: (Math.random() - 0.5) * 0.004,
        r: 2 + Math.random() * 4,
        life: 35,
        color: '#fef08a',
      });
    }
  }, [hair, dress, acc, shoe]);

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    setLevel(safeLevel);
    setHair(HAIR_OPTIONS[(safeLevel + 1) % HAIR_OPTIONS.length]);
    setDress(DRESS_OPTIONS[(safeLevel + 2) % DRESS_OPTIONS.length]);
    setAcc(ACC_OPTIONS[(safeLevel + 1) % ACC_OPTIONS.length]);
    setShoe(SHOE_OPTIONS[(safeLevel + 2) % SHOE_OPTIONS.length]);
    setTab('hair');
    setFeedback('');
    stateRef.current.flash = 0;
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
      if (s.spin > 0) s.spin = Math.max(0, s.spin - 0.08);
      if (s.flash > 0) s.flash = Math.max(0, s.flash - 0.04);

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

      // Fondo escenario glam con focos de luz 3D
      const bg = ctx.createRadialGradient(vw / 2, vh * 0.35, 10, vw / 2, vh * 0.5, vh * 0.8);
      bg.addColorStop(0, '#fdf2f8');
      bg.addColorStop(0.45, '#db2777');
      bg.addColorStop(1, '#3b0764');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      // Haces de luz de pasarela en movimiento
      ctx.save();
      const sway = Math.sin(s.frame * 0.025) * 45;
      const beam = ctx.createLinearGradient(vw / 2 - 90 + sway, 0, vw / 2, vh);
      beam.addColorStop(0, 'rgba(255,255,255,0.28)');
      beam.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(vw * 0.25 + sway, 0);
      ctx.lineTo(vw * 0.35 + sway, 0);
      ctx.lineTo(vw * 0.65, vh);
      ctx.lineTo(vw * 0.35, vh);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const cx = vw / 2;
      const baseY = vh * 0.82;

      // Plataforma circular 3D
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 12, 106, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      const stageG = ctx.createLinearGradient(cx - 95, baseY - 12, cx + 95, baseY + 12);
      stageG.addColorStop(0, '#fbcfe8');
      stageG.addColorStop(0.5, '#ffffff');
      stageG.addColorStop(1, '#f472b6');
      ctx.fillStyle = stageG;
      ctx.beginPath();
      ctx.ellipse(cx, baseY, 96, 19, 0, 0, Math.PI * 2);
      ctx.fill();

      // Modelo 3D con sutil balanceo
      const scaleX = 1 - Math.sin(s.spin * Math.PI) * 0.14;
      const bob = Math.sin(s.frame * 0.05) * 3;
      ctx.save();
      ctx.translate(cx, baseY - 4 + bob);
      ctx.scale(scaleX, 1);

      // Piernas con sombreado
      const legG = ctx.createLinearGradient(-16, -65, 16, -12);
      legG.addColorStop(0, '#ffedd5');
      legG.addColorStop(1, '#fdba74');
      ctx.fillStyle = legG;
      ctx.fillRect(-16, -68, 12, 58);
      ctx.fillRect(4, -68, 12, 58);

      // Zapatos 3D con brillo
      [-12, 10].forEach((sx) => {
        const sg = ctx.createRadialGradient(sx - 2, -8, 1, sx, -5, 14);
        sg.addColorStop(0, s.shoe.light);
        sg.addColorStop(1, s.shoe.color);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.roundRect(sx - 10, -14, 22, 14, 6);
        ctx.fill();
      });

      // Cabello trasero voluminoso
      const hairBack = ctx.createRadialGradient(0, -196, 12, 0, -172, 56);
      hairBack.addColorStop(0, s.hair.light);
      hairBack.addColorStop(0.5, s.hair.color);
      hairBack.addColorStop(1, s.hair.dark);
      ctx.fillStyle = hairBack;
      ctx.beginPath();
      ctx.roundRect(-42, -214, 84, 92, 40);
      ctx.fill();

      // Vestido de gala 3D con pliegues y reflejo de seda
      const dg = ctx.createLinearGradient(-56, -140, 56, -24);
      dg.addColorStop(0, s.dress.light);
      dg.addColorStop(0.32, s.dress.color);
      dg.addColorStop(0.8, s.dress.dark);
      dg.addColorStop(1, s.dress.color);
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.moveTo(-20, -158);
      ctx.lineTo(20, -158);
      ctx.lineTo(62, -46);
      ctx.quadraticCurveTo(0, -28, -62, -46);
      ctx.closePath();
      ctx.fill();

      // Brillo de seda vertical
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(-8, -152);
      ctx.lineTo(4, -152);
      ctx.lineTo(20, -40);
      ctx.lineTo(-16, -40);
      ctx.closePath();
      ctx.fill();

      // Cinturón dorado
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.roundRect(-22, -128, 44, 8, 4);
      ctx.fill();

      // Cabeza y rostro 3D
      const faceG = ctx.createRadialGradient(-8, -192, 4, 0, -184, 34);
      faceG.addColorStop(0, '#fff7ed');
      faceG.addColorStop(0.7, '#fed7aa');
      faceG.addColorStop(1, '#fb923c');
      ctx.fillStyle = faceG;
      ctx.beginPath();
      ctx.arc(0, -186, 29, 0, Math.PI * 2);
      ctx.fill();

      // Flequillo brillante
      ctx.fillStyle = s.hair.color;
      ctx.beginPath();
      ctx.arc(0, -194, 30, Math.PI, 0);
      ctx.fill();

      // Ojos / lentes
      if (s.acc.id === 'glasses') {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(-20, -192, 17, 11, 4);
        ctx.roundRect(3, -192, 17, 11, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(-16, -190, 6, 3);
        ctx.fillRect(7, -190, 6, 3);
      } else {
        [-10, 10].forEach((ex) => {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(ex, -185, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex - 1.5, -186.5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Rubor y sonrisa
      ctx.fillStyle = 'rgba(244,63,94,0.35)';
      ctx.beginPath();
      ctx.ellipse(-15, -176, 5, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(15, -176, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -178, 7, 0.2, Math.PI - 0.2);
      ctx.stroke();

      // Accesorio superior
      ctx.font = '32px serif';
      ctx.textAlign = 'center';
      if (s.acc.id === 'crown') ctx.fillText('👑', 0, -220);
      if (s.acc.id === 'bow') ctx.fillText('🎀', 0, -216);
      if (s.acc.id === 'flower') ctx.fillText('🌸', 22, -206);

      ctx.restore();

      // Partículas destellos
      for (let i = s.sparkles.length - 1; i >= 0; i--) {
        const sp = s.sparkles[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life--;
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, sp.life / 35);
        ctx.beginPath();
        ctx.arc(sp.x * vw, sp.y * vh, sp.r, 0, Math.PI * 2);
        ctx.fill();
        if (sp.life <= 0) s.sparkles.splice(i, 1);
      }
      ctx.globalAlpha = 1;

      // Flash de cámara al ganar
      if (s.flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${s.flash})`;
        ctx.fillRect(0, 0, vw, vh);
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode]);

  const checkLook = useCallback(() => {
    let matches = 0;
    if (hair.id === goal.hair.id) matches++;
    if (dress.id === goal.dress.id) matches++;
    if (acc.id === goal.acc.id) matches++;
    if (shoe.id === goal.shoe.id) matches++;

    const needed = difficulty === 'easy' ? 2 : difficulty === 'normal' ? 3 : 4;
    if (matches >= needed) {
      stateRef.current.flash = 0.9;
      setMode('won');
      onSaveProgress?.({
        score: matches * 55 + level * 20,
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
          <h2 style={{ margin: 0, color: '#0f172a' }}>Estudio de Moda PRO</h2>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#db2777' }}>▶ Jugar Nivel {level}</button>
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
        <span style={{ color: '#f9a8d4' }}>Nv. {level} • Pasarela 3D</span>
        <button onClick={checkLook} style={{ ...exitBtn, backgroundColor: '#db2777', borderColor: '#f472b6' }}>📸 Foto</button>
      </div>

      <div style={{
        margin: '4px 8px',
        padding: '6px 10px',
        borderRadius: '10px',
        backgroundColor: 'rgba(255,255,255,0.1)',
        border: '1px solid rgba(244,114,182,0.5)',
        fontSize: '11px',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '8px',
      }}>
        <span>Pelo: <strong>{goal.hair.label}</strong></span>
        <span>Vestido: <strong>{goal.dress.label}</strong></span>
        <span>Extra: <strong>{goal.acc.label}</strong></span>
        <span>Zapatos: <strong>{goal.shoe.label}</strong></span>
      </div>

      {feedback && <div style={{ fontSize: '12px', color: '#fde047', fontWeight: 'bold', marginBottom: '4px' }}>{feedback}</div>}

      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
      </div>

      {mode === 'playing' && (
        <div style={{ padding: '6px 8px 12px', backgroundColor: '#0f172a' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', marginBottom: '6px' }}>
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
            {tab === 'hair' && HAIR_OPTIONS.map((o) => <button key={o.id} onClick={() => setHair(o)} style={optBtn(hair.id === o.id, o.color)}>{o.label}</button>)}
            {tab === 'dress' && DRESS_OPTIONS.map((o) => <button key={o.id} onClick={() => setDress(o)} style={optBtn(dress.id === o.id, o.color)}>{o.label}</button>)}
            {tab === 'acc' && ACC_OPTIONS.map((o) => <button key={o.id} onClick={() => setAcc(o)} style={optBtn(acc.id === o.id, '#db2777')}>{o.label}</button>)}
            {tab === 'shoe' && SHOE_OPTIONS.map((o) => <button key={o.id} onClick={() => setShoe(o)} style={optBtn(shoe.id === o.id, o.color)}>{o.label}</button>)}
          </div>
        </div>
      )}

      {mode === 'won' && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f9a8d4', margin: '0 0 8px' }}>
            ¡Portada de revista en Nivel {level}! 📸✨
          </p>
          {level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 22px' }}>Siguiente Nivel ({level + 1}) →</button>
          ) : (
            <button onClick={() => startGame(1)} style={{ ...primaryBtn, backgroundColor: '#db2777', padding: '12px 22px' }}>🔄 Jugar de nuevo</button>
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
