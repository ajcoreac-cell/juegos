import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 440;
const TANK_R = 16;

const DIFF_CFG = {
  easy: { enemySpeed: 1.5, fireEvery: 75, lives: 4 },
  normal: { enemySpeed: 2.2, fireEvery: 52, lives: 3 },
  hard: { enemySpeed: 3.0, fireEvery: 36, lives: 2 },
};

const createWalls = (level) => {
  const walls = [];
  if (level % 2 === 1) {
    walls.push({ x: 60, y: H / 2 - 12, w: 68, h: 24 });
    walls.push({ x: W - 128, y: H / 2 - 12, w: 68, h: 24 });
  } else {
    walls.push({ x: W / 2 - 48, y: H / 2 - 12, w: 96, h: 24 });
    walls.push({ x: 38, y: 120, w: 50, h: 18 });
    walls.push({ x: W - 88, y: H - 138, w: 50, h: 18 });
  }
  return walls;
};

export default function TankBattleGame({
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
  const [hp1, setHp1] = useState(cfg.lives);
  const [hp2, setHp2] = useState(3);
  const [winnerText, setWinnerText] = useState('');

  const canvasRef = useRef(null);
  const stateRef = useRef({
    t1x: W / 2, t1y: H - 56,
    t2x: W / 2, t2y: 56,
    bullets: [],
    walls: [],
    hp1: cfg.lives,
    hp2: 3,
    frame: 0,
    aiDir: 1,
    running: false,
  });

  const finishGame = useCallback(
    (status, text, finalHp1) => {
      stateRef.current.running = false;
      setWinnerText(text);
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: isWin ? level * 30 + finalHp1 * 20 : 0,
        passedLevel: isWin && !isTwoPlayers ? level : null,
        starsEarned: isWin && !isTwoPlayers ? Math.max(1, Math.min(3, finalHp1)) : 0,
      });
    },
    [level, isTwoPlayers, onSaveProgress]
  );

  const startGame = (twoP, selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    const enemyHp = twoP ? 5 : Math.min(8, 2 + Math.floor(safeLevel / 4));
    stateRef.current = {
      t1x: W / 2, t1y: H - 56,
      t2x: W / 2, t2y: 56,
      bullets: [],
      walls: createWalls(safeLevel),
      hp1: twoP ? 5 : cfg.lives,
      hp2: enemyHp,
      frame: 0,
      aiDir: 1,
      running: true,
    };
    setIsTwoPlayers(twoP);
    setLevel(safeLevel);
    setHp1(twoP ? 5 : cfg.lives);
    setHp2(enemyHp);
    setWinnerText('');
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const drawTank3D = (x, y, dirY, light, mid, dark) => {
      ctx.save();
      ctx.translate(x, y);

      // Sombra
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(-16, -12, 34, 32, 6);
      ctx.fill();

      // Orugas
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-17, -14, 7, 28);
      ctx.fillRect(10, -14, 7, 28);

      // Cuerpo 3D
      const bodyGrad = ctx.createLinearGradient(-12, -12, 12, 12);
      bodyGrad.addColorStop(0, light);
      bodyGrad.addColorStop(0.55, mid);
      bodyGrad.addColorStop(1, dark);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(-12, -12, 24, 24, 5);
      ctx.fill();

      // Cañón
      ctx.fillStyle = dark;
      ctx.fillRect(-3.5, dirY < 0 ? -24 : 0, 7, 24);

      // Torreta redonda
      const turGrad = ctx.createRadialGradient(-3, -3, 1, 0, 0, 8);
      turGrad.addColorStop(0, '#ffffff');
      turGrad.addColorStop(0.4, light);
      turGrad.addColorStop(1, dark);
      ctx.fillStyle = turGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;
      s.frame++;

      // IA del tanque 2 en modo 1J
      if (!isTwoPlayers) {
        const spd = cfg.enemySpeed + Math.min(1.6, level * 0.02);
        s.t2x += s.aiDir * spd;
        if (s.t2x < 28 || s.t2x > W - 28 || Math.random() < 0.015) s.aiDir = -s.aiDir;
      }

      // Auto-disparo de ambos tanques
      if (s.frame % 38 === 0) {
        s.bullets.push({ x: s.t1x, y: s.t1y - 24, vy: -6.2, owner: 1 });
      }
      const enemyFire = isTwoPlayers ? 38 : Math.max(22, cfg.fireEvery - Math.floor(level / 5));
      if (s.frame % enemyFire === 0) {
        s.bullets.push({ x: s.t2x, y: s.t2y + 24, vy: 5.8, owner: 2 });
      }

      // Mover balas y colisiones
      for (let i = s.bullets.length - 1; i >= 0; i--) {
        const b = s.bullets[i];
        b.y += b.vy;

        if (b.y < -10 || b.y > H + 10) {
          s.bullets.splice(i, 1);
          continue;
        }

        // Choque con muros
        const hitWall = s.walls.some(
          (w) => b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h
        );
        if (hitWall) {
          s.bullets.splice(i, 1);
          continue;
        }

        // Impacto en J2
        if (b.owner === 1 && Math.hypot(b.x - s.t2x, b.y - s.t2y) < TANK_R + 3) {
          s.bullets.splice(i, 1);
          s.hp2 -= 1;
          setHp2(s.hp2);
          if (s.hp2 <= 0) {
            finishGame('won', isTwoPlayers ? '¡Gana J1 (Verde)!' : `¡Nivel ${level} superado!`, s.hp1);
            return;
          }
          continue;
        }

        // Impacto en J1
        if (b.owner === 2 && Math.hypot(b.x - s.t1x, b.y - s.t1y) < TANK_R + 3) {
          s.bullets.splice(i, 1);
          s.hp1 -= 1;
          setHp1(s.hp1);
          if (s.hp1 <= 0) {
            finishGame('gameover', isTwoPlayers ? '¡Gana J2 (Rojo)!' : '¡Tanque destruido!', 0);
            return;
          }
        }
      }

      // Fondo campo de batalla
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#1e293b');
      bg.addColorStop(0.5, '#334155');
      bg.addColorStop(1, '#1e293b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Muros 3D de concreto
      s.walls.forEach((w) => {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.roundRect(w.x + 3, w.y + 5, w.w, w.h, 5);
        ctx.fill();

        const wg = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
        wg.addColorStop(0, '#cbd5e1');
        wg.addColorStop(0.5, '#64748b');
        wg.addColorStop(1, '#1e293b');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.roundRect(w.x, w.y, w.w, w.h, 5);
        ctx.fill();
      });

      // Tanques 3D
      drawTank3D(s.t2x, s.t2y, 1, '#fca5a5', '#ef4444', '#7f1d1d');
      drawTank3D(s.t1x, s.t1y, -1, '#86efac', '#22c55e', '#14532d');

      // Proyectiles brillantes
      s.bullets.forEach((b) => {
        ctx.fillStyle = b.owner === 1 ? '#fef08a' : '#fca5a5';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, isTwoPlayers, cfg, level, finishGame]);

  const handleTouch = (e) => {
    if (mode !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = W / rect.width;
    const midY = rect.top + rect.height / 2;
    const s = stateRef.current;

    for (let i = 0; i < e.touches.length; i++) {
      const t = e.touches[i];
      const tx = Math.max(24, Math.min(W - 24, (t.clientX - rect.left) * scaleX));
      if (isTwoPlayers && t.clientY < midY) s.t2x = tx;
      else s.t1x = tx;
    }
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🛡️</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Tank Battle</h2>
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
            <button onClick={() => startGame(false, level)} style={{ ...primaryBtn, backgroundColor: '#16a34a' }}>▶ Jugar vs IA (Nv. {level})</button>
            <button onClick={() => startGame(true, level)} style={{ ...primaryBtn, backgroundColor: '#ef4444' }}>👥 Duelo (2 Jugadores)</button>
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
        <span>Nv. {level}</span>
        <span>
          <span style={{ color: '#4ade80' }}>J1:{hp1}</span> | <span style={{ color: '#f87171' }}>J2:{hp2}</span>
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: 'min(96vw, 440px)', flex: 1, maxHeight: '78dvh', objectFit: 'contain', borderRadius: '16px', border: '3px solid #64748b', boxShadow: '0 12px 30px rgba(0,0,0,0.55)', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && (
        <p style={hintStyle}>{isTwoPlayers ? 'Cada jugador desliza su tanque en su mitad' : 'Desliza tu dedo para esquivar y disparar'}</p>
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
