// Frame renderer entry: builds sets lazily, renders a frame at time t, composites overlay.
import { Pipeline, W, H } from './lib/core.js';
import { Overlay } from './overlay.js';
import { SHOTS, globalOverlay, BUILDERS } from './shots.js';

const gl = document.getElementById('gl');
const out = document.getElementById('out');
const ctx = out.getContext('2d');
const pipe = new Pipeline(gl);
const sets = {};
let O = null, ENV = null;

async function boot() {
  const fonts = ['900 80px Nunito', '800 80px Nunito', '700 60px Caveat'];
  await Promise.all(fonts.map((f) => document.fonts.load(f, 'ĂÂÎȘȚăâîșțАБВ')));
  const lines = await (await fetch('/build/lines.json')).json();
  ENV = await (await fetch('/build/env.json')).json();
  O = new Overlay(ctx, lines);
  window.__ready = true;
}
boot();

export function mouth(name, t) {
  if (!ENV || !ENV.env[name]) return 0;
  const e = ENV.env[name]; const f = t * ENV.fps; const i = Math.floor(f);
  if (i < 0 || i + 1 >= e.length) return 0;
  return e[i] + (e[i + 1] - e[i]) * (f - i);
}
window.__mouth = mouth;

function getSet(name) {
  if (!sets[name]) { sets[name] = BUILDERS[name](); }
  return sets[name];
}
window.prepare = (t0, t1) => {
  for (const s of SHOTS) if (s.t1 > t0 && s.t0 < t1) getSet(s.set);
  return Object.keys(sets);
};
window.renderFrame = (t, { quality = 0.9, overlay = true } = {}) => {
  const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  const S = getSet(shot.set);
  const lt = t - shot.t0;
  const grade = shot.fn(S, t, lt, mouth) || {};
  if (S.update) S.update(t);
  pipe.render(S.scene, S.cam, grade, t);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(gl, 0, 0);
  if (overlay) {
    if (shot.overlay) shot.overlay(O, t, lt);
    globalOverlay(O, t);
  }
  return out.toDataURL('image/jpeg', quality);
};
