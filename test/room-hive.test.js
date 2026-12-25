import { describe, it, expect } from 'vitest';
import { CROWD, CROWD2, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import { disposeTree, STAGE } from '../src/rooms/common.js';
import room from '../src/rooms/hive.js';
import { HIVE, TOP_ROW, SW, solveHive, touching, colOf, cellAngle, rowOf, midiOf, DA, OUT } from '../src/rooms/hive-score.js';
import { BLADES, POUR, inBlade } from '../src/rooms/hive-comb.js';
import { CLUMPS } from '../src/rooms/hive-ground.js';
import { giantForm, giantAt, SWARM } from '../src/rooms/hive-bees.js';
import { filmAt, sanitizeFilm } from '../src/film/cameras.js';
import song from '../src/album/tracks/bumblebee.js';
/* ============================================================
   The Hive (src/rooms/hive.js): what is particular to it. The generic contract runs for every room in
   test/room-contract.test.js.
   ============================================================ */
const beat = 60 / song.bpm, loopBeats = song.melody.reduce((s, n) => s + n[1], 0), rollT = 2.6, at = b => rollT + b * beat;
const CUE = { beat, rollT, loopBeats, P: rollT + loopBeats * beat + 1.2, melody: song.melody, drums: song.drums, world: song.world, start: -.6 };
const G = solveHive(CUE, CROWD), F = song.world.form;

describe('The Hive: the wall is a keyboard', () => {
  it('its lattice closes: right is a semitone, up-right +4, up-left +3, and every cell the line lights has the note\'s pitch', () => {
    for (const m of [52, 69, 93]) for (let r = 0; r < 20; r++){ const c = colOf(m, r); expect(colOf(m + 1, r)).toBe((c + 1) % HIVE.COLS); expect(colOf(m + 4, r + 1)).toBe(c); expect(colOf(m + 3, r + 1)).toBe((c + HIVE.COLS - 1) % HIVE.COLS); }
    expect(HIVE.COLS % 12).toBe(0);
    for (const e of G.notes) expect(((e.c + 48 + 4 * e.r - e.m) % HIVE.COLS + HIVE.COLS) % HIVE.COLS).toBe(0);
  });
  it('every sixteenth of the line lights a cell, on its beat, in order', () => {
    expect(G.notes.length).toBe(song.world.line.length);
    song.world.line.forEach(([b, n], i) => { expect(G.notes[i].t).toBeCloseTo(at(b), 6); expect(G.notes[i].m).toBe(midiOf(n)); });
    expect(G.cells.reduce((s, k) => s + k.t.length, 0)).toBe(G.notes.length);
  });
  it('the thread is a crawl from cell to neighbour (the tune is nearly all semitones), and it climbs', () => {
    let apart = 0; for (let i = 1; i < G.notes.length; i++) if (!touching(G.notes[i - 1], G.notes[i])) apart++;
    expect(apart / G.notes.length).toBeLessThan(.2);
    expect(Math.max(...G.notes.map(e => e.r))).toBeLessThanOrEqual(TOP_ROW);
    const mean = l => l.reduce((s, e) => s + e.r, 0) / l.length; expect(mean(G.notes.slice(-60)) - mean(G.notes.slice(0, 60))).toBeGreaterThan(7);
  });
  it('the hive turns to keep the live cell over the stage, slowly, and closes on itself at the seam', () => {
    for (const e of G.notes){ let a = cellAngle(e.r, e.c) + G.turn(e.t); a -= Math.round(a / (2 * Math.PI)) * 2 * Math.PI; expect(Math.abs(a)).toBeLessThan(.75); }
    for (let t = 0; t < G.P - .1; t += .05) expect(Math.abs(G.turn(t + .05) - G.turn(t)) / .05).toBeLessThan(.42);
    const gap = (G.turn(G.P - 1e-6) - G.turn(0)) / (2 * Math.PI); expect(Math.abs(gap - Math.round(gap))).toBeLessThan(1e-3);
  });
  it('honey: none before a cell is first played, more each time (until a blow empties it), gone by the next lap', () => {
    const k = G.cells.reduce((m, c) => c.t.length > m.t.length ? c : m), o = [0, 0, 0, 0], era = t => k.drain.filter(d => d <= t).length;
    G.cellState(k, k.t[0] - .01, o); expect(o).toEqual([0, 0, -1, 0]);
    G.cellState(k, k.t[0] + .001, o); expect(o[0]).toBeGreaterThan(.3 * k.w[0]); expect(o[3]).toBeGreaterThan(.99);
    let last = 0; for (let i = 0; i < k.t.length; i++) if (!(k.t[i + 1] - k.t[i] < .4) && era(k.t[i]) === era(k.t[i] + .4)){ if (i && era(k.t[i - 1]) !== era(k.t[i])) last = 0; G.cellState(k, k.t[i] + .4, o); expect(o[1]).toBeGreaterThan(last); last = o[1]; }
    G.cellState(k, G.P - .01, o); expect(o[1]).toBeLessThan(.01);
  });
  it('what a loud note spills fills cells of its own, after the note, and is gone by the next lap', () => {
    const own = new Set(G.cells.map(k => k.idx)), o = [0, 0, 0, 0]; expect(G.spill.length).toBeGreaterThan(150); expect(new Set(G.spill.map(k => k.idx)).size).toBe(G.spill.length);
    for (const k of G.spill){ expect(own.has(k.idx)).toBe(false); expect(k.t.every((t, i) => !i || t > k.t[i - 1])).toBe(true); G.spillState(k, k.t[0] - .01, o); expect(o[1]).toBe(0); G.spillState(k, k.t[0] + .5, o); if (k.t[0] < G.P - 6) expect(o[1]).toBeGreaterThan(0); G.spillState(k, G.P - .01, o); expect(o[1]).toBeLessThan(.01); }
  });
  it('each of the first two swats knocks the honey out of the wall, and the tune fills it again', () => {
    const o = [0, 0, 0, 0], full = t => G.cells.filter(k => G.cellState(k, t, o)[1] > .3).length + G.spill.filter(k => G.spillState(k, t, o)[1] > .3).length;
    expect(G.blows).toEqual([F.SWAT, F.FALL].map(at));
    for (const [t, next] of [[at(F.SWAT), at(F.HIGH)], [at(F.FALL), at(F.TOP)]]){ const before = full(t - .02), after = full(t + 1.2); expect(before).toBeGreaterThan(120); expect(after).toBeLessThan(before * .12); expect(full(next)).toBeGreaterThan(before * .5); }
    // (no cell jumps: it runs out, it does not blink out)
    for (const k of G.cells.slice(0, 60)) for (const d of k.drain){ const a = G.cellState(k, d - 1e-4, o)[1], b = G.cellState(k, d + 1e-4, o)[1]; expect(Math.abs(a - b)).toBeLessThan(.02); }
  });
  it('the marble\'s own tune blooms on six cells of its own pitches, clear of the belt from where the camera stands', () => {
    expect(G.tune.map(e => e.m)).toEqual(song.melody.reduce((l, [n, d]) => { if (l.b >= F.tune[0] && l.b < F.tune[1] && d >= .5) l.o.push(midiOf(n)); l.b += d; return l; }, { b: 0, o: [] }).o); expect(G.tune.length).toBe(6);
    const film = sanitizeFilm(song.film), ndc = (q, p) => { const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nz = a => a.map(v => v / Math.hypot(...a)), f = nz(sub(q.aim, q.eye)), r = nz(cr(f, [0, 1, 0])), u = cr(r, f), d = sub(p, q.eye), z = dot(d, f), k = Math.tan(q.fov * Math.PI / 360); return [dot(d, r) / z / k * 9 / 16, dot(d, u) / z / k]; };
    for (const e of G.tune){ expect(((e.c + 48 + 4 * e.r - e.m) % 12 + 12) % 12).toBe(0);
      if (e.t > at(F.SWAT - 2)) continue; const q = filmAt(film, (e.t - rollT) / beat + .2, song.filmCarry), [x, y] = ndc(q, G.cellPos(e.r, e.c, e.t)); expect(Math.abs(x)).toBeLessThan(.85); expect(y).toBeLessThan(.9); expect(y).toBeGreaterThan(ndc(q, [0, 15.9, -12.3])[1]); }
  });
  it('a sixteenth is a flash, not a glow: most of it is gone when the next one comes', () => {
    const k = G.cells.find(k => k.t.length === 1 && k.w[0] > .4), a = [0, 0, 0], b = [0, 0, 0]; G.cellState(k, k.t[0] + .001, a); G.cellState(k, k.t[0] + beat / 4, b); expect(b[0]).toBeLessThan(a[0] * .55);
  });
  it('the dome is drawn conformally: a cell\'s width is always 1/96 of its ring', () => {
    for (const r of [0, 15, 30, 51]){ const o = rowOf(r); expect(o.rad * DA).toBeCloseTo(HIVE.R * DA * o.s, 6); }
  });
});

describe('The Hive: three swats, three misses', () => {
  const s = [0, 0, 0], b = new Float32Array(8), head = w => [HIVE.SPINE[0] - HIVE.ARM, w.y, HIVE.SPINE[1] + HIVE.FACE];
  it('the swatter lies flat on the comb exactly on each beat, coming down hard, and never goes through it', () => {
    expect(G.swats.map(w => w.t)).toEqual(F.swats.map(at));
    for (const w of G.swats){ G.swat(w.t, s); expect(s[0]).toBeCloseTo(0, 6); expect(s[1]).toBe(w.y); G.swat(w.t - .02, s); expect(s[0]).toBeGreaterThan(.1); G.swat(w.t - .4, s); expect(s[0]).toBeGreaterThan(1.7); }
    for (let t = -1; t < G.P; t += .01){ G.swat(t, s); expect(s[0]).toBeGreaterThanOrEqual(0); expect(s[0]).toBeLessThan(2.1); }
  });
  it('its carriage and its arm move, never jump: at 240 frames a second, and across the seam', () => {
    const q = [0, 0, 0]; for (let t = 0; t < G.P - .005; t += 1 / 240){ G.swat(t, s); G.swat(t + 1 / 240, q); expect(Math.abs(q[1] - s[1]) * 240, `carriage at ${t}`).toBeLessThan(40); expect(Math.abs(q[0] - s[0]), `arm at ${t}`).toBeLessThan(.12); }
    G.swat(G.P - 1e-3, s); G.swat(G.P + 1e-3, q); expect(Math.abs(q[0] - s[0])).toBeLessThan(.1); expect(Math.abs(q[1] - s[1])).toBeLessThan(.1);
  });
  it('she sits there until the last moment, and is not there when it lands', () => {
    for (const [i, w] of G.swats.entries()){ const h = head(w); if (i !== 1){ G.bee(w.t - .2, b); expect(Math.hypot(b[0] - h[0], b[1] - h[1], b[2] - h[2])).toBeLessThan(HIVE.HEAD); } G.bee(w.t, b); expect(Math.abs(b[1] - w.y) > HIVE.HEAD || b[2] - h[2] > 4).toBe(true); }
  });
  it('the second one lands on the giant: somebody of its tail is within two units of the head, and the comb is behind', () => {
    const w = G.swats[1], g = [0, 0, 0, 0, 0, 0, 0], h = head(w); G.giant(w.t, g); let d = 1e9; for (const e of giantForm()) if (Math.abs(e.hinge) < .5){ const p = giantAt(e.p, g, w.t / beat); d = Math.min(d, Math.hypot(Math.max(0, Math.hypot(p[0] - h[0], p[1] - h[1]) - HIVE.HEAD), p[2] - h[2])); } expect(d).toBeLessThan(2);
  });
  it('the empty bar: nothing of hers in it until "bzz?", when she is sitting on the swatter', () => {
    G.bee(at(118.75), b); expect(b[1]).toBeGreaterThan(G.swats[0].y + 4); expect(Math.abs(b[0] - head(G.swats[0])[0])).toBeLessThan(2); G.swat(at(118.75), s); expect(s[0]).toBeLessThan(.02);
    G.bee(at(117), b); expect(b[1]).toBeGreaterThan(G.swats[0].y + 15);
  });
  it('the arm swings outside the stage\'s back wall', () => { for (let t = 0; t < G.P; t += .02){ G.swat(t, s); expect(HIVE.SPINE[1] + (HIVE.ARM + HIVE.HEAD) * Math.sin(s[0]) + (HIVE.FACE + .55) * Math.cos(s[0])).toBeLessThan(STAGE.BACK + .3); } });
});

describe('The Hive: the bees', () => {
  it('her path is finite and never jumps, over the whole loop', () => {
    const a = new Float32Array(8), b = new Float32Array(8); let v = 0;
    for (let t = 0; t < G.P - .02; t += 1 / 120){ G.bee(t, a); G.bee(t + 1 / 120, b); expect([...a].every(Number.isFinite)).toBe(true); v = Math.max(v, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 120); }
    expect(v).toBeLessThan(330);
  });
  it('she is out of the hive at the end of the lap, and home at the start of the next', () => { const b = new Float32Array(8); G.bee(G.P - .01, b); expect(b[1]).toBeGreaterThan(OUT); G.bee(G.P + 1.5, b); const y = b[1]; G.bee(1.5, b); expect(b[1]).toBeCloseTo(y, 3); });
  it('a small one looks into the drain after the marble, and only then', () => {
    const o = new Float32Array(8); expect(G.drainAt).toBeGreaterThan(at(F.LAST)); for (const t of [0, 20, G.drainAt - 1.3]) expect(G.guest(t, o)).toBeNull();
    for (let t = G.drainAt; t < G.P - .02; t += .1){ expect(G.guest(t, o)).toBeTruthy(); expect([...o].every(Number.isFinite)).toBe(true); expect(Math.hypot(o[0] - song.world.drain[0], o[2] - song.world.drain[1])).toBeGreaterThan(1.05); }
  });
  it('the swarm\'s texture is filled and finite; the giant has a bee for every place, gold and black both', () => {
    expect(G.swarm.length).toBe(SW * 16); expect(G.swarm.every(Number.isFinite)).toBe(true);
    const f = giantForm(); expect(f.length).toBe(SWARM); for (const b of [0, 1, 2, 3, 4]) expect(f.filter(e => e.band === b).length, `band ${b}`).toBeGreaterThan(40);
    const z = f.map(e => e.p[2]); expect(Math.max(...z) - Math.min(...z)).toBeGreaterThan(30);
  });
  it('every number is a number, on every beat of the form and every note of the tune', () => {
    const o = new Float32Array(16), marks = [...Object.values(F).flat().filter(Number.isFinite).map(at), ...G.tune.map(e => e.t), ...G.rings.map(r => r.t)];
    for (const m of marks) for (const t of [m - 1e-6, m, m + 1e-6]){ for (const f of ['mood', 'tint', 'bee', 'swat', 'giant', 'bass', 'hero']) expect([...G[f](t, o)].every(Number.isFinite), `${f} ${t}`).toBe(true); expect(Number.isFinite(G.flash(t) + G.turn(t) + G.lead(t, 'marimba'))).toBe(true); for (const k of [...G.cells, ...G.spill].slice(0, 40)) expect((k.h ? G.spillState : G.cellState)(k, t, [0, 0, 0, 0]).every(Number.isFinite)).toBe(true); }
  });
  it('any other song works too: no world, no drums, no cues at all', () => {
    for (const c of [CUES, { ...CUES, drums: null }, null, undefined]){ const g = solveHive(c), o = new Float32Array(16); for (const t of [-2, 0, 5, 40]){ for (const f of ['mood', 'tint', 'bee', 'swat', 'giant', 'bass']) expect([...g[f](t, o)].every(Number.isFinite), f).toBe(true); expect(Number.isFinite(g.turn(t))).toBe(true); } }
  });
});

describe('The Hive: it all stands clear of the stage', () => {
  it('the hanging combs, the spine and the honey vat are outside the stage\'s walls', () => {
    const inside = (x, z) => Math.abs(x) < STAGE.HW && z > STAGE.BACK && z < STAGE.FRONT;
    for (const b of BLADES) for (let u = -1; u <= 1; u += .1){ const x = b.x + u * b.w / 2 * Math.cos(b.yaw), z = b.z - u * b.w / 2 * Math.sin(b.yaw); for (let y = STAGE.FLOOR; y < STAGE.CEIL; y += 3) if (inBlade(b, u, y)) expect(inside(x, z), `${b.x} ${u}`).toBe(false); }
    expect(inside(...HIVE.SPINE)).toBe(false); expect(inside(POUR.x - POUR.R, POUR.z + POUR.R)).toBe(false);
    for (const [x, z, r] of CLUMPS) for (let a = 0; a < 6.3; a += .3) expect(inside(x + Math.cos(a) * r * 1.1, z + Math.sin(a) * r * 1.1), `clump ${x} ${z}`).toBe(false);
  });
  it('it can be staged twice, and driven through the song', () => {
    const { b } = buildRoom(room); for (const c of [CROWD, CROWD2]){ b.place(c, planOf(c)); for (const t of [-2, 3, at(116.1), at(172), at(214)]) b.update(1 / 60, t, null, 0, CUE); } disposeTree(b.group); b.dispose();
  });
});
