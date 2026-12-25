#!/usr/bin/env node
/* node scripts/album-check.mjs <key> — a track's data against the format's rules (no browser). */
import { layoutJuggler, solveJuggler, assembleJuggler } from '../src/juggle.js';
import { heroPlan } from '../src/album/hero.js';
import fs from 'node:fs';
const key = process.argv[2], S = (await import(`../src/album/tracks/${key}.js`)).default, bad = [], say = [];
const NOTE = /^[A-G]#?\d$/, ok = (c, m) => c || bad.push(m), sum = l => l.reduce((a, e) => a + e[1], 0);
const T = sum(S.melody), beat = 60 / S.bpm;
for (const role of ['melody', 'alto', 'bass']){ const v = S[role]; if (!v) continue; const l = Array.isArray(v) ? v : v.notes, d = v.delay || 0;
  ok(Math.abs(sum(l) + d - T) < 1e-6, `LOCK: ${role} = ${sum(l) + d} beats, melody = ${T}`);
  l.forEach((e, i) => { ok(NOTE.test(e[0]) && !/^[EB]#/.test(e[0]), `${role}[${i}] bad note ${e[0]}`); ok(e[1] > 0, `${role}[${i}] duration`); ok(e[2] === undefined || (e[2] >= 0 && e[2] <= 1), `${role}[${i}] vel`); });
  const min = Math.min(...l.map(e => e[1])) * beat; say.push(`${role}: ${l.length} notes, shortest ${min.toFixed(3)} s`); }
const inst = fs.readdirSync(new URL('../src/instruments', import.meta.url), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
for (const [k, l] of Object.entries(S.parts || {})){ ok(inst.includes(k), `no machine "${k}"`); const seen = new Set(); let n = 0;
  l.forEach((e, i) => { ok(e[0] >= -1e-9 && e[0] < T, `${k}[${i}] at beat ${e[0]} outside 0..${T}`); ok(/[A-G]#?\d/.test(e[1]) && !/[EB]#/.test(e[1]), `${k}[${i}] bad note ${e[1]}`); ok(e[2] === undefined || (e[2] > 0 && e[2] <= 1), `${k}[${i}] vel ${e[2]}`); const id = e[0].toFixed(3) + e[1]; if (seen.has(id)) n++; seen.add(id); });
  if (n) bad.push(`${k}: ${n} doubled notes`); say.push(`${k}: ${l.length} notes, ${new Set(l.map(e => e[1])).size} pitches, beats ${Math.min(...l.map(e => e[0]))}..${Math.max(...l.map(e => e[0]))}`); }
for (const [k, l] of Object.entries(S.drums || {})){ l.forEach(h => { const b = Array.isArray(h) ? h[0] : h; ok(b >= 0 && b < T, `drums.${k} beat ${b}`); }); say.push(`drums.${k}: ${l.length}`); }
ok(S.album && NOTE.test(S.album.note || ''), 'album: { n, note } missing'); ok(S.room, 'room missing'); ok(S.barBeats, 'barBeats missing');
const L = layoutJuggler(S), t0 = performance.now(); assembleJuggler(L, solveJuggler(L));
const h = heroPlan(L.voices[0], t => t, L.P, -12);
ok(h.te <= L.P + .02, `THE MARBLE'S EXIT: it lands in the drain ${(h.te - L.P).toFixed(2)} s after the loop ends: make the lead's last note longer`);
console.log(`${key}: ${S.label} · ${S.bpm} bpm · ${T} beats · ${(L.P).toFixed(1)} s loop · belt solved in ${Math.round(performance.now() - t0)} ms, overruns ${L.voices.map(v => v.role + ':' + v.bad).join(' ')}`);
console.log('  ' + say.join('\n  ')); if (L.warnings?.length) console.log('belt warnings:\n  ' + L.warnings.slice(0, 12).join('\n  '));
console.log(bad.length ? 'PROBLEMS\n  ' + bad.slice(0, 40).join('\n  ') : 'OK'); process.exit(bad.length ? 1 : 0);
