import { describe, it, expect } from 'vitest';
import { CROWD, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import * as THREE from 'three';
import { disposeTree } from '../src/rooms/common.js';
import room from '../src/rooms/clocktower.js';
import { solveClock } from '../src/rooms/clocktower-score.js';
import { solveHome, CROWN, PIN, MOD, NW, NS, NR, SLOT } from '../src/rooms/clocktower-home-score.js';
import { TERRACE } from '../src/rooms/clocktower-floor.js';
import song from '../src/album/tracks/home.js';
import first from '../src/album/tracks/wind-the-key.js';
/* ============================================================
   HOME in the Clocktower (src/rooms/clocktower-home*.js): the eight worlds as the clock's glass weights. The room's
   own contract runs in test/room-contract.test.js with cues that have no `home`; here the same promises are held
   with the finale's.
   ============================================================ */
const beat = 60 / song.bpm, rollT = 2.6, loopBeats = song.melody.reduce((s, n) => s + n[1], 0), at = b => rollT + b * beat;
const CUE = { beat, rollT, loopBeats, P: rollT + loopBeats * beat + 1.2, melody: song.melody, drums: song.drums, world: song.world, start: -.6 }, H = song.world.home;
const G = solveClock(CUE), S = solveHome(CUE, G), o = [0, 0, 0, 0], q = [0, 0, 0, 0], every = (f, d = .25) => { for (let b = -4; b <= 278; b += d) f(at(b), b); };

describe('Home: the eight worlds', () => {
  it('are the album\'s own, in its order, each remembered on its downbeat', () => {
    expect(H.worlds.map(w => w.key)).toEqual(['arabesque', 'bumblebee', 'little-fugue', 'maple-leaf', 'aquarium', 'furnace', 'clair-de-lune', 'jupiter']);
    expect(H.worlds.map(w => w.at)).toEqual([48, 64, 80, 104, 120, 144, 160, 184]);
    for (const [k, w] of S.worlds.entries()){ expect(w.notes.length, w.key).toBeGreaterThan(20); expect(SLOT[w.key]).toBeTypeOf('function'); S.place(k, at(w.at), o); expect(Math.hypot(o[0], o[2] - (CROWN.z - CROWN.R)), w.key).toBeLessThan(1e-6); expect(S.wake(k, at(w.at) + .3), w.key).toBeGreaterThan(.9); }
  });
  it('every note of theirs is a note a machine or the marble plays', () => {
    const played = new Set(); const num = n => { const m = /([A-G]#?)(\d)/.exec(n); return ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].indexOf(m[1]) + 12 * (+m[2] + 1); }, put = (b, n) => { for (const x of n.split('+')) played.add(Math.round(b * 100) + ':' + num(x)); };
    for (const l of Object.values(song.parts)) for (const [b, n] of l) put(b, n); for (const [t, d0] of [[song.melody, 0], [song.alto.notes, song.alto.delay]]){ let b = d0; for (const [n, d] of t){ put(b, n); b += d; } } for (const h of song.drums.floorHigh) put(Array.isArray(h) ? h[0] : h, 'C2');
    for (const w of H.worlds) for (const [b, m] of w.notes) expect(played.has(Math.round(b * 100) + ':' + m), `${w.key} ${b} ${m}`).toBe(true);
  });
  it('a note lights its slot on the beat, and not before', () => {
    const hot = new Float32Array(NS + 2), stay = new Float32Array(NS + 2);
    for (const [k, w] of S.worlds.entries()){ const n = w.notes[0]; S.play(k, n.t - .1, hot, stay); expect(Math.max(...hot), w.key).toBe(0); S.play(k, n.t + .05, hot, stay); expect(hot[n.slot], w.key).toBeGreaterThan(.2); for (const e of w.notes) expect(e.slot >= 0 && e.slot < NS).toBe(true); }
    const r = new Float32Array(NR * 4); S.rings(6, at(159), r); expect(r[0]).toBe(99); S.rings(6, S.worlds[6].notes[0].t + .2, r); expect(r[0]).toBeCloseTo(.2, 6);
  });
});

describe('Home: the machine that carries them', () => {
  it('the crown gear and its pinion on the spine really mesh', () => { expect(MOD * (CROWN.TEETH + CROWN.PINION) / 2).toBeCloseTo(Math.hypot(PIN[0] - CROWN.x, PIN[1] - CROWN.z), 9); });
  it('the marbles never touch each other, the winding key, the pendulum, or come down on the belt', () => {
    every(t => { const p = []; for (let k = 0; k < NW; k++){ S.place(k, t, o); p.push([...o]); expect(o[2] - CROWN.BALL, 'pendulum').toBeGreaterThan(-60); expect(o[1] - CROWN.BALL - 2.9, 'over the stage').toBeGreaterThan(16);
        const dx = o[0] - 40, dy = o[1] - 45, r = Math.hypot(dx, dy), out = Math.max(0, r - 14); expect(Math.hypot(out, o[2] + 42), 'key').toBeGreaterThan(CROWN.BALL + .5); }
      for (let i = 0; i < NW; i++) for (let j = 0; j < i; j++) expect(Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1], p[i][2] - p[j][2])).toBeGreaterThan(2 * CROWN.BALL + .5); }, .5); });
  it('everything moves without a jump, across the seam too', () => {
    let m = null; for (let t = 0; t < S.P + 6; t += 1 / 30){ const n = []; for (let k = 0; k < NW; k++){ S.place(k, t, o); n.push(o[0], o[1], o[2], 9 * S.wake(k, t)); } n.push(9 * S.open(t), 9 * S.noon(t)); const seam = m && Math.abs(t / S.P - Math.round(t / S.P)) * S.P < .05; if (m && !seam) n.forEach((x, i) => expect(Math.abs(x - m[i]), `${i} at ${t}`).toBeLessThan(1.3)); m = n; } });
  it('at the seam the eight pearls stand where eight pearls stood: nobody can tell them apart', () => {
    const set = t => { const l = []; for (let k = 0; k < NW; k++){ S.place(k, t, q); expect(S.wake(k, t)).toBe(0); l.push([q[0], q[1], q[2]].map(x => Math.round(x * 50) / 50 + 0)); } return l; }, a = set(S.P - .01), b = set(S.P + .01); for (const x of a) expect(b.some(y => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < .1)).toBe(true); expect(S.open(S.P - .01)).toBe(0); });
});

describe('Home: the hands and the light', () => {
  it('the hands stand at XII on the great chord, and at the end where track 1 will find them', () => {
    expect(S.hour(at(H.noon))).toBeCloseTo(12, 1); const G1 = solveClock({ ...CUE, melody: first.melody, drums: first.drums, world: first.world, loopBeats: first.melody.reduce((s, n) => s + n[1], 0), P: rollT + first.melody.reduce((s, n) => s + n[1], 0) * 60 / first.bpm + 1.2, beat: 60 / first.bpm }); expect(Math.abs(S.hour(at(275)) - G1.hour(-2.4))).toBeLessThan(.02);
    let m = 13; for (let b = 256; b < 276; b += .1){ const h = S.hour(at(b)); expect(h).toBeLessThanOrEqual(m + .12); m = Math.min(m, h); } });
  it('it is night only while the moon stands before the sun, and noon for home', () => {
    expect(S.over(at(140))).toBe(1); for (const b of [163, 170, 180]) expect(S.over(at(b)), `beat ${b}`).toBeLessThan(.05); expect(S.over(at(190))).toBe(1); for (const b of [208, 230, 255]) expect(S.noon(at(b))).toBe(1); expect(S.noon(at(270))).toBe(0); expect(G.day(at(274))).toBeLessThan(.02); });
  it('without a `home` there is nothing', () => { expect(solveHome({ ...CUE, world: first.world }, G)).toBeNull(); });
});

describe('Home: the stage', () => {
  it('every machine has a place on the terrace; none stands in another; nothing over the marble\'s way out', () => {
    const size = { belt: [21.7, 6.9], drums: [19.7, 5.6], bass: [11.7, 7.8], bells: [10.9, 6.8], bowwheel: [11.2, 7.1], dulcimer: [11.5, 8.2], glassharp: [8.3, 3.6], handbells: [13.4, 3.1], harpcolumn: [7, 4.7], horns: [13.9, 3.8], kalimba: [7.5, 4.9], marimba: [13, 7], musicbox: [9.9, 8.8], organ: [18.8, 4.6], riff: [13, 5.4], staircase: [12.7, 3.9], theremin: [12, 1.7] };
    for (const k of Object.keys(song.parts)) expect(song.stage[k], k).toBeTruthy();
    const quad = ([x, z, a], [w, d]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = i * w / 2, v = j * d / 2, c = Math.cos(a), s = Math.sin(a); return [x + u * c + v * s, z - u * s + v * c]; }), apart = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 4; i++){ const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % 4], nx = y1 - y0, ny = x0 - x1, f = Q => Q.map(p => p[0] * nx + p[1] * ny), a = f(A), b = f(B); if (Math.max(...a) < Math.min(...b) || Math.max(...b) < Math.min(...a)) return true; } return false; };
    const Q = Object.entries(song.stage).map(([k, p]) => [k, quad(p, size[k])]); for (const [k, c] of Q) for (const [x, z] of c) expect(Math.hypot(x - TERRACE.x, z - TERRACE.z), k).toBeLessThan(TERRACE.R - 1);
    for (let i = 0; i < Q.length; i++) for (let j = 0; j < i; j++) expect(apart(Q[i][1], Q[j][1]), `${Q[i][0]} / ${Q[j][0]}`).toBe(true);
    const [dx, dz] = song.world.drain, aisle = [[dx - 4, dz - 1], [dx + 4, dz - 1], [dx + 4, 40], [dx - 4, 40]]; for (const [k, c] of Q) if (k !== 'belt') expect(apart(c, aisle), `${k} in the aisle`).toBe(true);
  });
});

describe('Home: the room contract, with the finale\'s cues', () => {
  const snap = g => { const l = []; g.traverseVisible(m => { l.push(...m.matrix.elements); if (m.isInstancedMesh) l.push(...m.instanceMatrix.array); for (const u of Object.values(m.material?.uniforms || {})){ const v = u.value; if (typeof v === 'number') l.push(v); else if (v?.toArray && !v.isTexture) l.push(...v.toArray()); else if (ArrayBuffer.isView(v)) l.push(...v); } }); return l; };
  const open = () => { const { b, scene } = buildRoom(room); b.place(CROWD, planOf(CROWD)); const go = t => { b.update(1 / 60, t, null, 0, CUE); b.group.updateMatrixWorld(true); }; go(1); return { b, scene, go }; };
  it('is built only for a song that asks for it, and gone again for the next one', () => {
    const { b } = buildRoom(room); b.place(CROWD, planOf(CROWD)); const home = b.group.getObjectByName('home'); b.update(1 / 60, 3, null, 0, CUES); expect(home.visible).toBe(false); expect(home.children.length).toBe(0); b.update(1 / 60, at(230), null, 0, CUE); expect(home.visible).toBe(true); expect(home.children.length).toBeGreaterThan(2);
    const walls = []; b.group.traverse(m => m.name === 'walls' && walls.push(m)); const a = [...walls[0].instanceMatrix.array]; b.update(1 / 60, 3, null, 0, CUES); expect(home.visible).toBe(false); expect([...walls[0].instanceMatrix.array]).not.toEqual(a); const c = buildRoom(room).b; let w2; c.group.traverse(m => { if (m.name === 'walls') w2 = m; }); [...walls[0].instanceMatrix.array].forEach((x, i) => expect(x).toBeCloseTo(w2.instanceMatrix.array[i], 3)); });
  it('a frame is a pure function of songTime, makes nothing new and has no lights', () => {
    const { b, go } = open(); let n = 0; b.group.traverse(m => { n++; expect(m.isLight).toBeFalsy(); }); for (const x of [10, 58, 72, 92, 112, 128, 150, 170, 200, 230, 252, 262, 275]){ go(at(x)); const a = snap(b.group); go(at((x * 7 + 31) % 276)); go(at(x)); const c = snap(b.group); expect(c.length).toBe(a.length); let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - c[i]) || 0); expect(d, `beat ${x}`).toBeLessThan(1e-5); }
    let k = 0; b.group.traverse(() => k++); expect(k).toBe(n); });
  it('every world is inside its glass, and no box of it blocks a camera', () => {
    const { b, go } = open(); go(at(230)); const v = new THREE.Vector3(); let seen = 0; b.group.getObjectByName('home').traverse(m => { if (m.geometry) expect(m.userData.boxes, m.name).toEqual([]); if (/^home:world \d/.test(m.name)){ m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.updateMatrixWorld(true); seen++; m.traverse(c => { const P = c.geometry?.attributes.position; if (!P || c.geometry.isInstancedBufferGeometry || c.isInstancedMesh || c.parent.name === 'bumblebee') return; let r = 0; for (let i = 0; i < P.count; i++) r = Math.max(r, v.fromBufferAttribute(P, i).applyMatrix4(c.matrixWorld).length()); expect(r, `${m.name} ${c.name}`).toBeLessThan(CROWN.BALL - .05); }); } }); expect(seen).toBe(8); });
  it('dispose leaves nothing behind', () => {
    const { b, go } = open(); go(at(230)); const all = new Set(), gone = new Set(); b.group.traverse(m => { for (const x of [m.geometry, ...[m.material].flat()]) if (x && !all.has(x)){ all.add(x); x.addEventListener('dispose', () => gone.add(x)); } for (const u of Object.values(m.material?.uniforms || {})) if (u.value?.isTexture && !all.has(u.value)){ const x = u.value; all.add(x); x.addEventListener('dispose', () => gone.add(x)); } });
    disposeTree(b.group); b.dispose(); expect([...all].filter(x => !gone.has(x)).map(x => x.name || x.type)).toEqual([]); });
});
