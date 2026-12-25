#!/usr/bin/env node
/* THE ALBUM's cutter, proved: tiny synthetic films whose every frame carries its own number and its film's, cut by the
   real scripts/album-cut.mjs, then read back out of the finished file.
     node scripts/album-cut-proof.mjs [--from 1 --to 10] [--prologue 1] [--return 1] [--tmp dir] [--keep 1]
   Checked: every frame of the album is the one planned, in the parts and behind both doors · the colour does not step at a
   join · each film's click is heard at its frame · the parts are even in loudness, no hole at a join · size, rate, LUFS, peak.
   World 2 is made at 60 fps and twice the size, and each world at its own loudness, as real ones may be. Needs ffmpeg. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { planCut, planSound, TRACKS } from './album-cut.mjs';
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1]; const yes = k => A[k] !== undefined && A[k] !== '0';
const from = +(A.from || 1), to = +(A.to || 3), W = 160, H = 90, FPS = 30, SR = 48000, dir = fs.mkdtempSync(path.join(A.tmp || os.tmpdir(), 'album-proof-'));
const ff = (a, input) => { const r = spawnSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...a].filter(x => !(input && x === '-nostdin')), { input, maxBuffer: 1 << 30 }); if (r.status !== 0) throw new Error(String(r.stderr)); return r.stdout; };
const bad = []; const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad.push(what); };
// a film: number and id as bars (white = 1), a world's in the upper half, a ride's in the lower; a world's lower half is its colour
const hue = id => [60 + (id * 67) % 150, 60 + (id * 101) % 150, 60 + (id * 41) % 150];
function film(name, { id, n, ride, k = 1, fps = FPS, level, click, matte }){
  const w = W, h = H, px = Buffer.alloc(w * h * 3 * n), y0 = ride ? 45 : 0;
  const box = (f, xa, xb, ya, yb, c) => { for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++){ const o = (f * h * w + y * w + x) * 3; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; } }, white = [255, 255, 255];
  for (let f = 0; f < n; f++){ if (matte){ const m = matte(f); if (m) box(f, 0, w, 0, m, white); continue; }
    if (!ride) box(f, 0, w, 45, h, hue(id)); for (let b = 0; b < 10; b++){ if (f >> b & 1) box(f, b * 16, b * 16 + 16, y0, y0 + 20, white); if (id >> b & 1) box(f, b * 16, b * 16 + 16, y0 + 20, y0 + 40, white); } }
  const p = path.join(dir, name + '.mp4'), wav = path.join(dir, 'x.raw'), N = Math.round(n / fps * SR), a = new Float32Array(N); let s = id * 7919 + 1, lp = 0;
  if (!matte){ for (let i = 0; i < N; i++){ s = (s * 48271) % 2147483647; lp += .2 * (s / 1073741823.5 - 1 - lp); a[i] = lp * level; } const c = Math.round(click / fps * SR); for (let i = 0; i < 24; i++) a[c + i] = level * 6 * (1 - i / 24); }
  fs.writeFileSync(wav, Buffer.from(a.buffer));
  ff(['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-r', String(fps), '-i', 'pipe:0', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', wav, '-vf', `scale=${w * k}:${h * k}:flags=neighbor:out_color_matrix=bt709:out_range=tv,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '192k', '-shortest', p], px); fs.rmSync(wav);
}
try {
  const HEAD = 66, TAIL = 36, frames = {}, info = {}, make = (name, o) => { film(name, o); frames[name] = Math.round(o.n * FPS / (o.fps || FPS)); info[name] = o; };
  const ride = i => { const n = 130 + i * 3; make('leg' + i, { id: 32 + i, n, ride: true, level: .1, click: 60 });
    if (i) film(`leg${i}-a`, { id: 0, n, matte: f => f === 0 ? H : f < TAIL + 20 ? 43 : 0 }); if (i < 10) film(`leg${i}-b`, { id: 0, n, matte: f => f === n - 1 ? H : f >= n - HEAD - 20 ? 43 : 0 }); };
  if (yes('prologue')) ride(0); for (let i = from; i <= to; i++){ const x = i === 2 ? 2 : 1; make(TRACKS[i], { id: i, n: (170 + i * 5) * x, fps: FPS * x, k: x, level: [.08, .3, .15][i % 3], click: 90 * x }); if (i < to || yes('return')) ride(i); }
  const out = path.join(dir, 'album.mp4'), flags = [...(yes('prologue') ? ['--prologue', '1'] : []), ...(yes('return') ? ['--return', '1'] : [])];
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./album-cut.mjs', import.meta.url)), '--films', dir, '--out', out, '--from', String(from), '--to', String(to), '--size', `${W}x${H}`, '--fps', String(FPS), '--crf', '8', '--tmp', dir, ...flags], { encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr); console.log(r.stdout.trim());
  const cut = planCut({ from, to, prologue: yes('prologue'), ret: yes('return'), frames, fps: FPS }), snd = planSound(cut);
  const v = ff(['-i', out, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']), F = W * H * 3, px = (f, x, y) => { const o = f * F + (y * W + x) * 3; return [v[o], v[o + 1], v[o + 2]]; };
  const bits = (f, y) => { let n = 0; for (let b = 0; b < 10; b++) if (px(f, b * 16 + 8, y)[1] > 70) n |= 1 << b; return n; };
  check(v.length === cut.frames * F, `${v.length / F} frames of ${W}x${H}, ${cut.frames} planned`);
  let wrong = 0, seen = 0, step = 0; const say = (f, what, got, want) => { if (got !== want && wrong++ < 8) console.log(`     frame ${f} ${what}: ${got}, should be ${want}`); seen++; };
  const world = (f, i, n) => { const k = info[TRACKS[i]].fps / FPS || 1; say(f, 'world', bits(f, 30), i); const g = bits(f, 10); say(f, `${TRACKS[i]} picture`, k === 1 ? g : g >> 1, n); };
  const colour = (f, i) => { const c = px(f, 80, 70), h = hue(i); step = Math.max(step, ...c.map((x, j) => Math.abs(x - h[j]))); };
  for (const q of cut.parts) for (let j = 0; j < q.frames; j++){ const f = q.start + j; if (q.kind === 'world'){ world(f, q.world, q.first + j); colour(f, q.world); continue; }
    if (q.a && j < TAIL) world(f, q.a, frames[TRACKS[q.a]] - TAIL + j); if (q.b && j >= q.frames - HEAD) world(f, q.b, j - (q.frames - HEAD));
    if (q.a && j === 0) colour(f, q.a); else if (q.b && j === q.frames - 1) colour(f, q.b); else { say(f, 'ride', bits(f, 75), 32 + q.leg); say(f, `${q.name} picture`, bits(f, 55), j); } }
  check(!wrong, `${seen} numbers read off the pictures, ${wrong} wrong`); check(step <= 4, `colour, straight and through a door: at most ${step} of 255 off`);
  // the sound
  const raw = ff(['-i', out, '-ac', '1', '-f', 'f32le', '-ar', String(SR), '-']), s = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + (raw.length & ~3))); let late = 0;
  const rms = (a, b) => { const i = Math.round(a * SR), j = Math.min(s.length, Math.round(b * SR)); let e = 0; for (let k = i; k < j; k++) e += s[k] * s[k]; return 10 * Math.log10(e / (j - i) + 1e-12); };
  for (const q of snd){ const o = info[q.name], t = q.at + o.click / (o.fps || FPS), m = Math.round(t * SR); let top = 0, at = 0; for (let k = m - 4800; k < m + 4800; k++) if (Math.abs(s[k]) > top){ top = Math.abs(s[k]); at = k; } const d = (at - m) / SR * 1000; if (Math.abs(d) > Math.abs(late)) late = d; }
  check(Math.abs(late) < 2, `clicks: at most ${late.toFixed(2)} ms from their frames`);
  const mid = cut.parts.map((q, i) => { const a = snd[i].at + snd[i].dur * .5; return rms(a - .25, a + .25); }); check(Math.max(...mid) - Math.min(...mid) < 3, `the middles of the parts lie within ${(Math.max(...mid) - Math.min(...mid)).toFixed(1)} dB`);
  let low = 0, high = 0; const ref = mid.reduce((a, b) => a + b) / mid.length; for (const q of cut.parts.slice(1)) for (let t = q.start / FPS - 2.6; t < q.start / FPS + 1.6; t += .1){ const d = rms(t, t + .1) - ref; low = Math.min(low, d); high = Math.max(high, d); } check(low > -4 && high < 8, `through the joins the level moves ${low.toFixed(1)} … +${high.toFixed(1)} dB (clicks in it)`);
  const e = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.split('Summary:')[1], I = +/I:\s*(-?[\d.]+)/.exec(e)[1], pk = +/Peak:\s*(-?[\d.]+)/.exec(e)[1]; check(I >= -16 && I <= -14 && pk <= -1.3, `${I} LUFS, peak ${pk} dBFS`);
} catch (e){ bad.push(e.message); console.error(e.message); }
finally { if (yes('keep')) console.log('kept', dir); else fs.rmSync(dir, { recursive: true, force: true }); }
process.exit(bad.length ? 1 : 0);
