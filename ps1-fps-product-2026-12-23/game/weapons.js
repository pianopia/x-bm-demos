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

function gunMat(tex, tint = 0xffffff) {
  return new THREE.MeshBasicMaterial({ map: tex, color: tint });
}

export function createGunRig(cam) {
  const gun = new THREE.Group();
  const parts = { pistol: null, shotgun: null, smg: null, active: 'pistol', muzzle: null, muzLight: null };

  const pistol = new THREE.Group();
  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.22, 1, 1, 2), gunMat(T.metal, 0xd8d0c8));
  slide.position.set(0.22, -0.16, -0.2);
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.2, 1, 1, 2), gunMat(T.metal, 0xa8a0a0));
  barrel.position.set(0.22, -0.16, -0.42);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.14, 1, 1, 1), gunMat(T.metal, 0x909088));
  frame.position.set(0.22, -0.2, -0.26);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.1, 1, 1, 1), gunMat(T.wood, 0xc8a878));
  grip.position.set(0.22, -0.28, -0.24);
  const site = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 0.02, 1, 1, 1), gunMat(T.target, 0x303030));
  site.position.set(0.22, -0.1, -0.38);
  pistol.add(slide, barrel, frame, grip, site);
  parts.pistol = { root: pistol, body: frame, slide };

  const shotgun = new THREE.Group();
  shotgun.visible = false;
  const sBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.52, 2, 1, 3), gunMat(T.wood, 0xb89868));
  sBody.position.set(0.2, -0.2, -0.36);
  const sPump = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.18, 1, 1, 1), gunMat(T.metal, 0xc0b8b0));
  sPump.position.set(0.2, -0.18, -0.12);
  const sBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.28, 1, 1, 2), gunMat(T.metal, 0x888880));
  sBarrel.position.set(0.2, -0.17, -0.52);
  shotgun.add(sBody, sPump, sBarrel);
  parts.shotgun = { root: shotgun, body: sBody, slide: sPump };

  const smg = new THREE.Group();
  smg.visible = false;
  const mBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.42, 2, 1, 2), gunMat(T.metal, 0xb0b0a8));
  mBody.position.set(0.22, -0.19, -0.34);
  const mMag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.1, 1, 1, 1), gunMat(T.metal, 0x707068));
  mMag.position.set(0.22, -0.3, -0.22);
  const mBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.16, 1, 1, 1), gunMat(T.metal, 0x909088));
  mBarrel.position.set(0.22, -0.16, -0.52);
  const mStock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.14, 1, 1, 1), gunMat(T.wood, 0xa88860));
  mStock.position.set(0.22, -0.2, -0.08);
  smg.add(mBody, mMag, mBarrel, mStock);
  parts.smg = { root: smg, body: mBody, slide: mBody };

  gun.add(pistol, shotgun, smg);

  const muzzle = new THREE.Group();
  muzzle.position.set(0.22, -0.16, -0.58);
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