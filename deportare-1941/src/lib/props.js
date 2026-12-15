// Props and buildings for the sets.
import * as THREE from 'three';
import { toon, mesh, group, G, rng, glow, fx, basic } from './core.js';
import * as T from './textures.js';

const wood = () => toon(0xffffff, { map: T.woodPlanks({ base: [28, 40, 30], planks: 4 }) });
const darkWood = () => toon(0xffffff, { map: T.woodPlanks({ base: [24, 35, 20], planks: 5, seed: 4 }) });

export function table(parent, o = {}) {
  const g = group(parent, o);
  const top = toon(0xffffff, { map: T.tablecloth() });
  mesh(G.box(1.4, 0.06, 0.85), darkWood(), { pos: [0, 0.76, 0], parent: g });
  mesh(G.box(1.46, 0.02, 0.91), top, { pos: [0, 0.8, 0], parent: g });
  // cloth hanging edges
  for (const s of [-1, 1]) mesh(G.box(1.46, 0.16, 0.01), top, { pos: [0, 0.72, s * 0.455], parent: g });
  for (const [x, z] of [[-0.62, -0.36], [0.62, -0.36], [-0.62, 0.36], [0.62, 0.36]]) mesh(G.box(0.07, 0.74, 0.07), darkWood(), { pos: [x, 0.37, z], parent: g });
  mesh(G.box(1.2, 0.05, 0.05), darkWood(), { pos: [0, 0.18, 0], parent: g });
  return g;
}
export function bench(parent, len = 2, o = {}) {
  const g = group(parent, o);
  mesh(G.box(len, 0.06, 0.36), wood(), { pos: [0, 0.45, 0], parent: g });
  for (const x of [-len / 2 + 0.12, len / 2 - 0.12]) mesh(G.box(0.06, 0.45, 0.3), wood(), { pos: [x, 0.22, 0], parent: g });
  if (o.rug !== false) mesh(G.box(len * 0.98, 0.015, 0.4), toon(0xffffff, { map: T.stripedRug({ seed: o.seed || 5 }) }), { pos: [0, 0.485, 0], parent: g });
  return g;
}
export function bread(parent, o = {}) {
  const g = group(parent, o);
  mesh(G.sph(0.13, 18, 12), toon(0xb8762e), { scale: [1, 0.55, 1], parent: g });
  mesh(G.tor(0.09, 0.035, 8, 18), toon(0xc98a3c), { pos: [0, 0.05, 0], rot: [Math.PI / 2, 0, 0], parent: g });
  return g;
}
export function jug(parent, o = {}) {
  const g = group(parent, o);
  const pts = []; const prof = [[0, 0], [0.07, 0], [0.1, 0.05], [0.11, 0.12], [0.08, 0.2], [0.045, 0.25], [0.05, 0.3], [0.055, 0.31]];
  prof.forEach(([r, y]) => pts.push(new THREE.Vector2(r, y)));
  mesh(new THREE.LatheGeometry(pts, 18), toon(o.color || 0xa8552c), { parent: g });
  mesh(G.tor(0.045, 0.012, 6, 12, Math.PI), toon(o.color || 0xa8552c), { pos: [0.09, 0.18, 0], rot: [0, 0, -Math.PI / 2], parent: g });
  mesh(G.tor(0.1, 0.008, 4, 20), toon(0xefe0b0), { pos: [0, 0.12, 0], rot: [Math.PI / 2, 0, 0], parent: g });
  return g;
}
export function pot(parent, o = {}) {
  const g = group(parent, o);
  const pts = [[0, 0], [0.08, 0], [0.12, 0.06], [0.13, 0.12], [0.11, 0.17], [0.12, 0.19]].map(([r, y]) => new THREE.Vector2(r * (o.s || 1), y * (o.s || 1)));
  mesh(new THREE.LatheGeometry(pts, 16), toon(o.color || 0x7a3e22), { parent: g });
  return g;
}
export function kerosene(scene, parent, o = {}) {
  const g = group(parent, o);
  mesh(G.cyl(0.07, 0.09, 0.03, 16), toon(0x7a6a3a), { pos: [0, 0.015, 0], parent: g });
  mesh(G.cyl(0.03, 0.05, 0.08, 12), toon(0x9a8648), { pos: [0, 0.07, 0], parent: g });
  mesh(G.sph(0.08, 16, 12), toon(0x6f8a6a, { transparent: true, opacity: 0.8 }), { pos: [0, 0.16, 0], scale: [1, 0.75, 1], parent: g });
  mesh(G.cyl(0.045, 0.05, 0.03, 12), toon(0xb09a50), { pos: [0, 0.22, 0], parent: g });
  const chim = mesh(G.cyl(0.035, 0.05, 0.2, 14, true), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.35, side: THREE.DoubleSide }), { pos: [0, 0.34, 0], parent: g, cast: false });
  fx(scene, chim);
  const flame = mesh(G.sph(0.022, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }), { pos: [0, 0.27, 0], scale: [0.8, 1.6, 0.8], parent: g, cast: false });
  fx(scene, flame);
  const light = new THREE.PointLight(0xffa64d, 0, 9, 1.5); light.position.set(0, 0.3, 0); light.castShadow = !!o.shadow;
  if (o.shadow) { light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -0.004; light.shadow.radius = 4; }
  g.add(light);
  const gl = glow(scene, g, 0xffa040, 0.9, 0.9); gl.position.y = 0.28;
  g.userData = { light, flame, glow: gl, chim, set(on, t = 0, k = 1) {
    const fl = 0.9 + Math.sin(t * 23) * 0.05 + Math.sin(t * 7.3) * 0.05;
    light.intensity = on * k * 7 * fl; flame.visible = on > 0.02; gl.visible = on > 0.02; gl.material.opacity = on * 0.85; flame.scale.set(0.8, 1.6 * fl, 0.8);
  } };
  g.userData.set(0);
  return g;
}
export function candle(scene, parent, o = {}) {
  const g = group(parent, o);
  mesh(G.cyl(0.025, 0.025, 0.22, 12), toon(0xf2e6c4), { pos: [0, 0.11, 0], parent: g });
  const flame = mesh(G.sph(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a }), { pos: [0, 0.25, 0], scale: [0.8, 1.8, 0.8], parent: g, cast: false });
  fx(scene, flame);
  const gl = glow(scene, g, 0xffa040, 0.6); gl.position.y = 0.25;
  const light = new THREE.PointLight(0xffa64d, 3, 5, 1.6); light.position.y = 0.3; g.add(light);
  g.userData = { flame, light, gl };
  return g;
}

export function iconCorner(scene, parent, o = {}) {
  const g = group(parent, o);
  mesh(G.box(0.42, 0.52, 0.03), toon(0xffffff, { map: T.iconPainting() }), { pos: [0, 0, 0], parent: g });
  mesh(G.box(0.48, 0.58, 0.02), toon(0x4a2f14), { pos: [0, 0, -0.012], parent: g });
  // towel draped (prosop)
  const tm = toon(0xffffff, { map: T.towel({}), side: THREE.DoubleSide });
  mesh(G.box(0.8, 0.06, 0.04), tm, { pos: [0, 0.33, 0.04], parent: g });
  for (const s of [-1, 1]) {
    const p = mesh(G.box(0.16, 0.75, 0.01), tm, { pos: [s * 0.36, -0.06, 0.05], rot: [0, 0, s * 0.05], parent: g });
  }
  // candela (vigil lamp)
  const cand = group(g, { pos: [0, -0.42, 0.18] });
  mesh(G.sph(0.045, 14, 10), new THREE.MeshToonMaterial({ color: 0xb01818, emissive: 0x7a0a0a, transparent: true, opacity: 0.9 }), { parent: cand, cast: false });
  for (const a of [0, 2.1, 4.2]) mesh(G.cyl(0.002, 0.002, 0.3, 4), toon(0x9a8648), { pos: [Math.cos(a) * 0.03, 0.17, Math.sin(a) * 0.03], parent: cand, cast: false });
  const l = new THREE.PointLight(0xff4a2a, 1.2, 2.2, 1.8); cand.add(l);
  glow(scene, cand, 0xff3020, 0.35, 0.8);
  // dried basil / flowers behind icon
  for (let i = 0; i < 5; i++) mesh(G.cyl(0.006, 0.006, 0.3, 4), toon(0x5a6a2a), { pos: [0.18 + i * 0.015, 0.4, -0.02], rot: [0, 0, -0.4 + i * 0.12], parent: g });
  return g;
}

export function wallClock(parent, o = {}) {
  const g = group(parent, o);
  mesh(G.box(0.3, 0.62, 0.1), darkWood(), { parent: g });
  mesh(G.cyl(0.11, 0.11, 0.02, 24), toon(0xffffff, { map: T.clockFace() }), { pos: [0, 0.14, 0.055], rot: [Math.PI / 2, 0, 0], parent: g });
  const hands = group(g, { pos: [0, 0.14, 0.07] });
  const hh = mesh(G.box(0.01, 0.06, 0.004), toon(0x111111), { pos: [0, 0.03, 0], parent: hands });
  const mh = group(hands); mesh(G.box(0.007, 0.09, 0.004), toon(0x111111), { pos: [0, 0.045, 0], parent: mh });
  hh.parent.rotation.z = 0;
  const pend = group(g, { pos: [0, -0.02, 0.06] });
  mesh(G.cyl(0.003, 0.003, 0.22, 4), toon(0xb09a50), { pos: [0, -0.11, 0], parent: pend });
  mesh(G.cyl(0.035, 0.035, 0.01, 16), toon(0xd9b45a), { pos: [0, -0.23, 0], rot: [Math.PI / 2, 0, 0], parent: pend });
  // time 2:30
  mh.rotation.z = -Math.PI; hands.children[0].rotation.z = -Math.PI * 0.42;
  g.userData = { pend };
  return g;
}
export function shelfPlates(parent, o = {}) {
  const g = group(parent, o);
  mesh(G.box(1.1, 0.04, 0.18), darkWood(), { pos: [0, 0, 0], parent: g });
  mesh(G.box(1.1, 0.04, 0.18), darkWood(), { pos: [0, 0.32, 0], parent: g });
  mesh(G.box(1.14, 0.08, 0.04), darkWood(), { pos: [0, 0.48, -0.06], parent: g });
  const pals = [['#2c5c9a', '#b52a1e'], ['#2e6a2a', '#d9a441'], ['#b52a1e', '#2c5c9a'], ['#6a3a1a', '#2e6a2a']];
  for (let i = 0; i < 4; i++) {
    const [rim, motif] = pals[i];
    mesh(G.cyl(0.12, 0.12, 0.015, 24), toon(0xffffff, { map: T.plate({ seed: 70 + i, rim, motif }) }), { pos: [-0.39 + i * 0.26, 0.15, -0.03], rot: [Math.PI / 2 - 0.15, 0, 0], parent: g });
  }
  jug(g, { pos: [-0.35, 0.34, 0], scale: 0.7 });
  pot(g, { pos: [0.0, 0.34, 0], s: 0.9, color: 0x5a3a2a });
  jug(g, { pos: [0.35, 0.34, 0], scale: 0.6, color: 0x7a3e22 });
  // spoons hanging
  for (let i = 0; i < 4; i++) { const sp = group(g, { pos: [-0.3 + i * 0.2, -0.04, 0.06] }); mesh(G.box(0.02, 0.2, 0.01), wood(), { pos: [0, -0.1, 0], parent: sp }); mesh(G.sph(0.03, 8, 6), wood(), { pos: [0, -0.21, 0], scale: [1, 1.3, 0.4], parent: sp }); }
  return g;
}
export function chest(parent, o = {}) {
  const g = group(parent, o);
  const m = toon(0xffffff, { map: T.scoarta({ seed: 91, bg: '#2a4a6a', pal: ['#d9a441', '#b3261e', '#3d7a3a', '#efe4cf', '#7a2a5a', '#2f5d8a'] }) });
  mesh(G.box(1.0, 0.5, 0.5), darkWood(), { pos: [0, 0.25, 0], parent: g });
  mesh(G.box(0.9, 0.36, 0.01), m, { pos: [0, 0.27, 0.255], parent: g });
  mesh(G.box(1.04, 0.06, 0.54), darkWood(), { pos: [0, 0.52, 0], parent: g });
  // folded textiles on top
  for (let i = 0; i < 3; i++) mesh(G.box(0.7 - i * 0.05, 0.06, 0.4), toon(0xffffff, { map: T.stripedRug({ seed: 80 + i }) }), { pos: [0, 0.58 + i * 0.06, 0], rot: [0, i * 0.05, 0], parent: g });
  return g;
}
export function spinningWheel(parent, o = {}) {
  const g = group(parent, o);
  const w = wood();
  mesh(G.box(0.8, 0.06, 0.2), w, { pos: [0, 0.3, 0], rot: [0, 0, 0.1], parent: g });
  for (const [x, z] of [[-0.35, 0.08], [-0.35, -0.08], [0.35, 0]]) mesh(G.cyl(0.02, 0.02, 0.32, 6), w, { pos: [x, 0.15, z], parent: g });
  const wh = group(g, { pos: [-0.15, 0.68, 0] });
  mesh(G.tor(0.3, 0.025, 6, 28), w, { parent: wh });
  for (let i = 0; i < 8; i++) mesh(G.cyl(0.008, 0.008, 0.6, 4), w, { rot: [0, 0, i * Math.PI / 8], parent: wh });
  for (const z of [-0.06, 0.06]) mesh(G.cyl(0.02, 0.02, 0.45, 6), w, { pos: [-0.15, 0.48, z], parent: g });
  mesh(G.cyl(0.02, 0.02, 0.5, 6), w, { pos: [0.3, 0.55, 0], rot: [0, 0, -0.3], parent: g });
  mesh(G.cyl(0.05, 0.03, 0.18, 10), toon(0xe9e0cc), { pos: [0.38, 0.82, 0], rot: [0, 0, -0.3], parent: g });
  g.userData.wheel = wh;
  return g;
}
export function bedWithPillows(parent, o = {}) {
  const g = group(parent, o);
  const dw = darkWood();
  mesh(G.box(1.9, 0.4, 1.0), dw, { pos: [0, 0.2, 0], parent: g });
  mesh(G.box(1.85, 0.16, 0.95), toon(0xffffff, { map: T.stripedRug({ seed: o.seed || 33, cols: ['#8a2a2a', '#efe4cf', '#2c4e7a', '#d8b25a'] }) }), { pos: [0, 0.48, 0], parent: g });
  mesh(G.box(0.08, 0.9, 1.0), dw, { pos: [-0.95, 0.45, 0], parent: g });
  mesh(G.box(0.08, 0.7, 1.0), dw, { pos: [0.95, 0.35, 0], parent: g });
  // stacked pillows with embroidered ends (traditional)
  const pm = toon(0xffffff, { map: T.embroideredCloth({ seed: 95, bands: [0.08, 0.9] }) });
  if (o.stack !== false) for (let i = 0; i < 4; i++) mesh(G.box(0.62 - i * 0.04, 0.17, 0.8 - i * 0.05), pm, { pos: [-0.5, 0.65 + i * 0.16, 0], rot: [0, 0, 0.04 * (i % 2 ? 1 : -1)], parent: g });
  // blanket (plapumă)
  const bl = mesh(G.box(1.2, 0.1, 0.98), toon(0xffffff, { map: T.floralScarf({ base: '#6b1f24', flower: '#e5b84a', leaf: '#4e7a3e', seed: 66 }) }), { pos: [0.3, 0.6, 0], parent: g });
  g.userData.blanket = bl;
  return g;
}
export function stove(scene, parent, o = {}) {
  // whitewashed clay stove (sobă/cuptor) with bench top
  const g = group(parent, o);
  const pl = toon(0xffffff, { map: T.plaster({ base: '#efe9de', seed: 41, stains: true }) });
  mesh(G.box(1.5, 1.0, 1.2), pl, { pos: [0, 0.5, 0], parent: g });
  mesh(G.box(0.8, 1.2, 0.7), pl, { pos: [0.35, 1.6, -0.25], parent: g });
  mesh(G.box(0.4, 1.5, 0.4), pl, { pos: [0.55, 2.8, -0.35], parent: g });
  // blue trim
  mesh(G.box(1.52, 0.06, 1.22), toon(0x3d6ea8), { pos: [0, 1.0, 0], parent: g });
  mesh(G.box(1.52, 0.08, 1.22), toon(0x3d6ea8), { pos: [0, 0.04, 0], parent: g });
  // oven mouth
  mesh(G.box(0.45, 0.35, 0.05), toon(0x1a1210), { pos: [-0.3, 0.45, 0.6], parent: g });
  const ember = new THREE.PointLight(0xff5a1a, 0.6, 2.5, 2); ember.position.set(-0.3, 0.45, 0.8); g.add(ember);
  glow(scene, group(g, { pos: [-0.3, 0.42, 0.66] }), 0xff4010, 0.5, 0.5);
  // rug on top bench
  mesh(G.box(1.3, 0.04, 1.0), toon(0xffffff, { map: T.stripedRug({ seed: 12 }) }), { pos: [-0.05, 1.05, 0.05], parent: g });
  // pots and cast iron
  pot(g, { pos: [0.4, 1.07, 0.35], color: 0x2a2626, s: 1.2 });
  pot(g, { pos: [-0.5, 1.07, 0.3], color: 0x8a4a28, s: 0.9 });
  // painted flowers on stove side
  for (let i = 0; i < 3; i++) mesh(G.sph(0.04, 8, 6), toon(0xc0392b), { pos: [-0.5 + i * 0.4, 0.78, 0.6], scale: [1, 1, 0.2], parent: g, cast: false });
  return g;
}
export function windowFrame(scene, parent, o = {}) {
  const g = group(parent, o);
  const bl = toon(o.color || 0x3d6ea8);
  const w = o.w || 0.75, h = o.h || 0.85;
  mesh(G.box(w + 0.12, 0.08, 0.32), bl, { pos: [0, -h / 2, 0.1], parent: g });
  mesh(G.box(w + 0.12, 0.08, 0.14), bl, { pos: [0, h / 2, 0], parent: g });
  for (const s of [-1, 1]) mesh(G.box(0.08, h, 0.14), bl, { pos: [s * w / 2, 0, 0], parent: g });
  mesh(G.box(0.04, h, 0.06), bl, { pos: [0, 0, 0], parent: g });
  mesh(G.box(w, 0.04, 0.06), bl, { pos: [0, 0.05, 0], parent: g });
  const glass = mesh(G.plane(w, h), new THREE.MeshBasicMaterial({ color: o.glass || 0x1a2a4a, transparent: true, opacity: o.opacity || 0.55 }), { pos: [0, 0, -0.02], parent: g, cast: false, receive: false });
  fx(scene, glass);
  // embroidered curtain halves
  if (o.curtain !== false) {
    const cm = toon(0xffffff, { map: T.embroideredCloth({ seed: 96, bands: [0.85] }), side: THREE.DoubleSide, transparent: true, opacity: 0.95 });
    for (const s of [-1, 1]) mesh(G.box(w * 0.28, h * 0.95, 0.01), cm, { pos: [s * w * 0.38, 0.02, 0.09], parent: g, cast: false });
    mesh(G.box(w + 0.1, 0.16, 0.01), cm, { pos: [0, h / 2 - 0.08, 0.1], parent: g, cast: false });
  }
  // geranium pots
  if (o.flowers !== false) for (const s of [-0.22, 0.2]) {
    const fp = group(g, { pos: [s, -h / 2 + 0.05, 0.14] });
    pot(fp, { color: 0xa8552c, s: 0.6 });
    for (let i = 0; i < 6; i++) mesh(G.sph(0.045, 8, 6), toon(0x3e6e2e), { pos: [Math.cos(i) * 0.06, 0.14 + (i % 3) * 0.03, Math.sin(i) * 0.06], parent: fp });
    for (let i = 0; i < 3; i++) mesh(G.sph(0.03, 8, 6), toon(0xd8282a), { pos: [Math.cos(i * 2) * 0.04, 0.22 + i * 0.02, Math.sin(i * 2) * 0.04], parent: fp });
  }
  g.userData.glass = glass;
  return g;
}
export function door(parent, o = {}) {
  const g = group(parent, o);
  const frame = toon(0x3a2a1a);
  const w = o.w || 0.95, h = o.h || 1.95;
  mesh(G.box(0.12, h + 0.1, 0.2), frame, { pos: [-w / 2 - 0.06, h / 2, 0], parent: g });
  mesh(G.box(0.12, h + 0.1, 0.2), frame, { pos: [w / 2 + 0.06, h / 2, 0], parent: g });
  mesh(G.box(w + 0.36, 0.14, 0.22), frame, { pos: [0, h + 0.06, 0], parent: g });
  const hinge = group(g, { pos: [-w / 2, 0, 0] });
  const leaf = group(hinge, { pos: [w / 2, h / 2, 0] });
  mesh(G.box(w, h, 0.07), toon(0xffffff, { map: T.woodPlanks({ base: [26, 38, 26], planks: 5, seed: 8 }) }), { parent: leaf });
  for (const y of [-0.6, 0, 0.6]) mesh(G.box(w * 0.95, 0.1, 0.03), darkWood(), { pos: [0, y, 0.05], parent: leaf });
  mesh(G.box(0.9, 0.1, 0.03), darkWood(), { pos: [0, 0, 0.065], rot: [0, 0, 0.9], parent: leaf });
  // iron latch
  mesh(G.box(0.18, 0.04, 0.04), toon(0x222222), { pos: [w * 0.38, 0.05, 0.08], parent: leaf });
  mesh(G.tor(0.04, 0.01, 6, 12), toon(0x222222), { pos: [w * 0.36, -0.05, 0.08], parent: leaf });
  for (const y of [-0.75, 0.75]) mesh(G.box(0.32, 0.04, 0.02), toon(0x222222), { pos: [-w * 0.33, y, 0.08], parent: leaf });
  g.userData = { hinge, leaf };
  return g;
}
export function framedPhoto(parent, o = {}) {
  const g = group(parent, o);
  mesh(G.box(0.3, 0.38, 0.03), toon(0x3a2412), { parent: g });
  mesh(G.box(0.24, 0.31, 0.01), toon(0xffffff, { map: T.sepiaPhoto({ seed: o.seed || 10, people: o.people || 3 }) }), { pos: [0, 0, 0.02], parent: g });
  return g;
}
export function hangingGarlic(parent, o = {}) {
  const g = group(parent, o);
  mesh(G.cyl(0.006, 0.006, 0.6, 4), toon(0x9a8a5a), { pos: [0, -0.3, 0], parent: g });
  for (let i = 0; i < 9; i++) mesh(G.sph(0.045, 10, 8), toon(i % 2 ? 0xefe6d0 : 0xe6d6c0), { pos: [(i % 2 ? 0.035 : -0.035), -0.1 - i * 0.055, 0.02], scale: [1, 0.85, 1], parent: g });
  return g;
}
export function hangingCorn(parent, o = {}) {
  const g = group(parent, o);
  for (let i = 0; i < 5; i++) {
    const c = group(g, { pos: [(i - 2) * 0.06, -0.1, 0], rot: [0, 0, (i - 2) * 0.08] });
    mesh(G.cap(0.035, 0.16, 4, 8), toon(0xe0a52a), { pos: [0, -0.12, 0], parent: c });
    mesh(G.cone(0.04, 0.12, 6), toon(0xd8c79a), { pos: [0, 0.02, 0], rot: [Math.PI, 0, 0], parent: c });
  }
  return g;
}
export function herbs(parent, o = {}) {
  const g = group(parent, o);
  for (let i = 0; i < 4; i++) {
    const b = group(g, { pos: [i * 0.15, 0, 0] });
    mesh(G.cyl(0.004, 0.004, 0.15, 3), toon(0x8a7a4a), { pos: [0, -0.07, 0], parent: b });
    mesh(G.cone(0.06, 0.25, 7), toon([0x6a7a3a, 0x8a6a8a, 0x7a8a4a, 0x9a8a3a][i]), { pos: [0, -0.25, 0], rot: [Math.PI, 0, 0], parent: b });
  }
  return g;
}
export function loom(parent, o = {}) {
  const g = group(parent, o);
  const w = darkWood();
  for (const x of [-0.6, 0.6]) for (const z of [-0.4, 0.4]) mesh(G.box(0.07, 1.4, 0.07), w, { pos: [x, 0.7, z], parent: g });
  for (const y of [0.3, 1.38]) for (const z of [-0.4, 0.4]) mesh(G.box(1.27, 0.07, 0.07), w, { pos: [0, y, z], parent: g });
  mesh(G.cyl(0.06, 0.06, 1.2, 10), w, { pos: [0, 0.8, 0.4], rot: [0, 0, Math.PI / 2], parent: g });
  mesh(G.box(1.1, 0.7, 0.01), toon(0xffffff, { map: T.scoarta({ seed: 99, bg: '#3a1416' }) }), { pos: [0, 0.95, 0.0], rot: [-0.5, 0, 0], parent: g });
  return g;
}
export function ragDoll(parent, o = {}) {
  const g = group(parent, o);
  const skin = toon(0xf2e2c8);
  mesh(G.sph(0.055, 14, 10), skin, { pos: [0, 0.2, 0], parent: g });
  mesh(G.cone(0.07, 0.2, 12), toon(0xffffff, { map: T.embroideredCloth({ seed: 120, base: '#efe6d2', thread: ['#b11f1f', '#1d1716'], bands: [0.3, 0.7] }) }), { pos: [0, 0.07, 0], parent: g });
  const sc = new THREE.SphereGeometry(0.062, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6);
  mesh(sc, toon(0xb52a2a), { pos: [0, 0.205, -0.005], rot: [-0.4, 0, 0], parent: g });
  for (const s of [-1, 1]) {
    mesh(G.cap(0.014, 0.06, 3, 6), skin, { pos: [s * 0.06, 0.11, 0], rot: [0, 0, s * 0.6], parent: g });
    mesh(G.cap(0.014, 0.04, 3, 6), skin, { pos: [s * 0.025, -0.05, 0], parent: g });
  }
  for (const s of [-1, 1]) mesh(G.sph(0.008, 6, 4), toon(0x222222), { pos: [s * 0.02, 0.21, 0.05], parent: g, cast: false });
  mesh(G.box(0.02, 0.004, 0.004), toon(0xb52a2a), { pos: [0, 0.185, 0.053], parent: g, cast: false });
  return g;
}

// ---------- exterior ----------
export function house(scene, parent, o = {}) {
  const g = group(parent, o);
  const W = o.w || 7, D = o.d || 4.6, Hh = 2.5;
  const wall = toon(0xffffff, { map: T.rep(T.plaster({ base: o.wallColor || '#ece6da', seed: 42, blue: 0.12 }), 2, 1) });
  mesh(G.box(W, Hh, D), wall, { pos: [0, Hh / 2, 0], parent: g });
  // porch (prispă)
  mesh(G.box(W + 0.2, 0.3, 1.3), toon(0x8a6a4a), { pos: [0, 0.15, D / 2 + 0.65], parent: g });
  mesh(G.box(W + 0.2, 0.04, 1.32), toon(0x3d6ea8), { pos: [0, 0.31, D / 2 + 0.65], parent: g });
  const nPosts = 5;
  for (let i = 0; i < nPosts; i++) {
    const x = -W / 2 + 0.2 + i * (W - 0.4) / (nPosts - 1);
    const post = group(g, { pos: [x, 0.3, D / 2 + 1.2] });
    mesh(G.box(0.14, 2.1, 0.14), toon(0x6a4a2a), { pos: [0, 1.05, 0], parent: post });
    // carved brackets
    mesh(G.box(0.08, 0.5, 0.08), toon(0x6a4a2a), { pos: [0.15, 1.85, 0], rot: [0, 0, -0.7], parent: post });
    mesh(G.box(0.08, 0.5, 0.08), toon(0x6a4a2a), { pos: [-0.15, 1.85, 0], rot: [0, 0, 0.7], parent: post });
    for (let k = 0; k < 4; k++) mesh(G.tor(0.05, 0.015, 6, 10), toon(0x3d6ea8), { pos: [0, 0.4 + k * 0.4, 0.07], parent: post, cast: false });
  }
  mesh(G.box(W + 0.3, 0.12, 0.16), toon(0x6a4a2a), { pos: [0, 2.45, D / 2 + 1.2], parent: g });
  // roof (thatch) — 4-sided hipped roof
  const roofMat = toon(0xffffff, { map: T.rep(T.thatch({ seed: o.seed || 3 }), 3, 1.5), side: THREE.DoubleSide });
  const roof = new THREE.ConeGeometry(1, 1, 4, 1, false);
  roof.rotateY(Math.PI / 4);
  mesh(roof, roofMat, { pos: [0, Hh + 1.1, 0.35], scale: [(W + 1.4) * 0.72, 2.3, (D + 3.0) * 0.72], parent: g });
  // chimney
  mesh(G.box(0.45, 1.2, 0.45), toon(0xffffff, { map: T.bricks({}) }), { pos: [W * 0.25, Hh + 1.9, -0.3], parent: g });
  // windows (front)
  const wins = [];
  for (const x of o.windows || [-W * 0.3, W * 0.3]) {
    const wf = windowFrame(scene, g, { pos: [x, 1.45, D / 2 + 0.02], w: 0.8, h: 0.9, glass: o.lit ? 0xffb35a : 0x1a2440, opacity: o.lit ? 0.9 : 0.7, curtain: false, flowers: false });
    // shutters
    for (const s of [-1, 1]) mesh(G.box(0.42, 0.95, 0.04), toon(0x3d6ea8), { pos: [x + s * 0.65, 1.45, D / 2 + 0.05], parent: g });
    // painted ornaments around window
    for (let k = 0; k < 5; k++) mesh(G.sph(0.045, 8, 6), toon(0x3d6ea8), { pos: [x - 0.4 + k * 0.2, 2.05, D / 2 + 0.02], scale: [1, 1, 0.3], parent: g, cast: false });
    wins.push(wf);
    if (o.lit) { if (o.lights !== false) { const l = new THREE.PointLight(0xffa04a, 3, 6, 1.8); l.position.set(x, 1.4, D / 2 + 0.8); g.add(l); } glow(scene, group(g, { pos: [x, 1.45, D / 2 + 0.1] }), 0xffa04a, 2.2, 0.55); }
  }
  // door
  const d = door(g, { pos: [o.doorX || 0, 0.3, D / 2 + 0.02], w: 0.9, h: 1.85 });
  g.userData = { windows: wins, door: d };
  return g;
}
export function wattleFence(parent, len, o = {}) {
  const g = group(parent, o);
  const posts = Math.ceil(len / 0.5);
  const pm = toon(0x5a3e26);
  for (let i = 0; i <= posts; i++) mesh(G.cyl(0.035, 0.04, 1.25, 6), pm, { pos: [-len / 2 + i * len / posts, 0.62, 0], parent: g });
  const wm = toon(0x7a5a3a);
  for (let k = 0; k < 7; k++) {
    const b = mesh(G.box(len, 0.06, 0.05), k % 2 ? wm : toon(0x6a4c30), { pos: [0, 0.25 + k * 0.13, (k % 2 ? 0.03 : -0.03)], parent: g });
  }
  return g;
}
export function gate(parent, o = {}) {
  const g = group(parent, o);
  const w = toon(0x5a3a22), b = toon(0x3d6ea8);
  for (const x of [-1.6, 1.6]) mesh(G.box(0.22, 2.4, 0.22), w, { pos: [x, 1.2, 0], parent: g });
  mesh(G.box(3.6, 0.15, 0.3), w, { pos: [0, 2.45, 0], parent: g });
  const r = new THREE.ConeGeometry(1, 1, 4); r.rotateY(Math.PI / 4);
  mesh(r, toon(0xffffff, { map: T.woodPlanks({ base: [20, 25, 25], planks: 8, vertical: true, seed: 12 }) }), { pos: [0, 2.85, 0], scale: [2.8, 0.7, 0.6], parent: g });
  g.userData.leaves = [];
  for (const s of [-1, 1]) {
    const pv = group(g, { pos: [s * 1.53, 0.95, 0] });
    mesh(G.box(1.5, 1.6, 0.06), toon(0xffffff, { map: T.woodPlanks({ base: [26, 35, 30], planks: 6, seed: 13 }) }), { pos: [-s * 0.75, 0, 0], parent: pv });
    for (let k = 0; k < 3; k++) mesh(G.sph(0.06, 8, 6), b, { pos: [-s * (0.38 + k * 0.35), 0.65, 0.05], scale: [1, 1, 0.3], parent: pv, cast: false });
    g.userData.leaves.push({ pv, s });
  }
  g.userData.open = (k) => g.userData.leaves.forEach(({ pv, s }) => (pv.rotation.y = -s * k * 1.4));
  // sun rosette carving
  mesh(G.cyl(0.25, 0.25, 0.04, 16), b, { pos: [0, 2.2, 0.16], rot: [Math.PI / 2, 0, 0], parent: g, cast: false });
  mesh(G.cyl(0.12, 0.12, 0.05, 16), toon(0xe0b13c), { pos: [0, 2.2, 0.18], rot: [Math.PI / 2, 0, 0], parent: g, cast: false });
  return g;
}
export function sweepWell(parent, o = {}) {
  // fântână cu cumpănă
  const g = group(parent, o);
  const w = toon(0xffffff, { map: T.woodPlanks({ base: [28, 30, 30], planks: 6, seed: 15 }) });
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    mesh(G.box(0.75, 0.8, 0.08), w, { pos: [Math.cos(a) * 0.6, 0.4, Math.sin(a) * 0.6], rot: [0, -a + Math.PI / 2, 0], parent: g });
  }
  mesh(G.cyl(0.55, 0.55, 0.05, 6), toon(0x0d1420), { pos: [0, 0.6, 0], parent: g, cast: false });
  const pm = toon(0x4a3420);
  const post = group(g, { pos: [-1.6, 0, 0] });
  mesh(G.cyl(0.1, 0.13, 3.2, 8), pm, { pos: [0, 1.6, 0], parent: post });
  for (const s of [-1, 1]) mesh(G.cyl(0.05, 0.07, 0.6, 6), pm, { pos: [s * 0.1, 3.4, 0], rot: [0, 0, s * 0.3], parent: post });
  const beamG = group(post, { pos: [0, 3.3, 0], rot: [0, 0, -0.55] });
  mesh(G.cyl(0.05, 0.08, 6.5, 8), pm, { pos: [0.6, 0, 0], rot: [0, 0, Math.PI / 2], parent: beamG });
  mesh(G.box(0.4, 0.35, 0.3), toon(0x6a6460), { pos: [-2.5, -0.1, 0], parent: beamG });
  // pole and bucket
  const tip = group(beamG, { pos: [3.8, 0, 0] });
  const pole = group(tip, { rot: [0, 0, 0.55] });
  mesh(G.cyl(0.025, 0.025, 2.6, 6), pm, { pos: [0, -1.3, 0], parent: pole });
  mesh(G.cyl(0.15, 0.12, 0.28, 12), toon(0x3a3a3a), { pos: [0, -2.7, 0], parent: pole });
  return g;
}
export function tree(parent, o = {}) {
  const g = group(parent, o);
  const r = rng(o.seed || 1);
  const h = o.h || 4 + r() * 2;
  const kind = o.kind || 'round';
  const bark = toon(0xffffff, { map: T.barkTex({ seed: (o.seed || 1) % 5 }) });
  mesh(G.cyl(0.12, 0.22, h * 0.55, 8), bark, { pos: [0, h * 0.27, 0], parent: g });
  const leaf = [toon(o.leaf || 0x2f4a26), toon(o.leaf2 || 0x3c5a2c), toon(o.leaf3 || 0x24391f)];
  if (kind === 'poplar') {
    for (let i = 0; i < 6; i++) mesh(G.ico(0.7 - i * 0.07, 1), leaf[i % 3], { pos: [(r() - 0.5) * 0.2, h * 0.45 + i * 0.75, (r() - 0.5) * 0.2], scale: [0.8, 1.4, 0.8], parent: g });
  } else if (kind === 'pine') {
    for (let i = 0; i < 5; i++) mesh(G.cone(1.6 - i * 0.28, 1.6, 9), leaf[i % 3], { pos: [0, h * 0.35 + i * 0.85, 0], parent: g });
    if (o.snow) for (let i = 0; i < 5; i++) mesh(G.cone(1.35 - i * 0.28, 0.5, 9), toon(0xf0f4fa), { pos: [0, h * 0.35 + i * 0.85 + 0.55, 0], parent: g });
  } else {
    for (let i = 0; i < 9; i++) mesh(G.ico(0.9 + r() * 0.7, 1), leaf[i % 3], { pos: [(r() - 0.5) * 2.4, h * 0.6 + r() * h * 0.45, (r() - 0.5) * 2.4], parent: g });
  }
  return g;
}
export function haystack(parent, o = {}) {
  const g = group(parent, o);
  const m = toon(0xffffff, { map: T.thatch({ seed: 9 }) });
  mesh(G.cyl(1.0, 1.3, 1.4, 14), m, { pos: [0, 0.7, 0], parent: g });
  mesh(G.cone(1.05, 1.8, 14), m, { pos: [0, 2.3, 0], parent: g });
  mesh(G.cyl(0.04, 0.04, 1.2, 5), toon(0x4a3420), { pos: [0, 3.4, 0], parent: g });
  return g;
}
export function cart(parent, o = {}) {
  const g = group(parent, o);
  const w = toon(0xffffff, { map: T.woodPlanks({ base: [26, 30, 32], planks: 6, seed: 16, vertical: false }) });
  mesh(G.box(2.4, 0.1, 1.1), w, { pos: [0, 0.75, 0], parent: g });
  for (const s of [-1, 1]) mesh(G.box(2.4, 0.4, 0.06), w, { pos: [0, 1.0, s * 0.55], rot: [s * 0.25, 0, 0], parent: g });
  for (const x of [-0.8, 0.8]) for (const s of [-1, 1]) {
    const wh = group(g, { pos: [x, 0.5, s * 0.65], rot: [Math.PI / 2, 0, 0] });
    mesh(G.tor(0.45, 0.05, 6, 20), toon(0x3a2a1a), { rot: [Math.PI / 2, 0, 0], parent: wh });
    for (let k = 0; k < 6; k++) mesh(G.cyl(0.02, 0.02, 0.9, 4), toon(0x4a3420), { rot: [0, 0, k * Math.PI / 6], parent: group(wh, { rot: [Math.PI / 2, 0, 0] }) });
  }
  mesh(G.cyl(0.04, 0.04, 2.2, 5), toon(0x4a3420), { pos: [1.9, 0.65, 0], rot: [0, 0, Math.PI / 2 - 0.15], parent: g });
  return g;
}
export function sunflowers(parent, n, o = {}) {
  const g = group(parent, o);
  const r = rng(o.seed || 5);
  for (let i = 0; i < n; i++) {
    const f = group(g, { pos: [(r() - 0.5) * (o.spread || 3), 0, (r() - 0.5) * 0.6] });
    const h = 1.4 + r() * 0.6;
    mesh(G.cyl(0.025, 0.035, h, 5), toon(0x4f6a2a), { pos: [0, h / 2, 0], parent: f });
    for (let k = 0; k < 3; k++) mesh(G.sph(0.14, 8, 6), toon(0x3e6a2a), { pos: [0.1 * (k % 2 ? 1 : -1), h * (0.4 + k * 0.15), 0], scale: [1, 0.3, 0.7], parent: f });
    const head = group(f, { pos: [0, h, 0.05], rot: [0.3 + r() * 0.5, (r() - 0.5), 0] });
    mesh(G.cyl(0.2, 0.2, 0.04, 14), toon(0xd9a020), { rot: [Math.PI / 2, 0, 0], parent: head });
    mesh(G.cyl(0.11, 0.11, 0.06, 12), toon(0x3a2412), { pos: [0, 0, 0.02], rot: [Math.PI / 2, 0, 0], parent: head });
  }
  return g;
}
export function church(parent, o = {}) {
  const g = group(parent, o);
  const wall = toon(0xe9e2d4);
  mesh(G.box(5, 4, 9), wall, { pos: [0, 2, 0], parent: g });
  mesh(G.box(3, 7, 3), wall, { pos: [0, 3.5, 5.5], parent: g });
  mesh(G.sph(1.4, 16, 10), toon(0x3d6a5a), { pos: [0, 7.8, 5.5], scale: [1, 1.3, 1], parent: g });
  mesh(G.box(0.12, 1.4, 0.12), toon(0xd9b04a), { pos: [0, 10.0, 5.5], parent: g });
  mesh(G.box(0.7, 0.12, 0.12), toon(0xd9b04a), { pos: [0, 10.2, 5.5], parent: g });
  const roof = new THREE.ConeGeometry(1, 1, 4); roof.rotateY(Math.PI / 4);
  mesh(roof, toon(0x3d6a5a), { pos: [0, 5, 0], scale: [4.2, 2, 7.5], parent: g });
  mesh(G.sph(1.0, 14, 8), toon(0x3d6a5a), { pos: [0, 6.6, -1.5], scale: [1, 1.3, 1], parent: g });
  return g;
}

export function truck(scene, parent, o = {}) {
  // GAZ-AA style truck ("polutorka")
  const g = group(parent, o);
  const body = toon(0x4d5a3a), dark = toon(0x1d1f1a), metal = toon(0x2a2a2a);
  // chassis
  mesh(G.box(1.2, 0.18, 5.2), dark, { pos: [0, 0.65, -0.3], parent: g });
  // hood
  mesh(G.box(0.95, 0.7, 1.4), body, { pos: [0, 1.15, 1.75], parent: g });
  mesh(G.box(0.9, 0.75, 0.08), toon(0x2a2a26), { pos: [0, 1.15, 2.47], parent: g });
  for (let i = 0; i < 6; i++) mesh(G.box(0.8, 0.03, 0.02), metal, { pos: [0, 0.88 + i * 0.1, 2.52], parent: g, cast: false });
  // fenders
  for (const s of [-1, 1]) {
    mesh(G.cyl(0.55, 0.55, 0.32, 16, false), body, { pos: [s * 0.78, 0.68, 1.75], rot: [0, 0, Math.PI / 2], scale: [1, 1, 1], parent: g });
  }
  // cab
  mesh(G.box(1.5, 1.2, 1.2), body, { pos: [0, 1.6, 0.5], parent: g });
  mesh(G.box(1.56, 0.08, 1.3), body, { pos: [0, 2.22, 0.5], parent: g });
  mesh(G.plane(1.3, 0.5), new THREE.MeshBasicMaterial({ color: 0x223038 }), { pos: [0, 1.85, 1.105], parent: g, cast: false });
  for (const s of [-1, 1]) mesh(G.plane(0.7, 0.45), new THREE.MeshBasicMaterial({ color: 0x223038 }), { pos: [s * 0.755, 1.85, 0.55], rot: [0, s * Math.PI / 2, 0], parent: g, cast: false });
  // white star / number
  for (const s of [-1, 1]) mesh(G.box(0.02, 0.22, 0.22), toon(0xd8d4c8), { pos: [s * 0.76, 1.35, 0.4], rot: [Math.PI / 4, 0, 0], parent: g, cast: false });
  // flatbed with boards
  const bed = toon(0xffffff, { map: T.woodPlanks({ base: [35, 18, 30], planks: 6, vertical: false, seed: 21 }) });
  mesh(G.box(2.0, 0.1, 3.0), bed, { pos: [0, 1.0, -1.6], parent: g });
  for (const s of [-1, 1]) mesh(G.box(0.06, 0.55, 3.0), bed, { pos: [s * 1.0, 1.32, -1.6], parent: g });
  mesh(G.box(2.0, 0.55, 0.06), bed, { pos: [0, 1.32, -3.1], parent: g });
  mesh(G.box(2.0, 0.55, 0.06), bed, { pos: [0, 1.32, -0.1], parent: g });
  // wheels
  for (const [x, z] of [[-0.8, 1.75], [0.8, 1.75], [-0.85, -2.2], [0.85, -2.2], [-0.6, -2.2], [0.6, -2.2]]) {
    const w = group(g, { pos: [x, 0.48, z], rot: [0, 0, Math.PI / 2] });
    mesh(G.cyl(0.46, 0.46, 0.22, 18), dark, { parent: w });
    mesh(G.cyl(0.2, 0.2, 0.24, 10), metal, { parent: w });
  }
  // headlights
  const lights = [];
  for (const s of [-1, 1]) {
    const hl = group(g, { pos: [s * 0.62, 1.25, 2.42] });
    mesh(G.cyl(0.14, 0.12, 0.16, 14), metal, { rot: [Math.PI / 2, 0, 0], parent: hl });
    mesh(G.sph(0.115, 14, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c4 }), { pos: [0, 0, 0.06], scale: [1, 1, 0.4], parent: hl, cast: false });
    const sl = new THREE.SpotLight(0xffe9b0, 60, 40, 0.42, 0.5, 1.4);
    sl.position.set(0, 0, 0.1); sl.target.position.set(0, -0.6, 8);
    hl.add(sl); hl.add(sl.target);
    glow(scene, hl, 0xffe9b0, 1.2, 0.9).position.z = 0.15;
    lights.push(sl);
  }
  lights[0].castShadow = true; lights[0].shadow.mapSize.set(1024, 1024); lights[0].shadow.bias = -0.002;
  g.userData = { lights };
  return g;
}

// ---------- railway ----------
export function cattleWagon(scene, parent, o = {}) {
  const g = group(parent, o);
  const pl = toon(0xffffff, { map: T.wagonPlanks({ seed: o.seed || 17 }) });
  const L = 7, Wd = 2.8, Ht = 2.7;
  mesh(G.box(L, Ht, Wd), pl, { pos: [0, 1.25 + Ht / 2, 0], parent: g });
  const roofG = new THREE.CylinderGeometry(2.2, 2.2, L + 0.2, 20, 1, false, -0.7, 1.4);
  roofG.rotateZ(Math.PI / 2); roofG.rotateX(0);
  mesh(roofG, toon(0x4a4440), { pos: [0, 1.25 + Ht - 1.68, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1], parent: g });
  // frame & door
  mesh(G.box(L + 0.3, 0.25, Wd + 0.1), toon(0x1e1a18), { pos: [0, 1.15, 0], parent: g });
  mesh(G.box(1.8, 2.3, 0.02), toon(0x0a0808), { pos: [0, 1.25 + 1.15, Wd / 2 + 0.015], parent: g, cast: false });
  const doorG = group(g, { pos: [0, 1.25 + 1.15, Wd / 2 + 0.06] });
  mesh(G.box(1.8, 2.3, 0.08), pl, { parent: doorG });
  mesh(G.box(1.8, 0.1, 0.1), toon(0x1e1a18), { pos: [0, 1.2, 0.02], parent: doorG });
  mesh(G.box(0.1, 2.3, 0.1), toon(0x1e1a18), { pos: [-0.9, 0, 0.02], parent: doorG });
  mesh(G.box(0.1, 2.3, 0.1), toon(0x1e1a18), { pos: [0.9, 0, 0.02], parent: doorG });
  mesh(G.box(1.8, 0.1, 0.1), toon(0x1e1a18), { pos: [0, 0, 0.03], rot: [0, 0, 0.9], parent: doorG });
  // rail for door
  mesh(G.box(L * 0.8, 0.08, 0.1), toon(0x1e1a18), { pos: [0, 1.25 + Ht - 0.05, Wd / 2 + 0.08], parent: g });
  // small barred windows
  for (const x of [-2.6, 2.6]) {
    mesh(G.box(0.6, 0.35, 0.05), toon(0x0a0808), { pos: [x, 1.25 + Ht - 0.45, Wd / 2 + 0.02], parent: g, cast: false });
    for (let k = 0; k < 4; k++) mesh(G.box(0.03, 0.4, 0.04), toon(0x2a2a2a), { pos: [x - 0.22 + k * 0.15, 1.25 + Ht - 0.45, Wd / 2 + 0.05], parent: g, cast: false });
  }
  // chalk marking
  const ch = mesh(G.plane(1.0, 0.5), new THREE.MeshBasicMaterial({ map: T.chalkTex(o.chalk || '40 чел.'), transparent: true }), { pos: [-2.2, 1.25 + 1.0, Wd / 2 + 0.035], parent: g, cast: false });
  fx(scene, ch);
  // wheels + buffers
  for (const x of [-2.4, 2.4]) for (const s of [-1, 1]) {
    const w = group(g, { pos: [x, 0.55, s * 0.78], rot: [Math.PI / 2, 0, 0] });
    mesh(G.cyl(0.5, 0.5, 0.12, 18), toon(0x1b1b1b), { parent: w });
    mesh(G.cyl(0.18, 0.18, 0.14, 8), toon(0x6a1a1a), { parent: w });
  }
  for (const x of [-L / 2 - 0.2, L / 2 + 0.2]) for (const s of [-1, 1]) mesh(G.cyl(0.13, 0.13, 0.35, 10), toon(0x1b1b1b), { pos: [x, 1.15, s * 0.9], rot: [0, 0, Math.PI / 2], parent: g });
  g.userData.door = doorG;
  return g;
}
export function locomotive(scene, parent, o = {}) {
  const g = group(parent, o);
  const black = toon(0x1b1c1e), red = toon(0x8a1a1a), brass = toon(0xb08a3a);
  mesh(G.cyl(0.9, 0.9, 6.5, 22), black, { pos: [0.5, 2.3, 0], rot: [0, 0, Math.PI / 2], parent: g });
  mesh(G.cyl(0.95, 0.95, 0.3, 22), toon(0x2a2a2c), { pos: [3.8, 2.3, 0], rot: [0, 0, Math.PI / 2], parent: g });
  mesh(G.cyl(0.22, 0.32, 1.2, 12), black, { pos: [2.8, 3.6, 0], parent: g });
  mesh(G.cyl(0.38, 0.38, 0.6, 14), black, { pos: [0.8, 3.3, 0], parent: g });
  mesh(G.sph(0.35, 12, 8), brass, { pos: [-0.6, 3.2, 0], parent: g });
  // cab
  mesh(G.box(2.2, 2.6, 3.0), black, { pos: [-3.2, 2.9, 0], parent: g });
  mesh(G.box(2.4, 0.15, 3.2), toon(0x2a2a2c), { pos: [-3.2, 4.25, 0], parent: g });
  for (const s of [-1, 1]) mesh(G.box(0.8, 0.7, 0.05), new THREE.MeshBasicMaterial({ color: 0xffb060 }), { pos: [-3.2, 3.5, s * 1.52], parent: g, cast: false });
  // red star
  mesh(G.cyl(0.35, 0.35, 0.05, 5), toon(0xc21a1a, { emissive: 0x3a0000 }), { pos: [3.97, 2.3, 0], rot: [0, 0, Math.PI / 2], parent: g, cast: false });
  // frame + wheels
  mesh(G.box(9, 0.35, 2.4), red, { pos: [-0.3, 1.1, 0], parent: g });
  for (const x of [-1.2, 0.2, 1.6, 3.0]) for (const s of [-1, 1]) {
    const w = group(g, { pos: [x, 0.75, s * 1.0], rot: [Math.PI / 2, 0, 0] });
    mesh(G.cyl(x > 2.5 ? 0.5 : 0.72, x > 2.5 ? 0.5 : 0.72, 0.12, 20), red, { parent: w });
    mesh(G.cyl(0.15, 0.15, 0.14, 8), black, { parent: w });
  }
  mesh(G.box(3.2, 0.08, 0.1), toon(0x8a8a8a), { pos: [0.6, 0.85, 1.12], parent: g, cast: false });
  // headlamp
  const hl = group(g, { pos: [4.0, 3.2, 0] });
  mesh(G.cyl(0.25, 0.25, 0.3, 14), black, { rot: [0, 0, Math.PI / 2], parent: hl });
  glow(scene, hl, 0xfff0c0, 1.4, 0.8).position.x = 0.2;
  // smoke
  g.userData.smokeAnchor = group(g, { pos: [2.8, 4.3, 0] });
  return g;
}
export function rails(parent, len, o = {}) {
  const g = group(parent, o);
  mesh(G.box(len, 0.3, 3.4), toon(0xffffff, { map: T.rep(T.gravel({}), len / 4, 1) }), { pos: [0, 0.05, 0], parent: g });
  const sleeper = toon(0x3a2a1e);
  const n = Math.floor(len / 0.7);
  const inst = new THREE.InstancedMesh(G.box(0.22, 0.1, 2.6), sleeper, n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m.makeTranslation(-len / 2 + i * 0.7, 0.24, 0); inst.setMatrixAt(i, m); }
  inst.castShadow = inst.receiveShadow = true;
  g.add(inst);
  for (const s of [-1, 1]) mesh(G.box(len, 0.12, 0.08), toon(0x6a6a70), { pos: [0, 0.34, s * 0.75], parent: g });
  return g;
}
export function telegraphPole(parent, o = {}) {
  const g = group(parent, o);
  mesh(G.cyl(0.08, 0.11, 7, 7), toon(0x3a2a1e), { pos: [0, 3.5, 0], parent: g });
  mesh(G.box(1.4, 0.1, 0.1), toon(0x3a2a1e), { pos: [0, 6.6, 0], parent: g });
  for (const x of [-0.55, -0.2, 0.2, 0.55]) mesh(G.cyl(0.04, 0.05, 0.12, 6), toon(0xd8d8d0), { pos: [x, 6.7, 0], parent: g });
  return g;
}
export function stationBuilding(scene, parent, o = {}) {
  const g = group(parent, o);
  const wall = toon(0xffffff, { map: T.rep(T.plaster({ base: '#d8c48a', seed: 51, stains: true }), 3, 1) });
  mesh(G.box(12, 4, 6), wall, { pos: [0, 2, 0], parent: g });
  const roof = new THREE.ConeGeometry(1, 1, 4); roof.rotateY(Math.PI / 4);
  mesh(roof, toon(0x6a3a2a), { pos: [0, 5.1, 0], scale: [9.5, 2.2, 5.4], parent: g });
  for (let i = 0; i < 5; i++) {
    const x = -4.8 + i * 2.4;
    mesh(G.box(1.0, 1.8, 0.1), toon(0x223040), { pos: [x, 2.2, 3.02], parent: g, cast: false });
    mesh(G.box(1.2, 0.15, 0.2), toon(0xefe6cf), { pos: [x, 3.2, 3.05], parent: g });
  }
  const sign = mesh(G.box(4, 0.8, 0.1), toon(0xffffff, { map: T.signTex('СТАНЦИЯ', { bg: '#1f3b2a' }) }), { pos: [0, 3.65, 3.1], parent: g });
  // platform canopy posts
  for (let i = 0; i < 6; i++) mesh(G.cyl(0.08, 0.08, 3.6, 8), toon(0x2a3a2a), { pos: [-5 + i * 2, 1.8, 5.2], parent: g });
  mesh(G.box(12, 0.15, 3), toon(0x5a3a2a), { pos: [0, 3.6, 4.2], rot: [-0.08, 0, 0], parent: g });
  // bell
  mesh(G.cone(0.2, 0.3, 12), toon(0xb08a3a), { pos: [5.2, 3.0, 3.3], parent: g });
  return g;
}
export function waterTower(parent, o = {}) {
  const g = group(parent, o);
  mesh(G.cyl(1.4, 1.6, 4, 12), toon(0xffffff, { map: T.bricks({ base: '#a85a3a', mortar: '#5a3a2a' }) }), { pos: [0, 2, 0], parent: g });
  mesh(G.cyl(2, 2, 2.2, 14), toon(0x5a4a3a), { pos: [0, 5.1, 0], parent: g });
  mesh(G.cone(2.2, 1.3, 14), toon(0x4a3a2a), { pos: [0, 6.85, 0], parent: g });
  return g;
}
export function lampPost(scene, parent, o = {}) {
  const g = group(parent, o);
  mesh(G.cyl(0.06, 0.09, 4, 8), toon(0x2a2a2a), { pos: [0, 2, 0], parent: g });
  mesh(G.box(0.8, 0.06, 0.06), toon(0x2a2a2a), { pos: [0.4, 3.9, 0], parent: g });
  const l = group(g, { pos: [0.75, 3.75, 0] });
  mesh(G.cone(0.25, 0.2, 10), toon(0x2a2a2a), { pos: [0, 0.1, 0], parent: l });
  mesh(G.sph(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }), { parent: l, cast: false });
  glow(scene, l, 0xffd090, 1.3, o.glow || 0.6);
  return g;
}

// ---------- Siberia ----------
export function barrack(scene, parent, o = {}) {
  const g = group(parent, o);
  const logs = toon(0xffffff, { map: T.rep(T.logTex(), 3, 1) });
  mesh(G.box(9, 2.6, 5), logs, { pos: [0, 1.3, 0], parent: g });
  const roof = new THREE.ConeGeometry(1, 1, 4); roof.rotateY(Math.PI / 4);
  mesh(roof, toon(0x4a3a2a), { pos: [0, 3.4, 0], scale: [7.2, 1.7, 4.4], parent: g });
  mesh(roof, toon(0xf2f6fb), { pos: [0, 3.55, 0], scale: [7.0, 1.6, 4.2], parent: g });
  for (const x of [-3, 0, 3]) {
    mesh(G.box(0.8, 0.7, 0.1), new THREE.MeshBasicMaterial({ color: 0xffc070 }), { pos: [x, 1.5, 2.52], parent: g, cast: false });
    mesh(G.box(0.9, 0.1, 0.25), toon(0xf2f6fb), { pos: [x, 1.1, 2.6], parent: g });
    glow(scene, group(g, { pos: [x, 1.5, 2.7] }), 0xffa050, 1.8, 0.5);
  }
  mesh(G.box(0.4, 1.3, 0.4), toon(0x5a5a5a), { pos: [2.5, 4.0, -0.5], parent: g });
  // snow drifts
  for (let i = 0; i < 5; i++) mesh(G.sph(1, 12, 8), toon(0xeef3fa), { pos: [-4 + i * 2, 0, 2.7], scale: [1.4, 0.45, 0.7], parent: g });
  g.userData.smokeAnchor = group(g, { pos: [2.5, 4.7, -0.5] });
  return g;
}
export function woodPile(parent, o = {}) {
  const g = group(parent, o);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - row; i++) mesh(G.cyl(0.14, 0.14, 1.2, 10), toon(0x7a5a37), { pos: [(i - (5 - row) / 2) * 0.3, 0.14 + row * 0.26, 0], rot: [Math.PI / 2, 0, 0], parent: g });
  mesh(G.box(2, 0.12, 1.3), toon(0xf2f6fb), { pos: [0, 1.2, 0], parent: g });
  return g;
}

// ---------- museum ----------
export function vitrine(scene, parent, o = {}) {
  const g = group(parent, o);
  mesh(G.box(2.0, 0.9, 1.0), toon(0x2a2422), { pos: [0, 0.45, 0], parent: g });
  mesh(G.box(1.9, 0.04, 0.9), toon(0xffffff, { map: T.fabric({ base: '#5a1e22' }) }), { pos: [0, 0.92, 0], parent: g });
  const glass = mesh(G.box(1.95, 0.7, 0.95), new THREE.MeshBasicMaterial({ color: 0xbfd6e6, transparent: true, opacity: 0.1, depthWrite: false }), { pos: [0, 1.28, 0], parent: g, cast: false, receive: false });
  fx(scene, glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(G.box(1.95, 0.7, 0.95)), new THREE.LineBasicMaterial({ color: 0xd9e4ea }));
  edges.position.set(0, 1.28, 0); g.add(edges); fx(scene, edges);
  const l = new THREE.SpotLight(0xfff0d8, 30, 6, 0.6, 0.6, 1.5); l.position.set(0, 3.2, 0.4); l.target.position.set(0, 0.9, 0); g.add(l); g.add(l.target);
  return g;
}
