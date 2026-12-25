import { describe, it, expect } from 'vitest';
import { frameSize, bitrateFor, planFilm, fadeTail } from '../src/film/render.js';
import { sanitizeFilm, encodeFilm, addCam, moveCam, patchCam, removeCam, snapBeat, filmAt, glidesInto, loadFilm, saveFilm } from '../src/film/cameras.js';

const cam = (beat, x, move = 'cut', fov = 55) => ({ beat, move, eye: [x, 2, 10], aim: [x, 1, 0], fov });
const film = (...c) => sanitizeFilm(c);

describe('filmAt — the picture is a pure function of the beat', () => {
  it('the director plays before the first camera; each one holds until the next', () => {
    const f = film(cam(4, 0), cam(8, 5));
    expect(filmAt(f, 3.9)).toBe(null);
    expect(filmAt(f, 4).eye[0]).toBe(0);
    expect(filmAt(f, 7.99).eye[0]).toBe(0);
    expect(filmAt(f, 8).eye[0]).toBe(5);
    expect(filmAt(f, 900).eye[0]).toBe(5);
    expect(filmAt([], 3)).toBe(null);
  });
  it('a hand-over gives the picture back', () => {
    const f = film(cam(0, 0), { beat: 4, shot: 'auto' }, cam(8, 5, 'glide'));
    expect(filmAt(f, 5)).toEqual({ i: 1, shot: 'auto' });
    expect(glidesInto(f, 2)).toBe(false);                 // nothing to glide from: it cuts
    expect(filmAt(f, 8).eye[0]).toBe(5);
  });
  it('a glide starts and lands at rest, exactly on its beats, lens included', () => {
    const f = film(cam(0, 0), cam(8, 10, 'glide', 30));
    expect(filmAt(f, 0).eye[0]).toBe(0);
    expect(filmAt(f, 4).eye[0]).toBeCloseTo(5);
    expect(filmAt(f, 4).fov).toBeCloseTo(42.5);
    expect(filmAt(f, 8 - 1e-5).eye[0]).toBeCloseTo(10, 6);
    expect(filmAt(f, .01).eye[0]).toBeLessThan(.001);
  });
  it('a chain of glides runs through the middle camera without stopping, overshooting or jumping', () => {
    const f = film(cam(0, 0), cam(4, 4, 'glide'), cam(12, 20, 'glide'));
    const x = b => filmAt(f, b).eye[0], e = 1e-4;
    const before = (x(4 - 1e-3) - x(4 - 1e-3 - e)) / e, after = (x(4 + 1e-3 + e) - x(4 + 1e-3)) / e;
    expect(before).toBeGreaterThan(.5);
    expect(after).toBeCloseTo(before, 1);
    for (let b = 0, last = -1; b <= 12; b += .05){ expect(x(b)).toBeGreaterThanOrEqual(last - 1e-9); last = x(b); }
    expect(x(12)).toBe(20);
  });
});

describe('editing', () => {
  it('a drop on a taken beat replaces it; a drag never eats another camera', () => {
    let f = film(cam(0, 0), cam(4, 4));
    const r = addCam(f, cam(4, 9));
    expect(r.cams.map(c => c.eye[0])).toEqual([0, 9]); expect(r.i).toBe(1);
    expect(moveCam(f, 0, 4).cams).toBe(f);
    const m = moveCam(f, 0, 6);
    expect(m.i).toBe(1); expect(m.cams.map(c => c.beat)).toEqual([4, 6]);
    expect(patchCam(f, 1, { move: 'glide' })[1].move).toBe('glide');
    expect(removeCam(f, 0)).toHaveLength(1);
    expect(f.map(c => c.beat)).toEqual([0, 4]);           // (nothing was mutated)
  });
  it('snaps to beats, and the opening drop covers the very first frame', () => {
    const b0 = -2.6 / .55, b1 = 40.3;
    expect(snapBeat(7.4, b0, b1)).toBe(7);
    expect(snapBeat(b0 + .1, b0, b1)).toBeLessThanOrEqual(b0);
    expect(filmAt(film({ ...cam(0, 3), beat: snapBeat(b0, b0, b1) }), b0).eye[0]).toBe(3);
    expect(snapBeat(99, b0, b1)).toBeLessThan(b1);
    expect(snapBeat(7.4, b0, b1, true)).toBe(7.4);
  });
});

describe('the render plan', () => {
  it('sizes are even, short side as asked', () => {
    expect(frameSize('wide', 1080)).toEqual([1920, 1080]); expect(frameSize('wide', 2160)).toEqual([3840, 2160]);
    expect(frameSize('tall', 2160)).toEqual([2160, 3840]); expect(frameSize('square', 1080)).toEqual([1080, 1080]);
    expect(frameSize('wide', 721).every(v => v % 2 === 0)).toBe(true);
    expect(bitrateFor(3840, 2160, 60)).toBeGreaterThan(bitrateFor(1920, 1080, 60));
    expect(planFilm({ P: 10, fps: 60 })).toEqual({ frames: 600, sub: 3 }); expect(planFilm({ P: 10, fps: 30 }).sub).toBe(6);
  });
  it('the sound fades to silence at the cut', () => {
    const d = new Float32Array(100).fill(1); fadeTail([d], 100, .5);
    expect(d[99]).toBe(0); expect(d[49]).toBe(1); expect(d[75]).toBeCloseTo(.48, 1);
  });
});

describe('storage + share links', () => {
  it('round-trips, and survives garbage', () => {
    const f = film(cam(-1.5, 0), { beat: 2, shot: 'ride' }, cam(4, 3, 'glide', 24));
    expect(sanitizeFilm(JSON.parse(JSON.stringify(encodeFilm(f))))).toEqual(f);
    for (const bad of [null, 7, 'x', {}, [null], [[1]], [[0, 'c', 1, 2]], [[NaN, 'auto']], [[0, '<b>']], [{ beat: 1, eye: [0, 0, 0], aim: [0, 0, 0] }], [[0, 'c', 1, 2, 'a', 0, 0, 0, 5]]])
      expect(sanitizeFilm(bad)).toEqual([]);
    expect(sanitizeFilm([[0, 'c', 1e9, 0, 0, 0, 0, 0, 999]])[0]).toMatchObject({ eye: [1000, 0, 0], fov: 100 });
  });
  it('an emptied film is remembered as empty, an untouched one as null', () => {
    const m = new Map(), st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
    expect(loadFilm(st, 'a')).toBe(null);
    saveFilm(st, 'a', []); expect(loadFilm(st, 'a')).toEqual([]);
    saveFilm(st, 'a', film(cam(1, 2))); expect(loadFilm(st, 'a')).toHaveLength(1);
  });
});

describe('a film that CARRIES its moves through its cuts (song.filmCarry)', () => {
  const f = film(cam(0, 0), cam(4, 8, 'glide'), cam(4.01, 20), cam(8, 28, 'glide'), cam(12, 40, 'glide')), x = b => filmAt(f, b, true).eye[0], v = b => (x(b + 1e-4) - x(b)) / 1e-4;
  it('is moving on both sides of a cut, still lands on its beats, and never turns back', () => {
    expect(v(3.99)).toBeGreaterThan(1); expect(v(4.02)).toBeGreaterThan(1);
    expect(x(4)).toBeCloseTo(8, 6); expect(x(8)).toBeCloseTo(28, 6);
    for (let b = 4.01, last = -1; b <= 12; b += .05){ expect(x(b)).toBeGreaterThanOrEqual(last - 1e-9); last = x(b); }
  });
  it('still starts and ends the film at rest', () => { expect(v(0)).toBeLessThan(.01); expect(v(11.999)).toBeLessThan(.02); });
});
