import { useState, useEffect, useCallback } from 'react';

const DIFF_CFG = {
  easy: { popMs: 950, duration: 22 },
  normal: { popMs: 700, duration: 18 },
  hard: { popMs: 480, duration: 15 },
};

export default function WhackGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu'); // 'menu' | 'playing' | 'won' | 'gameover'
  const [isTwoPlayers, setIsTwoPlayers] = useState(false);
  const [turn, setTurn] = useState(1);
  const [level, setLevel] = useState(maxUnlocked);
  const [timeLeft, setTimeLeft] = useState(cfg.duration);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [isBomb, setIsBomb] = useState(false);
  const [score1, setScore1] = useState(0);
  const [score2, setScore2] = useState(0);

  const targetScore = 6 + Math.floor(level * 0.5);

  const finishSingle = useCallback(
    (finalScore) => {
      const isWin = finalScore >= targetScore;
      setMode(isWin ? 'won' : 'gameover');
      onSaveProgress?.({
        score: Math.max(0, finalScore) * 15,
        passedLevel: isWin ? level : null,
        starsEarned: isWin ? 3 : 0,
      });
    },
    [level, targetScore, onSaveProgress]
  );

  const startGame = (twoP, selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    setIsTwoPlayers(twoP);
    setTurn(1);
    setLevel(safeLevel);
    setScore1(0);
    setScore2(0);
    setTimeLeft(twoP ? 15 : cfg.duration);
    setActiveIdx(-1);
    setIsBomb(false);
    setMode('playing');
  };

  // Temporizador de ronda
  useEffect(() => {
    if (mode !== 'playing') return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (isTwoPlayers && turn === 1) {
            setTurn(2);
            return 15;
          }
          if (isTwoPlayers && turn === 2) {
            setMode('won');
            return 0;
          }
          finishSingle(score1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [mode, isTwoPlayers, turn, score1, finishSingle]);

  // Aparición de topos / bombas
  useEffect(() => {
    if (mode !== 'playing') return;
    const speed = Math.max(300, cfg.popMs - level * 4);
    const pop = setInterval(() => {
      setActiveIdx(Math.floor(Math.random() * 9));
      setIsBomb(Math.random() < (level >= 3 ? 0.2 : 0.1));
    }, speed);
    return () => clearInterval(pop);
  }, [mode, cfg.popMs, level]);

  const hitHole = (idx) => {
    if (mode !== 'playing' || idx !== activeIdx) return;
    const delta = isBomb ? -2 : 1;
    if (turn === 1) setScore1((s) => Math.max(0, s + delta));
    else setScore2((s) => Math.max(0, s + delta));
    setActiveIdx(-1);
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={cardStyle}>
        <div style={{ fontSize: '42px', marginBottom: '6px' }}>🔨</div>
        <h2 style={{ margin: 0, color: '#0f172a' }}>Golpea al Topo</h2>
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
          <button onClick={() => startGame(false, level)} style={{ ...primaryBtn, backgroundColor: '#d97706' }}>
            ▶ Jugar Nivel {level} (1J)
          </button>
          <button onClick={() => startGame(true, level)} style={{ ...primaryBtn, backgroundColor: '#7c3aed' }}>
            👥 Duelo por turnos (2J)
          </button>
          <button onClick={onBack} style={backBtn}>← Volver al catálogo</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...cardStyle, padding: '14px', touchAction: 'manipulation', userSelect: 'none' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', fontSize: '13px', fontWeight: 'bold' }}>
        <button onClick={() => setMode('menu')} style={exitBtn}>← Salir</button>
        <span>{isTwoPlayers ? `Turno J${turn}` : `Nv. ${level}`} • ⏱ {timeLeft}s</span>
        {isTwoPlayers ? (
          <span>J1: {score1} | J2: {score2}</span>
        ) : (
          <span style={{ color: '#b45309' }}>🐹 {score1}/{targetScore}</span>
        )}
      </div>

      {/* Cuadrícula 3x3 de agujeros */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '10px',
        maxWidth: '320px',
        margin: '0 auto',
        padding: '12px',
        backgroundColor: '#dcfce7',
        borderRadius: '16px',
        border: '2px solid #22c55e'
      }}>
        {Array.from({ length: 9 }).map((_, idx) => {
          const hasItem = activeIdx === idx;
          return (
            <button
              key={idx}
              onPointerDown={() => hitHole(idx)}
              style={{
                aspectRatio: '1 / 1',
                borderRadius: '50%',
                border: '3px solid #78350f',
                backgroundColor: hasItem ? (isBomb ? '#fee2e2' : '#fef3c7') : '#451a03',
                fontSize: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                touchAction: 'manipulation'
              }}
            >
              {hasItem ? (isBomb ? '💣' : '🐹') : ''}
            </button>
          );
        })}
      </div>

      {(mode === 'won' || mode === 'gameover') && (
        <div style={{ marginTop: '14px' }}>
          <p style={{ fontWeight: 'bold', fontSize: '15px', margin: '0 0 10px' }}>
            {isTwoPlayers
              ? score1 > score2
                ? `¡Gana J1 (${score1} vs ${score2})!`
                : score2 > score1
                ? `¡Gana J2 (${score2} vs ${score1})!`
                : `¡Empate (${score1} - ${score2})!`
              : mode === 'won'
              ? `¡Nivel ${level} superado! Nivel ${Math.min(level + 1, 100)} desbloqueado`
              : `¡Se acabó el tiempo! Lograste ${score1}/${targetScore}`}
          </p>
          {mode === 'won' && !isTwoPlayers && level < 100 ? (
            <button onClick={() => startGame(false, level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '10px 20px' }}>
              Siguiente Nivel ({level + 1}) →
            </button>
          ) : (
            <button onClick={() => startGame(isTwoPlayers, level)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '10px 20px' }}>
              🔄 Reintentar
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const cardStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #bae6fd',
  borderRadius: '16px',
  padding: '20px',
  textAlign: 'center',
  boxShadow: '0 2px 8px rgba(2, 132, 199, 0.08)',
};
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer' };
