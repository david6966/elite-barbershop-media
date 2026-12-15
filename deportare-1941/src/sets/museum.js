// Museum hall today: vitrines with the doll and the letter, old Ileana and her granddaughter; candle for the ending.
import * as THREE from 'three';
import { toon, mesh, group, G, fx, glow, particles, rng } from '../lib/core.js';
import * as T from '../lib/textures.js';
import * as P from '../lib/props.js';
import { Character } from '../lib/chars.js';

function letterTex() {
  const [c, x] = T.paperTex({ seed: 44, w: 256, h: 340, tone: '#e6d3aa' });
  x.fillStyle = 'rgba(35,48,80,0.85)'; x.font = '700 26px Caveat';
  ['Dragii mei,', 'sunt sănătos.', 'Mi-e tare dor', 'de voi.', 'Ileana, ai grijă', 'de mama și de', 'Vasilică.', '', '      — Tata'].forEach((s, i) => x.fillText(s, 22, 44 + i * 32));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function labelTex(lines) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#f2ede2'; x.fillRect(0, 0, 512, 256);
  x.fillStyle = '#2a2420'; x.font = '800 34px Nunito'; x.fillText(lines[0], 24, 56);
  x.font = '700 24px Nunito'; lines.slice(1).forEach((s, i) => x.fillText(s, 24, 100 + i * 34));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function panelTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 768; const x = c.getContext('2d');
  x.fillStyle = '#1e1a18'; x.fillRect(0, 0, 512, 768);
  x.fillStyle = '#b3261e'; x.fillRect(0, 0, 512, 14);
  x.fillStyle = '#efe4cf'; x.font = '900 46px Nunito'; x.fillText('DEPORTĂRILE', 30, 80);
  x.font = '800 34px Nunito'; x.fillText('12–13 iunie 1941', 30, 128);
  x.font = '700 22px Nunito'; ['Familii întregi din Basarabia,', 'trimise în Siberia și Kazahstan.', 'Bărbații — în lagăre de muncă.'].forEach((s, i) => x.fillText(s, 30, 176 + i * 32));
  const r = rng(5);
  for (let i = 0; i < 6; i++) {
    const px = 30 + (i % 3) * 156, py = 300 + Math.floor(i / 3) * 210;
    x.fillStyle = '#d9cdb4'; x.fillRect(px, py, 140, 180);
    const g = x.createLinearGradient(0, py, 0, py + 180); g.addColorStop(0, '#8a7560'); g.addColorStop(1, '#3d2e22');
    x.fillStyle = g; x.fillRect(px + 8, py + 8, 124, 150);
    x.fillStyle = '#20170f';
    const n = 1 + (i % 3);
    for (let k = 0; k < n; k++) { const cx = px + 70 + (k - (n - 1) / 2) * 34; x.beginPath(); x.arc(cx, py + 70, 15, 0, 7); x.fill(); x.fillRect(cx - 20, py + 88, 40, 70); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildMuseum() {
  const scene = new THREE.Scene();
  scene.userData.clear = 0x050404;
  const cam = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.05, 80);
  scene.add(cam);
  const S = { scene, cam, ch: {} };
  // room
  const wall = toon(0xffffff, { map: T.rep(T.wallpaperMuseum(), 4, 2) });
  mesh(G.box(16, 0.1, 12), toon(0xffffff, { map: T.rep(T.woodFloorHerring(), 8, 6) }), { pos: [0, -0.05, 0], parent: scene, cast: false });
  mesh(G.box(16, 4.2, 0.2), wall, { pos: [0, 2.1, -4], parent: scene });
  mesh(G.box(0.2, 4.2, 12), wall, { pos: [-6, 2.1, 0], parent: scene });
  mesh(G.box(0.2, 4.2, 12), wall, { pos: [6, 2.1, 0], parent: scene });
  mesh(G.box(16, 0.1, 12), toon(0x1a1716), { pos: [0, 4.25, 0], parent: scene });
  // wall panels and framed photos
  const pt = panelTex();
  mesh(G.box(1.6, 2.4, 0.04), toon(0xffffff, { map: pt }), { pos: [-2.2, 1.9, -3.88], parent: scene });
  mesh(G.box(1.6, 2.4, 0.04), toon(0xffffff, { map: pt }), { pos: [2.6, 1.9, -3.88], parent: scene });
  for (let i = 0; i < 6; i++) P.framedPhoto(scene, { pos: [-5.88, 1.5 + (i % 2) * 0.55, -2.5 + Math.floor(i / 2) * 0.8], rot: [0, Math.PI / 2, 0], seed: 60 + i, people: 1 + (i % 4), scale: 1.6 });
  for (let i = 0; i < 4; i++) P.framedPhoto(scene, { pos: [0.2 + (i % 2) * 0.6, 1.6 + Math.floor(i / 2) * 0.7, -3.86], seed: 70 + i, people: 2 + (i % 3), scale: 1.5 });
  // big map of deportation routes (stylised)
  const mapC = document.createElement('canvas'); mapC.width = 512; mapC.height = 320; const mx = mapC.getContext('2d');
  mx.fillStyle = '#d8ccb0'; mx.fillRect(0, 0, 512, 320); mx.strokeStyle = '#8a7a5a'; mx.lineWidth = 2;
  for (let i = 0; i < 12; i++) { mx.beginPath(); mx.moveTo(0, i * 30); mx.bezierCurveTo(150, i * 30 + 20, 350, i * 30 - 20, 512, i * 30); mx.stroke(); }
  mx.strokeStyle = '#b3261e'; mx.lineWidth = 5; mx.setLineDash([12, 8]);
  for (const [ex, ey] of [[470, 60], [480, 150], [430, 250]]) { mx.beginPath(); mx.moveTo(60, 230); mx.quadraticCurveTo(250, 120, ex, ey); mx.stroke(); }
  mx.setLineDash([]); mx.fillStyle = '#b3261e'; mx.beginPath(); mx.arc(60, 230, 10, 0, 7); mx.fill();
  mx.fillStyle = '#2a2420'; mx.font = '800 22px Nunito'; mx.fillText('Basarabia', 20, 270); mx.fillText('Siberia', 400, 40); mx.fillText('Kazahstan', 380, 290);
  const mt = new THREE.CanvasTexture(mapC); mt.colorSpace = THREE.SRGBColorSpace;
  mesh(G.box(3.2, 2.0, 0.04), toon(0xffffff, { map: mt }), { pos: [5.88, 2.0, -0.5], rot: [0, -Math.PI / 2, 0], parent: scene });
  // vitrine with the doll, letter, documents
  S.vit = P.vitrine(scene, scene, { pos: [0, 0, -1.2] });
  S.doll = P.ragDoll(scene, { pos: [-0.45, 0.97, -1.2], rot: [-1.45, 0, 0.3], scale: 2.2 });
  mesh(G.box(0.36, 0.005, 0.48), toon(0xffffff, { map: letterTex() }), { pos: [0.15, 0.95, -1.15], rot: [0, -0.12, 0], parent: scene, cast: false });
  mesh(G.box(0.3, 0.005, 0.4), toon(0xffffff, { map: T.docTexture({ seed: 33, title: 'СПИСОК' }) }), { pos: [0.65, 0.95, -1.3], rot: [0, 0.2, 0], parent: scene, cast: false });
  mesh(G.box(0.24, 0.005, 0.3), toon(0xffffff, { map: T.sepiaPhoto({ seed: 15, people: 4 }) }), { pos: [0.55, 0.95, -0.95], rot: [0, -0.3, 0], parent: scene, cast: false });
  mesh(G.box(0.5, 0.005, 0.22), toon(0xffffff, { map: labelTex(['Păpușă de cârpă', 'familia Ciobanu, s. Șapte Bani', 'Tomsk, 1941–1956']) }), { pos: [-0.45, 0.95, -0.82], rot: [-0.0, 0, 0], parent: scene, cast: false });
  // second vitrines
  P.vitrine(scene, scene, { pos: [-3.6, 0, -1.8], rot: [0, 0.5, 0] });
  mesh(G.box(0.5, 0.3, 0.3), toon(0x5a3a22), { pos: [-3.6, 1.07, -1.8], rot: [0, 0.6, 0], parent: scene });
  P.vitrine(scene, scene, { pos: [3.4, 0, -2.0], rot: [0, -0.4, 0] });
  mesh(G.box(0.6, 0.03, 0.4), toon(0xffffff, { map: T.embroideredCloth({ seed: 130, base: '#efe6d2' }) }), { pos: [3.4, 0.96, -2.0], rot: [0, -0.4, 0], parent: scene, cast: false });
  // rope barrier posts
  for (const x of [-1.4, 1.4]) { mesh(G.cyl(0.04, 0.05, 0.9, 10), toon(0xb08a3a), { pos: [x, 0.45, 0.2], parent: scene }); mesh(G.cyl(0.15, 0.15, 0.04, 14), toon(0xb08a3a), { pos: [x, 0.02, 0.2], parent: scene }); }
  const rope = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.4, 0.85, 0.2), new THREE.Vector3(0, 0.6, 0.25), new THREE.Vector3(1.4, 0.85, 0.2)]);
  mesh(new THREE.TubeGeometry(rope, 20, 0.02, 6), toon(0x8a1a1a), { parent: scene });
  // old Ileana (about 85) and her granddaughter
  S.ch.old = new Character(scene, { name: 'batrana', kind: 'woman', seed: 90, skin: 0xe8c0a4, hair: 0xe8e4dc, hat: 'shawl', hatColor: 0x3a3448, browColor: 0x8a8580, shirt: 0x4a3a48, skirt: 0x22202a, boots: 0x161212, cheeks: true, height: 0.92 });
  S.ch.girl = new Character(scene, { name: 'nepoata', kind: 'girl', seed: 91, height: 0.6, skin: 0xf2caa8, hair: 0x6a3a1a, hairStyle: 'braids', shirtTex: T.embroideredCloth({ seed: 131, bands: [0.2, 0.7] }), skirt: 0x2a4a7a, boots: 0x2a1a14, cheeks: true });
  S.cane = mesh(G.cyl(0.015, 0.015, 0.9, 6), toon(0x3a2a1e), { parent: S.ch.old.arms[0].hand, pos: [0, -0.4, 0.03] });
  // candle stand for the ending
  S.candleG = group(scene, { pos: [0, 0, 2.5] });
  mesh(G.cyl(0.25, 0.3, 0.9, 16), toon(0x2a2220), { pos: [0, 0.45, 0], parent: S.candleG });
  S.candle = P.candle(scene, S.candleG, { pos: [0, 0.9, 0], scale: 1.4 });
  mesh(G.box(0.36, 0.46, 0.03), toon(0x3a2412), { pos: [0.28, 1.13, -0.08], rot: [-0.2, -0.25, 0], parent: S.candleG });
  mesh(G.box(0.3, 0.4, 0.01), toon(0xffffff, { map: T.sepiaPhoto({ seed: 15, people: 4 }) }), { pos: [0.28, 1.13, -0.06], rot: [-0.2, -0.25, 0], parent: S.candleG });
  // flowers (carnations) next to candle
  for (let i = 0; i < 5; i++) { const f = group(S.candleG, { pos: [-0.2 + i * 0.03, 0.9, 0.05], rot: [0.3 - i * 0.1, 0, -0.4 + i * 0.15] }); mesh(G.cyl(0.006, 0.006, 0.4, 4), toon(0x3a6a2a), { pos: [0, 0.2, 0], parent: f }); mesh(G.sph(0.035, 10, 8), toon(0xc0141a), { pos: [0, 0.42, 0], parent: f }); }
  // lights
  S.hemi = new THREE.HemisphereLight(0x8a7a6a, 0x1a1412, 0.6); scene.add(S.hemi);
  const key = new THREE.SpotLight(0xfff0d8, 16, 14, 0.5, 0.6, 1.3); key.position.set(-1.5, 4.0, 2.0); key.target.position.set(0, 0.9, -1.0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key); scene.add(key.target);
  S.key = key;
  S.faceFill = new THREE.PointLight(0xffe6c8, 2.2, 4, 1.2); S.faceFill.position.set(0.0, 1.35, -0.4); scene.add(S.faceFill);
  for (const [x, z] of [[-2.2, -2.5], [2.6, -2.5]]) { const s = new THREE.SpotLight(0xffe0b0, 18, 8, 0.5, 0.6, 1.3); s.position.set(x, 4.1, -1.0); s.target.position.set(x, 1.9, -3.9); scene.add(s); scene.add(s.target); }
  S.dust = particles(scene, scene, { count: 160, box: [6, 3.5, 5], size: 0.02, color: 0xfff0d0, opacity: 0.4, seed: 12 });
  S.update = (t) => { S.dust.userData.update(t, 'dust'); const f = 0.9 + Math.sin(t * 17) * 0.05 + Math.sin(t * 5.3) * 0.05; S.candle.userData.light.intensity = 3 * f; S.candle.userData.flame.scale.set(0.8, 1.8 * f, 0.8); };
  return S;
}
