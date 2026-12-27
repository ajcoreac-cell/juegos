import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 440;

const DIFF_CFG = {
  easy: { speed: 1.5, duration: 22, r: 34 },
  normal: { speed: 2.3, duration: 18, r: 28 },
  hard: { speed: 3.3, duration: 15, r: 24 },
};

export default function ArcheryGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [isTwoPlayers, setIsTwoPlayers] = useState(false);
  const [turn, setTurn] = useState(1);
  const [level, setLevel] = useState(maxUnlocked);
  const [timeLeft, setTimeLeft] = useState(cfg.duration);
  const [score1, setScore1] = useState(0);
  const [score2, setScore2] = useState(0);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    targets: [],
    popups: [],
    running: false,
  });

  const targetScore = 90 + level * 15;

  const finishSingle = useCallback(
    (finalScore) => {
      stateRef.current.running = false;
      const isWin = finalScore >= targetScore;
      setMode(isWin ? 'won' : 'gameover');
      onSaveProgress?.({
        score: finalScore,
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? 3 : 0,
      });
    },
    [level, targetScore, onSaveProgress]
  );

  const spawnTargets = useCallback((lvl) => {
    const count = Math.min(4, 2 + Math.floor(lvl / 10));
    const list = [];
    for (let i = 0; i < count; i++) {
      const spd = (cfg.speed + Math.min(1.8, lvl * 0.02)) * (Math.random() > 0.5 ? 1 : -1);
      list.push({
        x: cfg.r + Math.random() * (W - cfg.r * 2),
        y: 80 + i * 90 + (Math.random() - 0.5) * 20,
        vx: spd,
        r: cfg.r,
      });
    }
    return list;
  }, [cfg.r, cfg.speed]);

  const startGame = (twoP, selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    stateRef.current = {
      targets: spawnTargets(safeLevel),
      popups: [],
      running: true,
    };
    setIsTwoPlayers(twoP);
    setTurn(1);
    setLevel(safeLevel);
    setScore1(0);
    setScore2(0);
    setTimeLeft(twoP ? 15 : cfg.duration);
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (isTwoPlayers && turn === 1) {
            setTurn(2);
            return 15;
          }
          if (isTwoPlayers && turn === 2) {
            stateRef.current.running = false;
            setMode('won');
            return 0;
          }
          finishSingle(score1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mode, isTwoPlayers, turn, score1, finishSingle]);

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;

      s.targets.forEach((t) => {
        t.x += t.vx;
        if (t.x < t.r || t.x > W - t.r) t.vx = -t.vx;
      });

      for (let i = s.popups.length - 1; i >= 0; i--) {
        s.popups[i].y -= 1.2;
        s.popups[i].life -= 1;
        if (s.popups[i].life <= 0) s.popups.splice(i, 1);
      }

      // Fondo campo de tiro
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0c4a6e');
      bg.addColorStop(0.5, '#0369a1');
      bg.addColorStop(1, '#14532d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Dianas 3D con anillos y sombra
      s.targets.forEach((t) => {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.arc(t.x + 3, t.y + 5, t.r, 0, Math.PI * 2);
        ctx.fill();

        const rings = [
          { scale: 1.0, color: '#ef4444' },
          { scale: 0.72, color: '#f8fafc' },
          { scale: 0.45, color: '#ef4444' },
          { scale: 0.22, color: '#facc15' },
        ];
        rings.forEach((ring) => {
          ctx.fillStyle = ring.color;
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r * ring.scale, 0, Math.PI * 2);
          ctx.fill();
        });
      });

      // Textos flotantes de puntos
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      s.popups.forEach((p) => {
        ctx.fillStyle = `rgba(254, 240, 138, ${p.life / 30})`;
        ctx.fillText(`+${p.pts}`, p.x, p.y);
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode]);

  const handleShoot = (e) => {
    if (mode !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    const tx = ((t.clientX - rect.left) / rect.width) * W;
    const ty = ((t.clientY - rect.top) / rect.height) * H;
    const s = stateRef.current;

    for (let i = 0; i < s.targets.length; i++) {
      const target = s.targets[i];
      const dist = Math.hypot(tx - target.x, ty - target.y);
      if (dist <= target.r) {
        const pts = dist <= target.r * 0.3 ? 30 : dist <= target.r * 0.65 ? 15 : 5;
        s.popups.push({ x: target.x, y: target.y - target.r, pts, life: 30 });
        // Reposicionar la diana
        target.x = target.r + Math.random() * (W - target.r * 2);
        if (turn === 1) {
          setScore1((prev) => {
            const next = prev + pts;
            if (!isTwoPlayers && next >= targetScore) {
              setTimeout(() => finishSingle(next), 40);
            }
            return next;
          });
        } else {
          setScore2((prev) => prev + pts);
        }
        break;
      }
    }
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🎯</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Tiro al Blanco</h2>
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
            <button onClick={() => startGame(false, level)} style={{ ...primaryBtn, backgroundColor: '#ef4444' }}>▶ Jugar Nivel {level} (1J)</button>
            <button onClick={() => startGame(true, level)} style={{ ...primaryBtn, backgroundColor: '#7c3aed' }}>👥 Duelo por turnos (2J)</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={playScreenStyle}>
      <div style={hudStyle}>
        <button onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span>{isTwoPlayers ? `Turno J${turn}` : `Nv. ${level}`} • ⏱ {timeLeft}s</span>
        {isTwoPlayers ? (
          <span><span style={{ color: '#4ade80' }}>J1:{score1}</span> | <span style={{ color: '#c084fc' }}>J2:{score2}</span></span>
        ) : (
          <span style={{ color: '#facc15' }}>{score1}/{targetScore} pts</span>
        )}
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onPointerDown={handleShoot}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #ef4444', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'manipulation' }}
      />

      {mode === 'playing' && <p style={hintStyle}>Toca el centro amarillo para +30 pts</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {isTwoPlayers
              ? score1 > score2
                ? `¡Gana J1 (${score1} vs ${score2})!`
                : score2 > score1
                ? `¡Gana J2 (${score2} vs ${score1})!`
                : `¡Empate (${score1} - ${score2})!`
              : mode === 'won'
              ? `¡Nivel ${level} superado!`
              : `¡Tiempo agotado! Lograste ${score1}/${targetScore} pts`}
          </p>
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
const playScreenStyle = { flex: 1, width: '100%', minHeight: '100dvh', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '12px 8px 16px', backgroundColor: '#0f172a', color: '#f8fafc', touchAction: 'manipulation', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', gap: '8px' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '0 6px' };
const hintStyle = { fontSize: '12px', color: '#94a3b8', margin: 0 };
const overlayStyle = { padding: '6px 0' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
