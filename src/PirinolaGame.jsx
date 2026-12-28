import { useState, useEffect, useRef, useCallback } from 'react';

const BOARD_SPACES = [
  { id: 'salida', label: 'SALIDA', sub: '+2', color: '#16a34a', light: '#86efac', type: 'bonus', value: 2 },
  { id: 'pon1', label: 'PON 1', sub: '🪙', color: '#dc2626', light: '#fca5a5', type: 'pon', value: 1 },
  { id: 'toma1', label: 'TOMA 1', sub: '🪙', color: '#15803d', light: '#bbf7d0', type: 'toma', value: 1 },
  { id: 'avanza', label: 'AVANZA', sub: '+2', color: '#0284c7', light: '#bae6fd', type: 'move', value: 2 },
  { id: 'pon2', label: 'PON 2', sub: '🪙', color: '#b91c1c', light: '#fecaca', type: 'pon', value: 2 },
  { id: 'todos', label: 'TODOS', sub: 'PON 1', color: '#d97706', light: '#fde047', type: 'todos', value: 1 },
  { id: 'toma2', label: 'TOMA 2', sub: '🪙', color: '#16a34a', light: '#86efac', type: 'toma', value: 2 },
  { id: 'retro', label: 'ATRAS', sub: '-2', color: '#7c3aed', light: '#ddd6fe', type: 'move', value: -2 },
  { id: 'todo', label: 'TOMA', sub: 'TODO', color: '#eab308', light: '#fef9c3', type: 'todo', value: 0 },
  { id: 'pon1b', label: 'PON 1', sub: '🪙', color: '#dc2626', light: '#fca5a5', type: 'pon', value: 1 },
  { id: 'descanso', label: 'REPOSO', sub: '❄️', color: '#475569', light: '#cbd5e1', type: 'rest', value: 0 },
  { id: 'toma1b', label: 'TOMA 1', sub: '🪙', color: '#15803d', light: '#bbf7d0', type: 'toma', value: 1 },
  { id: 'pon2b', label: 'PON 2', sub: '🪙', color: '#b91c1c', light: '#fecaca', type: 'pon', value: 2 },
  { id: 'avanza2', label: 'AVANZA', sub: '+3', color: '#0284c7', light: '#bae6fd', type: 'move', value: 3 },
  { id: 'todos2', label: 'TODOS', sub: 'PON 1', color: '#d97706', light: '#fde047', type: 'todos', value: 1 },
  { id: 'retro2', label: 'ATRAS', sub: '-3', color: '#7c3aed', light: '#ddd6fe', type: 'move', value: -3 },
];

const PLAYER_THEMES = [
  { name: 'Santa', icon: '🎅', color: '#ef4444' },
  { name: 'Reno', icon: '🦌', color: '#f59e0b' },
  { name: 'Árbol', icon: '🎄', color: '#22c55e' },
  { name: 'Nieve', icon: '⛄', color: '#38bdf8' },
];

const COIN_PRESETS = [20, 30, 50, 100];

export default function PirinolaGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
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
  const [spinning, setSpinning] = useState(false);
  const [lastRoll, setLastRoll] = useState(null);
  const [statusMsg, setStatusMsg] = useState('¡Toca la pirinola para girar y avanzar!');
  const [winner, setWinner] = useState(null);

  const canvasRef = useRef(null);
  const animRef = useRef({
    angle: 0,
    speed: 0,
    wobble: 0,
    spinning: false,
    pendingRoll: 1,
    snow: Array.from({ length: 24 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 2.2,
      s: 0.0012 + Math.random() * 0.0022,
    })),
  });

  const startGame = (count = playerCount, coins = initialCoins) => {
    const startPlayers = Array.from({ length: count }, (_, i) => ({
      id: i,
      name: PLAYER_THEMES[i].name,
      icon: PLAYER_THEMES[i].icon,
      color: PLAYER_THEMES[i].color,
      coins: coins - 1,
      pos: 0,
      out: false,
    }));
    setPlayerCount(count);
    setInitialCoins(coins);
    setPlayers(startPlayers);
    setPot(count);
    setTurn(0);
    setRounds(0);
    setLastRoll(null);
    setWinner(null);
    setSpinning(false);
    setStatusMsg(`Turno de ${PLAYER_THEMES[0].icon} ${PLAYER_THEMES[0].name} • ¡Gira para avanzar!`);
    setMode('playing');
  };

  const applySpaceEffect = useCallback(
    (roll) => {
      const nextPlayers = players.map((p) => ({ ...p }));
      let nextPot = pot;
      const cur = nextPlayers[turn];
      const total = BOARD_SPACES.length;

      // Avanzar según el giro
      cur.pos = (cur.pos + roll) % total;
      let space = BOARD_SPACES[cur.pos];
      let note = `${cur.icon} avanzó ${roll} a ${space.label}`;

      // Si cae en AVANZA o ATRAS, se mueve una vez más y ejecuta esa casilla
      if (space.type === 'move') {
        const delta = space.value;
        cur.pos = (cur.pos + delta + total) % total;
        const targetSpace = BOARD_SPACES[cur.pos];
        note = `${cur.icon} avanzó ${roll}, ${space.label} (${delta > 0 ? '+' : ''}${delta}) → ${targetSpace.label}`;
        space = targetSpace;
      }

      if (space.type === 'bonus') {
        const take = Math.min(nextPot, space.value);
        cur.coins += take;
        nextPot -= take;
      } else if (space.type === 'pon') {
        const pay = Math.min(cur.coins, space.value);
        cur.coins -= pay;
        nextPot += pay;
      } else if (space.type === 'toma') {
        const take = Math.min(nextPot, space.value);
        cur.coins += take;
        nextPot -= take;
      } else if (space.type === 'todos') {
        nextPlayers.forEach((p) => {
          if (!p.out && p.coins > 0) {
            p.coins -= 1;
            nextPot += 1;
          }
        });
      } else if (space.type === 'todo') {
        cur.coins += nextPot;
        nextPot = 0;
        nextPlayers.forEach((p) => {
          if (!p.out && p.coins > 0) {
            p.coins -= 1;
            nextPot += 1;
          }
        });
      }

      nextPlayers.forEach((p) => {
        if (p.coins <= 0) p.out = true;
      });

      setPlayers(nextPlayers);
      setPot(nextPot);
      setLastRoll(roll);
      setRounds((r) => r + 1);

      const alive = nextPlayers.filter((p) => !p.out);
      if (alive.length <= 1) {
        const champ = alive[0] || cur;
        setWinner(champ);
        setMode('won');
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
      setStatusMsg(`${note} • Turno de ${nextPlayers[nextTurn].icon}`);
    },
    [players, pot, turn, onSaveProgress]
  );

  useEffect(() => {
    if (mode !== 'playing' && mode !== 'won') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const loop = () => {
      const a = animRef.current;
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
      const bg = ctx.createRadialGradient(vw / 2, vh / 2, 20, vw / 2, vh / 2, Math.max(vw, vh) * 0.72);
      bg.addColorStop(0, '#166534');
      bg.addColorStop(0.6, '#14532d');
      bg.addColorStop(1, '#052e16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      // Nieve suave
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      a.snow.forEach((f) => {
        f.y += f.s;
        if (f.y > 1) {
          f.y = -0.02;
          f.x = Math.random();
        }
        ctx.beginPath();
        ctx.arc(f.x * vw, f.y * vh, f.r, 0, Math.PI * 2);
        ctx.fill();
      });

      const cx = vw / 2;
      const cy = vh / 2;
      const minDim = Math.min(vw, vh);
      const boardR = minDim * 0.39;
      const tileSize = Math.max(36, minDim * 0.115);

      // Anillo guía del tablero
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, boardR, 0, Math.PI * 2);
      ctx.stroke();

      // Dibujar las 16 casillas del tablero
      BOARD_SPACES.forEach((sp, idx) => {
        const ang = (idx / BOARD_SPACES.length) * Math.PI * 2 - Math.PI / 2;
        const tx = cx + Math.cos(ang) * boardR;
        const ty = cy + Math.sin(ang) * boardR;

        // Sombra casilla
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.roundRect(tx - tileSize / 2 + 2, ty - tileSize / 2 + 3, tileSize, tileSize, 8);
        ctx.fill();

        // Fondo casilla con volumen
        const tg = ctx.createLinearGradient(tx - tileSize / 2, ty - tileSize / 2, tx + tileSize / 2, ty + tileSize / 2);
        tg.addColorStop(0, sp.light);
        tg.addColorStop(0.35, sp.color);
        tg.addColorStop(1, '#0f172a');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.roundRect(tx - tileSize / 2, ty - tileSize / 2, tileSize, tileSize, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Texto casilla
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.max(8, Math.floor(tileSize * 0.21))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sp.label, tx, ty - tileSize * 0.14);
        ctx.font = `bold ${Math.max(8, Math.floor(tileSize * 0.22))}px sans-serif`;
        ctx.fillText(sp.sub, tx, ty + tileSize * 0.18);

        // Fichas de jugadores que están en esta casilla
        const here = players.filter((p) => !p.out && p.pos === idx);
        here.forEach((p, k) => {
          const offsetX = here.length === 1 ? 0 : (k % 2 === 0 ? -9 : 9);
          const offsetY = here.length <= 2 ? -tileSize * 0.52 : (k < 2 ? -tileSize * 0.62 : -tileSize * 0.38);
          ctx.font = `${Math.max(15, Math.floor(tileSize * 0.44))}px serif`;
          ctx.fillText(p.icon, tx + offsetX, ty + offsetY);
        });
      });

      // Actualizar física de giro de la pirinola en el centro
      if (a.spinning) {
        a.angle += a.speed;
        a.speed *= 0.964;
        a.wobble = Math.sin(a.angle * 0.7) * Math.min(0.18, a.speed * 0.4);
        if (a.speed < 0.03) {
          a.speed = 0;
          a.wobble = 0;
          a.spinning = false;
          setSpinning(false);
          const finalRoll = a.pendingRoll;
          setTimeout(() => applySpaceEffect(finalRoll), 30);
        }
      }

      // Dibujar Pirinola 3D en el centro del tablero
      ctx.save();
      ctx.translate(cx, cy + 16);

      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(a.wobble);

      // Punta
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(-24, -14);
      ctx.lineTo(24, -14);
      ctx.lineTo(0, 10);
      ctx.closePath();
      ctx.fill();

      // Cuerpo
      const displayNum = a.spinning ? ((Math.floor(a.angle * 2) % 6) + 1) : (lastRoll || '?');
      const bodyG = ctx.createLinearGradient(-28, -56, 28, -14);
      bodyG.addColorStop(0, '#fca5a5');
      bodyG.addColorStop(0.5, '#dc2626');
      bodyG.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = bodyG;
      ctx.beginPath();
      ctx.roundRect(-28, -58, 56, 46, 8);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(displayNum), 0, -35);

      // Mango
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.roundRect(-7, -86, 14, 30, 6);
      ctx.fill();

      ctx.restore();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, players, lastRoll, applySpaceEffect]);

  const handleSpin = () => {
    if (mode !== 'playing' || spinning) return;
    animRef.current.pendingRoll = 1 + Math.floor(Math.random() * 6);
    animRef.current.speed = 0.55 + Math.random() * 0.25;
    animRef.current.spinning = true;
    setSpinning(true);
    setStatusMsg('¡Girando la pirinola...!');
  };

  if (mode === 'menu') {
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '50px', marginBottom: '6px' }}>🎄</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Pirinola Navideña 3D</h2>
          <p style={{ margin: '6px 0 16px', fontSize: '13px', color: '#64748b' }}>
            Tablero de 16 casillas + Pirinola 3D giratoria en el centro
          </p>

          <div style={{ marginBottom: '14px' }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
              Cantidad de jugadores:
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

          <div style={{ marginBottom: '18px' }}>
            <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#334155', marginBottom: '6px' }}>
              Monedas iniciales por jugador:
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

      <div style={{ display: 'flex', gap: '6px', padding: '6px 8px', justifyContent: 'center', backgroundColor: '#052e16' }}>
        {players.map((p, idx) => (
          <div
            key={p.id}
            style={{
              flex: 1,
              minWidth: '68px',
              padding: '5px 4px',
              borderRadius: '10px',
              border: turn === idx && mode === 'playing' ? '2px solid #fde047' : '1px solid rgba(255,255,255,0.2)',
              backgroundColor: p.out ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.1)',
              opacity: p.out ? 0.45 : 1,
              fontSize: '11px',
            }}
          >
            <div style={{ fontSize: '16px' }}>{p.icon}</div>
            <div style={{ fontWeight: 'bold' }}>{p.name}</div>
            <div style={{ color: '#fde047', fontWeight: 'bold' }}>🪙 {p.coins}</div>
          </div>
        ))}
      </div>

      <div style={{ padding: '4px 10px', fontSize: '12px', fontWeight: 'bold', color: '#fef08a', backgroundColor: '#052e16' }}>
        {statusMsg}
      </div>

      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          onPointerDown={handleSpin}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'manipulation', cursor: 'pointer' }}
        />
      </div>

      {mode === 'playing' && (
        <div style={{ padding: '10px 14px 16px', backgroundColor: '#052e16' }}>
          <button
            onClick={handleSpin}
            disabled={spinning}
            style={{
              ...primaryBtn,
              width: '100%',
              backgroundColor: spinning ? '#475569' : '#eab308',
              color: spinning ? '#cbd5e1' : '#0f172a',
              fontSize: '16px',
            }}
          >
            {spinning ? '🌀 Girando...' : `🔄 Girar y Avanzar (${players[turn]?.icon} ${players[turn]?.name})`}
          </button>
        </div>
      )}

      {mode === 'won' && winner && (
        <div style={{ padding: '14px', backgroundColor: '#052e16' }}>
          <p style={{ fontWeight: 'bold', fontSize: '17px', color: '#fef08a', margin: '0 0 10px' }}>
            🎉 ¡Gana {winner.icon} {winner.name} con {winner.coins} monedas en {rounds} giros!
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
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '8px 10px', backgroundColor: '#052e16' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #166534', backgroundColor: '#14532d', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
