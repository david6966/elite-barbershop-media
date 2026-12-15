# Deportarea din 12–13 iunie 1941 — animație POV 3D

Scurt-metraj vertical (1080×1920, 30 fps, ~2 min) din perspectiva Ilenei (10 ani),
în stilul „POV cartoon 3D” (toon shading, contururi, subtitrări mari colorate pe vorbitor).
Personajele sunt fictive; evenimentele sunt reale (deportarea sovietică din Basarabia,
noaptea de 12 spre 13 iunie 1941; 18.392 de persoane deportate de pe teritoriul actual al Republicii Moldova).

## Structură

- `src/` — motorul Three.js (toon + contur + grading), decoruri (`sets/`), personaje (`lib/chars.js`),
  recuzită (`lib/props.js`), texturi procedurale (`lib/textures.js`), regia cadrelor (`shots.js`),
  subtitrări și documente (`overlay.js`).
- `audio/` — voci (ElevenLabs v3, câte o voce per personaj), efecte sonore și muzică.
- `data/` — momentele cuvintelor (pentru subtitrări și sincronizarea buzelor) și cronologia replicilor.
- `tools/build_audio.py` — taie replicile, le plasează pe cronologie, adaugă reverberație/ambianță, mixează `build/mix.wav`.
- `tools/render.js` — randare headless (Chromium + Playwright) cadru cu cadru → MP4.

## Construire

```bash
npm install
python3 tools/build_audio.py                      # build/mix.wav, build/lines.json, build/env.json
NODE_PATH=$(npm root -g) node tools/render.js --from 0 --to 124.5 --fps 30 --out build/video.mp4
ffmpeg -i build/video.mp4 -i build/mix.wav -c:v copy -c:a aac -b:a 192k -shortest final/deportare_1941.mp4
```
