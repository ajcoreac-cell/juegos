import { useState, useEffect, useRef, useCallback } from 'react';

const W = 320;
const H = 260;
const GROUND_Y = 206;
const DINO_X = 54;
const DINO_H = 38;
const DINO_W = 34;

const DIFF_CFG = {
  easy: { speed: 4.0, gravity: 0.56, jump: -10.8, gapMult: 1.25 },
  normal: { speed: 5.0, gravity: 0.64, jump: -11.4, gapMult: 1.0 },
  hard: { speed: 6.2, gravity: 0.72, jump: -11.9, gapMult: 0.88 },
};

// Dibuja un cactus estilo 3D con brazos, degradado cilíndrico y sombra
function drawCactus3D(ctx, x, groundY, h, hasBothArms) {
  const w = 16;
  const topY = groundY - h;

  // Sombra en el suelo
  ctx.fillStyle = 'rgba(120, 53, 15, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 5, groundY + 4, w * 0.9, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawCyl = (cx, cy, cw, ch, r) => {
    const grad = ctx.createLinearGradient(cx, cy, cx + cw, cy);
    grad.addColorStop(0, '#14532d');
    grad.addColorStop(0.32, '#4ade80');
    grad.addColorStop(0.62, '#16a34a');
    grad.addColorStop(1, '#052e16');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, r);
    ctx.fill();
  };

  // Brazo izquierdo
  drawCyl(x - 10, topY + h * 0.32, 12, 8, 4);
  drawCyl(x - 10, topY + h * 0.14, 9, h * 0.24, 4);

  // Brazo derecho (en cactus grandes)
  if (hasBothArms) {
    drawCyl(x + w - 2, topY + h * 0.42, 12, 8, 4);
    drawCyl(x + w + 1, topY + h * 0.22, 9, h * 0.26, 4);
  }

  // Tronco principal
  drawCyl(x, topY, w, h + 2, [8, 8, 3, 3]);

  // Líneas de volumen / costillas
  ctx.strokeStyle = 'rgba(5, 46, 22, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.35, topY + 6);
  ctx.lineTo(x + w * 0.35, groundY);
  ctx.moveTo(x + w * 0.68, topY + 6);
  ctx.lineTo(x + w * 0.68, groundY);
  ctx.stroke();

  // Brillo superior
  ctx.fillStyle = 'rgba(220, 252, 231, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.36, topY + 5, 2.5, 3.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

// Dibuja el dinosaurio estilo 3D con forma, sombreado y patas animadas
function drawDino3D(ctx, x, y, onGround, frame) {
  const groundY = GROUND_Y;
  const heightAbove = Math.max(0, groundY - DINO_H - y);
  const shadowScale = Math.max(0.35, 1 - heightAbove / 110);

  // Sombra dinámica en el suelo
  ctx.fillStyle = `rgba(120, 53, 15, ${0.32 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(x + 16, groundY + 4, 20 * shadowScale, 5.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);

  // Animación de patas al correr
  const stride = onGround ? Math.sin(frame * 0.38) * 5 : 4;

  // Pata trasera (más oscura para dar profundidad 3D)
  ctx.fillStyle = '#14532d';
  ctx.beginPath();
  ctx.roundRect(8 - stride * 0.6, 26, 7, 12, 3);
  ctx.fill();

  // Cola con volumen
  const tailGrad = ctx.createLinearGradient(-14, 18, 12, 28);
  tailGrad.addColorStop(0, '#14532d');
  tailGrad.addColorStop(0.5, '#22c55e');
  tailGrad.addColorStop(1, '#15803d');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(8, 16);
  ctx.quadraticCurveTo(-8, 14, -15, 22);
  ctx.quadraticCurveTo(-4, 26, 10, 27);
  ctx.closePath();
  ctx.fill();

  // Cuerpo redondeado con degradado 3D
  const bodyGrad = ctx.createRadialGradient(18, 16, 2, 16, 20, 18);
  bodyGrad.addColorStop(0, '#86efac');
  bodyGrad.addColorStop(0.5, '#22c55e');
  bodyGrad.addColorStop(1, '#14532d');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(15, 20, 12, 11, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Panza clara
  ctx.fillStyle = '#dcfce7';
  ctx.beginPath();
  ctx.ellipse(19, 23, 6, 7, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Pata delantera
  const legGrad = ctx.createLinearGradient(14, 26, 22, 38);
  legGrad.addColorStop(0, '#4ade80');
  legGrad.addColorStop(1, '#166534');
  ctx.fillStyle = legGrad;
  ctx.beginPath();
  ctx.roundRect(14 + stride * 0.6, 26, 8, 12, 3);
  ctx.fill();

  // Bracito
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.roundRect(23, 18, 7, 4, 2);
  ctx.fill();

  // Cabeza y hocico 3D
  const headGrad = ctx.createLinearGradient(14, -2, 38, 16);
  headGrad.addColorStop(0, '#86efac');
  headGrad.addColorStop(0.45, '#22c55e');
  headGrad.addColorStop(1, '#14532d');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.roundRect(13, -1, 24, 15, [8, 7, 5, 6]);
  ctx.fill();

  // Mandíbula inferior
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.roundRect(19, 11, 15, 5, 2);
  ctx.fill();

  // Cresta / espinas dorsales
  ctx.fillStyle = '#facc15';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(11 - i * 3, 14 + i * 3);
    ctx.lineTo(5 - i * 3, 10 + i * 3);
    ctx.lineTo(13 - i * 3, 9 + i * 3);
    ctx.closePath();
    ctx.fill();
  }

  // Fosa nasal
  ctx.fillStyle = '#052e16';
  ctx.beginPath();
  ctx.arc(33, 5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Ojo con brillo
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(24, 4.5, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(25, 4.5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(25.8, 3.5, 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export default function DinoRunGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [dist, setDist] = useState(0);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    dinoY: GROUND_Y - DINO_H,
    vy: 0,
    onGround: true,
    cacti: [],
    dist: 0,
    frame: 0,
    running: false,
  });

  const targetDist = 400 + level * 80;

  const finishGame = useCallback(
    (status, finalDist) => {
      stateRef.current.running = false;
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: Math.floor(finalDist / 5) + (isWin ? level * 15 : 0),
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? 3 : 0,
      });
    },
    [level, onSaveProgress]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    stateRef.current = {
      dinoY: GROUND_Y - DINO_H,
      vy: 0,
      onGround: true,
      cacti: [],
      dist: 0,
      frame: 0,
      running: true,
    };
    setLevel(safeLevel);
    setDist(0);
    setMode('playing');
  };

  const jump = () => {
    if (mode !== 'playing' || !stateRef.current.running) return;
    if (stateRef.current.onGround) {
      stateRef.current.vy = cfg.jump;
      stateRef.current.onGround = false;
    }
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const speed = cfg.speed + Math.min(2.6, (level - 1) * 0.03);
    const minSpawn = Math.max(150, Math.floor(speed * 36 * cfg.gapMult));
    const randomExtra = 95;

    const loop = () => {
      const s = stateRef.current;
      if (!s.running) return;
      s.frame++;
      s.dist += speed * 0.4;
      setDist(Math.floor(s.dist));

      if (s.dist >= targetDist) {
        finishGame('won', s.dist);
        return;
      }

      // Gravedad y salto
      s.vy += cfg.gravity;
      s.dinoY += s.vy;
      if (s.dinoY >= GROUND_Y - DINO_H) {
        s.dinoY = GROUND_Y - DINO_H;
        s.vy = 0;
        s.onGround = true;
      }

      // Generar cactus con separación justa
      const last = s.cacti[s.cacti.length - 1];
      if (!last || W - last.x > last.nextGap) {
        const h = 28 + Math.random() * 18;
        s.cacti.push({
          x: W + 24,
          w: 16,
          h,
          bothArms: Math.random() > 0.4,
          nextGap: minSpawn + Math.random() * randomExtra,
        });
      }

      // Mover cactus y detectar choque
      for (let i = s.cacti.length - 1; i >= 0; i--) {
        const c = s.cacti[i];
        c.x -= speed;

        const hitX = DINO_X + DINO_W - 8 > c.x && DINO_X + 8 < c.x + c.w;
        const hitY = s.dinoY + DINO_H - 6 > GROUND_Y - c.h;
        if (hitX && hitY) {
          finishGame('gameover', s.dist);
          return;
        }

        if (c.x + c.w < -24) s.cacti.splice(i, 1);
      }

      // 1. Cielo con degradado de atardecer/desierto
      const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      skyGrad.addColorStop(0, '#38bdf8');
      skyGrad.addColorStop(0.55, '#bae6fd');
      skyGrad.addColorStop(1, '#fef3c7');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, GROUND_Y);

      // Sol resplandeciente 3D
      const sunGrad = ctx.createRadialGradient(255, 52, 4, 255, 52, 34);
      sunGrad.addColorStop(0, '#fef9c3');
      sunGrad.addColorStop(0.5, '#fde047');
      sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(255, 52, 34, 0, Math.PI * 2);
      ctx.fill();

      // Nubes suaves con parallax
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let i = 0; i < 3; i++) {
        const cx = (W + 80 - ((s.frame * 0.4 + i * 130) % (W + 120)));
        const cy = 40 + (i % 2) * 24;
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.arc(cx + 14, cy - 4, 16, 0, Math.PI * 2);
        ctx.arc(cx + 28, cy + 2, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dunas lejanas (profundidad)
      const duneShift = (s.frame * speed * 0.12) % W;
      ctx.fillStyle = '#fcd34d';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= W; x += 20) {
        ctx.lineTo(x, GROUND_Y - 18 - Math.sin((x + duneShift) * 0.025) * 14);
      }
      ctx.lineTo(W, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Suelo 3D con degradado y marcas de velocidad
      const groundGrad = ctx.createLinearGradient(0, GROUND_Y, 0, H);
      groundGrad.addColorStop(0, '#f59e0b');
      groundGrad.addColorStop(0.22, '#d97706');
      groundGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = groundGrad;
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

      // Línea de horizonte iluminada
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(0, GROUND_Y, W, 3);

      // Piedritas en la arena para sensación de velocidad
      ctx.fillStyle = 'rgba(120, 53, 15, 0.35)';
      for (let i = 0; i < 8; i++) {
        const px = W - ((s.frame * speed + i * 52) % (W + 20));
        const py = GROUND_Y + 14 + (i % 3) * 11;
        ctx.beginPath();
        ctx.ellipse(px, py, 6 + (i % 2) * 3, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cactus 3D
      s.cacti.forEach((c) => {
        drawCactus3D(ctx, c.x, GROUND_Y, c.h, c.bothArms);
      });

      // Dinosaurio 3D
      drawDino3D(ctx, DINO_X, s.dinoY, s.onGround, s.frame);

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, cfg, level, targetDist, finishGame]);

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={cardStyle}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🦖</div>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Dino Run</h2>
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
          <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#16a34a' }}>
            ▶ Jugar Nivel {level}
          </button>
          <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
        </div>
      </div>
    );
  }

  return (
    <div
      onPointerDown={jump}
      style={{
        ...cardStyle,
        padding: '14px',
        touchAction: 'none',
        userSelect: 'none',
        minHeight: '72vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '13px', fontWeight: 'bold' }}>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => { stateRef.current.running = false; setMode('menu'); }}
          style={exitBtn}
        >
          ← Salir
        </button>
        <span>Nv. {level}</span>
        <span style={{ color: '#15803d' }}>Meta: {dist}/{targetDist}m</span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: '100%', maxWidth: `${W + 40}px`, borderRadius: '12px', border: '2px solid #16a34a', display: 'block', margin: '0 auto', touchAction: 'none' }}
      />

      {mode === 'playing' && (
        <p style={{ fontSize: '12px', color: '#64748b', margin: '10px 0 0' }}>
          Toca en cualquier parte de la pantalla para saltar
        </p>
      )}

      {(mode === 'won' || mode === 'gameover') && (
        <div onPointerDown={(e) => e.stopPropagation()} style={{ marginTop: '14px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 10px' }}>
            {mode === 'won' ? `¡Nivel ${level} superado!` : `¡Chocaste! Distancia: ${dist}/${targetDist}m`}
          </p>
          {mode === 'won' && level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 20px' }}>
              Siguiente Nivel ({level + 1}) →
            </button>
          ) : (
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '12px 20px' }}>
              🔄 Reintentar
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const cardStyle = { backgroundColor: '#ffffff', border: '1px solid #bae6fd', borderRadius: '16px', padding: '20px', textAlign: 'center', boxShadow: '0 2px 8px rgba(2, 132, 199, 0.08)' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer' };
