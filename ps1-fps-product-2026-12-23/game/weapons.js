// DEAD STRATUM — weapons + view models
import * as THREE from './vendor/three.module.js';
import { T, M } from './render.js';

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

export function createGunRig(cam) {
  const gun = new THREE.Group();
  const parts = { pistol: null, shotgun: null, smg: null, active: 'pistol', muzzle: null, muzLight: null };

  const pistol = new THREE.Group();
  const pb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.38, 1, 1, 2), M(T.metal, [1, 1], 0));
  pb.position.set(0.22, -0.18, -0.32);
  const ps = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.18, 1, 1, 1), M(T.metal, [1, 1], 0));
  ps.position.set(0.22, -0.16, -0.18);
  const pg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.1, 1, 1, 1), M(T.wood, [1, 1], 0));
  pg.position.set(0.22, -0.24, -0.28);
  pistol.add(pb, ps, pg);
  parts.pistol = { root: pistol, body: pb, slide: ps };

  const shotgun = new THREE.Group();
  shotgun.visible = false;
  const sb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.62, 2, 1, 3), M(T.wood, [1, 1], 0));
  sb.position.set(0.2, -0.2, -0.42);
  const sp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.35, 1, 1, 2), M(T.metal, [1, 1], 0));
  sp.position.set(0.2, -0.17, -0.12);
  shotgun.add(sb, sp);
  parts.shotgun = { root: shotgun, body: sb, slide: sp };

  const smg = new THREE.Group();
  smg.visible = false;
  const mb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.48, 2, 1, 2), M(T.metal, [1, 1], 0));
  mb.position.set(0.22, -0.19, -0.38);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.1, 1, 1, 1), M(T.metal, [1, 1], 0));
  mag.position.set(0.22, -0.28, -0.25);
  smg.add(mb, mag);
  parts.smg = { root: smg, body: mb, slide: mb };

  gun.add(pistol, shotgun, smg);

  const muzzle = new THREE.Group();
  muzzle.position.set(0.22, -0.17, -0.58);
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