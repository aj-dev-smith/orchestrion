import * as THREE from 'three';
import { eventTimes, makeEdge } from '../clock.js';
import { noteNum } from '../../engine.js';
import { fitPart, makeChoir, bellAt, clapper, bellR, bellH, ladderOf, idOf, idsOf, allIds, PROFILE, WALL, CROWN, ALPHA, LO, HI } from './solve.js';
import { bellVoice } from './voice.js';

/* ============================================================
   HAND-BELL CHOIR — a row of brass bells on motor-driven arms over a velvet table. Each hangs mouth
   down until its note: the arm swings it out to the audience and stops dead, the marble clapper
   flies on and rings it. The bell stays out for as long as it sounds, then it is lowered and a felt
   cup rises to quiet it. The math is solve.js; this only draws it.
   ============================================================ */
const COLOR = '#ffe08a', WARM = new THREE.Color(0xffb347), PALE = new THREE.Color(0xfff2c4), COIL = 0x6fd0ff;
const Y_AXLE = 4.9, TABLE = 1.55, CUP_DROP = .34, GAP = .2;

export default {
  key: 'handbells',
  label: 'Hand-bell Choir',
  wet: true,
  lookHeight: 3.3,
  camera: { dist: 11.5, up: 2.2 },
  color: COLOR,
  stage: { w: 13, d: 6 },

  voice: id => bellVoice(id),
  voiceIds(part, ctx){
    const { events } = fitPart(part);
    return ctx ? idsOf(makeChoir(eventTimes(events, ctx), ctx.P)) : allIds([...new Set(events.map(e => e[1]))]);
  },

  make({ envMap, glowTex }){
    let lanes = [], start = -Infinity;

    function build(part, { rollT, beat, P, start: s0 = -Infinity }){
      const group = new THREE.Group();
      lanes = []; start = s0;
      const { events, warnings } = fitPart(part);
      const choir = makeChoir(eventTimes(events, { rollT, beat }), P), ladder = ladderOf(choir);
      if (choir.thinned) warnings.push(`thinned ${choir.thinned} repeat${choir.thinned > 1 ? 's' : ''} too fast for two bells`);
      for (const w of warnings) console.warn(`[handbells] ${w}`);
      const n = choir.lanes.length;
      if (!n) return group;

      const std = o => new THREE.MeshStandardMaterial({ envMap, ...o });
      const chrome = std({ color: 0xd8dde8, metalness: 1, roughness: .14 });
      const brass = std({ color: 0xc99a55, metalness: 1, roughness: .22 });
      const dark = std({ color: 0x232733, metalness: .7, roughness: .45 });
      const velvet = std({ color: 0x5e1026, metalness: 0, roughness: .95 });
      const felt = std({ color: 0x9c2338, metalness: 0, roughness: .95 });
      const leather = std({ color: 0x2b1710, metalness: .05, roughness: .6 });
      const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

      // lanes side by side, each as wide as its bell: every arm swings in its own plane
      const wide = choir.lanes.map(l => 2 * bellR(l.note) + GAP), total = wide.reduce((a, b) => a + b, 0);
      let edge = -total / 2;
      const X = wide.map(w => { const x = edge + w / 2; edge += w; return x; });
      const HW = Math.max(1.8, total / 2 + .35);

      // ---- the table, draped in velvet with a gold fringe line ----
      add(new THREE.BoxGeometry(2 * HW, .12, 2.1), velvet, 0, TABLE - .06, 0);
      for (const sz of [-1, 1]) add(new THREE.BoxGeometry(2 * HW, .95, .06), velvet, 0, TABLE - .5, sz * 1.05);
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(.06, .95, 2.1), velvet, sx * HW, TABLE - .5, 0);
      add(new THREE.BoxGeometry(2 * HW + .1, .07, 2.22), brass, 0, TABLE - .98, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(.09, .06, TABLE - .98, 14), dark, sx * (HW - .3), (TABLE - .98) / 2, sz * .8);
      // ---- the frame: two columns behind the table's ends carry the axle beam ----
      for (const sx of [-1, 1]){
        add(new THREE.CylinderGeometry(.13, .16, Y_AXLE + .35, 20), dark, sx * (HW + .3), (Y_AXLE + .35) / 2, 0);
        add(new THREE.CylinderGeometry(.42, .5, .14, 24), dark, sx * (HW + .3), .07, 0);
        add(new THREE.SphereGeometry(.21, 24, 16), brass, sx * (HW + .3), Y_AXLE + .5, 0);
        add(new THREE.CylinderGeometry(.2, .2, .2, 24).rotateZ(Math.PI / 2), brass, sx * (HW + .3), Y_AXLE, 0);
      }
      add(new THREE.CylinderGeometry(.07, .07, 2 * HW + .6, 16).rotateZ(Math.PI / 2), chrome, 0, Y_AXLE, 0);
      add(new THREE.BoxGeometry(2 * HW + .6, .16, .2), dark, 0, Y_AXLE + .32, 0);

      const sprite = (color, s, parent) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(s); parent.add(m); return m; };

      choir.lanes.forEach(({ note, lane }, k) => {
        const x = X[k], r = bellR(note), h = bellH(note), c = clapper(note);
        const glow = WARM.clone().lerp(PALE, (noteNum(note) - LO) / (HI - LO));
        const arm = new THREE.Group(); arm.position.set(x, Y_AXLE, 0); group.add(arm);
        // the motor hub on the axle, hung from the beam by a strap; its ring lights with the effort
        const hw = Math.min(.3, r * .8);
        add(new THREE.BoxGeometry(hw, .3, .07), dark, x, Y_AXLE + .16, 0);
        add(new THREE.CylinderGeometry(.17, .17, hw, 24).rotateZ(Math.PI / 2), dark, 0, 0, 0, arm);
        const motorM = new THREE.MeshStandardMaterial({ color: 0x0b1c26, emissive: new THREE.Color(COIL), emissiveIntensity: .1 });
        add(new THREE.TorusGeometry(.175, .025, 8, 26).rotateY(Math.PI / 2), motorM, 0, 0, 0, arm);
        // the handle: a steel stem with a leather grip, a brass collar at the crown
        add(new THREE.CylinderGeometry(.04, .04, CROWN - .1, 12), chrome, 0, -(CROWN + .1) / 2, 0, arm);
        add(new THREE.CylinderGeometry(.085, .07, CROWN * .5, 14), leather, 0, -CROWN * .55, 0, arm);
        add(new THREE.CylinderGeometry(.1, .14, .1, 20), brass, 0, -CROWN + .03, 0, arm);

        // the bell: one turned shell (outside, lip, inside), its inner wall lit while it sounds
        const shellM = std({ color: 0xe0b064, metalness: 1, roughness: .16, envMapIntensity: 1.35, emissive: glow.clone(), emissiveIntensity: .03 });
        const innerM = std({ color: 0x6b4a22, metalness: .8, roughness: .35, emissive: glow.clone(), emissiveIntensity: .1, side: THREE.DoubleSide });
        const curve = new THREE.CatmullRomCurve3(PROFILE.map(([d, q]) => new THREE.Vector3(q * r, -d * h, 0)), false, 'catmullrom', .2).getPoints(36);
        const outer = curve.map(p => new THREE.Vector2(p.x, p.y)), inner = curve.map(p => new THREE.Vector2(Math.max(.001, p.x - WALL * r), p.y - .012 * (p.y > -h * .5 ? 1 : 0)));
        add(new THREE.LatheGeometry([new THREE.Vector2(.001, 0), ...outer].reverse(), 48), shellM, 0, -CROWN, 0, arm);
        add(new THREE.LatheGeometry(inner, 48), innerM, 0, -CROWN, 0, arm);
        add(new THREE.TorusGeometry(r * (1 - WALL / 2), r * WALL * .75, 10, 56).rotateX(Math.PI / 2), brass, 0, -CROWN - h, 0, arm);
        // the clapper: a shaft hinged under the crown, a marble at its end, a stub of counterweight above
        const clap = new THREE.Group(); clap.position.set(0, -CROWN, 0); arm.add(clap);
        add(new THREE.CylinderGeometry(.022, .022, c.len, 8), chrome, 0, -c.len / 2, 0, clap);
        const ballM = std({ color: 0xe6ebf2, metalness: 1, roughness: .08, emissive: glow.clone(), emissiveIntensity: .05 });
        add(new THREE.SphereGeometry(c.rad, 24, 18), ballM, 0, -c.len, 0, clap);
        const halo = sprite(glow, 2.6 * r, arm); halo.position.set(0, -CROWN - h * .95, 0);

        // the damper: a felt-topped cup on a brass plunger, right under the hanging mouth
        const cup = new THREE.Group(); cup.position.set(x, 0, 0); group.add(cup);
        const mouth = Y_AXLE - CROWN - h - r * WALL * .75;
        add(new THREE.CylinderGeometry(r * 1.02, r * .8, .1, 30), felt, 0, mouth - .05, 0, cup);
        const pl = mouth - .1 - TABLE + .5;
        add(new THREE.CylinderGeometry(.05, .05, pl, 12), brass, 0, mouth - .1 - pl / 2, 0, cup);
        add(new THREE.CylinderGeometry(.13, .16, .12, 20), brass, x, TABLE + .05, 0);

        lanes.push({ note, lane, ladder, arm, clap, cup, motorM, shellM, innerM, ballM, halo, r, h, color: glow.getHex(), edge: makeEdge(.25) });
      });
      return group;
    }

    function update(songTime, P, dt, { started, skipStrikes, onStrike }){
      const t = started ? songTime : start;
      for (const ln of lanes){
        const s = bellAt(ln.lane, t, start), vel = s.armed ? 0 : ln.lane.vel[s.i];
        ln.arm.rotation.x = -s.phi;                      // + = the bell comes up toward the audience
        ln.clap.rotation.x = -s.psi;
        ln.cup.position.y = -CUP_DROP * (1 - s.cup);
        const ring = Number.isFinite(s.sounding) ? vel * Math.exp(-s.sounding * .9) : 0, hit = s.armed ? 0 : vel * Math.exp(-s.since * 9);
        ln.shellM.emissiveIntensity = .03 + .22 * ring + .4 * hit;
        ln.innerM.emissiveIntensity = .1 + 1.3 * ring + 1.6 * hit;
        ln.ballM.emissiveIntensity = .05 + 1.6 * hit;
        ln.motorM.emissiveIntensity = .1 + 1.8 * s.drive;
        ln.halo.material.opacity = Math.min(.6, .3 * ring + .4 * hit); ln.halo.scale.setScalar(ln.r * (2.6 + 1.6 * hit));
        if (started && !s.armed && ln.edge.check(s.abs, s.since, skipStrikes)){
          const L = CROWN + ln.h * .75, a = s.phi + ALPHA * .6;
          const off = ln.lane.plan[s.i].off;
          onStrike?.({ note: idOf(ln.note, off, ln.ladder), vel, pos: new THREE.Vector3(ln.arm.position.x, Y_AXLE - L * Math.cos(a), L * Math.sin(a)),
            color: ln.color, dur: off, shake: 0, sparks: Math.round(2 + 5 * vel), light: .8 + .6 * vel });
        }
      }
    }
    return { build, update };
  },

  // an original change-ringing figure: rounds, two hunts through the order, then held chords
  demo: {
    bpm: 104, beats: 32,
    part: (() => {
      const R = ['C6', 'B5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5'];
      const rows = [[0, 1, 2, 3, 4, 5, 6, 7], [1, 0, 3, 2, 5, 4, 7, 6], [1, 3, 0, 5, 2, 7, 4, 6], [3, 1, 5, 0, 7, 2, 6, 4]];
      const out = [];
      rows.forEach((row, r) => row.forEach((b, k) => out.push([r * 4 + k * .5, R[b], k ? .6 + .04 * (7 - k) : 1, 2])));
      const ch = [[16, 'C4', 'G4', 'E5', 'C6'], [18, 'A3', 'C5', 'E5', 'A5'], [20, 'F4', 'C5', 'A5'], [22, 'G4', 'D5', 'B5'],
        [24, 'C4', 'E5', 'G5'], [25, 'D5'], [26, 'F4', 'A5', 'C6'], [27, 'G5'], [28, 'C4', 'G4', 'C5', 'E5', 'C6']];
      for (const [b, ...ns] of ch) ns.forEach((x, i) => out.push([b, x, i ? .7 : .9, b === 28 ? 3.5 : 1.8]));
      return out;
    })(),
  },
};
