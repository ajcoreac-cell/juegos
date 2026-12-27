import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 420;
const BIRD_X = 76;
const BIRD_R = 14;
const PIPE_W = 50;

const DIFF_CFG = {
  easy: { gravity: 0.34, jump: -6.5, speed: 2.3, gap: 136 },
  normal: { gravity: 0.42, jump: -7.2, speed: 2.9, gap: 118 },
  hard: { gravity: 0.50, jump: -7.8, speed: 3.5, gap: 102 },
};

export default function JumpBirdGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [passed, setPassed] = useState(0);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    birdY: H / 2,
    vy: 0,
    pipes: [],
    passed: 0,
    frame: 0,
    running: false,
  });

  const targetPipes = 5 + Math.floor(level * 0.6);

  const finishGame = useCallback(
    (status, finalPassed) => {
      stateRef.current.running = false;
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: finalPassed * 15 + (isWin ? level * 10 : 0),
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? 3 : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    stateRef.current = {
      birdY: H / 2,
      vy: 0,
      pipes: [],
      passed: 0,
      frame: 0,
      running: true,
    };
    setLevel(safeLevel);
    setPassed(0);
    setMode('playing');
  };

  const flap = () => {
    if (mode !== 'playing' || !stateRef.current.running) return;
    stateRef.current.vy = cfg.jump;
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const currentGap = Math.max(88, cfg.gap - Math.floor(level / 8) * 2);
    const currentSpeed = cfg.speed + Math.min(1.8, (level - 1) * 0.02);
    const spawnEvery = Math.max(70, Math.floor(200 / currentSpeed));

    const drawPipe3D = (px, py, pw, ph, isTop) => {
      const grad = ctx.createLinearGradient(px, py, px + pw, py);
      grad.addColorStop(0, '#14532d');
      grad.addColorStop(0.28, '#4ade80');
      grad.addColorStop(0.6, '#16a34a');
      grad.addColorStop(1, '#052e16');
      ctx.fillStyle = grad;
      ctx.fillRect(px, py, pw, ph);

      const capY = isTop ? py + ph - 16 : py;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(px - 4, capY, pw + 8, 16, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px - 3, capY + 1, pw + 6, 14);
    };

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;
      s.frame++;

      s.vy += cfg.gravity;
      s.birdY += s.vy;

      if (s.frame === 1 || s.frame % spawnEvery === 0) {
        const minTop = 50;
        const maxTop = H - currentGap - 65;
        const topH = Math.floor(Math.random() * (maxTop - minTop)) + minTop;
        s.pipes.push({ x: W + 10, topH, scored: false });
      }

      for (let i = s.pipes.length - 1; i >= 0; i--) {
        const p = s.pipes[i];
        p.x -= currentSpeed;

        const hitX = BIRD_X + BIRD_R - 2 > p.x && BIRD_X - BIRD_R + 2 < p.x + PIPE_W;
        const hitY = s.birdY - BIRD_R + 2 < p.topH || s.birdY + BIRD_R - 2 > p.topH + currentGap;
        if (hitX && hitY) {
          finishGame('gameover', s.passed);
          return;
        }

        if (!p.scored && p.x + PIPE_W < BIRD_X - BIRD_R) {
          p.scored = true;
          s.passed += 1;
          setPassed(s.passed);
          if (s.passed >= targetPipes) {
            finishGame('won', s.passed);
            return;
          }
        }

        if (p.x + PIPE_W < -20) s.pipes.splice(i, 1);
      }

      if (s.birdY - BIRD_R < 0 || s.birdY + BIRD_R > H) {
        finishGame('gameover', s.passed);
        return;
      }

      // Cielo con profundidad
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.55, '#38bdf8');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Sol suave
      const sun = ctx.createRadialGradient(260, 62, 5, 260, 62, 42);
      sun.addColorStop(0, 'rgba(254,249,195,0.95)');
      sun.addColorStop(1, 'rgba(254,249,195,0)');
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(260, 62, 42, 0, Math.PI * 2);
      ctx.fill();

      // Nubes parallax
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 3; i++) {
        const cx = W + 60 - ((s.frame * 0.45 + i * 135) % (W + 120));
        const cy = 65 + (i % 2) * 38;
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.arc(cx + 14, cy - 4, 17, 0, Math.PI * 2);
        ctx.arc(cx + 28, cy + 2, 13, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tuberías 3D
      s.pipes.forEach((p) => {
        drawPipe3D(p.x, 0, PIPE_W, p.topH, true);
        drawPipe3D(p.x, p.topH + currentGap, PIPE_W, H - (p.topH + currentGap), false);
      });

      // Pájaro 3D con volumen, ala y pico
      ctx.save();
      ctx.translate(BIRD_X, s.birdY);
      ctx.rotate(Math.max(-0.45, Math.min(0.65, s.vy * 0.06)));

      const birdGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, BIRD_R);
      birdGrad.addColorStop(0, '#fef9c3');
      birdGrad.addColorStop(0.55, '#facc15');
      birdGrad.addColorStop(1, '#ca8a04');
      ctx.fillStyle = birdGrad;
      ctx.beginPath();
      ctx.arc(0, 0, BIRD_R, 0, Math.PI * 2);
      ctx.fill();

      // Ala animada
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-4, 2 + Math.sin(s.frame * 0.4) * 3, 7, 4.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Ojo
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(5, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(6.5, -4, 2, 0, Math.PI * 2);
      ctx.fill();

      // Pico
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(BIRD_R - 2, -2);
      ctx.lineTo(BIRD_R + 9, 2);
      ctx.lineTo(BIRD_R - 2, 6);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level, targetPipes, finishGame]);

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🐦</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Jump Bird</h2>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#f97316' }}>▶ Jugar Nivel {level}</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div onPointerDown={flap} style={playScreenStyle}>
      <div style={hudStyle}>
        <button onPointerDown={(e) => e.stopPropagation()} onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level}</span>
        <span style={{ color: '#fb923c' }}>Meta: {passed}/{targetPipes}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #38bdf8', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && <p style={hintStyle}>Toca en cualquier parte para saltar</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div onPointerDown={(e) => e.stopPropagation()} style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Chocaste! Esquivaste ${passed}/${targetPipes}`}
          </p>
          {mode === 'won' && level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 22px' }}>Siguiente Nivel ({level + 1}) →</button>
          ) : (
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '12px 22px' }}>🔄 Reintentar</button>
          )}
        </div>
      )}
    </div>
  );
}

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.35)' };
const playScreenStyle = { flex: 1, width: '100%', minHeight: '100dvh', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '12px 8px 16px', backgroundColor: '#0f172a', color: '#f8fafc', touchAction: 'none', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', gap: '8px' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '0 6px' };
const hintStyle = { fontSize: '12px', color: '#94a3b8', margin: 0 };
const overlayStyle = { padding: '6px 0' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
