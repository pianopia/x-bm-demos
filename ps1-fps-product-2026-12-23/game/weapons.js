// DEAD STRATUM — weapons + view models
import * as THREE from './vendor/three.module.js';
import { T } from './render.js';

export const WEAPONS = {
  pistol: {
    id: 'pistol', name: 'M9 ピストル', slot: 0,
    magSize: 12, reserve: 36, fireRate: 0.14, reloadDur: 0.85, dmg: 1, headMult: 2, spread: 0,
    unlock: true,
  },
  shotgun: {
    id: 'shotgun', name: '散弾銃', slot: 1,
    magSize: 6, reserve: 18, fireRate: 0.72, reloadDur: 1.1, dmg: 1, pellets: 6, spread: 0.06, headMult: 2,
    unlock: false,
  },
  smg: {
    id: 'smg', name: 'SMG', slot: 2,
    magSize: 30, reserve: 90, fireRate: 0.07, reloadDur: 0.95, dmg: 1, headMult: 2, spread: 0.035,
    unlock: false,
  },
};

export function applyWeapon(player, weaponId) {
  const w = WEAPONS[weaponId];
  if (!w) return;
  player.weapon = weaponId;
  player.magSize = w.magSize;
  player.fireRate = w.fireRate;
  player.reloadDur = w.reloadDur;
  player.wpnDef = w;
  if (player.ammo > w.magSize) player.ammo = w.magSize;
}

function vmMat(tex, tint = 0xffffff) {
  return new THREE.MeshBasicMaterial({ map: tex, color: tint });
}

function vmPart(geo, tex, pos, rot = [0, 0, 0], tint = 0xffffff) {
  const m = new THREE.Mesh(geo, vmMat(tex, tint));
  m.position.set(...pos);
  m.rotation.set(...rot);
  return m;
}

export function createGunRig(cam) {
  const gun = new THREE.Group();
  const parts = { pistol: null, shotgun: null, smg: null, active: 'pistol', muzzle: null, muzLight: null };

  const pistol = new THREE.Group();
  const slideRestZ = -0.2;
  const slide = vmPart(new THREE.BoxGeometry(0.11, 0.075, 0.24, 2, 1, 3), T.metal, [0.21, -0.155, slideRestZ], [0, 0, 0], 0xeee8e0);
  const barrel = vmPart(new THREE.BoxGeometry(0.045, 0.045, 0.22, 1, 1, 2), T.metal, [0.21, -0.152, -0.42], [0, 0, 0], 0xc8c0b8);
  const frame = vmPart(new THREE.BoxGeometry(0.1, 0.1, 0.16, 1, 1, 1), T.metal, [0.21, -0.185, -0.24], [0, 0, 0], 0xb0a8a0);
  const grip = vmPart(new THREE.BoxGeometry(0.065, 0.15, 0.095, 2, 2, 1), T.wood, [0.21, -0.275, -0.23], [0.08, 0, 0], 0xe0c8a0);
  const guard = vmPart(new THREE.BoxGeometry(0.095, 0.04, 0.09, 1, 1, 1), T.metal, [0.21, -0.215, -0.3], [0, 0, 0], 0x989088);
  const hammer = vmPart(new THREE.BoxGeometry(0.025, 0.05, 0.035, 1, 1, 1), T.iron, [0.155, -0.12, -0.14], [-0.35, 0, 0], 0x706050);
  const sightF = vmPart(new THREE.BoxGeometry(0.018, 0.035, 0.018, 1, 1, 1), T.boneDark, [0.21, -0.105, -0.39], [0, 0, 0], 0x302020);
  const sightR = vmPart(new THREE.BoxGeometry(0.022, 0.028, 0.03, 1, 1, 1), T.target, [0.21, -0.11, -0.17], [0, 0, 0], 0x904040);
  pistol.add(slide, barrel, frame, grip, guard, hammer, sightF, sightR);
  parts.pistol = { root: pistol, body: frame, slide, hammer, slideRestZ };

  const shotgun = new THREE.Group();
  shotgun.visible = false;
  const sBody = vmPart(new THREE.BoxGeometry(0.14, 0.12, 0.52, 2, 1, 3), T.wood, [0.2, -0.2, -0.36], [0, 0, 0], 0xd0b080);
  const sPump = vmPart(new THREE.BoxGeometry(0.11, 0.09, 0.18, 1, 1, 1), T.metal, [0.2, -0.18, -0.12], [0, 0, 0], 0xc0b8b0);
  const sBarrel = vmPart(new THREE.BoxGeometry(0.08, 0.08, 0.28, 1, 1, 2), T.metal, [0.2, -0.17, -0.52], [0, 0, 0], 0x909090);
  shotgun.add(sBody, sPump, sBarrel);
  parts.shotgun = { root: shotgun, body: sBody, slide: sPump, slideRestZ: -0.12 };

  const smg = new THREE.Group();
  smg.visible = false;
  const mBody = vmPart(new THREE.BoxGeometry(0.11, 0.13, 0.42, 2, 1, 2), T.metal, [0.22, -0.19, -0.34], [0, 0, 0], 0xb8b0a8);
  const mMag = vmPart(new THREE.BoxGeometry(0.06, 0.15, 0.1, 1, 1, 1), T.metal, [0.22, -0.3, -0.22], [0, 0, 0], 0x585850);
  const mBarrel = vmPart(new THREE.BoxGeometry(0.05, 0.05, 0.16, 1, 1, 1), T.metal, [0.22, -0.16, -0.52], [0, 0, 0], 0x909088);
  const mStock = vmPart(new THREE.BoxGeometry(0.08, 0.1, 0.14, 1, 1, 1), T.wood, [0.22, -0.2, -0.08], [0, 0, 0], 0xc0a070);
  smg.add(mBody, mMag, mBarrel, mStock);
  parts.smg = { root: smg, body: mBody, slide: mBody, slideRestZ: -0.34 };

  gun.add(pistol, shotgun, smg);

  const muzzle = new THREE.Group();
  muzzle.position.set(0.21, -0.152, -0.58);
  const MUZ = new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide });
  const ma = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), MUZ);
  const mb2 = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), MUZ);
  mb2.rotation.z = Math.PI / 4;
  muzzle.add(ma, mb2);
  muzzle.visible = false;
  const muzLight = new THREE.PointLight(0xffb040, 0, 6, 2);
  muzLight.position.copy(muzzle.position);
  gun.add(muzzle, muzLight);
  parts.muzzle = muzzle;
  parts.muzLight = muzLight;

  gun.position.set(0.02, -0.06, 0);
  cam.add(gun);
  return { gun, parts };
}

export function showWeapon(parts, weaponId) {
  parts.active = weaponId;
  parts.pistol.root.visible = weaponId === 'pistol';
  parts.shotgun.root.visible = weaponId === 'shotgun';
  parts.smg.root.visible = weaponId === 'smg';
}

export function getActiveGun(parts) {
  if (parts.active === 'shotgun') return parts.shotgun;
  if (parts.active === 'smg') return parts.smg;
  return parts.pistol;
}