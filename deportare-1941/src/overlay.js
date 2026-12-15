// 2D overlay: TikTok-style word captions, title cards, documents, letter, end card.
import { W, H, clamp, seg, easeOut, easeOutBack, easeInOut, rng } from './lib/core.js';

export const COLORS = {
  ileana: '#5EE3FF', mama: '#FF8CC6', tata: '#FFD84A', vasilica: '#A8FF7A',
  ofiter: '#FF5A4E', activist: '#FFA54A', batrana: '#FFF1D6',
};

// split line words into caption chunks (max 3 words / ~18 chars, break after punctuation)
function chunks(line) {
  const out = []; let cur = [];
  const len = (a) => a.reduce((s, w) => s + w.w.length + 1, 0);
  line.words.forEach((w, i) => {
    cur.push(w);
    const punct = /[.,!?…—]$/.test(w.w);
    if (cur.length >= 3 || len(cur) > 16 || punct || i === line.words.length - 1) { out.push(cur); cur = []; }
  });
  return out;
}

export class Overlay {
  constructor(ctx, lines) {
    this.x = ctx;
    this.lines = lines.map((l) => ({ ...l, chunks: chunks(l) }));
  }
  strokeText(txt, x, y, { size = 86, color = '#fff', stroke = 14, font = 'Nunito', weight = 900, align = 'center', scale = 1, alpha = 1, rot = 0, shadow = true } = {}) {
    const c = this.x;
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y); c.rotate(rot); c.scale(scale, scale);
    c.font = `${weight} ${size}px ${font}`;
    c.textAlign = align; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.miterLimit = 2;
    if (shadow) { c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 18; c.shadowOffsetY = 6; }
    c.lineWidth = stroke; c.strokeStyle = '#0b0b0b';
    c.strokeText(txt, 0, 0);
    c.shadowColor = 'transparent';
    c.fillStyle = color; c.fillText(txt, 0, 0);
    c.restore();
  }
  // captions for time t
  captions(t, { y = 1240 } = {}) {
    const c = this.x;
    if (!this._cut) {
      // a caption ends when the next line starts, so two speakers never overlap on screen
      const sorted = [...this.lines].sort((a, b) => a.t0 - b.t0);
      sorted.forEach((l, i) => { l.cut = i + 1 < sorted.length ? sorted[i + 1].t0 - 0.08 : 1e9; });
      this._cut = true;
    }
    for (const l of this.lines) {
      if (t < l.t0 - 0.05 || t > l.t1 + 0.6 || t >= l.cut) continue;
      const col = COLORS[l.spk] || '#fff';
      if (l.cap) {
        // translated foreign line: whole caption + small original
        const k = seg(t, l.t0 - 0.05, l.t0 + 0.15), out = 1 - Math.max(seg(t, l.t1 + 0.35, l.t1 + 0.6), seg(t, l.cut - 0.12, l.cut));
        const sc = easeOutBack(k);
        const lines = wrap(c, l.cap.ro.toUpperCase(), 88, 960);
        lines.forEach((s, i) => this.strokeText(s, W / 2, y + i * 100, { size: 88, color: col, stroke: 16, scale: sc, alpha: out }));
        this.strokeText(l.cap.orig, W / 2, y - 92, { size: 46, color: '#ffffff', stroke: 9, weight: 800, alpha: out * k * 0.9 });
        continue;
      }
      const ch = l.chunks;
      for (let i = 0; i < ch.length; i++) {
        const a = ch[i][0].s - 0.04;
        const b = Math.min(l.cut, i + 1 < ch.length ? ch[i + 1][0].s - 0.04 : ch[i][ch[i].length - 1].e + 0.45);
        if (t < a || t >= b) continue;
        const words = ch[i];
        const size = l.narr ? 84 : 92;
        c.font = `900 ${size}px Nunito`;
        const txts = words.map((w) => (l.spk === 'batrana' ? w.w : w.w.toUpperCase()));
        const gap = size * 0.52;
        const tw = txts.map((s) => c.measureText(s).width);
        const widths = tw.map((w) => w + gap);
        let total = widths.reduce((p, q) => p + q, 0) - gap;
        let sc0 = Math.min(1, 980 / total);
        let x = W / 2 - (total * sc0) / 2;
        const fadeOut = 1 - seg(t, b - 0.08, b);
        words.forEach((w, j) => {
          const appear = seg(t, w.s - 0.05, w.s + 0.1);
          const active = t >= w.s - 0.05 && t <= w.e + 0.05;
          const pop = (appear < 1 ? 1 + (easeOutBack(appear) - 1) * 0.5 : 1) * (active ? 1.04 : 1);
          const ww = widths[j] * sc0;
          const cx = x + (tw[j] * sc0) / 2;
          const wc = active ? col : (l.narr ? '#FFFFFF' : col);
          this.strokeText(txts[j], cx, y + (1 - easeOut(appear)) * 18, { size, color: wc, stroke: 16, scale: sc0 * pop, alpha: fadeOut * clamp(appear * 3, 0, 1) });
          x += ww;
        });
      }
    }
  }
  // place/date title card with typewriter effect
  title(t, t0, t1, l1, l2, { y = 330 } = {}) {
    if (t < t0 || t > t1) return;
    const a = seg(t, t0, t0 + 0.4) * (1 - seg(t, t1 - 0.4, t1));
    const n1 = Math.floor(seg(t, t0 + 0.1, t0 + 1.2) * l1.length + 0.001);
    const n2 = Math.floor(seg(t, t0 + 0.9, t0 + 2.2) * l2.length + 0.001);
    const c = this.x;
    c.save(); c.globalAlpha = a * 0.55; c.fillStyle = '#000';
    roundRect(c, 70, y - 90, W - 140, 220, 30); c.fill(); c.restore();
    this.strokeText(l1.slice(0, n1), W / 2, y - 22, { size: 64, color: '#FFE08A', stroke: 10, alpha: a, weight: 900 });
    this.strokeText(l2.slice(0, n2), W / 2, y + 56, { size: 50, color: '#FFFFFF', stroke: 8, alpha: a, weight: 800 });
  }
  // NKVD list document held up to the camera
  listDoc(t, t0, t1, hi = 0) {
    if (t < t0 || t > t1) return;
    const c = this.x;
    const k = easeOutBack(seg(t, t0, t0 + 0.45)), out = 1 - seg(t, t1 - 0.35, t1);
    c.save();
    c.globalAlpha = out;
    c.translate(W / 2, 760 + (1 - k) * 700); c.rotate(-0.05 + Math.sin(t * 1.3) * 0.01);
    const w = 720, h = 900;
    c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 40; c.shadowOffsetY = 20;
    c.fillStyle = '#e8dcc0'; c.fillRect(-w / 2, -h / 2, w, h); c.shadowColor = 'transparent';
    const r = rng(5);
    for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(120,90,50,${r() * 0.08})`; c.fillRect(-w / 2 + r() * w, -h / 2 + r() * h, 3, 3); }
    c.fillStyle = '#2a211c'; c.textAlign = 'center';
    c.font = '800 34px Nunito'; c.fillText('НКВД  МССР', 0, -h / 2 + 70);
    c.font = '900 52px Nunito'; c.fillText('СПИСОК', 0, -h / 2 + 135);
    c.font = '700 26px Nunito'; c.fillText('лиц, подлежащих выселению', 0, -h / 2 + 178);
    c.textAlign = 'left'; c.font = '700 30px Nunito';
    const names = ['Буюк Михаил', 'Бачу Ефим', 'Чобану Ион', 'Чобану Мария', 'Чобану Илеана', 'Чобану Василий', 'Русу Георгий', 'Лунгу Ана'];
    names.forEach((n, i) => {
      const yy = -h / 2 + 250 + i * 66;
      c.fillStyle = '#2a211c'; c.fillText(`${i + 1}.  ${n}`, -w / 2 + 70, yy);
      c.fillText('с. Шапте-Бань', 110, yy);
      if (i >= 2 && i <= 5 && hi > 0) {
        const hk = seg(hi, (i - 2) * 0.25, (i - 2) * 0.25 + 0.3);
        c.strokeStyle = 'rgba(200,20,20,0.85)'; c.lineWidth = 6;
        c.beginPath(); c.moveTo(-w / 2 + 60, yy + 12); c.lineTo(-w / 2 + 60 + (w - 120) * hk, yy + 12); c.stroke();
      }
    });
    c.strokeStyle = 'rgba(150,25,25,0.75)'; c.lineWidth = 5;
    c.beginPath(); c.arc(200, h / 2 - 120, 70, 0, 7); c.stroke(); c.beginPath(); c.arc(200, h / 2 - 120, 52, 0, 7); c.stroke();
    c.fillStyle = 'rgba(150,25,25,0.75)'; c.font = '800 22px Nunito'; c.textAlign = 'center'; c.fillText('12.VI.1941', 200, h / 2 - 112);
    c.restore();
  }
  // father's letter
  letter(t, t0, t1) {
    if (t < t0 || t > t1) return;
    const c = this.x;
    const k = easeOut(seg(t, t0, t0 + 0.6)), out = 1 - seg(t, t1 - 0.5, t1);
    c.save(); c.globalAlpha = out;
    c.translate(W / 2, 900 + (1 - k) * 500); c.rotate(0.03);
    const w = 800, h = 1000;
    c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 40; c.shadowOffsetY = 20;
    c.fillStyle = '#ead9b5'; c.fillRect(-w / 2, -h / 2, w, h); c.shadowColor = 'transparent';
    // fold lines and stains
    c.strokeStyle = 'rgba(120,90,50,0.25)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-w / 2, -h / 6); c.lineTo(w / 2, -h / 6); c.moveTo(-w / 2, h / 6); c.lineTo(w / 2, h / 6); c.stroke();
    const r = rng(9);
    for (let i = 0; i < 9; i++) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 80); g.addColorStop(0, 'rgba(140,100,50,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(-w / 2 + r() * w, -h / 2 + r() * h); c.fillStyle = g; c.fillRect(-80, -80, 160, 160); c.restore(); }
    // ruled lines
    c.strokeStyle = 'rgba(80,90,140,0.25)'; c.lineWidth = 2;
    for (let i = 0; i < 13; i++) { c.beginPath(); c.moveTo(-w / 2 + 40, -h / 2 + 150 + i * 62); c.lineTo(w / 2 - 40, -h / 2 + 150 + i * 62); c.stroke(); }
    const text = ['Dragii mei,', 'sunt sănătos. Muncim', 'la pădure, e frig mult.', 'Mi-e tare dor de voi.', 'Ileana, ai grijă de', 'mama și de Vasilică.', 'Ne vom vedea, cu voia', 'lui Dumnezeu.', '', '              — Tata'];
    const total = text.join('').length;
    let n = Math.floor(seg(t, t0 + 0.6, t0 + 4.2) * total);
    c.fillStyle = '#23304f'; c.font = '700 58px Caveat'; c.textAlign = 'left';
    text.forEach((s, i) => {
      const part = s.slice(0, Math.max(0, n)); n -= s.length;
      c.fillText(part, -w / 2 + 70, -h / 2 + 140 + i * 62);
    });
    c.fillStyle = 'rgba(40,40,40,0.6)'; c.font = '700 26px Nunito'; c.textAlign = 'right';
    c.fillText('Ivdellag, 1942', w / 2 - 50, -h / 2 + 60);
    c.restore();
  }
  // text card lines for the ending
  endCard(t, t0) {
    if (t < t0) return;
    const c = this.x;
    const items = [
      { at: 0.4, txt: '12–13 IUNIE 1941', size: 80, color: '#FFE08A', y: 470 },
      { at: 1.6, txt: '18.392 de persoane deportate', size: 60, color: '#FFFFFF', y: 590 },
      { at: 2.2, txt: 'de pe teritoriul actual', size: 50, color: '#FFFFFF', y: 670 },
      { at: 2.6, txt: 'al Republicii Moldova', size: 50, color: '#FFFFFF', y: 735 },
    ];
    for (const it of items) {
      const k = seg(t, t0 + it.at, t0 + it.at + 0.5);
      if (k <= 0) continue;
      this.strokeText(it.txt, W / 2, it.y + (1 - easeOut(k)) * 30, { size: it.size, color: it.color, stroke: 12, alpha: k });
    }
    const k2 = seg(t, t0 + 9.0, t0 + 9.8);
    if (k2 > 0) {
      this.strokeText('Personajele sunt fictive.', W / 2, 1490, { size: 52, color: '#FFFFFF', stroke: 9, alpha: k2, weight: 800 });
      this.strokeText('Evenimentele sunt reale.', W / 2, 1560, { size: 52, color: '#FFE08A', stroke: 9, alpha: k2, weight: 900 });
      this.strokeText('Documente și mărturii: Muzeul Național de Istorie a Moldovei', W / 2, 1650, { size: 30, color: '#E8E0D0', stroke: 6, alpha: k2 * 0.95, weight: 800 });
    }
  }
  fadeBlack(a) { if (a <= 0) return; const c = this.x; c.save(); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore(); }
  letterbox(a) {
    if (a <= 0) return; const c = this.x; const h = 120 * a;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, h); c.fillRect(0, H - h, W, h);
  }
}
function wrap(c, txt, size, maxW) {
  c.font = `900 ${size}px Nunito`;
  const words = txt.split(' '); const out = []; let cur = '';
  for (const w of words) { const s = cur ? cur + ' ' + w : w; if (c.measureText(s).width > maxW && cur) { out.push(cur); cur = w; } else cur = s; }
  if (cur) out.push(cur);
  return out;
}
function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
