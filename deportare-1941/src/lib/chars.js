// Stylized toon characters with simple rig, big expressive eyes, lip-sync mouth.
import * as THREE from 'three';
import { toon, mesh, group, G, rng, lerp, clamp, noise1, fx } from './core.js';
import * as T from './textures.js';

const SKIN = [0xe8b896, 0xdca47f, 0xf0c6a4, 0xc98f68, 0xe2ae88];
const OUT = 0x1a1414;

export class Character {
  constructor(scene, o = {}) {
    this.o = o;
    this.scene = scene;
    const r = rng(o.seed || 1);
    this.r = r;
    const child = o.kind === 'boy' || o.kind === 'girl';
    const sc = o.height || (child ? 0.62 : 1);
    this.root = group(null, { name: o.name || 'char' });
    this.root.scale.setScalar(sc);
    const skin = toon(o.skin || SKIN[(r() * SKIN.length) | 0]);
    this.skinMat = skin;
    const headR = child ? 0.2 : 0.165;
    const legLen = child ? 0.62 : 0.82;
    const torsoLen = child ? 0.34 : 0.46;
    this.dims = { headR, legLen, torsoLen };
    const female = o.kind === 'woman' || o.kind === 'girl' || o.kind === 'old_woman';

    // hips
    this.hips = group(this.root, { pos: [0, legLen, 0] });
    // legs
    const pantsMat = o.pantsTex ? toon(0xffffff, { map: o.pantsTex }) : toon(o.pants || 0x2d2a33);
    const bootMat = toon(o.boots || 0x1d1816);
    this.legs = [];
    for (const s of [-1, 1]) {
      const hip = group(this.hips, { pos: [s * 0.1, 0, 0] });
      const thighL = legLen * 0.5;
      mesh(G.cap(0.075, thighL - 0.1, 4, 10), pantsMat, { pos: [0, -thighL / 2, 0], parent: hip });
      const knee = group(hip, { pos: [0, -thighL, 0] });
      mesh(G.cap(0.065, thighL - 0.12, 4, 10), o.bareLegs ? skin : pantsMat, { pos: [0, -thighL / 2, 0], parent: knee });
      const bootH = o.boots === undefined && (o.kind === 'boy' || o.barefoot) ? 0 : 0.22;
      if (bootH && !o.barefoot) mesh(G.cyl(0.075, 0.072, bootH, 12), bootMat, { pos: [0, -thighL + bootH / 2 - 0.02, 0], parent: knee });
      const foot = mesh(G.box(0.12, 0.07, 0.24), o.barefoot ? skin : bootMat, { pos: [0, -thighL - 0.01, 0.05], parent: knee });
      this.legs.push({ hip, knee, foot });
    }
    // torso
    this.spine = group(this.hips, { pos: [0, 0.02, 0] });
    const shirtMat = o.shirtTex ? toon(0xffffff, { map: o.shirtTex }) : toon(o.shirt || 0xe9e2d0);
    const torso = mesh(G.cap(child ? 0.15 : 0.19, torsoLen - 0.1, 6, 16), shirtMat, { pos: [0, torsoLen / 2 + 0.05, 0], parent: this.spine, scale: [1, 1, female ? 0.78 : 0.72] });
    this.torso = torso;
    if (o.belt !== false) mesh(G.cyl(child ? 0.152 : 0.192, child ? 0.152 : 0.192, 0.06, 18), toon(o.beltColor || (o.uniform ? 0x3b2a1c : 0x8a2020)), { pos: [0, 0.1, 0], parent: this.spine, scale: [1, 1, female ? 0.8 : 0.74] });
    if (o.vest) {
      const vest = mesh(G.cyl(child ? 0.16 : 0.2, child ? 0.17 : 0.21, torsoLen * 0.78, 18, true), toon(o.vest, { side: THREE.DoubleSide }), { pos: [0, torsoLen * 0.5, 0], parent: this.spine, scale: [1.04, 1, 0.78] });
      vest.rotation.y = Math.PI;
      // fur trim
      mesh(G.box(0.04, torsoLen * 0.7, 0.03), toon(0xefe6d2), { pos: [-0.06, torsoLen * 0.5, 0.15], parent: this.spine });
      mesh(G.box(0.04, torsoLen * 0.7, 0.03), toon(0xefe6d2), { pos: [0.06, torsoLen * 0.5, 0.15], parent: this.spine });
    }
    if (o.uniform) {
      // shoulder strap + pockets + collar tabs
      const strap = mesh(G.box(0.04, 0.62, 0.02), toon(0x3b2a1c), { pos: [0, torsoLen * 0.5 + 0.03, 0.14], rot: [0, 0, 0.62], parent: this.spine });
      for (const s of [-1, 1]) mesh(G.box(0.09, 0.08, 0.02), toon(o.shirt || 0x6b6b45), { pos: [s * 0.09, torsoLen * 0.72, 0.135], parent: this.spine });
      for (const s of [-1, 1]) mesh(G.box(0.05, 0.03, 0.02), toon(o.tabs || 0x8a1a1a), { pos: [s * 0.05, torsoLen + 0.06, 0.1], parent: this.spine });
      if (o.holster) mesh(G.box(0.07, 0.12, 0.05), toon(0x2c1f14), { pos: [0.19, 0.06, 0.04], parent: this.spine });
    }
    // skirt / apron
    if (o.skirt || o.skirtTex) {
      const sm = o.skirtTex ? toon(0xffffff, { map: o.skirtTex }) : toon(o.skirt);
      mesh(G.cyl(child ? 0.16 : 0.2, child ? 0.3 : 0.38, legLen * 0.92, 20), sm, { pos: [0, -legLen * 0.44, 0], parent: this.hips, scale: [1, 1, 0.85] });
      if (o.apron) mesh(G.box(child ? 0.26 : 0.34, legLen * 0.8, 0.02), toon(0xffffff, { map: o.apron }), { pos: [0, -legLen * 0.38, child ? 0.2 : 0.27], rot: [-0.12, 0, 0], parent: this.hips });
    }
    // arms
    const sleeveMat = shirtMat;
    this.arms = [];
    const shW = child ? 0.2 : 0.25;
    for (const s of [-1, 1]) {
      const sh = group(this.spine, { pos: [s * shW, torsoLen - 0.02, 0] });
      const upL = child ? 0.22 : 0.3;
      mesh(G.cap(child ? 0.055 : 0.065, upL - 0.08, 4, 10), sleeveMat, { pos: [0, -upL / 2, 0], parent: sh });
      if (o.armband && s === 1) mesh(G.cyl(0.075, 0.075, 0.08, 12), toon(0xc0141a), { pos: [0, -upL * 0.35, 0], parent: sh });
      const el = group(sh, { pos: [0, -upL, 0] });
      mesh(G.cap(child ? 0.05 : 0.058, upL - 0.08, 4, 10), o.rolledSleeves ? skin : sleeveMat, { pos: [0, -upL / 2, 0], parent: el });
      const hand = group(el, { pos: [0, -upL - 0.02, 0] });
      mesh(G.sph(child ? 0.055 : 0.065, 12, 10), skin, { scale: [0.9, 1.1, 0.7], parent: hand });
      mesh(G.cap(0.022, 0.04, 3, 6), skin, { pos: [s * -0.045, 0.01, 0.03], rot: [0.5, 0, s * 0.6], parent: hand });
      this.arms.push({ sh, el, hand, side: s });
    }
    // neck + head
    this.neck = group(this.spine, { pos: [0, torsoLen + 0.06, 0] });
    mesh(G.cyl(0.06, 0.07, 0.12, 12), skin, { pos: [0, 0.03, 0], parent: this.neck });
    this.head = group(this.neck, { pos: [0, 0.09, 0] });
    const H = this.head;
    const hy = headR * 0.95;
    this.headMesh = mesh(G.sph(headR, 28, 20), skin, { pos: [0, hy, 0], scale: [1, 1.05, 0.98], parent: H });
    // jaw / cheeks
    mesh(G.sph(headR * 0.72, 18, 12), skin, { pos: [0, hy - headR * 0.38, headR * 0.18], scale: [1.05, 0.8, 0.95], parent: H });
    // ears
    for (const s of [-1, 1]) mesh(G.sph(headR * 0.2, 10, 8), skin, { pos: [s * headR * 0.98, hy, 0], scale: [0.5, 1, 0.8], parent: H });
    // eyes
    const eyeR = headR * (child ? 0.33 : 0.29);
    const white = toon(0xfbfbf8), black = toon(0x111111);
    this.eyes = [];
    for (const s of [-1, 1]) {
      const eg = group(H, { pos: [s * headR * 0.36, hy + headR * 0.12, headR * 0.78] });
      mesh(G.sph(eyeR, 18, 14), white, { scale: [1, 1.12, 0.55], parent: eg, cast: false });
      const pupil = group(eg, { pos: [0, 0, eyeR * 0.45] });
      mesh(G.sph(eyeR * 0.5, 14, 10), black, { scale: [1, 1.1, 0.5], parent: pupil, cast: false });
      const hl = mesh(G.sph(eyeR * 0.14, 8, 6), toon(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), { pos: [eyeR * 0.18, eyeR * 0.2, eyeR * 0.22], parent: pupil, cast: false });
      this.eyes.push({ eg, pupil, hl });
    }
    // tears (hidden until cry())
    this.tears = [];
    for (const s of [-1, 1]) {
      const tr = mesh(G.sph(eyeR * 0.22, 10, 8), toon(0x9fd8ff, { emissive: 0x3a6a9a, emissiveIntensity: 0.5 }), { pos: [s * headR * 0.42, hy - headR * 0.05, headR * 0.86], scale: [0.8, 1.3, 0.6], parent: H, cast: false });
      tr.visible = false; this.tears.push({ m: tr, x: s * headR * 0.42, y0: hy - headR * 0.02 });
    }
    // brows
    const browMat = toon(o.browColor || o.hair || 0x3a2a1e);
    this.brows = [];
    for (const s of [-1, 1]) {
      const b = mesh(G.box(eyeR * 1.5, eyeR * 0.32, eyeR * 0.3), browMat, { pos: [s * headR * 0.36, hy + headR * 0.47, headR * 0.86], parent: H, cast: false });
      this.brows.push(b);
    }
    // nose
    mesh(G.sph(headR * 0.15, 10, 8), toon(o.skin ? new THREE.Color(o.skin).multiplyScalar(0.93) : 0xd9a07c), { pos: [0, hy - headR * 0.08, headR * 1.0], scale: [0.9, 1.1, 1], parent: H, cast: false });
    // mouth
    this.mouth = mesh(G.sph(headR * 0.2, 14, 10), toon(0x4a1515), { pos: [0, hy - headR * 0.45, headR * 0.86], scale: [1.1, 0.15, 0.5], parent: H, cast: false });
    this.teeth = mesh(G.box(headR * 0.26, headR * 0.05, headR * 0.05), toon(0xf5f1e6), { pos: [0, hy - headR * 0.39, headR * 0.92], parent: H, cast: false });
    this.teeth.visible = false;
    if (o.mustache) {
      for (const s of [-1, 1]) mesh(G.cap(headR * 0.07, headR * 0.28, 3, 8), toon(o.hair || 0x2b1d14), { pos: [s * headR * 0.14, hy - headR * 0.3, headR * 0.93], rot: [0, 0, s * 1.25], parent: H, cast: false });
    }
    if (o.beard) mesh(G.sph(headR * 0.62, 16, 12), toon(o.beard), { pos: [0, hy - headR * 0.6, headR * 0.35], scale: [1.05, 1.1, 0.9], parent: H });
    if (o.cheeks) for (const s of [-1, 1]) mesh(G.sph(headR * 0.16, 10, 8), toon(0xf08a7a, { transparent: true, opacity: 0.6 }), { pos: [s * headR * 0.55, hy - headR * 0.2, headR * 0.72], scale: [1, 0.6, 0.4], parent: H, cast: false });
    // hair
    const hairMat = toon(o.hair || 0x3b2a1e);
    const hs = o.hairStyle || (female ? 'bun' : 'short');
    if (hs === 'short' || hs === 'messy') {
      const cap = new THREE.SphereGeometry(headR * 1.05, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
      mesh(cap, hairMat, { pos: [0, hy + headR * 0.08, -headR * 0.06], rot: [-0.25, 0, 0], parent: H });
      if (hs === 'messy') for (let i = 0; i < 7; i++) mesh(G.cone(headR * 0.14, headR * 0.4, 6), hairMat, { pos: [(r() - 0.5) * headR * 1.2, hy + headR * 0.95, (r() - 0.3) * headR * 0.8], rot: [r() - 0.5, 0, r() - 0.5], parent: H });
      else mesh(G.box(headR * 1.2, headR * 0.25, headR * 0.3), hairMat, { pos: [0, hy + headR * 0.62, headR * 0.62], rot: [0.5, 0, 0.12], parent: H });
    } else if (hs === 'braids' || hs === 'bun') {
      const cap = new THREE.SphereGeometry(headR * 1.04, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
      mesh(cap, hairMat, { pos: [0, hy + headR * 0.06, -headR * 0.04], rot: [-0.3, 0, 0], parent: H });
      if (hs === 'braids') for (const s of [-1, 1]) for (let k = 0; k < 4; k++) mesh(G.sph(headR * 0.16, 10, 8), hairMat, { pos: [s * headR * 0.75, hy - headR * (0.2 + k * 0.28), -headR * 0.3], parent: H });
      else mesh(G.sph(headR * 0.4, 14, 10), hairMat, { pos: [0, hy + headR * 0.2, -headR * 0.95], parent: H });
    } else if (hs === 'bald') {
      mesh(new THREE.SphereGeometry(headR * 1.03, 20, 12, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.3), hairMat, { pos: [0, hy, -headR * 0.05], parent: H });
    }
    // headwear
    const hat = o.hat;
    if (hat === 'scarf') {
      const sm = toon(0xffffff, { map: o.scarfTex || T.floralScarf({}), side: THREE.DoubleSide });
      const sc = new THREE.SphereGeometry(headR * 1.12, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62);
      mesh(sc, sm, { pos: [0, hy + headR * 0.03, -headR * 0.08], rot: [-0.42, 0, 0], parent: H });
      mesh(G.cone(headR * 0.9, headR * 1.6, 12), sm, { pos: [0, hy - headR * 0.6, -headR * 0.75], rot: [0.35, 0, 0], scale: [1, 1, 0.4], parent: H });
      mesh(G.sph(headR * 0.15, 10, 8), sm, { pos: [0, hy - headR * 0.95, headR * 0.5], parent: H });
      // frame of the face
      mesh(G.tor(headR * 0.95, headR * 0.12, 8, 24, Math.PI * 1.25), sm, { pos: [0, hy - headR * 0.05, headR * 0.28], rot: [0.15, 0, -Math.PI * 0.125 - Math.PI / 2 + Math.PI], parent: H });
    } else if (hat === 'pilotka') {
      const pm = toon(o.hatColor || 0x6f6b48);
      mesh(G.box(headR * 1.25, headR * 0.45, headR * 2.0), pm, { pos: [0.02, hy + headR * 0.85, -headR * 0.05], rot: [0, 0, 0.18], scale: [1, 1, 1], parent: H });
      mesh(G.sph(headR * 0.1, 6, 6), toon(0xd21f1f, { emissive: 0x550000 }), { pos: [0.02, hy + headR * 0.85, headR * 1.0], parent: H });
    } else if (hat === 'furazhka') {
      mesh(G.cyl(headR * 1.02, headR * 1.02, headR * 0.32, 24), toon(o.bandColor || 0xa3141c), { pos: [0, hy + headR * 0.62, 0], parent: H });
      mesh(G.cyl(headR * 1.32, headR * 1.05, headR * 0.34, 24), toon(o.crownColor || 0x2f62b8), { pos: [0, hy + headR * 0.95, -headR * 0.03], scale: [1, 1, 1.08], parent: H });
      mesh(G.cyl(headR * 0.85, headR * 0.85, headR * 0.05, 20, false), toon(0x111111), { pos: [0, hy + headR * 0.5, headR * 0.72], rot: [0.25, 0, 0], scale: [1, 1, 0.55], parent: H });
      mesh(G.sph(headR * 0.11, 8, 6), toon(0xd21f1f, { emissive: 0x440000 }), { pos: [0, hy + headR * 0.65, headR * 1.0], parent: H });
    } else if (hat === 'kepka') {
      mesh(G.sph(headR * 1.1, 20, 10), toon(o.hatColor || 0x3c3a3a), { pos: [0, hy + headR * 0.42, 0.0], scale: [1, 0.48, 1.08], parent: H });
      mesh(G.cyl(headR * 0.7, headR * 0.7, headR * 0.06, 18), toon(o.hatColor || 0x3c3a3a), { pos: [0, hy + headR * 0.35, headR * 0.9], scale: [1, 1, 0.6], parent: H });
    } else if (hat === 'straw') {
      mesh(G.cyl(headR * 1.8, headR * 1.8, headR * 0.06, 24), toon(0xc9a65a), { pos: [0, hy + headR * 0.55, 0], parent: H });
      mesh(G.cyl(headR * 0.95, headR * 1.05, headR * 0.6, 20), toon(0xc9a65a), { pos: [0, hy + headR * 0.85, 0], parent: H });
      mesh(G.cyl(headR * 1.06, headR * 1.06, headR * 0.12, 20), toon(0x3a2a1e), { pos: [0, hy + headR * 0.65, 0], parent: H });
    } else if (hat === 'kushma') {
      mesh(G.cyl(headR * 1.0, headR * 1.1, headR * 0.9, 18), toon(o.hatColor || 0x2a2420), { pos: [0, hy + headR * 0.85, 0], parent: H });
    } else if (hat === 'shawl') {
      const sm = toon(o.hatColor || 0x5a5048, { side: THREE.DoubleSide });
      const sc = new THREE.SphereGeometry(headR * 1.15, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.65);
      mesh(sc, sm, { pos: [0, hy, -headR * 0.1], rot: [-0.5, 0, 0], parent: H });
      mesh(G.cone(headR * 1.6, headR * 2.0, 14, ), sm, { pos: [0, hy - headR * 1.4, -headR * 0.3], parent: H, scale: [1, 1, 0.6] });
    }
    // props
    if (o.rifle) this.rifle = makeRifle(this.arms[0].hand);
    if (o.lantern) { this.lantern = makeLantern(scene, this.arms[1].hand); }
    if (o.paper) {
      this.paper = mesh(G.box(0.2, 0.28, 0.004), toon(0xffffff, { map: T.docTexture({ seed: 33, title: 'СПИСОК' }) }), { pos: [0, -0.06, 0.06], rot: [-1.2, 0, 0], parent: this.arms[0].hand });
    }
    if (o.bundle) {
      this.bundle = makeBundle(this.arms[o.bundleSide === 1 ? 1 : 0].hand, o.bundleTex, o.bundle);
    }
    // default state
    this.state = { blinkSeed: (o.seed || 1) * 3.17 };
    this.setPose({});
    this.root.visible = false;
    scene.add(this.root);
  }
  at(x, y, z, ry = 0) { this.root.visible = true; this.root.position.set(x, y, z); this.root.rotation.set(0, ry, 0); return this; }
  hide() { this.root.visible = false; return this; }
  // pose: angles in radians
  setPose(p) {
    const d = (v, def) => (v === undefined ? def : v);
    const sp = p.spine || [0, 0, 0];
    this.spine.rotation.set(sp[0], sp[1], sp[2]);
    const hd = p.head || [0, 0, 0];
    this.head.rotation.set(hd[0], hd[1], hd[2]);
    const arms = [p.armR || {}, p.armL || {}]; // arms[0] is the character's right arm (x<0)
    this.arms.forEach((a, i) => {
      const q = arms[i]; const s = a.side;
      const sh = q.sh || [0, 0, 0];
      a.sh.rotation.set(sh[0], sh[1], s * (0.12 + sh[2]));
      a.el.rotation.set(d(q.el, -0.15), 0, 0);
      const hr = q.hand || [0, 0, 0];
      a.hand.rotation.set(hr[0], hr[1], hr[2]);
    });
    const legs = [p.legR || {}, p.legL || {}];
    this.legs.forEach((l, i) => {
      const q = legs[i];
      l.hip.rotation.set(d(q.hip, 0), 0, d(q.hipZ, 0) * (i ? 1 : -1));
      l.knee.rotation.set(d(q.knee, 0), 0, 0);
    });
    this.hips.position.y = this.dims.legLen + (p.drop || 0);
  }
  // facial controls
  face({ mouth = 0, look = [0, 0], blink = 0, brow = 0, browAngry = 0, teeth = false } = {}) {
    const m = clamp(mouth, 0, 1);
    this.mouth.scale.set(1.1 - m * 0.25, 0.15 + m * 0.95, 0.5);
    this.teeth.visible = teeth && m > 0.15;
    this.eyes.forEach((e) => {
      e.pupil.position.x = look[0] * this.dims.headR * 0.09;
      e.pupil.position.y = look[1] * this.dims.headR * 0.08;
      e.eg.scale.y = 1 - clamp(blink, 0, 0.92);
    });
    // brow: + sad (inner raised), browAngry: inner lowered
    this.brows.forEach((b, i) => {
      const s = i ? 1 : -1;
      b.rotation.z = s * (-brow * 0.45 + browAngry * 0.5);
      b.position.y = this.headMesh.position.y + this.dims.headR * (0.47 + brow * 0.06 - browAngry * 0.06);
    });
  }
  autoBlink(t) {
    // deterministic blink every ~3.5s
    const s = this.state.blinkSeed;
    const period = 3.2 + (s % 1.3);
    const ph = (t + s) % period;
    return ph < 0.14 ? Math.sin((ph / 0.14) * Math.PI) : 0;
  }
  cry(t, amt = 1) {
    const r = this.dims.headR;
    this.tears.forEach((tr, i) => {
      if (amt <= 0) { tr.m.visible = false; return; }
      const ph = ((t * 0.55 + i * 0.47) % 1);
      tr.m.visible = true;
      tr.m.position.y = tr.y0 - ph * r * 0.75;
      tr.m.position.z = r * (0.86 - ph * 0.1);
      tr.m.scale.setScalar(Math.min(1, amt) * (0.6 + 0.4 * Math.sin(ph * Math.PI)));
    });
  }
  breathe(t, amt = 1) {
    const b = Math.sin(t * 2.1 + this.state.blinkSeed) * 0.012 * amt;
    this.torso.scale.x = 1 + b; this.spine.position.y = 0.02 + b * 0.5;
  }
}

export function walk(c, phase, amt = 1, extra = {}) {
  const s = Math.sin(phase), s2 = Math.sin(phase + Math.PI);
  c.setPose({
    spine: [0.06 * amt + (extra.lean || 0), Math.sin(phase) * 0.06 * amt, 0],
    head: extra.head || [0, 0, 0],
    legL: { hip: s * 0.55 * amt, knee: Math.max(0, -Math.cos(phase)) * 0.7 * amt },
    legR: { hip: s2 * 0.55 * amt, knee: Math.max(0, Math.cos(phase)) * 0.7 * amt },
    armL: extra.armL || { sh: [s2 * 0.45 * amt, 0, 0], el: -0.25 },
    armR: extra.armR || { sh: [s * 0.45 * amt, 0, 0], el: -0.25 },
    drop: -Math.abs(Math.cos(phase)) * 0.03 * amt,
  });
}

export function makeRifle(parent) {
  const g = group(parent, { pos: [0, -0.02, 0.02], rot: [0.12, 0, 0] });
  const wood = toon(0x5c3a1e), metal = toon(0x2a2a2e);
  mesh(G.box(0.05, 0.75, 0.06), wood, { pos: [0, 0.15, 0], parent: g });
  mesh(G.box(0.07, 0.28, 0.07), wood, { pos: [0, -0.33, 0.0], parent: g });
  mesh(G.cyl(0.013, 0.013, 0.55, 8), metal, { pos: [0, 0.78, 0], parent: g });
  mesh(G.cone(0.01, 0.45, 4), toon(0x9a9aa2), { pos: [0, 1.25, 0.02], parent: g });
  mesh(G.box(0.02, 0.08, 0.04), metal, { pos: [0.03, 0.05, 0], parent: g });
  return g;
}
export function makeLantern(scene, parent) {
  const g = group(parent, { pos: [0, -0.18, 0.02] });
  const metal = toon(0x2b2b2b);
  mesh(G.cyl(0.06, 0.07, 0.03, 12), metal, { pos: [0, -0.1, 0], parent: g });
  mesh(G.cyl(0.05, 0.05, 0.14, 12), new THREE.MeshBasicMaterial({ color: 0xffd28a }), { pos: [0, 0, 0], parent: g, cast: false });
  mesh(G.cone(0.065, 0.06, 12), metal, { pos: [0, 0.1, 0], parent: g });
  mesh(G.tor(0.04, 0.006, 6, 16), metal, { pos: [0, 0.17, 0], parent: g });
  for (const a of [0, 1.57, 3.14, 4.71]) mesh(G.box(0.008, 0.16, 0.008), metal, { pos: [Math.cos(a) * 0.055, 0, Math.sin(a) * 0.055], parent: g });
  const light = new THREE.PointLight(0xffb45a, 6, 7, 1.6);
  light.position.set(0, 0, 0); g.add(light);
  glowSprite(scene, g, 0xffb050, 0.7);
  g.userData.light = light;
  return g;
}
function glowSprite(scene, parent, color, size) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size); parent.add(s); fx(scene, s);
  return s;
}
export function makeBundle(parent, texture, size = 1) {
  const g = group(parent, { pos: [0, -0.2 * size, 0.05] });
  const m = texture ? toon(0xffffff, { map: texture }) : toon(0xd9cfb8);
  mesh(G.sph(0.22 * size, 14, 10), m, { scale: [1.1, 0.85, 0.9], parent: g });
  mesh(G.cone(0.08 * size, 0.18 * size, 8), m, { pos: [0, 0.2 * size, 0], parent: g });
  mesh(G.cone(0.06 * size, 0.16 * size, 8), m, { pos: [0.08 * size, 0.2 * size, 0], rot: [0, 0, -0.6], parent: g });
  return g;
}

// Presets for the cast
export const CAST = {
  tata: (scene) => new Character(scene, { name: 'tata', kind: 'man', seed: 11, skin: 0xd9a27c, hair: 0x2b1d14, mustache: true, shirtTex: T.embroideredCloth({ seed: 31, bands: [0.12, 0.62] }), pants: 0x2a2622, vest: 0x5a3a22, boots: 0x1f1712, cheeks: false }),
  mama: (scene) => new Character(scene, { name: 'mama', kind: 'woman', seed: 12, skin: 0xebbd9a, hair: 0x3b2618, hat: 'scarf', scarfTex: T.floralScarf({ base: '#3a2a4a', flower: '#e5b84a', leaf: '#5e8a46' }), shirtTex: T.embroideredCloth({ seed: 32, thread: ['#a61d1d', '#203a6a'], bands: [0.15, 0.7] }), skirtTex: T.fabric({ base: '#2b2a3a', check: '#5a1e2a' }), apron: T.embroideredCloth({ seed: 34, base: '#1b1b1b', thread: ['#b52a2a', '#d9a441'], bands: [0.2, 0.55, 0.85] }), boots: 0x2a1d15, cheeks: true }),
  vasilica: (scene) => new Character(scene, { name: 'vasilica', kind: 'boy', seed: 13, height: 0.55, skin: 0xf0c6a4, hair: 0xc9a25a, hairStyle: 'messy', shirtTex: T.embroideredCloth({ seed: 35, bands: [0.18] }), pants: 0x4a3a2a, barefoot: true, cheeks: true }),
  ofiter: (scene) => new Character(scene, { name: 'ofiter', kind: 'man', seed: 14, skin: 0xe2b090, hair: 0x1e1a18, hat: 'furazhka', shirt: 0x7a7550, pants: 0x1f2a4a, uniform: true, holster: true, boots: 0x121010, tabs: 0x8a1a1a }),
  soldat: (scene, seed = 15, opts = {}) => new Character(scene, { name: 'soldat', kind: 'man', seed, skin: SKIN[seed % SKIN.length], hair: 0x3a2a1e, hat: 'pilotka', shirt: 0x6f6b48, pants: 0x5d5a3c, uniform: true, boots: 0x161210, rifle: true, ...opts }),
  activist: (scene) => new Character(scene, { name: 'activist', kind: 'man', seed: 16, skin: 0xd8a888, hair: 0x2a2018, hat: 'kepka', hatColor: 0x2b2b30, shirt: 0x3a3836, pants: 0x262428, armband: true, lantern: true, paper: true, boots: 0x161210, mustache: false }),
};

// random villager for crowds
export function villager(scene, seed, o = {}) {
  const r = rng(seed * 97 + 5);
  const kinds = ['man', 'woman', 'woman', 'old_woman', 'old_man', 'girl', 'boy'];
  const kind = o.kind || kinds[(r() * kinds.length) | 0];
  const female = kind.includes('woman') || kind === 'girl';
  const old = kind.startsWith('old');
  const scarfs = [T.floralScarf({ base: '#5b1a1a' }), T.floralScarf({ base: '#1d2a44', flower: '#d9603b' }), T.floralScarf({ base: '#2d3a24', flower: '#efe0b0' }), T.floralScarf({ base: '#3a2a4a' })];
  const shirts = [T.embroideredCloth({ seed: 40 }), T.embroideredCloth({ seed: 41, thread: ['#203a6a', '#1c1515'] }), T.embroideredCloth({ seed: 42, base: '#e9e0cc', thread: ['#2e6a2a', '#a61d1d'] })];
  const c = new Character(scene, {
    kind: kind === 'old_man' ? 'man' : kind === 'old_woman' ? 'woman' : kind,
    seed: seed + 100,
    height: kind === 'girl' || kind === 'boy' ? 0.55 + r() * 0.12 : 0.92 + r() * 0.1,
    hair: old ? 0xd8d4cc : [0x2b1d14, 0x3b2618, 0x5a3a22, 0x1e1a18][(r() * 4) | 0],
    hat: female ? (r() < 0.85 ? 'scarf' : undefined) : ['straw', 'kushma', 'kepka', undefined][(r() * 4) | 0],
    scarfTex: scarfs[(r() * scarfs.length) | 0],
    shirtTex: shirts[(r() * shirts.length) | 0],
    skirtTex: female ? T.fabric({ base: ['#2b2a3a', '#3a2a22', '#1f2a22', '#4a2a2a'][(r() * 4) | 0] }) : undefined,
    apron: female && r() < 0.6 ? T.embroideredCloth({ seed: 50 + ((r() * 5) | 0), base: '#1b1b1b', thread: ['#b52a2a', '#d9a441'] }) : undefined,
    pants: [0x2a2622, 0x3a3020, 0x2c2c2c][(r() * 3) | 0],
    vest: !female && r() < 0.5 ? [0x5a3a22, 0x2a2420, 0x4a3420][(r() * 3) | 0] : undefined,
    mustache: !female && r() < 0.7,
    beard: kind === 'old_man' && r() < 0.8 ? 0xe0dcd4 : undefined,
    bundle: o.bundle !== undefined ? o.bundle : (r() < 0.6 ? 0.8 + r() * 0.5 : 0),
    bundleTex: [T.floralScarf({ base: '#6a2a1a' }), T.stripedRug({ seed: 60 }), T.fabric({ base: '#d9cfb8', check: '#7a2a2a' })][(r() * 3) | 0],
    barefoot: (kind === 'boy' || kind === 'girl') && r() < 0.5,
    hairStyle: kind === 'girl' ? 'braids' : female ? 'bun' : 'short',
    cheeks: kind === 'girl' || kind === 'boy',
    ...o,
  });
  c.kind = kind;
  return c;
}
