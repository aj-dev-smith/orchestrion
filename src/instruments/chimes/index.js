import * as THREE from 'three';
import { eventTimes, makeEdge } from '../clock.js';
import { noteNum } from '../../engine.js';
import { fitPart, makeFrame, tubeAt, clapperAt, cordAt, ladderOf, idOf, idsOf, allIds, tubeL, PART_LIMITS, NATIVE, MIN_GAP,
  LO, HI, TUBE_R, DROP, HIT, BALL_R, ROD, HUB, REACH, PIVOT_UP, DRUM, SPIN } from './solve.js';
import { chimeVoice } from './voice.js';

/* ============================================================
   CHIMES — a timber bell-frame of hanging tubes, a pair of clappers over every one. Cords from a
   turning line shaft haul the marbles up and over; let go, they fall in a long arc onto the cap, front
   and back by turns, and the tube is left swinging, long ones slowly, short ones fast. The next blow
   is aimed at wherever the tube has got to. The math is solve.js; this only draws it.
   ============================================================ */
const COLOR = '#cfe4ff', DEEP = new THREE.Color(0x4f8dff), PALE = new THREE.Color(0xf2f7ff), CLUTCH = 0xff8a3c;
const PIN = 5.05;                            // the pins' height: the longest tube's foot clears the skids by .5
const PITCH = .62;                           // tube to tube (each lane's parts stay within ±.29)
const AXLE = PIN + PIVOT_UP, SHAFT = AXLE + DRUM.y, SHAFT_Z = REACH + DRUM.z;
const SMALL = .13, BIG = SHAFT_Z - SMALL;    // the line shafts' friction rollers, the flywheel between them

export default {
  key: 'chimes',
  label: 'Chimes',
  wet: true,
  lookHeight: 4.1,
  camera: { dist: 11, up: 1.7, x: 5 },       // from the side a little: the tubes swing toward the audience
  color: COLOR,
  stage: { w: 10.5, d: 3.4 },
  PART_LIMITS,

  voice: id => chimeVoice(id),
  voiceIds(part, ctx){
    const { events } = fitPart(part);
    return ctx ? idsOf(makeFrame(eventTimes(events, ctx), ctx.P)) : allIds([...new Set(events.map(e => e[1]))]);
  },

  make({ envMap, glowTex }){
    let lanes = [], spin = [], start = -Infinity;

    function build(part, { rollT, beat, P, start: s0 = -Infinity }){
      const group = new THREE.Group();
      lanes = []; spin = []; start = s0;
      const { events, warnings } = fitPart(part);
      const frame = makeFrame(eventTimes(events, { rollT, beat }), P), ladder = ladderOf(frame);
      if (frame.thinned) warnings.push(`thinned ${frame.thinned} repeat${frame.thinned > 1 ? 's' : ''} faster than the clappers reload (${MIN_GAP.toFixed(2)} s)`);
      for (const w of warnings) console.warn(`[chimes] ${w}`);
      const n = frame.lanes.length;
      if (!n) return group;

      const std = o => new THREE.MeshStandardMaterial({ envMap, ...o });
      const chrome = std({ color: 0xd8dde8, metalness: 1, roughness: .16 });
      const steel = std({ color: 0x59627a, metalness: .85, roughness: .34 });
      const brass = std({ color: 0xc99a55, metalness: 1, roughness: .24 });
      const oak = std({ color: 0xa65f30, metalness: .05, roughness: .55 });
      const oakDark = std({ color: 0x5b2e1a, metalness: .05, roughness: .6 });
      const felt = std({ color: 0xb02a3e, metalness: 0, roughness: .95 });
      const hide = std({ color: 0xd9c3a0, metalness: 0, roughness: .8 });
      const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
      const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rodX = (r, len, seg = 14) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);
      /* a square timber between two points of a side frame (the y–z plane at x) */
      const timber = (x, y0, z0, y1, z1, t, mat = oak) => { const m = add(box(t, Math.hypot(y1 - y0, z1 - z0), t), mat, x, (y0 + y1) / 2, (z0 + z1) / 2); m.rotation.x = Math.atan2(z1 - z0, y1 - y0); return m; };

      /* the tube's polish: a bright streak and dark flanks painted round it (vertex colour), so a plain cylinder reads round */
      const polish = geo => {
        const { normal: nr } = geo.attributes, c = new Float32Array(nr.count * 3);
        for (let i = 0; i < nr.count; i++){
          const f = Math.abs(nr.getZ(i)), streak = Math.max(0, 1 - Math.abs(Math.abs(nr.getX(i) + .35 * Math.sign(nr.getZ(i) || 1)) * 4)), v = .16 + .62 * f * f + .6 * streak;
          c[3 * i] = v * .94; c[3 * i + 1] = v * .97; c[3 * i + 2] = v;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
        return geo;
      };
      const X = k => (k - (n - 1) / 2) * PITCH, HW = Math.max(1.6, n * PITCH / 2 + .28);

      // ---- the bell-frame: two splayed trestles, a pin beam, a crest over the line shafts ----
      for (const sx of [-1, 1]){
        const x = sx * HW;
        add(box(.3, .16, 3.1), oakDark, x, .08, 0);
        for (const sz of [-1, 1]){
          timber(x, .1, sz * 1.38, SHAFT + .32, sz * .5, .19);
          timber(x, 2.0, 0, 3.55, sz * .92, .1, oakDark);
        }
        add(box(.13, .15, 2.1), oak, x, 2.0, 0);
        add(box(.14, .2, 1.2), oak, x, PIN + .2, 0);
        add(box(.24, .2, 2.05), oak, x, SHAFT, 0);
        for (const sz of [-1, 1]){
          add(rodX(.15, .1, 24), brass, x - sx * .15, SHAFT, sz * SHAFT_Z);
          add(rodX(.1, .1, 20), brass, x - sx * .12, AXLE, sz * REACH);
        }
        add(box(.27, .06, .06), brass, x, 2.0, 1.03);
      }
      add(box(2 * HW, .24, .18), oak, 0, PIN + .2, 0);                       // the pin beam
      add(box(2 * HW, .022, .19), brass, 0, PIN + .335, 0);
      add(box(2 * HW, .14, .3), oakDark, 0, .15, 0);                         // the ground sill
      add(box(2 * HW + .5, .16, 1.24), oakDark, 0, SHAFT + .38, 0);          // the crest
      add(box(2 * HW + .56, .035, 1.3), brass, 0, SHAFT + .48, 0);
      for (const sz of [-1, 1]) add(rodX(.034, 2 * HW), chrome, 0, AXLE, sz * REACH);      // the clappers' axles

      // ---- the drive: a flywheel on the right turns the two line shafts, always ----
      const turning = (x, y, z, rate) => { const g = new THREE.Group(); g.position.set(x, y, z); group.add(g); spin.push({ g, rate }); return g; };
      for (const sz of [-1, 1]){
        const s = turning(0, SHAFT, sz * SHAFT_Z, SPIN);
        add(rodX(.034, 2 * HW + .5), steel, .2, 0, 0, s);
        add(rodX(SMALL, .12, 24), brass, HW + .34, 0, 0, s);
        add(box(.13, SMALL * 1.7, .03), oakDark, HW + .34, 0, 0, s);
      }
      const wheel = turning(HW + .34, SHAFT, 0, -SPIN * SMALL / BIG);
      add(new THREE.TorusGeometry(BIG - .05, .05, 12, 64).rotateY(Math.PI / 2), steel, 0, 0, 0, wheel);
      for (let k = 0; k < 3; k++) add(box(.05, 2 * BIG - .12, .07), brass, 0, 0, 0, wheel).rotation.x = k * Math.PI / 3;
      add(rodX(.11, .16, 20), brass, 0, 0, 0, wheel);
      add(rodX(.04, .4), steel, HW + .2, SHAFT, 0);

      const sprite = (color, s, parent, x, y, z) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(s); m.position.set(x, y, z); parent.add(m); return m; };

      frame.lanes.forEach(({ note, lane }, k) => {
        const x = X(k), L = tubeL(note), glow = DEEP.clone().lerp(PALE, .15 + .85 * (noteNum(note) - LO) / (HI - LO));
        // the pin and its hanger, under the beam
        add(box(.05, .16, .1), brass, x - .1, PIN + .02, 0); add(box(.05, .16, .1), brass, x + .1, PIN + .02, 0);
        add(rodX(.022, .26, 10), chrome, x, PIN, 0);

        // the tube, open at the foot, with the collar the clappers strike and the yoke its felt jaws ride on
        const tube = new THREE.Group(); tube.position.set(x, PIN, 0); group.add(tube);
        const tubeM = std({ color: 0xe4ebf6, metalness: 1, roughness: .13, envMapIntensity: 1.5, emissive: glow.clone(), emissiveIntensity: .02, side: THREE.DoubleSide, vertexColors: true });
        const capM = std({ color: 0xc99a55, metalness: 1, roughness: .2, emissive: glow.clone(), emissiveIntensity: .03 });
        const footM = std({ color: 0x8fa4c8, metalness: .6, roughness: .3, emissive: glow.clone(), emissiveIntensity: .25 });
        add(polish(new THREE.CylinderGeometry(.13, .13, L - .03, 40, 1, true)), tubeM, 0, -DROP - .03 - (L - .03) / 2, 0, tube);
        add(new THREE.CylinderGeometry(TUBE_R, TUBE_R, .42, 32), capM, 0, -DROP - .25, 0, tube);
        add(new THREE.CylinderGeometry(.08, TUBE_R, .05, 32), capM, 0, -DROP - .015, 0, tube);
        add(new THREE.TorusGeometry(.13, .018, 10, 36).rotateX(Math.PI / 2), footM, 0, -DROP - L, 0, tube);
        add(box(.03, .15, .05), chrome, 0, -.075, 0, tube);
        const jaws = [-1, 1].map(sx => {
          add(box(.02, .56, .05), steel, sx * .275, -.52, 0, tube);
          add(box(.15, .02, .05), steel, sx * .21, -.25, 0, tube);         // …carried by the collar's shoulder, clear of both marbles
          add(rodX(.02, .1, 8), chrome, sx * .215, -.76, 0, tube);         // the pin the felt slides on
          const j = add(box(.035, .26, .2), felt, sx * .1775, -.76, 0, tube);
          j.userData.noMerge = true;                                       // it moves for a moment only: the merge's sampling could miss it
          return { j, sx };
        });
        const halo = sprite(glow, 1, tube, 0, -HIT, 0), foot = sprite(glow, .7, tube, 0, -DROP - L, 0);

        // the two clappers: rod, marble, cord, winch drum
        const claps = [1, -1].map((sz, i) => {
          const arm = new THREE.Group(); arm.position.set(x, AXLE, sz * REACH); group.add(arm);
          add(rodX(HUB, .2, 20), steel, 0, 0, 0, arm);
          add(new THREE.CylinderGeometry(.021, .021, ROD, 10), chrome, 0, -ROD / 2, 0, arm);
          const ballM = std({ color: 0xeef2fa, metalness: 1, roughness: .07, emissive: glow.clone(), emissiveIntensity: .04 });
          add(new THREE.SphereGeometry(BALL_R, 28, 20), ballM, 0, -ROD, 0, arm);
          add(new THREE.TorusGeometry(BALL_R + .001, .02, 8, 32), hide, 0, -ROD, 0, arm);   // the sling: up the sides, never on the face that strikes
          const drum = new THREE.Group(); drum.position.set(x, SHAFT, sz * SHAFT_Z); group.add(drum);
          add(rodX(DRUM.r - .012, .2, 24), hide, 0, 0, 0, drum);
          for (const sx of [-1, 1]) add(rodX(DRUM.r + .05, .025, 24), steel, sx * .11, 0, 0, drum);
          add(box(.25, .035, .035), brass, 0, DRUM.r + .02, 0, drum);        // a peg across the flanges: it shows the drum turning
          const lampM = new THREE.MeshStandardMaterial({ color: 0x2a1408, emissive: new THREE.Color(CLUTCH), emissiveIntensity: .1 });
          add(rodX(.075, .05, 18), lampM, .155, 0, 0, drum);
          const cord = add(new THREE.CylinderGeometry(.011, .011, 1, 6), hide, x, 0, 0);
          return { sz, i, arm, ballM, drum, lampM, cord };
        });
        lanes.push({ note, lane, ladder, x, tube, tubeM, capM, footM, jaws, halo, foot, claps, color: glow.getHex(), edge: makeEdge(.25) });
      });
      return group;
    }

    function update(songTime, P, dt, { started, skipStrikes, onStrike }){
      const t = started ? songTime : start, turn = Number.isFinite(t) ? t : 0;
      for (const s of spin) s.g.rotation.x = s.rate * turn;
      for (const ln of lanes){
        const s = tubeAt(ln.lane, t, start), hitBy = s.i < 0 ? 0 : ln.lane.side[s.i], vel = s.i < 0 ? 0 : ln.lane.vel[s.i];
        ln.tube.rotation.x = -s.ph;                       // + = its foot comes toward the audience
        for (const { j, sx } of ln.jaws) j.position.x = sx * (.1775 - .03 * s.jaws);
        const ring = Number.isFinite(s.sounding) ? vel * Math.exp(-s.sounding * .75) : 0, hit = s.i < 0 ? 0 : vel * Math.exp(-s.since * 9);
        ln.tubeM.emissiveIntensity = .02 + .1 * ring + .12 * hit;
        ln.capM.emissiveIntensity = .03 + .12 * ring + .5 * hit;
        ln.footM.emissiveIntensity = .25 + 1.7 * ring + .6 * hit;
        ln.halo.material.opacity = Math.min(.6, .12 * ring + .5 * hit); ln.halo.scale.setScalar(.9 + 1.1 * hit);
        ln.foot.material.opacity = .4 * ring;
        for (const c of ln.claps){
          const q = clapperAt(ln.lane, c.i, t, start), e = cordAt(q.th, c.sz);
          c.arm.rotation.x = -c.sz * q.th;
          c.ballM.emissiveIntensity = .04 + (hitBy === c.sz ? .55 * hit : 0);
          c.drum.rotation.x = e.turn;
          c.lampM.emissiveIntensity = .1 + 2 * q.grip;
          // the cord, from the marble's eye to the drum's rim
          c.cord.position.set(ln.x, AXLE + (e.y + e.ey) / 2, c.sz * (REACH + (e.z + e.ez) / 2));
          c.cord.scale.y = e.len; c.cord.rotation.x = Math.atan2(c.sz * e.uz, e.uy);
        }
        if (started && s.i >= 0 && ln.edge.check(s.abs, s.since, skipStrikes)){
          const off = ln.lane.off[s.i];
          onStrike?.({ note: idOf(ln.note, off, ln.ladder), vel, pos: new THREE.Vector3(ln.x, PIN - HIT, hitBy * TUBE_R + HIT * s.ph),
            color: ln.color, dur: Number.isFinite(off) ? off : NATIVE + 1.4, shake: 0, sparks: Math.round(3 + 6 * vel), light: .7 + .6 * vel });
        }
      }
    }
    return { build, update };
  },

  /* the Westminster Quarters (Cambridge, 1793), then an original peal in the same key: a run handed
     down the tubes, tolls that the felt jaws stop short, and the whole frame left ringing */
  demo: {
    bpm: 96, beats: 32,
    part: (() => {
      const out = [];
      'E4 D4 C4 G3 . C4 E4 D4 G3'.split(' ').forEach((x, b) => { if (x !== '.') out.push([b, x, b === 3 || b === 8 ? 1 : .75]); });
      'C5 B4 A4 G4 F4 E4 D4 C4'.split(' ').forEach((x, i) => out.push([10 + i * .5, x, .4 + .06 * i]));
      for (const [b, ...ns] of [[14, 'G3', 'D5'], [15, 'B4'], [16, 'C4', 'E5'], [17, 'G4'], [18, 'A4', 'C5'], [19, 'E5'], [20, 'F4', 'A4'], [21, 'C5']]) ns.forEach((x, i) => out.push([b, x, i ? .7 : .85]));
      for (const [b, x, v] of [[22, 'G4', 1], [23, 'G4', .55], [24, 'G4', 1], [25, 'G4', .55]]) out.push([b, x, v, .6]);   // stopped tolls, front and back by turns
      [['D5', 22], ['B4', 23], ['D5', 24], ['F4', 25]].forEach(([x, b]) => out.push([b + .5, x, .5]));
      'G4 A4 B4 C5 D5 E5'.split(' ').forEach((x, i) => out.push([26 + i / 3, x, .45 + .08 * i]));
      [['C4', 1], ['G4', .7], ['E5', .7], ['G5', .8]].forEach(([x, v], i) => out.push([28 + (i ? .5 * (i - 1) / 2 : 0), x, v]));
      out.push([30, 'G3', .8], [30, 'C5', .6]);
      return out;
    })(),
  },
};
