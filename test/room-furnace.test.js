import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { CROWD, CROWD2, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import { disposeTree, STAGE } from '../src/rooms/common.js';
import room, { SPINE_AT } from '../src/rooms/furnace.js';
import { solveFurnace, choirTable, stairAt, qrot, hammerDir, FACE, SUN, MAUL, MAX_HITS, PARK, ROWS, STEPS, STEP_TOP, MAX_SPIN, FLOW_N, SLUG, slugsAt, sowAt, tapAt } from '../src/rooms/furnace-score.js';
import { WELL } from '../src/rooms/furnace-floor.js';
import { SONGS } from '../src/songs/index.js';
import song from '../src/album/tracks/furnace.js';
/* ============================================================
   The Furnace (src/rooms/furnace.js): what is particular to it. The generic contract runs for every
   room in test/room-contract.test.js.
   ============================================================ */
const beat = 60 / song.bpm, loopBeats = song.melody.reduce((s, n) => s + n[1], 0), rollT = 2.6;
const CUE = { beat, rollT, loopBeats, P: rollT + loopBeats * beat + 1.2, melody: song.melody, drums: song.drums, world: song.world, start: -.6 };
const G = solveFurnace(CUE), at = b => rollT + b * beat, W = song.world, len = v => Math.hypot(...v), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
void SONGS;

describe('The Furnace: the song forges the moon', () => {
  it('every directed blow is a hit, on its beat', () => {
    expect(G.hits.length).toBeGreaterThan(40); expect(G.all.length).toBeLessThanOrEqual(MAX_HITS);
    for (const [b] of [...W.blows, ...W.answers, ...W.walk, ...W.crown]) expect(Math.min(...G.hits.map(h => Math.abs(h.t - at(b)))), `beat ${b}`).toBeLessThan(1e-6);
    for (let i = 1; i < G.hits.length; i++) expect(G.hits[i].t).toBeGreaterThan(G.hits[i - 1].t);
  });
  it('the ball is turned so that each crater lies under its hammer when the blow lands', () => {
    for (const h of G.hits){ const w = qrot(G.q(h.t), h.p), d = hammerDir(h.h); expect(len(h.p)).toBeCloseTo(1, 5); expect(dot(w, d) / len(d), `t ${h.t}`).toBeGreaterThan(.99999); }
  });
  it('every loud crash of the hot sections is a stroke on the ball', () => {
    const loud = song.drums.crash.map(c => Array.isArray(c) ? c : [c, 1]).filter(([b, v = 1]) => v >= .8 && G.heat(at(b)) > .3); expect(loud.length).toBeGreaterThan(10);
    for (const [b] of loud) expect(Math.min(...G.hits.map(h => Math.abs(h.t - at(b)))), `crash ${b}`).toBeLessThan(.01);
  });
  it('the ball never spins faster than a thing that size may', () => {
    let q = G.q(0).slice(), top = 0; for (let t = .01; t < G.P; t += .01){ const k = G.q(t).slice(); top = Math.max(top, 2 * Math.acos(Math.min(1, Math.abs(q.reduce((s, v, i) => s + v * k[i], 0)))) / .01); q = k; } expect(top).toBeLessThan(MAX_SPIN);
  });
  it('the pour runs down the stair: the last basin is dark at first and full by the wail', () => {
    const o = new Float32Array(STEPS * 4), lv = (w, b, s) => { stairAt(G, w, at(b), o); return o[s * 4]; };
    for (const w of [0, 1]){ expect(lv(w, 161.5, STEPS - 1)).toBeLessThan(.2); expect(lv(w, 162.2, 2)).toBeGreaterThan(.8); expect(lv(w, 162.2, STEPS - 1)).toBeLessThan(.2); expect(lv(w, 164, STEPS - 1)).toBeGreaterThan(.8); }
    expect(G.pour(at(160.9))).toBe(0); expect(G.pour(at(163))).toBeGreaterThan(.9);
  });
  it('the sparks and the spray are drawn from both sides (a streak faces whichever way it flies)', () => {
    const { b } = buildRoom(room), S = []; b.group.traverse(o => { if (o.geometry?.isInstancedBufferGeometry && /gl_Position = vec4\(s \/ uPx/.test(o.material?.vertexShader || '')) S.push(o.material); }); expect(S.length).toBeGreaterThan(1); for (const m of S) expect(m.side).toBe(THREE.DoubleSide); disposeTree(b.group); b.dispose();
  });
  it('a hammer touches the metal on its blows, and never goes through it', () => {
    for (const h of G.hits) expect(Math.abs(G.gap(h.h, h.t)), `t ${h.t}`).toBeLessThan(1e-3);
    for (let h = 0; h <= MAUL; h++) for (let t = -2.4; t < G.P; t += .031){ const g = G.gap(h, t); expect(g).toBeGreaterThan(-1e-3); expect(g).toBeLessThan(PARK * 1.6); }
  });
  it('the ball never jumps: it turns between blows and at last shows its face', () => {
    let q = G.q(0).slice(); for (let t = 1 / 60; t < G.P + 6; t += 1 / 60){ const k = G.q(t).slice(), d = Math.abs(q.reduce((s, v, i) => s + v * k[i], 0)); expect(2 * Math.acos(Math.min(1, d)), `t ${t}`).toBeLessThan(.2); q = k; }
    const end = G.q(at(W.face[0][1]) + .1); expect(Math.abs(end.reduce((s, v, i) => s + v * FACE[i], 0))).toBeGreaterThan(.99999);
  });
  it('the loop closes without a jump: the ball, the hammers and the heat', () => {
    const e = 1e-4, a = G.q(G.P - e).slice(), b = G.q(G.P + e).slice(); expect(Math.abs(a.reduce((s, v, i) => s + v * b[i], 0))).toBeGreaterThan(.99999);
    for (let h = 0; h <= MAUL; h++) expect(Math.abs(G.gap(h, G.P - e) - G.gap(h, G.P + e)), `hammer ${h}`).toBeLessThan(.05); expect(Math.abs(G.heat(G.P - e) - G.heat(G.P + e))).toBeLessThan(.03);
  });
  it('hot for the wrath, cold for the tune, silver at the end', () => {
    expect(G.heat(at(165))).toBeGreaterThan(.9); expect(G.heat(at(262))).toBeLessThan(.1); expect(G.heat(at(270))).toBeLessThan(.01);
    expect(G.cold(at(100))).toBe(0); expect(G.cold(at(270))).toBeCloseTo(1, 5); expect(G.tune.length).toBe(6);
    W.tune.forEach((b, i) => { expect(G.tune[i]).toBeCloseTo(at(b), 6); expect(song.parts.chimes.some(e => Math.abs(e[0] - b) < 1e-6), `a bell on ${b}`).toBe(true); });
  });
  it('the wall sings what the choir sings, and only then', () => {
    const lit = b => { const o = new Float32Array(ROWS * 4 * 24); choirTable(G, at(b), o); return o.reduce((s, v) => s + Math.max(0, v), 0); };
    for (const b of [.3, 20, 60, 170]) expect(lit(b), `beat ${b}`).toBeGreaterThan(0);
  });
  it('the stairs are finite everywhere', () => { const o = new Float32Array(STEPS * 4); for (const w of [0, 1]) for (let t = -2; t < G.P + 3; t += .37){ stairAt(G, w, t, o); expect(o.every(Number.isFinite)).toBe(true); } });
  it('any other song works too: no directions, no drums, no cues at all', () => {
    for (const c of [CUES, { ...CUES, drums: null }, null, undefined]){ const g = solveFurnace(c); for (const t of [-2, 0, 5, 40]){ for (const k of ['heat', 'cold', 'carry', 'kick', 'pour', 'turned']) expect(Number.isFinite(g[k](t)), k).toBe(true); expect(g.q(t).every(Number.isFinite)).toBe(true); expect(Number.isFinite(g.gap(0, t))).toBe(true); } }
  });
});

describe('The Furnace: everything has its place', () => {
  it('the well, the ball and the spine stand clear of the stage', () => {
    expect(SUN.z + WELL).toBeLessThan(STAGE.BACK - 10); expect(SUN.z + SUN.R).toBeLessThan(STAGE.BACK); expect(SUN.y - SUN.R).toBeGreaterThan(STAGE.FLOOR);
    expect(Math.hypot(SPINE_AT[0] - SUN.x, SPINE_AT[1] - SUN.z)).toBeGreaterThan(WELL + 4); expect(STEP_TOP).toBeGreaterThan(SUN.y);
  });
  it('every machine of the song has a spot, and nothing stands on the marble\'s pad or its drain', () => {
    const [bx, bz] = song.stage.belt, spots = [[bx + 8.46, bz + 5.15], [bx + 4.5, bz + 6.15]]; for (const k of [...Object.keys(song.parts), 'drums']) expect(song.stage[k], k).toBeTruthy();
    for (const [k, [x, z]] of Object.entries(song.stage)) if (k !== 'belt') for (const p of spots) expect(Math.hypot(x - p[0], z - p[1]), k).toBeGreaterThan(9);
  });
  it('a slug never jumps: each strike has its own, born at the foot of the stair, at the pad on the note', () => {
    const T = [1, 1.09, 1.18, 1.3, 1.9, 3, 3.05, 5], len = 70, a = new Float32Array(FLOW_N), b = new Float32Array(FLOW_N), dt = 1 / 120;
    for (const t of T){ slugsAt(T, t, len, a); expect(a[0], `at ${t}`).toBeGreaterThan(.9); }
    for (let u = 0; u < 5.2; u += dt){ slugsAt(T, u, len, a); slugsAt(T, u + dt, len, b); const k = SLUG * dt; for (let i = 3; i < 64; i++){ const s = i + k, j = Math.floor(s), was = a[j] + (a[j + 1] - a[j]) * (s - j); expect(Math.abs(b[i] - was), `u ${u.toFixed(3)} at ${i}`).toBeLessThan(.16); } }
  });
  it('the metal runs along the sow: it is at the near end late, and the far channels fill in turn', () => {
    const o = new Float32Array(FLOW_N), far = (b, d) => { sowAt(G, 0, at(b), o); return o[d]; };
    expect(far(164.6, 2)).toBeGreaterThan(.8); expect(far(164.6, 50)).toBeLessThan(.25); expect(far(168.4, 50)).toBeGreaterThan(.8);
  });
  it('the flash runs out over the wall: near the ball first, the far bays after it', () => {
    const t = at(128) + .1; expect(G.flash(t, 0)).toBeGreaterThan(.8); expect(G.flash(t, .42)).toBe(0); expect(G.flash(t + .42, .42)).toBeGreaterThan(.5);
  });
  it('the moonlight comes to the hole with the marble, and is gone after it', () => {
    const o = new Float32Array(FLOW_N), lit = b => { tapAt(G, at(b), 52, o); return o.slice(); }; expect(lit(267.5)[2]).toBe(0); expect(lit(W.exit)[0]).toBeGreaterThan(1); expect(lit(277)[45]).toBeLessThan(.05); expect(Math.max(...lit(279.1))).toBeLessThan(.12);
  });
  it('a machine\'s metal arrives on its strike', () => {
    const { b } = buildRoom(room); b.place(CROWD, planOf(CROWD)); let run = null, pads = null; b.group.traverse(o => { const u = o.material?.uniforms; if (u?.uRun) run = u.uRun.value; if (u?.uPadC) pads = u.uPadC.value; });
    const live = CROWD.filter(a => a.cue?.length), first = Math.min(...live[0].cue.map(c => c.t));
    b.update(1 / 60, first - .5, null, 0, CUES); const dim = pads[0].x; b.update(1 / 60, first + .02, null, 0, CUES); expect(pads[0].x).toBeGreaterThan(dim); expect(run?.length).toBe(18);
    b.place(CROWD2, planOf(CROWD2)); disposeTree(b.group); b.dispose();
  });
});
