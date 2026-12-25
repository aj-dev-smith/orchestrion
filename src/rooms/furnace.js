import * as THREE from 'three';
import { STAGE } from './common.js';
import { makePulse } from './pulse.js';
import { makeSpine } from '../album/spine.js';
import { solveFurnace, slugsAt, sowAt, tapAt, FLOW_N, SUN } from './furnace-score.js';
import { makeUniforms, forgeMat } from './furnace-light.js';
import { makeSun } from './furnace-sun.js';
import { makeHammers } from './furnace-hammers.js';
import { makeWall } from './furnace-wall.js';
import { makeFalls } from './furnace-falls.js';
import { makeFloor, MAX_PAD, SOW, SPINE } from './furnace-floor.js';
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
/** the marble's doors, from the belt's own origin (measured on the solved belt, src/album/hero.js), its size, and how fast it goes through the floor */
export const MARBLE = { drain: [4.5, 6.15], pad: [8.46, 5.15], padY: 2.72, r: .34 }; const FALL_V = 21.6;
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const SPINE_AT = SPINE;

export default {
  key: 'furnace', label: 'The Furnace',
  build(scene, { envMap, renderer }){
    const group = new THREE.Group(); group.name = 'furnace'; const U = makeUniforms();
    const sun = makeSun(U), ham = makeHammers(U), wall = makeWall(U, envMap), falls = makeFalls(U), floor = makeFloor(U), air = makeAir(U), footing = ingotStyle(U);
    const spine = makeSpine({ envMap, floor: STAGE.FLOOR, top: 172, brass: forgeMat(U, { col: [.17, .088, .026], rg: .17, f0: .78, rust: .12, scale: .3 }), iron: forgeMat(U, { col: [.05, .048, .052], rg: .3, f0: .3, rust: .5, scale: .4 }) }); spine.group.position.set(SPINE_AT[0], 0, SPINE_AT[1]);
    group.add(wall.group, floor.group, ham.group, falls.group, spine.group, sun.ball, sun.halo, air.group);

    let G = null, seen = null, lit = [], drain = [4.5, 6], pad = [8.5, 1.2]; const row = new Float32Array(FLOW_N); const col = new THREE.Color(), rgb = [0, 0, 0], fog = new THREE.FogExp2(0x120d0f, .0028), bg = new THREE.Color(0x05060a);
    const score = cues => { if (G && cues === seen) return; seen = cues; G = solveFurnace(cues); sun.score(G); integrate(); };
    /* the draught up the shaft and the slow fall of the dust: integrals, so a speck has a place for every moment */
    const N = 512, up = new Float64Array(N + 1), dn = new Float64Array(N + 1); let P = 1;
    function integrate(){ P = G.P; for (let i = 0; i < N; i++){ const t = (i + .5) / N * P, h = G.heat(t); up[i + 1] = up[i] + P / N * 20 * h * h; dn[i + 1] = dn[i] + P / N * 2.4 * G.cold(t); } }
    const integ = (A, t) => { const l = Math.floor(t / P), x = (t / P - l) * N, i = Math.min(N - 1, Math.floor(x)); return l * A[N] + A[i] + (A[i + 1] - A[i]) * (x - i); };
    const resize = (w, h, pr) => air.px(w * pr, h * pr); if (renderer?.getSize){ const v = renderer.getSize(new THREE.Vector2()); resize(v.x, v.y, renderer.getPixelRatio()); }
    /* THE MACHINES' LAMP. The house has two directional lights for the machines, both a cool blue. While this room is on
       the picture they are lent to it: the key shines from the ball (a rim and a top light, its colour), the fill from
       the front is the bounce off the runners. Set in update(), and given back exactly as they were the moment the frame
       has been drawn (the ball's onAfterRender), so no other room ever sees them moved. */
    let lamps = null, lent = false; const save = [];
    const lend = (S, M) => { lamps ||= scene.children.filter(o => o.isDirectionalLight).slice(0, 2); if (!lamps.length) return; lamps.forEach((l, i) => { if (!lent) save[i] = { c: l.color.clone(), n: l.intensity, p: l.position.clone() }; }); lent = true;
      const [k, f] = lamps, hot = Math.min(1, S.x / 1.1); k.position.set(SUN.x + k.target.position.x, SUN.y * 1.15, SUN.z).multiplyScalar(.1); k.color.setRGB(.18 + S.x + .7 * M.x, .19 + S.y * 1.05 + .78 * M.y, .16 * (1 - hot) + .12 + S.z + .96 * M.z); k.intensity = 1.05; k.updateMatrixWorld();
      if (f){ f.color.setRGB(.22 + .62 * S.x + .30 * M.x, .23 + .34 * S.y + .36 * M.y, .31 * (1 - .7 * hot) + .22 * S.z + .48 * M.z); f.intensity = .6; } };
    sun.ball.onAfterRender = () => { if (!lent) return; lent = false; lamps.forEach((l, i) => { l.color.copy(save[i].c); l.intensity = save[i].n; l.position.copy(save[i].p); l.updateMatrixWorld(); }); };
    let fills = null; const findFills = () => fills ||= { a: scene.children.find(o => o.isAmbientLight), h: scene.children.find(o => o.isHemisphereLight) };

    return { group, ...STAGE, far: 900, fog, background: bg, footing, mood: { ambient: [0x2a2530, 1.0], hemi: [0x9a6a48, 0x232c40, .6] },
      place(anchors){
        const live = anchors.filter(a => a.cue?.length).slice(0, MAX_PAD), belt = anchors.find(a => a.key === 'belt');
        lit = live.map((a, i) => { col.set(a.color || '#ffd9a0'); const l = Math.max(col.r, col.g, col.b, .01), T = a.cue.map(c => c.t).sort((x, y) => x - y); floor.u.uPad.value[i].set(a.x, a.z, Math.max(4.5, Math.max(a.w || 6, a.d || 6) * .72), 1);
          return { pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .42 }), slow: makePulse(a.cue, { P: a.P, start: a.start, decay: 2.2 }), T, P: a.P, start: a.start ?? -1e9, r: .62 + .38 * col.r / l, g: .26 + .30 * col.g / l, b: .08 + .30 * col.b / l, up: a.kind === 'hung' ? .5 : 1 }; });
        floor.u.uNP.value = live.length; if (belt) { drain = [belt.x + MARBLE.drain[0], belt.z + MARBLE.drain[1]]; pad = [belt.x + MARBLE.pad[0], belt.z + MARBLE.pad[1]]; } floor.u.uDrain.value.set(drain[0], drain[1], 0, 0); floor.u.uLand.value.set(pad[0], pad[1], -1, 0); floor.hole.position.set(drain[0], STAGE.FLOOR + .064, drain[1]); floor.landing.position.set(pad[0], MARBLE.padY, pad[1]);
        // the pig bed: down each side, then in to each machine at its own depth (as clear of the others as it can be)
        const paths = [], rects = live.map(a => [a.x - (a.w || 6) / 2 - .8, a.x + (a.w || 6) / 2 + .8, a.z - (a.d || 6) / 2 - .8, a.z + (a.d || 6) / 2 + .8]); const used = [];
        live.forEach((a, i) => { const s = a.kind === 'belt' ? -1 : a.x >= 0 ? 1 : -1, f = floor.foot(s), hd = (a.d || 6) / 2, hw = (a.w || 6) / 2; let best = null; for (let k = 0; k <= 8; k++){ const z = a.kind === 'belt' ? a.z - hd - 2 : a.z - hd * .8 + hd * 1.6 * k / 8; let c = .05 * Math.abs(k - 4); live.forEach((b, j) => { if (j === i) return; const r = rects[j]; if (z > r[2] && z < r[3]) c += Math.max(0, Math.min(SOW, s > 0 ? Math.max(r[0], a.x) + (r[1] - r[0]) : -(Math.min(r[1], a.x) - (r[1] - r[0]))) - 0) * .1 * ((s > 0 ? r[0] > a.x : r[1] < a.x) ? 1 : 0); }); for (const u of used) if (u[1] === s && Math.abs(u[0] - z) < 2.4) c += 2.4 - Math.abs(u[0] - z); if (!best || c < best[0]) best = [c, z]; }
          const z = best[1]; used.push([z, s]); paths.push({ id: i, pts: [[f[0], f[1]], [s * SOW, f[1] + 6], [s * SOW, z], [a.x + s * (hw - .6), z]] }); });
        for (const s of [-1, 1]) paths.push({ id: MAX_PAD + (s > 0 ? 1 : 0), w: 3.4, pts: [[floor.foot(s)[0], floor.foot(s)[1] - 3], [s * SOW, floor.foot(s)[1] + 7], [s * SOW, 33]] });
        // the foundry beyond the stage: a trunk back between the stairs to the middle beds, one out to the side beds, and a gutter to each row
        for (const s of [-1, 1]){ const id = MAX_PAD + (s > 0 ? 1 : 0), f = floor.foot(s); paths.push({ id, w: 3.2, pts: [[f[0], f[1] - 2], [s * 39.5, f[1] - 14], [s * 39, -63.5]] }, { id, w: 3.2, pts: [[f[0], f[1] - 1], [s * 57, f[1] + 3], [s * 60.5, f[1] + 14], [s * 60.5, 58]] });
          for (const [a, b, z] of floor.gutters) if (Math.sign(a) === s) paths.push({ id, w: 1.7, from: 12 + Math.abs(z - (f[1] + (Math.abs(a) < 40 ? -14 : 14))), pts: Math.abs(a) < 40 ? [[s * 39, z], [a, z]] : [[Math.min(Math.abs(a), z > -14 ? 60.5 : 999) * s, z], [b, z]] }); }
        // and one that comes to the tap hole from both sides, dry until the end
        for (const s of [-1, 1]) paths.push({ id: MAX_PAD - 1, pts: [[s * SOW, drain[1] + 3.4], [drain[0] + s * 9, drain[1] + 3.4], [drain[0] + s * .8, drain[1] + .3]] });
        floor.lay(paths);
      },
      update(dt, songTime, camera, energy, cues){
        score(cues); const t = songTime, u = G.wrap(t), K0 = G.heat(t), kick = G.kick(t), carry = G.carry(t), cold = Math.max(G.cold(t), carry);
        let open = 0; if (G.hits.length) for (let i = 0; i < 4; i++) open += .25 * smooth((u - (G.hits[Math.min(i, G.hits.length - 1)].t - .01)) / .16); else open = 1;
        const K = K0, seal = carry > 0 ? 1 : G.tune.reduce((s, x, i) => s + (i === 5 ? .45 : .06) * smooth((u - x) / .8), .25);
        rgb[0] = 1; rgb[1] = .10 + .27 * Math.min(1, K) * (.35 + .65 * open) + .10 * kick + (u > G.lastT ? .13 * (1 - Math.min(1, K)) : 0); rgb[2] = .012 + .04 * K * K + .05 * kick; const I = smooth(K / .12) * (.12 + .88 * open) * (.25 + 1.25 * K + .9 * kick * (.3 + .7 * K)) * (1 + .38 * G.pulse(t)); U.uSunC.value.set(rgb[0] * I * 1.2, rgb[1] * I * 1.2, rgb[2] * I * 1.2);
        const m = cold * seal; U.uMoonC.value.set(.66 * m, .76 * m, .94 * m).multiplyScalar(.95); U.uHeat.value = K; U.uCold.value = cold; U.uT.value = t % (64 * G.P); U.uAmb.value = .75 + .35 * cold + .8 * G.bank(t);
        U.uDusk.value = u > G.lastT ? (1 - smooth((K - .5) / .4)) * (1 - smooth((u - G.tune[1]) / 2.5)) : 0; const dk = U.uDusk.value; sun.update(t); ham.update(G, t); wall.update(G, t); falls.update(G, t); spine.update(songTime / G.beat);
        for (let i = 0; i < MAX_PAD; i++){ const L = lit[i], v = floor.u.uPadC.value[i], r = floor.run[i]; if (!L){ v.set(0, 0, 0); r.set(0, 0, 0, 0); if (i < MAX_PAD - 1){ row.fill(0); floor.put(i, 1, row); } continue; } const s = L.up * (.04 + .5 * L.pulse.at(t) + .10 * L.pulse.next(t)); v.set(L.r * s, (L.g + .30 * U.uCold.value) * s, (L.b + .55 * U.uCold.value) * s);
          // the slugs: each as far from the pad as it has time left
          r.set(L.slow.at(t) * Math.min(1, K * 1.6), 0, 0, 0); floor.put(i, 1, slugsAt(L.T, u, floor.length(i), row, L.start - (t - u))); }
        const drop = u - G.drop, near = G.drop - u;
        floor.run[MAX_PAD - 1].set(0, 0, 0, 0); floor.put(MAX_PAD - 1, 2, tapAt(G, t, floor.length(MAX_PAD - 1), row)); let ebbing = 1 - smooth((drop + .9) / 1.6);
        for (const w of [0, 1]){ floor.run[MAX_PAD + w].set(.25 * Math.min(1, K), 0, 0, .35 * smooth((u - G.at(0) - (G.tune[5] - G.at(0)) - .1) / 1.2) * smooth((cold - .5) * 2) * seal * ebbing); floor.put(MAX_PAD + w, 0, sowAt(G, w, t, row)); }
        floor.sent();
        // the marble: its light on its pad as it lands, on the floor as it comes down, and then going away down the pipe
        const H = floor.uHole.value, ym = drop < 0 ? -9 : FALL_V * drop + 7.25 * drop * drop; H.set(drop < 0 ? smooth(1 - near / .5) * .5 : 1, drop < 0 ? -FALL_V * near : ym, .55 * smooth((G.drop - u < .6 ? 1 : 0) + 1 - (G.drop - .4 - u) / .5) * (1 - smooth((drop - .3) / (G.P - G.drop - .5))), MARBLE.r);
        { const s = t - G.land; floor.u.uLand.value.z = t < G.P && s >= 0 ? s : -1; floor.u.uLand.value.w = t < G.P ? (s < 0 ? .30 + .5 * smooth((s + .7) / .7) : .30 + 1.0 * Math.exp(-s * 3)) * (1 - smooth((t - 1) / 2)) : 0; floor.landing.visible = floor.u.uLand.value.w > 0; }
        floor.u.uBar.value.set((u - G.rollT) / G.beat, Math.min(1, K * 1.35) * open, 0, 0); floor.u.uSow.value = K * (.25 + .6 * Math.min(1, G.pour(t) + .5 * Math.min(1, U.uFire.value[0].w + U.uFire.value[1].w))); floor.u.uDrain.value.z = drop < 0 ? smooth(1 - near / .55) ** 2 : Math.exp(-drop * 5); floor.hot.value = .2 + .62 * K;
        const que = smooth((G.lastT + 13 - u) / 9) * smooth((u - G.lastT) / 2.5) ; air.update(G, t, integ(up, t), integ(dn, t), que);
        const S = U.uSunC.value, M = U.uMoonC.value; lend(S, M); const hz = 1 - .75 * dk; fog.color.setRGB(.016 + .05 * hz * S.x + .035 * M.x, .017 + .045 * hz * S.y + .04 * M.y, .026 + .010 * dk + .04 * S.z + .055 * M.z); if (scene.fog) scene.fog.color.copy(fog.color);
        const f = findFills(); if (f.a){ const cl = 1 - .55 * Math.min(1, K * 1.6); f.a.color.setRGB(.10 + .15 * S.x + .10 * M.x, .10 * cl + .02 + .15 * S.y + .13 * M.y, .15 * cl + .10 * S.z + .20 * M.z); f.a.intensity = 1; } if (f.h){ const cl = 1 - .55 * Math.min(1, K * 1.6); f.h.color.setRGB(.10 + .46 * S.x + .42 * M.x, .12 * cl + .44 * S.y + .52 * M.y, .19 * cl + .30 * S.z + .72 * M.z); f.h.groundColor.setRGB(.05 + .22 * S.x + .05 * M.x, .06 * cl + .14 * S.y + .07 * M.y, .11 * cl + .05 * S.z + .10 * M.z); f.h.intensity = 1; }
      },
      resize, dispose(){ sun.ball.onAfterRender(); footing.dispose(); wall.dispose(); floor.dispose(); spine.dispose(); } };
  },
};
void SUN;
