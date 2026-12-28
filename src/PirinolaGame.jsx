import { useState, useEffect, useRef, useCallback } from 'react';

// Espiral rectangular de 34 casillas (de afuera hacia el centro)
// Mapeadas en una cuadrícula de 7 columnas x 7 filas (0..6, 0..6)
const GRID = 7;

const SPIRAL_SPACES = [
  // Columna izquierda bajando (c=0, r=0..6)
  { id: 0, r: 0, c: 0, label: 'PON', sub: '1', type: 'pon', value: 1, color: '#dc2626', light: '#fca5a5' },
  { id: 1, r: 1, c: 0, label: 'PON', sub: '2', type: 'pon', value: 2, color: '#b91c1c', light: '#fecaca' },
  { id: 2, r: 2, c: 0, label: 'TODOS', sub: 'PONEN', type: 'todos', value: 1, color: '#d97706', light: '#fde047' },
  { id: 3, r: 3, c: 0, label: 'PON', sub: '4', type: 'pon', value: 4, color: '#991b1b', light: '#fca5a5' },
  { id: 4, r: 4, c: 0, label: 'TIRA', sub: '🎲', type: 'reroll', value: 0, color: '#0284c7', light: '#bae6fd' },
  { id: 5, r: 5, c: 0, label: 'PON', sub: '3', type: 'pon', value: 3, color: '#b91c1c', light: '#fecaca' },
  { id: 6, r: 6, c: 0, label: 'TODOS', sub: 'PONEN', type: 'todos', value: 1, color: '#d97706', light: '#fde047' },

  // Fila inferior hacia la derecha (r=6, c=1..6)
  { id: 7, r: 6, c: 1, label: 'TOMA', sub: '2', type: 'toma', value: 2, color: '#16a34a', light: '#86efac' },
  { id: 8, r: 6, c: 2, label: 'VUELVE', sub: '⭐', type: 'reroll', value: 0, color: '#eab308', light: '#fef08a' },
  { id: 9, r: 6, c: 3, label: 'TODOS', sub: 'PONEN', type: 'todos', value: 1, color: '#d97706', light: '#fde047' },
  { id: 10, r: 6, c: 4, label: 'PON', sub: '1', type: 'pon', value: 1, color: '#dc2626', light: '#fca5a5' },
  { id: 11, r: 6, c: 5, label: 'INICIO', sub: '↩', type: 'start', value: 0, color: '#7c3aed', light: '#ddd6fe' },
  { id: 12, r: 6, c: 6, label: 'TOMA', sub: '2', type: 'toma', value: 2, color: '#16a34a', light: '#86efac' },

  // Columna derecha subiendo (c=6, r=5..0)
  { id: 13, r: 5, c: 6, label: 'PON', sub: '1', type: 'pon', value: 1, color: '#dc2626', light: '#fca5a5' },
  { id: 14, r: 4, c: 6, label: 'TIRA', sub: '🎲', type: 'reroll', value: 0, color: '#0284c7', light: '#bae6fd' },
  { id: 15, r: 3, c: 6, label: 'CAMBIA', sub: '⇄', type: 'swap', value: 0, color: '#0d9488', light: '#99f6e4' },
  { id: 16, r: 2, c: 6, label: 'PON', sub: '2', type: 'pon', value: 2, color: '#b91c1c', light: '#fecaca' },
  { id: 17, r: 1, c: 6, label: 'TODOS', sub: 'PONEN', type: 'todos', value: 1, color: '#d97706', light: '#fde047' },
  { id: 18, r: 0, c: 6, label: 'PON', sub: '2', type: 'pon', value: 2, color: '#b91c1c', light: '#fecaca' },

  // Fila superior hacia la izquierda (r=0, c=5..1)
  { id: 19, r: 0, c: 5, label: 'INICIO', sub: '↩', type: 'start', value: 0, color: '#7c3aed', light: '#ddd6fe' },
  { id: 20, r: 0, c: 4, label: 'PON', sub: '2', type: 'pon', value: 2, color: '#b91c1c', light: '#fecaca' },
  { id: 21, r: 0, c: 3, label: 'VUELVE', sub: '⭐', type: 'reroll', value: 0, color: '#eab308', light: '#fef08a' },
  { id: 22, r: 0, c: 2, label: 'PIERDE', sub: '⊘', type: 'skip', value: 0, color: '#475569', light: '#cbd5e1' },
  { id: 23, r: 0, c: 1, label: 'PON', sub: '1', type: 'pon', value: 1, color: '#dc2626', light: '#fca5a5' },

  // Segunda vuelta interior: columna izquierda bajando (c=1, r=1..5)
  { id: 24, r: 1, c: 1, label: 'TIRA', sub: '🎲', type: 'reroll', value: 0, color: '#0284c7', light: '#bae6fd' },
  { id: 25, r: 2, c: 1, label: 'PON', sub: '1', type: 'pon', value: 1, color: '#dc2626', light: '#fca5a5' },
  { id: 26, r: 3, c: 1, label: 'CAMBIA', sub: '⇄', type: 'swap', value: 0, color: '#0d9488', light: '#99f6e4' },
  { id: 27, r: 4, c: 1, label: 'INICIO', sub: '↩', type: 'start', value: 0, color: '#7c3aed', light: '#ddd6fe' },
  { id: 28, r: 5, c: 1, label: 'TOMA', sub: '2', type: 'toma', value: 2, color: '#16a34a', light: '#86efac' },

  // Segunda vuelta interior: fila inferior hacia la derecha (r=5, c=2..5)
  { id: 29, r: 5, c: 2, label: 'TODOS', sub: 'PONEN', type: 'todos', value: 1, color: '#d97706', light: '#fde047' },
  { id: 30, r: 5, c: 3, label: 'CAMBIA', sub: '⇄', type: 'swap', value: 0, color: '#0d9488', light: '#99f6e4' },
  { id: 31, r: 5, c: 4, label: 'TOMA', sub: '1', type: 'toma', value: 1, color: '#15803d', light: '#bbf7d0' },
  { id: 32, r: 5, c: 5, label: 'PIERDE', sub: '⊘', type: 'skip', value: 0, color: '#475569', light: '#cbd5e1' },

  // Meta en el centro (r=3, c=3) junto al arbolito
  { id: 33, r: 4, c: 5, label: 'TOMA', sub: 'TODO', type: 'todo', value: 0, color: '#eab308', light: '#fef9c3' },
];

const TOTAL = SPIRAL_SPACES.length;

const PLAYER_THEMES = [
  { name: 'Santa', icon: '🎅', color: '#ef4444' },
  { name: 'Reno', icon: '🦌', color: '#f59e0b' },
  { name: 'Árbol', icon: '🎄', color: '#22c55e' },
  { name: 'Nieve', icon: '⛄', color: '#38bdf8' },
];

const COIN_PRESETS = [20, 30, 50, 100];

const getBoardMetrics = (vw, vh) => {
  const padX = 10;
  const padY = 10;
  const boardW = vw - padX * 2;
  const boardH = vh - padY * 2;
  const cellW = boardW / GRID;
  const cellH = boardH / GRID;
  return { padX, padY, cellW, cellH };
};

const getCellCenter = (idx, vw, vh) => {
  const sp = SPIRAL_SPACES[idx];
  const { padX, padY, cellW, cellH } = getBoardMetrics(vw, vh);
  return {
    x: padX + sp.c * cellW + cellW / 2,
    y: padY + sp.r * cellH + cellH / 2,
  };
};

export default function PirinolaEspiralGame({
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
  const [phase, setPhase] = useState('ready'); // ready | spinning | awaiting_tap | moving
  const [lastRoll, setLastRoll] = useState(null);
  const [targetPos, setTargetPos] = useState(null);
  const [statusMsg, setStatusMsg] = useState('¡Tira el dado para avanzar por la espiral rectangular!');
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

  const startGame = (count = playerCount, coins = initialCoins) => {
    const startPlayers = Array.from({ length: count }, (_, i) => ({
      id: i,
      name: PLAYER_THEMES[i].name,
      icon: PLAYER_THEMES[i].icon,
      color: PLAYER_THEMES[i].color,
      coins: coins - 1,
      pos: 0,
      skipNext: false,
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
    setStatusMsg(`Turno de ${PLAYER_THEMES[0].icon} ${PLAYER_THEMES[0].name} • ¡Tira el dado!`);
    setMode('playing');
  };

  const spawnText = (posIdx, text, color = '#fde047') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const c = getCellCenter(posIdx, canvas.clientWidth, canvas.clientHeight);
    stateRef.current.particles.push({ x: c.x, y: c.y, vy: -0.9, text, color, life: 55 });
  };

  const finalizeLanding = useCallback(
    (finalPos) => {
      const nextPlayers = stateRef.current.players.map((p) => ({ ...p }));
      let nextPot = pot;
      const cur = nextPlayers[turn];
      cur.pos = finalPos;
      const sp = SPIRAL_SPACES[cur.pos];
      let note = `${cur.icon} cayó en ${sp.label} ${sp.sub}`;
      let extraTurn = false;

      if (sp.type === 'pon') {
        const pay = Math.min(cur.coins, sp.value);
        cur.coins -= pay;
        nextPot += pay;
        spawnText(cur.pos, `-${pay} 🪙`, '#fca5a5');
      } else if (sp.type === 'toma') {
        const take = Math.min(nextPot, sp.value);
        cur.coins += take;
        nextPot -= take;
        spawnText(cur.pos, `+${take} 🪙`, '#86efac');
      } else if (sp.type === 'todos') {
        nextPlayers.forEach((p) => {
          if (!p.out && p.coins > 0) {
            p.coins -= 1;
            nextPot += 1;
          }
        });
        spawnText(cur.pos, 'TODOS -1', '#fde047');
      } else if (sp.type === 'todo') {
        cur.coins += nextPot;
        nextPot = 0;
        nextPlayers.forEach((p) => {
          if (!p.out && p.coins > 0) {
            p.coins -= 1;
            nextPot += 1;
          }
        });
        spawnText(cur.pos, '¡TOMA TODO!', '#fef08a');
      } else if (sp.type === 'start') {
        cur.pos = 0;
        note = `${cur.icon} ¡Regresa al inicio!`;
        spawnText(0, '↩ INICIO', '#ddd6fe');
      } else if (sp.type === 'reroll') {
        extraTurn = true;
        note = `${cur.icon} ¡Vuelve a tirar!`;
        spawnText(cur.pos, '⭐ EXTRA', '#fef08a');
      } else if (sp.type === 'skip') {
        cur.skipNext = true;
        note = `${cur.icon} pierde el siguiente turno`;
        spawnText(cur.pos, '⊘ PIERDE', '#cbd5e1');
      } else if (sp.type === 'swap') {
        const others = nextPlayers.filter((p) => !p.out && p.id !== cur.id);
        if (others.length > 0) {
          const other = others[Math.floor(Math.random() * others.length)];
          const temp = cur.pos;
          cur.pos = other.pos;
          other.pos = temp;
          note = `${cur.icon} cambió de lugar con ${other.icon}`;
          spawnText(cur.pos, '⇄ CAMBIO', '#99f6e4');
        }
      }

      nextPlayers.forEach((p) => {
        if (p.coins <= 0) p.out = true;
      });

      setPlayers(nextPlayers);
      setPot(nextPot);
      setRounds((r) => r + 1);
      setTargetPos(null);

      const alive = nextPlayers.filter((p) => !p.out);
      if (alive.length <= 1 || cur.pos === TOTAL - 1) {
        const champ = cur.pos === TOTAL - 1 ? cur : (alive[0] || cur);
        setWinner(champ);
        setMode('won');
        setPhase('ready');
        onSaveProgress?.({ score: champ.coins * 15, passedLevel: 1, starsEarned: 3 });
        return;
      }

      let nextTurn = extraTurn && !cur.out ? turn : (turn + 1) % nextPlayers.length;
      while (nextPlayers[nextTurn].out || nextPlayers[nextTurn].skipNext) {
        if (nextPlayers[nextTurn].skipNext) nextPlayers[nextTurn].skipNext = false;
        nextTurn = (nextTurn + 1) % nextPlayers.length;
      }

      setPlayers(nextPlayers);
      setTurn(nextTurn);
      setPhase('ready');
      setStatusMsg(`${note} • Turno de ${nextPlayers[nextTurn].icon} ${nextPlayers[nextTurn].name}`);
    },
    [pot, turn, onSaveProgress]
  );

  const startStepAnimation = useCallback((destPos) => {
    const s = stateRef.current;
    const cur = s.players[s.turn];
    if (!cur) return;
    const queue = [];
    for (let step = cur.pos + 1; step <= destPos; step++) {
      queue.push({ from: step - 1, to: step });
    }
    s.moveQueue = queue;
    s.activeMove = null;
    setPhase('moving');
    setTargetPos(null);
    setStatusMsg(`${cur.icon} saltando por la espiral...`);
  }, []);

  const handleCanvasTap = (e) => {
    if (mode !== 'playing' || phase !== 'awaiting_tap' || targetPos === null || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const tx = e.clientX - rect.left;
    const ty = e.clientY - rect.top;
    const sp = SPIRAL_SPACES[targetPos];
    const { padX, padY, cellW, cellH } = getBoardMetrics(rect.width, rect.height);
    const x = padX + sp.c * cellW;
    const y = padY + sp.r * cellH;

    if (tx >= x - 8 && tx <= x + cellW + 8 && ty >= y - 8 && ty <= y + cellH + 8) {
      startStepAnimation(targetPos);
    } else {
      setStatusMsg('¡Toca la casilla amarilla que brilla!');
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

      // Fondo crema/cálido navideño
      const bg = ctx.createRadialGradient(vw / 2, vh / 2, 16, vw / 2, vh / 2, Math.max(vw, vh) * 0.72);
      bg.addColorStop(0, '#fffbeb');
      bg.addColorStop(0.55, '#fde68a');
      bg.addColorStop(1, '#78350f');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      const { padX, padY, cellW, cellH } = getBoardMetrics(vw, vh);

      // Camino conector rectangular
      ctx.strokeStyle = 'rgba(185, 28, 28, 0.35)';
      ctx.lineWidth = Math.min(cellW, cellH) * 0.25;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      SPIRAL_SPACES.forEach((_, idx) => {
        const c = getCellCenter(idx, vw, vh);
        if (idx === 0) ctx.moveTo(c.x, c.y);
        else ctx.lineTo(c.x, c.y);
      });
      ctx.stroke();

      // Panel central navideño (r=2..4, c=2..4)
      const centerX = padX + 2 * cellW + 4;
      const centerY = padY + 2 * cellH + 4;
      const centerW = 3 * cellW - 8;
      const centerH = 3 * cellH - 8;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.roundRect(centerX, centerY, centerW, centerH, 16);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.font = `${Math.max(42, Math.floor(Math.min(centerW, centerH) * 0.52))}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🎄', centerX + centerW / 2, centerY + centerH * 0.48);
      ctx.fillStyle = '#991b1b';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('¡TOMA TODO!', centerX + centerW / 2, centerY + centerH * 0.84);

      // Casillas rectangulares de la espiral
      SPIRAL_SPACES.forEach((sp, idx) => {
        const x = padX + sp.c * cellW + 2;
        const y = padY + sp.r * cellH + 2;
        const w = cellW - 4;
        const h = cellH - 4;
        const isTarget = s.phase === 'awaiting_tap' && s.targetPos === idx;

        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 2, w, h, 8);
        ctx.fill();

        const g = ctx.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, isTarget ? '#fef08a' : sp.light);
        g.addColorStop(0.45, isTarget ? '#eab308' : sp.color);
        g.addColorStop(1, isTarget ? '#854d0e' : '#0f172a');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 8);
        ctx.fill();

        ctx.strokeStyle = isTarget ? '#ffffff' : 'rgba(255,255,255,0.75)';
        ctx.lineWidth = isTarget ? 2.5 + Math.sin(s.frame * 0.2) * 1.5 : 1.2;
        ctx.stroke();

        ctx.fillStyle = isTarget ? '#0f172a' : '#ffffff';
        const fSize = Math.max(8, Math.floor(Math.min(w, h) * 0.21));
        ctx.font = `bold ${fSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isTarget ? 'TOCA' : sp.label, x + w / 2, y + h * 0.36);
        ctx.font = `bold ${fSize + 1}px sans-serif`;
        ctx.fillText(isTarget ? 'AQUÍ' : sp.sub, x + w / 2, y + h * 0.68);
      });

      // Animación de saltos
      if (s.phase === 'moving') {
        if (!s.activeMove && s.moveQueue.length > 0) {
          const next = s.moveQueue.shift();
          s.activeMove = { playerIdx: s.turn, ...next, t: 0 };
        }
        if (s.activeMove) {
          s.activeMove.t += 0.085;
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
        if (p.out) return;
        let x, y;
        if (s.activeMove && s.activeMove.playerIdx === idx) {
          const a = getCellCenter(s.activeMove.from, vw, vh);
          const b = getCellCenter(s.activeMove.to, vw, vh);
          const t = s.activeMove.t;
          x = a.x + (b.x - a.x) * t;
          y = a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 16;
        } else {
          const c = getCellCenter(p.pos, vw, vh);
          const bob = idx === s.turn && s.phase === 'ready' ? Math.sin(s.frame * 0.14) * 3 : 0;
          x = c.x + (idx % 2 === 0 ? -9 : 9);
          y = c.y + (idx < 2 ? -10 : 6) + bob;
        }
        ctx.font = '20px serif';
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
          const dest = Math.min(TOTAL - 1, cur.pos + roll);
          setLastRoll(roll);
          setTargetPos(dest);
          setPhase('awaiting_tap');
          setStatusMsg(`${cur.icon} sacó ${roll} → ¡Toca la casilla amarilla!`);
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
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🎄</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Pirinola Espiral Rectangular</h2>
          <p style={{ margin: '6px 0 14px', fontSize: '13px', color: '#64748b' }}>
            Tablero rectangular en espiral hacia el arbolito y ¡Toma Todo!
          </p>

          <div style={{ marginBottom: '12px' }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>Jugadores:</div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
              {[2, 3, 4].map((c) => (
                <button key={c} onClick={() => setPlayerCount(c)} style={{
                  padding: '10px 18px', borderRadius: '10px',
                  border: playerCount === c ? '2px solid #dc2626' : '1px solid #cbd5e1',
                  backgroundColor: playerCount === c ? '#fee2e2' : '#f8fafc',
                  color: playerCount === c ? '#991b1b' : '#334155', fontWeight: 'bold', cursor: 'pointer',
                }}>{c} Jug.</button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>Monedas iniciales:</div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {COIN_PRESETS.map((amount) => (
                <button key={amount} onClick={() => setInitialCoins(amount)} style={{
                  padding: '8px 14px', borderRadius: '10px',
                  border: initialCoins === amount ? '2px solid #d97706' : '1px solid #cbd5e1',
                  backgroundColor: initialCoins === amount ? '#fef3c7' : '#f8fafc',
                  color: initialCoins === amount ? '#92400e' : '#334155', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer',
                }}>🪙 {amount}</button>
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

      <div style={{ display: 'flex', gap: '6px', padding: '4px 8px', justifyContent: 'center', backgroundColor: '#451a03' }}>
        {players.map((p, idx) => (
          <div key={p.id} style={{
            flex: 1, minWidth: '64px', padding: '4px', borderRadius: '8px',
            border: turn === idx && mode === 'playing' ? '2px solid #fde047' : '1px solid rgba(255,255,255,0.2)',
            backgroundColor: p.out ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.1)',
            opacity: p.out ? 0.45 : 1, fontSize: '10px',
          }}>
            <div>{p.icon} <strong>{p.name}</strong></div>
            <div style={{ color: '#fde047', fontWeight: 'bold' }}>🪙 {p.coins}</div>
          </div>
        ))}
      </div>

      <div style={{ padding: '4px 8px', fontSize: '11px', fontWeight: 'bold', color: phase === 'awaiting_tap' ? '#fef08a' : '#fef3c7', backgroundColor: '#451a03' }}>
        {statusMsg}
      </div>

      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas ref={canvasRef} onPointerDown={handleCanvasTap} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'manipulation' }} />
      </div>

      {mode === 'playing' && (
        <div style={{ padding: '8px 12px 14px', backgroundColor: '#451a03', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '52px', height: '52px', borderRadius: '12px',
            background: 'linear-gradient(135deg, #fca5a5, #dc2626)', border: '2px solid #fde047',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: 'bold', color: '#fff', flexShrink: 0,
          }}>
            {phase === 'spinning' ? '🎲' : (lastRoll || '?')}
          </div>
          <button onClick={handleSpin} disabled={phase !== 'ready'} style={{
            ...primaryBtn, flex: 1,
            backgroundColor: phase === 'ready' ? '#eab308' : '#334155',
            color: phase === 'ready' ? '#0f172a' : '#cbd5e1', fontSize: '14px',
          }}>
            {phase === 'spinning' ? 'Tirando dado...' : phase === 'awaiting_tap' ? '👆 Toca la casilla amarilla' : phase === 'moving' ? 'Avanzando...' : `🎲 Tirar (${players[turn]?.icon} ${players[turn]?.name})`}
          </button>
        </div>
      )}

      {mode === 'won' && winner && (
        <div style={{ padding: '12px', backgroundColor: '#451a03' }}>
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

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #7f1d1d 0%, #451a03 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.4)' };
const playScreenStyle = { flex: 1, width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#451a03', color: '#f8fafc', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', overflow: 'hidden' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '6px 10px', backgroundColor: '#451a03' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #78350f', backgroundColor: '#78350f', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
