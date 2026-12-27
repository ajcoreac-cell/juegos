import { useState, useEffect, useCallback, useRef } from 'react';

const GRID_SIZE = 18;

const SPEED_MAP = {
  easy: 190,
  normal: 130,
  hard: 85,
};

const getObstacles = (level) => {
  const obs = [];
  if (level >= 3) {
    const count = Math.min(20, Math.floor(level / 2));
    for (let i = 0; i < count; i++) {
      const x = (i * 5 + level * 3) % GRID_SIZE;
      const y = (i * 7 + level * 2) % GRID_SIZE;
      const safeJ1 = x < 6 && y < 6;
      const safeJ2 = x > GRID_SIZE - 7 && y > GRID_SIZE - 7;
      if (!safeJ1 && !safeJ2) {
        obs.push({ x, y });
      }
    }
  }
  return obs;
};

const getRandomFood = (snake1, snake2, obstacles) => {
  let food;
  let attempts = 0;
  while (attempts < 200) {
    food = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    const onS1 = snake1.some((s) => s.x === food.x && s.y === food.y);
    const onS2 = snake2.some((s) => s.x === food.x && s.y === food.y);
    const onObs = obstacles.some((o) => o.x === food.x && o.y === food.y);
    if (!onS1 && !onS2 && !onObs) return food;
    attempts++;
  }
  return { x: 9, y: 9 };
};

export default function SnakeGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const maxUnlocked = stats.maxLevel || 1;
  const [mode, setMode] = useState('menu');
  const [isTwoPlayers, setIsTwoPlayers] = useState(false);
  const [level, setLevel] = useState(maxUnlocked);

  const [snake1, setSnake1] = useState([{ x: 3, y: 3 }, { x: 2, y: 3 }]);
  const [dir1, setDir1] = useState({ x: 1, y: 0 });
  const [score1, setScore1] = useState(0);

  const [snake2, setSnake2] = useState([{ x: 14, y: 14 }, { x: 15, y: 14 }]);
  const [dir2, setDir2] = useState({ x: -1, y: 0 });
  const [score2, setScore2] = useState(0);

  const [obstacles, setObstacles] = useState([]);
  const [food, setFood] = useState({ x: 9, y: 9 });
  const [winnerText, setWinnerText] = useState('');

  const touchesRef = useRef({});
  const containerRef = useRef(null);

  const targetScore = 5 + Math.floor(level * 0.5);

  const setDir1Safe = useCallback((newDir) => {
    setDir1((d) => {
      if (newDir.x !== 0 && d.x === -newDir.x) return d;
      if (newDir.y !== 0 && d.y === -newDir.y) return d;
      return newDir;
    });
  }, []);

  const setDir2Safe = useCallback((newDir) => {
    setDir2((d) => {
      if (newDir.x !== 0 && d.x === -newDir.x) return d;
      if (newDir.y !== 0 && d.y === -newDir.y) return d;
      return newDir;
    });
  }, []);

  const startGame = (twoPlayers, selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked + 1, 100);
    const newObs = getObstacles(safeLevel);
    const initS1 = [{ x: 3, y: 3 }, { x: 2, y: 3 }];
    const initS2 = twoPlayers ? [{ x: 14, y: 14 }, { x: 15, y: 14 }] : [];

    setIsTwoPlayers(twoPlayers);
    setLevel(safeLevel);
    setObstacles(newObs);
    setSnake1(initS1);
    setDir1({ x: 1, y: 0 });
    setScore1(0);
    setSnake2(initS2);
    setDir2({ x: -1, y: 0 });
    setScore2(0);
    setFood(getRandomFood(initS1, initS2, newObs));
    setWinnerText('');
    touchesRef.current = {};
    setMode('playing');
  };

  const handleTouchStart = (e) => {
    if (mode !== 'playing') return;
    const rect = containerRef.current?.getBoundingClientRect();
    const midY = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      touchesRef.current[t.identifier] = {
        x: t.clientX,
        y: t.clientY,
        player: isTwoPlayers && t.clientY < midY ? 2 : 1,
      };
    }
  };

  const handleTouchMove = (e) => {
    if (mode !== 'playing') return;
    const minSwipe = 18;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const start = touchesRef.current[t.identifier];
      if (!start) continue;

      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;

      if (Math.abs(dx) >= minSwipe || Math.abs(dy) >= minSwipe) {
        let newDir;
        if (Math.abs(dx) > Math.abs(dy)) {
          newDir = dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 };
        } else {
          newDir = dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 };
        }
        if (start.player === 2) setDir2Safe(newDir);
        else setDir1Safe(newDir);

        start.x = t.clientX;
        start.y = t.clientY;
      }
    }
  };

  const handleTouchEnd = (e) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      delete touchesRef.current[e.changedTouches[i].identifier];
    }
  };

  const finishGame = useCallback(
    (status, text, finalScore) => {
      setWinnerText(text);
      setMode(status);
      const isWin = status === 'won';
      onSaveProgress?.({
        score: finalScore * 10,
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? 3 : 0,
      });
    },
    [level, onSaveProgress]
  );

  useEffect(() => {
    if (mode !== 'playing') return;
    const baseSpeed = SPEED_MAP[difficulty] || 130;
    const speed = Math.max(55, baseSpeed - Math.floor(level / 3));

    const timer = setInterval(() => {
      setSnake1((prevS1) => {
        const head1 = { x: prevS1[0].x + dir1.x, y: prevS1[0].y + dir1.y };
        const hitWall1 = head1.x < 0 || head1.x >= GRID_SIZE || head1.y < 0 || head1.y >= GRID_SIZE;
        const hitObs1 = obstacles.some((o) => o.x === head1.x && o.y === head1.y);
        const hitSelf1 = prevS1.some((s) => s.x === head1.x && s.y === head1.y);
        const hitS2 = isTwoPlayers && snake2.some((s) => s.x === head1.x && s.y === head1.y);

        if (hitWall1 || hitObs1 || hitSelf1 || hitS2) {
          finishGame('gameover', isTwoPlayers ? '¡Gana Jugador 2!' : '¡Chocaste! Intenta de nuevo', score1);
          return prevS1;
        }

        const newS1 = [head1, ...prevS1];
        if (head1.x === food.x && head1.y === food.y) {
          const nextScore = score1 + 1;
          setScore1(nextScore);
          if (!isTwoPlayers && nextScore >= targetScore) {
            finishGame('won', `¡Nivel ${level} superado!`, nextScore);
            return newS1;
          }
          setFood(getRandomFood(newS1, snake2, obstacles));
        } else {
          newS1.pop();
        }
        return newS1;
      });

      if (isTwoPlayers) {
        setSnake2((prevS2) => {
          if (prevS2.length === 0) return prevS2;
          const head2 = { x: prevS2[0].x + dir2.x, y: prevS2[0].y + dir2.y };
          const hitWall2 = head2.x < 0 || head2.x >= GRID_SIZE || head2.y < 0 || head2.y >= GRID_SIZE;
          const hitObs2 = obstacles.some((o) => o.x === head2.x && o.y === head2.y);
          const hitSelf2 = prevS2.some((s) => s.x === head2.x && s.y === head2.y);
          const hitS1 = snake1.some((s) => s.x === head2.x && s.y === head2.y);

          if (hitWall2 || hitObs2 || hitSelf2 || hitS1) {
            finishGame('gameover', '¡Gana Jugador 1!', score1);
            return prevS2;
          }

          const newS2 = [head2, ...prevS2];
          if (head2.x === food.x && head2.y === food.y) {
            setScore2((s) => s + 1);
            setFood(getRandomFood(snake1, newS2, obstacles));
          } else {
            newS2.pop();
          }
          return newS2;
        });
      }
    }, speed);

    return () => clearInterval(timer);
  }, [mode, dir1, dir2, food, obstacles, isTwoPlayers, snake1, snake2, score1, difficulty, level, targetScore, finishGame]);

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🐍</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Snake Neo</h2>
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
            <button onClick={() => startGame(false, level)} style={{ ...primaryBtn, backgroundColor: '#16a34a' }}>▶ Jugar Nivel {level} (1J)</button>
            <button onClick={() => startGame(true, level)} style={{ ...primaryBtn, backgroundColor: '#7c3aed' }}>👥 Duelo (2 Jugadores)</button>
            <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      style={playScreenStyle}
    >
      <div style={hudStyle}>
        <button onClick={() => setMode('menu')} style={exitBtn}>← Salir</button>
        <span>Nv. {level}</span>
        {isTwoPlayers ? (
          <span>
            <span style={{ color: '#4ade80' }}>J1: {score1}</span> | <span style={{ color: '#c084fc' }}>J2: {score2}</span>
          </span>
        ) : (
          <span style={{ color: '#38bdf8' }}>🍎 {score1}/{targetScore}</span>
        )}
      </div>

      {isTwoPlayers && mode === 'playing' && (
        <div style={{ fontSize: '11px', color: '#c084fc', fontWeight: 'bold', transform: 'rotate(180deg)' }}>
          Desliza aquí (Jugador 2)
        </div>
      )}

      {/* Tablero 3D a ancho completo */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
        width: 'min(96vw, 72dvh)',
        aspectRatio: '1 / 1',
        margin: '0 auto',
        background: 'radial-gradient(circle at 50% 40%, #1e293b 0%, #0f172a 100%)',
        borderRadius: '16px',
        overflow: 'hidden',
        border: '3px solid #22c55e',
        boxShadow: '0 12px 30px rgba(0,0,0,0.55), inset 0 0 18px rgba(34,197,94,0.18)',
      }}>
        {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
          const x = idx % GRID_SIZE;
          const y = Math.floor(idx / GRID_SIZE);
          const s1Idx = snake1.findIndex((s) => s.x === x && s.y === y);
          const s2Idx = isTwoPlayers ? snake2.findIndex((s) => s.x === x && s.y === y) : -1;
          const isFood = food.x === x && food.y === y;
          const isObs = obstacles.some((o) => o.x === x && o.y === y);

          let cellBg = 'transparent';
          let radius = '4px';
          let shadow = 'none';
          let transform = 'scale(0.94)';

          if (isObs) {
            cellBg = 'linear-gradient(145deg, #94a3b8, #475569 55%, #1e293b)';
            shadow = 'inset 0 2px 3px rgba(255,255,255,0.35), 0 3px 5px rgba(0,0,0,0.5)';
            radius = '5px';
          } else if (isFood) {
            cellBg = 'radial-gradient(circle at 32% 30%, #fecaca, #ef4444 45%, #7f1d1d 100%)';
            radius = '50%';
            shadow = '0 0 10px rgba(239,68,68,0.75), 0 3px 4px rgba(0,0,0,0.4)';
            transform = 'scale(0.88)';
          } else if (s1Idx >= 0) {
            const isHead = s1Idx === 0;
            cellBg = isHead
              ? 'radial-gradient(circle at 32% 30%, #bbf7d0, #22c55e 50%, #14532d 100%)'
              : 'radial-gradient(circle at 35% 30%, #86efac, #16a34a 55%, #14532d 100%)';
            radius = isHead ? '45%' : '35%';
            shadow = '0 2px 5px rgba(0,0,0,0.45), inset 0 1px 2px rgba(255,255,255,0.35)';
            transform = isHead ? 'scale(1.02)' : 'scale(0.92)';
          } else if (s2Idx >= 0) {
            const isHead = s2Idx === 0;
            cellBg = isHead
              ? 'radial-gradient(circle at 32% 30%, #f3e8ff, #a855f7 50%, #581c87 100%)'
              : 'radial-gradient(circle at 35% 30%, #d8b4fe, #9333ea 55%, #581c87 100%)';
            radius = isHead ? '45%' : '35%';
            shadow = '0 2px 5px rgba(0,0,0,0.45), inset 0 1px 2px rgba(255,255,255,0.35)';
            transform = isHead ? 'scale(1.02)' : 'scale(0.92)';
          }

          return (
            <div
              key={idx}
              style={{
                border: '1px solid rgba(255,255,255,0.025)',
                background: cellBg,
                borderRadius: radius,
                boxShadow: shadow,
                transform,
              }}
            />
          );
        })}
      </div>

      {mode === 'playing' && (
        <p style={hintStyle}>
          {isTwoPlayers ? 'Desliza en tu mitad (J1 abajo • J2 arriba)' : 'Desliza en cualquier parte para girar'}
        </p>
      )}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 10px' }}>{winnerText}</p>
          {mode === 'won' && level < 100 ? (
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
const playScreenStyle = { flex: 1, width: '100%', minHeight: '100dvh', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '12px 8px 16px', backgroundColor: '#0f172a', color: '#f8fafc', touchAction: 'none', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '0 6px' };
const hintStyle = { fontSize: '12px', color: '#94a3b8', margin: '6px 0 0' };
const overlayStyle = { padding: '8px 0' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
