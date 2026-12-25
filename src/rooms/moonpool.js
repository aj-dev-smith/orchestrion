import * as THREE from 'three';
import { STAGE } from './common.js';
import { makeSpine } from '../album/spine.js';
import { solvePool, solveRings, slopeAt, MOON } from './moonpool-score.js';
import { makeUniforms } from './moonpool-glsl.js';
import { makeStone, HALL } from './moonpool-stone.js';
import { makeWater } from './moonpool-water.js';
import { makeMoon } from './moonpool-moon.js';
import { makeDrops } from './moonpool-drops.js';
import { makeFlies } from './moonpool-flies.js';
import { makeBoat } from './moonpool-boat.js';
import { makeLacquer } from './moonpool-lacquer.js';
import { raftStyle } from './moonpool-footing.js';
/* ============================================================
   THE MOON POOL: the bottom of the machine. A drowned hall of basalt columns, a lake as still as glass, and a full moon
   that is only IN the water: look up, and there is stone. All the light comes from under the lake.

   The music plays all of it (moonpool-score.js, pure): the tune falls as drops that meet their reflections on the
   beat; every strike of every machine is a ring on the water and, larger and later, a ring of light on the vault; the grand's notes climb
   eighty-eight columns of the far shore; the arpeggios light the roof stone by stone until it is a sky; and the
   moon sinks with the eight low bowls, breaks the surface when the key turns, and goes under on the last chord.
   The marble's first ring uncovers it. The marble's fall puts it out.
   ============================================================ */
const SPINE = { x: 44, z: -105 };                                                      // (in the dark to the right of the moon: nothing stands across its face)
const BOAT = { x: -45.5, z: 32.5, yaw: .85 };                                          // (outside the stage's walls, by the stepping stones)
export default {
  key: 'moonpool', label: 'The Moon Pool',
  build(scene, { envMap, renderer }){
    const group = new THREE.Group(); group.name = 'moonpool';
    const U = makeUniforms(), stone = makeStone(U), moon = makeMoon(U), drops = makeDrops(U), flies = makeFlies(U), lacquer = makeLacquer(U), lake = makeWater(U, renderer, moon.ghost, []);
    const spine = makeSpine({ envMap, floor: STAGE.FLOOR - 1, top: STAGE.FLOOR + HALL.H });
    spine.brass.color.set(0x655333); spine.brass.emissive.set(0x3a3a2a); spine.brass.emissiveIntensity = .15; spine.iron.emissive.set(0x1c2a2c); spine.iron.emissiveIntensity = .3;
    spine.group.position.set(SPINE.x, 0, SPINE.z); spine.group.updateMatrixWorld(true);
    spine.group.traverse(o => { if (o.userData.boxes) o.userData.boxes = o.userData.boxes.map(b => [b[0] + SPINE.x, b[1] + SPINE.x, b[2], b[3], b[4] + SPINE.z, b[5] + SPINE.z]); });
    group.add(...lake.meshes, ...stone.meshes, ...moon.meshes, ...drops.meshes, ...flies.meshes, ...lacquer.meshes, spine.group);
    const boat = makeBoat({ envMap }), tilt = [0, 0, 0], bc = Math.cos(BOAT.yaw), bs = Math.sin(BOAT.yaw); boat.position.set(BOAT.x, STAGE.FLOOR + .1, BOAT.z); boat.rotation.order = 'YXZ'; group.add(boat);
    const footing = raftStyle();

    const hush = [1, 1, 0], em = [0, 0, 0, 0]; let Q = null, W = null, seen = null, srcs = {}, cueOf = {}, grand = null;
    const score = cues => { if (Q && cues === seen) return; seen = cues; Q = solvePool(cues); W = null; U.uP.value = Q.P; drops.score(Q, stone.score(Q)); flies.score(Q); };
    const resize = (w, h, pr) => { U.uPx.value = h * pr / 2; lake.resize(w, h, pr); };
    if (renderer?.getSize){ const v = renderer.getSize(new THREE.Vector2()); resize(v.x, v.y, renderer.getPixelRatio()); }

    return { group, ...STAGE, HW: HALL.RX, BACK: HALL.z - HALL.RZ, FRONT: HALL.z + HALL.RZ, CEIL: HALL.H, far: 700,
      fog: new THREE.FogExp2(0x1b2830, .0034), background: new THREE.Color(0x070b10),
      mood: { ambient: [0x33475a, 1.5], hemi: [0x1a2738, 0xbfd6e4, 2.6] }, footing,
      place(anchors){ srcs = {}; cueOf = {}; W = null; grand = anchors.find(a => a.key === 'dulcimer') || null;
        for (const a of anchors) if (a.kind !== 'belt'){ srcs[a.key] = { x: a.x, z: a.z, w: a.w, yaw: a.yaw || 0 }; cueOf[a.key] = a.cue || []; } },
      update(dt, t, camera, energy, cues){
        score(cues); if (!W){ W = solveRings(Q, srcs, cueOf); lacquer.fit(grand, [...new Set((Q.notes.dulcimer || []).map(e => e[1]))].sort((a, b) => a - b)); }
        const y = Q.moon(t), up = Math.max(0, Math.min(1, (y + MOON.R) / (1.6 * MOON.R)));
        U.uT.value = Q.tau(t); U.uMoon.value.set(MOON.x, y, MOON.z, MOON.R); U.uUp.value = up * up * (3 - 2 * up); U.uLight.value = Q.light(t); U.uLoud.value = Q.loud(t); Q.hush(t, hush); U.uNight.value.fromArray(hush);
        Q.veil(t, U.uVeil.value); Q.ember(t, em); U.uEmber.value.set(em[0], STAGE.FLOOR + em[1], em[2], em[3]); U.uDawn.value = Q.dawn(t); Q.keys(t, U.uKey.value); W.at(t, U.uRA.value, U.uRB.value); moon.set(y); drops.live(U.uT.value);
        slopeAt(U.uRA.value, U.uRB.value, BOAT.x, BOAT.z, tilt); boat.rotation.set((tilt[0] * bs + tilt[1] * bc) * -2.4, BOAT.yaw, (tilt[0] * bc - tilt[1] * bs) * 3.5); boat.position.y = STAGE.FLOOR + .1 + 2.6 * tilt[2];                // (it leans and lifts as the water under it does)
        spine.update((t - Q.rollT) / (cues?.beat || .5));
      },
      xr: on => lake.xr(on), resize,
      dispose(){ footing.dispose(); spine.dispose(); } };
  },
};
