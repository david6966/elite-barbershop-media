// The family's house interior (night, 12-13 June 1941).
import * as THREE from 'three';
import { toon, mesh, group, G, fx, glow, beam, particles, skyDome, starField, rng } from '../lib/core.js';
import * as T from '../lib/textures.js';
import * as P from '../lib/props.js';
import { CAST, Character } from '../lib/chars.js';
import { povArms } from './pov.js';

export function buildInterior() {
  const scene = new THREE.Scene();
  scene.userData.clear = 0x05070d;
  const cam = new THREE.PerspectiveCamera(62, 1080 / 1920, 0.05, 120);
  scene.add(cam);
  const S = { scene, cam, ch: {} };

  // ---------- room shell ----------
  const RX = 3.2, RZ = 2.6, RH = 2.7;
  const wallTex = T.rep(T.plaster({ base: '#e9e3d6', seed: 5, blue: 0.16 }), 2, 1);
  const wallM = toon(0xffffff, { map: wallTex });
  const floor = mesh(G.box(RX * 2, 0.1, RZ * 2), toon(0xffffff, { map: T.rep(T.woodPlanks({ base: [26, 30, 26], planks: 8, vertical: false, seed: 31 }), 2, 2) }), { pos: [0, -0.05, 0], parent: scene, cast: false });
  // walls (thick boxes so they cast shadows)
  mesh(G.box(RX * 2, RH, 0.2), wallM, { pos: [0, RH / 2, -RZ - 0.1], parent: scene });
  mesh(G.box(0.2, RH, RZ * 2), wallM, { pos: [-RX - 0.1, RH / 2, 0], parent: scene });
  mesh(G.box(0.2, RH, RZ * 2), wallM, { pos: [RX + 0.1, RH / 2, 0], parent: scene });
  // front wall with window (x=-1.3, y 1.0..1.9) and door (x=1.7, w .95, h 1.95)
  const fz = RZ + 0.1;
  const wx0 = -1.3, ww = 0.82, wy0 = 1.0, wy1 = 1.9, dx = 1.7, dw = 0.97, dh = 1.97;
  const seg = (x0, x1, y0, y1) => mesh(G.box(x1 - x0, y1 - y0, 0.2), wallM, { pos: [(x0 + x1) / 2, (y0 + y1) / 2, fz], parent: scene });
  seg(-RX - 0.2, wx0 - ww / 2, 0, RH);
  seg(wx0 - ww / 2, wx0 + ww / 2, 0, wy0); seg(wx0 - ww / 2, wx0 + ww / 2, wy1, RH);
  seg(wx0 + ww / 2, dx - dw / 2, 0, RH);
  seg(dx - dw / 2, dx + dw / 2, dh, RH);
  seg(dx + dw / 2, RX + 0.2, 0, RH);
  // blue painted skirting band (traditional)
  const blueM = toon(0x3d6ea8);
  for (const [x, z, w, d] of [[0, -RZ + 0.005, RX * 2, 0.01], [-RX + 0.005, 0, 0.01, RZ * 2], [RX - 0.005, 0, 0.01, RZ * 2]]) mesh(G.box(w, 0.22, d), blueM, { pos: [x, 0.11, z], parent: scene, cast: false });
  mesh(G.box(wx0 - ww / 2 + RX, 0.22, 0.01), blueM, { pos: [(-RX + wx0 - ww / 2) / 2, 0.11, RZ - 0.005], parent: scene, cast: false });
  mesh(G.box(dx - dw / 2 - wx0 - ww / 2, 0.22, 0.01), blueM, { pos: [(wx0 + ww / 2 + dx - dw / 2) / 2, 0.11, RZ - 0.005], parent: scene, cast: false });
  // ceiling + beams
  mesh(G.box(RX * 2, 0.1, RZ * 2), toon(0xffffff, { map: T.rep(T.woodPlanks({ base: [28, 28, 24], planks: 10, vertical: true, seed: 32 }), 2, 1) }), { pos: [0, RH + 0.05, 0], parent: scene });
  const beamM = toon(0xffffff, { map: T.woodPlanks({ base: [24, 35, 18], planks: 1, seed: 33 }) });
  mesh(G.box(0.26, 0.26, RZ * 2), beamM, { pos: [0.2, RH - 0.13, 0], parent: scene });
  for (const x of [-2.2, -1.0, 1.4, 2.5]) mesh(G.box(0.14, 0.14, RZ * 2), beamM, { pos: [x, RH - 0.07, 0], parent: scene });
  // painted rosette on the main beam
  for (const z of [-1.5, 0, 1.5]) mesh(G.cyl(0.08, 0.08, 0.01, 12), toon(0xb3261e), { pos: [0.2, RH - 0.265, z], parent: scene, cast: false });

  // ---------- furniture & decor ----------
  // children's bed (back-left), long axis along x, head at -x
  const kidsBed = P.bedWithPillows(scene, { pos: [-2.0, 0, -1.92], stack: false, seed: 34 });
  for (const s of [-0.2, 0.2]) mesh(G.box(0.38, 0.14, 0.36), toon(0xffffff, { map: T.embroideredCloth({ seed: 97, bands: [0.12, 0.88] }) }), { pos: [-2.68, 0.62, -1.92 + s], rot: [0, 0, 0.18], parent: scene });
  kidsBed.userData.blanket.position.set(0.25, 0.6, 0); kidsBed.userData.blanket.scale.set(1.15, 1.2, 1);
  S.kidsBed = kidsBed;
  // parents' bed along right wall (long axis along z), decorative pillow stack at the foot (front)
  const pBed = P.bedWithPillows(scene, { pos: [2.62, 0, -1.0], rot: [0, Math.PI / 2, 0], seed: 35, stack: false });
  S.pillows = [];
  for (const s of [-0.22, 0.22]) S.pillows.push(mesh(G.box(0.42, 0.16, 0.4), toon(0xffffff, { map: T.embroideredCloth({ seed: 95, bands: [0.08, 0.9] }) }), { pos: [2.62 + s, 0.64, -0.32], rot: [0.25, 0, 0], parent: scene }));
  // decorative pillow stack on the chest (traditional)
  const pm = toon(0xffffff, { map: T.embroideredCloth({ seed: 99, bands: [0.1, 0.85] }) });
  for (let i = 0; i < 3; i++) S.pillows.push(mesh(G.box(0.55 - i * 0.05, 0.15, 0.38), pm, { pos: [0.3, 0.81 + i * 0.15, -2.25], rot: [0, 0.04 * (i % 2 ? 1 : -1), 0], parent: scene }));
  S.pBed = pBed;
  // wall carpets (scoarțe)
  mesh(G.box(2.0, 1.15, 0.02), toon(0xffffff, { map: T.scoarta({ seed: 7, bg: '#2a1012' }) }), { pos: [-2.0, 1.45, -RZ + 0.02], parent: scene, cast: false });
  mesh(G.box(0.02, 1.1, 2.0), toon(0xffffff, { map: T.scoarta({ seed: 9, bg: '#14202e' }) }), { pos: [RX - 0.02, 1.5, -1.0], parent: scene, cast: false });
  mesh(G.box(0.02, 1.0, 1.6), toon(0xffffff, { map: T.scoarta({ seed: 11, bg: '#1d2a1a' }) }), { pos: [-RX + 0.02, 1.5, -0.2], parent: scene, cast: false });
  // icon corner (back-right), facing diagonally into the room
  S.icon = P.iconCorner(scene, scene, { pos: [2.82, 1.95, -2.3], rot: [0, -Math.PI / 4, 0] });
  // table + benches + bread + jug + lamp
  P.table(scene, { pos: [0.2, 0, 0.35] });
  P.bench(scene, 1.5, { pos: [0.2, 0, -0.3], seed: 36 });
  P.bench(scene, 1.5, { pos: [0.2, 0, 1.0], seed: 37 });
  S.bread = P.bread(scene, { pos: [-0.15, 0.82, 0.38] });
  P.jug(scene, { pos: [0.55, 0.81, 0.5], scale: 1.1 });
  mesh(G.cyl(0.11, 0.09, 0.05, 18), toon(0x2c5c9a), { pos: [0.35, 0.835, 0.15], parent: scene });
  S.lamp = P.kerosene(scene, scene, { pos: [0.25, 0.81, 0.3] });
  // spoons, salt cellar, embroidered napkin
  mesh(G.box(0.4, 0.005, 0.3), toon(0xffffff, { map: T.embroideredCloth({ seed: 98, bands: [0.15, 0.85] }) }), { pos: [-0.15, 0.815, 0.38], rot: [0, 0.3, 0], parent: scene, cast: false });
  // chest under the plate shelf
  P.chest(scene, { pos: [0.3, 0, -2.25] });
  P.shelfPlates(scene, { pos: [0.3, 1.3, -RZ + 0.1] });
  S.clock = P.wallClock(scene, { pos: [1.45, 1.75, -RZ + 0.06] });
  // stove (front-left corner) and its belongings
  P.stove(scene, scene, { pos: [-2.42, 0, 1.75] });
  P.hangingGarlic(scene, { pos: [-1.0, RH - 0.14, 1.6] });
  P.hangingCorn(scene, { pos: [-1.0, RH - 0.14, 2.0] });
  P.herbs(scene, { pos: [1.4, RH - 0.14, -0.6], rot: [0, Math.PI / 2, 0] });
  P.hangingGarlic(scene, { pos: [-2.2, RH - 0.14, 0.4] });
  // spinning wheel and loom
  P.spinningWheel(scene, { pos: [-0.7, 0, 1.95], rot: [0, 0.4, 0] });
  P.loom(scene, { pos: [-0.75, 0, -2.12], rot: [0, 0, 0], scale: 0.85 });
  // window with geraniums & curtains
  S.window = P.windowFrame(scene, scene, { pos: [wx0, (wy0 + wy1) / 2, RZ - 0.04], rot: [0, Math.PI, 0], w: ww, h: wy1 - wy0, glass: 0x1a2a4a, opacity: 0.25 });
  // door
  S.door = P.door(scene, { pos: [dx, 0, RZ - 0.02], rot: [0, Math.PI, 0], w: dw - 0.04, h: dh - 0.04 });
  // pegs with coats and hats by the door
  mesh(G.box(1.0, 0.08, 0.06), beamM, { pos: [2.65, 1.7, RZ - 0.05], parent: scene });
  const coat = toon(0x5a3a22), coat2 = toon(0x2a2420);
  mesh(G.cap(0.16, 0.6, 4, 10), coat, { pos: [2.4, 1.32, RZ - 0.14], scale: [1, 1, 0.5], parent: scene });
  mesh(G.cap(0.14, 0.5, 4, 10), coat2, { pos: [2.85, 1.37, RZ - 0.14], scale: [1, 1, 0.5], parent: scene });
  mesh(G.cyl(0.13, 0.15, 0.24, 14), toon(0x1e1a18), { pos: [2.62, 1.85, RZ - 0.15], parent: scene });
  // photos & small mirror
  P.framedPhoto(scene, { pos: [RX - 0.03, 1.95, 0.6], rot: [0, -Math.PI / 2, 0], seed: 12, people: 2 });
  P.framedPhoto(scene, { pos: [RX - 0.03, 1.9, 1.05], rot: [0, -Math.PI / 2, 0.05], seed: 13, people: 4 });
  P.framedPhoto(scene, { pos: [-0.9, 1.95, -RZ + 0.03], seed: 14, people: 3 });
  // towels over photos/window
  const tw = toon(0xffffff, { map: T.towel({ seed: 9 }) });
  mesh(G.box(0.9, 0.06, 0.03), tw, { pos: [-0.9, 2.15, -RZ + 0.05], parent: scene, cast: false });
  for (const s of [-1, 1]) mesh(G.box(0.14, 0.5, 0.01), tw, { pos: [-0.9 + s * 0.4, 1.9, -RZ + 0.06], parent: scene, cast: false });
  // floor runners
  mesh(G.box(1.0, 0.01, 3.4), toon(0xffffff, { map: T.rep(T.stripedRug({ seed: 38 }), 1, 3) }), { pos: [1.15, 0.005, 0.4], parent: scene, cast: false });
  mesh(G.box(2.2, 0.01, 0.8), toon(0xffffff, { map: T.rep(T.stripedRug({ seed: 39 }), 2, 1) }), { pos: [-1.6, 0.005, -1.0], rot: [0, 0, 0], parent: scene, cast: false });
  // buckets, broom, basket
  P.pot(scene, { pos: [2.0, 0, 2.2], s: 1.8, color: 0x6a6a6a });
  const broom = group(scene, { pos: [0.9, 0, 2.45], rot: [0.12, 0, 0.05] });
  mesh(G.cyl(0.015, 0.015, 1.2, 6), beamM, { pos: [0, 0.75, 0], parent: broom });
  mesh(G.cone(0.12, 0.45, 10), toon(0xc8a050), { pos: [0, 0.2, 0], rot: [Math.PI, 0, 0], parent: broom });
  const basket = group(scene, { pos: [-1.8, 0, 2.2] });
  mesh(G.cyl(0.25, 0.2, 0.3, 14, true), toon(0xa07a40, { side: THREE.DoubleSide }), { pos: [0, 0.15, 0], parent: basket });
  for (let i = 0; i < 5; i++) mesh(G.sph(0.08, 10, 8), toon(i % 2 ? 0xd9a020 : 0x9a3a2a), { pos: [Math.cos(i * 1.3) * 0.1, 0.28, Math.sin(i * 1.3) * 0.1], parent: basket });
  // doll on children's bed
  S.doll = P.ragDoll(scene, { pos: [-1.35, 0.66, -1.6], rot: [-1.3, 0, 0.4], scale: 1.3 });

  // ---------- outside (seen through window/door) ----------
  skyDome(scene, 0x0b1430, 0x1d2c58, 0x0b0f18);
  starField(scene, 500, 4);
  const moon = group(scene, { pos: [-30, 45, 140] });
  mesh(G.sph(6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xf2efe0 }), { parent: moon, cast: false });
  glow(scene, moon, 0xaec4ff, 40, 0.6);
  fx(scene, moon.children[0]);
  const ground = mesh(G.box(80, 0.1, 60), toon(0xffffff, { map: T.rep(T.dirt({ seed: 40 }), 12, 10) }), { pos: [0, -0.06, 33], parent: scene });
  P.wattleFence(scene, 14, { pos: [0, 0, 9.5] });
  P.gate(scene, { pos: [1.5, 0, 9.6], scale: 0.9 });
  for (let i = 0; i < 6; i++) P.tree(scene, { pos: [-14 + i * 6 + (i % 2) * 2, 0, 14 + (i % 3) * 3], seed: 50 + i, kind: i % 3 === 0 ? 'poplar' : 'round', leaf: 0x1d2a22, leaf2: 0x233026, leaf3: 0x16201a });
  P.house(scene, scene, { pos: [-9, 0, 18], rot: [0, 0.3, 0], seed: 4, lit: false });
  P.haystack(scene, { pos: [6, 0, 14] });
  // truck outside (headlights) — moved by the shots
  S.truck = P.truck(scene, scene, { pos: [9, 0, 16], rot: [0, -Math.PI / 2, 0] });
  // soldiers waiting in the yard
  S.ch.sold1 = CAST.soldat(scene, 15).at(2.4, 0, 4.6, Math.PI);
  S.ch.sold2 = CAST.soldat(scene, 17).at(0.6, 0, 5.2, Math.PI + 0.3);

  // ---------- characters ----------
  S.ch.tata = CAST.tata(scene);
  S.ch.mama = CAST.mama(scene);
  S.ch.vas = CAST.vasilica(scene);
  S.ch.ofiter = CAST.ofiter(scene);
  S.ch.activist = CAST.activist(scene);
  S.ch.sold3 = CAST.soldat(scene, 19);
  // pajama-like night shirts: use default shirts; Tata without vest at night is fine

  // ---------- lights ----------
  S.hemi = new THREE.HemisphereLight(0x3a4c86, 0x1a1410, 0.9); scene.add(S.hemi);
  S.amb = new THREE.AmbientLight(0x22305a, 0.35); scene.add(S.amb);
  const moonL = new THREE.DirectionalLight(0x8fb0ff, 2.2);
  moonL.position.set(-4, 5.5, 9); moonL.target.position.set(-1.2, 0, -1);
  moonL.castShadow = true; moonL.shadow.mapSize.set(1024, 1024);
  const sc = moonL.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 30; moonL.shadow.bias = -0.0015;
  scene.add(moonL); scene.add(moonL.target);
  S.moonL = moonL;
  // moon beam through window (fake volumetric)
  const bm = group(scene, { pos: [wx0, 1.5, RZ + 0.3] });
  bm.lookAt(new THREE.Vector3(-1.6, 0.2, -1.2)); bm.rotateX(-Math.PI / 2);
  S.moonBeam = beam(scene, bm, 0x7f9fff, 4.5, 0.45, 1.1, 0.07);
  // headlight sweep through window (spot from outside)
  const head = new THREE.SpotLight(0xfff0c8, 0, 30, 0.22, 0.45, 1.2);
  head.position.set(-1.3, 1.5, 9); head.target.position.set(-1.3, 1.2, -2.6);
  head.castShadow = true; head.shadow.mapSize.set(1024, 1024); head.shadow.bias = -0.002;
  scene.add(head); scene.add(head.target);
  S.head = head;
  S.kidsFill = new THREE.PointLight(0x8aa6ff, 2.0, 4.5, 1.2); S.kidsFill.position.set(-1.7, 1.7, -1.0); scene.add(S.kidsFill);
  S.doorFill = new THREE.PointLight(0x8aa6ff, 1.2, 4, 1.2); S.doorFill.position.set(1.2, 1.9, 1.6); scene.add(S.doorFill);
  // warm fill from the lamp area (bounce)
  S.fill = new THREE.PointLight(0xffa860, 0, 8, 1.2); S.fill.position.set(0.2, 2.2, 0.3); scene.add(S.fill);
  // dust in the air
  S.dust = particles(scene, scene, { count: 220, box: [6, 2.6, 5], size: 0.025, color: 0xcfd8ff, opacity: 0.35, seed: 3 });
  S.dust.position.set(0, 0, 0);
  // falling dust from door frame when banging
  S.doorDust = particles(scene, scene, { count: 60, box: [1.2, 2.0, 0.3], size: 0.03, color: 0xffffff, opacity: 0.0, seed: 4, additive: false });
  S.doorDust.position.set(dx, 0, RZ - 0.3);

  // POV arms (child)
  S.pov = povArms(scene, cam);

  S.update = (t) => {
    S.dust.userData.update(t, 'dust');
    S.clock.userData.pend.rotation.z = Math.sin(t * Math.PI) * 0.25;
  };
  return S;
}
