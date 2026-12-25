import * as THREE from 'three';
import { STAGE } from './common.js';
import { makePulse } from './pulse.js';
import { footingBoxes } from './footing.js';
import { kerbStyle } from './aquarium-footing.js';
import { makeSpine } from '../album/spine.js';
import { solveSea, LAMPS } from './aquarium-score.js';
import { seaUniforms, makeWater, seaMat, GROWN, RINGS, BUBBLES, SURGES } from './aquarium-sea.js';
import { makeStreet, MAX_PAD, LAMP_GLSL } from './aquarium-street.js';
import { makeWhale } from './aquarium-whale.js';
import { makeLife } from './aquarium-life.js';
/* ============================================================
   THE DROWNED STREET (ONE MARBLE, track 6: Aquarium). Last night's street, under the sea. Look straight up and the city
   is still there, neon and all, bent round the rim of the one round hole the light comes through.

   Everything in it is played by the song (aquarium-score.js, pure):
     · each note of the TUNE lets go a bubble; sixteen beats later it opens a ring on the surface. The sea says every
       phrase again, one phrase late, in light
     · the two PIANOS are the two wave trains the caustics on the sand are made of; each figure of theirs also sends one front of light over it,
       a fall from left to right, a rise from right to left. In the two long descents the light goes down a step for every
       half step, and the lit windows of the houses go out floor by floor; they come back with the tune
     · the GLASSES are the jellies · the runs are the shoal · the falling tens drop down the kelp's bladders
     · every BAR strikes a street lamp, and the avenue gets longer
     · THE WHALE goes by once: out of the haze over the dead station, a look at the marble, then over the whole
       orchestra. Its shadow puts out the light on the sand; it strikes the great chords with its flippers, and each goes out from it as a shell of light; the kalimba's scale runs over its pleats
     · the marble's own tune, six notes, lights the six dead letters on the station roof
     · after the last note the drain it leaves by shows red: the furnace is underneath
   ============================================================ */
export const SPINE_AT = { x: 37, z: -49 };

export default {
  key: 'aquarium', label: 'The Drowned Street',
  build(scene, { envMap, renderer }){
    const group = new THREE.Group(); group.name = 'aquarium'; const floor = STAGE.FLOOR;
    const U = seaUniforms(), water = makeWater(U), street = makeStreet(U), whale = makeWhale(U), life = makeLife(U);
    // the album's spine: verdigris and weed to the tide line, bright brass above it
    const old = c => seaMat(U, { name: 'aquarium-spine', color: c, decl: LAMP_GLSL, f: `float up = smoothstep(16., 34., vP.y + 4. * vn(vP.xz + vP.y * .2)); vec3 brass = vec3(.62, .40, .13); A = mix(mix(vec3(.16, .42, .34), vec3(.42, .30, .14), smoothstep(.45, .7, fbm(vec2(vP.x + vP.z, vP.y * .5) * .5))), brass, up * .8) * uColor; { ${GROWN.replace('{ vec2 g', 'vec2 g').slice(0, -1)} } gloss = .9 + .9 * up; E += A * lampPools(vP);` });
    const brass = old(0xffffff), iron = old(0x8fa39a), spine = makeSpine({ envMap, floor, top: 74, brass, iron }); spine.group.position.set(SPINE_AT.x, 0, SPINE_AT.z); spine.group.traverse(o => { if (o.isMesh) o.userData.boxes = []; });
    group.add(water.group, street.group, spine.group, life.group, whale.group);
    // what the machines stand on: wet kerbstone, bronze gone green, slabs of pale stone
    const footing = kerbStyle();

    let G = null, seen = null, lit = [], falls = [], rises = null; const FRONT = 1.15, push = a => Math.exp(-a / .25) * Math.min(1, a / .03), fig = [0, 0, 0, 0, 0]; const col = new THREE.Color(), buf = new Float32Array(4 * Math.max(RINGS, BUBBLES));
    const score = cues => { if (G && cues === seen) return; seen = cues; G = solveSea(cues); const d = cues?.world?.drain; street.floor.uDrain.value.set(Array.isArray(d) ? d[0] : 0, Array.isArray(d) ? d[1] : 0, 0); };
    const resize = (w, h, pr) => water.px(h * pr / 2);
    if (renderer?.getSize){ const v = renderer.getSize(new THREE.Vector2()); resize(v.x, v.y, renderer.getPixelRatio()); }
    const top = (l, t) => { let m = 0; for (const p of l){ const v = p.at(t); if (v > m) m = v; } return m; };

    return { group, ...STAGE, far: 900, fog: new THREE.FogExp2(0x3a6a5e, .0135), background: new THREE.Color(0x0c3a3c),
      mood: { ambient: [0x34786a, 2.6], hemi: [0xaeeecb, 0xb0a068, 2.6] }, footing,
      place(anchors, plan){
        const live = anchors.slice(0, MAX_PAD), f = street.floor, belt = anchors.find(a => a.kind === 'belt'); if (belt) U.uBelt.value.set(belt.x, belt.z);
        lit = live.map(a => { col.set(a.color || '#bfe8d8'); const l = Math.max(col.r, col.g, col.b, .01); return { pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .55 }), r: col.r / l, g: col.g / l, b: col.b / l }; });
        live.forEach((a, i) => f.uPad.value[i].set(a.x, a.z, Math.max(3.4, Math.max(a.w || 6, a.d || 6) * .62))); f.uN.value = live.length;
        const slow = k => anchors.filter(a => k.includes(a.key) && a.cue?.length).map(a => makePulse(a.cue, { P: a.P, start: a.start, decay: 1.3 }));
        falls = slow(['musicbox', 'kalimba', 'dulcimer', 'staircase', 'marimba', 'drums']); rises = slow(['harpcolumn', 'strum', 'organ']);
        life.place(footingBoxes(plan).map(e => e.box));
      },
      update(dt, songTime, camera, energy, cues){
        score(cues); const t = songTime, L = G.light(t);
        U.uT.value = t; U.uLean.value = G.lean(t); U.uLight.value = L; U.uBeat.value = G.bt(t) + 400; 
        // the two pianos' water: a slow swell while they play, a push with each figure, and one front of light over the sand for each
        G.figure(G.falls, t, fig); U.uFall.value = Math.min(1, .55 * Math.min(1, 1.5 * top(falls, t)) + 1.1 * fig[3] * push(fig[4])); G.figure(G.rises, t, fig); U.uRise.value = Math.min(1, .55 * Math.min(1, 1.5 * top(rises || [], t)) + 1.1 * fig[3] * push(fig[4]));
        for (let i = 0; i < 4; i++){ G.figure(i < 2 ? G.falls : G.rises, t, fig, i % 2); const u = fig[4] / FRONT, s = i < 2 ? 1 : -1; U.uFront.value[i].set(s * (-64 + 134 * u), u < 1 ? 3.1 * fig[3] * Math.min(1, 12 * u) * (1 - u) ** .6 : 0, s, 0); }
        for (let k = 0; k < SURGES; k++){ G.surge(t, k, fig); U.uSu.value[k].set(fig[0], fig[1], fig[2], 4 + 72 * fig[3]); U.uSuK.value[k] = fig[4]; } U.uSink.value = G.sink(t); G.dark(t, fig); U.uDark.value.set(fig[0], fig[1]);
        U.uLamps.value = G.lamps(t); U.uOut.value = G.lampsOut(t);
        const bx = U.uBelt.value.x, bz = U.uBelt.value.y;
        G.bubbles(t, buf, BUBBLES); for (let i = 0; i < BUBBLES; i++) water.uBub.value[i].fromArray(buf, 4 * i);
        G.rings(t, buf, RINGS); for (let i = 0; i < RINGS; i++) U.uCRing.value[i].set(bx + buf[4 * i] * 14, bz + 4.6, buf[4 * i + 2], buf[4 * i + 1]);
        G.floor(t, buf, RINGS); for (let i = 0; i < RINGS; i++) U.uRing.value[i].set(bx + buf[4 * i] * 9.5, bz + 2, buf[4 * i + 2], buf[4 * i + 1]);
        const f = street.floor; for (let i = 0; i < MAX_PAD; i++){ const v = f.uPadC.value[i], a = lit[i]; if (!a){ v.set(0, 0, 0); continue; } const e = .04 + .62 * a.pulse.at(t) + .10 * a.pulse.next(t); v.set(a.r * e, a.g * e, a.b * e); }
        f.uDrain.value.z = G.ember(t); f.drain.visible = f.uDrain.value.z > 0; f.uFell.value = G.fell(t); for (let k = 0; k < 6; k++) street.sign[k] = G.sign(k, t);
        const near = whale.update(G, t); life.update(G, t, near ? whale.stations : null); spine.update((t - G.rollT) / G.beat);
      },
      resize, dispose(){ water.dispose(); spine.dispose(); footing.dispose(); } };
  },
};
export { LAMPS };
