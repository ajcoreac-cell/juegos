import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 380;
const BIRD_X = 72;
const BIRD_R = 13;
const PIPE_W = 48;

const DIFF_CFG = {
  easy: { gravity: 0.34, jump: -6.4, speed: 2.3, gap: 130 },
  normal: { gravity: 0.42, jump: -7.1, speed: 2.9, gap: 112 },
  hard: { gravity: 0.50, jump: -7.8, speed: 3.5, gap: 96 },
};

export default function JumpBirdGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu'); // 'menu' | 'playing' | 'won' | 'gameover'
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

    const currentGap = Math.max(82, cfg.gap - Math.floor(level / 8) * 2);
    const currentSpeed = cfg.speed + Math.min(1.8, (level - 1) * 0.02);
    const spawnEvery = Math.max(68, Math.floor(195 / currentSpeed));

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;
      s.frame++;

      // Física del pájaro
      s.vy += cfg.gravity;
      s.birdY += s.vy;

      // Generar tuberías
      if (s.frame === 1 || s.frame % spawnEvery === 0) {
        const minTop = 45;
        const maxTop = H - currentGap - 55;
        const topH = Math.floor(Math.random() * (maxTop - minTop)) + minTop;
        s.pipes.push({ x: W, topH, scored: false });
      }

      // Actualizar tuberías y colisiones
      for (let i = s.pipes.length - 1; i >= 0; i--) {
        const p = s.pipes[i];
        p.x -= currentSpeed;

        // Colisión
        const hitX = BIRD_X + BIRD_R > p.x && BIRD_X - BIRD_R < p.x + PIPE_W;
        const hitY = s.birdY - BIRD_R < p.topH || s.birdY + BIRD_R > p.topH + currentGap;
        if (hitX && hitY) {
          finishGame('gameover', s.passed);
          return;
        }

        // Punto anotado
        if (!p.scored && p.x + PIPE_W < BIRD_X - BIRD_R) {
          p.scored = true;
          s.passed += 1;
          setPassed(s.passed);
          if (s.passed >= targetPipes) {
            finishGame('won', s.passed);
            return;
          }
        }

        if (p.x + PIPE_W < 0) s.pipes.splice(i, 1);
      }

      // Techo y suelo
      if (s.birdY - BIRD_R < 0 || s.birdY + BIRD_R > H) {
        finishGame('gameover', s.passed);
        return;
      }

      // Dibujo: cielo
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Tuberías
      s.pipes.forEach((p) => {
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(p.x, 0, PIPE_W, p.topH);
        ctx.fillRect(p.x, p.topH + currentGap, PIPE_W, H - (p.topH + currentGap));
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(p.x - 3, p.topH - 14, PIPE_W + 6, 14);
        ctx.fillRect(p.x - 3, p.topH + currentGap, PIPE_W + 6, 14);
      });

      // Pájaro
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(BIRD_X, s.birdY, BIRD_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Ojo y pico
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(BIRD_X + 5, s.birdY - 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(BIRD_X + BIRD_R - 2, s.birdY - 2);
      ctx.lineTo(BIRD_X + BIRD_R + 8, s.birdY + 2);
      ctx.lineTo(BIRD_X + BIRD_R - 2, s.birdY + 6);
      ctx.closePath();
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level, targetPipes, finishGame]);

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={cardStyle}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🐦</div>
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
          <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#f97316' }}>
            ▶ Jugar Nivel {level}
          </button>
          <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...cardStyle, padding: '12px', touchAction: 'none', userSelect: 'none' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '13px', fontWeight: 'bold' }}>
        <button onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level}</span>
        <span style={{ color: '#ea580c' }}>Meta: {passed}/{targetPipes}</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onPointerDown={flap}
        style={{ width: '100%', maxWidth: `${W}px`, borderRadius: '10px', border: '2px solid #0284c7', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && (
        <button
          onPointerDown={flap}
          style={{
            marginTop: '10px',
            width: '100%',
            maxWidth: `${W}px`,
            height: '82px',
            borderRadius: '16px',
            border: '2px dashed #fb923c',
            backgroundColor: '#ffedd5',
            color: '#c2410c',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: 'pointer',
            touchAction: 'manipulation'
          }}
        >
          ▲ TOCA PARA SALTAR ▲
        </button>
      )}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={{ marginTop: '12px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 10px' }}>
            {mode === 'won'
              ? `¡Nivel ${level} superado! Nivel ${Math.min(level + 1, 100)} desbloqueado`
              : `¡Chocaste! Esquivaste ${passed}/${targetPipes}`}
          </p>
          {mode === 'won' && level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '10px 20px' }}>
              Siguiente Nivel ({level + 1}) →
            </button>
          ) : (
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '10px 20px' }}>
              🔄 Reintentar
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const cardStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #bae6fd',
  borderRadius: '16px',
  padding: '20px',
  textAlign: 'center',
  boxShadow: '0 2px 8px rgba(2, 132, 199, 0.08)',
};
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer' };
