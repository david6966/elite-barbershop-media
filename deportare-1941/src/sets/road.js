// Night-to-dawn road: the truck carrying families to the station.
import * as THREE from 'three';
import { toon, mesh, group, G, fx, glow, particles, skyDome, starField, rng } from '../lib/core.js';
import * as T from '../lib/textures.js';
import * as P from '../lib/props.js';
import { CAST, villager } from '../lib/chars.js';
import { povArms } from './pov.js';

export function buildRoad() {
  const scene = new THREE.Scene();
  scene.userData.clear = 0x0a0d18;
  scene.fog = new THREE.Fog(0x2a3050, 20, 140);
  const cam = new THREE.PerspectiveCamera(60, 1080 / 1920, 0.05, 400);
  const S = { scene, cam, ch: {}, crowd: [] };
  const r = rng(91);
  // dawn sky: deep blue top, pink-orange horizon
  S.sky = skyDome(scene, 0x0c1638, 0x8a5a7a, 0x1a1420);
  starField(scene, 300, 6);
  // long road along x
  mesh(G.box(1200, 0.1, 400), toon(0xffffff, { map: T.rep(T.grass({ seed: 5, base: '#2c3f26' }), 200, 70) }), { pos: [0, -0.06, 0], parent: scene, cast: false });
  mesh(G.box(1200, 0.03, 6), toon(0xffffff, { map: T.rep(T.dirt({ seed: 4, base: '#4a3a2c' }), 200, 1) }), { pos: [0, 0, 0], parent: scene, cast: false });
  // fields: wheat stripes and sunflower blocks
  for (let i = 0; i < 40; i++) {
    const x = -300 + i * 15 + r() * 4, side = i % 2 ? 1 : -1;
    mesh(G.box(13, 0.5 + r() * 0.4, 30), toon([0x8a7a3a, 0x6a7a30, 0x9a8440][i % 3]), { pos: [x, 0.2, side * (22 + r() * 6)], parent: scene, cast: false });
  }
  // roadside trees (acacia/poplar rows) and telegraph poles
  for (let i = 0; i < 70; i++) {
    const x = -300 + i * 9 + r() * 3;
    P.tree(scene, { pos: [x, 0, (i % 2 ? 1 : -1) * (5 + r() * 1.5)], seed: 100 + i, kind: r() < 0.4 ? 'poplar' : 'round', h: 4 + r() * 2 });
  }
  for (let i = 0; i < 26; i++) P.telegraphPole(scene, { pos: [-300 + i * 24, 0, -7.5] });
  for (let i = 0; i < 9; i++) mesh(G.sph(40 + r() * 30, 16, 10), toon(0x1c2438), { pos: [-300 + i * 80, -22, -150 - r() * 50], scale: [1.8, 0.55, 1], parent: scene, cast: false });
  // the truck with families
  S.truck = P.truck(scene, scene, { pos: [0, 0, 0.6], rot: [0, Math.PI / 2, 0] });
  const tg = S.truck;
  S.riders = [];
  const seats = [[-0.65, -0.6, 0.1], [0.65, -0.55, -0.2], [0.65, -1.15, 0.15], [0.65, -1.75, -0.1]];
  seats.forEach(([x, z, ry], i) => { const v = villager(scene, 500 + i, { bundle: 0 }); tg.add(v.root); v.root.position.set(x, 1.05, z); v.root.rotation.y = (x < 0 ? Math.PI / 2 : -Math.PI / 2) + ry; v.root.visible = true; S.riders.push(v); });
  S.ch.mama = CAST.mama(scene); tg.add(S.ch.mama.root);
  S.ch.vas = CAST.vasilica(scene); tg.add(S.ch.vas.root);
  S.ch.tata = CAST.tata(scene); tg.add(S.ch.tata.root);
  S.ch.sold = CAST.soldat(scene, 31); tg.add(S.ch.sold.root);
  // bundles in truck
  for (let i = 0; i < 6; i++) { const b = P.ragDoll; const bg = group(tg, { pos: [(r() - 0.5) * 1.4, 1.15, -2.9 + r() * 2.4] }); mesh(G.sph(0.25, 12, 8), toon(0xffffff, { map: [T.floralScarf({ base: '#6a2a1a' }), T.stripedRug({ seed: 61 }), T.fabric({ base: '#d9cfb8', check: '#7a2a2a' })][i % 3] }), { scale: [1.2, 0.8, 1], parent: bg }); }
  S.hemi = new THREE.HemisphereLight(0x8a8ac0, 0x2a2018, 2.1); scene.add(S.hemi);
  const sun = new THREE.DirectionalLight(0xff9a6a, 0.8); sun.position.set(200, 30, -60); scene.add(sun); S.sun = sun;
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 1; sc.far = 400;
  S.sunTarget = new THREE.Object3D(); scene.add(S.sunTarget); sun.target = S.sunTarget;
  S.dust = particles(scene, scene, { count: 120, box: [16, 3, 6], size: 0.08, color: 0xd8c0a0, opacity: 0.35, seed: 3, additive: false });
  scene.add(cam);
  S.pov = povArms(scene, cam);
  S.update = (t) => S.dust.userData.update(t, 'dust');
  return S;
}
