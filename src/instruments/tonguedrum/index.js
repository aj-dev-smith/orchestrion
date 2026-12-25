import * as THREE from 'three';
import { eventTimes, lanesByNote, makeEdge } from '../clock.js';
import { noteNum } from '../../engine.js';
import { fitPart, makeLane, laneAt, seats, tongueLen, strikeLen, tongueAngle, H, BALL_R, KICK_MAX, ROOT_R, TONGUE_W } from './solve.js';
import { tongueVoice } from './voice.js';

/* ============================================================
   TONGUE DRUM — a steel tank drum on three legs. Leaf tongues are cut into its flat top, lit from
   inside, so light leaks through every slit. One marble bounces on each tongue; a solenoid hung
   under the drum draws the tongue down and lets it spring the marble back up. Long gaps park the
   marble on a magnet at the end of a spider arm. The math is solve.js; this only draws it.
   ============================================================ */
const COLOR = '#ff9d5c', EMBER = new THREE.Color(0xff7a2e), GOLD = new THREE.Color(0xffd08a);
const COIL = 0x6fd0ff;
const Y = 2.5;                          // the drum's flat top (local y)
const R = 3.35, BODY_H = 1.25;          // the tank: radius and depth
const T = .07;                          // steel thickness
const SLIT = .055;                      // the cut round a tongue
const PUCK_H = .1, TRAIL = 5, TRAIL_DT = .028;

/* a tongue's outline in its own frame: root at 0, tip at +len (z), half-width tapering to a round tip */
function leaf(len, w, grow = 0){
  const s = new THREE.Shape(), a = w / 2 + grow, b = w * .33 + grow, L = len + grow;
  s.moveTo(-a, 0);
  s.bezierCurveTo(-a, L * .45, -b, L * .55, -b, L - b);
  s.absarc(0, L - b, b, Math.PI, 0, true);
  s.bezierCurveTo(b, L * .55, a, L * .45, a, 0);
  s.closePath();
  return s;
}

export default {
  key: 'tonguedrum',
  label: 'Tongue Drum',
  wet: true,
  lookHeight: 2.9,
  camera: { dist: 8.6, up: 5.2 },       // looking down onto the top: the tongues are the show
  color: COLOR,
  stage: { w: 8, d: 8 },

  voice: id => tongueVoice(id),
  voiceIds: part => [...new Set(fitPart(part).events.map(e => e[1]))],

  make({ envMap, glowTex }){
    let lanes = [], start = -Infinity, coreM = null;

    function build(part, { rollT, beat, P, start: s0 = -Infinity }){
      const group = new THREE.Group();
      lanes = []; start = s0; coreM = null;
      const { events, warnings } = fitPart(part);
      for (const w of warnings) console.warn(`[tonguedrum] ${w}`);
      const byNote = lanesByNote(eventTimes(events, { rollT, beat }));
      const notes = Object.keys(byNote).sort((a, b) => noteNum(a) - noteNum(b));
      const n = notes.length;
      if (!n) return group;

      const std = o => new THREE.MeshStandardMaterial({ envMap, ...o });
      const steel = std({ color: 0x3c4a63, metalness: .92, roughness: .3, envMapIntensity: 1.3 });
      const chrome = std({ color: 0xd8dde8, metalness: 1, roughness: .14 });
      const dark = std({ color: 0x232733, metalness: .7, roughness: .45 });
      const brass = std({ color: 0xc99a55, metalness: 1, roughness: .24 });
      const rubber = std({ color: 0x14161c, metalness: .1, roughness: .8 });
      coreM = new THREE.MeshStandardMaterial({ color: 0x120804, emissive: EMBER.clone(), emissiveIntensity: .5, side: THREE.DoubleSide });
      const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
      const rod = (a, b, r, mat, parent = group) => {
        const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), mat);
        m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        parent.add(m); return m;
      };
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      const ang = seats(n);

      // ---- the top: one steel plate with every slit cut out of it ----
      // (shape space (x, y) → the drum's (x, z): rotateX(+π/2) lays it flat, face down, so it is drawn double-sided)
      const disc = new THREE.Shape(); disc.absarc(0, 0, R, 0, Math.PI * 2, false);
      notes.forEach((note, k) => {
        const pts = leaf(tongueLen(note), TONGUE_W, SLIT).getPoints(10), a = ang[k], c = Math.cos(a), s = Math.sin(a);
        // local (x, along) → drum: root at ROOT_R out along (sin a, cos a), the tongue running to the centre
        disc.holes.push(new THREE.Path(pts.map(p => new THREE.Vector2(s * (ROOT_R - p.y) + c * p.x, c * (ROOT_R - p.y) - s * p.x))));
      });
      const top = new THREE.ExtrudeGeometry(disc, { depth: T, bevelEnabled: false, curveSegments: 72 });
      top.rotateX(Math.PI / 2);
      const plate = add(top, steel, 0, Y, 0); plate.userData.top = true;
      // the tank under it: a turned bowl with a rolled brass lip, and the ember glow inside
      const prof = [[R, 0], [R + .06, -.12], [R + .02, -.5], [R * .86, -BODY_H * .86], [R * .62, -BODY_H], [0, -BODY_H]].map(p => new THREE.Vector2(p[0], p[1])).reverse();
      add(new THREE.LatheGeometry(prof, 72), steel, 0, Y - T, 0);
      add(new THREE.TorusGeometry(R + .03, .075, 12, 96).rotateX(Math.PI / 2), brass, 0, Y - .05, 0);
      add(new THREE.TorusGeometry(R * .9, .04, 8, 80).rotateX(Math.PI / 2), brass, 0, Y - T - BODY_H * .78, 0);
      add(new THREE.CircleGeometry(R * .93, 48).rotateX(-Math.PI / 2), coreM, 0, Y - T - .36, 0);
      // three splayed legs + a spreader ring
      for (let k = 0; k < 3; k++){
        const a = Math.PI / 3 + k * Math.PI * 2 / 3, sx = Math.sin(a), sz = Math.cos(a);
        rod(V(sx * R * .84, Y - BODY_H * .8, sz * R * .84), V(sx * R * 1.04, .1, sz * R * 1.04), .09, chrome);
        add(new THREE.CylinderGeometry(.17, .2, .1, 20), rubber, sx * R * 1.04, .05, sz * R * 1.04);
      }
      add(new THREE.TorusGeometry(R * .985, .035, 8, 72).rotateX(Math.PI / 2), chrome, 0, .55, 0);

      // ---- the spider: a centre post rising out of the drum, an arm to each magnet ----
      const yPuck = Y + H + 2 * BALL_R, yArm = yPuck + PUCK_H + .34;
      rod(V(0, Y - .02, 0), V(0, yArm + .25, 0), .085, chrome);
      add(new THREE.CylinderGeometry(.3, .36, .1, 28), brass, 0, Y + .05, 0);
      add(new THREE.CylinderGeometry(.24, .24, .2, 28), brass, 0, yArm, 0);
      add(new THREE.SphereGeometry(.15, 24, 16), brass, 0, yArm + .34, 0);

      const ballGeo = new THREE.SphereGeometry(BALL_R, 28, 20);
      const puckGeo = new THREE.CylinderGeometry(.16, .16, PUCK_H, 22);
      const coilGeo = new THREE.TorusGeometry(.175, .03, 8, 26).rotateX(Math.PI / 2);
      const canGeo = new THREE.CylinderGeometry(.15, .15, .34, 18);
      const canCoil = new THREE.TorusGeometry(.16, .025, 8, 24).rotateX(Math.PI / 2);
      const sprite = (color, scale) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(scale); group.add(s); return s; };

      notes.forEach((note, k) => {
        const ev = byNote[note], a = ang[k], sn = Math.sin(a), cs = Math.cos(a);
        const lane = makeLane(ev.map(e => e.t), ev.map(e => e.vel), P);
        const len = tongueLen(note), rs = ROOT_R - strikeLen(note), x = sn * rs, z = cs * rs;
        const glow = EMBER.clone().lerp(GOLD, Math.min(1, (noteNum(note) - 45) / 36));

        // the tongue, hinged at its root; local +z runs toward the centre
        const hinge = new THREE.Group(); hinge.position.set(sn * ROOT_R, Y, cs * ROOT_R); hinge.rotation.set(0, a + Math.PI, 0); group.add(hinge);
        const flex = new THREE.Group(); hinge.add(flex);
        const tongueM = std({ color: 0x8b93a8, metalness: .95, roughness: .22, envMapIntensity: 1.4, emissive: glow.clone(), emissiveIntensity: .05 });
        const g = new THREE.ExtrudeGeometry(leaf(len, TONGUE_W), { depth: T, bevelEnabled: false, curveSegments: 14 }).rotateX(Math.PI / 2);
        add(g, tongueM, 0, 0, 0, flex);
        // an etched ring marks the sweet spot the marble lands on
        const markM = new THREE.MeshStandardMaterial({ color: 0x20120a, emissive: glow.clone(), emissiveIntensity: .5 });
        add(new THREE.TorusGeometry(BALL_R * .95, .014, 6, 30).rotateX(Math.PI / 2), markM, 0, .004, strikeLen(note), flex);

        // its solenoid under the drum: the plunger rises and falls with the tongue it pulls
        const yCan = Y - T - BODY_H - .3;
        add(canGeo, dark, x, yCan, z);
        const solM = new THREE.MeshStandardMaterial({ color: 0x0b1c26, emissive: new THREE.Color(COIL), emissiveIntensity: .1 });
        add(canCoil, solM, x, yCan + .1, z);
        const plunger = new THREE.Group(); plunger.position.set(x, 0, z); group.add(plunger);
        const pTop = Y - T - .02, pBot = yCan - .42;
        add(new THREE.CylinderGeometry(.035, .035, pTop - pBot, 10), chrome, 0, (pTop + pBot) / 2, 0, plunger);
        add(new THREE.SphereGeometry(.075, 14, 10), brass, 0, pBot, 0, plunger);

        // the magnet on its spider arm
        const tip = V(x, yArm, z);
        rod(V(0, yArm, 0), tip, .045, chrome);
        rod(V(x, yPuck + PUCK_H, z), tip, .035, chrome);
        add(puckGeo, dark, x, yPuck + PUCK_H / 2, z);
        const coilM = new THREE.MeshStandardMaterial({ color: 0x0b1c26, emissive: new THREE.Color(COIL), emissiveIntensity: .1 });
        add(coilGeo, coilM, x, yPuck + PUCK_H / 2, z);

        const ball = add(ballGeo, chrome, x, 0, z);
        const halo = sprite(glow, 1.6); halo.position.set(x, Y + .12, z);
        const trail = Array.from({ length: TRAIL }, (_, j) => { const s = sprite(glow, BALL_R * (3.6 - .4 * j)); s.position.set(x, 0, z); return s; });
        lanes.push({ note, lane, flex, plunger, tongueM, markM, solM, coilM, ball, halo, trail, color: glow.getHex(), low: noteNum(note) < 57,
                     contact: V(x, Y, z), edge: makeEdge(.25) });
      });
      return group;
    }

    function update(songTime, P, dt, { started, skipStrikes, onStrike }){
      const t = started ? songTime : start;
      let core = 0;
      for (const ln of lanes){
        const s = laneAt(ln.lane, t, start), vel = s.armed ? 0 : ln.lane.vel[s.i];
        if (started && !s.armed && ln.edge.check(s.abs, s.since, skipStrikes))
          onStrike?.({ note: ln.note, vel, pos: ln.contact.clone(), color: ln.color, dur: 0,
            shake: ln.low ? .02 * vel : 0, sparks: Math.round(2 + 5 * vel), light: .8 + .6 * vel });
        // a positive bend lifts the tip (the hinge's local x axis: −angle raises local +z)
        ln.flex.rotation.x = -tongueAngle(ln.note, s.head);
        ln.plunger.position.y = s.head;
        ln.ball.position.y = Y + BALL_R + s.ball;
        const hit = s.armed ? 0 : vel * Math.exp(-s.since * 5), ring = s.armed ? 0 : vel * Math.exp(-s.since * 1.4);
        core += ring;
        ln.tongueM.emissiveIntensity = .05 + 1.1 * hit;
        ln.markM.emissiveIntensity = .5 + 3 * hit;
        ln.halo.material.opacity = .55 * hit; ln.halo.scale.setScalar(1.2 + 1.3 * hit);
        ln.solM.emissiveIntensity = .1 + 2.2 * Math.min(1, Math.max(0, -s.head) / KICK_MAX);   // the coil that is pulling
        ln.coilM.emissiveIntensity = s.held ? 1.6 : .1;
        const v = Math.min(1, Math.abs(s.vy) / 5);
        ln.trail.forEach((sp, j) => {
          const tj = t - (j + 1) * TRAIL_DT, on = started && tj > start && v > .05;
          sp.material.opacity = on ? .22 * v * (1 - (j + 1) / (TRAIL + 1)) : 0;
          if (on) sp.position.y = Y + BALL_R + laneAt(ln.lane, tj, start).ball;
        });
      }
      if (coreM) coreM.emissiveIntensity = .55 + 1.1 * Math.min(2, core);   // the tank glows with what is still ringing
    }
    return { build, update };
  },

  // an original pentatonic figure: a rolling low pattern, a slow call over it, then long parks
  demo: {
    bpm: 92, beats: 24,
    part: [
      [0, 'D3', .9], [.5, 'A3', .5], [1, 'D4', .6], [1.5, 'F4', .55], [2, 'A3', .6], [2.5, 'C4', .5], [3, 'G4', .8], [3.5, 'F4', .5],
      [4, 'D3', .9], [4.5, 'A3', .5], [5, 'C4', .6], [5.5, 'D4', .55], [6, 'A4', .85], [7, 'G4', .7], [7.5, 'F4', .5],
      [8, 'A#2', .95], [8.5, 'F3', .5], [9, 'D4', .6], [9.5, 'F4', .55], [10, 'A3', .5], [10.5, 'D4', .5], [11, 'C5', .9], [11.5, 'A4', .5],
      [12, 'F3', .85], [12.5, 'C4', .5], [13, 'F4', .6], [13.5, 'G4', .5], [14, 'A4', .8], [14.5, 'G4', .45], [15, 'F4', .55], [15.5, 'D4', .5],
      [16, 'D3', 1], [16, 'A3', .6], [16, 'F4', .7], [18, 'C4', .6], [18.5, 'D4', .7], [19, 'G4', .6], [20, 'A#2', .9], [20, 'F4', .7], [21, 'D4', .5], [22, 'D3', 1], [22, 'A4', .8],
    ],
  },
};
