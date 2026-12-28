import { useState, useEffect, useRef, useCallback } from 'react';

const FACES = [
  { id: 'pon1', label: 'PON 1', color: '#dc2626', light: '#fca5a5', desc: 'Pones 1 moneda en el bote' },
  { id: 'toma1', label: 'TOMA 1', color: '#16a34a', light: '#86efac', desc: 'Tomas 1 moneda del bote' },
  { id: 'pon2', label: 'PON 2', color: '#b91c1c', light: '#fecaca', desc: 'Pones 2 monedas en el bote' },
  { id: 'toma2', label: 'TOMA 2', color: '#15803d', light: '#bbf7d0', desc: 'Tomas 2 monedas del bote' },
  { id: 'todos', label: 'TODOS PONEN', color: '#d97706', light: '#fde047', desc: '¡Todos ponen 1 moneda!' },
  { id: 'todo', label: 'TOMA TODO', color: '#eab308', light: '#fef9c3', desc: '¡Te llevas TODO el bote!' },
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

  const [mode, setMode] = useState('menu'); // 'menu' | 'playing' | 'won'
  const [playerCount, setPlayerCount] = useState(2);
  const [initialCoins, setInitialCoins] = useState(defaultCoins);
  const [players, setPlayers] = useState([]);
  const [pot, setPot] = useState(0);
  const [turn, setTurn] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastFace, setLastFace] = useState(null);
  const [statusMsg, setStatusMsg] = useState('¡Toca la pirinola para girar!');
  const [winner, setWinner] = useState(null);

  const canvasRef = useRef(null);
  const animRef = useRef({
    angle: 0,
    speed: 0,
    wobble: 0,
    spinning: false,
    snow: Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 2.5,
      s: 0.0015 + Math.random() * 0.0025,
    })),
  });

  const startGame = (count = playerCount, coins = initialCoins) => {
    const startPlayers = Array.from({ length: count }, (_, i) => ({
      id: i,
      name: PLAYER_THEMES[i].name,
      icon: PLAYER_THEMES[i].icon,
      color: PLAYER_THEMES[i].color,
      coins: coins - 1, // todos ponen 1 al inicio
      out: false,
    }));
    setPlayerCount(count);
    setInitialCoins(coins);
    setPlayers(startPlayers);
    setPot(count);
    setTurn(0);
    setRounds(0);
    setLastFace(null);
    setWinner(null);
    setSpinning(false);
    setStatusMsg(`Turno de ${PLAYER_THEMES[0].icon} ${PLAYER_THEMES[0].name} • ¡Toca para girar!`);
    setMode('playing');
  };

  // Aplicar el resultado de la cara que salió
  const applyResult = useCallback(
    (face) => {
      let nextPlayers = players.map((p) => ({ ...p }));
      let nextPot = pot;
      const cur = nextPlayers[turn];

      if (face.id === 'pon1') {
        const pay = Math.min(cur.coins, 1);
        cur.coins -= pay;
        nextPot += pay;
      } else if (face.id === 'pon2') {
        const pay = Math.min(cur.coins, 2);
        cur.coins -= pay;
        nextPot += pay;
      } else if (face.id === 'toma1') {
        const take = Math.min(nextPot, 1);
        cur.coins += take;
        nextPot -= take;
      } else if (face.id === 'toma2') {
        const take = Math.min(nextPot, 2);
        cur.coins += take;
        nextPot -= take;
      } else if (face.id === 'todos') {
        nextPlayers.forEach((p) => {
          if (!p.out && p.coins > 0) {
            p.coins -= 1;
            nextPot += 1;
          }
        });
      } else if (face.id === 'todo') {
        cur.coins += nextPot;
        nextPot = 0;
        // Si el bote queda vacío, todos los activos ponen 1 para seguir jugando
        nextPlayers.forEach((p) => {
          if (!p.out && p.coins > 0) {
            p.coins -= 1;
            nextPot += 1;
          }
        });
      }

      // Eliminar a los que se quedaron sin monedas
      nextPlayers.forEach((p) => {
        if (p.coins <= 0) p.out = true;
      });

      setPlayers(nextPlayers);
      setPot(nextPot);
      setLastFace(face);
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

      // Siguiente jugador vivo
      let nextTurn = (turn + 1) % nextPlayers.length;
      while (nextPlayers[nextTurn].out) {
        nextTurn = (nextTurn + 1) % nextPlayers.length;
      }
      setTurn(nextTurn);
      setStatusMsg(`${cur.icon} sacó ${face.label} • Ahora gira ${nextPlayers[nextTurn].icon} ${nextPlayers[nextTurn].name}`);
    },
    [players, pot, turn, onSaveProgress]
  );

  // Bucle de renderizado 3D en Canvas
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

      // Fondo tapete navideño rojo-verde oscuro
      const bg = ctx.createRadialGradient(vw / 2, vh * 0.48, 20, vw / 2, vh * 0.5, vh * 0.78);
      bg.addColorStop(0, '#166534');
      bg.addColorStop(0.55, '#14532d');
      bg.addColorStop(1, '#052e16');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      // Nieve cayendo suave
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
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
      const cy = vh * 0.54;

      // Mesa / círculo dorado central
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 52, Math.min(vw * 0.42, 160), 50, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Monedas doradas en el bote central (hasta 30 monedas visibles en pilas)
      const visibleCoins = Math.min(pot, 30);
      for (let i = 0; i < visibleCoins; i++) {
        const ring = Math.floor(i / 10);
        const pos = i % 10;
        const ang = (pos / 10) * Math.PI * 2 + ring * 0.35;
        const rad = 52 + ring * 22;
        const mx = cx + Math.cos(ang) * rad;
        const my = cy + 50 + Math.sin(ang) * (rad * 0.32);

        const cg = ctx.createRadialGradient(mx - 3, my - 3, 1, mx, my, 10);
        cg.addColorStop(0, '#fef9c3');
        cg.addColorStop(0.55, '#eab308');
        cg.addColorStop(1, '#854d0e');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(mx, my, 10, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#713f12';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Actualizar física de giro de la pirinola
      if (a.spinning) {
        a.angle += a.speed;
        a.speed *= 0.968;
        a.wobble = Math.sin(a.angle * 0.7) * Math.min(0.18, a.speed * 0.4);
        if (a.speed < 0.03) {
          a.speed = 0;
          a.wobble = 0;
          a.spinning = false;
          setSpinning(false);
          const result = FACES[Math.floor(Math.random() * FACES.length)];
          setTimeout(() => applyResult(result), 40);
        }
      }

      // Dibujar Pirinola 3D
      ctx.save();
      ctx.translate(cx, cy + 44);

      // Sombra en la mesa
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 34, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(a.wobble);

      // Punta inferior (trompo)
      const tipG = ctx.createLinearGradient(-28, -28, 28, 12);
      tipG.addColorStop(0, '#fef08a');
      tipG.addColorStop(0.5, '#d97706');
      tipG.addColorStop(1, '#78350f');
      ctx.fillStyle = tipG;
      ctx.beginPath();
      ctx.moveTo(-36, -24);
      ctx.lineTo(36, -24);
      ctx.lineTo(0, 12);
      ctx.closePath();
      ctx.fill();

      // Cuerpo hexagonal giratorio
      const faceIdx = Math.abs(Math.floor(a.angle * 2)) % FACES.length;
      const curFace = a.spinning ? FACES[faceIdx] : lastFace || FACES[0];

      const bodyG = ctx.createLinearGradient(-46, -86, 46, -24);
      bodyG.addColorStop(0, curFace.light);
      bodyG.addColorStop(0.35, curFace.color);
      bodyG.addColorStop(1, '#1e293b');
      ctx.fillStyle = bodyG;
      ctx.beginPath();
      ctx.roundRect(-42, -88, 84, 66, 8);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Texto de la cara visible
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(curFace.label, 0, -55);

      // Mango superior
      const handleG = ctx.createLinearGradient(-12, -138, 12, -88);
      handleG.addColorStop(0, '#fef08a');
      handleG.addColorStop(0.5, '#ca8a04');
      handleG.addColorStop(1, '#713f12');
      ctx.fillStyle = handleG;
      ctx.beginPath();
      ctx.roundRect(-10, -134, 20, 48, 8);
      ctx.fill();

      ctx.restore();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, pot, lastFace, applyResult]);

  const handleSpin = () => {
    if (mode !== 'playing' || spinning) return;
    animRef.current.speed = 0.52 + Math.random() * 0.28;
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
            Pon 1, Pon 2, Toma 1, Toma 2, Todos Ponen y ¡Toma Todo!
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
      {/* HUD superior */}
      <div style={hudStyle}>
        <button onClick={() => setMode('menu')} style={exitBtn}>← Salir</button>
        <span style={{ color: '#fef08a' }}>🪙 Bote: {pot}</span>
        <span style={{ fontSize: '12px', color: '#bbf7d0' }}>Giros: {rounds}</span>
      </div>

      {/* Marcador de jugadores */}
      <div style={{ display: 'flex', gap: '6px', padding: '6px 8px', justifyContent: 'center', flexWrap: 'wrap', backgroundColor: '#052e16' }}>
        {players.map((p, idx) => (
          <div
            key={p.id}
            style={{
              flex: 1,
              minWidth: '72px',
              padding: '6px 4px',
              borderRadius: '10px',
              border: turn === idx && mode === 'playing' ? '2px solid #fde047' : '1px solid rgba(255,255,255,0.2)',
              backgroundColor: p.out ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.1)',
              opacity: p.out ? 0.45 : 1,
              fontSize: '11px',
            }}
          >
            <div style={{ fontSize: '18px' }}>{p.icon}</div>
            <div style={{ fontWeight: 'bold' }}>{p.name}</div>
            <div style={{ color: '#fde047', fontWeight: 'bold' }}>🪙 {p.coins}</div>
          </div>
        ))}
      </div>

      {/* Mensaje de estado */}
      <div style={{ padding: '6px 10px', fontSize: '13px', fontWeight: 'bold', color: '#fef08a', backgroundColor: '#052e16' }}>
        {statusMsg}
      </div>

      {/* Canvas 3D */}
      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          onPointerDown={handleSpin}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'manipulation', cursor: 'pointer' }}
        />
      </div>

      {/* Botón inferior */}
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
            {spinning ? '🌀 Girando...' : `🔄 Girar Pirinola (${players[turn]?.icon} ${players[turn]?.name})`}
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
