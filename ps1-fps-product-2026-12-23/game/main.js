// DEAD STRATUM — PS1-style story FPS (product build)
import * as THREE from './vendor/three.module.js';
import { T, M, U, computeBounce, createPipeline, meshToLambert } from './render.js';
import { initAudio, playBgm, stopBgm, setMuted, isMuted, setBgmVol, sfx } from './audio.js';
import { LEVELS, buildLevel, collideXZ, openDoor } from './levels.js';
import { ENEMY_TYPES, spawnEnemy, updateEnemies, BOSSES, buildEnemyMesh } from './enemies.js';
import { WEAPONS, applyWeapon, createGunRig, showWeapon, getActiveGun } from './weapons.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const horizDistXZ = (x1, z1, x2, z2) => Math.hypot(x1 - x2, z1 - z2);

const SAVE_KEY = 'deadStratum.save.v2';
const save = (() => {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch { return {}; }
})();
save.settings = save.settings || { vol: 0.28, sens: 1, invert: false, difficulty: 'normal' };
save.progress = save.progress || { unlocked: 1, cleared: [0, 0, 0], continues: 3 };
save.weapons = save.weapons || { shotgun: false, smg: false };
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { } };

const STICK_R = 56;
const FIRE_DRAG_MAX = 14;
const FIRE_TAP_MS = 220;
const PICKUP_R = 1.55;
const PICKUP_BTN_R = 2.0;
const HEART_SLOTS = 8;
const DIFF = { easy: { hp: 50, dmgIn: 0.8 }, normal: { hp: 40, dmgIn: 1 }, hard: { hp: 28, dmgIn: 1.35 } };

/** @type {'title'|'briefing'|'loading'|'play'|'pause'|'gameover'|'clear'|'ending'|'credits'|'options'} */
let mode = 'title';
let levelIdx = 0;
let levelTime = 0;
let levelRuntime = null;
let keysHave = { red: false, blue: false };
let switchOn = false;
let bossDead = false;
/** @type {null|{hp:number,maxHp:number,alive:boolean,def:{name:string},boss:boolean}} */
let activeBoss = null;
let bossIntroT = 0;
let bossFogMul = 1;
let waveSpawned = new Set();
let continuesLeft = save.progress.continues ?? 3;
let score = 0;
let stats = { kills: 0, headshots: 0, shots: 0 };

const player = {
  hp: 40, maxHp: 40, herbs: 0, ammo: 12, reserve: 36,
  reloading: false, reloadT: 0, reloadDur: 0.85,
  yaw: 0, pitch: 0, pos: new THREE.Vector3(0, 1.6, 9), speed: 4.2,
  fireCd: 0, fireRate: 0.14, hurtI: 0, shake: 0, weapon: 'pistol', wpnDef: WEAPONS.pistol,
  owned: new Set(['pistol']),
};

const move = { x: 0, z: 0 };
const stick = { on: false, id: -1, ox: 0, oy: 0 };
const look = { on: false, id: -1, lx: 0, ly: 0, drag: 0, t0: 0 };
let pointerLocked = false;
let nearPickup = null;
let bannerTimer = 0;
let bounceAcc = 0;

const R = new THREE.WebGLRenderer({ antialias: false });
R.setPixelRatio(1);
R.setSize(innerWidth, innerHeight);
document.body.prepend(R.domElement);

const S = new THREE.Scene();
S.background = new THREE.Color(0x050508);
const cam = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.05, 55);
S.add(cam);
const pipeline = createPipeline(R);
// Indoor FPS: disable outdoor-only moon term (uOutZ gate); neko-cart / knowhow pattern
U.uOutZ.value = -1e5;
U.uMoonC.value.set(0.14, 0.13, 0.16);
const ray = new THREE.Raycaster();

const enemies = [];
const pickups = [];
const worldPickups = [];
let solids = [];
let colliders = [];

const { gun, parts: gunParts } = createGunRig(cam);
let muzzleT = 0;
let wpnSwapT = 0;

const titleWorld = new THREE.Group();
S.add(titleWorld);
let menuCamT = 0;
const MENU_MODES = new Set(['title', 'options', 'briefing', 'loading', 'gameover', 'ending', 'credits']);

(function buildTitleWorld() {
  const tile = (geo, tex, pos, rot, rep = [1, 1]) => {
    const m = new THREE.Mesh(geo, M(tex, rep, 0));
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    titleWorld.add(m);
    return m;
  };
  tile(new THREE.PlaneGeometry(16, 16, 10, 10), T.floor, [0, 0, 0], [-Math.PI / 2, 0, 0], [8, 8]);
  tile(new THREE.PlaneGeometry(16, 16, 10, 10), T.plaster, [0, 3.2, 0], [Math.PI / 2, 0, 0], [8, 8]);
  for (let x = -7; x <= 7; x += 2) {
    tile(new THREE.BoxGeometry(2, 3.2, 0.35, 2, 4, 1), T.brick, [x, 1.6, -8], null);
    tile(new THREE.BoxGeometry(2, 3.2, 0.35, 2, 4, 1), T.brick, [x, 1.6, 8], [0, Math.PI, 0]);
  }
  tile(new THREE.BoxGeometry(0.35, 3.2, 16, 1, 4, 8), T.labWall, [-8, 1.6, 0]);
  tile(new THREE.BoxGeometry(0.35, 3.2, 16, 1, 4, 8), T.labWall, [8, 1.6, 0]);
  tile(new THREE.BoxGeometry(1.2, 2.4, 1.2, 2, 3, 2), T.reactor, [3, 1.2, -5], [0, 0.4, 0], [1, 2]);
  const zm = buildEnemyMesh({ model: 'zombie', variant: 'brute' });
  zm.position.set(-1, 0, -3.5);
  zm.rotation.y = 0.6;
  titleWorld.add(zm);
  const sk = buildEnemyMesh({ model: 'skeleton', variant: 'runner' });
  sk.position.set(2.5, 0, -5);
  sk.rotation.y = -0.8;
  titleWorld.add(sk);
  titleWorld.userData.lights = [
    { pos: [0, 2.8, 3], col: [1, 0.72, 0.42] },
    { pos: [-5, 2.2, -2], col: [0.45, 0.65, 1] },
    { pos: [5, 2.4, -4], col: [0.9, 0.35, 0.35] },
  ];
})();

function menuSceneActive() {
  return MENU_MODES.has(mode) || $('stageSelect')?.style.display === 'flex';
}

function updateMenuScene(dt) {
  menuCamT += dt;
  const t = menuCamT * 0.26;
  cam.position.set(Math.sin(t) * 5, 2.05, Math.cos(t) * 5 + 1);
  cam.lookAt(0, 1.15, -4);
  U.uAmb.value.set(0.4, 0.36, 0.32);
  U.uFogC.value.set(0.14, 0.12, 0.16);
  U.uFogD.value = 0.022;
  lights.length = 0;
  titleWorld.userData.lights.forEach((L) => {
    lights.push({ pos: new THREE.Vector3(...L.pos), col: new THREE.Color(L.col[0], L.col[1], L.col[2]).multiplyScalar(6.5) });
  });
  refreshLightUniforms();
  computeBounce(lights, titleWorld.children.filter((c) => c.isMesh));
}

function setWorldVisibility() {
  const menu = menuSceneActive();
  const inLevel = mode === 'play' || mode === 'pause' || mode === 'clear';
  titleWorld.visible = menu;
  if (levelRuntime?.group) levelRuntime.group.visible = !menu && inLevel;
  gun.visible = inLevel;
  for (const e of enemies) if (e.mesh) e.mesh.visible = !menu && inLevel && e.alive;
}

function setMeshEmissive(mesh, r, g, b) {
  if (mesh?.material?.uniforms?.uEmi) mesh.material.uniforms.uEmi.value.setRGB(r, g, b);
  else if (mesh?.material?.emissive) mesh.material.emissive.setRGB(r, g, b);
}
function setRootEmissive(root, r, g, b) {
  root?.traverse((o) => { if (o.isMesh) setMeshEmissive(o, r, g, b); });
}

let fallbackMode = !pipeline.isEnabled();
function enableFallbackRenderer() {
  if (fallbackMode) return;
  fallbackMode = true;
  pipeline.disable();
  S.add(new THREE.AmbientLight(0x707088, 0.65));
  const d = new THREE.DirectionalLight(0xffd0a8, 1.15);
  d.position.set(-4, 7, 3);
  S.add(d);
  S.traverse(meshToLambert);
}
if (fallbackMode) enableFallbackRenderer();

const lights = [];
const FLASH_IDX = 3;
function syncSceneLook(def) {
  S.background = new THREE.Color(def.fog[0], def.fog[1], def.fog[2]);
  U.uFogC.value.set(...def.fog);
  U.uFogD.value = def.fogD * bossFogMul;
  U.uAmb.value.set(...def.amb);
  lights.length = 0;
  def.lights.forEach((L) => {
    lights.push({ pos: new THREE.Vector3(...L.pos), col: new THREE.Color(L.col[0], L.col[1], L.col[2]).multiplyScalar(5.5) });
  });
  refreshLightUniforms();
  computeBounce(lights, solids);
}
function refreshLightUniforms() {
  for (let i = 0; i < 8; i++) {
    U.uLP.value[i].set(0, -90, 0);
    U.uLC.value[i].set(0, 0, 0);
  }
  lights.forEach((L, i) => {
    U.uLP.value[i].copy(L.pos);
    U.uLC.value[i].set(L.col.r, L.col.g, L.col.b);
  });
  if (mode === 'play' || mode === 'pause') {
    const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
    U.uLP.value[FLASH_IDX].set(player.pos.x + fx * 0.25, player.pos.y - 0.05, player.pos.z + fz * 0.25);
    U.uLC.value[FLASH_IDX].set(2.8, 2.4, 2.0);
  }
}

function syncCameraFromPlayer() {
  const sh = player.shake;
  if (sh > 0.001) {
    cam.position.set(player.pos.x + (Math.random() - 0.5) * sh, player.pos.y + (Math.random() - 0.5) * sh * 0.6, player.pos.z + (Math.random() - 0.5) * sh);
  } else cam.position.copy(player.pos);
  cam.rotation.order = 'YXZ';
  cam.rotation.y = player.yaw;
  cam.rotation.x = player.pitch;
}

// ---- UI helpers
function toast(msg) {
  const stack = $('toastStack');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  stack.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 320); }, 2400);
}
function banner(title, sub, dur = 2.2) {
  $('bannerT').textContent = title;
  $('bannerS').textContent = sub || '';
  $('banner').classList.add('show');
  bannerTimer = dur;
}
function hidePanels() {
  for (const id of ['title', 'options', 'briefing', 'pause', 'gameover', 'clear', 'ending', 'credits', 'loading']) {
    const el = $(id); if (el) el.style.display = 'none';
  }
}
function showPanel(id) {
  hidePanels();
  $(id).style.display = 'flex';
  $('hud').style.display = id === 'play' || mode === 'play' ? 'block' : 'none';
  $('touchUi').style.display = mode === 'play' ? 'block' : 'none';
}

function setMode(m) {
  mode = m;
  setWorldVisibility();
  if (m === 'title') {
    showPanel('title');
    stopBgm();
    playBgm('title');
    $('hud').style.display = 'none';
    $('touchUi').style.display = 'none';
    gun.visible = false;
  } else if (m === 'options') {
    showPanel('options');
  } else if (m === 'briefing') {
    showPanel('briefing');
  } else if (m === 'loading') {
    showPanel('loading');
  } else if (m === 'play') {
    hidePanels();
    $('hud').style.display = 'block';
    $('touchUi').style.display = 'block';
    gun.visible = true;
    const def = LEVELS[levelIdx];
    playBgm(def.bgm || 'facility');
    setBgmVol(save.settings.vol);
  } else if (m === 'pause') {
    $('pause').style.display = 'flex';
    $('hud').style.display = 'block';
    $('touchUi').style.display = 'none';
  } else if (m === 'gameover') {
    showPanel('gameover');
    stopBgm();
    sfx.over();
  } else if (m === 'clear') {
    activeBoss = null;
    bossIntroT = 0;
    bannerTimer = 0;
    $('banner').classList.remove('show');
    updateHud();
    showPanel('clear');
    $('hud').style.display = 'none';
    $('touchUi').style.display = 'none';
    gun.visible = false;
  } else if (m === 'ending') {
    showPanel('ending');
    playBgm('ending');
  } else if (m === 'credits') {
    showPanel('credits');
  }
}

function updateHud() {
  const hp = clamp(player.hp | 0, 0, player.maxHp);
  const per = player.maxHp / HEART_SLOTS;
  const filled = hp <= 0 ? 0 : Math.min(HEART_SLOTS, Math.ceil(hp / per));
  $('hpHearts').textContent = '♥'.repeat(filled) + '♡'.repeat(HEART_SLOTS - filled);
  $('hpVal').textContent = `${hp}/${player.maxHp}`;
  $('ammo').textContent = `${player.ammo} / ${player.reserve}`;
  $('herbs').textContent = `${player.herbs}`;
  $('weaponName').textContent = WEAPONS[player.weapon]?.name || '';
  $('levelTag').textContent = LEVELS[levelIdx] ? `STAGE ${LEVELS[levelIdx].id} · ${LEVELS[levelIdx].name}` : '';
  $('scoreVal').textContent = `${score}`;
  $('keyHud').textContent = `${keysHave.red ? '🔴' : '⚪'}${keysHave.blue ? '🔵' : '⚪'}`;
  const bossHud = $('bossHud');
  if (bossHud) {
    if (activeBoss?.alive && activeBoss.boss) {
      bossHud.style.display = 'block';
      $('bossName').textContent = activeBoss.def.name;
      const pct = clamp(activeBoss.hp / activeBoss.maxHp, 0, 1);
      $('bossHpFill').style.width = `${(pct * 100).toFixed(1)}%`;
    } else bossHud.style.display = 'none';
  }
}

// ---- FX (hit / pickup)
const fxParts = [];
const FX_GEO = new THREE.BoxGeometry(0.05, 0.05, 0.05);
const HIT_MATS = {
  spark: new THREE.MeshBasicMaterial({ color: 0xffa020 }),
  blood: new THREE.MeshBasicMaterial({ color: 0xa01010 }),
  flash: new THREE.MeshBasicMaterial({ color: 0xffe080, transparent: true, opacity: 0.9, depthWrite: false }),
};
function hitFx(hit, head, rayDir) {
  const pos = hit.point.clone();
  const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : rayDir.clone().negate();
  pos.addScaledVector(n, 0.04);
  for (let i = 0; i < (head ? 14 : 8); i++) {
    const m = new THREE.Mesh(FX_GEO, i % 2 ? HIT_MATS.spark : HIT_MATS.blood);
    m.position.copy(pos);
    m.userData.v = n.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.5, Math.random() - 0.5)).normalize().multiplyScalar(1.5 + Math.random() * 2);
    m.userData.life = 0.2 + Math.random() * 0.2;
    m.userData.g = 8;
    S.add(m); fxParts.push(m);
  }
  const f = new THREE.Mesh(FX_GEO, HIT_MATS.flash);
  f.position.copy(pos); f.scale.setScalar(head ? 4 : 3);
  f.userData.v = new THREE.Vector3(); f.userData.life = 0.07; f.userData.pop = true;
  S.add(f); fxParts.push(f);
}
function updateFx(dt) {
  for (let i = fxParts.length - 1; i >= 0; i--) {
    const m = fxParts[i];
    m.userData.life -= dt;
    if (m.userData.life <= 0) { S.remove(m); fxParts.splice(i, 1); continue; }
    m.position.addScaledVector(m.userData.v, dt);
    if (m.userData.pop) m.scale.multiplyScalar(1 + dt * 10);
    else m.userData.v.y -= (m.userData.g ?? 9) * dt;
  }
}

function muzzleFlash() {
  muzzleT = 0.07;
  gunParts.muzzle.visible = true;
  gunParts.muzzle.rotation.z = Math.random() * Math.PI;
  gunParts.muzLight.intensity = 3.5;
}
function updateGunAnim(dt) {
  if (muzzleT > 0) {
    muzzleT -= dt;
    if (muzzleT <= 0) { gunParts.muzzle.visible = false; gunParts.muzLight.intensity = 0; }
    else gunParts.muzLight.intensity = 3.5 * (muzzleT / 0.07);
  }
  const g = getActiveGun(gunParts);
  if (player.reloading) {
    const t = 1 - player.reloadT / player.reloadDur;
    gun.rotation.x = -0.12 - 0.4 * Math.sin(Math.min(1, t * 1.1) * Math.PI);
    const rz = g.slideRestZ ?? -0.2;
    if (g.slide) g.slide.position.z = rz - 0.14 * Math.sin(Math.min(1, t * 1.3) * Math.PI);
  } else {
    gun.rotation.x *= 0.82;
    const rz = g.slideRestZ ?? -0.2;
    if (g.slide) g.slide.position.z += (rz - g.slide.position.z) * Math.min(1, dt * 14);
    if (g.hammer) g.hammer.rotation.x += (-0.35 - g.hammer.rotation.x) * Math.min(1, dt * 12);
  }
  if (wpnSwapT > 0) {
    wpnSwapT -= dt;
    const p = 1 - wpnSwapT / 0.35;
    gun.position.y = -0.15 + Math.sin(p * Math.PI) * 0.12;
    gun.rotation.z = Math.sin(p * Math.PI * 2) * 0.15;
  } else {
    gun.position.y += (0 - gun.position.y) * Math.min(1, dt * 10);
    gun.rotation.z *= 0.82;
  }
}

function findEnemyFromHit(obj) {
  for (const e of enemies) {
    if (!e.alive || !e.mesh) continue;
    let hit = false;
    e.mesh.traverse((c) => { if (c === obj) hit = true; });
    if (hit) return e;
  }
  return null;
}
function enemyHitMeshes() {
  const arr = [];
  for (const e of enemies) if (e.alive && e.mesh) e.mesh.traverse((c) => { if (c.isMesh) arr.push(c); });
  return arr;
}

function damagePlayer(amount, source = '') {
  if (player.hurtI > 0 || mode !== 'play') return;
  const mult = DIFF[save.settings.difficulty]?.dmgIn ?? 1;
  player.hp = Math.max(0, player.hp - Math.max(1, Math.round(amount * mult)));
  player.hurtI = 0.85;
  player.shake = 0.07;
  sfx.hurt();
  $('dmgFlash').classList.add('on');
  setTimeout(() => $('dmgFlash').classList.remove('on'), 200);
  if (source) toast(`💥 ${source}`);
  updateHud();
  if (player.hp <= 0) onPlayerDeath();
}

function onPlayerDeath() {
  player.hp = 0;
  if (continuesLeft > 0) {
    continuesLeft--;
    save.progress.continues = continuesLeft;
    persist();
    toast(`💀 DOWN… コンティニュー残り ${continuesLeft}`);
    player.hp = Math.ceil(player.maxHp * 0.4);
    player.hurtI = 2;
    const [cx, cz] = levelRuntime.markers.spawn;
    player.pos.set(cx, 1.6, cz);
    player.yaw = levelRuntime.markers.spawnYaw ?? player.yaw;
    player.pitch = 0;
    collideXZ(player.pos, 0.35, colliders);
    sfx.checkpoint();
    updateHud();
    return;
  }
  setMode('gameover');
  $('goScore').textContent = `SCORE ${score}`;
  $('goMsg').textContent = `STAGE ${LEVELS[levelIdx].id} · ${LEVELS[levelIdx].name}`;
}

function killEnemy(e) {
  e.alive = false;
  sfx.death();
  score += e.def.score || 100;
  stats.kills++;
  toast(`☠ ${e.def.name}`);
  setRootEmissive(e.mesh, 1, 0.3, 0.15);
  if (e.boss) {
    bossDead = true;
    bossFogMul = 1;
    if (activeBoss === e) activeBoss = null;
    bossIntroT = 0;
    sfx.clear();
    banner('BOSS DOWN', e.def.name, 2.5);
    playBgm(LEVELS[levelIdx].bossBgm ? 'reactor' : LEVELS[levelIdx].bgm);
  }
  const corpse = e.mesh;
  if (corpse) {
    let t = 0;
    const die = () => {
      t += 0.05;
      if (t >= 1 || !corpse.parent) return;
      corpse.scale.multiplyScalar(0.92);
      corpse.position.y -= 0.04;
      setRootEmissive(corpse, 0.4 * (1 - t), 0.12 * (1 - t), 0.08);
      requestAnimationFrame(die);
    };
    requestAnimationFrame(die);
    setTimeout(() => { if (corpse.parent) S.remove(corpse); e.mesh = null; }, 420);
  }
  updateHud();
}

function tryFire() {
  if (mode !== 'play' || player.reloading) return;
  if (player.fireCd > 0) return;
  if (player.ammo <= 0) { sfx.empty(); return; }
  const w = player.wpnDef;
  player.ammo--;
  player.fireCd = w.fireRate;
  stats.shots++;
  sfx.shoot(w.id);
  muzzleFlash();
  gun.rotation.x = -0.1;
  const g = getActiveGun(gunParts);
  const rz = g.slideRestZ ?? -0.2;
  if (g.slide) g.slide.position.z = rz - 0.1;
  if (g.hammer) g.hammer.rotation.x = 0.15;

  const pellets = w.pellets || 1;
  for (let p = 0; p < pellets; p++) {
    const spread = w.spread || 0;
    ray.setFromCamera(new THREE.Vector2((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread), cam);
    const hits = ray.intersectObjects(enemyHitMeshes(), false);
    const wallHit = ray.intersectObjects(solids, false)[0];
    if (hits[0] && wallHit && wallHit.distance < hits[0].distance) continue;
    if (hits[0]) {
      const e = findEnemyFromHit(hits[0].object);
      if (e) {
        const head = hits[0].object.userData?.hitZone === 'head';
        hitFx(hits[0], head, ray.ray.direction);
        const dmg = head ? w.dmg * (w.headMult || 2) : w.dmg;
        e.hp -= dmg;
        e.flash = head ? 0.35 : 0.2;
        const kdx = e.mesh.position.x - player.pos.x, kdz = e.mesh.position.z - player.pos.z;
        const kd = Math.hypot(kdx, kdz) || 1;
        e.knockX = (kdx / kd) * (head ? 1.1 : 0.55);
        e.knockZ = (kdz / kd) * (head ? 1.1 : 0.55);
        if (head) { sfx.head(); stats.headshots++; $('hsPop').classList.add('show'); setTimeout(() => $('hsPop').classList.remove('show'), 600); }
        else sfx.hit();
        if (e.hp <= 0) killEnemy(e);
      }
    }
  }
  updateHud();
}

function startReload() {
  if (mode !== 'play' || player.reloading || player.ammo === player.magSize || player.reserve <= 0) {
    if (player.reserve <= 0) sfx.empty();
    return;
  }
  player.reloading = true;
  player.reloadT = player.reloadDur;
  sfx.reload();
}

function useHerb() {
  if (mode !== 'play' || player.herbs <= 0 || player.hp >= player.maxHp) return;
  player.herbs--;
  player.hp++;
  sfx.pickup();
  toast('🌿 +1♥');
  updateHud();
}

function switchWeapon(dir) {
  const order = ['pistol', 'shotgun', 'smg'].filter((id) => player.owned.has(id));
  const i = order.indexOf(player.weapon);
  const ni = (i + dir + order.length) % order.length;
  applyWeapon(player, order[ni]);
  showWeapon(gunParts, player.weapon);
  wpnSwapT = 0.35;
  gun.position.y = -0.08;
  player.ammo = Math.min(player.ammo, player.magSize);
  sfx.menu();
  updateHud();
}

// ---- Pickups & interact
function spawnWorldPickup(def) {
  let tex = T.herb, geo = new THREE.BoxGeometry(0.35, 0.35, 0.35, 1, 1, 1), y = 0.22, emi = 0;
  if (def.kind === 'ammo') { tex = T.ammoBox; geo = new THREE.BoxGeometry(0.45, 0.28, 0.35, 1, 1, 1); y = 0.18; emi = 0x101008; }
  else if (def.kind === 'medkit') { tex = T.medkit; emi = 0x180808; }
  else if (def.kind === 'keyRed') { tex = T.keyRed; emi = 0x501818; }
  else if (def.kind === 'keyBlue') { tex = T.keyBlue; emi = 0x183050; }
  else if (def.kind === 'weapon') { tex = T.metal; emi = 0x151510; }
  const mesh = new THREE.Mesh(geo, M(tex, [1, 1], emi));
  mesh.position.set(def.x, y, def.z);
  if (levelRuntime?.group) levelRuntime.group.add(mesh);
  else S.add(mesh);
  if (fallbackMode) meshToLambert(mesh);
  const p = { ...def, mesh, taken: false };
  worldPickups.push(p);
  pickups.push(p);
}

function collectPickup(p) {
  if (!p?.mesh || p.taken) return;
  p.taken = true;
  p.mesh.parent?.remove(p.mesh);
  p.mesh = null;
  if (p.kind === 'ammo') {
    player.reserve += p.amount || 12;
    toast(`📦 弾薬 +${p.amount || 12}`);
    sfx.pickup();
  } else if (p.kind === 'herb') {
    player.herbs++;
    toast('🌿 回復草');
    sfx.pickup();
  } else if (p.kind === 'medkit') {
    player.hp = Math.min(player.maxHp, player.hp + 2);
    toast('➕ 救急箱');
    sfx.pickup();
  } else if (p.kind === 'keyRed') {
    keysHave.red = true;
    toast('🔴 赤カードキー');
    sfx.key();
    openDoor(levelRuntime.doors, 'D1');
    sfx.door();
  } else if (p.kind === 'keyBlue') {
    keysHave.blue = true;
    toast('🔵 青カードキー');
    sfx.key();
  } else if (p.kind === 'weapon') {
    player.owned.add(p.weaponId);
    save.weapons[p.weaponId] = true;
    applyWeapon(player, p.weaponId);
    showWeapon(gunParts, player.weapon);
    player.ammo = player.magSize;
    toast(`🔫 ${WEAPONS[p.weaponId].name} 装備`);
    sfx.pickup();
    persist();
  }
  updateHud();
}

function tryInteract() {
  if (mode !== 'play' || !levelRuntime) return;
  for (const sw of levelRuntime.switches) {
    if (horizDistXZ(player.pos.x, player.pos.z, sw.x, sw.z) < 1.6) {
      if (!sw.on) {
        sw.on = true;
        switchOn = true;
        sfx.switch();
        toast('⚡ 電源 ON');
        if (levelRuntime.levelDef.switchOpens) {
          openDoor(levelRuntime.doors, levelRuntime.levelDef.switchOpens);
          sfx.door();
          checkWaves();
        }
        setRootEmissive(sw.mesh, 0.2, 1, 0.3);
      }
      return;
    }
  }
  if (nearPickup && !nearPickup.taken) collectPickup(nearPickup);
}

function updatePickups(dt) {
  nearPickup = null;
  let nearest = PICKUP_BTN_R + 1;
  for (const p of pickups) {
    if (!p.mesh || p.taken) continue;
    p.mesh.rotation.y += dt * 1.2;
    const h = horizDistXZ(player.pos.x, player.pos.z, p.x, p.z);
    if (h < nearest) { nearest = h; nearPickup = p; }
    if (mode === 'play' && h < PICKUP_R) collectPickup(p);
  }
  $('btnPick').style.display = mode === 'play' && nearPickup && nearest <= PICKUP_BTN_R ? 'block' : 'none';
}

// ---- Level flow
function clearLevelActors() {
  enemies.forEach((e) => e.mesh && S.remove(e.mesh));
  enemies.length = 0;
  pickups.length = 0;
  worldPickups.length = 0;
  fxParts.forEach((m) => S.remove(m));
  fxParts.length = 0;
}

function loadLevel(idx) {
  clearLevelActors();
  if (levelRuntime) levelRuntime.dispose();
  levelIdx = idx;
  const def = LEVELS[idx];
  keysHave = { red: false, blue: false };
  switchOn = false;
  bossDead = false;
  activeBoss = null;
  bossIntroT = 0;
  waveSpawned.clear();
  levelTime = 0;

  levelRuntime = buildLevel(S, def, fallbackMode ? meshToLambert : null);
  solids = levelRuntime.solids;
  colliders = levelRuntime.colliders;

  def.pickups?.forEach((p) => spawnWorldPickup({ ...p, x: p.x, z: p.z, kind: p.kind }));
  levelRuntime.markers.pickups?.forEach((p) => spawnWorldPickup(p));
  def.weapons?.forEach((w) => spawnWorldPickup({ kind: 'weapon', weaponId: w.id, x: w.x, z: w.z }));

  const [sx, sz] = levelRuntime.markers.spawn;
  player.pos.set(sx, 1.6, sz);
  player.yaw = levelRuntime.markers.spawnYaw ?? Math.PI;
  player.pitch = 0;
  collideXZ(player.pos, 0.35, colliders);
  syncSceneLook(def);
  spawnInitialWaves();

  // checkpoint save
  save.checkpoint = { level: idx + 1, score, hp: player.hp, weapons: [...player.owned] };
  persist();
  updateHud();
  setWorldVisibility();
}

function pickEnemySpawnPoints(count, opts = {}) {
  const minD = opts.minDist ?? 3.5;
  const maxD = opts.maxDist ?? 32;
  const px = player.pos.x;
  const pz = player.pos.z;
  const pool = [...(levelRuntime.markers.enemySpawns || [])];
  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  pool.sort((a, b) => {
    const fa = (a[0] - px) * fx + (a[1] - pz) * fz;
    const fb = (b[0] - px) * fx + (b[1] - pz) * fz;
    if (fb !== fa) return fb - fa;
    return Math.hypot(a[0] - px, a[1] - pz) - Math.hypot(b[0] - px, b[1] - pz);
  });
  const out = [];
  for (const [x, z] of pool) {
    if (out.length >= count) break;
    const d = Math.hypot(x - px, z - pz);
    if (d < minD || d > maxD) continue;
    if (out.some((p) => Math.hypot(p[0] - x, p[1] - z) < 2.2)) continue;
    out.push([x, z]);
  }
  for (const [x, z] of pool) {
    if (out.length >= count) break;
    if (out.some((p) => p[0] === x && p[1] === z)) continue;
    out.push([x, z]);
  }
  while (out.length < count) {
    const ring = 6 + out.length * 2.5;
    out.push([px + fx * ring + (Math.random() - 0.5) * 2, pz + fz * ring + (Math.random() - 0.5) * 2]);
  }
  return out;
}

function faceEnemyTowardPlayer(e, x, z) {
  if (!e?.mesh) return;
  const dx = player.pos.x - x;
  const dz = player.pos.z - z;
  e.mesh.rotation.y = Math.atan2(dx, dz);
  collideXZ(e.mesh.position, 0.42, colliders);
}

function spawnWaveEntry(w) {
  if (w.boss) {
    const [bx, bz] = levelRuntime.markers.bossSpawn || [player.pos.x, player.pos.z - 8];
    const dx = bx - player.pos.x, dz = bz - player.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    const ux = dx / d, uz = dz / d;
    let x = bx, z = bz;
  const tryLine = w.boss === 'warden' || horizDistXZ(player.pos.x, player.pos.z, bx, bz) > 18;
    if (tryLine) {
      let pickX = null, pickZ = null;
      for (let step = 11.5; step <= 17.5; step += 0.85) {
        const probe = new THREE.Vector3(player.pos.x + ux * step, 0, player.pos.z + uz * step);
        const before = probe.clone();
        collideXZ(probe, 0.52, colliders);
        if (Math.hypot(probe.x - before.x, probe.z - before.z) < 0.25) {
          pickX = probe.x; pickZ = probe.z;
          break;
        }
      }
      if (pickX != null) { x = pickX; z = pickZ; }
      else {
        const fallback = new THREE.Vector3(player.pos.x + ux * 13, 0, player.pos.z + uz * 13);
        collideXZ(fallback, 0.52, colliders);
        x = fallback.x; z = fallback.z;
      }
    } else {
      const bp = new THREE.Vector3(bx, 0, bz);
      collideXZ(bp, 0.55, colliders);
      x = bp.x; z = bp.z;
    }
    const minDist = 12.5;
    let pdx = player.pos.x - x, pdz = player.pos.z - z;
    let pd = Math.hypot(pdx, pdz);
    if (pd < minDist && pd > 0.05) {
      player.pos.x = x + (pdx / pd) * minDist;
      player.pos.z = z + (pdz / pd) * minDist;
      collideXZ(player.pos, 0.35, colliders);
    } else if (pd <= 0.05) {
      player.pos.x = x + ux * minDist;
      player.pos.z = z + uz * minDist;
      collideXZ(player.pos, 0.35, colliders);
    }
    const e = spawnEnemy(S, enemies, w.boss, x, z, { boss: true });
    if (e) {
      const towardX = bx - player.pos.x, towardZ = bz - player.pos.z;
      const towardD = Math.hypot(towardX, towardZ) || 1;
      const wantD = Math.max(minDist, 13.5);
      const tx = player.pos.x + (towardX / towardD) * wantD;
      const tz = player.pos.z + (towardZ / towardD) * wantD;
      const tp = new THREE.Vector3(tx, 0, tz);
      collideXZ(tp, 0.55, colliders);
      e.mesh.position.set(tp.x, 0, tp.z);
      x = tp.x; z = tp.z;
      faceEnemyTowardPlayer(e, x, z);
      activeBoss = e;
      bossIntroT = 4.8;
      bossFogMul = 0.42;
      const ty = Math.atan2(-(x - player.pos.x), -(z - player.pos.z));
      player.yaw = ty;
      const horiz0 = Math.hypot(x - player.pos.x, z - player.pos.z);
      const eyeY = (BOSSES[w.boss]?.mid ? 0.82 : 1.75) * (BOSSES[w.boss]?.scale || 1);
      player.pitch = clamp(Math.atan2(eyeY - player.pos.y, Math.max(horiz0, 4)), -0.18, 0.06);
      syncCameraFromPlayer();
    }
    sfx.bossRoar();
    banner('BOSS BATTLE', BOSSES[w.boss].name, 3.4);
    playBgm('boss');
    return;
  }
  if (w.forward) {
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    w.types.forEach((t, i) => {
      const d = 7.5 + i * 2.6;
      const p = new THREE.Vector3(player.pos.x + fx * d, 0, player.pos.z + fz * d);
      collideXZ(p, 0.42, colliders);
      const e = spawnEnemy(S, enemies, t, p.x, p.z);
      faceEnemyTowardPlayer(e, p.x, p.z);
    });
    return;
  }
  const pts = pickEnemySpawnPoints(w.types.length, { minDist: 4, maxDist: 17 });
  w.types.forEach((t, i) => {
    const [x, z] = pts[i];
    const e = spawnEnemy(S, enemies, t, x, z);
    faceEnemyTowardPlayer(e, x, z);
  });
}

function spawnInitialWaves() {
  const def = LEVELS[levelIdx];
  for (const w of def.waves) {
    if (w.at !== 0) continue;
    const key = `${w.at}-${w.boss || w.types?.join(',')}`;
    if (waveSpawned.has(key)) continue;
    waveSpawned.add(key);
    spawnWaveEntry(w);
  }
}

function checkWaves() {
  const def = LEVELS[levelIdx];
  for (const w of def.waves) {
    const key = `${w.at}-${w.boss || w.types?.join(',')}`;
    if (waveSpawned.has(key)) continue;
    if (levelTime < w.at) continue;
    if (w.zone === 'exit' && levelRuntime.markers.exit) {
      const ex = levelRuntime.markers.exit;
      if (horizDistXZ(player.pos.x, player.pos.z, ex.x, ex.z) > ex.r + 4) continue;
    }
    if (w.door) {
      const d = levelRuntime.doors?.get(w.door);
      if (!d?.open) continue;
    }
    if (w.zone === 'boss' && levelRuntime.markers.bossSpawn && !w.door) {
      const [bx, bz] = levelRuntime.markers.bossSpawn;
      const zoneR = w.boss === 'warden' ? 38 : 16;
      if (horizDistXZ(player.pos.x, player.pos.z, bx, bz) > zoneR) continue;
    }
    {
      waveSpawned.add(key);
      spawnWaveEntry(w);
      toast(w.boss ? '⚠ ボス出現' : '⚠ 敵出現');
    }
  }
}

function checkExit() {
  const def = LEVELS[levelIdx];
  const ex = levelRuntime.markers.exit;
  if (!ex) return;
  if (horizDistXZ(player.pos.x, player.pos.z, ex.x, ex.z) > ex.r) return;
  if (def.exitNeed === 'red' && !keysHave.red) { toast('🔒 赤キーが必要'); return; }
  if (def.exitNeed === 'blue' && (!keysHave.blue || !switchOn)) { toast('🔒 青キーと電源が必要'); return; }
  if (def.exitNeed === 'boss' && !bossDead) { toast('🔒 ボスを撃破せよ'); return; }
  const aliveNear = enemies.filter((e) => e.alive && e.mesh && horizDistXZ(
    e.mesh.position.x, e.mesh.position.z, player.pos.x, player.pos.z,
  ) < (def.exitNeed === 'boss' ? 999 : 20));
  if (aliveNear.length) { toast('近くに敵が残っている'); return; }
  onStageClear();
}

function onStageClear() {
  activeBoss = null;
  bossIntroT = 0;
  bannerTimer = 0;
  $('banner').classList.remove('show');
  updateHud();
  sfx.clear();
  const def = LEVELS[levelIdx];
  save.progress.cleared[levelIdx] = 1;
  if (def.next && save.progress.unlocked < def.next) save.progress.unlocked = def.next;
  save.progress.continues = 3;
  continuesLeft = 3;
  persist();
  if (!def.next) {
    setMode('ending');
    $('endScore').textContent = `FINAL SCORE ${score}`;
    return;
  }
  $('clearTitle').textContent = `STAGE ${def.id} CLEAR`;
  $('clearSub').textContent = def.name;
  $('clearScore').textContent = `SCORE ${score}`;
  setMode('clear');
}

function beginGame(startLevel = 0) {
  initAudio();
  score = 0;
  stats = { kills: 0, headshots: 0, shots: 0 };
  continuesLeft = save.progress.continues ?? 3;
  const d = DIFF[save.settings.difficulty] || DIFF.normal;
  player.maxHp = d.hp;
  player.hp = d.hp;
  player.herbs = 1;
  player.owned = new Set(['pistol']);
  if (save.weapons.shotgun) player.owned.add('shotgun');
  if (save.weapons.smg) player.owned.add('smg');
  applyWeapon(player, 'pistol');
  showWeapon(gunParts, 'pistol');
  player.ammo = player.magSize;
  player.reserve = WEAPONS.pistol.reserve;
  setMode('loading');
  $('loadTxt').textContent = `STAGE ${LEVELS[startLevel].id} を読み込み中…`;
  setTimeout(() => {
    loadLevel(startLevel);
    setMode('play');
    banner(`STAGE ${LEVELS[startLevel].id}`, LEVELS[startLevel].name);
    sfx.start();
  }, 900);
}

// ---- Touch / keyboard
const stickEl = $('stickBase');
const knobEl = $('stickKnob');
function resetStick() {
  stick.on = false; stick.id = -1;
  move.x = move.z = 0;
  knobEl.style.transform = 'translate(0,0)';
}
function onTouchStart(ev) {
  if (mode !== 'play') return;
  for (const t of ev.changedTouches) {
    if (t.target.closest('button')) continue;
    const left = t.clientX < innerWidth * 0.5;
    if (left && !stick.on) {
      stick.on = true; stick.id = t.identifier;
      stick.ox = t.clientX; stick.oy = t.clientY;
      stickEl.style.left = `${stick.ox - STICK_R}px`;
      stickEl.style.top = `${stick.oy - STICK_R}px`;
      stickEl.style.display = 'block';
    } else if (!left && !look.on) {
      look.on = true; look.id = t.identifier;
      look.lx = t.clientX; look.ly = t.clientY;
      look.drag = 0; look.t0 = performance.now();
    }
  }
}
function onTouchMove(ev) {
  if (look.on) ev.preventDefault();
  const sens = save.settings.sens * 0.004;
  const inv = save.settings.invert ? -1 : 1;
  for (const t of ev.changedTouches) {
    if (stick.on && t.identifier === stick.id) {
      const dx = t.clientX - stick.ox, dy = t.clientY - stick.oy;
      const len = Math.hypot(dx, dy);
      const s = len > STICK_R ? STICK_R / len : 1;
      knobEl.style.transform = `translate(${dx * s}px,${dy * s}px)`;
      move.x = clamp(dx / STICK_R, -1, 1);
      move.z = clamp(-dy / STICK_R, -1, 1);
    }
    if (look.on && t.identifier === look.id) {
      const dx = t.clientX - look.lx, dy = t.clientY - look.ly;
      look.drag += Math.hypot(dx, dy);
      look.lx = t.clientX; look.ly = t.clientY;
      player.yaw -= dx * sens;
      player.pitch = clamp(player.pitch - dy * sens * inv, -1.1, 1.1);
    }
  }
}
function onTouchEnd(ev) {
  for (const t of ev.changedTouches) {
    if (stick.on && t.identifier === stick.id) { resetStick(); stickEl.style.display = 'none'; }
    if (look.on && t.identifier === look.id) {
      const tap = look.drag < FIRE_DRAG_MAX && performance.now() - look.t0 < FIRE_TAP_MS;
      look.on = false;
      if (tap) tryFire();
    }
  }
}
R.domElement.addEventListener('touchstart', onTouchStart, { passive: false });
R.domElement.addEventListener('touchmove', onTouchMove, { passive: false });
R.domElement.addEventListener('touchend', onTouchEnd);
R.domElement.addEventListener('touchcancel', onTouchEnd);

const keys = new Set();
window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code === 'Escape' && mode === 'play') { setMode('pause'); return; }
  if (e.code === 'Escape' && mode === 'pause') { setMode('play'); return; }
  if (mode !== 'play') return;
  if (e.code === 'KeyR') startReload();
  if (e.code === 'KeyE') useHerb();
  if (e.code === 'KeyF') tryInteract();
  if (e.code === 'Space') { e.preventDefault(); tryFire(); }
  if (e.code === 'Digit1') applyWeapon(player, 'pistol'), showWeapon(gunParts, 'pistol'), updateHud();
  if (e.code === 'Digit2' && player.owned.has('shotgun')) applyWeapon(player, 'shotgun'), showWeapon(gunParts, 'shotgun'), updateHud();
  if (e.code === 'Digit3' && player.owned.has('smg')) applyWeapon(player, 'smg'), showWeapon(gunParts, 'smg'), updateHud();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

R.domElement.addEventListener('click', () => {
  if (mode === 'play' && !pointerLocked && !('ontouchstart' in window)) R.domElement.requestPointerLock?.();
});
document.addEventListener('pointerlockchange', () => { pointerLocked = document.pointerLockElement === R.domElement; });
document.addEventListener('mousemove', (e) => {
  if (!pointerLocked || mode !== 'play') return;
  const sens = save.settings.sens * 0.002;
  const inv = save.settings.invert ? -1 : 1;
  player.yaw -= e.movementX * sens;
  player.pitch = clamp(player.pitch - e.movementY * sens * inv, -1.1, 1.1);
});
R.domElement.addEventListener('mousedown', (e) => {
  if (mode === 'play' && e.button === 0 && !('ontouchstart' in window)) tryFire();
});

function pollKeys() {
  if (mode !== 'play' || 'ontouchstart' in window) return;
  let x = 0, z = 0;
  if (keys.has('KeyW')) z += 1;
  if (keys.has('KeyS')) z -= 1;
  if (keys.has('KeyA')) x -= 1;
  if (keys.has('KeyD')) x += 1;
  const len = Math.hypot(x, z) || 1;
  move.x = x / len;
  move.z = z / len;
}

function updatePlay(dt) {
  player.hurtI = Math.max(0, player.hurtI - dt);
  player.shake = Math.max(0, player.shake - dt * 0.35);
  levelTime += dt;
  const defLv = LEVELS[levelIdx];
  const wantFog = activeBoss?.alive ? 0.4 : 1;
  bossFogMul += (wantFog - bossFogMul) * Math.min(1, dt * 3.5);
  if (defLv && levelRuntime) U.uFogD.value = defLv.fogD * bossFogMul;
  if (bossIntroT > 0) {
    bossIntroT = Math.max(0, bossIntroT - dt);
    if (activeBoss?.alive && activeBoss.mesh) {
      const bx = activeBoss.mesh.position.x;
      const bz = activeBoss.mesh.position.z;
      const ty = Math.atan2(-(bx - player.pos.x), -(bz - player.pos.z));
      let dy = ty - player.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      player.yaw += dy * Math.min(1, dt * 5.5);
      const horiz = Math.hypot(bx - player.pos.x, bz - player.pos.z);
      const chestY = activeBoss.mesh.position.y + (activeBoss.def.mid ? 0.82 : 1.75) * (activeBoss.def.scale || 1);
      const tp = Math.atan2(chestY - player.pos.y, Math.max(horiz, 4));
      const wantPitch = clamp(tp, -0.2, 0.06);
      player.pitch += (wantPitch - player.pitch) * Math.min(1, dt * 2.8);
      syncCameraFromPlayer();
    }
  }

  const moveMul = bossIntroT > 0 ? 0 : 1;
  const cy = Math.cos(player.yaw), sy = Math.sin(player.yaw);
  const vx = (-sy * move.z * player.speed * dt + cy * move.x * player.speed * dt) * moveMul;
  const vz = (-cy * move.z * player.speed * dt - sy * move.x * player.speed * dt) * moveMul;
  const b = levelRuntime.bounds;
  player.pos.x = clamp(player.pos.x + vx, -b.hw + 0.35, b.hw - 0.35);
  player.pos.z = clamp(player.pos.z + vz, -b.hd + 0.35, b.hd - 0.35);
  collideXZ(player.pos, 0.35, colliders);

  if (player.reloading) {
    player.reloadT -= dt;
    if (player.reloadT <= 0) {
      const need = player.magSize - player.ammo;
      const take = Math.min(need, player.reserve);
      player.ammo += take;
      player.reserve -= take;
      player.reloading = false;
      updateHud();
    }
  }
  if (player.fireCd > 0) player.fireCd -= dt;

  updateEnemies({
    player, enemies, bounds: b, colliders,
    collideXZ: (p, r) => collideXZ(p, r, colliders),
    damagePlayer,
    setRootEmissive,
    bossIntroT,
    onBossSummon: (boss) => {
      spawnEnemy(S, enemies, 'crawler', boss.mesh.position.x + 2, boss.mesh.position.z, {});
      toast('召喚!');
    },
  }, dt);

  checkWaves();
  checkExit();
  updatePickups(dt);
  updateFx(dt);
  updateGunAnim(dt);
  refreshLightUniforms();
  bounceAcc -= dt;
  if (bounceAcc <= 0 && solids.length) { bounceAcc = 0.4; computeBounce(lights, solids); }

  if (bannerTimer > 0) {
    bannerTimer -= dt;
    if (bannerTimer <= 0) $('banner').classList.remove('show');
  }
}

// ---- Menu wiring
function refreshTitle() {
  const nx = save.checkpoint?.level || 1;
  $('btnContinue').style.display = save.checkpoint ? 'inline-block' : 'none';
  $('btnContinue').textContent = `▶ つづき STAGE ${nx}`;
  $('titleSub').textContent = `コンティニュー ${save.progress.continues ?? 3} / 難易度: ${save.settings.difficulty}`;
}

$('btnStart').onclick = () => { sfx.menu(); beginGame(0); };
$('btnContinue').onclick = () => { sfx.menu(); beginGame(clamp((save.checkpoint?.level || 1) - 1, 0, 2)); };
const STAGE_THUMB = ['linear-gradient(135deg,#5a5048,#2a2820)', 'linear-gradient(135deg,#3a4858,#1a2838)', 'linear-gradient(135deg,#284858,#102030)'];
$('btnSelect').onclick = () => {
  sfx.menu();
  hidePanels();
  $('stageSelect').style.display = 'flex';
  setWorldVisibility();
  $('stageList').innerHTML = LEVELS.map((lv, i) => {
    const lock = i + 1 > save.progress.unlocked;
    return `<button type="button" class="stageBtn" data-i="${i}" ${lock ? 'disabled' : ''}>
      <div class="stage-thumb" style="background:${STAGE_THUMB[i]}"></div>
      <span class="sn">STAGE ${lv.id}${save.progress.cleared[i] ? ' ✓' : ''}</span>
      <span class="nm">${lv.name}</span>
      <span class="en">${lv.en}</span>
      ${lock ? '<span class="lock">未解放</span>' : ''}
    </button>`;
  }).join('');
};
$('stageList')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.stageBtn');
  if (!btn || btn.disabled) return;
  $('stageSelect').style.display = 'none';
  levelIdx = +btn.dataset.i;
  $('briefTxt').textContent = LEVELS[levelIdx].briefing;
  $('briefTitle').textContent = `STAGE ${LEVELS[levelIdx].id} · ${LEVELS[levelIdx].name}`;
  setMode('briefing');
});
$('btnBriefGo').onclick = () => beginGame(levelIdx);
$('btnBriefBack').onclick = () => { setMode('title'); refreshTitle(); };
$('btnOptions').onclick = () => {
  sfx.menu();
  $('optVol').value = save.settings.vol * 100;
  $('optSens').value = save.settings.sens * 100;
  $('optInvert').checked = save.settings.invert;
  $('optDiff').value = save.settings.difficulty;
  setMode('options');
};
$('btnOptSave').onclick = () => {
  save.settings.vol = +$('optVol').value / 100;
  save.settings.sens = +$('optSens').value / 100;
  save.settings.invert = $('optInvert').checked;
  save.settings.difficulty = $('optDiff').value;
  setBgmVol(save.settings.vol);
  persist();
  sfx.menu();
  setMode('title');
  refreshTitle();
};
$('btnOptBack').onclick = () => { setMode('title'); refreshTitle(); };
$('btnPauseResume').onclick = () => { sfx.menu(); setMode('play'); $('pause').style.display = 'none'; };
$('btnPauseQuit').onclick = () => { clearLevelActors(); levelRuntime?.dispose(); setMode('title'); refreshTitle(); };
$('btnRetry').onclick = () => beginGame(levelIdx);
const toTitle = () => { setMode('title'); refreshTitle(); };
$('btnGoTitle').onclick = toTitle;
$('btnClearTitle') && ($('btnClearTitle').onclick = toTitle);
$('btnEndTitle') && ($('btnEndTitle').onclick = toTitle);
$('btnNextStage').onclick = () => beginGame(levelIdx + 1);
$('btnEndingCredits').onclick = () => setMode('credits');
$('btnCreditsEnd').onclick = () => { setMode('title'); refreshTitle(); };
$('btnReload').onclick = (e) => { e.stopPropagation(); startReload(); };
$('btnHerb').onclick = (e) => { e.stopPropagation(); useHerb(); };
$('btnPick').onclick = (e) => { e.stopPropagation(); tryInteract(); };
$('btnWpnPrev').onclick = (e) => { e.stopPropagation(); switchWeapon(-1); };
$('btnWpnNext').onclick = (e) => { e.stopPropagation(); switchWeapon(1); };

$('muteBtn').onclick = () => {
  setMuted(!isMuted());
  localStorage.setItem('deadStratum.mute', isMuted() ? '1' : '0');
  $('muteBtn').textContent = isMuted() ? '🔇' : '🔊';
  if (isMuted()) stopBgm();
  else if (mode === 'title') playBgm('title');
};
document.body.addEventListener('pointerdown', () => initAudio(), { once: true });

function onResize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  R.setSize(innerWidth, innerHeight);
  pipeline.resize();
}
window.addEventListener('resize', onResize);

const clk = new THREE.Clock();
function loop() {
  const dt = Math.min(clk.getDelta(), 0.05);
  pollKeys();
  if (menuSceneActive()) updateMenuScene(dt);
  else syncCameraFromPlayer();
  if (mode === 'play') updatePlay(dt);
  else setWorldVisibility();
  updateHud();
  const fade = menuSceneActive() ? 0.12 : 0;
  const ok = !fallbackMode && pipeline.render(S, cam, 'ps1b', fade);
  if (!ok) {
    enableFallbackRenderer();
    R.setRenderTarget(null);
    R.render(S, cam);
  }
  requestAnimationFrame(loop);
}

setMuted(localStorage.getItem('deadStratum.mute') === '1');
$('muteBtn').textContent = isMuted() ? '🔇' : '🔊';
refreshTitle();
setMode('title');
loop();

function aimAtWorld(x, z, pitch = 0) {
  const dx = x - player.pos.x;
  const dz = z - player.pos.z;
  player.yaw = Math.atan2(-dx, -dz);
  player.pitch = pitch;
  syncCameraFromPlayer();
  syncSceneLook(LEVELS[levelIdx]);
}

function aimDownSpawnCorridor() {
  player.yaw = levelRuntime?.markers?.spawnYaw ?? player.yaw;
  player.pitch = 0;
  syncCameraFromPlayer();
}

function aimAtNearestEnemy() {
  let best = null, bestD = 1e9;
  for (const e of enemies) {
    if (!e.alive || !e.mesh) continue;
    const d = horizDistXZ(player.pos.x, player.pos.z, e.mesh.position.x, e.mesh.position.z);
    if (d < bestD) { bestD = d; best = e; }
  }
  if (!best) return false;
  aimAtWorld(best.mesh.position.x, best.mesh.position.z);
  return true;
}

window.__deadStratum = {
  get mode() { return mode; },
  player, LEVELS, save, beginGame, enemies, tryFire, setMode, aimAtWorld, aimAtNearestEnemy, aimDownSpawnCorridor,
  levelRuntime: () => levelRuntime,
  spawnBoss(kind = 'warden') {
    const sp = levelRuntime?.markers?.bossSpawn || [0, -4];
    const e = spawnEnemy(S, enemies, kind, sp[0], sp[1], { boss: true });
    if (e) {
      activeBoss = e;
      bossIntroT = 3.8;
      faceEnemyTowardPlayer(e, sp[0], sp[1]);
      banner('BOSS BATTLE', BOSSES[kind].name, 3.2);
      playBgm('boss');
    }
    return e;
  },
};