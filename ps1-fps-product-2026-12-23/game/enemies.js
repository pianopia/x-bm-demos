// DEAD STRATUM — low-poly enemies + boss AI
import * as THREE from './vendor/three.module.js';
import { T, M } from './render.js';

export const ENEMY_TYPES = {
  grunt: { name: '変異体', model: 'zombie', variant: 'brute', hp: 4, touchDps: 5, speed: 0.78, stop: 1.5, melee: 2.0, score: 120 },
  crawler: { name: '這い寄る骨', model: 'skeleton', variant: 'runner', hp: 2, touchDps: 3.5, speed: 2.15, stop: 1.25, melee: 1.75, score: 90, crawl: true },
  spitter: { name: '毒胞子', model: 'skeleton', variant: 'sniper', hp: 3, touchDps: 1, speed: 0.85, stop: 5.2, melee: 2.2, ideal: 7.2, ranged: true, range: 11, shotRate: 3.8, shotDmg: 1, score: 150 },
};

const BOSSES = {
  hound: {
    name: '鉄の番犬', hp: 48, scale: 1.55, touchDps: 8, speed: 1.15, stop: 6.5, melee: 2.8, score: 2500, mid: true,
    ranged: true, range: 12, shotRate: 2.4, shotDmg: 2, ideal: 9,
  },
  warden: {
    name: 'コア・ウォーデン', hp: 95, scale: 1.72, touchDps: 10, speed: 0.82, stop: 8.5, melee: 3.0, score: 8000,
    ranged: true, range: 15, shotRate: 1.85, shotDmg: 2, summonRate: 9, ideal: 11,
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
  const hd = part(new THREE.BoxGeometry(0.34 * s, 0.34 * s, 0.34 * s, 1, 1, 1), T.zombieFace, 0, 1.38 * s, 0, 0, 0, 'head');
  g.add(hd);
  g.add(part(new THREE.BoxGeometry(0.08 * s, 0.05 * s, 0.04 * s, 1, 1, 1), T.target, -0.1 * s, 1.42 * s, 0.17 * s, 0, 0x802020));
  g.add(part(new THREE.BoxGeometry(0.08 * s, 0.05 * s, 0.04 * s, 1, 1, 1), T.target, 0.1 * s, 1.42 * s, 0.17 * s, 0, 0x802020));
  g.add(part(new THREE.BoxGeometry(0.1 * s, 0.06 * s, 0.02 * s, 1, 1, 1), T.boneDark, 0, 1.32 * s, 0.18 * s));
  const body = part(new THREE.BoxGeometry(0.52 * s, 0.58 * s, 0.3 * s, 2, 2, 1), rot, 0, 0.88 * s, 0);
  const vest = part(new THREE.BoxGeometry(0.4 * s, 0.35 * s, 0.32 * s, 1, 1, 1), T.iron, 0, 0.95 * s, 0, 0, 0);
  const la = part(new THREE.BoxGeometry(0.15 * s, 0.48 * s, 0.15 * s, 1, 1, 1), skin, -0.36 * s, 0.92 * s, 0, 0.25);
  const ra = part(new THREE.BoxGeometry(0.15 * s, 0.48 * s, 0.15 * s, 1, 1, 1), skin, 0.36 * s, 0.92 * s, 0, -0.25);
  const ll = part(new THREE.BoxGeometry(0.2 * s, 0.52 * s, 0.2 * s, 1, 1, 1), rot, -0.13 * s, 0.26 * s, 0.05);
  const rl = part(new THREE.BoxGeometry(0.2 * s, 0.52 * s, 0.2 * s, 1, 1, 1), rot, 0.13 * s, 0.26 * s, -0.05);
  g.add(body, vest, la, ra, ll, rl);
  g.userData.anim = { la, ra, ll, rl, body, vest };
  g.userData.feetY = 0;
  return g;
}

function buildSkeletonGroup(variant = 'runner', s = 1) {
  const g = new THREE.Group();
  const bone = T.bone, dark = T.boneDark;
  const tall = variant === 'sniper' ? 1.12 : 0.95;
  s *= tall;
  const head = part(new THREE.BoxGeometry(0.28 * s, 0.3 * s, 0.28 * s, 1, 1, 1), bone, 0, 1.45 * s, 0, 0, 0, 'head');
  g.add(head);
  g.add(part(new THREE.BoxGeometry(0.07 * s, 0.05 * s, 0.04 * s, 1, 1, 1), T.slime, -0.07 * s, 1.5 * s, 0.14 * s, 0, 0x40c060));
  g.add(part(new THREE.BoxGeometry(0.07 * s, 0.05 * s, 0.04 * s, 1, 1, 1), T.slime, 0.07 * s, 1.5 * s, 0.14 * s, 0, 0x40c060));
  if (variant === 'sniper') g.add(part(new THREE.BoxGeometry(0.12 * s, 0.12 * s, 0.12 * s, 1, 1, 1), T.reactor, 0, 1.48 * s, 0.1 * s, 0, 0x3080a0));
  const body = part(new THREE.BoxGeometry(0.38 * s, 0.52 * s, 0.18 * s, 2, 2, 1), dark, 0, 0.92 * s, 0);
  const la = part(new THREE.BoxGeometry(0.1 * s, 0.42 * s, 0.1 * s, 1, 1, 1), bone, -0.32 * s, 0.95 * s, 0, 0.15);
  const ra = part(new THREE.BoxGeometry(0.1 * s, 0.42 * s, 0.1 * s, 1, 1, 1), bone, 0.32 * s, 0.95 * s, 0, -0.15);
  const ll = part(new THREE.BoxGeometry(0.12 * s, 0.48 * s, 0.12 * s, 1, 1, 1), bone, -0.1 * s, 0.24 * s, 0.04);
  const rl = part(new THREE.BoxGeometry(0.12 * s, 0.48 * s, 0.12 * s, 1, 1, 1), bone, 0.1 * s, 0.24 * s, -0.04);
  if (variant === 'sniper') g.add(part(new THREE.BoxGeometry(0.06 * s, 0.7 * s, 0.06 * s, 1, 1, 1), dark, 0.34 * s, 1.0 * s, -0.05, -0.4));
  g.add(body, la, ra, ll, rl);
  g.userData.anim = { la, ra, ll, rl, body };
  g.userData.feetY = 0;
  g.userData.crawl = variant === 'runner';
  return g;
}

function buildBossMesh(kind) {
  const def = BOSSES[kind];
  const s = def.scale;
  const g = new THREE.Group();
  if (kind === 'hound') {
    const body = part(new THREE.BoxGeometry(1.05 * s, 0.42 * s, 1.45 * s, 2, 2, 3), T.rust, 0, 0.62 * s, 0);
    const belly = part(new THREE.BoxGeometry(0.78 * s, 0.18 * s, 1.05 * s, 2, 1, 2), T.metal, 0, 0.48 * s, 0.06 * s);
    const head = part(new THREE.BoxGeometry(0.48 * s, 0.38 * s, 0.52 * s, 2, 2, 2), T.iron, 0, 0.82 * s, 0.72 * s, 0, 0, 'head');
    const snout = part(new THREE.BoxGeometry(0.34 * s, 0.2 * s, 0.42 * s, 2, 1, 2), T.metal, 0, 0.72 * s, 1.02 * s);
    const crest = part(new THREE.BoxGeometry(0.62 * s, 0.1 * s, 0.22 * s, 2, 1, 1), T.hazard, 0, 1.02 * s, 0.42 * s, 0, 0x503810);
    const jaw = part(new THREE.BoxGeometry(0.3 * s, 0.08 * s, 0.28 * s, 1, 1, 1), T.boneDark, 0, 0.62 * s, 1.12 * s);
    const tail = part(new THREE.BoxGeometry(0.12 * s, 0.12 * s, 0.55 * s, 1, 1, 2), T.iron, 0, 0.58 * s, -0.88 * s, 0, 0);
    g.add(body, belly, head, snout, crest, jaw, tail);
    const le = part(new THREE.BoxGeometry(0.12 * s, 0.1 * s, 0.06 * s, 1, 1, 1), T.target, -0.11 * s, 0.88 * s, 0.98 * s, 0, 0xff5520);
    const re = part(new THREE.BoxGeometry(0.12 * s, 0.1 * s, 0.06 * s, 1, 1, 1), T.target, 0.11 * s, 0.88 * s, 0.98 * s, 0, 0xff5520);
    le.userData.eye = re.userData.eye = true;
    g.add(le, re);
    for (const [x, z] of [[-0.42, 0.42], [0.42, 0.42], [-0.42, -0.42], [0.42, -0.42]]) {
      g.add(part(new THREE.BoxGeometry(0.18 * s, 0.42 * s, 0.16 * s, 1, 1, 1), T.iron, x * s, 0.22 * s, z * s));
    }
    g.userData.anim = { body, head, snout, tail, le, re };
  } else {
    const pelvis = part(new THREE.BoxGeometry(0.85 * s, 0.28 * s, 0.52 * s, 2, 1, 2), T.rust, 0, 0.72 * s, 0);
    const torso = part(new THREE.BoxGeometry(0.92 * s, 0.72 * s, 0.48 * s, 3, 3, 2), T.metal, 0, 1.32 * s, 0);
    const chest = part(new THREE.BoxGeometry(0.55 * s, 0.48 * s, 0.32 * s, 2, 2, 1), T.iron, 0, 1.38 * s, 0.26 * s);
    const core = part(new THREE.BoxGeometry(0.22 * s, 0.28 * s, 0.18 * s, 2, 2, 1), T.reactor, 0, 1.42 * s, 0.38 * s, 0, 0x70d8ff);
    const head = part(new THREE.BoxGeometry(0.42 * s, 0.38 * s, 0.4 * s, 2, 2, 2), T.iron, 0, 1.92 * s, 0, 0, 0, 'head');
    const visor = part(new THREE.BoxGeometry(0.5 * s, 0.12 * s, 0.1 * s, 2, 1, 1), T.hazard, 0, 1.94 * s, 0.22 * s, 0, 0x804030);
    const crown = part(new THREE.BoxGeometry(0.55 * s, 0.1 * s, 0.55 * s, 2, 1, 2), T.rust, 0, 2.18 * s, 0, 0, 0);
    g.add(pelvis, torso, chest, core, head, visor, crown);
    for (const sx of [-1, 1]) {
      g.add(part(new THREE.BoxGeometry(0.22 * s, 0.62 * s, 0.22 * s, 1, 2, 1), T.iron, sx * 0.62 * s, 1.35 * s, 0));
      g.add(part(new THREE.BoxGeometry(0.2 * s, 0.68 * s, 0.2 * s, 1, 2, 1), T.boneDark, sx * 0.34 * s, 0.38 * s, 0.08 * s));
    }
    g.add(part(new THREE.BoxGeometry(1.05 * s, 0.16 * s, 0.72 * s, 2, 1, 2), T.rust, 0, 0.08 * s, 0));
    g.userData.anim = { body: torso, core, crown, head, chest };
  }
  g.userData.feetY = 0;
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
    summonCd: def.summonRate || 0, atkT: 0, windup: 0, knockX: 0, knockZ: 0,
  };
  enemies.push(e);
  return e;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function animateEnemy(e, dt, moving, dist, attacking) {
  const a = e.mesh?.userData?.anim;
  if (!a) return;
  const crawl = e.mesh.userData.crawl || e.def.crawl;
  const spdMul = crawl ? 1.35 : 1;
  e.animT += dt * (moving ? 9 * spdMul : 2);
  const s = Math.sin(e.animT);
  if (crawl) {
    e.mesh.position.y = Math.abs(Math.sin(e.animT * 0.5)) * 0.12;
    if (a.body) a.body.rotation.x = -0.35 + s * 0.08;
  }
  if (a.ll) a.ll.rotation.x = s * (crawl ? 0.7 : 0.45);
  if (a.rl) a.rl.rotation.x = -s * (crawl ? 0.7 : 0.45);
  if (a.la) a.la.rotation.x = -s * 0.35 - (attacking ? 0.45 : 0);
  if (a.ra) a.ra.rotation.x = s * 0.35 + (attacking ? 0.45 : 0);
  if (a.core?.material?.uniforms?.uEmi) {
    const pulse = 0.55 + Math.sin(e.animT * 3.5) * 0.35;
    a.core.material.uniforms.uEmi.value.set(0.08 * pulse, 0.28 * pulse, 0.45 * pulse);
    a.core.position.y += Math.sin(e.animT * 2.2) * 0.003;
  }
  if (a.crown) a.crown.rotation.y = Math.sin(e.animT * 0.8) * 0.1;
  if (a.snout) a.snout.position.z = 1.02 * (e.def.scale || 1) + (attacking ? 0.12 : 0) * Math.sin(e.animT * 4);
  if (a.tail) a.tail.rotation.x = Math.sin(e.animT * 1.4) * 0.35;
  if (a.head && e.boss && attacking) a.head.rotation.x = -0.2 * Math.sin(e.animT * 8);
  if (a.body && e.boss) a.body.rotation.y = Math.sin(e.animT * 0.6) * 0.06;
  if (a.le && a.re) {
    const pulse = 0.55 + Math.sin(e.animT * 5) * 0.35;
    setEyeEmi(a.le, pulse);
    setEyeEmi(a.re, pulse);
  }
}

function setEyeEmi(mesh, bright) {
  if (!mesh?.material?.uniforms?.uEmi) return;
  mesh.material.uniforms.uEmi.value.setRGB(bright, bright * 0.25, 0.05);
}

export function updateEnemies(ctx, dt) {
  const { player, enemies, bounds, colliders, collideXZ, damagePlayer, setRootEmissive, onBossSummon, bossIntroT = 0 } = ctx;
  for (const e of enemies) {
    if (!e.alive || !e.mesh) continue;
    if (bossIntroT > 0 && e.boss) {
      e.mesh.rotation.y = Math.atan2(player.pos.x - e.mesh.position.x, player.pos.z - e.mesh.position.z);
      animateEnemy(e, dt, false, Math.hypot(e.mesh.position.x - player.pos.x, e.mesh.position.z - player.pos.z), false);
      continue;
    }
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
      if (e.windup > 0) {
        e.windup -= dt;
        e.atkT = Math.max(e.atkT ?? 0, e.windup);
        setRootEmissive(m, 0.35 + (1 - e.windup / 0.55) * 0.4, 0.12, e.boss ? 0.2 : 0.35);
        if (e.windup <= 0) {
          e.shotCd = def.shotRate;
          if (Math.random() < 0.55) {
            damagePlayer(def.shotDmg, def.name);
            setRootEmissive(m, 0.85, 0.35, 0.5);
            setTimeout(() => { if (e.alive) setRootEmissive(m, 0, 0, 0); }, 90);
          }
        }
      } else if (dist >= def.stop && dist <= def.range && e.shotCd <= 0) {
        e.windup = e.boss ? 0.55 : 0.32;
        e.atkT = e.windup;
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
    const attacking = dist <= def.melee + 0.2;
    if (attacking) e.atkT = Math.max(e.atkT, 0.25);
    e.atkT = Math.max(0, (e.atkT ?? 0) - dt);

    if (dist < def.stop && dist > 1e-4) {
      const s = def.stop / dist;
      m.position.x = player.pos.x + (m.position.x - player.pos.x) * s;
      m.position.z = player.pos.z + (m.position.z - player.pos.z) * s;
    }
    if (e.knockX || e.knockZ) {
      m.position.x += e.knockX * dt * 8;
      m.position.z += e.knockZ * dt * 8;
      e.knockX *= Math.max(0, 1 - dt * 6);
      e.knockZ *= Math.max(0, 1 - dt * 6);
    }
    m.position.y = m.userData.crawl ? m.position.y : 0;
    m.position.x = clamp(m.position.x, -bounds.hw + 0.5, bounds.hw - 0.5);
    m.position.z = clamp(m.position.z, -bounds.hd + 0.5, bounds.hd - 0.5);
    collideXZ(m.position, e.boss ? 0.65 : 0.42);

    if (dist <= def.melee) {
      e.touchAcc += def.touchDps * dt;
      if (e.touchAcc >= 10 && player.hurtI <= 0) { e.touchAcc = 0; damagePlayer(1, def.name); e.atkT = 0.5; }
    } else e.touchAcc = 0;

    e.flash = Math.max(0, e.flash - dt);
    if (e.flash > 0) setRootEmissive(m, 1, 0.45, 0.25);
    else if (e.alive) setRootEmissive(m, 0, 0, 0);

    animateEnemy(e, dt, moving, dist, e.atkT > 0);
  }
}

export { BOSSES };