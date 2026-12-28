import { useState, useEffect, useRef, useCallback } from 'react';

// Orden exacto de la espiral navideña (34 casillas, de afuera hacia el centro)
const SPIRAL_SPACES = [
  // Columna izquierda bajando
  { id: 0, label: 'PON', sub: '1', type: 'pon', value: 1, color: '#dc2626', light: '#fca5a5' },
  { id: 1, label: 'PON', sub: '2', type: 'pon', value: 2, color: '#b91c1c', light: '#fecaca' },
  { id: 2, label: 'TODOS', sub: 'PONEN', type: 'todos', value: 1, color: '#d97706', light: '#fde047' },
  { id: 3, label: 'PON', sub: '4', type: 'pon', value: 4, color: '#991b1b', light: '#fca5a5' },
  { id: 4, label: 'TIRA', sub: '🎲', type: 'reroll', value: 0, color: '#0284c7', light: '#bae6fd' },
  { id: 5, label: 'PON', sub: '3', type: 'pon', value: 3, color: '#b91c1c', light: '#fecaca' },
  // Fila inferior hacia la derecha
  { id: 6, label: 'TODOS', sub: 'PONEN', type: 'todos', value: 1, color: '#d97706', light: '#fde047' },
  { id: 7, label: 'TOMA', sub: '2', type: 'toma', value: 2, color: '#16a34a', light: '#86efac' },
  { id: 8, label: 'VUELVE', sub: '⭐', type: 'reroll', value: 0, color: '#eab308', light: '#fef08a' },
  { id: 9, label: 'TODOS', sub: 'PONEN', type: 'todos', value: 1, color: '#d97706', light: '#fde047' },
  { id: 10, label: 'PON', sub: '1', type: 'pon', value: 1, color: '#dc2626', light: '#fca5a5' },
  { id: 11, label: 'INICIO', sub: '↩', type: 'start', value: 0, color: '#7c3aed', light: '#ddd6fe' },
  { id: 12, label: 'TOMA', sub: '2', type: 'toma', value: 2, color: '#16a34a', light: '#86efac' },
  // Columna derecha subiendo
  { id: 13, label: 'PON', sub: '1', type: 'pon', value: 1, color: '#dc2626', light: '#fca5a5' },
  { id: 14, label: 'TIRA', sub: '🎲', type: 'reroll', value: 0, color: '#0284c7', light: '#bae6fd' },
  { id: 15, label: 'CAMBIA', sub: '⇄', type: 'swap', value: 0, color: '#0d9488', light: '#99f6e4' },
  { id: 16, label: 'PON', sub: '2', type: 'pon', value: 2, color: '#b91c1c', light: '#fecaca' },
  { id: 17, label: 'TODOS', sub: 'PONEN', type: 'todos', value: 1, color: '#d97706', light: '#fde047' },
  { id: 18, label: 'PON', sub: '2', type: 'pon', value: 2, color: '#b91c1c', light: '#fecaca' },
  // Fila superior hacia la izquierda
  { id: 19, label: 'INICIO', sub: '↩', type: 'start', value: 0, color: '#7c3aed', light: '#ddd6fe' },
  { id: 20, label: 'PON', sub: '2', type: 'pon', value: 2, color: '#b91c1c', light: '#fecaca' },
  { id: 21, label: 'VUELVE', sub: '⭐', type: 'reroll', value: 0, color: '#eab308', light: '#fef08a' },
  { id: 22, label: 'PIERDE', sub: '⊘', type: 'skip', value: 0, color: '#475569', light: '#cbd5e1' },
  { id: 23, label: 'PON', sub: '1', type: 'pon', value: 1, color: '#dc2626', light: '#fca5a5' },
  // Segunda vuelta interior
  { id: 24, label: 'TIRA', sub: '🎲', type: 'reroll', value: 0, color: '#0284c7', light: '#bae6fd' },
  { id: 25, label: 'PON', sub: '1', type: 'pon', value: 1, color: '#dc2626', light: '#fca5a5' },
  { id: 26, label: 'CAMBIA', sub: '⇄', type: 'swap', value: 0, color: '#0d9488', light: '#99f6e4' },
  { id: 27, label: 'INICIO', sub: '↩', type: 'start', value: 0, color: '#7c3aed', light: '#ddd6fe' },
  { id: 28, label: 'TOMA', sub: '2', type: 'toma', value: 2, color: '#16a34a', light: '#86efac' },
  { id: 29, label: 'TODOS', sub: 'PONEN', type: 'todos', value: 1, color: '#d97706', light: '#fde047' },
  { id: 30, label: 'CAMBIA', sub: '⇄', type: 'swap', value: 0, color: '#0d9488', light: '#99f6e4' },
  { id: 31, label: 'TOMA', sub: '1', type: 'toma', value: 1, color: '#15803d', light: '#bbf7d0' },
  { id: 32, label: 'PIERDE', sub: '⊘', type: 'skip', value: 0, color: '#475569', light: '#cbd5e1' },
  { id: 33, label: 'TOMA', sub: 'TODO', type: 'todo', value: 0, color: '#eab308', light: '#fef9c3' },
];

const TOTAL = SPIRAL_SPACES.length;

const PLAYER_THEMES = [
  { name: 'Santa', icon: '🎅', color: '#ef4444' },
  { name: 'Reno', icon: '🦌', color: '#f59e0b' },
  { name: 'Árbol', icon: '🎄', color: '#22c55e' },
  { name: 'Nieve', icon: '⛄', color: '#38bdf8' },
];

const COIN_PRESETS = [20, 30, 50, 100];

// Coordenadas en espiral cuadrada/redondeada fiel a tu imagen
const getSpiralCoord = (idx, vw, vh) => {
  const cx = vw / 2;
  const cy = vh / 2;
  const maxR = Math.min(vw, vh) * 0.43;
  const minR = Math.min(vw, vh) * 0.14;
  const turns = 2.15;
  const t = idx / (TOTAL - 1);
  // Empieza arriba-izquierda bajando en sentido antihorario como en tu foto
  const angle = Math.PI * 1.15 - t * turns * Math.PI * 2;
  const r = maxR - (maxR - minR) * t;
  return {
    x: cx + Math.cos(angle) * r,
    y: cy + Math.sin(angle) * r * (vh > vw ? 1.12 : 0.92),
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
  const [phase, setPhase] = useState('ready');
  const [lastRoll, setLastRoll] = useState(null);
  const [targetPos, setTargetPos] = useState(null);
  const [statusMsg, setStatusMsg] = useState('¡Tira el dado para avanzar por la espiral!');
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
    const c = getSpiralCoord(posIdx, canvas.clientWidth, canvas.clientHeight);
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
    const c = getSpiralCoord(targetPos, rect.width, rect.height);
    if (Math.hypot(tx - c.x, ty - c.y) <= 36) {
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

      // Camino de la espiral
      ctx.strokeStyle = 'rgba(185, 28, 28, 0.35)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      SPIRAL_SPACES.forEach((_, idx) => {
        const c = getSpiralCoord(idx, vw, vh);
        if (idx === 0) ctx.moveTo(c.x, c.y);
        else ctx.lineTo(c.x, c.y);
      });
      ctx.stroke();

      // Arbolito navideño en el centro
      const iconSize = Math.max(36, Math.floor(Math.min(vw, vh) * 0.12));
      ctx.font = `${iconSize}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🎄', vw / 2, vh / 2 + 4);

      // Casillas de la espiral
      const tileR = Math.max(19, Math.min(vw, vh) * 0.056);
      SPIRAL_SPACES.forEach((sp, idx) => {
        const c = getSpiralCoord(idx, vw, vh);
        const isTarget = s.phase === 'awaiting_tap' && s.targetPos === idx;

        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.arc(c.x + 2, c.y + 3, tileR, 0, Math.PI * 2);
        ctx.fill();

        const g = ctx.createRadialGradient(c.x - 4, c.y - 4, 2, c.x, c.y, tileR);
        g.addColorStop(0, isTarget ? '#fef08a' : sp.light);
        g.addColorStop(0.65, isTarget ? '#eab308' : sp.color);
        g.addColorStop(1, '#0f172a');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(c.x, c.y, tileR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isTarget ? '#ffffff' : 'rgba(255,255,255,0.75)';
        ctx.lineWidth = isTarget ? 2.5 + Math.sin(s.frame * 0.2) * 1.5 : 1.2;
        ctx.stroke();

        ctx.fillStyle = isTarget ? '#0f172a' : '#ffffff';
        ctx.font = `bold ${Math.max(6.5, Math.floor(tileR * 0.34))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isTarget ? 'TOCA' : sp.label, c.x, c.y - tileR * 0.22);
        ctx.fillText(isTarget ? 'AQUÍ' : sp.sub, c.x, c.y + tileR * 0.22);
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

      // Fichas
      s.players.forEach((p, idx) => {
        if (p.out) return;
        let x, y;
        if (s.activeMove && s.activeMove.playerIdx === idx) {
          const a = getSpiralCoord(s.activeMove.from, vw, vh);
          const b = getSpiralCoord(s.activeMove.to, vw, vh);
          const t = s.activeMove.t;
          x = a.x + (b.x - a.x) * t;
          y = a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 16;
        } else {
          const c = getSpiralCoord(p.pos, vw, vh);
          const bob = idx === s.turn && s.phase === 'ready' ? Math.sin(s.frame * 0.14) * 3 : 0;
          x = c.x + (idx % 2 === 0 ? -7 : 7);
          y = c.y - 10 + bob;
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
          <h2 style={{ margin: 0, color: '#0f172a' }}>Pirinola Espiral Navideña</h2>
          <p style={{ margin: '6px 0 14px', fontSize: '13px', color: '#64748b' }}>
            Tablero clásico en espiral hacia el arbolito y ¡Toma Todo!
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
