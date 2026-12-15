// Village of Șapte Bani at night: the family's house, yard, street, neighbours, truck.
import * as THREE from 'three';
import { toon, mesh, group, G, fx, glow, particles, skyDome, starField, rng } from '../lib/core.js';
import * as T from '../lib/textures.js';
import * as P from '../lib/props.js';
import { CAST, villager, makeBundle } from '../lib/chars.js';
import { povArms } from './pov.js';

export function buildVillage() {
  const scene = new THREE.Scene();
  scene.userData.clear = 0x05070d;
  scene.fog = new THREE.FogExp2(0x0e1630, 0.018);
  const cam = new THREE.PerspectiveCamera(55, 1080 / 1920, 0.05, 400);
  scene.add(cam);
  const S = { scene, cam, ch: {}, crowd: [] };
  const r = rng(77);

  skyDome(scene, 0x060b1e, 0x1b2a55, 0x0a0d16);
  starField(scene, 900, 5);
  const moon = group(scene, { pos: [-60, 95, -160] });
  const mm = mesh(G.sph(9, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf6f1df, fog: false }), { parent: moon, cast: false });
  fx(scene, mm);
  glow(scene, moon, 0x9fb6ff, 70, 0.55);
  // distant hills silhouettes
  for (let i = 0; i < 9; i++) mesh(G.sph(30 + r() * 25, 16, 10), toon(0x0f1a2a), { pos: [-160 + i * 40, -18, -120 - r() * 40], scale: [1.6, 0.6, 1], parent: scene, cast: false });

  // ground: yard dirt + grass around
  mesh(G.box(220, 0.1, 220), toon(0xffffff, { map: T.rep(T.grass({ seed: 3, base: '#2f4a28' }), 40, 40) }), { pos: [0, -0.06, 0], parent: scene, cast: false });
  mesh(G.box(16, 0.02, 11), toon(0xffffff, { map: T.rep(T.dirt({ seed: 8 }), 4, 3) }), { pos: [0, 0.0, 4.5], parent: scene, cast: false });
  // street
  mesh(G.box(120, 0.02, 7), toon(0xffffff, { map: T.rep(T.dirt({ seed: 9, base: '#4d3e2e' }), 24, 2) }), { pos: [0, 0.005, 14], parent: scene, cast: false });
  // wheel ruts
  for (const z of [12.6, 15.4]) mesh(G.box(120, 0.01, 0.4), toon(0x3a2e22), { pos: [0, 0.018, z], parent: scene, cast: false });

  // family house
  S.house = P.house(scene, scene, { pos: [0, 0, 0], w: 7.5, d: 4.8, seed: 3, windows: [-2.3, 2.3] });
  S.houseLights = [];
  for (const wf of S.house.userData.windows) {
    const l = new THREE.PointLight(0xffa04a, 0, 7, 1.6); l.position.set(wf.position.x, 1.4, 3.2); S.house.add(l);
    const g = glow(scene, group(S.house, { pos: [wf.position.x, 1.45, 2.5] }), 0xffa04a, 2.2, 0);
    S.houseLights.push({ l, g, glass: wf.userData.glass });
  }
  // flowers & bench on the porch, painted bucket
  P.bench(scene, 2.2, { pos: [-2.3, 0.3, 3.4], seed: 44 });
  for (let i = 0; i < 6; i++) { const fp = group(scene, { pos: [-3.4 + i * 1.35, 0.3, 3.95] }); P.pot(fp, { color: 0xa8552c, s: 0.8 }); for (let k = 0; k < 4; k++) mesh(G.sph(0.06, 8, 6), toon([0xd8282a, 0xe0b020, 0xf2f2f2][i % 3]), { pos: [Math.cos(k * 1.6) * 0.06, 0.2 + k * 0.02, Math.sin(k * 1.6) * 0.06], parent: fp, cast: false }); }
  // yard props
  P.sweepWell(scene, { pos: [5.5, 0, 6.5], rot: [0, -0.4, 0] });
  P.haystack(scene, { pos: [-7.5, 0, -2] });
  P.haystack(scene, { pos: [-9.5, 0, 1], scale: 0.8 });
  P.cart(scene, { pos: [-5.5, 0, 6], rot: [0, 0.6, 0] });
  P.wattleFence(scene, 7.5, { pos: [-5.8, 0, 10] });
  P.wattleFence(scene, 7.5, { pos: [5.8, 0, 10] });
  P.wattleFence(scene, 12, { pos: [-9.6, 0, 4], rot: [0, Math.PI / 2, 0] });
  P.wattleFence(scene, 12, { pos: [9.6, 0, 4], rot: [0, Math.PI / 2, 0] });
  S.gate = P.gate(scene, { pos: [0, 0, 10] });
  P.sunflowers(scene, 9, { pos: [-5.5, 0, 9.2], spread: 6, seed: 3 });
  P.sunflowers(scene, 8, { pos: [5.5, 0, 9.2], spread: 6, seed: 4 });
  // vegetable garden rows behind fence
  for (let i = 0; i < 6; i++) mesh(G.box(5, 0.25, 0.4), toon(0x3a5a2a), { pos: [7, 0.1, -1 + i * 0.9], parent: scene });
  // trees
  const trees = [[-12, -6, 'round'], [11, -5, 'poplar'], [13, -2, 'poplar'], [-13, 3, 'round'], [8, -9, 'round'], [-4, -9, 'poplar'], [2, -11, 'round'], [16, 6, 'round'], [-17, 8, 'poplar']];
  trees.forEach(([x, z, k], i) => P.tree(scene, { pos: [x, 0, z], seed: 10 + i, kind: k }));
  // neighbours across the street and along it
  const nb = [[-13, 0, 0.1], [13, 0, -0.1], [-8, 22, Math.PI], [5, 23, Math.PI + 0.1], [18, 22, Math.PI], [-22, 21, Math.PI - 0.1], [-26, 0, 0.05], [26, 1, 0]];
  S.neighbours = nb.map(([x, z, ry], i) => P.house(scene, scene, { pos: [x, 0, z], rot: [0, ry, 0], seed: 5 + i, w: 6 + (i % 3) * 0.5, d: 4.2, wallColor: ['#ece6da', '#e6e0f0', '#efe4cf', '#dfe8ea'][i % 4], lit: i % 2 === 0, lights: false }));
  for (let i = 0; i < 7; i++) { P.wattleFence(scene, 8, { pos: [-30 + i * 10, 0, 18.5] }); }
  for (let i = 0; i < 10; i++) P.tree(scene, { pos: [-40 + i * 9, 0, 28 + (i % 2) * 3], seed: 40 + i, kind: i % 3 ? 'round' : 'poplar' });
  // church and well-known landmarks in the distance
  P.church(scene, { pos: [-24, 0, -42], rot: [0, 0.5, 0] });
  for (let i = 0; i < 8; i++) P.telegraphPole(scene, { pos: [-35 + i * 10, 0, 17.6] });

  // the truck in the street (moved by shots)
  S.truck = P.truck(scene, scene, { pos: [5, 0, 14], rot: [0, -Math.PI / 2, 0] });
  // fake headlight cones
  // characters
  S.ch.tata = CAST.tata(scene);
  S.tataBundle = makeBundle(S.ch.tata.arms[0].hand, T.floralScarf({ base: '#efe6d2', flower: '#b3261e', leaf: '#3d6a3a', seed: 4 }), 1.5);
  S.ch.mama = CAST.mama(scene);
  S.ch.vas = CAST.vasilica(scene);
  S.ch.ofiter = CAST.ofiter(scene);
  S.ch.activist = CAST.activist(scene);
  S.ch.s1 = CAST.soldat(scene, 21);
  S.ch.s2 = CAST.soldat(scene, 22);
  S.ch.s3 = CAST.soldat(scene, 23);
  for (let i = 0; i < 12; i++) S.crowd.push(villager(scene, 300 + i));
  // lanterns held by some villagers (lights)
  S.lanterns = [];
  for (let i = 0; i < 3; i++) {
    const g = group(scene);
    P.kerosene(scene, g, {}).userData.set(1, 0, 0.8);
    S.lanterns.push(g);
  }

  // lights
  S.hemi = new THREE.HemisphereLight(0x4a64aa, 0x1c1814, 1.7); scene.add(S.hemi);
  const moonL = new THREE.DirectionalLight(0x9ab4ff, 2.4);
  moonL.position.set(-20, 30, -12); moonL.target.position.set(0, 0, 6);
  moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048);
  const sc = moonL.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 80; moonL.shadow.bias = -0.001;
  scene.add(moonL); scene.add(moonL.target);
  S.moonL = moonL;
  S.dust = particles(scene, scene, { count: 160, box: [30, 6, 20], size: 0.06, color: 0xbfd2ff, opacity: 0.3, seed: 8 });
  S.dust.position.set(0, 0, 8);
  // fireflies
  S.flies = particles(scene, scene, { count: 40, box: [20, 2, 8], size: 0.09, color: 0xdfff8a, opacity: 0.8, seed: 9 });
  S.flies.position.set(0, 0.3, 8);
  S.pov = povArms(scene, cam);
  S.update = (t) => { S.dust.userData.update(t, 'dust'); S.flies.userData.update(t * 2, 'dust'); };
  S.setWindows = (k, t = 0) => S.houseLights.forEach((h, i) => {
    const f = 0.9 + Math.sin(t * 13 + i) * 0.06;
    h.l.intensity = 6 * k * f; h.g.material.opacity = 0.6 * k;
    h.glass.material.color.setHex(k > 0.05 ? 0xffb060 : 0x1a2440); h.glass.material.opacity = 0.7 + 0.25 * k;
  });
  return S;
}
