// DEAD STRATUM — low-poly enemies + boss AI
import * as THREE from './vendor/three.module.js';
import { T, M } from './render.js';

export const ENEMY_TYPES = {
  grunt: { name: '変異体', model: 'zombie', variant: 'brute', hp: 5, touchDps: 5, speed: 0.78, stop: 1.5, melee: 2.0, score: 120 },
  crawler: { name: '這い寄る骨', model: 'skeleton', variant: 'runner', hp: 2, touchDps: 3.5, speed: 2.15, stop: 1.25, melee: 1.75, score: 90 },
  spitter: { name: '毒胞子', model: 'skeleton', variant: 'sniper', hp: 3, touchDps: 1, speed: 0.85, stop: 5.2, melee: 2.2, ideal: 7.2, ranged: true, range: 11, shotRate: 3.8, shotDmg: 1, score: 150 },
};

const BOSSES = {
  hound: {
    name: '鉄の番犬', hp: 48, scale: 1.55, touchDps: 8, speed: 1.35, stop: 1.8, melee: 2.4, score: 2500, mid: true,
    ranged: true, range: 10, shotRate: 2.2, shotDmg: 2,
  },
  warden: {
    name: 'コア・ウォーデン', hp: 95, scale: 2.1, touchDps: 10, speed: 0.95, stop: 2.2, melee: 2.8, score: 8000,
    ranged: true, range: 14, shotRate: 1.6, shotDmg: 2, summonRate: 8,
  },
};

function part(geo, tex, x, y, z, ry = 0, emi = 0, hitZone = 'body') {
  const m = new THREE.Mesh(geo, M(tex, [1, 1], emi));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.userData.hitZone = hitZone;
  return m;
}

function buildZombieGroup(variant = 'normal', s = 1) {
  const g = new THREE.Group();
  const skin = T.zombieSkin, rot = T.zombieRot;
  if (variant === 'brute') s *= 1.15;
  g.add(part(new THREE.BoxGeometry(0.34 * s, 0.34 * s, 0.34 * s, 1, 1, 1), skin, 0, 1.38 * s, 0, 0, 0, 'head'));
  const body = part(new THREE.BoxGeometry(0.52 * s, 0.58 * s, 0.3 * s, 2, 2, 1), rot, 0, 0.88 * s, 0);
  const la = part(new THREE.BoxGeometry(0.15 * s, 0.48 * s, 0.15 * s, 1, 1, 1), skin, -0.36 * s, 0.92 * s, 0, 0.25);
  const ra = part(new THREE.BoxGeometry(0.15 * s, 0.48 * s, 0.15 * s, 1, 1, 1), skin, 0.36 * s, 0.92 * s, 0, -0.25);
  const ll = part(new THREE.BoxGeometry(0.2 * s, 0.52 * s, 0.2 * s, 1, 1, 1), rot, -0.13 * s, 0.26 * s, 0.05);
  const rl = part(new THREE.BoxGeometry(0.2 * s, 0.52 * s, 0.2 * s, 1, 1, 1), rot, 0.13 * s, 0.26 * s, -0.05);
  g.add(body, la, ra, ll, rl);
  g.userData.anim = { la, ra, ll, rl, body };
  g.userData.feetY = 0;
  return g;
}

function buildSkeletonGroup(variant = 'runner', s = 1) {
  const g = new THREE.Group();
  const bone = T.bone, dark = T.boneDark;
  const tall = variant === 'sniper' ? 1.12 : 0.95;
  s *= tall;
  g.add(part(new THREE.BoxGeometry(0.28 * s, 0.3 * s, 0.28 * s, 1, 1, 1), bone, 0, 1.45 * s, 0, 0, 0, 'head'));
  const body = part(new THREE.BoxGeometry(0.38 * s, 0.52 * s, 0.18 * s, 2, 2, 1), dark, 0, 0.92 * s, 0);
  const la = part(new THREE.BoxGeometry(0.1 * s, 0.42 * s, 0.1 * s, 1, 1, 1), bone, -0.32 * s, 0.95 * s, 0, 0.15);
  const ra = part(new THREE.BoxGeometry(0.1 * s, 0.42 * s, 0.1 * s, 1, 1, 1), bone, 0.32 * s, 0.95 * s, 0, -0.15);
  const ll = part(new THREE.BoxGeometry(0.12 * s, 0.48 * s, 0.12 * s, 1, 1, 1), bone, -0.1 * s, 0.24 * s, 0.04);
  const rl = part(new THREE.BoxGeometry(0.12 * s, 0.48 * s, 0.12 * s, 1, 1, 1), bone, 0.1 * s, 0.24 * s, -0.04);
  if (variant === 'sniper') g.add(part(new THREE.BoxGeometry(0.06 * s, 0.7 * s, 0.06 * s, 1, 1, 1), dark, 0.34 * s, 1.0 * s, -0.05, -0.4));
  g.add(body, la, ra, ll, rl);
  g.userData.anim = { la, ra, ll, rl, body };
  g.userData.feetY = 0;
  return g;
}

function buildBossMesh(kind) {
  const def = BOSSES[kind];
  const g = buildZombieGroup('brute', def.scale);
  const mat = T.metal;
  g.add(part(new THREE.BoxGeometry(0.8 * def.scale, 0.35 * def.scale, 0.55 * def.scale, 2, 1, 2), mat, 0, 1.1 * def.scale, 0.2));
  if (kind === 'warden') {
    g.add(part(new THREE.BoxGeometry(0.5 * def.scale, 0.5 * def.scale, 0.5 * def.scale, 2, 2, 2), T.reactor, 0, 1.65 * def.scale, 0, 0, 0x306080, 'head'));
  }
  return g;
}

export function buildEnemyMesh(def) {
  if (def.bossKind) return buildBossMesh(def.bossKind);
  if (def.model === 'zombie') return buildZombieGroup(def.variant);
  return buildSkeletonGroup(def.variant);
}

export function spawnEnemy(scene, enemies, typeKey, x, z, opts = {}) {
  const base = opts.boss ? BOSSES[typeKey] : ENEMY_TYPES[typeKey];
  if (!base) return null;
  const def = { ...base, ...(opts.boss ? { bossKind: typeKey } : { model: base.model, variant: base.variant }) };
  const mesh = buildEnemyMesh(def);
  mesh.position.set(x, 0, z);
  scene.add(mesh);
  const e = {
    type: typeKey, def, mesh, hp: def.hp, maxHp: def.hp, flash: 0, alive: true,
    shotCd: 0, wander: Math.random() * 6, touchAcc: 0, boss: !!opts.boss, animT: 0,
    summonCd: def.summonRate || 0,
  };
  enemies.push(e);
  return e;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function animateEnemy(e, dt, moving) {
  const a = e.mesh?.userData?.anim;
  if (!a) return;
  e.animT += dt * (moving ? 9 : 2);
  const s = Math.sin(e.animT);
  if (a.ll) a.ll.rotation.x = s * 0.45;
  if (a.rl) a.rl.rotation.x = -s * 0.45;
  if (a.la) a.la.rotation.x = -s * 0.35;
  if (a.ra) a.ra.rotation.x = s * 0.35;
}

export function updateEnemies(ctx, dt) {
  const { player, enemies, bounds, colliders, collideXZ, damagePlayer, setRootEmissive, onBossSummon } = ctx;
  for (const e of enemies) {
    if (!e.alive || !e.mesh) continue;
    const m = e.mesh;
    const def = e.def;
    const dx = player.pos.x - m.position.x;
    const dz = player.pos.z - m.position.z;
    let dist = Math.hypot(dx, dz);
    const toP = dist > 1e-4 ? new THREE.Vector3(dx / dist, 0, dz / dist) : new THREE.Vector3(0, 0, 1);
    const strafe = new THREE.Vector3(-toP.z, 0, toP.x);
    const spd = def.speed * dt;
    let moving = false;

    if (def.ranged) {
      e.shotCd = (e.shotCd ?? 0) - dt;
      if (dist >= def.stop && dist <= def.range && e.shotCd <= 0) {
        e.shotCd = def.shotRate;
        if (Math.random() < 0.55) {
          damagePlayer(def.shotDmg, def.name);
          setRootEmissive(m, 0.9, 0.4, 0.9);
          setTimeout(() => { if (e.alive) setRootEmissive(m, 0, 0, 0); }, 80);
        }
      }
      if (dist < def.stop) { m.position.addScaledVector(toP, -spd * 1.1); moving = true; }
      else if (dist > def.range) { m.position.addScaledVector(toP, spd * 0.4); moving = true; }
      else {
        const ideal = def.ideal ?? 7;
        if (dist > ideal + 0.5) { m.position.addScaledVector(toP, spd * 0.3); moving = true; }
        else if (dist < ideal - 0.5) { m.position.addScaledVector(toP, -spd * 0.35); moving = true; }
        else { m.position.addScaledVector(strafe, Math.sin(e.wander) * spd * 0.45); e.wander += dt; }
      }
    } else {
      m.rotation.y = Math.atan2(toP.x, toP.z);
      if (dist > def.stop + 0.08) { m.position.addScaledVector(toP, spd); moving = true; }
      else if (dist < def.stop - 0.1) { m.position.addScaledVector(toP, -spd * 1.2); moving = true; }
      else { m.position.addScaledVector(strafe, Math.sin(e.wander) * spd * 0.6); e.wander += dt * 1.3; }
    }

    if (def.summonRate && e.boss) {
      e.summonCd -= dt;
      if (e.summonCd <= 0 && onBossSummon) { e.summonCd = def.summonRate; onBossSummon(e); }
    }

    dist = Math.hypot(m.position.x - player.pos.x, m.position.z - player.pos.z);
    if (dist < def.stop && dist > 1e-4) {
      const s = def.stop / dist;
      m.position.x = player.pos.x + (m.position.x - player.pos.x) * s;
      m.position.z = player.pos.z + (m.position.z - player.pos.z) * s;
    }
    m.position.y = 0;
    m.position.x = clamp(m.position.x, -bounds.hw + 0.5, bounds.hw - 0.5);
    m.position.z = clamp(m.position.z, -bounds.hd + 0.5, bounds.hd - 0.5);
    collideXZ(m.position, 0.42);

    if (dist <= def.melee) {
      e.touchAcc += def.touchDps * dt;
      if (e.touchAcc >= 10 && player.hurtI <= 0) { e.touchAcc = 0; damagePlayer(1, def.name); }
    } else e.touchAcc = 0;

    e.flash = Math.max(0, e.flash - dt);
    if (e.flash > 0) setRootEmissive(m, 1, 0.45, 0.25);
    else if (e.alive) setRootEmissive(m, 0, 0, 0);

    animateEnemy(e, dt, moving);
  }
}

export { BOSSES };