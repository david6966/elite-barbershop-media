// Headless renderer: serves the project, drives Chromium frame by frame, pipes JPEGs to ffmpeg.
// Usage:
//   node tools/render.js --stills 5,10.5,20 --outdir build/stills [--scale 0.5]
//   node tools/render.js --from 0 --to 10 --fps 30 --out build/seg_000.mp4
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => { if (v.startsWith('--')) a.push([v.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]); return a; }, []));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/src/index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); rsp.end(); return; }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

(async () => {
  const srv = await serve();
  const port = srv.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('[page]', m.text()); });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const t0 = Date.now();

  if (args.stills) {
    const times = String(args.stills).split(',').map(Number);
    const outdir = path.join(ROOT, args.outdir || 'build/stills');
    fs.mkdirSync(outdir, { recursive: true });
    for (const t of times) {
      const s = Date.now();
      const url = await page.evaluate((t) => window.renderFrame(t, { quality: 0.9 }), t);
      fs.writeFileSync(path.join(outdir, `t_${t.toFixed(2).padStart(7, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
      console.log(`t=${t} ${(Date.now() - s)}ms`);
    }
  } else {
    const fps = Number(args.fps || 30);
    const from = Number(args.from || 0), to = Number(args.to || 1);
    const f0 = Math.round(from * fps), f1 = Math.round(to * fps);
    await page.evaluate(([a, b]) => window.prepare(a, b), [from, to]);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', String(args.crf || 17), '-pix_fmt', 'yuv420p', '-r', String(fps), path.resolve(ROOT, args.out)], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = f0; f < f1; f++) {
      const url = await page.evaluate((t) => window.renderFrame(t, { quality: 0.93 }), f / fps);
      const buf = Buffer.from(url.split(',')[1], 'base64');
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if ((f - f0) % 30 === 0) console.log(`frame ${f}/${f1} ${(((Date.now() - t0) / (f - f0 + 1)) | 0)}ms/f`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
  }
  console.log('total', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await browser.close();
  srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
