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

const TRAPS = {
  14: 5,
  23: 11,
  31: 19,
  38: 25,
  49: 34,
  57: 42,
};

const SPACE_TYPES = [
  { id: 'normal', label: '', sub: '', color: '#1e293b', light: '#475569', type: 'normal', value: 0 },
  { id: 'pon1', label: 'PON', sub: '-1', color: '#dc2626', light: '#fca5a5', type: 'pon', value: 1 },
  { id: 'toma1', label: 'TOMA', sub: '+1', color: '#16a34a', light: '#86efac', type: 'toma', value: 1 },
  { id: 'pon2', label: 'PON', sub: '-2', color: '#b91c1c', light: '#fecaca', type: 'pon', value: 2 },
  { id: 'toma2', label: 'TOMA', sub: '+2', color: '#15803d', light: '#bbf7d0', type: 'toma', value: 2 },
  { id: 'todos', label: 'TODOS', sub: '-1', color: '#d97706', light: '#fde047', type: 'todos', value: 1 },
  { id: 'todo', label: 'TOMA', sub: 'TODO', color: '#eab308', light: '#fef9c3', type: 'todo', value: 0 },
];

const buildBoard = () => {
  const board = [];
  for (let i = 1; i <= TOTAL; i++) {
    if (i === 1) {
      board.push({ num: i, label: 'SALIDA', sub: '🎄', color: '#0284c7', light: '#bae6fd', type: 'start', value: 0 });
    } else if (i === TOTAL) {
      board.push({ num: i, label: 'META', sub: '🏆', color: '#eab308', light: '#fef08a', type: 'finish', value: 0 });
    } else if (LADDERS[i]) {
      board.push({ num: i, label: 'SUBE', sub: `→${LADDERS[i]}`, color: '#059669', light: '#6ee7b7', type: 'ladder', to: LADDERS[i] });
    } else if (TRAPS[i]) {
      board.push({ num: i, label: 'BAJA', sub: `→${TRAPS[i]}`, color: '#991b1b', light: '#fca5a5', type: 'trap', to: TRAPS[i] });
    } else if (i % 11 === 0) {
      board.push({ num: i, ...SPACE_TYPES[6] });
    } else if (i % 7 === 0) {
      board.push({ num: i, ...SPACE_TYPES[5] });
    } else if (i % 5 === 0) {
      board.push({ num: i, ...SPACE_TYPES[4] });
    } else if (i % 3 === 0) {
      board.push({ num: i, ...SPACE_TYPES[1] });
    } else if (i % 2 === 0) {
      board.push({ num: i, ...SPACE_TYPES[2] });
    } else {
      board.push({ num: i, ...SPACE_TYPES[3] });
    }
  }
  return board;
};

const BOARD = buildBoard();

const PLAYER_THEMES = [
  { name: 'Santa', icon: '🎅', color: '#ef4444' },
  { name: 'Reno', icon: '🦌', color: '#f59e0b' },
  { name: 'Árbol', icon: '🎄', color: '#22c55e' },
  { name: 'Nieve', icon: '⛄', color: '#38bdf8' },
];

const COIN_PRESETS = [20, 30, 50, 100];

const getCellGridPos = (num) => {
  const idx = num - 1;
  const rowFromBottom = Math.floor(idx / COLS);
  const colInRow = idx % COLS;
  const col = rowFromBottom % 2 === 0 ? colInRow : COLS - 1 - colInRow;
  const row = ROWS - 1 - rowFromBottom;
  return { row, col };
};

export default function PirinolaGame({
  difficulty = 'normal',
  onSaveProgress,
  onBack,
}) {
  const defaultCoins = difficulty === 'easy' ? 50 : difficulty === 'normal' ? 30 : 20;

  const [mode, setMode] = useState('menu');
  const [playerCount, setPlayerCount] = useState(2);
  const [initialCoins, setInitialCoins] = useState(defaultCoins);
  const [players, setPlayers] = useState([]);
  const [pot, setPot] = useState(0);
  const [turn, setTurn] = useState(0);
  const [rounds, setRounds] = useState(0);
  // phase: 'ready' | 'spinning' | 'awaiting_tap' | 'moving'
  const [phase, setPhase] = useState('ready');
  const [lastRoll, setLastRoll] = useState(null);
  const [targetPos, setTargetPos] = useState(null);
  const [statusMsg, setStatusMsg] = useState('¡Gira el dado para comenzar!');
  const [winner, setWinner] = useState(null);

  const canvasRef = useRef(null);
  const stateRef = useRef({
    players: [],
    turn: 0,
    phase: 'ready',
    targetPos: null,
    frame: 0,
    spinAngle: 0,
    spinSpeed: 0,
    pendingRoll: 1,
    // Animación de salto paso a paso
    moveQueue: [], // [{ from, to, isSlide }]
    activeMove: null, // { playerIdx, from, to, t, isSlide }
    particles: [], // [{ x, y, vx, vy, text, color, life }]
    snow: Array.from({ length: 24 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 2,
      s: 0.001 + Math.random() * 0.002,
    })),
  });

  useEffect(() => {
    stateRef.current.players = players;
    stateRef.current.turn = turn;
    stateRef.current.phase = phase;
    stateRef.current.targetPos = targetPos;
  }, [players, turn, phase, targetPos]);

  const startGame = (count = playerCount, coins = initialCoins) => {
    const startPlayers = Array.from({ length: count }, (_, i) => ({
      id: i,
      name: PLAYER_THEMES[i].name,
      icon: PLAYER_THEMES[i].icon,
      color: PLAYER_THEMES[i].color,
      coins: coins - 1,
      pos: 1,
      out: false,
    }));
    setPlayerCount(count);
    setInitialCoins(coins);
    setPlayers(startPlayers);
    setPot(count);
    setTurn(0);
    setRounds(0);
    setLastRoll(null);
    setTargetPos(null);
    setWinner(null);
    setPhase('ready');
    stateRef.current.moveQueue = [];
    stateRef.current.activeMove = null;
    stateRef.current.particles = [];
    setStatusMsg(`Turno de ${PLAYER_THEMES[0].icon} ${PLAYER_THEMES[0].name} • ¡Gira el dado!`);
    setMode('playing');
  };

  const spawnFloatingText = (cellNum, text, color = '#fde047') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const vw = canvas.clientWidth;
    const vh = canvas.clientHeight;
    const padX = 8;
    const padY = 6;
    const cellW = (vw - padX * 2) / COLS;
    const cellH = (vh - padY * 2) / ROWS;
    const { row, col } = getCellGridPos(cellNum);
    const x = padX + col * cellW + cellW / 2;
    const y = padY + row * cellH + cellH / 2;
    stateRef.current.particles.push({ x, y, vx: 0, vy: -0.9, text, color, life: 55 });
  };

  const finalizeLanding = useCallback(
    (finalPos) => {
      const nextPlayers = stateRef.current.players.map((p) => ({ ...p }));
      let nextPot = pot;
      const cur = nextPlayers[turn];
      cur.pos = finalPos;

      const sp = BOARD[cur.pos - 1];
      let note = `${cur.icon} cayó en ${cur.pos}`;

      if (sp.type === 'pon') {
        const pay = Math.min(cur.coins, sp.value);
        cur.coins -= pay;
        nextPot += pay;
        note += ` (Pon ${pay})`;
        spawnFloatingText(cur.pos, `-${pay} 🪙`, '#fca5a5');
      } else if (sp.type === 'toma') {
        const take = Math.min(nextPot, sp.value);
        cur.coins += take;
        nextPot -= take;
        note += ` (Toma ${take})`;
        spawnFloatingText(cur.pos, `+${take} 🪙`, '#86efac');
      } else if (sp.type === 'todos') {
        nextPlayers.forEach((p) => {
          if (!p.out && p.coins > 0) {
            p.coins -= 1;
            nextPot += 1;
          }
        });
        note += ' (¡Todos ponen 1!)';
        spawnFloatingText(cur.pos, 'TODOS -1', '#fde047');
      } else if (sp.type === 'todo') {
        cur.coins += nextPot;
        nextPot = 0;
        nextPlayers.forEach((p) => {
          if (!p.out && p.coins > 0) {
            p.coins -= 1;
            nextPot += 1;
          }
        });
        note += ' (¡TOMA TODO!)';
        spawnFloatingText(cur.pos, '¡TOMA TODO!', '#fef08a');
      } else if (sp.type === 'finish') {
        cur.coins += nextPot;
        nextPot = 0;
        spawnFloatingText(cur.pos, '🏆 ¡META!', '#fef08a');
      }

      nextPlayers.forEach((p) => {
        if (p.coins <= 0) p.out = true;
      });

      setPlayers(nextPlayers);
      setPot(nextPot);
      setRounds((r) => r + 1);
      setTargetPos(null);

      const alive = nextPlayers.filter((p) => !p.out);
      if (sp.type === 'finish' || alive.length <= 1) {
        const champ = sp.type === 'finish' ? cur : (alive[0] || cur);
        setWinner(champ);
        setMode('won');
        setPhase('ready');
        onSaveProgress?.({
          score: champ.coins * 15,
          passedLevel: 1,
          starsEarned: 3,
        });
        return;
      }

      let nextTurn = (turn + 1) % nextPlayers.length;
      while (nextPlayers[nextTurn].out) {
        nextTurn = (nextTurn + 1) % nextPlayers.length;
      }
      setTurn(nextTurn);
      setPhase('ready');
      setStatusMsg(`${note} • Turno de ${nextPlayers[nextTurn].icon} ${nextPlayers[nextTurn].name}`);
    },
    [pot, turn, onSaveProgress]
  );

  // Al tocar la casilla iluminada, encolar saltos paso a paso + escalera/trampa
  const startStepAnimation = useCallback(
    (destPos) => {
      const s = stateRef.current;
      const cur = s.players[s.turn];
      if (!cur) return;

      const queue = [];
      for (let step = cur.pos + 1; step <= destPos; step++) {
        queue.push({ from: step - 1, to: step, isSlide: false });
      }

      const landSp = BOARD[destPos - 1];
      if (landSp.type === 'ladder') {
        queue.push({ from: destPos, to: landSp.to, isSlide: true, label: '🪜 ¡SUBES!' });
      } else if (landSp.type === 'trap') {
        queue.push({ from: destPos, to: landSp.to, isSlide: true, label: '❄️ ¡TRAMPA!' });
      }

      s.moveQueue = queue;
      s.activeMove = null;
      setPhase('moving');
      setTargetPos(null);
      setStatusMsg(`${cur.icon} saltando hasta la casilla ${destPos}...`);
    },
    []
  );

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

    // Área táctil generosa alrededor de la casilla iluminada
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

      // Fondo navideño
      const bg = ctx.createLinearGradient(0, 0, 0, vh);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.5, '#14532d');
      bg.addColorStop(1, '#052e16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      // Nieve
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      s.snow.forEach((f) => {
        f.y += f.s;
        if (f.y > 1) {
          f.y = -0.02;
          f.x = Math.random();
        }
        ctx.beginPath();
        ctx.arc(f.x * vw, f.y * vh, f.r, 0, Math.PI * 2);
        ctx.fill();
      });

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

      // Dibujar las 60 casillas
      BOARD.forEach((sp) => {
        const { row, col } = getCellGridPos(sp.num);
        const x = padX + col * cellW + 2;
        const y = padY + row * cellH + 2;
        const w = cellW - 4;
        const h = cellH - 4;

        const isTarget = s.phase === 'awaiting_tap' && s.targetPos === sp.num;

        const g = ctx.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, isTarget ? '#fef08a' : sp.light);
        g.addColorStop(0.4, isTarget ? '#eab308' : sp.color);
        g.addColorStop(1, isTarget ? '#854d0e' : '#0f172a');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 6);
        ctx.fill();

        if (isTarget) {
          const pulse = 2.5 + Math.sin(s.frame * 0.18) * 1.5;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = pulse;
          ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.fillStyle = isTarget ? '#0f172a' : 'rgba(255,255,255,0.9)';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(String(sp.num), x + 3, y + 2);

        ctx.fillStyle = isTarget ? '#0f172a' : '#ffffff';
        ctx.font = 'bold 8.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isTarget ? 'TOCA' : sp.label, x + w / 2, y + h * 0.5);
        ctx.font = 'bold 9.5px sans-serif';
        ctx.fillText(isTarget ? 'AQUÍ' : sp.sub, x + w / 2, y + h * 0.78);
      });

      // Escaleras
      Object.entries(LADDERS).forEach(([fromStr, to]) => {
        const p1 = getCenter(Number(fromStr));
        const p2 = getCenter(to);
        ctx.save();
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.85)';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
      });

      // Trampas
      Object.entries(TRAPS).forEach(([fromStr, to]) => {
        const p1 = getCenter(Number(fromStr));
        const p2 = getCenter(to);
        ctx.save();
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
        ctx.lineWidth = 3;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
      });

      // Actualizar animación de salto / deslizamiento
      if (s.phase === 'moving') {
        if (!s.activeMove && s.moveQueue.length > 0) {
          const next = s.moveQueue.shift();
          s.activeMove = { playerIdx: s.turn, ...next, t: 0 };
          if (next.label) spawnFloatingText(next.from, next.label, next.to > next.from ? '#6ee7b7' : '#fca5a5');
        }
        if (s.activeMove) {
          const stepSpeed = s.activeMove.isSlide ? 0.032 : 0.075;
          s.activeMove.t += stepSpeed;
          if (s.activeMove.t >= 1) {
            const reached = s.activeMove.to;
            const curPlayers = s.players.map((p, idx) =>
              idx === s.activeMove.playerIdx ? { ...p, pos: reached } : p
            );
            s.players = curPlayers;
            s.activeMove = null;
            if (s.moveQueue.length === 0) {
              setTimeout(() => finalizeLanding(reached), 40);
            }
          }
        }
      }

      // Dibujar fichas con balanceo y salto parabólico
      s.players.forEach((p, idx) => {
        if (p.out) return;
        let x, y;
        let scale = 1;

        if (s.activeMove && s.activeMove.playerIdx === idx) {
          const a = getCenter(s.activeMove.from);
          const b = getCenter(s.activeMove.to);
          const t = s.activeMove.t;
          x = a.x + (b.x - a.x) * t;
          const jumpArc = s.activeMove.isSlide ? 0 : Math.sin(t * Math.PI) * 18;
          y = a.y + (b.y - a.y) * t - jumpArc;
          scale = s.activeMove.isSlide ? 1.15 : 1 + Math.sin(t * Math.PI) * 0.25;
        } else {
          const c = getCenter(p.pos);
          const sameCell = s.players.filter((o) => !o.out && o.pos === p.pos);
          const k = sameCell.findIndex((o) => o.id === p.id);
          const ox = sameCell.length === 1 ? 0 : (k % 2 === 0 ? -9 : 9);
          const oy = sameCell.length <= 2 ? -4 : (k < 2 ? -9 : 5);
          const bob = idx === s.turn && s.phase === 'ready' ? Math.sin(s.frame * 0.14) * 3 : Math.sin(s.frame * 0.06 + idx) * 1.2;
          x = c.x + ox;
          y = c.y + oy + bob;
        }

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.font = '20px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.icon, 0, 0);
        ctx.restore();
      });

      // Partículas de texto flotante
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

      // Giro del dado
      if (s.phase === 'spinning') {
        s.spinAngle += s.spinSpeed;
        s.spinSpeed *= 0.93;
        if (s.spinSpeed < 0.05) {
          s.spinSpeed = 0;
          const roll = s.pendingRoll;
          const cur = s.players[s.turn];
          const dest = Math.min(TOTAL, cur.pos + roll);
          setLastRoll(roll);
          setTargetPos(dest);
          setPhase('awaiting_tap');
          setStatusMsg(`${cur.icon} sacó ${roll} → ¡Toca la casilla ${dest} en el tablero!`);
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
    setStatusMsg('¡Girando el dado...!');
  };

  if (mode === 'menu') {
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🎄</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Pirinola Escalera 3D</h2>
          <p style={{ margin: '6px 0 14px', fontSize: '13px', color: '#64748b' }}>
            60 casillas • Toca tu casilla destino • Saltos animados
          </p>

          <div style={{ marginBottom: '12px' }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
              Jugadores:
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
              {[2, 3, 4].map((c) => (
                <button
                  key={c}
                  onClick={() => setPlayerCount(c)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '10px',
                    border: playerCount === c ? '2px solid #dc2626' : '1px solid #cbd5e1',
                    backgroundColor: playerCount === c ? '#fee2e2' : '#f8fafc',
                    color: playerCount === c ? '#991b1b' : '#334155',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                  }}
                >
                  {c} Jug.
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
              Monedas iniciales:
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {COIN_PRESETS.map((amount) => (
                <button
                  key={amount}
                  onClick={() => setInitialCoins(amount)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    border: initialCoins === amount ? '2px solid #d97706' : '1px solid #cbd5e1',
                    backgroundColor: initialCoins === amount ? '#fef3c7' : '#f8fafc',
                    color: initialCoins === amount ? '#92400e' : '#334155',
                    fontWeight: 'bold',
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  🪙 {amount}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button onClick={() => startGame(playerCount, initialCoins)} style={{ ...primaryBtn, backgroundColor: '#dc2626' }}>
              ▶ Iniciar ({playerCount} Jug. • 🪙 {initialCoins})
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
        <span style={{ color: '#fef08a' }}>🪙 Bote: {pot}</span>
        <span style={{ fontSize: '12px', color: '#bbf7d0' }}>Giros: {rounds}</span>
      </div>

      <div style={{ display: 'flex', gap: '6px', padding: '4px 8px', justifyContent: 'center', backgroundColor: '#052e16' }}>
        {players.map((p, idx) => (
          <div
            key={p.id}
            style={{
              flex: 1,
              minWidth: '64px',
              padding: '4px',
              borderRadius: '8px',
              border: turn === idx && mode === 'playing' ? '2px solid #fde047' : '1px solid rgba(255,255,255,0.2)',
              backgroundColor: p.out ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.1)',
              opacity: p.out ? 0.45 : 1,
              fontSize: '10px',
            }}
          >
            <div>{p.icon} <strong>{p.name}</strong></div>
            <div style={{ color: '#fde047', fontWeight: 'bold' }}>🪙 {p.coins} • C{p.pos}</div>
          </div>
        ))}
      </div>

      <div style={{ padding: '4px 8px', fontSize: '11px', fontWeight: 'bold', color: phase === 'awaiting_tap' ? '#fef08a' : '#bbf7d0', backgroundColor: '#052e16' }}>
        {statusMsg}
      </div>

      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasTap}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'manipulation', cursor: phase === 'awaiting_tap' ? 'pointer' : 'default' }}
        />
      </div>

      {mode === 'playing' && (
        <div style={{ padding: '8px 12px 14px', backgroundColor: '#052e16', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #fca5a5, #dc2626)',
            border: '2px solid #fde047',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            fontWeight: 'bold',
            color: '#fff',
            flexShrink: 0,
          }}>
            {phase === 'spinning' ? '🎲' : (lastRoll || '?')}
          </div>
          <button
            onClick={handleSpin}
            disabled={phase !== 'ready'}
            style={{
              ...primaryBtn,
              flex: 1,
              backgroundColor: phase === 'ready' ? '#eab308' : '#334155',
              color: phase === 'ready' ? '#0f172a' : '#cbd5e1',
              fontSize: '14px',
            }}
          >
            {phase === 'spinning'
              ? 'Girando dado...'
              : phase === 'awaiting_tap'
              ? `👆 Toca la casilla ${targetPos}`
              : phase === 'moving'
              ? 'Moviendo ficha...'
              : `🎲 Girar (${players[turn]?.icon} ${players[turn]?.name})`}
          </button>
        </div>
      )}

      {mode === 'won' && winner && (
        <div style={{ padding: '12px', backgroundColor: '#052e16' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#fef08a', margin: '0 0 8px' }}>
            🎉 ¡Gana {winner.icon} {winner.name} con {winner.coins} monedas!
          </p>
          <button onClick={() => startGame(playerCount, initialCoins)} style={{ ...primaryBtn, backgroundColor: '#dc2626', width: '100%' }}>
            🔄 Jugar otra ronda
          </button>
        </div>
      )}
    </div>
  );
}

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #7f1d1d 0%, #052e16 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.4)' };
const playScreenStyle = { flex: 1, width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#052e16', color: '#f8fafc', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', overflow: 'hidden' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '6px 10px', backgroundColor: '#052e16' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #166534', backgroundColor: '#14532d', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
