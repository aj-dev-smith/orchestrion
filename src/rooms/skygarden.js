import * as THREE from 'three';
import { STAGE } from './common.js';
import { makePulse } from './pulse.js';
import { footingBoxes } from './footing.js';
import { solveGarden, WHORL } from './skygarden-score.js';
import { makeHouse } from './skygarden-house.js';
import { makeSky } from './skygarden-sky.js';
import { makeFloor, LOTUS, POOL } from './skygarden-floor.js';
import { makeVine, flowers, leaves } from './skygarden-vine.js';
import { makeRain, RAINS } from './skygarden-rain.js';
import { makePlants } from './skygarden-plants.js';
import { makeBirds } from './skygarden-birds.js';
import { lilyStyle } from './skygarden-footing.js';
/* ============================================================
   THE SKY GARDEN (One Marble, track 2): a glasshouse on a stem, above the weather, at nine in the morning.
   For two thirds of the piece it is a room of milky glass. Then the first wave comes back, and the room
   turns out to have been a BUD: twenty petals of iron and glass lie back, and there is the sky.

   Everything in it is played (skygarden-score.js, pure):
     · the HOUSE breathes with the phrases, is blown open a crack by the C major, opens on the return and wide on
       the great wave, and folds up, a step a chord, on the last page. Its twelve inner petals are the twelve
       pitch classes in fifths: a note sends light up its petal
     · the RAIN is three against two: gold drops and green, landing on their notes, level where the hands agree
     · the VINE is the tune, a blossom a note, up the spine; the walking hand is the leaves going the other way
     · every machine has a bed of flowers that opens when it first plays
     · sheets of PAPER are folded into birds by the song in the middle, and fly on the return
     · six gold LOTUSES open on the marble's tune; the bass sends rings over the pool
   ============================================================ */
export default {
  key: 'skygarden', label: 'The Sky Garden',
  build(scene, { envMap, renderer }){
    const group = new THREE.Group(); group.name = 'skygarden'; const floor = STAGE.FLOOR;
    const house = makeHouse(), sky = makeSky(), leaf = makeFloor(floor, house.shared, envMap), vine = makeVine(floor, house.shared, envMap);
    const rain = makeRain(floor, house.shared, envMap, leaf.brass, leaf.iron), plants = makePlants(floor, house.shared, leaf.iron, leaf.brass), birds = makeBirds(floor, house.shared);
    const lotus = flowers(house.shared, 18, 'lotus'), pads = leaves(house.shared, 6 * 14, 'lotus-pads');
    group.add(sky.group, house.group, leaf.group, vine.group, rain.group, plants.group, birds.group, lotus.m, pads.m);
    // the lotuses' leaves lie flat on the water, a rosette each
    pads.begin(); LOTUS.forEach(([x, z], i) => { for (let k = 0; k < 12; k++){ const a = k / 12 * Math.PI * 2 + i; pads.add(x + Math.cos(a) * .1, floor + .05 + .01 * (k % 2), z + Math.sin(a) * .1, 1.5 + .12 * (k % 3), Math.cos(a), .02, Math.sin(a), 0, .035, .125, .06, .02, .34, 2); } }); pads.end();
    const footing = lilyStyle();
    let S = null, seen = null, lit = []; const col = new THREE.Color();
    function score(cues){ if (S && cues === seen) return; seen = cues; S = solveGarden(cues); vine.score(S); rain.score(S); birds.score(S);
      lotus.begin(); LOTUS.forEach(([x, z], i) => { const t = S.lotus[i]?.t ?? 1e9; lotus.add(x, floor + .1, z, 1.5, .02, 1, .05, t, .82, .22, .0, 1.5); lotus.add(x, floor + .22, z, 1.05, .0, 1, .02, t + .1, .95, .34, .01, 1.5); }); lotus.end(); }

    return { group, ...STAGE, far: 2000, fog: new THREE.FogExp2(0x9fb0a4, .0022), background: new THREE.Color(0x4a6a86),
      mood: { ambient: [0xb9cfc4, .55], hemi: [0xdfeee6, 0x4a6a4a, 1.0] }, footing,
      place(anchors, plan){
        const P = new Map((plan?.pads || []).map(p => [p.key, p]));
        lit = anchors.filter(a => a.kind !== 'hung').map(a => { const p = P.get(a.key), first = (a.cue || []).reduce((m, c) => Math.min(m, c.t), Infinity); col.set(a.color || '#ffd9a0'); const l = Math.max(col.r, col.g, col.b, .01);
          return { key: a.key, x: a.x, z: a.z, yaw: a.yaw || 0, hw: p?.hw ?? a.w / 2 + .3, hd: p?.hd ?? a.d / 2 + .3, h: Math.max(0, (p?.top ?? floor) - floor), first: Number.isFinite(first) ? first : 1e9, pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .5 }), r: col.r / l, g: col.g / l, b: col.b / l, fixed: a.kind === 'belt' }; });
        const sides = rain.place(anchors.map(a => a.box).filter(Boolean).concat(plan ? footingBoxes(plan).map(e => e.box) : [])); leaf.u.uRill.value.set(sides[0].visible ? 1 : 0, sides[1].visible ? 1 : 0); leaf.place(lit);
        const belt = lit.find(a => a.fixed), inPad = (x, z, g) => lit.some(a => { const c = Math.cos(a.yaw), s = Math.sin(a.yaw), dx = x - a.x, dz = z - a.z; return Math.abs(c * dx - s * dz) < a.hw + g && Math.abs(s * dx + c * dz) < a.hd + g; });
        plants.place(lit.filter(a => !a.fixed), (x, z) => inPad(x, z, .3) || Math.hypot((x - POOL.x) / (POOL.a + 1), (z - POOL.z) / (POOL.b + 1)) < 1 || (belt && Math.abs(x - belt.x) < 11 && z > belt.z && z < belt.z + 9) || Math.abs(Math.abs(x) - RAINS.x) < 4.6 && Math.abs(z - RAINS.z) < 4.6);
      },
      update(dt, t, camera, energy, cues){
        score(cues); house.update(t, S); sky.update(t, S.mist(t)); const b = 1 + S.breath(t) * 2.2;
        leaf.update(t, S, WHORL.inner.twist * b, WHORL.outer.twist * b); vine.update(t, S); plants.update(t, S); birds.update(t, S);
        const x = t < 0 ? -9 : S.tau(t); lotus.u.uTau.value = x; lotus.u.uOut.value = S.out(t); leaf.u.uLot.value = S.lotus.length && x > S.lotus[0].t ? S.out(t) * Math.min(1, (x - S.lotus[0].t) / 3) : 0;
      },
      dispose(){ footing.dispose(); vine.dispose(); } };
  },
};
