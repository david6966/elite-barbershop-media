// Animation helpers shared by the shots.
import * as THREE from 'three';
import { noise1, clamp, lerp, seg, smooth, easeInOut } from './lib/core.js';

export function talk(c, m, t, o = {}) {
  const mm = clamp(m * (o.gain || 1.15), 0, 1);
  c.face({ mouth: mm, blink: o.noBlink ? 0 : c.autoBlink(t), look: o.look || [0, 0], brow: o.brow || 0, browAngry: o.angry || 0, teeth: o.teeth });
  if (o.cry) c.cry(t, o.cry); else c.cry(t, 0);
}
// gentle standing idle; extra fields override
export function idle(c, t, o = {}) {
  const k = c.state.blinkSeed;
  const sw = noise1(t * 0.4, k) * 0.03;
  const p = {
    spine: [0.03 + (o.lean || 0), sw + (o.turn || 0), noise1(t * 0.3, k + 3) * 0.02],
    head: o.head || [noise1(t * 0.5, k + 5) * 0.05, noise1(t * 0.35, k + 7) * 0.12, 0],
    armR: o.armR || { sh: [0.05, 0, 0.02], el: -0.2 },
    armL: o.armL || { sh: [0.05, 0, 0.02], el: -0.2 },
    legR: o.legR || {}, legL: o.legL || {}, drop: o.drop || 0,
  };
  c.setPose(p);
  c.breathe(t, o.breathe || 1);
  return p;
}
// sitting pose (on bench / bed edge / truck floor)
export function sit(c, t, o = {}) {
  c.setPose({
    spine: o.spine || [0.12, 0, 0], head: o.head || [0.1 + noise1(t * 0.4, c.state.blinkSeed) * 0.05, noise1(t * 0.3, 2) * 0.1, 0],
    armR: o.armR || { sh: [-0.5, 0, 0.1], el: -0.9 }, armL: o.armL || { sh: [-0.5, 0, 0.1], el: -0.9 },
    legR: { hip: -1.45, knee: o.knee !== undefined ? o.knee : 1.45 }, legL: { hip: -1.45, knee: o.knee !== undefined ? o.knee : 1.45 },
    drop: o.drop !== undefined ? o.drop : -c.dims.legLen * 0.5,
  });
  c.breathe(t, 1);
}
// lie on the side (head toward -x by default), face toward +z
export function lieSide(c, x, y, z, yaw = 0) {
  c.root.visible = true;
  c.root.position.set(x, y, z);
  c.root.rotation.order = 'YXZ';
  c.root.rotation.set(0, yaw, Math.PI / 2);
}
export function handheld(cam, t, amp = 1, seed = 1) {
  cam.rotateX(noise1(t * 0.9, seed) * 0.006 * amp);
  cam.rotateY(noise1(t * 0.7, seed + 9) * 0.008 * amp);
  cam.rotateZ(noise1(t * 0.5, seed + 4) * 0.004 * amp);
}
export function kick(cam, t, at, amp = 0.03, dur = 0.25) {
  // camera jolt (bang)
  if (t < at || t > at + dur) return;
  const k = 1 - (t - at) / dur;
  cam.rotateX(Math.sin((t - at) * 60) * amp * k);
  cam.rotateZ(Math.sin((t - at) * 47) * amp * 0.5 * k);
}
export function walkTo(c, from, to, t, t0, t1, speed = 7, extra = {}) {
  const k = seg(t, t0, t1);
  const e = easeInOut(k);
  const x = lerp(from[0], to[0], e), z = lerp(from[1], to[1], e);
  const ry = Math.atan2(to[0] - from[0], to[1] - from[1]);
  return { x, z, ry, moving: k > 0 && k < 1, k };
}
export const look = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]);
