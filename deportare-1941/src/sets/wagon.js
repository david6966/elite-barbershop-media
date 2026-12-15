// Inside the cattle wagon: forty people, bundles, slits of light.
import * as THREE from 'three';
import { toon, mesh, group, G, fx, glow, beam, particles, rng } from '../lib/core.js';
import * as T from '../lib/textures.js';
import * as P from '../lib/props.js';
import { CAST, villager } from '../lib/chars.js';
import { povArms } from './pov.js';

export function buildWagon() {
  const scene = new THREE.Scene();
  scene.userData.clear = 0x020203;
  const cam = new THREE.PerspectiveCamera(64, 1080 / 1920, 0.05, 60);
  const S = { scene, cam, ch: {}, crowd: [] };
  const r = rng(12);
  const root = group(scene); S.root = root;
  scene.add(cam);
  const L = 7, Wd = 2.7, Ht = 2.5;
  const pl = toon(0xffffff, { map: T.rep(T.wagonPlanks({ seed: 41, base: [20, 30, 22] }), 2, 1) });
  mesh(G.box(L, 0.1, Wd), toon(0xffffff, { map: T.rep(T.woodPlanks({ base: [24, 22, 20], planks: 8, vertical: false, seed: 42 }), 3, 1) }), { pos: [0, -0.05, 0], parent: root });
  mesh(G.box(L, Ht, 0.1), pl, { pos: [0, Ht / 2, -Wd / 2 - 0.05], parent: root });
  mesh(G.box(L, Ht, 0.1), pl, { pos: [0, Ht / 2, Wd / 2 + 0.05], parent: root });
  mesh(G.box(0.1, Ht, Wd), pl, { pos: [-L / 2, Ht / 2, 0], parent: root });
  mesh(G.box(0.1, Ht, Wd), pl, { pos: [L / 2, Ht / 2, 0], parent: root });
  mesh(G.box(L, 0.1, Wd + 0.2), toon(0x2a2420), { pos: [0, Ht + 0.05, 0], parent: root });
  for (let i = 0; i < 6; i++) mesh(G.box(0.12, 0.12, Wd), toon(0x3a2a1e), { pos: [-L / 2 + 0.6 + i * 1.15, Ht - 0.06, 0], parent: root });
  // wooden bunks (nары) on both ends
  for (const s of [-1, 1]) {
    mesh(G.box(1.7, 0.08, Wd), toon(0xffffff, { map: T.woodPlanks({ base: [28, 30, 30], planks: 5, seed: 43, vertical: false }) }), { pos: [s * (L / 2 - 0.85), 1.25, 0], parent: root });
    for (const z of [-1.2, 1.2]) mesh(G.box(0.08, 1.25, 0.08), toon(0x3a2a1e), { pos: [s * (L / 2 - 1.65), 0.62, z], parent: root });
  }
  // small barred window high on the wall with light shaft
  const win = group(root, { pos: [2.4, 2.0, -Wd / 2 - 0.02] });
  const wl = mesh(G.plane(0.55, 0.32), new THREE.MeshBasicMaterial({ color: 0xfff2d0 }), { parent: win, cast: false });
  fx(scene, wl);
  for (let k = 0; k < 4; k++) mesh(G.box(0.03, 0.36, 0.04), toon(0x1a1a1a), { pos: [-0.2 + k * 0.13, 0, 0.03], parent: win });
  const bg = group(win, { pos: [0, 0, 0.05] });
  bg.lookAt(new THREE.Vector3(1.4, -2, 1.2).add(win.getWorldPosition(new THREE.Vector3()))); bg.rotateX(-Math.PI / 2);
  S.shaft = beam(scene, bg, 0xffe6b0, 3.2, 0.25, 0.75, 0.16);
  // thin light slits between planks
  S.slits = [];
  for (let i = 0; i < 9; i++) {
    const g = group(root, { pos: [-3 + i * 0.7 + r() * 0.3, 0.7 + r() * 1.2, Wd / 2] });
    const m = mesh(G.box(0.012, 0.5 + r() * 0.6, 0.01), new THREE.MeshBasicMaterial({ color: 0xfff0c8 }), { parent: g, cast: false }); fx(scene, m);
    const bgx = group(g); bgx.rotation.x = Math.PI / 2 + 0.25; bgx.rotation.z = (r() - 0.5) * 0.3;
    S.slits.push(beam(scene, bgx, 0xffe0a0, 1.8, 0.01, 0.12, 0.07));
  }
  // bucket in the corner, bundles, suitcases
  P.pot(root, { pos: [-3.0, 0, 1.0], s: 2.0, color: 0x5a5a5a });
  for (let i = 0; i < 14; i++) {
    const b = group(root, { pos: [-3 + r() * 6, 0.18, (r() - 0.5) * 2.2] });
    mesh(G.sph(0.22 + r() * 0.12, 12, 8), toon(0xffffff, { map: [T.floralScarf({ base: '#6a2a1a' }), T.stripedRug({ seed: 61 }), T.fabric({ base: '#d9cfb8', check: '#7a2a2a' }), T.floralScarf({ base: '#1d2a44', flower: '#d9603b' })][i % 4] }), { scale: [1.2, 0.75, 1], parent: b });
  }
  for (let i = 0; i < 3; i++) mesh(G.box(0.6, 0.35, 0.25), toon(0x5a3a22), { pos: [2.2 + i * 0.1, 1.47, -0.6 + i * 0.6], rot: [0, r(), 0], parent: root });
  // people
  S.ch.mama = CAST.mama(scene); root.add(S.ch.mama.root);
  S.ch.vas = CAST.vasilica(scene); root.add(S.ch.vas.root);
  const spots = [[-2.6, 0, -0.9, 0.4, 'sit'], [-1.9, 0, -1.0, 0.2, 'sit'], [-2.8, 1.29, 0.4, 1.6, 'sit'], [-2.2, 1.29, -0.6, 1.4, 'lie'], [1.6, 0, -0.9, -0.3, 'sit'], [2.3, 0, 0.9, -2.6, 'sit'], [0.8, 0, 1.05, 3.0, 'sit'], [2.9, 1.29, 0.2, -1.6, 'sit'], [-0.6, 0, 1.0, 2.9, 'sit'], [1.1, 0, -1.0, 0.1, 'stand'], [-1.2, 0, 1.0, 3.1, 'sit'], [3.0, 0, -0.8, -0.8, 'sit'], [2.5, 1.29, -0.8, -1.4, 'sit']];
  spots.forEach(([x, y, z, ry, pose], i) => { const v = villager(scene, 700 + i, { bundle: 0 }); root.add(v.root); v.root.position.set(x, y, z); v.root.rotation.y = ry; v.root.visible = true; v.pose = pose; S.crowd.push(v); });
  // lights: day light through window + slits, dim ambient
  S.hemi = new THREE.HemisphereLight(0x8a7a6a, 0x1a1612, 0.9); scene.add(S.hemi);
  S.winL = new THREE.SpotLight(0xffe2b0, 45, 9, 0.7, 0.6, 1.3);
  S.winL.position.copy(win.position).add(new THREE.Vector3(0, 0.1, 0.3)); S.winL.target.position.set(1.0, 0, 0.6);
  S.winL.castShadow = true; S.winL.shadow.mapSize.set(1024, 1024);
  root.add(S.winL); root.add(S.winL.target);
  S.fill = new THREE.PointLight(0xffc890, 4.0, 6, 1.3); S.fill.position.set(0, 1.8, 0.8); root.add(S.fill);
  S.dust = particles(scene, root, { count: 260, box: [6, 2.4, 2.4], size: 0.02, color: 0xffe8c0, opacity: 0.5, seed: 7 });
  S.pov = povArms(scene, cam);
  S.update = (t) => S.dust.userData.update(t, 'dust');
  return S;
}
