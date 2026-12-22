// DEAD STRATUM — grid levels, doors, keys, switches
import * as THREE from './vendor/three.module.js';
import { T, M } from './render.js';

const CELL = 2.0;
const H = 3.2;

export const LEVELS = [
  {
    id: 1,
    name: 'B1 駐車区',
    en: 'PARKING B1',
    briefing: '地下施設 B1。赤いカードキーを回収し、封鎖扉を開けて搬入口へ向かえ。変異体が徘徊している。',
    bgm: 'facility',
    fog: [0.55, 0.52, 0.48],
    fogD: 0.032,
    amb: [0.32, 0.28, 0.24],
    lights: [
      { pos: [-8, 2.5, -6], col: [1.0, 0.7, 0.4] },
      { pos: [10, 2.4, 8], col: [0.5, 0.65, 1.0] },
      { pos: [0, 2.6, 0], col: [0.85, 0.8, 0.65] },
    ],
    floorTex: 'parking',
    wallTex: 'brick',
    map: [
      '####################',
      '#S...e.............#',
      '#.####..####..######',
      '#......k..#....e...#',
      '#####.####.#.####..#',
      '#.....#..e.#.#...#.#',
      '#.###.#.####.#.#.#.#',
      '#.....#......#.#.#.#',
      '#####.########.#.#.#',
      '#..............#>#.#',
      '####.##########.#D1#',
      '#..................#',
      '####################',
    ],
    waves: [
      { at: 0, types: ['grunt', 'grunt'] },
      { at: 45, types: ['crawler', 'grunt'] },
      { at: 90, zone: 'exit', types: ['grunt', 'crawler', 'spitter'] },
    ],
    weapons: [{ id: 'shotgun', x: -6, z: 4 }],
    pickups: [{ kind: 'ammo', x: 8, z: -2, amount: 16 }, { kind: 'herb', x: -2, z: 8 }],
    exitNeed: 'red',
    next: 2,
  },
  {
    id: 2,
    name: 'B2 実験棟',
    en: 'LAB WING B2',
    briefing: '研究区画。青キーと電源スイッチを起動して、セキュリティ扉を解除。中ボス「鉄の番犬」に注意。',
    bgm: 'lab',
    fog: [0.12, 0.18, 0.22],
    fogD: 0.038,
    amb: [0.24, 0.26, 0.32],
    lights: [
      { pos: [-12, 2.4, 0], col: [0.4, 0.9, 1.0] },
      { pos: [12, 2.4, -4], col: [0.9, 0.5, 0.9] },
      { pos: [0, 2.5, 10], col: [0.7, 0.85, 0.5] },
    ],
    floorTex: 'labTile',
    wallTex: 'labWall',
    map: [
      '######################',
      '#S..e..e.............#',
      '#.#######....#######.#',
      '#.#.....#....#.....#.#',
      '#.#.K#..#....#.s.#...#',
      '#.#.#.#.######.#.#.#.#',
      '#...#.#........#.#...#',
      '###.#.########.#.#####',
      '#...#...#....#...#...#',
      '#.#####.#.##.#.#####.#',
      '#.....#.#....#.....#.#',
      '#.###.#.######.###.#.#',
      '#.#...#..........#.#D2',
      '#.#.##############.#.#',
      '#.#.....B..........#>#',
      '######################',
    ],
    waves: [
      { at: 0, types: ['spitter', 'grunt'] },
      { at: 5, forward: true, types: ['grunt', 'spitter'] },
      { at: 35, types: ['crawler', 'crawler', 'spitter'] },
      { at: 3, door: 'D2', boss: 'hound' },
      { at: 110, zone: 'exit', types: ['grunt', 'spitter'] },
    ],
    weapons: [{ id: 'smg', x: 4, z: -6 }],
    pickups: [{ kind: 'medkit', x: -8, z: 6 }, { kind: 'ammo', x: 10, z: 2, amount: 24 }],
    switchOpens: 'D2',
    exitNeed: 'blue',
    next: 3,
  },
  {
    id: 3,
    name: 'B3 炉心',
    en: 'CORE REACTOR',
    briefing: '炉心室。守護者「コア・ウォーデン」を倒し、非常シャットダウンを完了させよ。これが最後だ。',
    bgm: 'reactor',
    bossBgm: 'boss',
    fog: [0.08, 0.12, 0.18],
    fogD: 0.042,
    amb: [0.28, 0.3, 0.38],
    lights: [
      { pos: [0, 3.2, 0], col: [0.3, 0.9, 1.2] },
      { pos: [-10, 2.3, -8], col: [1.0, 0.35, 0.2] },
      { pos: [10, 2.3, 8], col: [1.0, 0.35, 0.2] },
    ],
    floorTex: 'rust',
    wallTex: 'reactor',
    map: [
      '########################',
      '#S..e.e......e.........#',
      '#..##################..#',
      '#..#.......e...........#',
      '#..#.######..######..#.#',
      '#..#.#....#..#....#..#.#',
      '#..#.#.####..####.#..#.#',
      '#..#.#............#..#.#',
      '#..#.############.#..#.#',
      '#..#..............#..#.#',
      '#..#######...######..#.#',
      '#.........#...#......#.#',
      '#.#########...#.######.#',
      '#.#...........#.....#..#',
      '#.#.###########.###.#..#',
      '#.#.#...............#..#',
      '#.#.#.#####.#####.###..#',
      '#...#...#...#...#....#.#',
      '#.#####.#.###.#.#####.##',
      '#.......#..B..#......#>#',
      '########################',
    ],
    waves: [
      { at: 0, types: ['crawler', 'spitter'] },
      { at: 4, forward: true, types: ['grunt', 'spitter'] },
      { at: 40, types: ['grunt', 'grunt', 'spitter'] },
      { at: 12, zone: 'boss', boss: 'warden' },
    ],
    pickups: [{ kind: 'ammo', x: -4, z: 0, amount: 30 }, { kind: 'herb', x: 4, z: 0 }, { kind: 'medkit', x: 0, z: -8 }],
    exitNeed: 'boss',
    next: null,
  },
];

/** @returns level runtime state */
export function buildLevel(scene, levelDef, meshToLambert) {
  const group = new THREE.Group();
  scene.add(group);
  const solids = [];
  const colliders = [];
  const doors = new Map();
  const switches = [];
  const markers = { spawn: [0, 9], spawnYaw: 0, spawnIJ: [0, 1], exit: null, weapons: [], pickups: [], enemySpawns: [] };
  const WALK = new Set(['.', 'S', 'k', 'K', 's', '>', 'B']);
  const rows = levelDef.map;
  const h = rows.length, w = rows[0].length;
  const ox = -(w * CELL) / 2, oz = -(h * CELL) / 2;
  const bounds = { w: w * CELL, h: h * CELL, ox, oz, hw: (w * CELL) / 2, hd: (h * CELL) / 2 };

  const addSolid = (geo, tex, rep, pos, rot = [0, 0, 0], emi = 0, bounce = 1, collide = true) => {
    const mat = M(tex, rep, emi);
    if (bounce === 0 && mat.uniforms?.uUseB) mat.uniforms.uUseB.value = 0;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    group.add(m);
    solids.push(m);
    if (collide && geo.type === 'BoxGeometry') {
      m.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(m);
      colliders.push({ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, mesh: m });
    }
    return m;
  };

  const floorG = new THREE.BoxGeometry(CELL + 0.14, 0.14, CELL + 0.14, 1, 1, 1);
  const ceilG = new THREE.BoxGeometry(CELL + 0.32, 0.34, CELL + 0.32, 1, 1, 1);
  const ftex = T[levelDef.floorTex] || T.floor;
  const ceilTex = T.plaster;
  const ftRep = [Math.max(4, w), Math.max(4, h)];
  addSolid(
    new THREE.BoxGeometry(bounds.w + 1, 0.24, bounds.h + 1, 1, 1, 1),
    ftex, ftRep, [0, -0.05, 0], [0, 0, 0], 0, 0, false,
  );
  const wallG = new THREE.BoxGeometry(CELL, H, CELL, 2, 4, 2);
  const wt = levelDef.wallTex;

  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const ch = rows[j][i];
      const x = ox + i * CELL + CELL / 2;
      const z = oz + j * CELL + CELL / 2;
      addSolid(floorG, ftex, [1, 1], [x, 0.07, z], [0, 0, 0], 0.025, 0, false);
      addSolid(ceilG, ceilTex, [1, 1], [x, H - 0.17, z], [0, 0, 0], 0.06, 0, false);
      if (ch === '#') addSolid(wallG, T[wt] || T.brick, [1, 1], [x, H / 2, z]);
      else if (ch === 'S') { markers.spawn = [x, z]; markers.spawnIJ = [i, j]; }
      else if (ch === 'e') markers.enemySpawns.push([x, z]);
      else if (ch === '>') markers.exit = { x, z, r: 1.4 };
      else if (ch === 'k') markers.pickups.push({ kind: 'keyRed', x, z });
      else if (ch === 'K') markers.pickups.push({ kind: 'keyBlue', x, z });
      else if (ch === 's') switches.push({ x, z, on: false, mesh: null });
      else if (ch === 'B') markers.bossSpawn = [x, z];
      else if (ch.startsWith('D')) {
        const id = ch;
        const door = addSolid(new THREE.BoxGeometry(CELL * 0.92, H * 0.95, 0.35, 2, 4, 1), T.door, [1, 2], [x, H / 2, z]);
        door.userData.doorId = id;
        doors.set(id, { id, mesh: door, open: false, key: id === 'D1' ? 'red' : id === 'D2' ? 'blue' : null, needsSwitch: id === 'D2' });
      }
    }
  }

  for (const sw of switches) {
    const m = addSolid(new THREE.BoxGeometry(0.4, 0.5, 0.25, 1, 1, 1), T.hazard, [1, 1], [sw.x, 0.55, sw.z], [0, 0.2, 0], 0x112200);
    sw.mesh = m;
  }

  if (levelDef.id === 3) {
    addSolid(new THREE.CylinderGeometry(1.4, 1.8, 1.0, 6), T.rust, [1, 1], [-12, 0.5, -10], [0, 0, 0], 0, 0, false);
    addSolid(new THREE.CylinderGeometry(1.4, 1.8, 1.0, 6), T.rust, [1, 1], [12, 0.5, -10], [0, 0, 0], 0, 0, false);
    for (const [x, z] of [[-10, 8], [10, 8], [-8, -4], [8, -4]]) {
      addSolid(new THREE.CylinderGeometry(0.35, 0.45, 2.8, 6), T.rust, [1, 2], [x, 1.4, z], [0, 0, 0], 0, 0, false);
      addSolid(new THREE.BoxGeometry(0.2, 0.15, 0.2, 1, 1, 1), T.hazard, [1, 1], [x, 2.85, z], [0, 0, 0], 0x221100, 0, false);
    }
    addSolid(new THREE.BoxGeometry(3, 0.12, 3, 2, 1, 2), T.metal, [2, 1], [0, 0.06, -6], [0, 0, 0], 0, 0, false);
  }
  if (levelDef.id === 2) {
    for (const x of [-5, 0, 5]) addSolid(new THREE.BoxGeometry(1.4, 0.9, 0.6, 2, 1, 1), T.labTile, [1, 1], [x, 0.45, -2], [0, 0.2, 0], 0x102018);
  }

  // Face player toward the widest open exit from spawn (corridor, not wall)
  const [si, sj] = markers.spawnIJ;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let best = dirs[0], bestScore = -1;
  for (const [di, dj] of dirs) {
    let score = 0, ni = si + di, nj = sj + dj;
    while (ni >= 0 && nj >= 0 && ni < w && nj < h) {
      const c = rows[nj][ni];
      if (c === '#') break;
      if (WALK.has(c) || c.startsWith('D') || c === 'e') score++;
      ni += di; nj += dj;
    }
    if (score > bestScore) { bestScore = score; best = [di, dj]; }
  }
  markers.spawnYaw = Math.atan2(-best[0], -best[1]);

  if (levelDef.id === 1) {
    for (const [px, pz] of [[-4, 4], [4, 2], [-2, -2]]) {
      addSolid(new THREE.BoxGeometry(0.35, 2.6, 0.35, 1, 3, 1), T.metal, [1, 3], [px, 1.3, pz]);
    }
  }

  if (meshToLambert) group.traverse((o) => meshToLambert(o));

  return {
    group,
    solids,
    colliders,
    doors,
    switches,
    markers,
    bounds,
    levelDef,
    dispose() {
      scene.remove(group);
      group.traverse((o) => {
        o.geometry?.dispose?.();
      });
    },
  };
}

export function collideXZ(pos, r, colliders) {
  for (let it = 0; it < 2; it++) {
    for (const c of colliders) {
      if (c.mesh && !c.mesh.visible) continue;
      const cx = Math.max(c.x0, Math.min(pos.x, c.x1));
      const cz = Math.max(c.z0, Math.min(pos.z, c.z1));
      const dx = pos.x - cx, dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2), k = (r - d) / d;
        pos.x += dx * k; pos.z += dz * k;
      }
    }
  }
}

export function openDoor(doors, id) {
  const d = doors.get(id);
  if (!d || d.open) return false;
  d.open = true;
  if (d.mesh) {
    d.mesh.visible = false;
    d.mesh.userData.solid = false;
  }
  return true;
}