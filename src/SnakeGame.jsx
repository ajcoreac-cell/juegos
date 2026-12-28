import { useState, useEffect, useRef, useCallback } from 'react';

const WORLD_W = 800;
const WORLD_H = 800;

const DIFF_CFG = {
  easy: { baseSpeed: 2.3, boostSpeed: 4.1, walls: 2, targetBase: 6 },
  normal: { baseSpeed: 2.9, boostSpeed: 5.0, walls: 4, targetBase: 9 },
  hard: { baseSpeed: 3.6, boostSpeed: 6.0, walls: 6, targetBase: 12 },
};

const createWalls = (count, level) => {
  const walls = [];
  for (let i = 0; i < count; i++) {
    const horiz = (i + level) % 2 === 0;
    const w = horiz ? 90 + (i % 3) * 28 : 24;
    const h = horiz ? 24 : 90 + (i % 3) * 28;
    let x = 100 + ((i * 197 + level * 73) % (WORLD_W - 240));
    let y = 100 + ((i * 251 + level * 41) % (WORLD_H - 240));
    // Evitar bloquear el centro donde nace la serpiente
    if (Math.hypot(x + w / 2 - WORLD_W / 2, y + h / 2 - WORLD_H / 2) < 130) {
      x = x < WORLD_W / 2 ? 90 : WORLD_W - w - 90;
    }
    walls.push({ x, y, w, h });
  }
  return walls;
};

const spawnFood = (walls, isGolden = false) => {
  for (let tries = 0; tries < 60; tries++) {
    const x = 60 + Math.random() * (WORLD_W - 120);
    const y = 60 + Math.random() * (WORLD_H - 120);
    const insideWall = walls.some(
      (w) => x > w.x - 24 && x < w.x + w.w + 24 && y > w.y - 24 && y < w.y + w.h + 24
    );
    if (!insideWall) {
      return {
        x,
        y,
        vx: isGolden ? (Math.random() - 0.5) * 2.2 : 0,
        vy: isGolden ? (Math.random() - 0.5) * 2.2 : 0,
        r: isGolden ? 12 : 10,
        golden: isGolden,
        color: isGolden ? '#facc15' : '#ef4444',
        light: isGolden ? '#fef9c3' : '#fca5a5',
        dark: isGolden ? '#854d0e' : '#7f1d1d',
      };
    }
  }
  return { x: 120, y: 120, vx: 0, vy: 0, r: 10, golden: false, color: '#ef4444', light: '#fca5a5', dark: '#7f1d1d' };
};

export default function SnakeProGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [eaten, setEaten] = useState(0);
  const [score, setScore] = useState(0);
  const [joyUI, setJoyUI] = useState({ dx: 0, dy: 0 });
  const [boosting, setBoosting] = useState(false);

  const canvasRef = useRef(null);
  const joyOriginRef = useRef(null);
  const stateRef = useRef({
    points: [],
    angle: 0,
    targetAngle: null,
    length: 16,
    boosting: false,
    walls: [],
    foods: [],
    particles: [],
    eaten: 0,
    score: 0,
    frame: 0,
    running: false,
  });

  const targetCount = cfg.targetBase + Math.floor(level * 0.5);

  const finishGame = useCallback(
    (status, finalScore) => {
      stateRef.current.running = false;
      setBoosting(false);
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: finalScore,
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? 3 : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    const walls = createWalls(cfg.walls, safeLevel);
    const startPoints = [];
    for (let i = 0; i < 18; i++) {
      startPoints.push({ x: WORLD_W / 2 - i * 4, y: WORLD_H / 2 });
    }
    stateRef.current = {
      points: startPoints,
      angle: 0,
      targetAngle: null,
      length: 18,
      boosting: false,
      walls,
      foods: [
        spawnFood(walls, false),
        spawnFood(walls, false),
        spawnFood(walls, true), // presa dorada móvil
      ],
      particles: [],
      eaten: 0,
      score: 0,
      frame: 0,
      running: true,
    };
    setLevel(safeLevel);
    setEaten(0);
    setScore(0);
    setJoyUI({ dx: 0, dy: 0 });
    setBoosting(false);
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

      // Dirección 100% manual desde el joystick
      if (s.targetAngle !== null) {
        let diff = s.targetAngle - s.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.angle += diff * 0.22;
      }

      const speed = s.boosting ? cfg.boostSpeed : cfg.baseSpeed;
      const head = s.points[0];
      const nx = head.x + Math.cos(s.angle) * speed;
      const ny = head.y + Math.sin(s.angle) * speed;

      // Colisión con bordes del mapa
      if (nx < 16 || nx > WORLD_W - 16 || ny < 16 || ny > WORLD_H - 16) {
        finishGame('gameover', s.score);
        return;
      }

      // Colisión con muros 3D
      const hitWall = s.walls.some(
        (w) => nx > w.x - 10 && nx < w.x + w.w + 10 && ny > w.y - 10 && ny < w.y + w.h + 10
      );
      if (hitWall) {
        finishGame('gameover', s.score);
        return;
      }

      // Colisión con su propio cuerpo (omitiendo el cuello)
      for (let i = 14; i < s.points.length; i++) {
        const pt = s.points[i];
        if (Math.hypot(nx - pt.x, ny - pt.y) < 11) {
          finishGame('gameover', s.score);
          return;
        }
      }

      s.points.unshift({ x: nx, y: ny });
      // Ajustar largo real
      while (s.points.length > s.length) {
        s.points.pop();
      }

      // Mover presas doradas (huyen del jugador)
      s.foods.forEach((f) => {
        if (!f.golden) return;
        const distToHead = Math.hypot(f.x - nx, f.y - ny);
        if (distToHead < 130 && distToHead > 1) {
          f.vx += ((f.x - nx) / distToHead) * 0.14;
          f.vy += ((f.y - ny) / distToHead) * 0.14;
        }
        const spd = Math.hypot(f.vx, f.vy);
        if (spd > 2.1) {
          f.vx = (f.vx / spd) * 2.1;
          f.vy = (f.vy / spd) * 2.1;
        }
        f.x += f.vx;
        f.y += f.vy;
        if (f.x < 35 || f.x > WORLD_W - 35) f.vx = -f.vx;
        if (f.y < 35 || f.y > WORLD_H - 35) f.vy = -f.vy;
      });

      // Comer frutas / presas
      for (let i = s.foods.length - 1; i >= 0; i--) {
        const f = s.foods[i];
        if (Math.hypot(nx - f.x, ny - f.y) < f.r + 14) {
          const pts = f.golden ? 50 : 20;
          s.score += pts;
          s.eaten += 1;
          s.length += f.golden ? 7 : 5;
          setScore(s.score);
          setEaten(s.eaten);

          for (let k = 0; k < 10; k++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 1.5 + Math.random() * 2.8;
            s.particles.push({
              x: f.x, y: f.y,
              vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
              r: 3 + Math.random() * 3,
              color: f.color,
              life: 24,
            });
          }

          s.foods.splice(i, 1);
          s.foods.push(spawnFood(s.walls, f.golden));

          if (s.eaten >= targetCount) {
            finishGame('won', s.score + level * 25);
            return;
          }
        }
      }

      // Cámara centrada en la cabeza
      const camX = nx - vw / 2;
      const camY = ny - vh / 2;

      // Fondo oscuro elegante
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, vw, vh);

      ctx.save();
      ctx.translate(-camX, -camY);

      // Arena con cuadrícula suave
      const bg = ctx.createRadialGradient(WORLD_W / 2, WORLD_H / 2, 40, WORLD_W / 2, WORLD_H / 2, 560);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#1e293b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      ctx.strokeStyle = 'rgba(148,163,184,0.1)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= WORLD_W; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, WORLD_H);
        ctx.stroke();
      }
      for (let gy = 0; gy <= WORLD_H; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(WORLD_W, gy);
        ctx.stroke();
      }

      // Borde neón de la arena
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5;
      ctx.strokeRect(2, 2, WORLD_W - 4, WORLD_H - 4);

      // Muros 3D con sombra
      s.walls.forEach((w) => {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.roundRect(w.x + 5, w.y + 7, w.w, w.h, 8);
        ctx.fill();

        const wg = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
        wg.addColorStop(0, '#94a3b8');
        wg.addColorStop(0.5, '#475569');
        wg.addColorStop(1, '#1e293b');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.roundRect(w.x, w.y, w.w, w.h, 8);
        ctx.fill();
      });

      // Comida 3D con brillo
      s.foods.forEach((f) => {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.arc(f.x + 2, f.y + 4, f.r, 0, Math.PI * 2);
        ctx.fill();

        const fg = ctx.createRadialGradient(f.x - 3, f.y - 3, 2, f.x, f.y, f.r);
        fg.addColorStop(0, f.light);
        fg.addColorStop(0.55, f.color);
        fg.addColorStop(1, f.dark);
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Cuerpo 3D de la serpiente (de cola a cabeza)
      for (let i = s.points.length - 1; i >= 0; i--) {
        const pt = s.points[i];
        const ratio = 1 - i / Math.max(1, s.points.length);
        const r = 7 + ratio * 7;

        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath();
        ctx.arc(pt.x + 2, pt.y + 4, r, 0, Math.PI * 2);
        ctx.fill();

        const sg = ctx.createRadialGradient(pt.x - 3, pt.y - 3, 1, pt.x, pt.y, r);
        if (s.boosting) {
          sg.addColorStop(0, '#fef08a');
          sg.addColorStop(0.55, '#22c55e');
          sg.addColorStop(1, '#14532d');
        } else {
          sg.addColorStop(0, '#86efac');
          sg.addColorStop(0.55, '#16a34a');
          sg.addColorStop(1, '#052e16');
        }
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cabeza con ojos y lengua bífida
      const h = s.points[0];
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(s.angle);

      if (s.frame % 30 < 12) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(22, 0);
        ctx.lineTo(26, -3);
        ctx.moveTo(22, 0);
        ctx.lineTo(26, 3);
        ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(5, -6, 3.8, 0, Math.PI * 2);
      ctx.arc(5, 6, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(6.5, -6, 1.9, 0, Math.PI * 2);
      ctx.arc(6.5, 6, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Partículas
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        ctx.globalAlpha = Math.max(0, p.life / 24);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        if (p.life <= 0) s.particles.splice(i, 1);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level, targetCount, finishGame]);

  const onJoyStart = (e) => {
    e.stopPropagation();
    const t = e.touches ? e.touches[0] : e;
    joyOriginRef.current = { x: t.clientX, y: t.clientY };
  };
  const onJoyMove = (e) => {
    e.stopPropagation();
    if (!joyOriginRef.current) return;
    const t = e.touches ? e.touches[0] : e;
    const maxR = 36;
    let dx = t.clientX - joyOriginRef.current.x;
    let dy = t.clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      stateRef.current.targetAngle = Math.atan2(dy, dx);
    }
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyUI({ dx, dy });
  };
  const onJoyEnd = () => {
    joyOriginRef.current = null;
    setJoyUI({ dx: 0, dy: 0 });
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🐍</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Snake 360° PRO</h2>
          <p style={{ margin: '4px 0 8px', fontSize: '13px', color: '#64748b' }}>
            Control manual 360° • Turbo • Presas móviles
          </p>
          <p style={{ margin: '0 0 14px', fontSize: '12px', color: '#16a34a', fontWeight: 'bold' }}>
            🔓 Desbloqueados: {maxUnlocked} / 100 • Récord: {stats.record}
          </p>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '18px' }}>
            <button onClick={() => setLevel((l) => Math.max(1, l - 1))} disabled={level <= 1} style={{ ...levelBtnStyle, opacity: level <= 1 ? 0.4 : 1 }}>-</button>
            <span style={{ fontWeight: 'bold', fontSize: '16px', minWidth: '110px' }}>Nivel {level} / 100</span>
            <button onClick={() => setLevel((l) => Math.min(maxUnlocked, l + 1))} disabled={!canGoNext} style={{ ...levelBtnStyle, opacity: !canGoNext ? 0.4 : 1 }}>
              {canGoNext ? '+' : '🔒'}
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#16a34a' }}>▶ Jugar Nivel {level}</button>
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
        <span>Nv. {level} • 🍎 {eaten}/{targetCount}</span>
        <span style={{ color: '#4ade80' }}>{score} pts</span>
      </div>

      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />

        {mode === 'playing' && (
          <>
            {/* Joystick 360° */}
            <div
              onTouchStart={onJoyStart}
              onTouchMove={onJoyMove}
              onTouchEnd={onJoyEnd}
              onTouchCancel={onJoyEnd}
              style={{
                position: 'absolute',
                bottom: '20px',
                left: '20px',
                width: '100px',
                height: '100px',
                borderRadius: '50%',
                backgroundColor: 'rgba(15,23,42,0.45)',
                border: '2px solid rgba(255,255,255,0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                touchAction: 'none',
              }}
            >
              <div style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                backgroundColor: 'rgba(74,222,128,0.85)',
                transform: `translate(${joyUI.dx}px, ${joyUI.dy}px)`,
                boxShadow: '0 4px 10px rgba(0,0,0,0.4)',
              }} />
            </div>

            {/* Botón Turbo */}
            <button
              onPointerDown={() => { stateRef.current.boosting = true; setBoosting(true); }}
              onPointerUp={() => { stateRef.current.boosting = false; setBoosting(false); }}
              onPointerLeave={() => { stateRef.current.boosting = false; setBoosting(false); }}
              onPointerCancel={() => { stateRef.current.boosting = false; setBoosting(false); }}
              style={{
                position: 'absolute',
                bottom: '28px',
                right: '20px',
                width: '74px',
                height: '74px',
                borderRadius: '50%',
                border: boosting ? '3px solid #fef08a' : '2px solid rgba(255,255,255,0.55)',
                backgroundColor: boosting ? 'rgba(234,179,8,0.85)' : 'rgba(15,23,42,0.55)',
                color: '#ffffff',
                fontSize: '26px',
                fontWeight: 'bold',
                touchAction: 'none',
              }}
            >
              ⚡
            </button>
          </>
        )}
      </div>

      {(mode === 'won' || mode === 'gameover') && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Chocaste! Puntos: ${score}`}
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

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #064e3b 0%, #0f172a 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.35)' };
const playScreenStyle = { flex: 1, width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#0f172a', color: '#f8fafc', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', overflow: 'hidden' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '8px 10px', backgroundColor: '#0f172a' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bbf7d0', backgroundColor: '#f0fdf4', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
