// Siberia, winter 1942: snowed-in barracks in the taiga.
import * as THREE from 'three';
import { toon, mesh, group, G, fx, glow, particles, skyDome, rng } from '../lib/core.js';
import * as T from '../lib/textures.js';
import * as P from '../lib/props.js';
import { CAST, villager, Character } from '../lib/chars.js';
import { povArms } from './pov.js';

export function buildSiberia() {
  const scene = new THREE.Scene();
  scene.userData.clear = 0x0c1424;
  scene.fog = new THREE.FogExp2(0x9aaac8, 0.022);
  const cam = new THREE.PerspectiveCamera(58, 1080 / 1920, 0.05, 300);
  scene.add(cam);
  const S = { scene, cam, ch: {}, crowd: [] };
  const r = rng(31);
  skyDome(scene, 0x2a3a62, 0x9aa8c8, 0xc8d2e4);
  mesh(G.box(400, 0.1, 400), toon(0xffffff, { map: T.rep(T.snow({ seed: 2 }), 60, 60) }), { pos: [0, -0.06, 0], parent: scene, cast: false });
  // snow mounds
  for (let i = 0; i < 40; i++) mesh(G.sph(1 + r() * 2, 12, 8), toon(0xeef3fa), { pos: [(r() - 0.5) * 80, -0.4, (r() - 0.5) * 80], scale: [1.5, 0.35, 1.2], parent: scene, cast: false });
  // barracks
  S.barracks = [];
  const bp = [[0, -8, 0], [-13, -4, 0.4], [13, -6, -0.3], [-6, -22, 0.1], [9, -24, 0]];
  bp.forEach(([x, z, ry]) => S.barracks.push(P.barrack(scene, scene, { pos: [x, 0, z], rot: [0, ry, 0] })));
  P.woodPile(scene, { pos: [4.5, 0, -4.6] });
  P.woodPile(scene, { pos: [-8, 0, -1.5], rot: [0, 0.6, 0] });
  // taiga: pines and birches
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2, d = 22 + r() * 60;
    const x = Math.cos(a) * d, z = Math.sin(a) * d - 10;
    if (z > 10 && Math.abs(x) < 15) continue;
    P.tree(scene, { pos: [x, 0, z], seed: 300 + i, kind: 'pine', snow: true, h: 5 + r() * 4, leaf: 0x1d3a2e, leaf2: 0x24463a, leaf3: 0x183026 });
  }
  for (let i = 0; i < 14; i++) {
    const g = group(scene, { pos: [-20 + r() * 40, 0, 4 + r() * 14] });
    mesh(G.cyl(0.08, 0.12, 6, 7), toon(0xffffff, { map: T.birchTex() }), { pos: [0, 3, 0], parent: g });
    for (let k = 0; k < 5; k++) mesh(G.cyl(0.015, 0.02, 1.6, 4), toon(0x3a2a2a), { pos: [0, 3.5 + k * 0.5, 0], rot: [0, k * 1.3, 0.9], parent: g });
  }
  // fence of the settlement & watchtower
  for (let i = 0; i < 16; i++) mesh(G.cyl(0.06, 0.08, 2.4, 6), toon(0x4a3a2a), { pos: [-24 + i * 3.2, 1.2, -34], parent: scene });
  mesh(G.box(50, 0.06, 0.06), toon(0x3a3a3a), { pos: [0, 2.0, -34], parent: scene });
  mesh(G.box(50, 0.06, 0.06), toon(0x3a3a3a), { pos: [0, 1.4, -34], parent: scene });
  const tower = group(scene, { pos: [18, 0, -30] });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(G.cyl(0.1, 0.12, 7, 6), toon(0x4a3a2a), { pos: [x, 3.5, z], parent: tower });
  mesh(G.box(2.6, 1.2, 2.6), toon(0x4a3a2a), { pos: [0, 7.4, 0], parent: tower });
  mesh(G.cone(2.2, 1.2, 4), toon(0xeef3fa), { pos: [0, 8.6, 0], rot: [0, Math.PI / 4, 0], parent: tower });
  // people: mother and brother in winter clothes, other deportees carrying wood
  S.ch.mama = new Character(scene, { name: 'mama', kind: 'woman', seed: 12, skin: 0xebbd9a, hair: 0x3b2618, hat: 'shawl', hatColor: 0x4a4038, shirt: 0x3a3430, skirt: 0x2a2830, boots: 0x1a1412, cheeks: true });
  S.ch.vas = new Character(scene, { name: 'vasilica', kind: 'boy', seed: 13, height: 0.58, skin: 0xf0c6a4, hair: 0xc9a25a, hat: 'kushma', hatColor: 0x5a4a3a, shirt: 0x4a3a2e, pants: 0x2a2622, boots: 0x1a1412, cheeks: true });
  for (let i = 0; i < 6; i++) S.crowd.push(new Character(scene, { kind: i % 2 ? 'woman' : 'old_woman', seed: 800 + i, hat: 'shawl', hatColor: [0x4a4038, 0x3a3a48, 0x5a4a3a][i % 3], shirt: 0x3a3430, skirt: 0x2a2830, boots: 0x1a1412, height: 0.95, bundle: i % 3 === 0 ? 0.6 : 0, bundleTex: T.logTex() }));
  // lights
  S.hemi = new THREE.HemisphereLight(0xb8c8ec, 0x6a7088, 1.5); scene.add(S.hemi);
  const sun = new THREE.DirectionalLight(0xdfe6ff, 0.9); sun.position.set(-20, 25, 15); sun.target.position.set(0, 0, -6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -25; sc.right = 25; sc.top = 25; sc.bottom = -25; sc.near = 1; sc.far = 100;
  scene.add(sun); scene.add(sun.target);
  S.snowP = particles(scene, scene, { count: 1400, box: [30, 14, 30], size: 0.07, color: 0xffffff, opacity: 0.85, seed: 4, additive: false });
  S.snowP.position.set(0, 0, -4);
  S.smokes = S.barracks.slice(0, 3).map((b, i) => particles(scene, b.userData.smokeAnchor, { count: 40, box: [1, 6, 1], size: 1.0, color: 0xcfd6e4, opacity: 0.35, seed: 10 + i, additive: false }));
  S.pov = povArms(scene, cam);
  // mittens instead of bare hands
  const mit = toon(0x7a2a2a);
  const coat = toon(0x3a3430), fur = toon(0xd8ccb4);
  for (const side of ['R', 'L']) {
    const ch = S.pov.arms[side].hand.children;
    ch.forEach((c, i) => {
      if (i < ch.length - 1) { if (c.isMesh) c.material = mit; else c.traverse((o) => { if (o.isMesh) o.material = mit; }); }
      else { const ms = c.children; ms[0].material = mit; ms[1].material = coat; ms[2].material = fur; ms[1].scale.set(1.25, 1, 1.25); ms[2].scale.set(1.3, 2, 1.3); }
    });
  }
  S.update = (t) => { S.snowP.userData.update(t, 'snow', 1.3); S.smokes.forEach((s) => s.userData.update(t, 'smoke', 0.6)); };
  return S;
}
