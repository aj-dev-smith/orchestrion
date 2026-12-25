import * as THREE from 'three';
import { STAGE } from './common.js';
import { makePulse } from './pulse.js';
import { makeSpine } from '../album/spine.js';
import { solveFurnace, SUN } from './furnace-score.js';
import { makeUniforms, forgeMat } from './furnace-light.js';
import { makeSun } from './furnace-sun.js';
import { makeHammers } from './furnace-hammers.js';
import { makeWall } from './furnace-wall.js';
import { makeFalls } from './furnace-falls.js';
import { makeFloor, MAX_PAD, SOW, SLUG } from './furnace-floor.js';
import { makeAir } from './furnace-air.js';
import { ingotStyle } from './furnace-footing.js';
/* ============================================================
   THE FURNACE: the forging of the moon. The deepest hall of the tower is a forge built round one piece of work, a
   molten ball forty-five metres across. The song's drums are the smith. When it is over and the metal has gone cold you
   see what they were making: every crater on it is a blow you heard.

   Everything is played (furnace-score.js, pure):
     · the four CHORDS break the black shell, one steam ram each; the great drum off the beat is the Maul, from above
     · between blows the ball is TURNED so the next crater lies under the next hammer (solved backward from the face)
     · the WALL is the choir: a terrace a semitone, its furnace mouths open for as long as a note is sung
     · the WAILS go down the two stairs of basins, a semitone a step, and land on the note
     · every machine has its own RUNNER in the sand: a slug of metal reaches its pad on each of its strikes
     · the HEAT is the song's loudness; the marble's TUNE quenches the ball through six temper colours, straw to silver
   One lamp: the ball. Rooms own no lights, so every surface works out its light from it (furnace-light.js), and the two
   global fills follow it for the machines.
   song.world directs it (tracks/furnace.js); any other song is forged by its own drums.
   ============================================================ */
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const SPINE_AT = [47, -95];

export default {
  key: 'furnace', label: 'The Furnace',
  build(scene, { envMap, renderer }){
    const group = new THREE.Group(); group.name = 'furnace'; const U = makeUniforms();
    const sun = makeSun(U), ham = makeHammers(U), wall = makeWall(U, envMap), falls = makeFalls(U), floor = makeFloor(U), air = makeAir(U), footing = ingotStyle();
    const spine = makeSpine({ envMap, floor: STAGE.FLOOR, top: 172, brass: forgeMat(U, { col: [.17, .088, .026], rg: .17, f0: .78, rust: .12, scale: .3 }), iron: forgeMat(U, { col: [.05, .048, .052], rg: .3, f0: .3, rust: .5, scale: .4 }) }); spine.group.position.set(SPINE_AT[0], 0, SPINE_AT[1]);
    group.add(wall.group, floor.group, ham.group, falls.group, spine.group, sun.ball, sun.halo, air.group);

    let G = null, seen = null, lit = [], drain = [4.5, 6]; const col = new THREE.Color(), rgb = [0, 0, 0], fog = new THREE.FogExp2(0x120d0f, .0028), bg = new THREE.Color(0x05060a);
    const score = cues => { if (G && cues === seen) return; seen = cues; G = solveFurnace(cues); sun.score(G); integrate(); };
    /* the draught up the shaft and the slow fall of the dust: integrals, so a speck has a place for every moment */
    const N = 512, up = new Float64Array(N + 1), dn = new Float64Array(N + 1); let P = 1;
    function integrate(){ P = G.P; for (let i = 0; i < N; i++){ const t = (i + .5) / N * P, h = G.heat(t); up[i + 1] = up[i] + P / N * 20 * h * h; dn[i + 1] = dn[i] + P / N * 2.4 * G.cold(t); } }
    const integ = (A, t) => { const l = Math.floor(t / P), x = (t / P - l) * N, i = Math.min(N - 1, Math.floor(x)); return l * A[N] + A[i] + (A[i + 1] - A[i]) * (x - i); };
    const resize = (w, h, pr) => air.px(w * pr, h * pr); if (renderer?.getSize){ const v = renderer.getSize(new THREE.Vector2()); resize(v.x, v.y, renderer.getPixelRatio()); }
    let fills = null; const findFills = () => fills ||= { a: scene.children.find(o => o.isAmbientLight), h: scene.children.find(o => o.isHemisphereLight) };

    return { group, ...STAGE, far: 900, fog, background: bg, footing, mood: { ambient: [0x2a2530, 1.0], hemi: [0x9a6a48, 0x232c40, .6] },
      place(anchors){
        const live = anchors.filter(a => a.cue?.length).slice(0, MAX_PAD), belt = anchors.find(a => a.key === 'belt');
        lit = live.map((a, i) => { col.set(a.color || '#ffd9a0'); const l = Math.max(col.r, col.g, col.b, .01), T = a.cue.map(c => c.t).sort((x, y) => x - y); floor.u.uPad.value[i].set(a.x, a.z, Math.max(4.5, Math.max(a.w || 6, a.d || 6) * .72), 1);
          return { pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .42 }), slow: makePulse(a.cue, { P: a.P, start: a.start, decay: 2.2 }), T, P: a.P, start: a.start ?? -1e9, r: .62 + .38 * col.r / l, g: .26 + .30 * col.g / l, b: .08 + .30 * col.b / l, up: a.kind === 'hung' ? .5 : 1 }; });
        floor.u.uNP.value = live.length; if (belt) drain = [belt.x + 4.5, belt.z + 5.9]; floor.u.uDrain.value.set(drain[0], drain[1], 0, 0);
        // the pig bed: down each side, then in to each machine at its own depth (as clear of the others as it can be)
        const paths = [], rects = live.map(a => [a.x - (a.w || 6) / 2 - .8, a.x + (a.w || 6) / 2 + .8, a.z - (a.d || 6) / 2 - .8, a.z + (a.d || 6) / 2 + .8]); const used = [];
        live.forEach((a, i) => { const s = a.kind === 'belt' ? -1 : a.x >= 0 ? 1 : -1, f = floor.foot(s), hd = (a.d || 6) / 2, hw = (a.w || 6) / 2; let best = null; for (let k = 0; k <= 8; k++){ const z = a.kind === 'belt' ? a.z - hd - 2 : a.z - hd * .8 + hd * 1.6 * k / 8; let c = .05 * Math.abs(k - 4); live.forEach((b, j) => { if (j === i) return; const r = rects[j]; if (z > r[2] && z < r[3]) c += Math.max(0, Math.min(SOW, s > 0 ? Math.max(r[0], a.x) + (r[1] - r[0]) : -(Math.min(r[1], a.x) - (r[1] - r[0]))) - 0) * .1 * ((s > 0 ? r[0] > a.x : r[1] < a.x) ? 1 : 0); }); for (const u of used) if (u[1] === s && Math.abs(u[0] - z) < 2.4) c += 2.4 - Math.abs(u[0] - z); if (!best || c < best[0]) best = [c, z]; }
          const z = best[1]; used.push([z, s]); paths.push({ id: i, pts: [[f[0], f[1]], [s * SOW, f[1] + 6], [s * SOW, z], [a.x + s * (hw - .6), z]] }); });
        for (const s of [-1, 1]) paths.push({ id: MAX_PAD + (s > 0 ? 1 : 0), w: 3.4, pts: [[floor.foot(s)[0], floor.foot(s)[1] - 3], [s * SOW, floor.foot(s)[1] + 7], [s * SOW, 33]] });
        // and one that comes to the tap hole from both sides, dry until the end
        for (const s of [-1, 1]) paths.push({ id: MAX_PAD - 1, pts: [[s * SOW, drain[1] + 3.4], [drain[0] + s * 9, drain[1] + 3.4], [drain[0] + s * 1.9, drain[1] + .4]] });
        floor.lay(paths);
      },
      update(dt, songTime, camera, energy, cues){
        score(cues); const t = songTime, u = G.wrap(t), K0 = G.heat(t), kick = G.kick(t), carry = G.carry(t), cold = Math.max(G.cold(t), carry);
        let open = 0; if (G.hits.length) for (let i = 0; i < 4; i++) open += .25 * smooth((u - (G.hits[Math.min(i, G.hits.length - 1)].t - .01)) / .16); else open = 1;
        const K = K0, seal = carry > 0 ? 1 : G.tune.reduce((s, x, i) => s + (i === 5 ? .45 : .06) * smooth((u - x) / .8), .25);
        rgb[0] = 1; rgb[1] = .10 + .27 * Math.min(1, K) + .10 * kick; rgb[2] = .012 + .04 * K * K + .05 * kick; const I = smooth(K / .12) * (.05 + .95 * open) * (.25 + 1.25 * K + .9 * kick * (.3 + .7 * K)); U.uSunC.value.set(rgb[0] * I * 1.2, rgb[1] * I * 1.2, rgb[2] * I * 1.2);
        const m = cold * seal; U.uMoonC.value.set(.66 * m, .76 * m, .94 * m).multiplyScalar(.95); U.uHeat.value = K; U.uCold.value = cold; U.uT.value = u; U.uAmb.value = .75 + .35 * cold;
        sun.update(t); ham.update(G, t); wall.update(G, t); falls.update(G, t); spine.update(songTime / G.beat);
        for (let i = 0; i < MAX_PAD; i++){ const L = lit[i], v = floor.u.uPadC.value[i], r = floor.run[i]; if (!L){ v.set(0, 0, 0); r.set(0, 0, 0, 0); continue; } const s = L.up * (.04 + .5 * L.pulse.at(t) + .10 * L.pulse.next(t)); v.set(L.r * s, (L.g + .30 * U.uCold.value) * s, (L.b + .55 * U.uCold.value) * s);
          // the slug: as far from the pad as it has time left
          let lo = 0, hi = L.T.length; while (lo < hi){ const q = (lo + hi) >> 1; if (L.T[q] > u) hi = q; else lo = q + 1; } let nx = lo < L.T.length ? L.T[lo] - u : 99; if (t + nx < L.start) nx = 99; r.set(L.slow.at(t) * Math.min(1, K * 1.6), nx * SLUG, nx < 1.6 ? 1 : 0, 0); }
        const last = smooth((u - (G.at(0) + 0)) / 1) * smooth((cold - .5) * 2); floor.run[MAX_PAD - 1].set(0, 999, 0, last * seal); for (const w of [0, 1]) floor.run[MAX_PAD + w].set(Math.min(1, .25 * K + .6 * U.uFire.value[w].w), 999, 0, .35 * last * seal);
        floor.u.uSow.value = K * (.25 + .5 * Math.min(1, U.uFire.value[0].w + U.uFire.value[1].w)); floor.u.uDrain.value.z = .5 * smooth((u - (G.P - 9)) / 5) * (t < G.P * 1 || carry <= 0 ? 1 : 0); floor.hot.value = .2 + .62 * K;
        const que = smooth((G.lastT + 13 - u) / 9) * smooth((u - G.lastT) / 2.5) ; air.update(G, t, integ(up, t), integ(dn, t), que);
        const S = U.uSunC.value, M = U.uMoonC.value; fog.color.setRGB(.016 + .05 * S.x + .035 * M.x, .017 + .045 * S.y + .04 * M.y, .026 + .04 * S.z + .055 * M.z); if (scene.fog) scene.fog.color.copy(fog.color);
        const f = findFills(); if (f.a){ f.a.color.setRGB(.10 + .10 * S.x + .10 * M.x, .10 + .08 * S.y + .13 * M.y, .15 + .05 * S.z + .20 * M.z); f.a.intensity = 1; } if (f.h){ f.h.color.setRGB(.10 + .42 * S.x + .42 * M.x, .12 + .36 * S.y + .52 * M.y, .19 + .30 * S.z + .72 * M.z); f.h.groundColor.setRGB(.05 + .10 * S.x + .05 * M.x, .06 + .07 * S.y + .07 * M.y, .11 + .03 * S.z + .10 * M.z); f.h.intensity = 1; }
      },
      resize, dispose(){ footing.dispose(); wall.dispose(); spine.dispose(); } };
  },
};
void SUN;
