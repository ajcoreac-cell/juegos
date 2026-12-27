import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 440;
const PUCK_R = 11;
const MALLET_R = 22;
const GOAL_W = 110;

const DIFF_CFG = {
  easy: { aiSpeed: 2.6, maxPuck: 6.5, targetPts: 3 },
  normal: { aiSpeed: 3.8, maxPuck: 8.2, targetPts: 5 },
  hard: { aiSpeed: 5.2, maxPuck: 10.0, targetPts: 7 },
};

export default function AirHockeyGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu'); // 'menu' | 'playing' | 'won' | 'gameover'
  const [isTwoPlayers, setIsTwoPlayers] = useState(false);
  const [level, setLevel] = useState(maxUnlocked);
  const [score1, setScore1] = useState(0);
  const [score2, setScore2] = useState(0);
  const [winnerText, setWinnerText] = useState('');

  const canvasRef = useRef(null);
  const stateRef = useRef({
    p1x: W / 2, p1y: H - 60,
    p2x: W / 2, p2y: 60,
    px: W / 2, py: H / 2,
    pvx: 0, pvy: 0,
    s1: 0, s2: 0,
    running: false,
  });

  const targetPts = cfg.targetPts + Math.floor((level - 1) / 25);

  const resetPuck = (towardY = 1) => {
    const s = stateRef.current;
    s.px = W / 2;
    s.py = H / 2;
    s.pvx = (Math.random() - 0.5) * 3;
    s.pvy = towardY * 3.2;
  };

  const finishGame = useCallback(
    (status, text, finalScore1) => {
      stateRef.current.running = false;
      setWinnerText(text);
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: finalScore1 * 25 + level * 10,
        passedLevel: isWin && !isTwoPlayers ? level : null,
        starsEarned: isWin && !isTwoPlayers ? 3 : 0,
      });
    },
    [level, isTwoPlayers, onSaveProgress]
  );

  const startGame = (twoP, selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    stateRef.current = {
      p1x: W / 2, p1y: H - 60,
      p2x: W / 2, p2y: 60,
      px: W / 2, py: H / 2,
      pvx: (Math.random() - 0.5) * 3,
      pvy: 3.4,
      s1: 0, s2: 0,
      running: true,
    };
    setIsTwoPlayers(twoP);
    setLevel(safeLevel);
    setScore1(0);
    setScore2(0);
    setWinnerText('');
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const collideMallet = (mx, my) => {
      const s = stateRef.current;
      const dx = s.px - mx;
      const dy = s.py - my;
      const dist = Math.hypot(dx, dy);
      const minDist = PUCK_R + MALLET_R;
      if (dist < minDist && dist > 0) {
        const nx = dx / dist;
        const ny = dy / dist;
        s.px = mx + nx * minDist;
        s.py = my + ny * minDist;
        const power = Math.min(cfg.maxPuck + level * 0.03, Math.hypot(s.pvx, s.pvy) + 2.2);
        s.pvx = nx * power;
        s.pvy = ny * power;
      }
    };

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;

      // Movimiento disco con fricción ligera
      s.px += s.pvx;
      s.py += s.pvy;
      s.pvx *= 0.996;
      s.pvy *= 0.996;

      // IA para J2 (solo modo 1J)
      if (!isTwoPlayers) {
        const aiSpd = cfg.aiSpeed + Math.min(2.6, (level - 1) * 0.035);
        const targetX = s.py < H / 2 ? s.px : W / 2;
        const targetY = s.py < H / 2 ? Math.min(H / 2 - MALLET_R - 8, Math.max(40, s.py - 18)) : 65;
        if (s.p2x < targetX - 4) s.p2x += aiSpd;
        if (s.p2x > targetX + 4) s.p2x -= aiSpd;
        if (s.p2y < targetY - 4) s.p2y += aiSpd * 0.7;
        if (s.p2y > targetY + 4) s.p2y -= aiSpd * 0.7;
        s.p2x = Math.max(MALLET_R, Math.min(W - MALLET_R, s.p2x));
      }

      // Colisión paredes laterales
      if (s.px - PUCK_R < 0) { s.px = PUCK_R; s.pvx = Math.abs(s.pvx); }
      if (s.px + PUCK_R > W) { s.px = W - PUCK_R; s.pvx = -Math.abs(s.pvx); }

      // Porterías
      const inGoalX = s.px > (W - GOAL_W) / 2 && s.px < (W + GOAL_W) / 2;

      if (s.py - PUCK_R < 0) {
        if (inGoalX) {
          s.s1 += 1;
          setScore1(s.s1);
          if (s.s1 >= targetPts) {
            finishGame(
              'won',
              isTwoPlayers
                ? '¡Gana Jugador 1 (Azul)!'
                : `¡Nivel ${level} superado! Nivel ${Math.min(level + 1, 100)} desbloqueado`,
              s.s1
            );
            return;
          }
          resetPuck(1);
        } else {
          s.py = PUCK_R;
          s.pvy = Math.abs(s.pvy);
        }
      }

      if (s.py + PUCK_R > H) {
        if (inGoalX) {
          s.s2 += 1;
          setScore2(s.s2);
          if (s.s2 >= targetPts) {
            finishGame(
              'gameover',
              isTwoPlayers ? '¡Gana Jugador 2 (Rojo)!' : '¡Ganó la IA! Intenta de nuevo',
              s.s1
            );
            return;
          }
          resetPuck(-1);
        } else {
          s.py = H - PUCK_R;
          s.pvy = -Math.abs(s.pvy);
        }
      }

      collideMallet(s.p1x, s.p1y);
      collideMallet(s.p2x, s.p2y);

      // Dibujo mesa
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      // Línea central y círculo
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 42, 0, Math.PI * 2);
      ctx.stroke();

      // Porterías
      ctx.fillStyle = '#ef4444';
      ctx.fillRect((W - GOAL_W) / 2, 0, GOAL_W, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect((W - GOAL_W) / 2, H - 8, GOAL_W, 8);

      // Mazo J2 (Rojo)
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(s.p2x, s.p2y, MALLET_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Mazo J1 (Azul)
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(s.p1x, s.p1y, MALLET_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Disco
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(s.px, s.py, PUCK_R, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, isTwoPlayers, cfg, level, targetPts, finishGame]);

  // Control multitouch directo sobre la mesa
  const handleTouch = (e) => {
    if (mode !== 'playing') return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const s = stateRef.current;

    for (let i = 0; i < e.touches.length; i++) {
      const t = e.touches[i];
      const tx = (t.clientX - rect.left) * scaleX;
      const ty = (t.clientY - rect.top) * scaleY;

      if (ty > H / 2) {
        s.p1x = Math.max(MALLET_R, Math.min(W - MALLET_R, tx));
        s.p1y = Math.max(H / 2 + MALLET_R, Math.min(H - MALLET_R, ty));
      } else if (isTwoPlayers) {
        s.p2x = Math.max(MALLET_R, Math.min(W - MALLET_R, tx));
        s.p2y = Math.max(MALLET_R, Math.min(H / 2 - MALLET_R, ty));
      }
    }
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={cardStyle}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🏒</div>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Air Hockey</h2>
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
          <button onClick={() => startGame(false, level)} style={{ ...primaryBtn, backgroundColor: '#0284c7' }}>
            ▶ Jugar vs IA (Nv. {level})
          </button>
          <button onClick={() => startGame(true, level)} style={{ ...primaryBtn, backgroundColor: '#ef4444' }}>
            👥 Duelo (2 Jugadores)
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
        <span>Nv. {level} • Meta: {targetPts}</span>
        <span>
          <span style={{ color: '#0284c7' }}>{score1}</span> - <span style={{ color: '#ef4444' }}>{score2}</span>
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onTouchStart={handleTouch}
        onTouchMove={handleTouch}
        style={{ width: '100%', maxWidth: `${W}px`, borderRadius: '12px', border: '3px solid #38bdf8', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && (
        <p style={{ fontSize: '11px', color: '#64748b', margin: '8px 0 0' }}>
          {isTwoPlayers ? 'Cada jugador mueve su mazo con el dedo en su mitad' : 'Arrastra el mazo azul con el dedo'}
        </p>
      )}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={{ marginTop: '12px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 10px' }}>{winnerText}</p>
          {mode === 'won' && !isTwoPlayers && level < 100 ? (
            <button onClick={() => startGame(false, level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '10px 20px' }}>
              Siguiente Nivel ({level + 1}) →
            </button>
          ) : (
            <button onClick={() => startGame(isTwoPlayers, level)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '10px 20px' }}>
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
