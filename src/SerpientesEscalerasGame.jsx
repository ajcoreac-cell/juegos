import { useState, useEffect, useRef, useCallback } from 'react';

const COLS = 6;
const ROWS = 10;
const TOTAL = COLS * ROWS; // 60 casillas

const LADDERS = {
  3: 15,
  9: 22,
  17: 29,
  26: 41,
  33: 47,
  44: 56,
};

const SNAKES = {
  14: 5,
  23: 11,
  31: 19,
  38: 25,
  49: 34,
  57: 42,
};

const PLAYER_THEMES = [
  { name: 'Rojo', icon: '🔴', color: '#ef4444' },
  { name: 'Azul', icon: '🔵', color: '#3b82f6' },
  { name: 'Verde', icon: '🟢', color: '#22c55e' },
  { name: 'Amarillo', icon: '🟡', color: '#eab308' },
];

const getCellGridPos = (num) => {
  const idx = num - 1;
  const rowFromBottom = Math.floor(idx / COLS);
  const colInRow = idx % COLS;
  const col = rowFromBottom % 2 === 0 ? colInRow : COLS - 1 - colInRow;
  const row = ROWS - 1 - rowFromBottom;
  return { row, col };
};

export default function SerpientesEscalerasGame({
  onSaveProgress,
  onBack,
}) {
  const [mode, setMode] = useState('menu');
  const [playerCount, setPlayerCount] = useState(2);
  const [players, setPlayers] = useState([]);
  const [turn, setTurn] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [phase, setPhase] = useState('ready'); // ready | spinning | awaiting_tap | moving
  const [lastRoll, setLastRoll] = useState(null);
  const [targetPos, setTargetPos] = useState(null);
  const [statusMsg, setStatusMsg] = useState('¡Tira el dado para comenzar!');
  const [winner, setWinner] = useState(null);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    players: [],
    turn: 0,
    phase: 'ready',
    targetPos: null,
    frame: 0,
    spinSpeed: 0,
    pendingRoll: 1,
    moveQueue: [],
    activeMove: null,
    particles: [],
  });

  useEffect(() => {
    stateRef.current.players = players;
    stateRef.current.turn = turn;
    stateRef.current.phase = phase;
    stateRef.current.targetPos = targetPos;
  }, [players, turn, phase, targetPos]);

  const startGame = (count = playerCount) => {
    const startPlayers = Array.from({ length: count }, (_, i) => ({
      id: i,
      name: PLAYER_THEMES[i].name,
      icon: PLAYER_THEMES[i].icon,
      color: PLAYER_THEMES[i].color,
      pos: 1,
    }));
    setPlayerCount(count);
    setPlayers(startPlayers);
    setTurn(0);
    setRounds(0);
    setLastRoll(null);
    setTargetPos(null);
    setWinner(null);
    setPhase('ready');
    stateRef.current.moveQueue = [];
    stateRef.current.activeMove = null;
    stateRef.current.particles = [];
    setStatusMsg(`Turno de ${PLAYER_THEMES[0].icon} ${PLAYER_THEMES[0].name} • ¡Tira el dado!`);
    setMode('playing');
  };

  const spawnText = (cellNum, text, color = '#fde047') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const vw = canvas.clientWidth;
    const vh = canvas.clientHeight;
    const padX = 8;
    const padY = 6;
    const cellW = (vw - padX * 2) / COLS;
    const cellH = (vh - padY * 2) / ROWS;
    const { row, col } = getCellGridPos(cellNum);
    stateRef.current.particles.push({
      x: padX + col * cellW + cellW / 2,
      y: padY + row * cellH + cellH / 2,
      vy: -0.9,
      text,
      color,
      life: 55,
    });
  };

  const finalizeLanding = useCallback(
    (finalPos) => {
      const nextPlayers = stateRef.current.players.map((p) => ({ ...p }));
      const cur = nextPlayers[turn];
      cur.pos = finalPos;

      setPlayers(nextPlayers);
      setRounds((r) => r + 1);
      setTargetPos(null);

      if (finalPos >= TOTAL) {
        spawnText(TOTAL, '🏆 ¡META!', '#fef08a');
        setWinner(cur);
        setMode('won');
        setPhase('ready');
        onSaveProgress?.({
          score: 100 + Math.max(0, 60 - rounds) * 5,
          passedLevel: 1,
          starsEarned: 3,
        });
        return;
      }

      const nextTurn = (turn + 1) % nextPlayers.length;
      setTurn(nextTurn);
      setPhase('ready');
      setStatusMsg(`Turno de ${nextPlayers[nextTurn].icon} ${nextPlayers[nextTurn].name} • ¡Tira el dado!`);
    },
    [turn, rounds, onSaveProgress]
  );

  const startStepAnimation = useCallback((destPos) => {
    const s = stateRef.current;
    const cur = s.players[s.turn];
    if (!cur) return;

    const queue = [];
    for (let step = cur.pos + 1; step <= destPos; step++) {
      queue.push({ from: step - 1, to: step, isSlide: false });
    }

    if (LADDERS[destPos]) {
      queue.push({ from: destPos, to: LADDERS[destPos], isSlide: true, label: '🪜 ¡SUBES!' });
    } else if (SNAKES[destPos]) {
      queue.push({ from: destPos, to: SNAKES[destPos], isSlide: true, label: '🐍 ¡BAJAS!' });
    }

    s.moveQueue = queue;
    s.activeMove = null;
    setPhase('moving');
    setTargetPos(null);
    setStatusMsg(`${cur.icon} saltando a la casilla ${destPos}...`);
  }, []);

  const handleCanvasTap = (e) => {
    if (mode !== 'playing' || phase !== 'awaiting_tap' || !targetPos || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const tx = e.clientX - rect.left;
    const ty = e.clientY - rect.top;
    const padX = 8;
    const padY = 6;
    const cellW = (rect.width - padX * 2) / COLS;
    const cellH = (rect.height - padY * 2) / ROWS;

    const { row, col } = getCellGridPos(targetPos);
    const x = padX + col * cellW;
    const y = padY + row * cellH;

    if (tx >= x - 8 && tx <= x + cellW + 8 && ty >= y - 8 && ty <= y + cellH + 8) {
      startStepAnimation(targetPos);
    } else {
      setStatusMsg(`¡Toca la casilla ${targetPos} (la que brilla en amarillo)!`);
    }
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

      // Fondo verde selva
      const bg = ctx.createLinearGradient(0, 0, 0, vh);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#1e293b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      const padX = 8;
      const padY = 6;
      const cellW = (vw - padX * 2) / COLS;
      const cellH = (vh - padY * 2) / ROWS;

      const getCenter = (num) => {
        const { row, col } = getCellGridPos(num);
        return {
          x: padX + col * cellW + cellW / 2,
          y: padY + row * cellH + cellH / 2,
        };
      };

      // Dibujar 60 casillas tipo tablero clásico
      for (let num = 1; num <= TOTAL; num++) {
        const { row, col } = getCellGridPos(num);
        const x = padX + col * cellW + 2;
        const y = padY + row * cellH + 2;
        const w = cellW - 4;
        const h = cellH - 4;
        const isTarget = s.phase === 'awaiting_tap' && s.targetPos === num;

        let baseColor = (row + col) % 2 === 0 ? '#1e293b' : '#334155';
        if (num === 1) baseColor = '#0284c7';
        if (num === TOTAL) baseColor = '#eab308';
        if (LADDERS[num]) baseColor = '#065f46';
        if (SNAKES[num]) baseColor = '#7f1d1d';
        if (isTarget) baseColor = '#eab308';

        ctx.fillStyle = baseColor;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 6);
        ctx.fill();

        if (isTarget) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5 + Math.sin(s.frame * 0.2) * 1.5;
          ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.fillStyle = isTarget || num === TOTAL ? '#0f172a' : '#f8fafc';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isTarget ? 'TOCA' : num === TOTAL ? '🏆' : num === 1 ? '🚩' : String(num), x + w / 2, y + h / 2);
      }

      // Escaleras de madera con peldaños
      Object.entries(LADDERS).forEach(([fromStr, to]) => {
        const p1 = getCenter(Number(fromStr));
        const p2 = getCenter(to);
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        const nx = -Math.sin(angle) * 6;
        const ny = Math.cos(angle) * 6;

        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(p1.x + nx, p1.y + ny);
        ctx.lineTo(p2.x + nx, p2.y + ny);
        ctx.moveTo(p1.x - nx, p1.y - ny);
        ctx.lineTo(p2.x - nx, p2.y - ny);
        ctx.stroke();

        const steps = 6;
        ctx.lineWidth = 2;
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          const sx = p1.x + (p2.x - p1.x) * t;
          const sy = p1.y + (p2.y - p1.y) * t;
          ctx.beginPath();
          ctx.moveTo(sx + nx, sy + ny);
          ctx.lineTo(sx - nx, sy - ny);
          ctx.stroke();
        }
      });

      // Serpientes curvas
      Object.entries(SNAKES).forEach(([fromStr, to]) => {
        const p1 = getCenter(Number(fromStr));
        const p2 = getCenter(to);
        const mx = (p1.x + p2.x) / 2 + (Number(fromStr) % 2 === 0 ? 22 : -22);
        const my = (p1.y + p2.y) / 2;

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.quadraticCurveTo(mx, my, p2.x, p2.y);
        ctx.stroke();

        ctx.font = '14px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🐍', p1.x, p1.y);
      });

      // Animación de saltos y deslizamientos
      if (s.phase === 'moving') {
        if (!s.activeMove && s.moveQueue.length > 0) {
          const next = s.moveQueue.shift();
          s.activeMove = { playerIdx: s.turn, ...next, t: 0 };
          if (next.label) spawnText(next.from, next.label, next.to > next.from ? '#6ee7b7' : '#fca5a5');
        }
        if (s.activeMove) {
          const spd = s.activeMove.isSlide ? 0.035 : 0.08;
          s.activeMove.t += spd;
          if (s.activeMove.t >= 1) {
            const reached = s.activeMove.to;
            s.players = s.players.map((p, idx) =>
              idx === s.activeMove.playerIdx ? { ...p, pos: reached } : p
            );
            s.activeMove = null;
            if (s.moveQueue.length === 0) {
              setTimeout(() => finalizeLanding(reached), 40);
            }
          }
        }
      }

      // Fichas de jugadores
      s.players.forEach((p, idx) => {
        let x, y;
        if (s.activeMove && s.activeMove.playerIdx === idx) {
          const a = getCenter(s.activeMove.from);
          const b = getCenter(s.activeMove.to);
          const t = s.activeMove.t;
          x = a.x + (b.x - a.x) * t;
          const jumpArc = s.activeMove.isSlide ? 0 : Math.sin(t * Math.PI) * 16;
          y = a.y + (b.y - a.y) * t - jumpArc;
        } else {
          const c = getCenter(p.pos);
          const bob = idx === s.turn && s.phase === 'ready' ? Math.sin(s.frame * 0.14) * 3 : 0;
          x = c.x + (idx % 2 === 0 ? -8 : 8);
          y = c.y + (idx < 2 ? -6 : 6) + bob;
        }
        ctx.font = '18px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.icon, x, y);
      });

      // Textos flotantes
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.y += pt.vy;
        pt.life--;
        ctx.globalAlpha = Math.max(0, pt.life / 55);
        ctx.fillStyle = pt.color;
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pt.text, pt.x, pt.y);
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      ctx.globalAlpha = 1;

      if (s.phase === 'spinning') {
        s.spinSpeed *= 0.93;
        if (s.spinSpeed < 0.05) {
          s.spinSpeed = 0;
          const roll = s.pendingRoll;
          const cur = s.players[s.turn];
          const dest = Math.min(TOTAL, cur.pos + roll);
          setLastRoll(roll);
          setTargetPos(dest);
          setPhase('awaiting_tap');
          setStatusMsg(`${cur.icon} sacó ${roll} → ¡Toca la casilla ${dest}!`);
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, finalizeLanding]);

  const handleSpin = () => {
    if (mode !== 'playing' || phase !== 'ready') return;
    stateRef.current.pendingRoll = 1 + Math.floor(Math.random() * 6);
    stateRef.current.spinSpeed = 0.7;
    setPhase('spinning');
    setStatusMsg('¡Tirando el dado...!');
  };

  if (mode === 'menu') {
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🐍</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Serpientes y Escaleras</h2>
          <p style={{ margin: '6px 0 14px', fontSize: '13px', color: '#64748b' }}>
            Tablero clásico de 60 casillas • Toca tu casilla destino
          </p>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>Jugadores:</div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
              {[2, 3, 4].map((c) => (
                <button key={c} onClick={() => setPlayerCount(c)} style={{
                  padding: '10px 18px', borderRadius: '10px',
                  border: playerCount === c ? '2px solid #059669' : '1px solid #cbd5e1',
                  backgroundColor: playerCount === c ? '#d1fae5' : '#f8fafc',
                  color: playerCount === c ? '#065f46' : '#334155', fontWeight: 'bold', cursor: 'pointer',
                }}>{c} Jug.</button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button onClick={() => startGame(playerCount)} style={{ ...primaryBtn, backgroundColor: '#059669' }}>
              ▶ Iniciar Partida ({playerCount} Jugadores)
            </button>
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
        <span style={{ color: '#6ee7b7' }}>Meta: 60</span>
        <span style={{ fontSize: '12px', color: '#cbd5e1' }}>Turnos: {rounds}</span>
      </div>

      <div style={{ display: 'flex', gap: '6px', padding: '4px 8px', justifyContent: 'center', backgroundColor: '#0f172a' }}>
        {players.map((p, idx) => (
          <div key={p.id} style={{
            flex: 1, minWidth: '64px', padding: '4px', borderRadius: '8px',
            border: turn === idx && mode === 'playing' ? '2px solid #fde047' : '1px solid rgba(255,255,255,0.2)',
            backgroundColor: 'rgba(255,255,255,0.08)', fontSize: '10px',
          }}>
            <div>{p.icon} <strong>{p.name}</strong></div>
            <div style={{ color: '#6ee7b7', fontWeight: 'bold' }}>Casilla {p.pos}</div>
          </div>
        ))}
      </div>

      <div style={{ padding: '4px 8px', fontSize: '11px', fontWeight: 'bold', color: phase === 'awaiting_tap' ? '#fde047' : '#cbd5e1', backgroundColor: '#0f172a' }}>
        {statusMsg}
      </div>

      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas ref={canvasRef} onPointerDown={handleCanvasTap} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'manipulation' }} />
      </div>

      {mode === 'playing' && (
        <div style={{ padding: '8px 12px 14px', backgroundColor: '#0f172a', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '52px', height: '52px', borderRadius: '12px',
            background: 'linear-gradient(135deg, #6ee7b7, #059669)', border: '2px solid #fde047',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: 'bold', color: '#fff', flexShrink: 0,
          }}>
            {phase === 'spinning' ? '🎲' : (lastRoll || '?')}
          </div>
          <button onClick={handleSpin} disabled={phase !== 'ready'} style={{
            ...primaryBtn, flex: 1,
            backgroundColor: phase === 'ready' ? '#eab308' : '#334155',
            color: phase === 'ready' ? '#0f172a' : '#cbd5e1', fontSize: '14px',
          }}>
            {phase === 'spinning' ? 'Tirando dado...' : phase === 'awaiting_tap' ? `👆 Toca la casilla ${targetPos}` : phase === 'moving' ? 'Avanzando...' : `🎲 Tirar (${players[turn]?.icon} ${players[turn]?.name})`}
          </button>
        </div>
      )}

      {mode === 'won' && winner && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#6ee7b7', margin: '0 0 8px' }}>
            🎉 ¡Gana {winner.icon} {winner.name} llegando a la casilla 60!
          </p>
          <button onClick={() => startGame(playerCount)} style={{ ...primaryBtn, backgroundColor: '#059669', width: '100%' }}>
            🔄 Jugar otra ronda
          </button>
        </div>
      )}
    </div>
  );
}

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #064e3b 0%, #0f172a 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.4)' };
const playScreenStyle = { flex: 1, width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#0f172a', color: '#f8fafc', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', overflow: 'hidden' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '6px 10px', backgroundColor: '#0f172a' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
