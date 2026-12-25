#!/usr/bin/env node
/* THE TOWER's mattes, measured: node scripts/tower-mattes.mjs --port 5711 [--legs 4,5,6] [--w 480]
   For every leg and each of its doors (?mask=a, ?mask=b): how white the picture is where it must be all white (a at 0, b at P: ≥ 99.9 %),
   and how much of the picture is not black where the eye does not look through the door's opening (must be 0). Exit code 1 if one fails. */
import fs from 'node:fs';
const puppeteer = (await import('puppeteer-core')).default, A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
const exe = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p)), W = +(A.w || 480), H = Math.round(W * 9 / 16), legs = (A.legs || '0,1,2,3,4,5,6,7,8,9,10').split(',').map(Number);
const b = await puppeteer.launch({ executablePath: exe, headless: 'new', protocolTimeout: 600000, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'], defaultViewport: { width: W, height: H } }); let bad = 0;
try { for (const n of legs) for (const m of ['a', 'b']){ if ((n === 0 && m === 'a') || (n === 10 && m === 'b')) continue; const p = await b.newPage();
  await p.goto(`http://localhost:${A.port || 5711}/album-tower.html?leg=${n}&mask=${m}`, { waitUntil: 'domcontentloaded', timeout: 120000 }); await p.waitForFunction(() => window.__dev?.P > 0, { timeout: 150000 });
  const r = await p.evaluate(async (m, W) => { const d = __dev, S = d.S, D = m === 'a' ? S.doorA : S.doorB, P = S.P, T = m === 'a' ? [0, .2, .5, .9, 1.3, 1.7, 2.1, 3, 5] : [P - 5, P - 3, P - 2.2, P - 1.6, P - 1.1, P - .6, P - .2, P], out = [], V = d.THREE.Vector3, cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
    for (const t of T){ const im = new Image(), url = d.grab(t, W, 1, 1), c = d.camera.clone(); im.src = await url; await im.decode(); cv.width = im.width; cv.height = im.height; g.drawImage(im, 0, 0); const q = g.getImageData(0, 0, im.width, im.height).data, e = c.position, n = new V(...D.n), C = new V(...D.c), v = new V(); let white = 0, leak = 0, N = 0;
      for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++){ const k = q[(y * im.width + x) * 4]; N++; if (k > 230) white++; if (k > 40){ v.set((x + .5) / im.width * 2 - 1, 1 - (y + .5) / im.height * 2, .5).unproject(c).sub(e); const s = C.clone().sub(e).dot(n) / v.dot(n), h = v.multiplyScalar(s).add(e).sub(C).length(); if (!(s > 0) || h > 3.4 * 1.04 + .02 * e.distanceTo(C) / 10) leak++; } }
      out.push([t, white / N * 100, leak / N * 100]); } return out; }, m, W);
  const end = m === 'a' ? r[0] : r.at(-1), ok = end[1] >= 99.9 && r.every(x => x[2] < .02); if (!ok) bad++; console.log(`leg ${String(n).padStart(2)} ${m} ${ok ? 'ok ' : 'BAD'}  ` + r.map(x => `${x[0].toFixed(1)}: ${x[1].toFixed(1)}%${x[2] > .004 ? ` leak ${x[2].toFixed(3)}%` : ''}`).join('  ')); await p.close(); } }
catch (e){ console.error(e.message); bad++; } await b.close(); process.exit(bad ? 1 : 0);
