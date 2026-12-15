// The film: every shot with camera, character animation and grade, keyed to the global timeline.
import * as THREE from 'three';
import { toon, camLook, V, seg, smooth, lerp, clamp, easeInOut, easeOut, easeIn, noise1, vlerp } from './lib/core.js';
import { walk } from './lib/chars.js';
import { talk, idle, sit, lieSide, handheld, kick, look } from './anim.js';
import { buildInterior } from './sets/interior.js';
import { buildVillage } from './sets/village.js';
import { buildRoad } from './sets/road.js';
import { buildStation } from './sets/station.js';
import { buildWagon } from './sets/wagon.js';
import { buildSiberia } from './sets/siberia.js';
import { buildMuseum } from './sets/museum.js';

export const BUILDERS = { interior: buildInterior, village: buildVillage, road: buildRoad, station: buildStation, wagon: buildWagon, siberia: buildSiberia, museum: buildMuseum };

const G_NIGHT = { exposure: 1.4, contrast: 1.06, saturation: 0.95, tint: [0.86, 0.95, 1.18], lift: [0.012, 0.016, 0.03], vignette: 0.42 };
const G_LAMP = { exposure: 1.05, contrast: 1.06, saturation: 1.0, tint: [1.07, 1.0, 0.9], lift: [0.01, 0.008, 0.005], vignette: 0.4 };
const mix = (a, b, k) => { const o = {}; for (const key of Object.keys(a)) { const va = a[key], vb = b[key] ?? va; o[key] = Array.isArray(va) ? va.map((v, i) => lerp(v, vb[i], k)) : lerp(va, vb, k); } return o; };
const KNOCKS = [13.3, 13.68, 14.07, 14.47, 21.75, 22.13, 22.49, 22.84];
const knockAmt = (t) => KNOCKS.reduce((a, k) => a + (t >= k && t < k + 0.25 ? 1 - (t - k) / 0.25 : 0), 0);

// ---------------------------------------------------------------- interior world state
function hideAll(S) { for (const c of Object.values(S.ch)) c.root.visible = false; for (const l of S.lanterns || []) l.visible = false; for (const c of S.crowd || []) c.root.visible = false; if (S.pov) S.pov.hide(); }
const LAMP_ON = 19.45;
function interiorState(S, t) {
  hideAll(S);
  S.lamp.position.set(0.25, 0.81, 0.3);
  const lamp = smooth(seg(t, LAMP_ON, LAMP_ON + 0.6));
  S.lamp.userData.set(lamp, t, 0.95);
  S.fill.intensity = lamp * 2.6;
  S.kidsFill.intensity = 2.0 * (1 - lamp * 0.7); S.doorFill.intensity = 1.2 * (1 - lamp);
  S.moonL.intensity = 2.2 - lamp * 0.9;
  S.moonBeam.material.opacity = 0.07 * (1 - lamp * 0.6);
  S.hemi.intensity = 0.9 + lamp * 0.25;
  // headlights sweep 9.0–12.6, then stay on the house
  const hk = smooth(seg(t, 8.8, 12.8));
  const px = lerp(-16, 2.5, hk), pz = lerp(14, 11, hk);
  S.head.position.set(px, 1.3, pz);
  const win = new THREE.Vector3(-1.3, 1.45, 2.6);
  const dir = win.clone().sub(S.head.position).normalize();
  S.head.target.position.copy(win).addScaledVector(dir, 6);
  S.head.intensity = t < 8.6 ? 0 : clamp((t - 8.6) * 2, 0, 1) * (t < 24 ? 140 : 90);
  // truck in yard (visible through the door later)
  S.truck.position.set(2.5, 0, 9.5); S.truck.rotation.y = Math.PI;
  S.truck.userData.lights.forEach((l) => (l.intensity = t > 23 ? 40 : 0));
  // door
  const dk = easeOut(seg(t, 24.1, 24.9));
  S.door.userData.hinge.rotation.y = dk * 1.45 + (t < 24.1 ? Math.sin(t * 90) * 0.012 * knockAmt(t) : 0);
  S.doorDust.material.opacity = clamp(knockAmt(t), 0, 1) * 0.5;
  S.doorDust.userData.update(t * 3, 'snow', 2);
  // window glare from headlights
  S.window.userData.glass.material.color.setHex(t > 9.5 ? 0xfff0c0 : 0x1a2a4a);
  S.window.userData.glass.material.opacity = t > 9.5 ? 0.35 * clamp((t - 9.5) * 2, 0, 1) : 0.25;
  // doll stays on the bed until grabbed
  S.doll.visible = t < 45.0;
  // soldiers waiting in the yard
  S.ch.sold1.at(3.4, 0, 6.5, Math.PI + 0.4); idle(S.ch.sold1, t, { armR: { sh: [-0.3, 0, 0.1], el: -1.2 } });
  S.ch.sold2.at(0.6, 0, 6.0, Math.PI - 0.3); idle(S.ch.sold2, t + 3, { armR: { sh: [-0.3, 0, 0.1], el: -1.2 } });
  if (t < 24) { S.ch.sold1.root.visible = false; S.ch.sold2.root.visible = false; }
  return lamp;
}
function kidsInBed(S, t, o = {}) {
  const v = S.ch.vas;
  if (o.vasSit) {
    v.at(-2.25, 0.56, -2.12, 0.6);
    sit(v, t, { drop: -v.dims.legLen, knee: 0.1, armR: { sh: [-0.9, 0.2, -0.3], el: -1.3 }, armL: { sh: [-0.9, -0.2, -0.3], el: -1.3 }, head: o.vasHead || [0.1, -0.3, 0] });
  } else {
    lieSide(v, -1.78, 0.68, -2.12);
    v.setPose({ spine: [0.25, 0, 0], head: [0.2, 0, 0], armR: { sh: [-1.0, 0, 0.1], el: -1.2 }, armL: { sh: [-0.9, 0, 0], el: -1.4 }, legR: { hip: -0.7, knee: 1.0 }, legL: { hip: -0.6, knee: 1.1 } });
    v.breathe(t, 2);
  }
}

// match flame in Tata's hand
function matchFx(S, t) {
  if (!S.match) {
    S.match = new THREE.Group();
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd080 }));
    f.scale.set(0.8, 1.6, 0.8); S.match.add(f);
    S.matchL = new THREE.PointLight(0xffa050, 0, 4, 1.5); S.match.add(S.matchL);
    S.ch.tata.arms[0].hand.add(S.match); S.match.position.set(0, -0.08, 0.06);
    S.scene.userData.fx.push(f);
  }
  const on = t > 19.05 && t < 20.2;
  S.match.visible = on;
  S.matchL.intensity = on ? (t < 19.15 ? 6 : 2.5 + Math.sin(t * 40) * 0.4) : 0;
}

// ---------------------------------------------------------------- shots
export const SHOTS = [];
const shot = (t0, t1, set, fn) => SHOTS.push({ t0, t1, set, fn });

// SH1 — village establishing shot
shot(0, 4.0, 'village', (S, t, lt) => {
  hideAll(S);
  S.setWindows(0, t);
  S.house.userData.door.userData.hinge.rotation.y = 0;
  S.truck.position.set(-60, 0, 14);
  S.truck.userData.lights.forEach((l) => (l.intensity = 0));
  const k = easeInOut(seg(t, 0, 4));
  S.gate.userData.open(0);
  camLook(S.cam, V(lerp(2.6, 1.0, k), lerp(2.1, 1.6, k), lerp(19.6, 15.2, k)), V(0, 1.9, 0));
  handheld(S.cam, t, 0.6);
  return { ...G_NIGHT, exposure: 1.5, fade: 1 - seg(t, 0, 0.7) };
});
// SH2a — lying in bed, little brother asleep
shot(4.0, 6.1, 'interior', (S, t, lt) => {
  interiorState(S, t); kidsInBed(S, t);
  S.ch.vas.face({ blink: 1, mouth: 0.1 });
  camLook(S.cam, V(-2.5, 0.86, -1.42), V(-2.47, 0.7, -2.12), 0.15);
  handheld(S.cam, t, 0.4);
  return { ...G_NIGHT, fade: 1 - seg(lt, 0, 0.5) };
});
// SH2b — the wall clock, past two
shot(6.1, 8.0, 'interior', (S, t, lt) => {
  interiorState(S, t);
  const k = seg(lt, 0, 1.9);
  camLook(S.cam, V(1.42, 1.62, lerp(-1.75, -1.95, k)), V(1.45, 1.74, -2.55));
  return { ...G_NIGHT, exposure: 1.25 };
});
// SH3a — engine heard: light crawls across the wall
shot(8.0, 10.2, 'interior', (S, t, lt) => {
  interiorState(S, t); kidsInBed(S, t);
  S.ch.vas.face({ blink: 1 });
  const hp = S.head.position, win = new THREE.Vector3(-1.3, 1.45, 2.6);
  const d = win.clone().sub(hp); const s = (-2.6 - win.z) / d.z; const patch = win.clone().addScaledVector(d, s);
  patch.x = clamp(patch.x, -2.4, 3.0);
  camLook(S.cam, V(-2.5, 0.86, -1.5), V(lerp(0.8, patch.x, 0.7), 1.55, -2.6), 0.08);
  handheld(S.cam, t, 0.5);
  return G_NIGHT;
});
// SH3b — sitting up, headlights blaze through the window
shot(10.2, 13.3, 'interior', (S, t, lt) => {
  interiorState(S, t);
  kidsInBed(S, t, { vasSit: t > 12.3, vasHead: [0, -0.5, 0] });
  if (t > 12.3) talk(S.ch.vas, 0, t, { brow: 0.8, look: [-0.5, 0] }); else S.ch.vas.face({ blink: 1 });
  const up = easeOut(seg(lt, 0, 0.6));
  camLook(S.cam, V(-2.45, lerp(0.85, 1.05, up), -1.55), V(-1.3, 1.35, 2.6));
  handheld(S.cam, t, 1.0);
  S.pov.set('L', { pos: [-0.2, -0.33, -0.42], rot: [-0.6, 0.3, 0.2] });
  return { ...G_NIGHT, bloomK: 1.2 };
});
// SH4a — the door: banging
shot(13.3, 14.7, 'interior', (S, t, lt) => {
  interiorState(S, t);
  camLook(S.cam, V(0.85, 1.2, 0.75), V(1.7, 1.15, 2.6));
  KNOCKS.forEach((k) => kick(S.cam, t, k, 0.02));
  return { ...G_NIGHT, flash: knockAmt(t) * 0.08 };
});
// SH4b — POV from bed, voices outside, lantern passing the window
shot(14.7, 16.6, 'interior', (S, t, lt) => {
  interiorState(S, t);
  kidsInBed(S, t, { vasSit: true, vasHead: [0.05, 0.4, 0] });
  talk(S.ch.vas, 0, t, { brow: 1, look: [0.6, 0] });
  S.ch.activist.at(lerp(-2.2, -0.9, seg(t, 14.7, 16.6)), 0, 3.7, Math.PI - 0.2);
  idle(S.ch.activist, t, { armL: { sh: [-0.6, 0, 0.1], el: -0.4 } });
  camLook(S.cam, V(-2.4, 1.05, -1.5), V(0.4, 1.3, 2.6));
  handheld(S.cam, t, 1.2);
  return G_NIGHT;
});
// SH5a — Mama sits up: "Ioane... cine bate la ora asta?"
shot(16.6, 18.3, 'interior', (S, t, lt) => {
  interiorState(S, t);
  const m = S.ch.mama;
  m.at(2.72, 0.58, -0.42, Math.PI);
  sit(m, t, { drop: -m.dims.legLen, knee: 0.05, head: [0.05, 0.5, 0], armR: { sh: [-0.4, 0, 0.1], el: -0.9 }, armL: { sh: [-0.7, 0, -0.1], el: -1.3 } });
  talk(m, window.__mouth('mama', t), t, { brow: 0.8, look: [0.7, 0] });
  const ta = S.ch.tata; ta.at(2.2, 0.45, -1.65, -Math.PI / 2); sit(ta, t, { head: [0.1, -0.3, 0] }); talk(ta, 0, t, { brow: 0.4 });
  camLook(S.cam, V(1.7, 1.3, -1.35), V(2.72, 1.36, -0.5));
  handheld(S.cam, t, 0.5);
  return G_NIGHT;
});
// SH5b — Tata gets up and crosses the dark room
shot(18.3, 19.3, 'interior', (S, t, lt) => {
  interiorState(S, t);
  kidsInBed(S, t, { vasSit: true }); talk(S.ch.vas, 0, t, { brow: 1, look: [0.6, 0] });
  const m = S.ch.mama; m.at(2.72, 0.58, -0.42, Math.PI - 0.4); sit(m, t, { drop: -m.dims.legLen, knee: 0.05, head: [0.05, 0.3, 0] }); talk(m, 0, t, { brow: 0.8 });
  const ta = S.ch.tata; const k = seg(t, 18.3, 19.3);
  ta.at(lerp(1.9, 1.2, k), 0, lerp(-1.6, -0.05, k), look([1.9, -1.6], [1.2, -0.05]));
  walk(ta, t * 8, 0.8); ta.face({ blink: ta.autoBlink(t), brow: 0.4 });
  camLook(S.cam, V(-2.35, 1.05, -1.5), V(1.4, 1.2, -0.4));
  handheld(S.cam, t, 0.8);
  return G_NIGHT;
});
// SH6a — the match, the lamp: "Stați liniștiți."
shot(19.3, 21.7, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t); matchFx(S, t);
  const ta = S.ch.tata; ta.at(1.15, 0, -0.02, -1.25);
  const lighting = t < 19.8;
  idle(ta, t, { lean: lighting ? 0.25 : 0.05, head: lighting ? [0.4, 0, 0] : [0.05, -0.55, 0], armR: lighting ? { sh: [-0.9, 0.2, -0.2], el: -0.9 } : { sh: [0.05, 0, 0], el: -0.3 }, armL: lighting ? { sh: [-0.7, -0.3, -0.1], el: -1.0 } : { sh: [0.05, 0, 0], el: -0.2 } });
  talk(ta, window.__mouth('tata', t), t, { brow: 0.5, look: [-0.6, 0.1] });
  camLook(S.cam, V(-0.35, 1.12, -0.95), V(1.1, 1.5, -0.02));
  handheld(S.cam, t, 0.5);
  return mix(G_NIGHT, G_LAMP, lamp);
});
// SH6b — banging again; Tata goes to the door: "Mă duc eu să deschid."
shot(21.7, 24.1, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  kidsInBed(S, t, { vasSit: true }); talk(S.ch.vas, 0, t, { brow: 1, look: [0.6, 0], cry: 0.5 });
  const m = S.ch.mama; m.at(2.72, 0.58, -0.42, Math.PI + 0.6); sit(m, t, { drop: -m.dims.legLen, knee: 0.05, head: [0.05, 0.1, 0], armR: { sh: [-0.9, 0, 0.2], el: -1.5 }, armL: { sh: [-0.9, 0, 0.2], el: -1.5 } }); talk(m, 0, t, { brow: 1 });
  const ta = S.ch.tata;
  const k = seg(t, 22.7, 24.0);
  if (k <= 0) { ta.at(1.15, 0, -0.02, -1.25 + seg(t, 21.8, 22.2) * 1.5); idle(ta, t, { head: [0, 0.6 * seg(t, 21.8, 22.1), 0] }); }
  else { ta.at(lerp(1.15, 1.7, k), 0, lerp(-0.02, 1.9, k), look([1.15, 0], [1.7, 1.9])); walk(ta, t * 8, 0.8 * (k < 1 ? 1 : 0)); }
  talk(ta, window.__mouth('tata', t), t, { brow: 0.4 });
  camLook(S.cam, V(-2.35, 1.05, -1.45), V(1.3, 1.15, 1.2));
  KNOCKS.forEach((kk) => kick(S.cam, t, kk, 0.012));
  handheld(S.cam, t, 0.8);
  return { ...mix(G_NIGHT, G_LAMP, lamp), flash: knockAmt(t) * 0.05 };
});
// SH7a — the door opens: NKVD officer, soldiers, the activist with lantern
function doorParty(S, t, o = {}) {
  const of = S.ch.ofiter; of.at(o.ofX ?? 1.62, 0, o.ofZ ?? 3.35, Math.PI + (o.ofRy || 0));
  idle(of, t, o.ofPose || { armR: { sh: [0.05, 0, 0], el: -0.3 }, armL: { sh: [0.1, 0, -0.1], el: -1.6 } });
  talk(of, window.__mouth('ofiter', t), t, { angry: 1, teeth: true, look: o.ofLook || [0, 0.1] });
  const ac = S.ch.activist; ac.at(o.acX ?? 2.35, 0, o.acZ ?? 3.65, Math.PI - 0.35 + (o.acRy || 0));
  idle(ac, t + 2, o.acPose || { armL: { sh: [-0.5, 0, 0.1], el: -0.3 }, armR: { sh: [-0.3, 0, 0.1], el: -1.2 } });
  talk(ac, window.__mouth('activist', t), t, { angry: 0.3, look: o.acLook || [0, 0.1] });
  const s3 = S.ch.sold3; s3.at(o.s3X ?? 0.95, 0, o.s3Z ?? 3.9, Math.PI + 0.25);
  idle(s3, t + 5, { armR: { sh: [-0.3, 0, 0.1], el: -1.2 } }); talk(s3, 0, t, { angry: 0.6 });
}
shot(24.1, 25.3, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  doorParty(S, t);
  const ta = S.ch.tata; ta.at(1.7, 0, 1.9, 0); idle(ta, t, { head: [-0.05, 0, 0] }); talk(ta, 0, t);
  camLook(S.cam, V(0.95, 1.08, -0.65), V(1.7, 1.35, 2.6));
  handheld(S.cam, t, 1.0);
  return { ...mix(G_NIGHT, G_LAMP, lamp), bloomK: 0.8 };
});
// SH7b — officer over Tata's shoulder: "Чобану Ион?"
shot(25.3, 26.3, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  doorParty(S, t, { ofLook: [0, -0.1] });
  const ta = S.ch.tata; ta.at(1.7, 0, 1.9, 0); idle(ta, t); talk(ta, 0, t);
  camLook(S.cam, V(1.25, 1.72, 1.35), V(1.62, 1.62, 3.35));
  handheld(S.cam, t, 0.6);
  return { ...mix(G_NIGHT, G_LAMP, lamp), bloomK: 0.6 };
});
// SH7c — reverse: Tata answers "Eu sunt."
shot(26.3, 28.2, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  doorParty(S, t);
  const ta = S.ch.tata; ta.at(1.7, 0, 1.9, 0); idle(ta, t, { head: [0.05, 0, 0] });
  talk(ta, window.__mouth('tata', t), t, { brow: 0.6, look: [0.1, 0.1] });
  camLook(S.cam, V(2.0, 1.72, 3.55), V(1.7, 1.55, 1.9));
  handheld(S.cam, t, 0.5);
  return mix(G_NIGHT, G_LAMP, lamp);
});
// SH8a — the activist reads: "Sunteți pe listă..."
shot(28.2, 30.4, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  const k = seg(t, 28.2, 28.9);
  doorParty(S, t, { acX: lerp(2.3, 1.75, k), acZ: lerp(3.5, 2.05, k), acRy: 0.35, ofX: 2.3, ofZ: 3.2, acPose: { armL: { sh: [-0.55, 0, 0.15], el: -0.3 }, armR: { sh: [-1.1, 0.2, 0], el: -0.6, hand: [0.4, 0, 0] } }, acLook: [0.2, 0.3] });
  const ta = S.ch.tata; ta.at(1.5, 0, 0.95, 0.3); idle(ta, t); talk(ta, 0, t, { brow: 0.6 });
  camLook(S.cam, V(0.82, 1.5, 1.3), V(1.75, 1.62, 2.05));
  handheld(S.cam, t, 0.6);
  return mix(G_NIGHT, G_LAMP, lamp);
});
// SH8b — the list (overlay), activist still talking
shot(30.4, 34.2, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  doorParty(S, t, { acX: 1.75, acZ: 2.05, acRy: 0.35, ofX: 2.3, ofZ: 3.2, acPose: { armL: { sh: [-0.55, 0, 0.15], el: -0.3 }, armR: { sh: [-1.1, 0.2, 0], el: -0.6, hand: [0.4, 0, 0] } }, acLook: [0.2, 0.3] });
  const ta = S.ch.tata; ta.at(1.3, 0, 1.15, 0.2); idle(ta, t); talk(ta, 0, t, { brow: 0.8 });
  camLook(S.cam, V(0.5, 1.05, 0.2), V(1.75, 1.55, 2.05));
  handheld(S.cam, t, 0.5);
  return { ...mix(G_NIGHT, G_LAMP, lamp), exposure: 0.85, saturation: 0.8 };
});
// SH9a — Tata: "Ce listă? Ce-am făcut noi?"
shot(34.2, 35.9, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  doorParty(S, t, { acX: 1.75, acZ: 2.05, acRy: 0.35, ofX: 2.3, ofZ: 3.2 });
  const ta = S.ch.tata; ta.at(1.3, 0, 1.15, 0.35); idle(ta, t, { armR: { sh: [-0.5, 0.3, 0.2], el: -0.9 }, armL: { sh: [-0.5, -0.3, 0.2], el: -0.9 } });
  talk(ta, window.__mouth('tata', t), t, { brow: 1, look: [0.3, 0.1] });
  camLook(S.cam, V(1.95, 1.55, 1.75), V(1.3, 1.6, 1.15));
  handheld(S.cam, t, 0.7);
  return mix(G_NIGHT, G_LAMP, lamp);
});
// SH9b — the officer steps in: "Не разговаривать! Собирайтесь!" (low angle)
shot(35.9, 38.6, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  const k = easeOut(seg(t, 35.9, 36.5));
  doorParty(S, t, { acX: 2.35, acZ: 2.3, ofX: lerp(2.3, 1.7, k), ofZ: lerp(3.2, 1.95, k), ofLook: [-0.2, -0.4],
    ofPose: { armR: { sh: [-1.35, -0.2, -0.1], el: -0.15 }, armL: { sh: [0.1, 0, -0.1], el: -1.6 }, head: [-0.15, 0.1, 0] } });
  const ta = S.ch.tata; ta.at(2.35, 0, 1.0, -0.6); idle(ta, t); talk(ta, 0, t, { brow: 1 });
  camLook(S.cam, V(1.0, 0.95, 0.4), V(1.7, 1.75, 1.95));
  handheld(S.cam, t, 1.3);
  kick(S.cam, t, 36.4, 0.015, 0.3);
  return { ...mix(G_NIGHT, G_LAMP, lamp), contrast: 1.15 };
});
// SH10 — packing montage
function mamaPacking(S, t, o = {}) {
  const m = S.ch.mama;
  m.at(o.x ?? -0.85, 0, o.z ?? 0.38, o.ry ?? Math.PI / 2);
  const sw = Math.sin(t * 7);
  idle(m, t, { lean: 0.35, head: [0.45, 0, 0], armR: o.armR || { sh: [-1.0 + sw * 0.2, 0.1, 0], el: -0.5 }, armL: o.armL || { sh: [-1.0 - sw * 0.2, -0.1, 0], el: -0.5 } });
  talk(m, 0, t, { brow: 1, cry: 0.7, look: [0, -0.6] });
}
function sheet(S, t) {
  if (!S.sheet) {
    S.sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.95), toon(0xf2ece0));
    S.sheet.rotation.x = -Math.PI / 2; S.sheet.position.set(-0.2, 0.835, 0.4); S.sheet.receiveShadow = false; S.scene.add(S.sheet);
    S.sheetStuff = new THREE.Group(); S.scene.add(S.sheetStuff);
    const cols = [0x7a1e1e, 0x2c4e7a, 0xd8b25a, 0x3f6d3a, 0xe9dfc9];
    for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), toon(cols[i % 5])); b.scale.set(1.3, 0.45, 1); b.position.set(-0.45 + (i % 4) * 0.17, 0.9, 0.22 + Math.floor(i / 4) * 0.3); b.castShadow = true; S.sheetStuff.add(b); }
  }
  const k = easeOut(seg(t, 38.7, 39.3));
  S.sheet.visible = t > 38.7 && t < 44; S.sheet.scale.set(Math.max(0.01, k), Math.max(0.01, k), 1);
  if (S.sheet.visible) S.lamp.position.set(0.62, 0.81, 0.12); else S.lamp.position.set(0.25, 0.81, 0.3);
  S.sheetStuff.visible = S.sheet.visible;
  S.sheetStuff.children.forEach((b, i) => { const a = seg(t, 39.4 + i * 0.22, 39.6 + i * 0.22); b.visible = a > 0; b.position.y = 0.9 + (1 - a) * 0.4; });
}
shot(38.6, 41.1, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t); sheet(S, t);
  S.bread.position.set(-0.15, 0.82, 0.38);
  mamaPacking(S, t);
  const ta = S.ch.tata; ta.at(1.35, 0, 1.2, -2.3); idle(ta, t, { head: [0.3, 0, 0], armR: { sh: [-0.8, 0, 0], el: -0.8 }, armL: { sh: [-0.8, 0, 0], el: -0.8 } }); talk(ta, 0, t, { brow: 0.8 });
  camLook(S.cam, V(0.95, 2.05, -0.55), V(0.05, 0.85, 0.4));
  handheld(S.cam, t, 1.2);
  return mix(G_NIGHT, G_LAMP, lamp);
});
shot(41.1, 41.8, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t); sheet(S, t);
  const k = easeInOut(seg(t, 41.1, 41.6));
  S.bread.position.set(lerp(-0.45, 0.05, k), 0.86 + Math.sin(k * Math.PI) * 0.25, lerp(0.5, 0.42, k));
  mamaPacking(S, t, { armR: { sh: [-1.2, 0.2, 0], el: -0.3 }, armL: { sh: [-1.0, -0.1, 0], el: -0.4 } });
  camLook(S.cam, V(0.35, 1.28, -0.2), V(0.0, 0.88, 0.42));
  return mix(G_NIGHT, G_LAMP, lamp);
});
shot(41.8, 42.5, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  const k = easeIn(seg(t, 41.9, 42.4));
  S.pillows.slice(0, 2).forEach((p, i) => { p.position.set(2.62 + (i ? 0.22 : -0.22) - k * 0.9, 0.64 + Math.sin(k * Math.PI) * 0.3, -0.32 + k * 0.2); p.rotation.z = k * 0.8; });
  const m = S.ch.mama; m.at(1.85, 0, 0.05, Math.PI / 2 + 0.6);
  idle(m, t, { lean: 0.4, head: [0.3, 0, 0], armR: { sh: [-1.3, 0, 0], el: -0.3 }, armL: { sh: [-1.2, 0, 0], el: -0.3 } }); talk(m, 0, t, { brow: 1, cry: 0.7 });
  camLook(S.cam, V(1.0, 1.45, -1.6), V(2.5, 0.75, -0.4));
  handheld(S.cam, t, 1.2);
  return mix(G_NIGHT, G_LAMP, lamp);
});
shot(42.5, 44.0, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  S.pillows.slice(0, 2).forEach((p, i) => p.position.set(-5, -5, -5));
  const k = easeInOut(seg(t, 42.9, 43.8));
  S.icon.position.set(2.82 - k * 0.35, 1.95 - k * 0.35, -2.3 + k * 0.35);
  const m = S.ch.mama; m.at(2.1, 0, -1.95, 2.02);
  idle(m, t, { head: [-0.2 + k * 0.3, 0, 0], armR: { sh: [-2.3 + k * 0.9, 0, 0.1], el: -0.4 }, armL: { sh: [-2.3 + k * 0.9, 0, 0.1], el: -0.4 } });
  talk(m, 0, t, { brow: 1, cry: 1, look: [0, 0.5 - k] });
  camLook(S.cam, V(2.55, 1.5, -0.95), V(2.6, 1.75, -2.25));
  handheld(S.cam, t, 0.6);
  return mix(G_NIGHT, G_LAMP, lamp);
});
// SH11 — POV: grabbing the rag doll
shot(44.0, 46.0, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  S.icon.position.set(2.82, 1.95, -2.3);
  const cam = S.cam;
  camLook(cam, V(-1.05, 1.0, -1.05), V(-1.4, 0.6, -1.65));
  handheld(cam, t, 0.5);
  const reach = easeInOut(seg(t, 44.15, 44.8)), lift = easeInOut(seg(t, 44.95, 45.7));
  // hand path in camera space: rest → doll → chest
  const doll = S.doll.position.clone(); cam.updateMatrixWorld(); const dollC = cam.worldToLocal(doll.clone());
  const rest = new THREE.Vector3(0.18, -0.4, -0.35), chest = new THREE.Vector3(0.0, -0.22, -0.3);
  const p = lift > 0 ? dollC.clone().lerp(chest, lift) : rest.clone().lerp(dollC.clone().add(new THREE.Vector3(0.0, 0.03, 0.04)), reach);
  S.pov.set('R', { pos: p.toArray(), rot: [-0.5 - lift * 0.4, 0.3, 0.3] });
  if (!S.povDoll) { S.povDoll = S.doll.clone(); cam.add(S.povDoll); }
  S.povDoll.visible = t >= 45.0;
  S.doll.visible = t < 45.0;
  S.povDoll.position.copy(p).add(new THREE.Vector3(0, 0.02, -0.03));
  S.povDoll.rotation.set(0.2, 0.3 - lift * 0.3, 0.2);
  S.povDoll.scale.setScalar(1.3);
  if (lift > 0.6) S.pov.set('L', { pos: [-0.12, -0.26, -0.32], rot: [-0.4, -0.5, -0.5] });
  return mix(G_NIGHT, G_LAMP, lamp);
});
// SH12a — Vasilică cries: "Mamă... unde ne duc?"
shot(46.0, 48.1, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  if (S.povDoll) S.povDoll.visible = false;
  const v = S.ch.vas; v.at(-1.95, 0.56, -1.95, 0.9);
  sit(v, t, { drop: -v.dims.legLen, knee: 1.4, armR: { sh: [-0.3, 0, 0.1], el: -1.6, hand: [0, 0, 0] }, armL: { sh: [-0.3, 0, 0.1], el: -1.6 }, head: [-0.15, 0.2, 0] });
  talk(v, window.__mouth('vasilica', t), t, { brow: 1, cry: 1, look: [0.3, 0.4] });
  camLook(S.cam, V(-1.25, 1.02, -1.45), V(-1.92, 0.95, -1.95));
  handheld(S.cam, t, 0.5);
  return mix(G_NIGHT, G_LAMP, lamp);
});
// SH12b — Mama hugs him: "Nu știu, puiule. Nu știu."
shot(48.1, 50.6, 'interior', (S, t, lt) => {
  const lamp = interiorState(S, t);
  const v = S.ch.vas; v.at(-1.95, 0.56, -1.95, 0.9);
  sit(v, t, { drop: -v.dims.legLen, knee: 1.4, armR: { sh: [-1.2, 0.3, -0.1], el: -1.0 }, armL: { sh: [-1.2, -0.3, -0.1], el: -1.0 }, head: [0.1, 0.3, 0] });
  talk(v, 0, t, { brow: 1, cry: 1, noBlink: false });
  const m = S.ch.mama; m.at(-1.38, 0, -1.55, look([-1.38, -1.55], [-1.95, -1.95]));
  m.setPose({ spine: [0.3, 0, 0], head: [0.1, 0.25, 0], armR: { sh: [-1.25, 0.5, 0.1], el: -1.0 }, armL: { sh: [-1.25, -0.5, 0.1], el: -1.0 }, legR: { hip: 0, knee: 1.6 }, legL: { hip: -1.5, knee: 1.5 }, drop: -0.38 });
  talk(m, window.__mouth('mama', t), t, { brow: 1, cry: 0.8, look: [-0.3, 0] });
  camLook(S.cam, V(-0.75, 1.12, -0.75), V(-1.7, 0.95, -1.75));
  handheld(S.cam, t, 0.5);
  return { ...mix(G_NIGHT, G_LAMP, lamp), fade: seg(t, 50.3, 50.6) * 0.6 };
});

// ---------------------------------------------------------------- outside: the yard
function yardCrowd(S, t) {
  const r = (i) => (i * 7919 % 100) / 100;
  S.crowd.forEach((c, i) => {
    const x0 = -9 + i * 1.6 + r(i) * 0.8, z = 12.3 + (i % 3) * 1.1;
    const walking = i % 3 !== 0;
    const x = walking ? x0 + ((t * 0.9 + r(i) * 4) % 6) : x0;
    c.at(x, 0, z, walking ? Math.PI / 2 : Math.PI + (r(i) - 0.5));
    if (walking) walk(c, t * 7 + i, 0.8); else idle(c, t + i, { head: [0.3, 0, 0], armR: { sh: [-1.2, 0, 0.2], el: -1.4 }, armL: { sh: [-1.2, 0, 0.2], el: -1.4 } });
    c.face({ blink: c.autoBlink(t), brow: 1 }); c.cry(t + i, c.kind && c.kind.includes('woman') ? 1 : 0);
  });
  S.lanterns.forEach((l, i) => { const c = S.crowd[i * 4]; l.visible = true; l.position.copy(c.root.position).add(new THREE.Vector3(0.3, 0.9, 0.1)); });
}
shot(50.6, 55.0, 'village', (S, t, lt) => {
  hideAll(S);
  S.setWindows(1, t);
  S.truck.position.set(4.5, 0, 14); S.truck.rotation.y = -Math.PI / 2;
  S.truck.userData.lights.forEach((l) => (l.intensity = 60));
  yardCrowd(S, t);
  S.house.userData.door.userData.hinge.rotation.y = 1.3;
  S.gate.userData.open(1);
  const k = seg(t, 50.6, 55.0);
  const cz = lerp(3.4, 8.6, easeInOut(k));
  const step = Math.sin(t * 9) * 0.025;
  // family walking ahead
  const m = S.ch.mama; m.at(-0.35, 0, cz + 1.2, 0.15); walk(m, t * 9, 0.7, { armR: { sh: [-0.4, 0.2, 0.2], el: -0.5 }, armL: { sh: [-0.2, 0, 0], el: -1.5 } }); m.face({ blink: m.autoBlink(t), brow: 1 }); m.cry(t, 1);
  const v = S.ch.vas; v.at(-0.75, 0, cz + 1.1, 0.1); walk(v, t * 11, 0.8, { armL: { sh: [-0.6, 0, 0.3], el: -0.2 } }); v.face({ blink: v.autoBlink(t), brow: 1 }); v.cry(t + 1, 1);
  const ta = S.ch.tata; ta.at(0.75, 0, cz + 1.5, 0.05); walk(ta, t * 9 + 1, 0.7, { armR: { sh: [-0.15, 0, 0.15], el: -0.3 } }); S.tataBundle.visible = true; ta.face({ blink: ta.autoBlink(t), brow: 0.7 });
  S.ch.s1.at(1.7, 0, 10.8, Math.PI + 0.3); idle(S.ch.s1, t, { armR: { sh: [-0.3, 0, 0.1], el: -1.2 } }); talk(S.ch.s1, 0, t, { angry: 0.7 });
  S.ch.s2.at(-1.6, 0, 9.0, Math.PI - 0.6); idle(S.ch.s2, t + 1, { armR: { sh: [-0.3, 0, 0.1], el: -1.2 } }); talk(S.ch.s2, 0, t, { angry: 0.7 });
  S.ch.ofiter.at(5.8, 0, 12.2, Math.PI - 0.3); idle(S.ch.ofiter, t, { armR: { sh: [-1.2, 0.3, 0], el: -0.2 } }); talk(S.ch.ofiter, 0.3 + 0.3 * Math.sin(t * 9), t, { angry: 1, teeth: true });
  camLook(S.cam, V(0.15, 1.2 + step, cz), V(0.6, 1.25, cz + 8));
  handheld(S.cam, t, 1.5);
  return { ...G_NIGHT, exposure: 1.5, bloomK: 0.7, fade: 1 - seg(t, 50.6, 51.0) };
});
// SH14 — from the truck: the house for the last time
shot(55.0, 58.6, 'village', (S, t, lt) => {
  hideAll(S);
  S.setWindows(1, t);
  const k = easeIn(seg(t, 55.2, 58.6));
  const tx = 4.5 - k * 16;
  S.truck.position.set(tx, 0, 14); S.truck.rotation.y = -Math.PI / 2;
  S.truck.userData.lights.forEach((l) => (l.intensity = 60));
  S.gate.userData.open(1);
  S.house.userData.door.userData.hinge.rotation.y = 1.3;
  // soldier left on the porch, door open
  S.ch.s2.at(0.8, 0.3, 3.4, 0); idle(S.ch.s2, t, { armR: { sh: [-0.3, 0, 0.1], el: -1.2 } }); talk(S.ch.s2, 0, t);
  const m = S.ch.mama; m.at(tx + 1.0, 1.05, 13.35, Math.PI + 0.4);
  sit(m, t, { head: [0.0, 0.2, 0], armR: { sh: [-0.8, 0.3, 0], el: -1.0 }, armL: { sh: [-0.8, -0.3, 0], el: -1.0 } }); talk(m, 0, t, { brow: 1, cry: 1, look: [0, 0.2] });
  const v = S.ch.vas; v.at(tx + 0.8, 1.05, 13.75, Math.PI + 0.2); sit(v, t, { head: [0.2, 0.3, 0] }); talk(v, 0, t, { brow: 1, cry: 0.8 });
  camLook(S.cam, V(tx + 2.1, 2.0 + Math.sin(t * 13) * 0.01, 14.3), V(0, 1.6, 1.0));
  handheld(S.cam, t, 1.2);
  return { ...G_NIGHT, saturation: 0.7, exposure: 1.45 };
});

// ---------------------------------------------------------------- truck ride, dawn
shot(58.6, 62.0, 'road', (S, t, lt) => {
  const k = seg(t, 58.6, 62.0);
  const tx = lerp(-40, 10, k);
  S.truck.position.set(tx, Math.sin(t * 17) * 0.015, 0.6);
  S.truck.rotation.z = Math.sin(t * 5.3) * 0.01;
  S.truck.userData.lights.forEach((l) => (l.intensity = 30 * (1 - k)));
  S.sunTarget.position.set(tx, 0, 0); S.sun.position.set(tx + 200, 30, -60);
  const m = S.ch.mama; m.root.visible = true; m.root.position.set(-0.62, 1.05, -1.55); m.root.rotation.set(0, Math.PI / 2 + 0.15, 0);
  sit(m, t, { head: [0.25, 0.3, 0], armR: { sh: [-0.9, 0.3, 0], el: -1.1 }, armL: { sh: [-0.9, -0.3, 0], el: -1.1 } }); talk(m, 0, t, { brow: 1, cry: 0.4 });
  const v = S.ch.vas; v.root.visible = true; v.root.position.set(-0.58, 1.05, -1.12); v.root.rotation.set(0, Math.PI / 2 - 0.2, 0);
  sit(v, t, { head: [0.5, 0, 0.3] }); v.face({ blink: 1 });
  const ta = S.ch.tata; ta.root.visible = true; ta.root.position.set(-0.62, 1.05, -2.05); ta.root.rotation.set(0, Math.PI / 2 + 0.25, 0);
  sit(ta, t, { head: [0.55, 0, 0], armR: { sh: [-0.6, 0, 0], el: -1.4 }, armL: { sh: [-0.6, 0, 0], el: -1.4 } }); ta.face({ blink: ta.autoBlink(t), brow: 1, look: [0, -0.5] });
  const sd = S.ch.sold; sd.root.visible = true; sd.root.position.set(0.0, 1.05, -0.35); sd.root.rotation.set(0, Math.PI, 0); idle(sd, t, { armR: { sh: [-0.3, 0, 0.1], el: -1.2 } });
  S.riders.forEach((r, i) => { sit(r, t + i, { head: [0.3 + 0.1 * Math.sin(t + i), 0, 0] }); r.face({ blink: r.autoBlink(t), brow: 1 }); });
  S.dust.position.set(tx - 6, 0, 0.6);
  const side = t > 60.6;
  const base = S.truck.position.clone();
  // truck local (x,y,z) -> world offset (z, y, -x)
  if (!side) camLook(S.cam, base.clone().add(V(-2.9, 1.62, -0.6)), base.clone().add(V(-1.6, 1.38, 0.62)));
  else camLook(S.cam, base.clone().add(V(-2.7, 2.0, -0.1)), base.clone().add(V(-14, 1.0, 0.4)));
  handheld(S.cam, t, 2.0);
  const dawn = k;
  return { exposure: 1.35, contrast: 1.06, saturation: lerp(0.75, 0.9, dawn), tint: [lerp(0.9, 1.05, dawn), 0.97, lerp(1.15, 0.95, dawn)], vignette: 0.45 };
});

// ---------------------------------------------------------------- the station
function stationCrowd(S, t, o = {}) {
  S.wagons[1].userData.door.position.x = 2.0; S.wagons[2].userData.door.position.x = 2.0;
  S.wagons[0].userData.door.position.x = 2.0;
  S.men.forEach((c) => (c.root.visible = false));
  S.crowd.forEach((c, i) => {
    const x = -34 + i * 2.2 + ((i * 37) % 10) / 10, z = 4.0 + (i % 3) * 1.3;
    c.at(x, 0.42, z, Math.PI + ((i * 13) % 10) / 10 - 0.5);
    idle(c, t + i, { head: [0.2, 0, 0] });
    c.face({ blink: c.autoBlink(t), brow: 1 }); c.cry(t + i, i % 3 === 0 ? 1 : 0);
  });
  S.soldiers.forEach((s, i) => { s.at(-30 + i * 7, 0.42, 2.7, Math.PI + 0.3 * (i % 2 ? 1 : -1)); idle(s, t + i, { armR: { sh: [-0.3, 0, 0.1], el: -1.2 } }); talk(s, 0, t, { angry: 0.5 }); });
}
shot(62.0, 64.6, 'station', (S, t, lt) => {
  hideAll(S); stationCrowd(S, t);
  const k = easeInOut(seg(t, 62.0, 64.6));
  camLook(S.cam, V(lerp(26, 16, k), lerp(10, 6.5, k), lerp(28, 21, k)), V(-14, 1.5, 0));
  return { exposure: 1.05, contrast: 1.05, saturation: 0.88, tint: [1.06, 0.98, 0.96], vignette: 0.35, fade: 1 - seg(t, 62.0, 62.5), bloomK: 0.4 };
});
shot(64.6, 66.6, 'station', (S, t, lt) => {
  hideAll(S); stationCrowd(S, t);
  const k = seg(t, 64.6, 66.6);
  const x = lerp(-9, -12.5, k);
  const m = S.ch.mama; m.at(x - 0.9, 0.42, 3.5, -Math.PI / 2); walk(m, t * 8, 0.6); m.face({ blink: m.autoBlink(t), brow: 1 });
  camLook(S.cam, V(x, 1.45 + Math.sin(t * 9) * 0.02, 3.6), V(x - 3.5, 1.9, 1.4));
  handheld(S.cam, t, 1.2);
  return { exposure: 1.05, contrast: 1.05, saturation: 0.85, tint: [1.05, 0.98, 0.96], vignette: 0.4 };
});
// SH17 — "Мужчины — отдельно!" / activist: "Bărbații merg în alt vagon..."
shot(66.6, 68.3, 'station', (S, t, lt) => {
  hideAll(S); stationCrowd(S, t);
  const of = S.ch.ofiter; of.at(-14, 0.42, 3.2, Math.PI / 2 + 0.3);
  idle(of, t, { armR: { sh: [-1.4, 0.6, -0.1], el: -0.1 }, head: [-0.1, -0.2, 0] });
  talk(of, window.__mouth('ofiter', t), t, { angry: 1, teeth: true, look: [-0.3, 0] });
  S.soldiers[2].at(-12.6, 0.42, 4.2, -Math.PI / 2); walk(S.soldiers[2], t * 7, 0.5);
  camLook(S.cam, V(-12.9, 1.4, 3.9), V(-14, 2.15, 3.2));
  handheld(S.cam, t, 1.2);
  return { exposure: 1.05, contrast: 1.1, saturation: 0.85, tint: [1.05, 0.98, 0.96], vignette: 0.45 };
});
shot(68.3, 71.2, 'station', (S, t, lt) => {
  hideAll(S); stationCrowd(S, t);
  const ac = S.ch.activist; ac.at(-15.2, 0.42, 4.4, Math.PI / 2 + 0.4);
  idle(ac, t, { armL: { sh: [-0.5, 0, 0.1], el: -0.3 }, armR: { sh: [-0.6, 0.3, 0.2], el: -0.8 } });
  talk(ac, window.__mouth('activist', t), t, { look: [0.2, -0.2] });
  if (ac.lantern) ac.lantern.userData.light.intensity = 2;
  const m = S.ch.mama; m.at(-13.4, 0.42, 4.65, -Math.PI / 2 - 0.2); idle(m, t, { armR: { sh: [-0.8, 0.3, 0], el: -1.3 }, armL: { sh: [-0.8, -0.3, 0], el: -1.3 } }); talk(m, 0, t, { brow: 1, cry: 1 });
  const ta = S.ch.tata; ta.at(-13.7, 0.42, 3.75, -Math.PI / 2 + 0.3); idle(ta, t); talk(ta, 0, t, { brow: 1 });
  camLook(S.cam, V(-12.9, 1.95, 5.75), V(-15.2, 2.0, 4.4));
  handheld(S.cam, t, 0.7);
  return { exposure: 1.05, contrast: 1.06, saturation: 0.85, tint: [1.05, 0.98, 0.96], vignette: 0.45 };
});
// SH18 — Tata kneels: "Ileana... ai grijă de mama și de Vasilică. Ne vedem curând. Îți promit."
shot(71.2, 77.8, 'station', (S, t, lt) => {
  hideAll(S); stationCrowd(S, t);
  const ta = S.ch.tata;
  ta.at(-14.0, 0.42, 4.3, 0.0);
  ta.setPose({ spine: [0.12, 0, 0], head: [-0.05, 0, 0], armR: { sh: [-1.25, -0.25, 0.05], el: -0.35 }, armL: { sh: [-1.25, 0.25, 0.05], el: -0.35 }, legR: { hip: 0.05, knee: 1.55 }, legL: { hip: -1.45, knee: 1.5 }, drop: -0.45 });
  ta.breathe(t, 1.5);
  talk(ta, window.__mouth('tata', t), t, { brow: 1, cry: seg(t, 73.5, 75) * 0.9, look: [0, 0.15] });
  const sd = S.soldiers[1]; const g = seg(t, 76.6, 77.8);
  sd.at(lerp(-15.2, -14.6, g), 0.42, 3.2, 0.4); idle(sd, t, { armR: { sh: [-0.3, 0, 0.1], el: -1.2 }, armL: { sh: [-1.2 * g, 0, 0], el: -0.2 } }); talk(sd, 0, t, { angry: 0.8 });
  const m = S.ch.mama; m.at(-15.7, 0.42, 5.4, 0.7); idle(m, t, { armR: { sh: [-0.8, 0.3, 0], el: -1.3 }, armL: { sh: [-0.8, -0.3, 0], el: -1.3 } }); talk(m, 0, t, { brow: 1, cry: 1 });
  const push = easeInOut(seg(t, 71.2, 77.8));
  camLook(S.cam, V(-14.0, 1.5, lerp(5.5, 5.25, push)), V(-14.0, 1.52, 4.3));
  handheld(S.cam, t, 0.5);
  return { exposure: 1.05, contrast: 1.05, saturation: 0.9, tint: [1.08, 0.98, 0.94], vignette: 0.5, bloomK: 0.5 };
});
// SH19 — "Tată!" — he is led away
shot(77.8, 80.6, 'station', (S, t, lt) => {
  hideAll(S); stationCrowd(S, t);
  const k = seg(t, 77.8, 80.6);
  const ta = S.ch.tata; ta.at(lerp(-14.0, -10.8, k), 0.42, lerp(3.6, 2.9, k), Math.PI / 2 + 0.2); walk(ta, t * 7, 0.7, { head: [0, -1.3, 0] }); ta.face({ blink: ta.autoBlink(t), brow: 1 }); ta.cry(t, 1);
  const sd = S.soldiers[1]; sd.at(lerp(-14.6, -11.4, k), 0.42, lerp(3.0, 2.5, k), Math.PI / 2 + 0.2); walk(sd, t * 7, 0.7, { armR: { sh: [-1.0, -0.4, 0], el: -0.2 } }); talk(sd, 0, t, { angry: 0.8 });
  const m = S.ch.mama; m.at(-15.4, 0.42, 4.6, Math.PI / 2 + 0.4); idle(m, t, { armR: { sh: [-1.5, 0.2, 0], el: -0.2 }, armL: { sh: [-0.8, -0.3, 0], el: -1.3 } }); talk(m, window.__mouth('mama', t), t, { brow: 1, cry: 1, look: [-0.5, 0] });
  const reach = easeOut(seg(t, 77.85, 78.3));
  camLook(S.cam, V(-15.3, 1.5, 5.7), V(lerp(-13.0, -11.5, k), 1.8, 3.0));
  handheld(S.cam, t, 1.6);
  S.pov.set('R', { pos: [lerp(0.25, 0.05, reach), lerp(-0.45, -0.12, reach), lerp(-0.3, -0.55, reach)], rot: [lerp(-0.8, 0.1, reach), 0.1, 0.4] });
  return { exposure: 1.05, contrast: 1.08, saturation: 0.85, tint: [1.06, 0.98, 0.96], vignette: 0.5 };
});
// SH20 — the men's wagon closes
shot(80.6, 84.6, 'station', (S, t, lt) => {
  hideAll(S); stationCrowd(S, t);
  const k = seg(t, 80.6, 84.6);
  const ta = S.ch.tata; ta.at(-5.55, 1.27, 1.52, -0.1); idle(ta, t, { head: [0, 0.2, 0] }); ta.face({ blink: ta.autoBlink(t), brow: 1, look: [0, 0] }); ta.cry(t, 0.8);
  S.soldiers.slice(4, 6).forEach((s, i) => { s.at(-8.2 + i * 4.2, 0.42, 2.9, Math.PI + 0.2 - i * 0.5); idle(s, t + i, { armR: { sh: [-0.3, 0, 0.1], el: -1.2 } }); });
  // the men's wagon (first on the far track): its door slides shut
  const w = S.wagons[0];
  w.userData.door.position.x = 2.0 * (1 - easeInOut(seg(t, 82.6, 84.0)));
  const shut = w.userData.door.position.x < 1.2;
  S.men.forEach((c, i) => { c.at(-6.6 + i * 0.45, 1.27, 1.5 + (i % 2) * 0.04, -0.1 * i); c.root.visible = !shut; idle(c, t + i, { head: [0.1, 0, 0] }); c.face({ blink: c.autoBlink(t), brow: 1 }); });
  if (shut) S.ch.tata.root.visible = false;
  camLook(S.cam, V(lerp(-2.8, -4.0, k), 1.75, lerp(7.2, 5.4, k)), V(-5.9, 2.55, 1.45));
  return { exposure: 1.0, contrast: 1.05, saturation: 0.7, tint: [1.02, 0.98, 1.0], vignette: 0.55, fade: seg(t, 84.3, 84.6) };
});

// ---------------------------------------------------------------- inside the wagon
shot(84.6, 92.0, 'wagon', (S, t, lt) => {
  hideAll(S);
  S.crowd.forEach((c, i) => { c.root.visible = true; if (c.pose === 'stand') idle(c, t + i, { head: [0.3, 0, 0] }); else if (c.pose === 'lie') { c.setPose({ spine: [0.3, 0, 0], legR: { hip: -0.5, knee: 0.8 }, legL: { hip: -0.6, knee: 0.9 } }); c.root.rotation.set(0, c.root.rotation.y, Math.PI / 2); c.face({ blink: 1 }); return; } else sit(c, t + i, { head: [0.35 + 0.1 * Math.sin(t * 0.7 + i), 0, 0] }); c.face({ blink: c.autoBlink(t), brow: 1 }); c.cry(t + i, i % 4 === 0 ? 0.8 : 0); });
  const m = S.ch.mama; m.root.visible = true; m.root.position.set(-0.2, 0, -0.95); m.root.rotation.set(0, 0.3, 0);
  sit(m, t, { head: [0.3, 0.2, 0], armR: { sh: [-0.9, 0.3, 0], el: -1.2 }, armL: { sh: [-0.9, -0.3, 0], el: -1.2 } }); talk(m, 0, t, { brow: 1, cry: 0.5 });
  const v = S.ch.vas; v.root.visible = true; v.root.position.set(0.1, 0.0, -0.55); v.root.rotation.set(0, 0.2, 0); sit(v, t, { head: [0.5, 0.3, 0.4] }); v.face({ blink: 1 });
  // rocking
  S.root.rotation.z = Math.sin(t * 2.1) * 0.006; S.root.position.y = Math.abs(Math.sin(t * 6.5)) * 0.008;
  // days and nights passing 88–91.6
  const cyc = t < 87.5 ? 0 : (t - 87.5) * 1.4;
  const day = 0.5 + 0.5 * Math.cos(cyc * Math.PI * 2);
  S.winL.intensity = 25 * day; S.shaft.material.opacity = 0.16 * day; S.slits.forEach((s) => (s.material.opacity = 0.07 * day));
  S.hemi.intensity = 0.3 + 0.3 * day; S.fill.intensity = 2.0 * day + 0.3;
  S.hemi.color.setRGB(lerp(0.2, 0.42, day), lerp(0.25, 0.35, day), lerp(0.45, 0.29, day));
  const k = easeInOut(seg(t, 84.6, 92.0));
  camLook(S.cam, V(lerp(0.9, 0.5, k), 1.0, lerp(1.0, 0.8, k)), V(lerp(-1.5, -2.5, k), lerp(0.8, 1.0, k), -0.7));
  handheld(S.cam, t, 1.0);
  return { exposure: 1.5, contrast: 1.08, saturation: 0.8, tint: [1.08, 0.98, 0.88], lift: [0.01, 0.008, 0.006], vignette: 0.55, fade: Math.max(1 - seg(t, 84.9, 85.6), 0), grain: 0.06 };
});

// ---------------------------------------------------------------- Siberia
shot(92.0, 94.3, 'siberia', (S, t, lt) => {
  hideAll(S);
  S.crowd.forEach((c, i) => { const k = ((t * 0.4 + i * 0.3) % 1); c.at(-12 + i * 4 + k * 3, 0, -1 + (i % 2) * 2, Math.PI / 2); walk(c, t * 6 + i, 0.5, { head: [0.3, 0, 0] }); c.face({ blink: c.autoBlink(t), brow: 1 }); });
  const k = easeInOut(seg(t, 92, 94.3));
  camLook(S.cam, V(lerp(-6, -3, k), lerp(9, 5, k), lerp(18, 13, k)), V(0, 2, -6));
  return { exposure: 1.0, contrast: 1.04, saturation: 0.7, tint: [0.92, 0.97, 1.1], vignette: 0.45, fade: 1 - seg(t, 92.0, 92.6) };
});
shot(94.3, 100.0, 'siberia', (S, t, lt) => {
  hideAll(S);
  const m = S.ch.mama; m.at(-1.2, 0, -2.6, 0.3); idle(m, t, { head: [0.25, 0.2, 0], armR: { sh: [-0.6, 0.4, 0], el: -1.2 }, armL: { sh: [-0.6, -0.4, 0], el: -1.2 } }); talk(m, 0, t, { brow: 1, cry: 0.6 });
  const v = S.ch.vas; v.at(-0.6, 0, -2.3, 0.2); idle(v, t, { head: [0.1, -0.3, 0] }); v.face({ blink: v.autoBlink(t), brow: 1 });
  const up = easeInOut(seg(t, 98.0, 99.6));
  camLook(S.cam, V(0.2, 1.1, 0.4), V(lerp(-0.4, 0.5, up), lerp(0.8, 3.5, up), lerp(-3, -12, up)));
  handheld(S.cam, t, 0.8);
  const hold = 1 - seg(t, 98.2, 98.8);
  if (hold > 0) { S.pov.set('R', { pos: [0.16, -0.32 - (1 - hold) * 0.3, -0.38], rot: [-0.3, 0.3, 0.3] }); S.pov.set('L', { pos: [-0.16, -0.32 - (1 - hold) * 0.3, -0.38], rot: [-0.3, -0.3, -0.3] }); }
  return { exposure: 1.0, contrast: 1.04, saturation: 0.65, tint: [0.92, 0.97, 1.1], vignette: 0.5, flash: seg(t, 99.3, 100.0) * 0.9 };
});

// ---------------------------------------------------------------- museum, today
function museumPeople(S, t) {
  S.faceFill.position.set(0.0, 1.35, -0.4); S.faceFill.intensity = 2.2;
  const o = S.ch.old; o.at(-0.25, 0, 0.85, Math.PI + 0.1);
  idle(o, t, { lean: 0.12, head: [0.35, 0, 0], armR: { sh: [-0.35, 0, 0.15], el: -0.5 }, armL: { sh: [-0.2, 0.2, 0.0], el: -0.9 } });
  const g = S.ch.girl; g.at(0.35, 0, 0.95, Math.PI - 0.3);
  idle(g, t + 2, { head: [-0.25, 0.5, 0], armR: { sh: [-0.3, -0.3, 0.2], el: -0.6 } });
}
shot(100.0, 103.6, 'museum', (S, t, lt) => {
  hideAll(S); museumPeople(S, t);
  S.ch.old.face({ blink: S.ch.old.autoBlink(t), brow: 0.6 }); S.ch.girl.face({ blink: S.ch.girl.autoBlink(t), look: [0.4, 0.5] });
  const k = easeInOut(seg(t, 100, 103.6));
  camLook(S.cam, V(lerp(-0.6, -0.3, k), lerp(1.75, 1.6, k), lerp(4.2, 3.2, k)), V(0, 1.0, -1.0));
  return { exposure: 1.1, contrast: 1.04, saturation: 0.95, tint: [1.04, 1.0, 0.96], vignette: 0.45, fade: Math.max(0, 1 - seg(t, 100.0, 100.8)) * 0 , flash: (1 - seg(t, 100.0, 100.7)) * 0.9 };
});
shot(103.6, 106.3, 'museum', (S, t, lt) => {
  hideAll(S); museumPeople(S, t);
  const k = easeInOut(seg(t, 103.6, 106.3));
  camLook(S.cam, V(lerp(-0.75, -0.6, k), lerp(1.45, 1.35, k), lerp(-0.45, -0.6, k)), V(-0.45, 0.98, -1.15));
  return { exposure: 1.1, contrast: 1.04, saturation: 0.95, tint: [1.05, 1.0, 0.95], vignette: 0.5, bloomK: 0.3 };
});
shot(106.3, 108.6, 'museum', (S, t, lt) => {
  hideAll(S); museumPeople(S, t);
  const o = S.ch.old; o.face({ blink: o.autoBlink(t), brow: 1, look: [0, -0.5] }); o.cry(t, 0.7);
  S.ch.girl.face({ blink: S.ch.girl.autoBlink(t), look: [0.5, 0.6], brow: 0.5 });
  // seen from the vitrine, almost from the doll's eyes, looking up at her
  S.faceFill.position.set(-0.2, 1.15, 0.25); S.faceFill.intensity = 3.0;
  const k = easeInOut(seg(t, 106.3, 108.6));
  camLook(S.cam, V(-0.12, lerp(1.02, 1.06, k), lerp(-0.3, -0.18, k)), V(-0.25, 1.36, 0.85));
  handheld(S.cam, t, 0.3);
  return { exposure: 1.1, contrast: 1.04, saturation: 0.95, tint: [1.05, 1.0, 0.95], vignette: 0.5 };
});
// SH24 — candle; end card
shot(108.6, 124.5, 'museum', (S, t, lt) => {
  hideAll(S);
  const k = easeInOut(seg(t, 108.6, 124));
  camLook(S.cam, V(lerp(-0.1, -0.05, k), lerp(1.42, 1.33, k), lerp(3.85, 3.35, k)), V(0.05, 1.2, 2.5));
  S.key.intensity = 8;
  return { exposure: 1.0, contrast: 1.08, saturation: 0.9, tint: [1.08, 0.98, 0.9], vignette: 0.6, bloomK: 0.8, fade: Math.max(0.35 * seg(t, 109, 110), seg(t, 122.8, 124)) };
});

// ---------------------------------------------------------------- global overlay
export function globalOverlay(O, t) {
  O.title(t, 0.15, 3.95, '12 spre 13 iunie 1941', 'Satul Șapte Bani, Basarabia');
  O.listDoc(t, 30.5, 34.15, t - 31.4);
  O.title(t, 92.1, 95.0, 'Siberia', 'iarna anului 1942');
  O.letter(t, 94.5, 99.0);
  O.title(t, 100.2, 103.4, 'Chișinău', 'astăzi');
  O.endCard(t, 108.6);
  const capY = t > 94.3 && t < 99.4 ? 1600 : 1240;
  O.captions(t, { y: capY });
}
