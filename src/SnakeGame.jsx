import { useState, useEffect, useCallback, useRef } from 'react';

const GRID_SIZE = 18;

const SPEED_MAP = {
  easy: 190,
  normal: 130,
  hard: 85,
};

// Genera obstáculos según el nivel (1 a 100)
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

// Componente reutilizable de Trackpad táctil
function Trackpad({ label, color, bg, border, rotated = false, onDirection }) {
  const startRef = useRef({ x: 0, y: 0, active: false });
  const [thumb, setThumb] = useState({ x: 0, y: 0, active: false });

  const handleStart = (e) => {
    const touch = e.touches ? e.touches[0] : e;
    startRef.current = { x: touch.clientX, y: touch.clientY, active: true };
    setThumb({ x: 0, y: 0, active: true });
  };

  const handleMove = (e) => {
    if (!startRef.current.active) return;
    const touch = e.touches ? e.touches[0] : e;
    const dx = touch.clientX - startRef.current.x;
    const dy = touch.clientY - startRef.current.y;

    const maxOffset = 28;
    const dist = Math.hypot(dx, dy);
    const clampedX = dist > maxOffset ? (dx / dist) * maxOffset : dx;
    const clampedY = dist > maxOffset ? (dy / dist) * maxOffset : dy;

    setThumb({
      x: rotated ? -clampedX : clampedX,
      y: rotated ? -clampedY : clampedY,
      active: true,
    });

    const minSwipe = 14;
    if (Math.abs(dx) > minSwipe || Math.abs(dy) > minSwipe) {
      if (Math.abs(dx) > Math.abs(dy)) {
        onDirection(dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
      } else {
        onDirection(dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
      }
      startRef.current.x = touch.clientX;
      startRef.current.y = touch.clientY;
    }
  };

  const handleEnd = () => {
    startRef.current.active = false;
    setThumb({ x: 0, y: 0, active: false });
  };

  return (
    <div
      onTouchStart={handleStart}
      onTouchMove={handleMove}
      onTouchEnd={handleEnd}
      onMouseDown={handleStart}
      onMouseMove={handleMove}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: '340px',
        height: rotated ? '95px' : '125px',
        margin: '0 auto',
        backgroundColor: bg,
        border: `2px dashed ${border}`,
        borderRadius: '18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        touchAction: 'none',
        userSelect: 'none',
        cursor: 'grab',
        transform: rotated ? 'rotate(180deg)' : 'none',
        overflow: 'hidden',
      }}
    >
      <span style={{ position: 'absolute', top: '6px', fontSize: '12px', opacity: 0.35 }}>▲</span>
      <span style={{ position: 'absolute', bottom: '6px', fontSize: '12px', opacity: 0.35 }}>▼</span>
      <span style={{ position: 'absolute', left: '10px', fontSize: '12px', opacity: 0.35 }}>◄</span>
      <span style={{ position: 'absolute', right: '10px', fontSize: '12px', opacity: 0.35 }}>►</span>

      <span style={{
        position: 'absolute',
        bottom: '8px',
        right: '12px',
        fontSize: '10px',
        fontWeight: 'bold',
        color,
        opacity: 0.65,
      }}>
        {label}
      </span>

      <div style={{
        width: '44px',
        height: '44px',
        borderRadius: '50%',
        backgroundColor: color,
        opacity: thumb.active ? 0.85 : 0.25,
        transform: `translate(${thumb.x}px, ${thumb.y}px) scale(${thumb.active ? 1.15 : 1})`,
        transition: thumb.active ? 'none' : 'transform 0.15s ease, opacity 0.15s ease',
        boxShadow: thumb.active ? `0 0 12px ${color}` : 'none',
        pointerEvents: 'none',
      }} />
    </div>
  );
}

export default function SnakeGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const maxUnlocked = stats.maxLevel || 1;
  const [mode, setMode] = useState('menu'); // 'menu' | 'playing' | 'won' | 'gameover'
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

  const touchStartRef = useRef({ x: 0, y: 0 });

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
    setMode('playing');
  };

  const handleBoardTouchStart = (e) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleBoardTouchEnd = (e) => {
    if (mode !== 'playing') return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      setDir1Safe(dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
    } else {
      setDir1Safe(dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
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

  // Bucle principal del juego
  useEffect(() => {
    if (mode !== 'playing') return;

    const baseSpeed = SPEED_MAP[difficulty] || 130;
    const speed = Math.max(55, baseSpeed - Math.floor(level / 3));

    const timer = setInterval(() => {
      setSnake1((prevS1) => {
        const head1 = { x: prevS1[0].x + dir1.x, y: prevS1[0].y + dir1.y };

        const hitWall1 =
          head1.x < 0 || head1.x >= GRID_SIZE || head1.y < 0 || head1.y >= GRID_SIZE;
        const hitObs1 = obstacles.some((o) => o.x === head1.x && o.y === head1.y);
        const hitSelf1 = prevS1.some((s) => s.x === head1.x && s.y === head1.y);
        const hitS2 = isTwoPlayers && snake2.some((s) => s.x === head1.x && s.y === head1.y);

        if (hitWall1 || hitObs1 || hitSelf1 || hitS2) {
          finishGame(
            'gameover',
            isTwoPlayers ? '¡Gana Jugador 2!' : '¡Chocaste! Intenta de nuevo',
            score1
          );
          return prevS1;
        }

        const newS1 = [head1, ...prevS1];
        if (head1.x === food.x && head1.y === food.y) {
          const nextScore = score1 + 1;
          setScore1(nextScore);
          if (!isTwoPlayers && nextScore >= targetScore) {
            finishGame('won', `¡Nivel ${level} superado! Nivel ${Math.min(level + 1, 100)} desbloqueado`, nextScore);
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

          const hitWall2 =
            head2.x < 0 || head2.x >= GRID_SIZE || head2.y < 0 || head2.y >= GRID_SIZE;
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
  }, [
    mode,
    dir1,
    dir2,
    food,
    obstacles,
    isTwoPlayers,
    snake1,
    snake2,
    score1,
    difficulty,
    level,
    targetScore,
    finishGame,
  ]);

  // Pantalla previa: elegir solo entre los niveles desbloqueados
  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #bae6fd',
        borderRadius: '16px',
        padding: '20px',
        textAlign: 'center',
        boxShadow: '0 2px 8px rgba(2, 132, 199, 0.08)'
      }}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🐍</div>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Snake Neo</h2>
        <p style={{ margin: '4px 0 8px', fontSize: '13px', color: '#64748b' }}>
          Dificultad: <strong>{difficulty.toUpperCase()}</strong> • Récord: {stats.record}
        </p>
        <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#0284c7', fontWeight: 'bold' }}>
          🔓 Desbloqueados: {maxUnlocked} / 100
        </p>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          marginBottom: '18px'
        }}>
          <button
            onClick={() => setLevel((l) => Math.max(1, l - 1))}
            disabled={level <= 1}
            style={{
              ...levelBtnStyle,
              opacity: level <= 1 ? 0.4 : 1,
              cursor: level <= 1 ? 'not-allowed' : 'pointer',
            }}
          >
            -
          </button>
          <span style={{ fontWeight: 'bold', fontSize: '16px', minWidth: '110px' }}>
            Nivel {level} / 100
          </span>
          <button
            onClick={() => setLevel((l) => Math.min(maxUnlocked, l + 1))}
            disabled={!canGoNext}
            style={{
              ...levelBtnStyle,
              opacity: !canGoNext ? 0.4 : 1,
              cursor: !canGoNext ? 'not-allowed' : 'pointer',
            }}
          >
            {canGoNext ? '+' : '🔒'}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            onClick={() => startGame(false, level)}
            style={{
              padding: '14px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: '#0284c7',
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            ▶ Jugar Nivel {level} (1J)
          </button>
          <button
            onClick={() => startGame(true, level)}
            style={{
              padding: '14px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: '#7c3aed',
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            👥 Duelo (2 Jugadores)
          </button>
          <button
            onClick={onBack}
            style={{
              padding: '12px',
              borderRadius: '12px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#475569',
              fontSize: '14px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            ← Volver al catálogo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      backgroundColor: '#ffffff',
      border: '1px solid #bae6fd',
      borderRadius: '16px',
      padding: '12px',
      textAlign: 'center',
      touchAction: 'none',
      userSelect: 'none'
    }}>
      {/* Barra superior del juego */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '8px',
        fontSize: '13px',
        fontWeight: 'bold'
      }}>
        <button
          onClick={() => setMode('menu')}
          style={{
            border: '1px solid #cbd5e1',
            backgroundColor: '#f8fafc',
            borderRadius: '8px',
            padding: '6px 10px',
            cursor: 'pointer'
          }}
        >
          ← Salir
        </button>
        <span>Nv. {level}</span>
        {isTwoPlayers ? (
          <span>
            <span style={{ color: '#16a34a' }}>J1: {score1}</span> |{' '}
            <span style={{ color: '#7c3aed' }}>J2: {score2}</span>
          </span>
        ) : (
          <span style={{ color: '#0284c7' }}>
            🍎 {score1}/{targetScore}
          </span>
        )}
      </div>

      {/* Trackpad de Jugador 2 */}
      {isTwoPlayers && mode === 'playing' && (
        <div style={{ marginBottom: '10px' }}>
          <Trackpad
            label="TRACKPAD J2"
            color="#9333ea"
            bg="#f3e8ff"
            border="#d8b4fe"
            rotated={true}
            onDirection={setDir2Safe}
          />
        </div>
      )}

      {/* Tablero */}
      <div
        onTouchStart={handleBoardTouchStart}
        onTouchEnd={handleBoardTouchEnd}
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
          width: '100%',
          maxWidth: '340px',
          aspectRatio: '1 / 1',
          margin: '0 auto',
          backgroundColor: '#0f172a',
          borderRadius: '10px',
          overflow: 'hidden',
          border: '2px solid #0284c7',
          touchAction: 'none'
        }}
      >
        {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
          const x = idx % GRID_SIZE;
          const y = Math.floor(idx / GRID_SIZE);
          const isS1 = snake1.some((s) => s.x === x && s.y === y);
          const isS2 = isTwoPlayers && snake2.some((s) => s.x === x && s.y === y);
          const isFood = food.x === x && food.y === y;
          const isObs = obstacles.some((o) => o.x === x && o.y === y);

          let bg = 'transparent';
          if (isObs) bg = '#64748b';
          else if (isFood) bg = '#ef4444';
          else if (isS1) bg = '#22c55e';
          else if (isS2) bg = '#a855f7';

          return (
            <div
              key={idx}
              style={{
                backgroundColor: bg,
                border: '1px solid rgba(255,255,255,0.03)',
                borderRadius: isFood ? '50%' : '2px'
              }}
            />
          );
        })}
      </div>

      {/* Trackpad de Jugador 1 */}
      {mode === 'playing' && (
        <div style={{ marginTop: '12px' }}>
          <Trackpad
            label={isTwoPlayers ? 'TRACKPAD J1' : 'DESLIZA AQUÍ'}
            color="#16a34a"
            bg="#dcfce7"
            border="#86efac"
            onDirection={setDir1Safe}
          />
        </div>
      )}

      {/* Mensaje al terminar */}
      {(mode === 'won' || mode === 'gameover') && (
        <div style={{ marginTop: '14px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 10px' }}>
            {winnerText}
          </p>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
            {mode === 'won' && level < 100 ? (
              <button
                onClick={() => startGame(false, level + 1)}
                style={{
                  padding: '12px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#16a34a',
                  color: '#fff',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                Siguiente Nivel ({level + 1}) →
              </button>
            ) : (
              <button
                onClick={() => startGame(isTwoPlayers, level)}
                style={{
                  padding: '12px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#0284c7',
                  color: '#fff',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                🔄 Reintentar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const levelBtnStyle = {
  width: '40px',
  height: '40px',
  borderRadius: '10px',
  border: '1px solid #bae6fd',
  backgroundColor: '#f0f9ff',
  fontSize: '20px',
  fontWeight: 'bold',
};
