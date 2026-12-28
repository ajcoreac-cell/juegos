import { useState, useEffect, useRef, useCallback } from 'react';

const MAP_W = 1000;
const MAP_D = 1000;
const MAX_H = 7;

// Bloques más pequeños para ver más mundo y construir con mayor detalle
const TILE_W = 34;
const TILE_H = 17;
const BLOCK_H = 18;
const VIEW_RADIUS = 11;

const DIFF_CFG = {
  easy: { missionCount: 2, diamondRate: 0.045 },
  normal: { missionCount: 3, diamondRate: 0.03 },
  hard: { missionCount: 4, diamondRate: 0.018 },
};

const BLOCK_STYLES = {
  1: { name: 'Pasto', top: '#4ade80', left: '#92400e', right: '#5c2808', topEdge: '#22c55e' },
  2: { name: 'Tierra', top: '#b45309', left: '#78350f', right: '#451a03' },
  3: { name: 'Piedra', top: '#cbd5e1', left: '#64748b', right: '#334155' },
  4: { name: 'Madera', top: '#d97706', left: '#92400e', right: '#5c2808' },
  5: { name: 'Hojas', top: '#86efac', left: '#16a34a', right: '#14532d' },
  6: { name: 'Diamante', top: '#67e8f9', left: '#06b6d4', right: '#155e75', ore: true },
  7: { name: 'Oro', top: '#fef08a', left: '#eab308', right: '#854d0e', ore: true },
  8: { name: 'Ladrillo', top: '#f87171', left: '#dc2626', right: '#991b1b' },
  9: { name: 'Cristal', top: '#bae6fd', left: 'rgba(125,211,252,0.75)', right: 'rgba(56,189,248,0.6)' },
};

const HOTBAR = [
  { id: 'pick', label: '⛏️' },
  { id: 1, label: '🟩' },
  { id: 2, label: '🟫' },
  { id: 3, label: '⬜' },
  { id: 4, label: '🪵' },
  { id: 8, label: '🧱' },
  { id: 9, label: '🧊' },
];

// Hash determinístico para generar un mundo 1000x1000 sin gastar RAM
function hash2(x, y, seed) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function getBaseBlock(x, y, z, seed, diamondRate) {
  if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_D || z < 0 || z >= MAX_H) return 0;
  if (z === 0) return 3; // Base de piedra

  const hill = Math.sin(x * 0.16 + seed) * Math.cos(y * 0.16 + seed * 0.7);
  const topZ = hill > 0.35 ? 2 : 1;

  if (z < topZ) return 2;
  if (z === topZ) {
    const r = hash2(x, y, seed + 19);
    if (r < diamondRate && !(x === 500 && y === 500)) return 6;
    if (r < diamondRate + 0.035 && !(x === 500 && y === 500)) return 7;
    return 1;
  }

  const treeHash = hash2(x, y, seed + 73);
  if (treeHash < 0.032 && !(x === 500 && y === 500)) {
    if (z === topZ + 1) return 4;
    if (z === topZ + 2) return 5;
  }
  return 0;
}

function getBlock(worldRef, x, y, z) {
  const k = `${x},${y},${z}`;
  if (worldRef.modified.has(k)) return worldRef.modified.get(k);
  return getBaseBlock(x, y, z, worldRef.seed, worldRef.diamondRate);
}

function getTopZ(worldRef, x, y) {
  const gx = Math.max(0, Math.min(MAP_W - 1, Math.floor(x)));
  const gy = Math.max(0, Math.min(MAP_D - 1, Math.floor(y)));
  for (let z = MAX_H - 1; z >= 0; z--) {
    if (getBlock(worldRef, gx, gy, z) !== 0) return z + 1;
  }
  return 1;
}

function buildMissions(level, count) {
  const pool = [
    { id: 'build', type: 'build', icon: '🏗️', label: 'Construye bloques', goal: Math.min(18, 5 + Math.floor(level / 4)) },
    { id: 'mine_diamond', type: 'mine', blockId: 6, icon: '💎', label: 'Mina diamantes', goal: Math.min(8, 2 + Math.floor(level / 8)) },
    { id: 'mine_gold', type: 'mine', blockId: 7, icon: '🟡', label: 'Mina oro', goal: Math.min(8, 2 + Math.floor(level / 6)) },
    { id: 'mine_any', type: 'mine_any', icon: '⛏️', label: 'Mina bloques', goal: Math.min(20, 6 + Math.floor(level / 3)) },
    { id: 'explore', type: 'explore', icon: '🧭', label: 'Explora pasos', goal: Math.min(90, 30 + level * 2) },
  ];
  const selected = [];
  for (let i = 0; i < count; i++) {
    const m = pool[(level + i - 1) % pool.length];
    selected.push({ ...m, progress: 0, done: false });
  }
  return selected;
}

// Animales 3D que caminan cerca del jugador
function createInitialAnimals(px, py) {
  const types = ['sheep', 'cow', 'pig'];
  const list = [];
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const dist = 3 + Math.random() * 6;
    list.push({
      id: i,
      type: types[i % types.length],
      x: px + Math.cos(angle) * dist,
      y: py + Math.sin(angle) * dist,
      dx: 0,
      dy: 0,
      timer: Math.floor(Math.random() * 80),
      facing: 1,
    });
  }
  return list;
}

export default function BlockCraftGame({
  difficulty = 'normal',
  stats = { maxLevel: 1, record: 0, stars: 0 },
  onSaveProgress,
  onBack,
}) {
  const cfg = DIFF_CFG[difficulty] || DIFF_CFG.normal;
  const maxUnlocked = stats.maxLevel || 1;

  const [mode, setMode] = useState('menu');
  const [level, setLevel] = useState(maxUnlocked);
  const [tool, setTool] = useState('pick');
  const [score, setScore] = useState(0);
  const [inv, setInv] = useState({ 1: 12, 2: 12, 3: 10, 4: 12, 8: 16, 9: 10 });
  const [missions, setMissions] = useState([]);
  const [coords, setCoords] = useState({ x: 500, y: 500 });
  const [joyUI, setJoyUI] = useState({ dx: 0, dy: 0 });

  const canvasRef = useRef(null);
  const joyOriginRef = useRef(null);
  const stateRef = useRef({
    modified: new Map(),
    seed: 101,
    diamondRate: cfg.diamondRate,
    px: 500.5,
    py: 500.5,
    pz: 2,
    vz: 0,
    onGround: true,
    joyX: 0,
    joyY: 0,
    walkFrame: 0,
    stepsAccum: 0,
    facing: 1,
    tool: 'pick',
    inv: { 1: 12, 2: 12, 3: 10, 4: 12, 8: 16, 9: 10 },
    score: 0,
    missions: [],
    animals: [],
    running: false,
  });

  useEffect(() => {
    stateRef.current.tool = tool;
  }, [tool]);

  const finishLevel = useCallback(
    (finalScore) => {
      stateRef.current.running = false;
      setMode('won');
      onSaveProgress?.({
        score: finalScore,
        passedLevel: level,
        starsEarned: 3,
      });
    },
    [level, onSaveProgress]
  );

  const advanceMission = useCallback(
    (eventType, blockId = null, amount = 1) => {
      const s = stateRef.current;
      let changed = false;

      s.missions.forEach((m) => {
        if (m.done) return;
        const match =
          (eventType === 'mine' && m.type === 'mine' && m.blockId === blockId) ||
          (eventType === 'mine' && m.type === 'mine_any') ||
          (eventType === 'build' && m.type === 'build') ||
          (eventType === 'explore' && m.type === 'explore');

        if (match) {
          m.progress = Math.min(m.goal, m.progress + amount);
          if (m.progress >= m.goal) {
            m.done = true;
            s.score += 100;
            setScore(s.score);
          }
          changed = true;
        }
      });

      if (changed) {
        setMissions(s.missions.map((m) => ({ ...m })));
        if (s.missions.length > 0 && s.missions.every((m) => m.done)) {
          setTimeout(() => finishLevel(s.score + level * 25), 180);
        }
      }
    },
    [finishLevel, level]
  );

  const startGame = (selectedLvl = level) => {
    const safeLevel = Math.min(selectedLvl, maxUnlocked, 100);
    const seed = safeLevel * 137 + 42;
    const initInv = { 1: 12, 2: 12, 3: 10, 4: 12, 8: 16, 9: 10 };
    const initMissions = buildMissions(safeLevel, cfg.missionCount);

    const tempRef = {
      modified: new Map(),
      seed,
      diamondRate: cfg.diamondRate,
    };

    stateRef.current = {
      ...tempRef,
      px: 500.5,
      py: 500.5,
      pz: getTopZ(tempRef, 500.5, 500.5),
      vz: 0,
      onGround: true,
      joyX: 0,
      joyY: 0,
      walkFrame: 0,
      stepsAccum: 0,
      facing: 1,
      tool: 'pick',
      inv: initInv,
      score: 0,
      missions: initMissions,
      animals: createInitialAnimals(500.5, 500.5),
      running: true,
    };

    setLevel(safeLevel);
    setTool('pick');
    setScore(0);
    setInv(initInv);
    setMissions(initMissions);
    setCoords({ x: 500, y: 500 });
    setJoyUI({ dx: 0, dy: 0 });
    setMode('playing');
  };

  useEffect(() => {
    if (mode !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let lastHudUpdate = 0;

    const toIso = (x, y, z, originX, originY) => ({
      sx: originX + (x - y) * (TILE_W / 2),
      sy: originY + (x + y) * (TILE_H / 2) - z * BLOCK_H,
    });

    const drawIsoCube = (sx, sy, style) => {
      const hw = TILE_W / 2;
      const hh = TILE_H / 2;

      ctx.fillStyle = style.top;
      ctx.beginPath();
      ctx.moveTo(sx, sy - hh);
      ctx.lineTo(sx + hw, sy);
      ctx.lineTo(sx, sy + hh);
      ctx.lineTo(sx - hw, sy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = style.left;
      ctx.beginPath();
      ctx.moveTo(sx - hw, sy);
      ctx.lineTo(sx, sy + hh);
      ctx.lineTo(sx, sy + hh + BLOCK_H);
      ctx.lineTo(sx - hw, sy + BLOCK_H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = style.right;
      ctx.beginPath();
      ctx.moveTo(sx + hw, sy);
      ctx.lineTo(sx, sy + hh);
      ctx.lineTo(sx, sy + hh + BLOCK_H);
      ctx.lineTo(sx + hw, sy + BLOCK_H);
      ctx.closePath();
      ctx.fill();

      if (style.topEdge) {
        ctx.fillStyle = style.topEdge;
        ctx.beginPath();
        ctx.moveTo(sx - hw, sy);
        ctx.lineTo(sx, sy + hh);
        ctx.lineTo(sx, sy + hh + 5);
        ctx.lineTo(sx - hw, sy + 5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.moveTo(sx + hw, sy);
        ctx.lineTo(sx, sy + hh);
        ctx.lineTo(sx, sy + hh + 5);
        ctx.lineTo(sx + hw, sy + 5);
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy - hh);
      ctx.lineTo(sx + hw, sy);
      ctx.lineTo(sx + hw, sy + BLOCK_H);
      ctx.lineTo(sx, sy + hh + BLOCK_H);
      ctx.lineTo(sx - hw, sy + BLOCK_H);
      ctx.lineTo(sx - hw, sy);
      ctx.closePath();
      ctx.stroke();

      if (style.ore) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx - 4, sy - 1, 2, 0, Math.PI * 2);
        ctx.arc(sx + 4, sy + 2, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawAnimal3D = (sx, sy, animal) => {
      ctx.save();
      ctx.translate(sx, sy);

      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(animal.facing, 1);

      const palette =
        animal.type === 'sheep'
          ? { body: '#f8fafc', head: '#cbd5e1', legs: '#475569' }
          : animal.type === 'cow'
          ? { body: '#78350f', head: '#451a03', legs: '#1c1917' }
          : { body: '#f9a8d4', head: '#f472b6', legs: '#db2777' };

      // Patas
      ctx.fillStyle = palette.legs;
      ctx.fillRect(-6, -6, 3, 6);
      ctx.fillRect(3, -6, 3, 6);

      // Cuerpo cúbico 3D
      ctx.fillStyle = palette.body;
      ctx.beginPath();
      ctx.roundRect(-8, -16, 16, 11, 2);
      ctx.fill();

      // Cabeza
      ctx.fillStyle = palette.head;
      ctx.beginPath();
      ctx.roundRect(5, -20, 8, 8, 2);
      ctx.fill();

      // Ojo
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(10, -17, 1.8, 1.8);

      ctx.restore();
    };

    const drawPlayer3D = (sx, sy, facing, walkFrame, activeTool) => {
      ctx.save();
      ctx.translate(sx, sy);

      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(facing, 1);
      const swing = Math.sin(walkFrame * 0.55) * 4.5;

      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-4 - swing * 0.4, -12, 4, 12);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(1 + swing * 0.4, -12, 4, 12);

      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-6, -24, 12, 13);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-6, -24, 5, 13);

      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-6, -36, 12, 12);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-6, -36, 12, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(1, -30, 2.5, 2.5);

      ctx.save();
      ctx.translate(3, -22);
      ctx.rotate(-swing * 0.05);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-1.5, 0, 4, 10);
      if (activeTool === 'pick') {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, 7, 10, 2);
        ctx.fillStyle = '#67e8f9';
        ctx.fillRect(8, 2, 3, 11);
      } else {
        const st = BLOCK_STYLES[activeTool];
        if (st) {
          ctx.fillStyle = st.top;
          ctx.fillRect(2, 5, 7, 7);
        }
      }
      ctx.restore();
      ctx.restore();
    };

    const loop = (now) => {
      const s = stateRef.current;
      if (!s.running) return;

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

      // Movimiento ágil con joystick
      const speed = 0.18;
      if (Math.hypot(s.joyX, s.joyY) > 0.08) {
        const isoDx = (s.joyX + s.joyY) * speed;
        const isoDy = (s.joyY - s.joyX) * speed;
        const nx = Math.max(1, Math.min(MAP_W - 2, s.px + isoDx));
        const ny = Math.max(1, Math.min(MAP_D - 2, s.py + isoDy));

        const targetZ = getTopZ(s, nx, ny);
        if (targetZ <= s.pz + 1.05) {
          const moved = Math.hypot(nx - s.px, ny - s.py);
          s.px = nx;
          s.py = ny;
          s.stepsAccum += moved;
          if (s.stepsAccum >= 1) {
            const whole = Math.floor(s.stepsAccum);
            s.stepsAccum -= whole;
            advanceMission('explore', null, whole);
          }
        }
        s.facing = s.joyX >= 0 ? 1 : -1;
        s.walkFrame++;
      } else {
        s.walkFrame = 0;
      }

      // Mover animales de forma autónoma cerca del jugador
      s.animals.forEach((a) => {
        a.timer--;
        if (a.timer <= 0) {
          a.timer = 50 + Math.floor(Math.random() * 90);
          if (Math.random() < 0.65) {
            const ang = Math.random() * Math.PI * 2;
            a.dx = Math.cos(ang) * 0.032;
            a.dy = Math.sin(ang) * 0.032;
            a.facing = a.dx - a.dy >= 0 ? 1 : -1;
          } else {
            a.dx = 0;
            a.dy = 0;
          }
        }
        a.x = Math.max(1, Math.min(MAP_W - 2, a.x + a.dx));
        a.y = Math.max(1, Math.min(MAP_D - 2, a.y + a.dy));

        // Si un animal queda muy lejos del jugador, reaparece cerca
        if (Math.hypot(a.x - s.px, a.y - s.py) > VIEW_RADIUS + 4) {
          const ang = Math.random() * Math.PI * 2;
          a.x = Math.max(1, Math.min(MAP_W - 2, s.px + Math.cos(ang) * 8));
          a.y = Math.max(1, Math.min(MAP_D - 2, s.py + Math.sin(ang) * 8));
        }
      });

      if (now - lastHudUpdate > 150) {
        lastHudUpdate = now;
        setCoords({ x: Math.floor(s.px), y: Math.floor(s.py) });
      }

      // Gravedad y salto en Z
      const groundZ = getTopZ(s, s.px, s.py);
      s.vz -= 0.022;
      s.pz += s.vz;
      if (s.pz <= groundZ) {
        s.pz = groundZ;
        s.vz = 0;
        s.onGround = true;
      } else {
        s.onGround = false;
      }

      const baseCx = Math.floor(s.px);
      const baseCy = Math.floor(s.py);
      const relPx = s.px - baseCx;
      const relPy = s.py - baseCy;

      const targetOX = vw / 2 - (relPx - relPy) * (TILE_W / 2);
      const targetOY = vh / 2 - (relPx + relPy) * (TILE_H / 2) + s.pz * BLOCK_H;

      // Cielo
      const sky = ctx.createLinearGradient(0, 0, 0, vh);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.55, '#38bdf8');
      sky.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, vw, vh);

      // Sol
      ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
      ctx.beginPath();
      ctx.arc(vw - 50, 48, 24, 0, Math.PI * 2);
      ctx.fill();

      const minX = Math.max(0, baseCx - VIEW_RADIUS);
      const maxX = Math.min(MAP_W - 1, baseCx + VIEW_RADIUS);
      const minY = Math.max(0, baseCy - VIEW_RADIUS);
      const maxY = Math.min(MAP_D - 1, baseCy + VIEW_RADIUS);

      const pDepth = baseCx + baseCy;
      let playerDrawn = false;

      for (let d = minX + minY; d <= maxX + maxY; d++) {
        for (let y = minY; y <= maxY; y++) {
          const x = d - y;
          if (x < minX || x > maxX) continue;
          const rx = x - baseCx;
          const ry = y - baseCy;
          for (let z = 0; z < MAX_H; z++) {
            const id = getBlock(s, x, y, z);
            if (id !== 0) {
              const { sx, sy } = toIso(rx, ry, z, targetOX, targetOY);
              drawIsoCube(sx, sy, BLOCK_STYLES[id]);
            }
          }
        }

        // Dibujar animales que están en esta profundidad
        s.animals.forEach((a) => {
          const ax = Math.floor(a.x);
          const ay = Math.floor(a.y);
          if (ax + ay === d && ax >= minX && ax <= maxX && ay >= minY && ay <= maxY) {
            const az = getTopZ(s, a.x, a.y);
            const pos = toIso(a.x - baseCx - 0.5, a.y - baseCy - 0.5, az - 0.25, targetOX, targetOY);
            drawAnimal3D(pos.sx, pos.sy, a);
          }
        });

        if (!playerDrawn && d === pDepth) {
          const pPos = toIso(relPx - 0.5, relPy - 0.5, s.pz - 0.2, targetOX, targetOY);
          drawPlayer3D(pPos.sx, pPos.sy, s.facing, s.walkFrame, s.tool);
          playerDrawn = true;
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, advanceMission]);

  // Tocar para minar (Pico) o construir (Bloque)
  const handleCanvasTap = (e) => {
    if (mode !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const tx = e.clientX - rect.left;
    const ty = e.clientY - rect.top;
    const vw = rect.width;
    const vh = rect.height;
    const s = stateRef.current;

    const baseCx = Math.floor(s.px);
    const baseCy = Math.floor(s.py);
    const relPx = s.px - baseCx;
    const relPy = s.py - baseCy;
    const originX = vw / 2 - (relPx - relPy) * (TILE_W / 2);
    const originY = vh / 2 - (relPx + relPy) * (TILE_H / 2) + s.pz * BLOCK_H;

    let hit = null;
    let bestDist = 24;

    for (let y = baseCy + VIEW_RADIUS; y >= baseCy - VIEW_RADIUS; y--) {
      for (let x = baseCx + VIEW_RADIUS; x >= baseCx - VIEW_RADIUS; x--) {
        if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_D) continue;
        for (let z = MAX_H - 1; z >= 0; z--) {
          const id = getBlock(s, x, y, z);
          if (id === 0) continue;
          const sx = originX + ((x - baseCx) - (y - baseCy)) * (TILE_W / 2);
          const sy = originY + ((x - baseCx) + (y - baseCy)) * (TILE_H / 2) - z * BLOCK_H;
          const d = Math.hypot(tx - sx, ty - sy);
          if (d < bestDist) {
            bestDist = d;
            hit = { x, y, z, id };
          }
          break;
        }
      }
    }

    if (!hit) return;

    if (s.tool === 'pick') {
      if (hit.z === 0) return;
      s.modified.set(`${hit.x},${hit.y},${hit.z}`, 0);

      if (hit.id === 6) s.score += 50;
      else if (hit.id === 7) s.score += 25;
      else s.score += 5;

      setScore(s.score);
      if (hit.id >= 1 && hit.id <= 4) {
        s.inv[hit.id] = (s.inv[hit.id] || 0) + 1;
        setInv({ ...s.inv });
      }
      advanceMission('mine', hit.id, 1);
    } else {
      const nz = hit.z + 1;
      if (nz < MAX_H && getBlock(s, hit.x, hit.y, nz) === 0 && (s.inv[s.tool] || 0) > 0) {
        s.modified.set(`${hit.x},${hit.y},${nz}`, s.tool);
        s.inv[s.tool] -= 1;
        s.score += 5;
        setInv({ ...s.inv });
        setScore(s.score);
        advanceMission('build', s.tool, 1);
      }
    }
  };

  // Joystick virtual
  const onJoyStart = (e) => {
    e.stopPropagation();
    const t = e.touches ? e.touches[0] : e;
    joyOriginRef.current = { x: t.clientX, y: t.clientY };
  };
  const onJoyMove = (e) => {
    e.stopPropagation();
    if (!joyOriginRef.current) return;
    const t = e.touches ? e.touches[0] : e;
    const maxR = 34;
    let dx = t.clientX - joyOriginRef.current.x;
    let dy = t.clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    stateRef.current.joyX = dx / maxR;
    stateRef.current.joyY = dy / maxR;
    setJoyUI({ dx, dy });
  };
  const onJoyEnd = () => {
    joyOriginRef.current = null;
    stateRef.current.joyX = 0;
    stateRef.current.joyY = 0;
    setJoyUI({ dx: 0, dy: 0 });
  };

  const handleJump = (e) => {
    e.stopPropagation();
    const s = stateRef.current;
    if (s.onGround) {
      s.vz = 0.25;
      s.onGround = false;
    }
  };

  if (mode === 'menu') {
    const canGoNext = level < maxUnlocked;
    return (
      <div style={menuScreenStyle}>
        <div style={menuCardStyle}>
          <div style={{ fontSize: '48px', marginBottom: '6px' }}>⛏️</div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Block Craft 3D</h2>
          <p style={{ margin: '4px 0 6px', fontSize: '12px', color: '#0284c7', fontWeight: 'bold' }}>
            Mundo 1000 × 1000 • Animales y Misiones
          </p>
          <p style={{ margin: '0 0 8px', fontSize: '13px', color: '#64748b' }}>
            Dificultad: <strong>{difficulty.toUpperCase()}</strong> • Récord: {stats.record}
          </p>
          <p style={{ margin: '0 0 16px', fontSize: '12px', color: '#16a34a', fontWeight: 'bold' }}>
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
            <button onClick={() => startGame(level)} style={{ ...primaryBtn, backgroundColor: '#16a34a' }}>
              ▶ Jugar Nivel {level}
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
        <button onClick={() => { stateRef.current.running = false; setMode('menu'); }} style={exitBtn}>← Salir</button>
        <span style={{ fontSize: '12px', color: '#cbd5e1' }}>Nv.{level} • X:{coords.x} Y:{coords.y}</span>
        <span style={{ color: '#38bdf8' }}>{score} pts</span>
      </div>

      {/* Área 3D a pantalla completa */}
      <div style={{ position: 'relative', flex: 1, width: '100%', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasTap}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
        />

        {/* Panel de Misiones */}
        {mode === 'playing' && (
          <div style={{
            position: 'absolute',
            top: '10px',
            left: '10px',
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            border: '1px solid rgba(56, 189, 248, 0.5)',
            borderRadius: '10px',
            padding: '8px 10px',
            textAlign: 'left',
            fontSize: '11px',
            color: '#f8fafc',
            pointerEvents: 'none',
            maxWidth: '175px',
          }}>
            <div style={{ fontWeight: 'bold', color: '#facc15', marginBottom: '4px' }}>🎯 Misiones</div>
            {missions.map((m) => (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '8px',
                  opacity: m.done ? 0.55 : 1,
                  textDecoration: m.done ? 'line-through' : 'none',
                  marginBottom: '2px',
                }}
              >
                <span>{m.icon} {m.label}</span>
                <strong>{m.progress}/{m.goal}</strong>
              </div>
            ))}
          </div>
        )}

        {mode === 'playing' && (
          <>
            {/* Joystick táctil */}
            <div
              onTouchStart={onJoyStart}
              onTouchMove={onJoyMove}
              onTouchEnd={onJoyEnd}
              onTouchCancel={onJoyEnd}
              style={{
                position: 'absolute',
                bottom: '18px',
                left: '18px',
                width: '96px',
                height: '96px',
                borderRadius: '50%',
                backgroundColor: 'rgba(15, 23, 42, 0.35)',
                border: '2px solid rgba(255,255,255,0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                touchAction: 'none',
              }}
            >
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: 'rgba(255,255,255,0.75)',
                transform: `translate(${joyUI.dx}px, ${joyUI.dy}px)`,
                boxShadow: '0 4px 10px rgba(0,0,0,0.4)',
              }} />
            </div>

            {/* Botón de salto */}
            <button
              onPointerDown={handleJump}
              style={{
                position: 'absolute',
                bottom: '28px',
                right: '20px',
                width: '68px',
                height: '68px',
                borderRadius: '50%',
                border: '2px solid rgba(255,255,255,0.55)',
                backgroundColor: 'rgba(15, 23, 42, 0.45)',
                color: '#ffffff',
                fontSize: '26px',
                fontWeight: 'bold',
                touchAction: 'none',
              }}
            >
              ⬆
            </button>
          </>
        )}
      </div>

      {/* Hotbar inferior con más bloques para construir */}
      {mode === 'playing' && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '5px', padding: '7px 4px', backgroundColor: '#0f172a', overflowX: 'auto' }}>
          {HOTBAR.map((item) => {
            const active = tool === item.id;
            const qty = typeof item.id === 'number' ? inv[item.id] || 0 : null;
            return (
              <button
                key={item.id}
                onClick={() => setTool(item.id)}
                style={{
                  minWidth: '46px',
                  height: '46px',
                  borderRadius: '10px',
                  border: active ? '3px solid #facc15' : '2px solid #475569',
                  background: active ? '#334155' : '#1e293b',
                  color: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '16px',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <span>{item.label}</span>
                {qty !== null && (
                  <span style={{ fontSize: '9px', fontWeight: 'bold', color: '#bae6fd', lineHeight: 1 }}>
                    {qty}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {mode === 'won' && (
        <div style={{ padding: '12px', backgroundColor: '#0f172a' }}>
          <p style={{ fontWeight: 'bold', fontSize: '16px', color: '#f8fafc', margin: '0 0 8px' }}>
            ¡Todas las misiones del nivel {level} completadas!
          </p>
          {level < 100 ? (
            <button onClick={() => startGame(level + 1)} style={{ ...primaryBtn, backgroundColor: '#16a34a', padding: '12px 22px' }}>
              Siguiente Nivel ({level + 1}) →
            </button>
          ) : (
            <button onClick={() => startGame(1)} style={{ ...primaryBtn, backgroundColor: '#0284c7', padding: '12px 22px' }}>
              🔄 Jugar de nuevo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const menuScreenStyle = { flex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)' };
const menuCardStyle = { width: '100%', maxWidth: '380px', backgroundColor: '#ffffff', borderRadius: '20px', padding: '24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(0,0,0,0.35)' };
const playScreenStyle = { flex: 1, width: '100%', height: '100dvh', display: 'flex', flexDirection: 'column', backgroundColor: '#0f172a', color: '#f8fafc', userSelect: 'none', boxSizing: 'border-box', textAlign: 'center', overflow: 'hidden' };
const hudStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', fontWeight: 'bold', padding: '8px 10px', backgroundColor: '#0f172a' };
const levelBtnStyle = { width: '40px', height: '40px', borderRadius: '10px', border: '1px solid #bae6fd', backgroundColor: '#f0f9ff', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer' };
const primaryBtn = { padding: '14px', borderRadius: '12px', border: 'none', color: '#ffffff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' };
const backBtn = { padding: '12px', borderRadius: '12px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' };
const exitBtn = { border: '1px solid #334155', backgroundColor: '#1e293b', color: '#f8fafc', borderRadius: '8px', padding: '6px 12px', fontWeight: 'bold', cursor: 'pointer' };
