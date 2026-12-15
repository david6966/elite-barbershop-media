// Railway station at dawn: cattle wagons, locomotive, soldiers, families.
import * as THREE from 'three';
import { toon, mesh, group, G, fx, glow, particles, skyDome, rng } from '../lib/core.js';
import * as T from '../lib/textures.js';
import * as P from '../lib/props.js';
import { CAST, villager } from '../lib/chars.js';
import { povArms } from './pov.js';

export function buildStation() {
  const scene = new THREE.Scene();
  scene.userData.clear = 0x1a1a2a;
  scene.fog = new THREE.Fog(0x8a8aa8, 25, 170);
  const cam = new THREE.PerspectiveCamera(55, 1080 / 1920, 0.05, 500);
  scene.add(cam);
  const S = { scene, cam, ch: {}, crowd: [], soldiers: [] };
  const r = rng(55);
  skyDome(scene, 0x34406e, 0xe0a08a, 0x3a3040);
  // low dawn sun glow on horizon
  const sunG = group(scene, { pos: [260, 14, -200] });
  mesh(G.sph(9, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd0a0, fog: false }), { parent: sunG, cast: false });
  fx(scene, sunG.children[0]);
  glow(scene, sunG, 0xff9a60, 160, 0.5);
  // ground
  mesh(G.box(600, 0.1, 300), toon(0xffffff, { map: T.rep(T.grass({ seed: 6, base: '#465a3a' }), 100, 50) }), { pos: [0, -0.06, 0], parent: scene, cast: false });
  // platform (z from 2.0 to 9)
  mesh(G.box(120, 0.45, 7), toon(0xffffff, { map: T.rep(T.gravel({ seed: 7 }), 30, 2) }), { pos: [0, 0.2, 5.6], parent: scene });
  mesh(G.box(120, 0.12, 0.3), toon(0xb8b0a0), { pos: [0, 0.42, 2.2], parent: scene });
  // tracks: main (z=0) and a second track (z=-5)
  P.rails(scene, 300, { pos: [0, 0, 0] });
  P.rails(scene, 300, { pos: [0, 0, -5.5] });
  // train: locomotive + cattle wagons along z=0
  S.wagons = [];
  const nW = 12;
  for (let i = 0; i < nW; i++) {
    const w = P.cattleWagon(scene, scene, { pos: [-6 - i * 7.8, 0, 0], seed: 17 + (i % 3), chalk: i % 3 === 1 ? '40 чел.' : i % 3 === 2 ? 'ТОМСК' : '42 чел.' });
    S.wagons.push(w);
  }
  S.loco = P.locomotive(scene, scene, { pos: [5.5, 0, 0] });
  // another train of wagons on the far track
  S.farWagons = [];
  for (let i = 0; i < 10; i++) S.farWagons.push(P.cattleWagon(scene, scene, { pos: [-20 - i * 7.8, 0, -5.5], seed: 20 + i, chalk: 'МУЖЧ.' }));
  S.men = [];
  for (let i = 0; i < 3; i++) S.men.push(villager(scene, 650 + i, { kind: 'man', bundle: 0 }));
  // station building behind the platform
  P.stationBuilding(scene, scene, { pos: [-20, 0.4, 14.5], rot: [0, Math.PI, 0] });
  P.waterTower(scene, { pos: [22, 0, 14] });
  for (let i = 0; i < 6; i++) P.lampPost(scene, scene, { pos: [-40 + i * 14, 0.4, 8.6], rot: [0, -Math.PI / 2, 0], glow: 0.35 });
  for (let i = 0; i < 12; i++) P.telegraphPole(scene, { pos: [-100 + i * 18, 0, -10] });
  for (let i = 0; i < 14; i++) P.tree(scene, { pos: [-120 + i * 17 + r() * 5, 0, 24 + r() * 8], seed: 200 + i, kind: i % 3 ? 'round' : 'poplar' });
  for (let i = 0; i < 8; i++) P.tree(scene, { pos: [-120 + i * 30, 0, -22 - r() * 10], seed: 220 + i, kind: 'poplar' });
  // crates, sacks, carts on the platform
  for (let i = 0; i < 8; i++) mesh(G.box(0.8, 0.6, 0.8), toon(0xffffff, { map: T.woodPlanks({ base: [30, 30, 35], planks: 3, seed: 60 + i }) }), { pos: [-45 + i * 9 + r() * 2, 0.72, 8 + r()], rot: [0, r(), 0], parent: scene });
  P.cart(scene, { pos: [12, 0.4, 8.5], rot: [0, 0.3, 0] });
  // poster / sign
  mesh(G.box(2.4, 0.6, 0.1), toon(0xffffff, { map: T.signTex('СТАНЦИЯ', { bg: '#2a3b2a' }) }), { pos: [-2, 2.9, 9.4], parent: scene });
  for (const x of [-3.1, -0.9]) mesh(G.cyl(0.05, 0.05, 2.6, 6), toon(0x2a2a2a), { pos: [x, 1.6, 9.4], parent: scene });
  // characters
  S.ch.tata = CAST.tata(scene);
  S.ch.mama = CAST.mama(scene);
  S.ch.vas = CAST.vasilica(scene);
  S.ch.ofiter = CAST.ofiter(scene);
  S.ch.activist = CAST.activist(scene);
  for (let i = 0; i < 7; i++) S.soldiers.push(CAST.soldat(scene, 40 + i));
  for (let i = 0; i < 26; i++) S.crowd.push(villager(scene, 600 + i));
  // steam/smoke from locomotive
  const smokeTex = null;
  S.smoke = particles(scene, S.loco.userData.smokeAnchor, { count: 90, box: [1.5, 10, 1.5], size: 1.6, color: 0xd8d4dc, opacity: 0.35, seed: 5, additive: false });
  S.steam = particles(scene, scene, { count: 70, box: [6, 1.6, 2], size: 1.0, color: 0xffffff, opacity: 0.25, seed: 6, additive: false });
  S.steam.position.set(3, 0.2, 1.6);
  // lights
  S.hemi = new THREE.HemisphereLight(0xaab4e0, 0x4a4234, 1.9); scene.add(S.hemi);
  const sun = new THREE.DirectionalLight(0xffb48a, 1.4);
  sun.position.set(60, 18, -40); sun.target.position.set(0, 0, 4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 20; sc.bottom = -20; sc.near = 1; sc.far = 200; sun.shadow.bias = -0.0008;
  scene.add(sun); scene.add(sun.target);
  S.sun = sun;
  S.pov = povArms(scene, cam);
  S.update = (t) => { S.smoke.userData.update(t, 'smoke', 0.8); S.steam.userData.update(t, 'dust'); };
  return S;
}
