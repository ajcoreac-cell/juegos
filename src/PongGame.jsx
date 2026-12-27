import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 400;
const BALL_R = 7;
const PADDLE_H = 12;

const DIFF_CFG = {
  easy: { paddleW: 86, speed: 3.4, aiFactor: 0.055, targetPts: 3 },
  normal: { paddleW: 70, speed: 4.3, aiFactor: 0.085, targetPts: 5 },
  hard: { paddleW: 54, speed: 5.3, aiFactor: 0.13, targetPts: 7 },
};

export default function PongGame({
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
    p1X: (W - cfg.paddleW) / 2,
    p2X: (W - cfg.paddleW) / 2,
    ballX: W / 2,
    ballY: H / 2,
    dx: cfg.speed * 0.6,
    dy: cfg.speed,
    s1: 0,
    s2: 0,
    running: false,
  });

  const touch1Ref = useRef(null);
  const touch2Ref = useRef(null);

  const targetPts = cfg.targetPts + Math.floor((level - 1) / 20);

  const resetBall = (towardPlayer = 1, baseSpeed) => {
    const s = stateRef.current;
    s.ballX = W / 2;
    s.ballY = H / 2;
    const angle = (Math.random() - 0.5) * 0.9;
    s.dx = Math.sin(angle) * baseSpeed;
    s.dy = Math.cos(angle) * baseSpeed * towardPlayer;
  };

  const finishGame = useCallback(
    (status, text, finalScore1) => {
      stateRef.current.running = false;
      setWinnerText(text);
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: finalScore1 * 20 + level * 10,
        passedLevel: isWin && !isTwoPlayers ? level : null,
        starsEarned: isWin && !isTwoPlayers ? 3 : 0,
      });
    },
    [level, isTwoPlayers, onSaveProgress]
  );

  const startGame = (twoP, selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    const speed = cfg.speed + Math.min(2.4, (safeLevel - 1) * 0.035);

    stateRef.current = {
      p1X: (W - cfg.paddleW) / 2,
      p2X: (W - cfg.paddleW) / 2,
      ballX: W / 2,
      ballY: H / 2,
      dx: (Math.random() > 0.5 ? 1 : -1) * speed * 0.55,
      dy: speed,
      s1: 0,
      s2: 0,
      speed,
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

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;

      // IA para Jugador 2 si es modo 1J
      if (!isTwoPlayers) {
        const aiSpeed = cfg.aiFactor + Math.min(0.11, (level - 1) * 0.0018);
        const targetX = s.ballX - cfg.paddleW / 2;
        s.p2X += (targetX - s.p2X) * aiSpeed;
        s.p2X = Math.max(0, Math.min(W - cfg.paddleW, s.p2X));
      }

      // Movimiento bola
      s.ballX += s.dx;
      s.ballY += s.dy;

      // Rebote paredes laterales
      if (s.ballX - BALL_R < 0 || s.ballX + BALL_R > W) {
        s.dx = -s.dx;
        s.ballX = Math.max(BALL_R, Math.min(W - BALL_R, s.ballX));
      }

      // Paleta J1 (abajo)
      const p1Y = H - PADDLE_H - 10;
      if (
        s.dy > 0 &&
        s.ballY + BALL_R >= p1Y &&
        s.ballY - BALL_R <= p1Y + PADDLE_H &&
        s.ballX >= s.p1X - BALL_R &&
        s.ballX <= s.p1X + cfg.paddleW + BALL_R
      ) {
        const hit = (s.ballX - (s.p1X + cfg.paddleW / 2)) / (cfg.paddleW / 2);
        const spd = Math.hypot(s.dx, s.dy) * 1.03;
        const maxSpd = s.speed + 2.5;
        const finalSpd = Math.min(spd, maxSpd);
        const angle = hit * (Math.PI / 3);
        s.dx = finalSpd * Math.sin(angle);
        s.dy = -Math.abs(finalSpd * Math.cos(angle));
        s.ballY = p1Y - BALL_R;
      }

      // Paleta J2 / IA (arriba)
      const p2Y = 10;
      if (
        s.dy < 0 &&
        s.ballY - BALL_R <= p2Y + PADDLE_H &&
        s.ballY + BALL_R >= p2Y &&
        s.ballX >= s.p2X - BALL_R &&
        s.ballX <= s.p2X + cfg.paddleW + BALL_R
      ) {
        const hit = (s.ballX - (s.p2X + cfg.paddleW / 2)) / (cfg.paddleW / 2);
        const spd = Math.hypot(s.dx, s.dy) * 1.03;
        const maxSpd = s.speed + 2.5;
        const finalSpd = Math.min(spd, maxSpd);
        const angle = hit * (Math.PI / 3);
        s.dx = finalSpd * Math.sin(angle);
        s.dy = Math.abs(finalSpd * Math.cos(angle));
        s.ballY = p2Y + PADDLE_H + BALL_R;
      }

      // Punto para J2 (se pasó abajo)
      if (s.ballY - BALL_R > H) {
        s.s2 += 1;
        setScore2(s.s2);
        if (s.s2 >= targetPts) {
          finishGame(
            'gameover',
            isTwoPlayers ? '¡Gana Jugador 2!' : '¡Ganó la IA! Intenta de nuevo',
            s.s1
          );
          return;
        }
        resetBall(-1, s.speed);
      }

      // Punto para J1 (se pasó arriba)
      if (s.ballY + BALL_R < 0) {
        s.s1 += 1;
        setScore1(s.s1);
        if (s.s1 >= targetPts) {
          finishGame(
            'won',
            isTwoPlayers
              ? '¡Gana Jugador 1!'
              : `¡Nivel ${level} superado! Nivel ${Math.min(level + 1, 100)} desbloqueado`,
            s.s1
          );
          return;
        }
        resetBall(1, s.speed);
      }

      // Dibujo
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      // Línea central punteada
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Paleta J2 (morada)
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.roundRect(s.p2X, p2Y, cfg.paddleW, PADDLE_H, 6);
      ctx.fill();

      // Paleta J1 (verde)
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.roundRect(s.p1X, p1Y, cfg.paddleW, PADDLE_H, 6);
      ctx.fill();

      // Bola
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, BALL_R, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, isTwoPlayers, cfg.paddleW, cfg.aiFactor, level, targetPts, finishGame]);

  const moveP1Start = (e) => {
    const x = e.touches ? e.touches[0].clientX : e.clientX;
    touch1Ref.current = x;
  };
  const moveP1 = (e) => {
    if (touch1Ref.current === null) return;
    const x = e.touches ? e.touches[0].clientX : e.clientX;
    const dx = x - touch1Ref.current;
    touch1Ref.current = x;
    const s = stateRef.current;
    s.p1X = Math.max(0, Math.min(W - cfg.paddleW, s.p1X + dx * 1.3));
  };
  const moveP1End = () => { touch1Ref.current = null; };

  const moveP2Start = (e) => {
    const x = e.touches ? e.touches[0].clientX : e.clientX;
    touch2Ref.current = x;
  };
  const moveP2 = (e) => {
    if (touch2Ref.current === null) return;
    const x = e.touches ? e.touches[0].clientX : e.clientX;
    const dx = x - touch2Ref.current;
    touch2Ref.current = x;
    const s = stateRef.current;
    s.p2X = Math.max(0, Math.min(W - cfg.paddleW, s.p2X + dx * 1.3));
  };
  const moveP2End = () => { touch2Ref.current = null; };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={cardStyle}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🏓</div>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Pong Arcade</h2>
        <p style={{ margin: '4px 0 8px', fontSize: '13px', color: '#64748b' }}>
          Dificultad: <strong>{difficulty.toUpperCase()}</strong> • Récord: {stats.record}
        </p>
        <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#0284c7', fontWeight: 'bold' }}>
          🔓 Desbloqueados: {maxUnlocked} / 100
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '18px' }}>
          <button
            onClick={() => setLevel((l) => Math.max(1, l - 1))}
            disabled={level <= 1}
            style={{ ...levelBtnStyle, opacity: level <= 1 ? 0.4 : 1 }}
          >
            -
          </button>
          <span style={{ fontWeight: 'bold', fontSize: '16px', minWidth: '110px' }}>
            Nivel {level} / 100
          </span>
          <button
            onClick={() => setLevel((l) => Math.min(maxUnlocked, l + 1))}
            disabled={!canGoNext}
            style={{ ...levelBtnStyle, opacity: !canGoNext ? 0.4 : 1 }}
          >
            {canGoNext ? '+' : '🔒'}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button onClick={() => startGame(false, level)} style={{ ...primaryBtn, backgroundColor: '#0284c7' }}>
            ▶ Jugar vs IA (Nv. {level})
          </button>
          <button onClick={() => startGame(true, level)} style={{ ...primaryBtn, backgroundColor: '#7c3aed' }}>
            👥 Duelo (2 Jugadores)
          </button>
          <button onClick={onBack} style={backBtn}>
            ← Volver al catálogo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...cardStyle, padding: '12px', touchAction: 'none', userSelect: 'none' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '13px', fontWeight: 'bold' }}>
        <button onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>
          ← Salir
        </button>
        <span>Nv. {level} • Meta: {targetPts}</span>
        <span>
          <span style={{ color: '#16a34a' }}>{score1}</span> - <span style={{ color: '#9333ea' }}>{score2}</span>
        </span>
      </div>

      {/* Trackpad J2 arriba */}
      {isTwoPlayers && mode === 'playing' && (
        <div
          onTouchStart={moveP2Start}
          onTouchMove={moveP2}
          onTouchEnd={moveP2End}
          onMouseDown={moveP2Start}
          onMouseMove={moveP2}
          onMouseUp={moveP2End}
          onMouseLeave={moveP2End}
          style={{
            height: '68px',
            marginBottom: '8px',
            backgroundColor: '#f3e8ff',
            border: '2px dashed #c084fc',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#7e22ce',
            fontSize: '12px',
            fontWeight: 'bold',
            transform: 'rotate(180deg)',
            touchAction: 'none'
          }}
        >
          ◄  TRACKPAD J2  ►
        </div>
      )}

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: '100%', maxWidth: `${W}px`, borderRadius: '10px', border: '2px solid #0284c7', display: 'block', margin: '0 auto' }}
      />

      {/* Trackpad J1 abajo */}
      {mode === 'playing' && (
        <div
          onTouchStart={moveP1Start}
          onTouchMove={moveP1}
          onTouchEnd={moveP1End}
          onMouseDown={moveP1Start}
          onMouseMove={moveP1}
          onMouseUp={moveP1End}
          onMouseLeave={moveP1End}
          style={{
            height: '76px',
            marginTop: '8px',
            backgroundColor: '#dcfce7',
            border: '2px dashed #4ade80',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#15803d',
            fontSize: '12px',
            fontWeight: 'bold',
            touchAction: 'none'
          }}
        >
          ◄  {isTwoPlayers ? 'TRACKPAD J1' : 'DESLIZA PARA MOVER'}  ►
        </div>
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
const levelBtnStyle = {
  width: '40px',
  height: '40px',
  borderRadius: '10px',
  border: '1px solid #bae6fd',
  backgroundColor: '#f0f9ff',
  fontSize: '20px',
  fontWeight: 'bold',
  cursor: 'pointer',
};
const primaryBtn = {
  padding: '14px',
  borderRadius: '12px',
  border: 'none',
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: 'bold',
  cursor: 'pointer',
};
const backBtn = {
  padding: '12px',
  borderRadius: '12px',
  border: '1px solid #cbd5e1',
  backgroundColor: '#ffffff',
  color: '#475569',
  fontSize: '14px',
  fontWeight: 'bold',
  cursor: 'pointer',
};
const exitBtn = {
  border: '1px solid #cbd5e1',
  backgroundColor: '#f8fafc',
  borderRadius: '8px',
  padding: '6px 10px',
  cursor: 'pointer',
};
