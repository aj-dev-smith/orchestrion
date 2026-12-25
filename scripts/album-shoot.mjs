#!/usr/bin/env node
/* THE ALBUM's camera and microphone, one headless Chrome per call. This machine is busy: at most three
   quick looks and one film run at a time (slots in /tmp: a call waits its turn).
     node scripts/album-shoot.mjs info  --port 5701 --song <key>                       the stage: boxes, the marble's path, errors
     node scripts/album-shoot.mjs sheet --port 5701 --song <key> --out a.jpg [--beats 0,8,16 | --every 16] [--cols 4] [--w 640]
           [--cam film|stage|auto] [--pose ex,ey,ez,ax,ay,az,fov]                      a contact sheet, each frame with its beat
     node scripts/album-shoot.mjs film  --port 5701 --song <key> --out a.mp4 [--short 1080] [--fps 30] [--from -2.2] [--secs n]
     node scripts/album-shoot.mjs sound --port 5701 --song <key> --out a.wav            the mix (fast: no picture) + loudness by section
     --t "0,1.5,3" instead of --beats: seconds (a page of the tower), --sub n moments per picture there
     --page 'album-tower.html?leg=1' instead of --song: any page of ours that offers window.__dev the same way */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const puppeteer = (await import('puppeteer-core')).default;
const mode = process.argv[2], A = {}; for (let i = 3; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
const nap = ms => new Promise(r => setTimeout(r, ms));
// slots: three quick looks at once, and one film
const SLOTS = mode === 'film' ? ['/tmp/album-shoot.film'] : [0, 1, 2].map(i => `/tmp/album-shoot.${i}`); let LOCK = null;
while (!LOCK){ for (const d of SLOTS){ try { fs.mkdirSync(d); fs.writeFileSync(d + '/pid', String(process.pid)); LOCK = d; break; } catch { try { process.kill(+fs.readFileSync(d + '/pid', 'utf8'), 0); } catch (e){ if (e.code === 'ESRCH') fs.rmSync(d, { recursive: true, force: true }); } } } if (!LOCK) await nap(400); }
const free = () => { if (LOCK) fs.rmSync(LOCK, { recursive: true, force: true }); LOCK = null; };
process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const exe = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
const W = +(A.w || 640), H = Math.round(W * 9 / 16);
const b = await puppeteer.launch({ executablePath: exe, headless: 'new', protocolTimeout: 3600000, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'], defaultViewport: { width: W, height: H } });
let code = 0;
try {
  const p = await b.newPage(), errs = new Set();
  p.on('console', m => { if (['error', 'warn', 'warning'].includes(m.type())) errs.add(`[${m.type()}] ${m.text().slice(0, 600)}`); }); p.on('pageerror', e => errs.add(`[pageerror] ${(e.stack || e.message).slice(0, 900)}`));
  await p.goto(`http://localhost:${A.port}/${A.page || `?song=${A.song}&debug`}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  try { await p.waitForFunction(() => window.__dev?.P > 0 && window.__dev.transport().ready, { timeout: 150000 }); } catch (e){ console.log([...errs].join('\n')); throw e; }
  await p.evaluate(() => document.getElementById('overlay')?.click());   // (the veil: sound on)
  await nap(1500);
  await p.evaluate(() => { const s = document.createElement('style'); s.textContent = 'body > *:not(canvas){visibility:hidden!important}'; document.head.append(s); });
  const S = await p.evaluate(() => { const d = window.__dev; return { P: d.P, beat: d.beat ?? null }; });
  const beat = S.beat ?? 60 / (await p.evaluate(async k => (await import(`/src/album/tracks/${k}.js`)).default.bpm, A.song)), at = x => 2.6 + x * beat, beats = Math.round((S.P - 2.6 - 1.2) / beat);
  if (mode === 'info'){
    console.log(JSON.stringify(await p.evaluate(() => ({ P: __dev.P, hero: __dev.hero?.(), boxes: __dev.boxes?.(), layout: __dev.anchors?.()?.map?.(a => ({ key: a.key, x: +a.x.toFixed(1), z: +a.z.toFixed(1), yaw: a.yaw, w: a.w, d: a.d, lift: a.lift })) })), null, 1));
  } else if (mode === 'sheet'){
    const secs = A.t ? A.t.split(',').map(Number) : null, L = secs || (A.beats ? A.beats.split(',').map(Number) : Array.from({ length: Math.ceil(beats / +(A.every || 16)) }, (_, i) => i * +(A.every || 16)));
    const dir = fs.mkdtempSync('/tmp/album-sheet-');
    await p.evaluate((cam, pose) => { __dev.rate = 0; if (pose){ const q = pose.split(',').map(Number); __dev.pin(q.slice(0, 3), q.slice(3, 6), q[6] || 55); } else __dev.cam(cam); }, A.cam || 'film', A.pose || null);
    const grab = await p.evaluate(() => typeof __dev.grab === 'function');
    for (let i = 0; i < L.length; i++){ if (grab){ fs.writeFileSync(`${dir}/${String(i).padStart(3, '0')}.jpg`, Buffer.from((await p.evaluate((t, w, n) => __dev.grab(t, w, n), secs ? L[i] : at(L[i]), W, +(A.sub || 4))).split(',')[1], 'base64')); continue; }
      await p.evaluate(t => { __dev.t = t; }, secs ? L[i] : at(L[i])); await nap(260); await p.screenshot({ path: `${dir}/${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 86 }); }
    const cols = Math.min(+(A.cols || 4), L.length), rows = Math.ceil(L.length / cols), html = `<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},${W}px);gap:4px;font:600 20px Menlo;color:#fff">${L.map((x, i) => `<div style="position:relative;height:${H}px"><img src="data:image/jpeg;base64,${fs.readFileSync(`${dir}/${String(i).padStart(3, '0')}.jpg`).toString('base64')}" style="display:block"><b style="position:absolute;left:8px;top:6px;text-shadow:0 0 4px #000,0 0 4px #000">${x}</b></div>`).join('')}`;
    const q = await b.newPage(); await q.setViewport({ width: cols * W + (cols - 1) * 4, height: rows * H + (rows - 1) * 4 }); await q.setContent(html); await nap(200); await q.screenshot({ path: A.out, type: 'jpeg', quality: 84 }); fs.rmSync(dir, { recursive: true, force: true });
    console.log(`${A.out}: ${secs ? 'seconds' : 'beats'} ${L.join(', ')} (of ${secs ? S.P : beats})`);
  } else {
    const o = mode === 'sound' ? { shape: 'wide', short: 90, fps: 4 } : { shape: 'wide', short: +(A.short || 1080), fps: +(A.fps || 30) };
    const ref = await p.evaluateHandle(async o => { const r = await __dev.film(o); if (!r) throw new Error('the film failed'); return new Uint8Array(await r.blob.arrayBuffer()); }, { ...o, from: +(A.from ?? -2.2), ...(A.secs ? { secs: +A.secs } : {}) });
    const n = await p.evaluate(u => u.length, ref), mp4 = mode === 'sound' ? A.out + '.mp4' : A.out, f = fs.openSync(mp4, 'w'), K = 3 << 20;
    for (let i = 0; i < n; i += K) fs.writeSync(f, Buffer.from(await p.evaluate((u, i, K) => { let s = ''; const c = u.subarray(i, i + K); for (let j = 0; j < c.length; j += 32768) s += String.fromCharCode.apply(null, c.subarray(j, j + 32768)); return btoa(s); }, ref, i, K), 'base64'));
    fs.closeSync(f);
    if (mode === 'sound'){ spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', mp4, '-vn', A.out]); fs.rmSync(mp4);
      const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', A.out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr, from = +(A.from ?? -2.2);
      const rows = [...r.matchAll(/t:\s*([\d.]+)\s.*?S:\s*(-?[\d.]+)/g)].map(m => [((+m[1] + from - 2.6) / beat), +m[2]]), by = {}; for (const [x, v] of rows){ const k = Math.floor(x / 16) * 16; (by[k] ||= []).push(v); }
      console.log('short-term LUFS by 16 beats:\n' + Object.entries(by).sort((a, b) => a[0] - b[0]).map(([k, v]) => `  ${String(k).padStart(4)}: ${(v.reduce((a, c) => a + c) / v.length).toFixed(1)}`).join('\n')); console.log(r.split('Summary:')[1]); }
    console.log(A.out, (fs.statSync(A.out).size / 1e6).toFixed(1), 'MB');
  }
  if (errs.size) console.log('CONSOLE:\n' + [...errs].slice(0, 12).join('\n'));
} catch (e){ console.error(String(e.message).slice(0, 800)); code = 1; }
await b.close(); process.exit(code);
