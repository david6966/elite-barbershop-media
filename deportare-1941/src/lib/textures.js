// Procedural canvas textures: wood, plaster, thatch, Moldovan carpets (scoarțe), embroidery, icons, etc.
import * as THREE from 'three';
import { rng } from './core.js';

const cache = new Map();
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, { repeat = [1, 1], nearest = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 4;
  if (nearest) { t.magFilter = THREE.NearestFilter; }
  return t;
}
function memo(key, f) { if (!cache.has(key)) cache.set(key, f()); const t = cache.get(key); return t; }
export function rep(t, x, y) { const c = t.clone(); c.needsUpdate = true; c.repeat.set(x, y); return c; }
function hsl(h, s, l, a = 1) { return `hsla(${h},${s}%,${l}%,${a})`; }
function speckle(x, w, h, r, n, col, size = 2) { x.fillStyle = col; for (let i = 0; i < n; i++) x.fillRect(r() * w, r() * h, size * (0.5 + r()), size * (0.5 + r())); }

export function woodPlanks({ base = [28, 45, 32], planks = 6, w = 512, h = 512, vertical = true, gaps = true, seed = 1, worn = 0.3 } = {}) {
  return memo('wood' + JSON.stringify(arguments[0] || {}), () => {
    const [c, x] = canvas(w, h); const r = rng(seed);
    const [hh, ss, ll] = base;
    const pw = (vertical ? w : h) / planks;
    for (let i = 0; i < planks; i++) {
      const l = ll + (r() - 0.5) * 10;
      x.fillStyle = hsl(hh + (r() - 0.5) * 6, ss, l);
      if (vertical) x.fillRect(i * pw, 0, pw, h); else x.fillRect(0, i * pw, w, pw);
      // grain
      for (let g = 0; g < 28; g++) {
        x.strokeStyle = hsl(hh, ss, l - 6 - r() * 10, 0.35 + r() * 0.3);
        x.lineWidth = 0.6 + r() * 1.6;
        x.beginPath();
        const off = i * pw + r() * pw;
        for (let s = 0; s <= 20; s++) {
          const along = (s / 20) * (vertical ? h : w);
          const wob = Math.sin(s * 0.7 + g) * 2.5 * r();
          if (vertical) x.lineTo(off + wob, along); else x.lineTo(along, off + wob);
        }
        x.stroke();
      }
      // knots
      for (let k = 0; k < 1 + r() * 2; k++) {
        const kx = vertical ? i * pw + pw * (0.2 + r() * 0.6) : r() * w, ky = vertical ? r() * h : i * pw + pw * (0.2 + r() * 0.6);
        x.fillStyle = hsl(hh, ss, l - 18, 0.8);
        x.beginPath(); x.ellipse(kx, ky, 3 + r() * 5, 6 + r() * 9, vertical ? 0 : Math.PI / 2, 0, 7); x.fill();
        x.strokeStyle = hsl(hh, ss, l - 12, 0.5); x.lineWidth = 1.5;
        x.beginPath(); x.ellipse(kx, ky, 7 + r() * 5, 12 + r() * 9, vertical ? 0 : Math.PI / 2, 0, 7); x.stroke();
      }
      if (gaps) {
        x.fillStyle = hsl(hh, ss, Math.max(ll - 28, 4));
        if (vertical) x.fillRect(i * pw, 0, 3, h); else x.fillRect(0, i * pw, w, 3);
        x.fillStyle = hsl(hh, ss, ll + 8, 0.5);
        if (vertical) x.fillRect(i * pw + 3, 0, 1.5, h); else x.fillRect(0, i * pw + 3, w, 1.5);
      }
      // nails
      x.fillStyle = 'rgba(30,25,22,0.9)';
      for (const yy of [0.1, 0.9]) { const nx = vertical ? i * pw + pw / 2 : yy * w, ny = vertical ? yy * h : i * pw + pw / 2; x.beginPath(); x.arc(nx, ny, 3, 0, 7); x.fill(); }
    }
    speckle(x, w, h, r, 900 * worn, 'rgba(255,240,220,0.08)', 2);
    speckle(x, w, h, r, 700 * worn, 'rgba(20,10,5,0.12)', 2);
    return tex(c);
  });
}

export function plaster({ base = '#ece6da', seed = 2, stains = true, w = 512, h = 512, blue = 0 } = {}) {
  return memo('plaster' + JSON.stringify(arguments[0] || {}), () => {
    const [c, x] = canvas(w, h); const r = rng(seed);
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const g = x.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 20 + r() * 70);
      const d = r() < 0.5;
      g.addColorStop(0, d ? 'rgba(120,105,85,0.05)' : 'rgba(255,255,250,0.07)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    speckle(x, w, h, r, 2500, 'rgba(90,80,70,0.10)', 1.5);
    speckle(x, w, h, r, 1500, 'rgba(255,255,255,0.18)', 1.5);
    // brush strokes of whitewash
    for (let i = 0; i < 60; i++) {
      x.strokeStyle = `rgba(255,255,255,${0.03 + r() * 0.05})`; x.lineWidth = 8 + r() * 20;
      x.beginPath(); const sx = r() * w, sy = r() * h; x.moveTo(sx, sy); x.quadraticCurveTo(sx + 60, sy + (r() - 0.5) * 40, sx + 120 + r() * 80, sy + (r() - 0.5) * 30); x.stroke();
    }
    // cracks
    for (let i = 0; i < 6; i++) {
      x.strokeStyle = 'rgba(80,70,60,0.25)'; x.lineWidth = 0.8;
      x.beginPath(); let px = r() * w, py = r() * h; x.moveTo(px, py);
      for (let s = 0; s < 8; s++) { px += (r() - 0.5) * 30; py += r() * 18; x.lineTo(px, py); }
      x.stroke();
    }
    if (stains) {
      const g = x.createLinearGradient(0, h, 0, h * 0.75);
      g.addColorStop(0, 'rgba(110,90,60,0.25)'); g.addColorStop(1, 'rgba(110,90,60,0)');
      x.fillStyle = g; x.fillRect(0, h * 0.75, w, h * 0.25);
    }
    if (blue) { // painted blue skirting band (brâu)
      x.fillStyle = '#3d6ea8'; x.fillRect(0, h - h * blue, w, h * blue);
      x.fillStyle = 'rgba(255,255,255,0.2)'; x.fillRect(0, h - h * blue, w, 3);
      speckle(x, w, h * blue, r, 300, 'rgba(20,40,80,0.25)', 2);
    }
    return tex(c);
  });
}

export function thatch({ seed = 3, w = 512, h = 512, tone = 0 } = {}) {
  return memo('thatch' + seed + tone, () => {
    const [c, x] = canvas(w, h); const r = rng(seed);
    x.fillStyle = tone ? '#6d6455' : '#8a7448'; x.fillRect(0, 0, w, h);
    for (let row = 0; row < 9; row++) {
      const y0 = row * h / 8 - 10;
      for (let i = 0; i < 900; i++) {
        const sx = r() * w, len = 30 + r() * 40;
        const l = 25 + r() * 30;
        x.strokeStyle = tone ? hsl(40, 10, l) : hsl(38 + r() * 10, 35 + r() * 20, l + 5);
        x.lineWidth = 1 + r() * 1.5;
        x.beginPath(); x.moveTo(sx, y0 + r() * 20); x.lineTo(sx + (r() - 0.5) * 6, y0 + len + r() * 20); x.stroke();
      }
      x.fillStyle = 'rgba(30,20,10,0.35)'; x.fillRect(0, y0 + h / 8 - 4, w, 5);
    }
    return tex(c);
  });
}

// Moldovan carpet (scoarță) — woven pixel motifs
export function scoarta({ seed = 4, bg = '#1d1412', pal = ['#b3261e', '#d9a441', '#3d7a3a', '#efe4cf', '#7a2a5a', '#2f5d8a'], w = 64, h = 96 } = {}) {
  return memo('scoarta' + seed + bg, () => {
    const [c, x] = canvas(w, h); const r = rng(seed);
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const P = (px, py, col) => { x.fillStyle = col; x.fillRect(px, py, 1, 1); };
    // borders
    for (let i = 0; i < w; i++) { P(i, 1, pal[0]); P(i, h - 2, pal[0]); if (i % 4 < 2) { P(i, 3, pal[1]); P(i, h - 4, pal[1]); } }
    for (let j = 0; j < h; j++) { P(1, j, pal[0]); P(w - 2, j, pal[0]); if (j % 4 < 2) { P(3, j, pal[1]); P(w - 4, j, pal[1]); } }
    // zigzag band
    for (let i = 6; i < w - 6; i++) { const z = Math.abs((i % 8) - 4); P(i, 6 + z, pal[3]); P(i, h - 7 - z, pal[3]); }
    // central medallions: rhombs + tree of life
    const cx = w / 2;
    const rhomb = (cy, rad, col, col2) => {
      for (let dy = -rad; dy <= rad; dy++) {
        const span = rad - Math.abs(dy);
        for (let dx = -span; dx <= span; dx++) {
          const edge = Math.abs(dx) === span;
          P(cx + dx, cy + dy, edge ? col : (Math.abs(dx) + Math.abs(dy)) % 3 === 0 ? col2 : bg);
        }
      }
    };
    rhomb(26, 10, pal[0], pal[1]); rhomb(h - 27, 10, pal[0], pal[1]);
    // tree of life in middle
    for (let j = 36; j < h - 36; j++) P(cx, j, pal[2]);
    for (let k = 0; k < 7; k++) {
      const yy = 40 + k * 3.2 | 0, len = 3 + (k % 3) * 3;
      for (let d = 1; d <= len; d++) { P(cx + d, yy - (d >> 1), pal[2]); P(cx - d, yy - (d >> 1), pal[2]); }
      P(cx + len + 1, yy - (len >> 1) - 1, pal[k % 2 ? 0 : 4]); P(cx - len - 1, yy - (len >> 1) - 1, pal[k % 2 ? 0 : 4]);
    }
    // birds / flowers at sides
    for (let k = 0; k < 6; k++) {
      const yy = 14 + k * 13, side = [10, w - 11];
      for (const sx of side) {
        const col = pal[(k + 2) % pal.length];
        P(sx, yy, col); P(sx - 1, yy + 1, col); P(sx + 1, yy + 1, col); P(sx, yy + 2, col); P(sx, yy + 3, pal[2]); P(sx - 1, yy + 4, pal[2]); P(sx + 1, yy + 4, pal[2]);
      }
    }
    // weave noise
    for (let i = 0; i < w * h * 0.08; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.25})`; x.fillRect((r() * w) | 0, (r() * h) | 0, 1, 1); }
    const t = tex(c, { nearest: true });
    return t;
  });
}

export function stripedRug({ seed = 5, w = 64, h = 128, cols = ['#7b1e1e', '#d8b25a', '#2c4e7a', '#e9dfc9', '#3f6d3a', '#5a2a4a'] } = {}) {
  return memo('rug' + seed, () => {
    const [c, x] = canvas(w, h); const r = rng(seed);
    let y = 0;
    while (y < h) {
      const bh = 2 + ((r() * 8) | 0); const col = cols[(r() * cols.length) | 0];
      x.fillStyle = col; x.fillRect(0, y, w, bh);
      if (r() < 0.4) { x.fillStyle = cols[(r() * cols.length) | 0]; for (let i = 0; i < w; i += 4) x.fillRect(i + ((y / 2) % 4), y + (bh >> 1), 2, 1); }
      y += bh;
    }
    for (let i = 0; i < w * h * 0.1; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.22})`; x.fillRect((r() * w) | 0, (r() * h) | 0, 1, 1); }
    return tex(c, { nearest: true });
  });
}

// embroidered towel / shirt bands (cross stitch)
function crossBand(x, y0, w, rows, cols, r, scale = 4) {
  // geometric band with rhombs and hooks
  for (let i = 0; i < w / scale; i++) {
    for (let j = 0; j < rows; j++) {
      const m = (i % (rows * 2)), d = Math.abs(m - rows) ;
      const on = Math.abs(j - (rows - 1) / 2) <= (rows / 2 - d / 2) && (i + j) % 2 === 0;
      const on2 = j === 0 || j === rows - 1;
      if (on || (on2 && i % 2 === 0)) {
        x.fillStyle = on2 ? cols[1] : cols[(Math.floor(i / rows)) % 2 ? 0 : 1];
        const px = i * scale, py = y0 + j * scale;
        x.fillRect(px, py, scale - 1, scale - 1);
      }
    }
  }
}
export function towel({ seed = 6, w = 128, h = 512 } = {}) {
  return memo('towel' + seed, () => {
    const [c, x] = canvas(w, h); const r = rng(seed);
    x.fillStyle = '#f4efe4'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(150,130,100,${r() * 0.06})`; x.fillRect(r() * w, r() * h, 1, 3); }
    for (const y0 of [h * 0.04, h * 0.72]) {
      crossBand(x, y0, w, 9, ['#b11f1f', '#1d1716'], r, 3);
      crossBand(x, y0 + 40, w, 7, ['#b11f1f', '#b11f1f'], r, 3);
      crossBand(x, y0 + 72, w, 11, ['#1d1716', '#b11f1f'], r, 3);
    }
    // fringe
    x.strokeStyle = '#e6dccb'; x.lineWidth = 1;
    for (let i = 0; i < w; i += 3) { x.beginPath(); x.moveTo(i, h - 14); x.lineTo(i + 1, h); x.stroke(); }
    return tex(c);
  });
}
export function embroideredCloth({ seed = 7, base = '#f2ede2', thread = ['#a61d1d', '#1c1515'], bands = [0.1, 0.5, 0.85], w = 256, h = 256 } = {}) {
  return memo('emb' + seed + base + thread.join(), () => {
    const [c, x] = canvas(w, h); const r = rng(seed);
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(120,100,80,${r() * 0.05})`; x.fillRect(r() * w, r() * h, 1, 2); }
    for (const b of bands) crossBand(x, b * h, w, 7, thread, r, 3);
    return tex(c);
  });
}
export function tablecloth() {
  return memo('tablecloth', () => {
    const [c, x] = canvas(256, 256); const r = rng(8);
    x.fillStyle = '#f1ebdf'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = 'rgba(180,170,150,0.15)';
    for (let i = 0; i < 256; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
    crossBand(x, 8, 256, 7, ['#b11f1f', '#b11f1f'], r, 3);
    crossBand(x, 226, 256, 7, ['#b11f1f', '#1d1716'], r, 3);
    // central rosette
    x.fillStyle = '#b11f1f';
    for (let a = 0; a < 8; a++) { const ang = a * Math.PI / 4; for (let k = 2; k < 9; k++) x.fillRect(128 + Math.cos(ang) * k * 3, 128 + Math.sin(ang) * k * 3, 2, 2); }
    return tex(c);
  });
}
export function floralScarf({ base = '#5b1a1a', flower = '#e0b13c', leaf = '#4f7a3a', seed = 9 } = {}) {
  return memo('scarf' + base + flower, () => {
    const [c, x] = canvas(256, 256); const r = rng(seed);
    x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 28; i++) {
      const fx = r() * 256, fy = r() * 256, s = 6 + r() * 8;
      x.fillStyle = leaf;
      for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(fx + Math.cos(k * 2.1) * s * 1.4, fy + Math.sin(k * 2.1) * s * 1.4, s * 0.8, s * 0.35, k * 2.1, 0, 7); x.fill(); }
      x.fillStyle = r() < 0.5 ? flower : '#d9603b';
      for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(fx + Math.cos(k * 1.256) * s * 0.6, fy + Math.sin(k * 1.256) * s * 0.6, s * 0.5, 0, 7); x.fill(); }
      x.fillStyle = '#f5e7c0'; x.beginPath(); x.arc(fx, fy, s * 0.3, 0, 7); x.fill();
    }
    // fringe border
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, 0, 256, 10); x.fillRect(0, 246, 256, 10);
    return tex(c);
  });
}
export function iconPainting() {
  return memo('icon', () => {
    const [c, x] = canvas(256, 320);
    const g = x.createLinearGradient(0, 0, 256, 320); g.addColorStop(0, '#d9a441'); g.addColorStop(1, '#a8761e');
    x.fillStyle = g; x.fillRect(0, 0, 256, 320);
    x.strokeStyle = '#5a3a12'; x.lineWidth = 14; x.strokeRect(7, 7, 242, 306);
    x.strokeStyle = '#f1d27a'; x.lineWidth = 3; x.strokeRect(18, 18, 220, 284);
    // halo
    x.fillStyle = '#f3d27a'; x.beginPath(); x.arc(128, 110, 58, 0, 7); x.fill();
    x.strokeStyle = '#b57f22'; x.lineWidth = 3; x.beginPath(); x.arc(128, 110, 58, 0, 7); x.stroke();
    // robe (maphorion)
    x.fillStyle = '#6d1a1a'; x.beginPath(); x.moveTo(128, 60); x.bezierCurveTo(60, 70, 50, 170, 40, 300); x.lineTo(216, 300); x.bezierCurveTo(206, 170, 196, 70, 128, 60); x.fill();
    x.fillStyle = '#1f3c6d'; x.beginPath(); x.moveTo(128, 150); x.bezierCurveTo(95, 170, 90, 240, 88, 300); x.lineTo(168, 300); x.bezierCurveTo(166, 240, 161, 170, 128, 150); x.fill();
    // face
    x.fillStyle = '#c99a6b'; x.beginPath(); x.ellipse(128, 112, 22, 28, 0, 0, 7); x.fill();
    x.fillStyle = '#3a2412'; x.fillRect(116, 106, 7, 3); x.fillRect(133, 106, 7, 3); x.fillRect(126, 126, 5, 2);
    // child
    x.fillStyle = '#f3d27a'; x.beginPath(); x.arc(160, 168, 22, 0, 7); x.fill();
    x.fillStyle = '#c99a6b'; x.beginPath(); x.arc(160, 170, 13, 0, 7); x.fill();
    x.fillStyle = '#d9a441'; x.beginPath(); x.ellipse(158, 205, 18, 26, 0, 0, 7); x.fill();
    // stars on maphorion
    x.fillStyle = '#f3d27a'; for (const [sx, sy] of [[86, 120], [170, 120], [128, 76]]) { x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? 3 : 8; x.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } x.fill(); }
    x.fillStyle = '#5a3a12'; x.font = 'bold 18px serif'; x.fillText('MP', 40, 50); x.fillText('ΘY', 190, 50);
    return tex(c);
  });
}
export function sepiaPhoto({ seed = 10, people = 3 } = {}) {
  return memo('photo' + seed + people, () => {
    const [c, x] = canvas(200, 260); const r = rng(seed);
    x.fillStyle = '#efe6d2'; x.fillRect(0, 0, 200, 260);
    const g = x.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, '#8d7356'); g.addColorStop(1, '#5d4632');
    x.fillStyle = g; x.fillRect(14, 14, 172, 232);
    for (let p = 0; p < people; p++) {
      const px = 14 + 172 * (p + 0.5) / people, sc = p === 1 ? 1 : 0.85 + r() * 0.1;
      x.fillStyle = '#2e2218'; x.beginPath(); x.ellipse(px, 200, 26 * sc, 60 * sc, 0, 0, 7); x.fill();
      x.fillStyle = '#c9ad88'; x.beginPath(); x.arc(px, 120 - (1 - sc) * 30, 16 * sc, 0, 7); x.fill();
      x.fillStyle = '#3a2a1c'; x.beginPath(); x.arc(px, 112 - (1 - sc) * 30, 16 * sc, Math.PI, 0); x.fill();
    }
    for (let i = 0; i < 2000; i++) { x.fillStyle = `rgba(40,25,10,${r() * 0.12})`; x.fillRect(r() * 200, r() * 260, 1, 1); }
    return tex(c);
  });
}
export function plate({ seed = 11, rim = '#2c5c9a', motif = '#b52a1e' } = {}) {
  return memo('plate' + seed + rim, () => {
    const [c, x] = canvas(128, 128); const r = rng(seed);
    x.fillStyle = '#efe4c8'; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = rim; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke();
    x.lineWidth = 2; x.beginPath(); x.arc(64, 64, 44, 0, 7); x.stroke();
    x.fillStyle = motif;
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + r(); x.beginPath(); x.ellipse(64 + Math.cos(a) * 22, 64 + Math.sin(a) * 22, 9, 4, a, 0, 7); x.fill(); }
    x.fillStyle = '#d9a441'; x.beginPath(); x.arc(64, 64, 9, 0, 7); x.fill();
    return tex(c);
  });
}
export function clockFace() {
  return memo('clock', () => {
    const [c, x] = canvas(128, 128);
    x.fillStyle = '#f0e6cf'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill();
    x.fillStyle = '#2a1f17'; x.font = 'bold 14px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const nums = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    nums.forEach((n, i) => { const a = i * Math.PI / 6 - Math.PI / 2; x.fillText(n, 64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48); });
    return tex(c);
  });
}
export function dirt({ seed = 12, base = '#5d4a36', w = 512 } = {}) {
  return memo('dirt' + seed + base, () => {
    const [c, x] = canvas(w, w); const r = rng(seed);
    x.fillStyle = base; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) {
      const g = x.createRadialGradient(r() * w, r() * w, 0, r() * w, r() * w, 10 + r() * 50);
      g.addColorStop(0, r() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,240,210,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, w);
    }
    speckle(x, w, w, r, 5000, 'rgba(30,20,10,0.25)', 2);
    speckle(x, w, w, r, 2500, 'rgba(200,180,150,0.15)', 2);
    // ruts
    x.strokeStyle = 'rgba(25,15,8,0.25)'; x.lineWidth = 10;
    for (const ox of [0.35, 0.65]) { x.beginPath(); x.moveTo(ox * w, 0); for (let s = 0; s <= 10; s++) x.lineTo(ox * w + Math.sin(s) * 6, s * w / 10); x.stroke(); }
    return tex(c);
  });
}
export function grass({ seed = 13, base = '#3d5a2c', w = 512 } = {}) {
  return memo('grass' + seed + base, () => {
    const [c, x] = canvas(w, w); const r = rng(seed);
    x.fillStyle = base; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 6000; i++) {
      const l = 18 + r() * 25;
      x.strokeStyle = hsl(85 + r() * 30, 35 + r() * 20, l, 0.7);
      x.lineWidth = 1 + r();
      const sx = r() * w, sy = r() * w;
      x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + (r() - 0.5) * 6, sy - 6 - r() * 8); x.stroke();
    }
    return tex(c);
  });
}
export function snow({ seed = 14, w = 512 } = {}) {
  return memo('snow' + seed, () => {
    const [c, x] = canvas(w, w); const r = rng(seed);
    x.fillStyle = '#e8eef6'; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 200; i++) {
      const g = x.createRadialGradient(r() * w, r() * w, 0, r() * w, r() * w, 15 + r() * 60);
      g.addColorStop(0, r() < 0.6 ? 'rgba(150,170,205,0.12)' : 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, w);
    }
    speckle(x, w, w, r, 1500, 'rgba(255,255,255,0.6)', 1.5);
    // footprints track
    x.fillStyle = 'rgba(130,150,190,0.35)';
    for (let s = 0; s < 14; s++) { x.beginPath(); x.ellipse(w * 0.5 + (s % 2 ? 10 : -10), s * w / 14, 5, 9, 0, 0, 7); x.fill(); }
    return tex(c);
  });
}
export function gravel({ seed = 15, w = 512 } = {}) {
  return memo('gravel' + seed, () => {
    const [c, x] = canvas(w, w); const r = rng(seed);
    x.fillStyle = '#6b655c'; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 9000; i++) { const l = 25 + r() * 40; x.fillStyle = hsl(30, 6, l); x.beginPath(); x.ellipse(r() * w, r() * w, 1 + r() * 3, 1 + r() * 2.5, r() * 3, 0, 7); x.fill(); }
    return tex(c);
  });
}
export function bricks({ seed = 16, base = '#d6c3a1', mortar = '#8c7d66', w = 256 } = {}) {
  return memo('bricks' + seed + base, () => {
    const [c, x] = canvas(w, w); const r = rng(seed);
    x.fillStyle = mortar; x.fillRect(0, 0, w, w);
    const bh = 16, bw = 48;
    for (let row = 0; row < w / bh; row++) for (let col = -1; col < w / bw + 1; col++) {
      const ox = (row % 2) * bw / 2;
      x.fillStyle = base; x.globalAlpha = 0.85 + r() * 0.15;
      x.fillRect(col * bw + ox + 1, row * bh + 1, bw - 2, bh - 2);
    }
    x.globalAlpha = 1; speckle(x, w, w, r, 1200, 'rgba(60,40,20,0.15)', 2);
    return tex(c);
  });
}
export function wagonPlanks({ seed = 17, base = [8, 45, 28] } = {}) {
  return memo('wagon' + seed, () => {
    const t = woodPlanks({ base, planks: 10, vertical: false, seed, worn: 0.8, w: 512, h: 512 });
    return t;
  });
}
export function paperTex({ seed = 18, w = 512, h = 700, tone = '#e9dfc6' } = {}) {
  const [c, x] = canvas(w, h); const r = rng(seed);
  x.fillStyle = tone; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 120; i++) {
    const g = x.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 20 + r() * 90);
    g.addColorStop(0, `rgba(140,110,60,${r() * 0.12})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  speckle(x, w, h, r, 1500, 'rgba(90,70,40,0.12)', 1.2);
  const e = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(90,60,20,0.35)');
  x.fillStyle = e; x.fillRect(0, 0, w, h);
  return [c, x];
}
export function docTexture({ seed = 19, lines = 14, title = '', cyr = true } = {}) {
  return memo('doc' + seed + title, () => {
    const [c, x] = paperTex({ seed, w: 256, h: 340 }); const r = rng(seed);
    x.fillStyle = 'rgba(30,25,20,0.85)'; x.font = 'bold 15px serif'; x.textAlign = 'center';
    if (title) x.fillText(title, 128, 34);
    x.textAlign = 'left'; x.font = '10px monospace';
    const ab = cyr ? 'абвгдежзийклмнопрстуфхцчшщыэюя' : 'abcdefghijklmnoprstuvz';
    for (let i = 0; i < lines; i++) {
      let s = ''; const n = 18 + (r() * 14 | 0);
      for (let k = 0; k < n; k++) s += r() < 0.16 ? ' ' : ab[(r() * ab.length) | 0];
      x.fillText(s, 22, 64 + i * 17);
    }
    x.strokeStyle = 'rgba(120,20,20,0.7)'; x.lineWidth = 2; x.beginPath(); x.arc(190, 300, 22, 0, 7); x.stroke();
    x.beginPath(); x.arc(190, 300, 16, 0, 7); x.stroke();
    return tex(c);
  });
}
export function signTex(text, { w = 512, h = 128, bg = '#1f3b2a', fg = '#efe6cf', font = 'bold 72px serif' } = {}) {
  return memo('sign' + text + bg, () => {
    const [c, x] = canvas(w, h);
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 4);
    return tex(c);
  });
}
export function chalkTex(text, { w = 256, h = 128 } = {}) {
  return memo('chalk' + text, () => {
    const [c, x] = canvas(w, h);
    x.clearRect(0, 0, w, h);
    x.fillStyle = 'rgba(235,235,225,0.85)'; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2);
    const t = tex(c); return t;
  });
}
export function posterTex(lines, { w = 512, h = 700, bg = '#2b2420', fg = '#efe4cf', accent = '#b3261e' } = {}) {
  return memo('poster' + lines.join('|'), () => {
    const [c, x] = canvas(w, h);
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = accent; x.fillRect(0, 0, w, 16);
    x.fillStyle = fg; x.textAlign = 'center';
    let y = 110;
    lines.forEach((l, i) => { x.font = i === 0 ? 'bold 58px serif' : i === 1 ? 'bold 40px serif' : '26px serif'; x.fillText(l, w / 2, y); y += i === 0 ? 70 : 50; });
    // photo grid
    const r = rng(77);
    for (let i = 0; i < 6; i++) {
      const px = 40 + (i % 3) * 150, py = 330 + Math.floor(i / 3) * 170;
      x.fillStyle = '#d9cdb4'; x.fillRect(px, py, 130, 150);
      const g = x.createLinearGradient(0, py, 0, py + 150); g.addColorStop(0, '#7a6550'); g.addColorStop(1, '#3d2e22');
      x.fillStyle = g; x.fillRect(px + 8, py + 8, 114, 120);
      x.fillStyle = '#1f1711'; x.beginPath(); x.arc(px + 65, py + 60, 22, 0, 7); x.fill(); x.fillRect(px + 35, py + 82, 60, 46);
      x.fillStyle = 'rgba(255,255,255,0.08)'; for (let k = 0; k < 200; k++) x.fillRect(px + 8 + r() * 114, py + 8 + r() * 120, 1, 1);
    }
    return tex(c);
  });
}
export function fabric({ base = '#6b4a2b', seed = 20, check = null } = {}) {
  return memo('fab' + base + check, () => {
    const [c, x] = canvas(128, 128); const r = rng(seed);
    x.fillStyle = base; x.fillRect(0, 0, 128, 128);
    if (check) { x.fillStyle = check; for (let i = 0; i < 128; i += 16) { x.globalAlpha = 0.35; x.fillRect(i, 0, 6, 128); x.fillRect(0, i, 128, 6); } x.globalAlpha = 1; }
    for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.07})`; x.fillRect(r() * 128, r() * 128, 2, 1); }
    return tex(c);
  });
}
export function barkTex({ seed = 21, base = [25, 25, 28] } = {}) {
  return memo('bark' + seed + base, () => {
    const [c, x] = canvas(128, 256); const r = rng(seed);
    x.fillStyle = hsl(...base); x.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 70; i++) { x.strokeStyle = hsl(base[0], base[1], base[2] - 10 - r() * 10, 0.7); x.lineWidth = 1 + r() * 3; x.beginPath(); const sx = r() * 128; x.moveTo(sx, 0); for (let s = 0; s < 10; s++) x.lineTo(sx + (r() - 0.5) * 8, s * 28); x.stroke(); }
    return tex(c);
  });
}
export function birchTex() {
  return memo('birch', () => {
    const [c, x] = canvas(64, 256); const r = rng(22);
    x.fillStyle = '#e9e6de'; x.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(30,30,30,0.85)'; x.fillRect(r() * 64, r() * 256, 6 + r() * 20, 2 + r() * 3); }
    return tex(c);
  });
}
export function logTex() {
  return memo('logs', () => {
    const [c, x] = canvas(256, 256); const r = rng(23);
    for (let i = 0; i < 8; i++) {
      const g = x.createLinearGradient(0, i * 32, 0, i * 32 + 32);
      g.addColorStop(0, '#5a4026'); g.addColorStop(0.5, '#7d5a37'); g.addColorStop(1, '#3a2817');
      x.fillStyle = g; x.fillRect(0, i * 32, 256, 32);
      for (let k = 0; k < 10; k++) { x.strokeStyle = 'rgba(40,25,10,0.4)'; x.beginPath(); const yy = i * 32 + 6 + r() * 20; x.moveTo(0, yy); x.lineTo(256, yy + (r() - 0.5) * 4); x.stroke(); }
      x.fillStyle = 'rgba(210,190,150,0.5)'; x.fillRect(0, i * 32 + 29, 256, 3);
    }
    return tex(c);
  });
}
export function wallpaperMuseum() {
  return memo('museumwall', () => {
    const [c, x] = canvas(256, 256); const r = rng(24);
    x.fillStyle = '#3b3431'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.03})`; x.fillRect(r() * 256, r() * 256, 2, 2); }
    return tex(c);
  });
}
export function woodFloorHerring() {
  return memo('parquet', () => {
    const [c, x] = canvas(256, 256); const r = rng(25);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
      x.fillStyle = hsl(28, 40, 30 + r() * 10); x.fillRect(j * 64 + (i % 2) * 32, i * 32, 62, 30);
      for (let k = 0; k < 6; k++) { x.strokeStyle = 'rgba(40,20,10,0.25)'; x.beginPath(); const yy = i * 32 + r() * 30; x.moveTo(j * 64 + (i % 2) * 32, yy); x.lineTo(j * 64 + (i % 2) * 32 + 62, yy + 1); x.stroke(); }
    }
    return tex(c);
  });
}
