import { useState, useEffect, useCallback } from 'react';

const DIFF_CFG = {
  easy: { popMs: 950, duration: 22 },
  normal: { popMs: 700, duration: 18 },
  hard: { popMs: 480, duration: 15 },
};

// Componente visual de un Topo 3D con hocico, orejas, ojos y dientes
function MoleSprite() {
  return (
    <div style={{
      position: 'relative',
      width: '78%',
      height: '86%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'flex-end',
      pointerEvents: 'none',
    }}>
      {/* Orejitas */}
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '76%', marginBottom: '-14%', zIndex: 1 }}>
        <div style={{ width: '28%', aspectRatio: '1/1', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #d97706, #78350f)', border: '2px solid #451a03' }} />
        <div style={{ width: '28%', aspectRatio: '1/1', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #d97706, #78350f)', border: '2px solid #451a03' }} />
      </div>

      {/* Cabeza 3D del topo */}
      <div style={{
        position: 'relative',
        width: '88%',
        height: '82%',
        borderRadius: '50% 50% 42% 42%',
        background: 'radial-gradient(circle at 34% 28%, #d97706 0%, #92400e 52%, #451a03 100%)',
        boxShadow: 'inset 0 3px 6px rgba(255,255,255,0.28), 0 4px 8px rgba(0,0,0,0.5)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: '10%',
        zIndex: 2,
      }}>
        {/* Ojos brillantes */}
        <div style={{ display: 'flex', gap: '26%', marginBottom: '6%' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#0f172a', position: 'relative' }}>
            <div style={{ position: 'absolute', top: '2px', left: '2px', width: '3px', height: '3px', borderRadius: '50%', backgroundColor: '#fff' }} />
          </div>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#0f172a', position: 'relative' }}>
            <div style={{ position: 'absolute', top: '2px', left: '2px', width: '3px', height: '3px', borderRadius: '50%', backgroundColor: '#fff' }} />
          </div>
        </div>

        {/* Hocico claro */}
        <div style={{
          width: '54%',
          height: '36%',
          borderRadius: '50%',
          background: 'radial-gradient(circle at 40% 35%, #fef3c7, #fde68a 60%, #d97706 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
          paddingTop: '4%',
        }}>
          {/* Nariz rosada */}
          <div style={{
            width: '40%',
            height: '45%',
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 30%, #f9a8d4, #db2777 65%, #831843 100%)',
          }} />
          {/* Dientecitos */}
          <div style={{ display: 'flex', gap: '2px', marginTop: '2px' }}>
            <div style={{ width: '5px', height: '6px', backgroundColor: '#ffffff', borderRadius: '0 0 2px 2px', border: '1px solid #d1d5db' }} />
            <div style={{ width: '5px', height: '6px', backgroundColor: '#ffffff', borderRadius: '0 0 2px 2px', border: '1px solid #d1d5db' }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// Componente visual de una Bomba 3D
function BombSprite() {
  return (
    <div style={{
      position: 'relative',
      width: '70%',
      height: '78%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'flex-end',
      pointerEvents: 'none',
    }}>
      {/* Mecha y chispa */}
      <div style={{
        width: '12px',
        height: '12px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, #fef08a 15%, #f97316 60%, transparent 100%)',
        boxShadow: '0 0 10px #facc15',
        marginBottom: '-4px',
        zIndex: 2,
      }} />
      <div style={{ width: '6px', height: '10px', backgroundColor: '#78350f', borderRadius: '2px', marginBottom: '-3px', zIndex: 1 }} />
      {/* Cuerpo metálico de la bomba */}
      <div style={{
        width: '82%',
        aspectRatio: '1/1',
        borderRadius: '50%',
        background: 'radial-gradient(circle at 32% 28%, #64748b 0%, #1e293b 48%, #020617 100%)',
        boxShadow: '0 4px 10px rgba(0,0,0,0.65), inset 0 2px 5px rgba(255,255,255,0.28)',
        border: '2px solid #ef4444',
      }} />
    </div>
  );
}

export default function WhackGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [isTwoPlayers, setIsTwoPlayers] = useState(false);
  const [turn, setTurn] = useState(1);
  const [level, setLevel] = useState(maxUnlocked);
  const [timeLeft, setTimeLeft] = useState(cfg.duration);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [isBomb, setIsBomb] = useState(false);
  const [score1, setScore1] = useState(0);
  const [score2, setScore2] = useState(0);

  const targetScore =
  difficulty === 'easy'
    ? 10 + Math.floor(level * 0.6)
    : difficulty === 'normal'
    ? 14 + Math.floor(level * 0.8)
    : 18 + Math.floor(level * 1.0);
  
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
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>🔨</div>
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
            <button onClick={() => startGame(false, level)} style={{ ...primaryBtn, backgroundColor: '#d97706' }}>▶ Jugar Nivel {level} (1J)</button>
            <button onClick={() => startGame(true, level)} style={{ ...primaryBtn, backgroundColor: '#7c3aed' }}>👥 Duelo por turnos (2J)</button>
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
        <span>{isTwoPlayers ? `Turno J${turn}` : `Nv. ${level}`} • ⏱ {timeLeft}s</span>
        {isTwoPlayers ? (
          <span><span style={{ color: '#4ade80' }}>J1:{score1}</span> | <span style={{ color: '#c084fc' }}>J2:{score2}</span></span>
        ) : (
          <span style={{ color: '#fbbf24' }}>🐹 {score1}/{targetScore}</span>
        )}
      </div>

      {/* Contenedor centrado que mantiene el tablero perfectamente cuadrado */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gridTemplateRows: 'repeat(3, 1fr)',
          gap: '12px',
          width: 'min(92vw, 70dvh)',
          height: 'min(92vw, 70dvh)',
          flexShrink: 0,
          padding: '16px',
          background: 'linear-gradient(160deg, #4ade80 0%, #16a34a 55%, #14532d 100%)',
          borderRadius: '24px',
          border: '4px solid #86efac',
          boxShadow: '0 14px 34px rgba(0,0,0,0.55), inset 0 4px 12px rgba(255,255,255,0.28)',
          boxSizing: 'border-box',
        }}>
          {Array.from({ length: 9 }).map((_, idx) => {
            const hasItem = activeIdx === idx;
            return (
              <button
                key={idx}
                onPointerDown={() => hitHole(idx)}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  border: '4px solid #78350f',
                  background: 'radial-gradient(circle at 50% 35%, #451a03 0%, #1c0a00 85%)',
                  boxShadow: 'inset 0 8px 14px rgba(0,0,0,0.8)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                  padding: 0,
                }}
              >
                {hasItem && (isBomb ? <BombSprite /> : <MoleSprite />)}
              </button>
            );
          })}
        </div>
      </div>

      {mode === 'playing' && <p style={hintStyle}>Toca los topos rápido • ¡Evita las bombas!</p>}

      {(mode === 'won' || mode === 'gameover') && (
        <div style={overlayStyle}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            {isTwoPlayers
              ? score1 > score2
                ? `¡Gana J1 (${score1} vs ${score2})!`
                : score2 > score1
                ? `¡Gana J2 (${score2} vs ${score1})!`
                : `¡Empate (${score1} - ${score2})!`
              : mode === 'won'
              ? `¡Nivel ${level} superado!`
              : `¡Se acabó el tiempo! Lograste ${score1}/${targetScore}`}
          </p>
          {mode === 'won' && !isTwoPlayers && level < 100 ? (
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
const playScreenStyle = { flex: 1, width: '100%', minHeight: '100dvh', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '12px 8px 16px', backgroundColor: '#0f172a', color: '#f8fafc', touchAction: 'manipulation', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', gap: '8px' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '0 6px' };
const hintStyle = { fontSize: '12px', color: '#94a3b8', margin: 0 };
const overlayStyle = { padding: '6px 0' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
