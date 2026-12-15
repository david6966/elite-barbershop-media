// Core: renderer, toon materials, outline/grade post-process, helpers.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const W = 1080, H = 1920;

// ---------- math / random ----------
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t) => t * t * t;
export const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export function noise1(x, seed = 0) {
  // smooth value noise
  const i = Math.floor(x), f = x - i;
  const h = (n) => { const s = Math.sin((n + seed * 57.13) * 127.1) * 43758.5453; return s - Math.floor(s); };
  const u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u) * 2 - 1;
}
export function shake(t, amp, freq = 9, seed = 1) {
  return new THREE.Vector3(noise1(t * freq, seed) * amp, noise1(t * freq, seed + 7) * amp, noise1(t * freq, seed + 13) * amp * 0.5);
}

// ---------- materials ----------
function makeGradient(steps) {
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((v, i) => { data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255; });
  const t = new THREE.DataTexture(data, steps.length, 1);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}
export const GRAD = makeGradient([95, 160, 215, 255]);
export const GRAD_SOFT = makeGradient([130, 175, 215, 245, 255]);

const matCache = new Map();
export function toon(color, opts = {}) {
  const key = (typeof color === 'number' ? color : new THREE.Color(color).getHex()) + JSON.stringify(Object.keys(opts).filter(k => typeof opts[k] !== 'object').map(k => [k, opts[k]]));
  if (!opts.map && !opts.noCache && matCache.has(key)) return matCache.get(key);
  const o = { ...opts }; delete o.noCache;
  const m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...o });
  if (!opts.map && !opts.noCache) matCache.set(key, m);
  return m;
}
export function basic(color, opts = {}) { return new THREE.MeshBasicMaterial({ color, ...opts }); }

export function mesh(geo, mat, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (o.pos) m.position.set(...o.pos);
  if (o.rot) m.rotation.set(...o.rot);
  if (o.scale !== undefined) { if (Array.isArray(o.scale)) m.scale.set(...o.scale); else m.scale.setScalar(o.scale); }
  m.castShadow = o.cast !== undefined ? o.cast : true;
  m.receiveShadow = o.receive !== undefined ? o.receive : true;
  if (o.parent) o.parent.add(m);
  if (o.name) m.name = o.name;
  return m;
}
export function group(parent, o = {}) {
  const g = new THREE.Group();
  if (o.pos) g.position.set(...o.pos);
  if (o.rot) g.rotation.set(...o.rot);
  if (o.scale !== undefined) { if (Array.isArray(o.scale)) g.scale.set(...o.scale); else g.scale.setScalar(o.scale); }
  if (parent) parent.add(g);
  if (o.name) g.name = o.name;
  return g;
}
// geometry shortcuts (cached)
const geoCache = new Map();
function cg(key, f) { if (!geoCache.has(key)) geoCache.set(key, f()); return geoCache.get(key); }
export const G = {
  box: (w, h, d) => cg(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  sph: (r, ws = 20, hs = 14) => cg(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs)),
  cyl: (rt, rb, h, s = 16, open = false) => cg(`c${rt},${rb},${h},${s},${open}`, () => new THREE.CylinderGeometry(rt, rb, h, s, 1, open)),
  cap: (r, l, cs = 6, rs = 14) => cg(`p${r},${l},${cs},${rs}`, () => new THREE.CapsuleGeometry(r, l, cs, rs)),
  cone: (r, h, s = 16) => cg(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s)),
  tor: (r, t, rs = 8, ts = 24, arc = Math.PI * 2) => cg(`t${r},${t},${rs},${ts},${arc}`, () => new THREE.TorusGeometry(r, t, rs, ts, arc)),
  plane: (w, h) => cg(`pl${w},${h}`, () => new THREE.PlaneGeometry(w, h)),
  ico: (r, d = 1) => cg(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d)),
  dodec: (r) => cg(`d${r}`, () => new THREE.DodecahedronGeometry(r, 0)),
};

// mark objects that must not take part in the normal/depth (outline) pass
export function fx(scene, obj) {
  if (!scene.userData.fx) scene.userData.fx = [];
  scene.userData.fx.push(obj);
  obj.castShadow = false; obj.receiveShadow = false;
  return obj;
}

// ---------- renderer & post ----------
const normalVS = `
#include <common>
#include <batching_pars_vertex>
varying vec3 vN;
varying float vD;
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  vN = normalize(transformedNormal);
  vD = -mvPosition.z;
}`;
const normalFS = `
uniform float far;
varying vec3 vN;
varying float vD;
void main() { gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, clamp(vD / far, 0.0, 1.0)); }`;

const compFS = `
uniform sampler2D tColor;
uniform sampler2D tNormal;
uniform vec2 res;
uniform float outlineW, outlineK, time, exposure, contrast, saturation, vignette, grain, fade, flash, bloomK, chroma;
uniform vec3 outlineColor, tint, lift;
varying vec2 vUv;
vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 px = outlineW / res;
  vec4 n0 = texture2D(tNormal, vUv);
  vec4 a = texture2D(tNormal, vUv + vec2(px.x, 0.0));
  vec4 b = texture2D(tNormal, vUv - vec2(px.x, 0.0));
  vec4 c = texture2D(tNormal, vUv + vec2(0.0, px.y));
  vec4 d = texture2D(tNormal, vUv - vec2(0.0, px.y));
  vec4 e = texture2D(tNormal, vUv + px);
  vec4 f = texture2D(tNormal, vUv - px);
  float nd = length(a.rgb - b.rgb) + length(c.rgb - d.rgb) + 0.5*length(e.rgb-f.rgb);
  float dmin = max(min(min(min(a.a, b.a), min(c.a, d.a)), n0.a), 0.0004);
  float dd = (abs(a.a - b.a) + abs(c.a - d.a) + 0.5*abs(e.a-f.a)) / dmin;
  float edge = max(smoothstep(0.55, 0.95, nd), smoothstep(0.035, 0.09, dd));
  edge *= 1.0 - smoothstep(0.35, 0.8, dmin); // fade lines in the distance
  // chromatic offset for color sample
  vec3 col;
  if (chroma > 0.0) {
    vec2 dir = (vUv - 0.5) * chroma / res * 6.0;
    col = vec3(texture2D(tColor, vUv + dir).r, texture2D(tColor, vUv).g, texture2D(tColor, vUv - dir).b);
  } else col = texture2D(tColor, vUv).rgb;
  // cheap bloom: sample bright surroundings
  if (bloomK > 0.0) {
    vec3 bl = vec3(0.0);
    for (int i = 0; i < 12; i++) {
      float ang = float(i) * 0.5236; float r = 0.012 + 0.010 * float(i - 6*(i/6));
      vec2 o = vec2(cos(ang), sin(ang) * res.x/res.y) * r;
      vec3 s = texture2D(tColor, vUv + o).rgb;
      bl += max(s - 0.85, 0.0);
    }
    col += bl / 12.0 * bloomK;
  }
  col = toSRGB(col * exposure);
  col = mix(col, outlineColor, edge * outlineK);
  col = (col - 0.5) * contrast + 0.5;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, saturation);
  col = col * tint + lift;
  vec2 q = (vUv - 0.5) * vec2(1.0, 1.15);
  col *= 1.0 - vignette * smoothstep(0.15, 0.75, length(q) * 1.25);
  col += (hash(vUv * res + fract(time * 13.7) * 91.0) - 0.5) * grain;
  col = mix(col, vec3(0.0), fade);
  col = mix(col, vec3(1.0), flash);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export const DEFAULT_GRADE = {
  exposure: 1.0, contrast: 1.05, saturation: 1.0, tint: [1, 1, 1], lift: [0, 0, 0],
  vignette: 0.35, grain: 0.035, fade: 0, flash: 0, outlineK: 0.92, outlineW: 1.6,
  outlineColor: [0.08, 0.06, 0.07], bloomK: 0.0, chroma: 0,
};

export class Pipeline {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    const r = this.renderer;
    r.setPixelRatio(1);
    r.setSize(W, H, false);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    this.rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
    this.rtNormal = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
    this.normalMat = new THREE.ShaderMaterial({ vertexShader: normalVS, fragmentShader: normalFS, uniforms: { far: { value: 220 } } });
    this.comp = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: compFS,
      uniforms: {
        tColor: { value: this.rtColor.texture }, tNormal: { value: this.rtNormal.texture }, res: { value: new THREE.Vector2(W, H) },
        outlineW: { value: 1.6 }, outlineK: { value: 0.9 }, time: { value: 0 }, exposure: { value: 1 }, contrast: { value: 1 }, saturation: { value: 1 },
        vignette: { value: 0.3 }, grain: { value: 0.03 }, fade: { value: 0 }, flash: { value: 0 }, bloomK: { value: 0 }, chroma: { value: 0 },
        outlineColor: { value: new THREE.Color() }, tint: { value: new THREE.Vector3(1, 1, 1) }, lift: { value: new THREE.Vector3() },
      },
      depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.comp);
  }
  render(scene, camera, grade = {}, time = 0) {
    const r = this.renderer;
    const g = { ...DEFAULT_GRADE, ...grade };
    // color pass
    r.setRenderTarget(this.rtColor);
    r.setClearColor(scene.userData.clear || 0x000000, 1);
    r.clear();
    r.render(scene, camera);
    // normal/depth pass
    const fxs = scene.userData.fx || [];
    const vis = fxs.map(o => o.visible);
    fxs.forEach(o => (o.visible = false));
    const bg = scene.background, fog = scene.fog;
    scene.background = null; scene.fog = null;
    scene.overrideMaterial = this.normalMat;
    this.normalMat.uniforms.far.value = camera.far;
    r.setRenderTarget(this.rtNormal);
    r.setClearColor(0x808080, 1);
    r.shadowMap.autoUpdate = false;
    r.clear();
    r.render(scene, camera);
    r.shadowMap.autoUpdate = true;
    scene.overrideMaterial = null; scene.background = bg; scene.fog = fog;
    fxs.forEach((o, i) => (o.visible = vis[i]));
    // composite
    const u = this.comp.uniforms;
    u.outlineW.value = g.outlineW; u.outlineK.value = g.outlineK; u.time.value = time;
    u.exposure.value = g.exposure; u.contrast.value = g.contrast; u.saturation.value = g.saturation;
    u.vignette.value = g.vignette; u.grain.value = g.grain; u.fade.value = g.fade; u.flash.value = g.flash;
    u.bloomK.value = g.bloomK; u.chroma.value = g.chroma;
    u.outlineColor.value.setRGB(...g.outlineColor); u.tint.value.set(...g.tint); u.lift.value.set(...g.lift);
    r.setRenderTarget(null);
    this.quad.render(r);
  }
}

// ---------- common scene utilities ----------
export function skyDome(scene, top, mid, bottom, radius = 400) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, bottom: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, mid, bottom; varying vec3 vP;
      void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.55, h)) : mix(mid, bottom, smoothstep(0.0, 0.2, -h));
      gl_FragColor = vec4(c, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), mat);
  m.renderOrder = -10;
  scene.add(m);
  fx(scene, m);
  return m;
}

export function starField(scene, count, seed = 3, radius = 380) {
  const r = rng(seed);
  const pos = [], col = [];
  for (let i = 0; i < count; i++) {
    const th = r() * Math.PI * 2, ph = Math.acos(lerp(0.05, 1, r()));
    pos.push(radius * Math.sin(ph) * Math.cos(th), radius * Math.cos(ph), radius * Math.sin(ph) * Math.sin(th));
    const b = 0.6 + r() * 0.4; col.push(b, b, b * (0.9 + r() * 0.2));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false }));
  scene.add(p); fx(scene, p);
  return p;
}

let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c); glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}
export function glow(scene, parent, color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size);
  parent.add(s); fx(scene, s);
  return s;
}

// light cone (fake volumetric beam)
let beamTex = null;
export function beam(scene, parent, color, len, r0, r1, opacity = 0.25) {
  if (!beamTex) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,1)');
    x.fillStyle = g; x.fillRect(0, 0, 4, 128);
    beamTex = new THREE.CanvasTexture(c);
  }
  const geo = new THREE.CylinderGeometry(r0, r1, len, 24, 1, true);
  geo.translate(0, -len / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, map: beamTex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  parent.add(m); fx(scene, m);
  return m;
}

// simple particle system (deterministic by time)
export function particles(scene, parent, { count, box, size, color, seed = 1, opacity = 0.8, tex = null, additive = true }) {
  const r = rng(seed);
  const base = new Float32Array(count * 3), pos = new Float32Array(count * 3), ph = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    base[i * 3] = (r() - 0.5) * box[0]; base[i * 3 + 1] = r() * box[1]; base[i * 3 + 2] = (r() - 0.5) * box[2];
    ph[i] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ size, color, map: tex || glowTexture(), transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  parent.add(p); fx(scene, p);
  p.userData.update = (t, mode = 'dust', speed = 1) => {
    for (let i = 0; i < count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1], bz = base[i * 3 + 2], q = ph[i];
      if (mode === 'snow') {
        const y = ((by - t * (0.6 + q * 0.6) * speed) % box[1] + box[1]) % box[1];
        pos[i * 3] = bx + Math.sin(t * 0.8 + q * 20) * 0.4 + t * 0.5 * speed;
        pos[i * 3] = ((pos[i * 3] + box[0] / 2) % box[0] + box[0]) % box[0] - box[0] / 2;
        pos[i * 3 + 1] = y; pos[i * 3 + 2] = bz;
      } else if (mode === 'smoke') {
        const life = ((t * 0.25 * speed + q) % 1);
        pos[i * 3] = bx * 0.2 + life * 2.5 + Math.sin(q * 30 + t) * 0.3 * life;
        pos[i * 3 + 1] = life * box[1];
        pos[i * 3 + 2] = bz * 0.2 + Math.cos(q * 17 + t) * 0.3 * life;
      } else {
        pos[i * 3] = bx + Math.sin(t * 0.3 + q * 40) * 0.15;
        pos[i * 3 + 1] = by + Math.sin(t * 0.2 + q * 25) * 0.12;
        pos[i * 3 + 2] = bz + Math.cos(t * 0.25 + q * 33) * 0.15;
      }
    }
    g.attributes.position.needsUpdate = true;
  };
  return p;
}

export function camLook(cam, pos, target, roll = 0) {
  cam.position.copy(pos);
  cam.up.set(Math.sin(roll), Math.cos(roll), 0);
  cam.lookAt(target);
}
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function vlerp(a, b, t) { return new THREE.Vector3().lerpVectors(a, b, t); }
export function bez(p0, p1, p2, t) { const u = 1 - t; return new THREE.Vector3().addScaledVector(p0, u * u).addScaledVector(p1, 2 * u * t).addScaledVector(p2, t * t); }
