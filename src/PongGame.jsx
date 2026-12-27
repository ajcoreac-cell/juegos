import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 440;
const BALL_R = 8;
const PADDLE_H = 14;

const DIFF_CFG = {
  easy: { paddleW: 86, speed: 3.5, aiFactor: 0.055, targetPts: 3 },
  normal: { paddleW: 70, speed: 4.4, aiFactor: 0.085, targetPts: 5 },
  hard: { paddleW: 54, speed: 5.4, aiFactor: 0.13, targetPts: 7 },
};

export default function PongGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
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

      if (!isTwoPlayers) {
        const aiSpeed = cfg.aiFactor + Math.min(0.11, (level - 1) * 0.0018);
        const targetX = s.ballX - cfg.paddleW / 2;
        s.p2X += (targetX - s.p2X) * aiSpeed;
        s.p2X = Math.max(0, Math.min(W - cfg.paddleW, s.p2X));
      }

      s.ballX += s.dx;
      s.ballY += s.dy;

      if (s.ballX - BALL_R < 0 || s.ballX + BALL_R > W) {
        s.dx = -s.dx;
        s.ballX = Math.max(BALL_R, Math.min(W - BALL_R, s.ballX));
      }

      const p1Y = H - PADDLE_H - 14;
      if (s.dy > 0 && s.ballY + BALL_R >= p1Y && s.ballY - BALL_R <= p1Y + PADDLE_H && s.ballX >= s.p1X - BALL_R && s.ballX <= s.p1X + cfg.paddleW + BALL_R) {
        const hit = (s.ballX - (s.p1X + cfg.paddleW / 2)) / (cfg.paddleW / 2);
        const finalSpd = Math.min(Math.hypot(s.dx, s.dy) * 1.03, s.speed + 2.5);
        const angle = hit * (Math.PI / 3);
        s.dx = finalSpd * Math.sin(angle);
        s.dy = -Math.abs(finalSpd * Math.cos(angle));
        s.ballY = p1Y - BALL_R;
      }

      const p2Y = 14;
      if (s.dy < 0 && s.ballY - BALL_R <= p2Y + PADDLE_H && s.ballY + BALL_R >= p2Y && s.ballX >= s.p2X - BALL_R && s.ballX <= s.p2X + cfg.paddleW + BALL_R) {
        const hit = (s.ballX - (s.p2X + cfg.paddleW / 2)) / (cfg.paddleW / 2);
        const finalSpd = Math.min(Math.hypot(s.dx, s.dy) * 1.03, s.speed + 2.5);
        const angle = hit * (Math.PI / 3);
        s.dx = finalSpd * Math.sin(angle);
        s.dy = Math.abs(finalSpd * Math.cos(angle));
        s.ballY = p2Y + PADDLE_H + BALL_R;
      }

      if (s.ballY - BALL_R > H) {
        s.s2 += 1;
        setScore2(s.s2);
        if (s.s2 >= targetPts) {
          finishGame('gameover', isTwoPlayers ? '¡Gana Jugador 2!' : '¡Ganó la IA!', s.s1);
          return;
        }
        resetBall(-1, s.speed);
      }

      if (s.ballY + BALL_R < 0) {
        s.s1 += 1;
        setScore1(s.s1);
        if (s.s1 >= targetPts) {
          finishGame('won', isTwoPlayers ? '¡Gana Jugador 1!' : `¡Nivel ${level} superado!`, s.s1);
          return;
        }
        resetBall(1, s.speed);
      }

      // Mesa 3D con profundidad
      const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, H * 0.7);
      bg.addColorStop(0, '#1e293b');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Línea central brillante
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(56,189,248,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Paleta J2 (Morada 3D)
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(s.p2X + 2, p2Y + 4, cfg.paddleW, PADDLE_H, 7);
      ctx.fill();
      const g2 = ctx.createLinearGradient(s.p2X, p2Y, s.p2X, p2Y + PADDLE_H);
      g2.addColorStop(0, '#e9d5ff');
      g2.addColorStop(0.5, '#a855f7');
      g2.addColorStop(1, '#581c87');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.roundRect(s.p2X, p2Y, cfg.paddleW, PADDLE_H, 7);
      ctx.fill();

      // Paleta J1 (Verde 3D)
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(s.p1X + 2, p1Y + 4, cfg.paddleW, PADDLE_H, 7);
      ctx.fill();
      const g1 = ctx.createLinearGradient(s.p1X, p1Y, s.p1X, p1Y + PADDLE_H);
      g1.addColorStop(0, '#bbf7d0');
      g1.addColorStop(0.5, '#22c55e');
      g1.addColorStop(1, '#14532d');
      ctx.fillStyle = g1;
      ctx.beginPath();
      ctx.roundRect(s.p1X, p1Y, cfg.paddleW, PADDLE_H, 7);
      ctx.fill();

      // Bola 3D con brillo neón
      ctx.fillStyle = 'rgba(56,189,248,0.28)';
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, BALL_R + 5, 0, Math.PI * 2);
      ctx.fill();

      const bgBall = ctx.createRadialGradient(s.ballX - 2.5, s.ballY - 2.5, 1, s.ballX, s.ballY, BALL_R);
      bgBall.addColorStop(0, '#ffffff');
      bgBall.addColorStop(0.6, '#bae6fd');
      bgBall.addColorStop(1, '#0284c7');
      ctx.fillStyle = bgBall;
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, BALL_R, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, isTwoPlayers, cfg.paddleW, cfg.aiFactor, level, targetPts, finishGame]);

  const handleTouch = (e) => {
    if (mode !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = W / rect.width;
    const midY = rect.top + rect.height / 2;
    const s = stateRef.current;

    for (let i = 0; i < e.touches.length; i++) {
      const t = e.touches[i];
      const clampedX = Math.max(0, Math.min(W - cfg.paddleW, (t.clientX - rect.left) * scaleX - cfg.paddleW / 2));
      if (isTwoPlayers && t.clientY < midY) s.p2X = clampedX;
      else s.p1X = clampedX;
    }
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🏓</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Pong Arcade</h2>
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
            <button onClick={() => startGame(false, level)} style={{ ...primaryBtn, backgroundColor: '#0284c7' }}>▶ Jugar vs IA (Nv. {level})</button>
            <button onClick={() => startGame(true, level)} style={{ ...primaryBtn, backgroundColor: '#7c3aed' }}>👥 Duelo (2 Jugadores)</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div onTouchStart={handleTouch} onTouchMove={handleTouch} style={playScreenStyle}>
      <div style={hudStyle}>
        <button onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>Nv. {level} • Meta: {targetPts}</span>
        <span>
          <span style={{ color: '#4ade80' }}>{score1}</span> - <span style={{ color: '#c084fc' }}>{score2}</span>
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #38bdf8', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && (
        <p style={hintStyle}>{isTwoPlayers ? 'Cada jugador mueve su paleta en su mitad' : 'Desliza en cualquier parte para mover la paleta'}</p>
      )}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>{winnerText}</p>
          {mode === 'won' && !isTwoPlayers && level < 100 ? (
            <button onClick={() => startGame(false, level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 22px' }}>Siguiente Nivel ({level + 1}) →</button>
          ) : (
            <button onClick={() => startGame(isTwoPlayers, level)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '12px 22px' }}>🔄 Reintentar</button>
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
