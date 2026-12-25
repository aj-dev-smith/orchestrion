import * as THREE from 'three';
import { eventTimes, makeEdge } from '../clock.js';
import { noteNum } from '../../engine.js';
import { fitPart, makePlan, marbleAt, barAt, barLen, laneZ, BALL_R, HALF_W, BAR_T, DX, LANES, LANE_Z, LO, HI } from './solve.js';
import { barVoice } from './voice.js';

/* ============================================================
   XYLOPHONE STAIRCASE — a flight of rosewood bars, the high notes at the top. Marbles run down it,
   and hop back up it when the tune does; at the foot a sprung cup catches them, a turning coil
   carries them up under the steps, and a row of plungers at the top throws them back in. The math
   is solve.js; this only draws it.
   ============================================================ */
const COLOR = '#5fe0b8', MINT = new THREE.Color(0x3fe0b0), SUN = new THREE.Color(0xfff0a0), COIL = 0x6fd0ff;
const ZS = 1.58;                       // the solenoids stand outside the marbles' tracks
const TRAIL = 7, TRAIL_DT = .024;

export default {
  key: 'staircase',
  label: 'Xylophone Staircase',
  wet: false,
  lookHeight: 3.9,
  camera: { dist: 11, up: 4.4, x: 2.5 },
  color: COLOR,
  stage: { w: 13, d: 6 },

  voice: id => barVoice(id),
  voiceIds: part => [...new Set(fitPart(part).events.map(e => e[1]))],

  make({ envMap, glowTex }){
    let plan = null, balls = [], bars = [], start = -Infinity;

    function build(part, { rollT, beat, P, start: s0 = -Infinity }){
      const group = new THREE.Group();
      plan = null; balls = []; bars = []; start = s0;
      const { events, warnings } = fitPart(part);
      if (events.length){
        plan = makePlan(eventTimes(events, { rollT, beat }), P);
        if (plan.dropped) warnings.push(`${plan.dropped} note${plan.dropped > 1 ? 's' : ''} no marble could reach in time`);
      }
      for (const w of warnings) console.warn(`[staircase] ${w}`);
      if (!plan) return group;
      const { S, notes } = plan, V = (x, y, z) => new THREE.Vector3(x, y, z);

      const std = o => new THREE.MeshStandardMaterial({ envMap, ...o });
      const chrome = std({ color: 0xd8dde8, metalness: 1, roughness: .14 });
      const brass = std({ color: 0xc99a55, metalness: 1, roughness: .24 });
      const dark = std({ color: 0x232733, metalness: .7, roughness: .45 });
      const felt = std({ color: 0x12473a, metalness: 0, roughness: .95 });
      const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
      const rod = (a, b, r, mat) => { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), mat);
        m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); group.add(m); return m; };

      // ---- two stringers carry the steps, on posts ----
      const top = S.bars[0], bot = S.bars[S.n - 1], zs = 1.72, drop = .62;
      const lineY = x => S.n > 1 ? top.y + (bot.y - top.y) * (x - top.x) / (bot.x - top.x) - drop : top.y - drop;
      const xa = top.x - 1.5, xb = bot.x + 1.35;
      for (const sz of [-1, 1]){
        const z = sz * zs;
        rod(V(xa + .3, lineY(xa + .3), z), V(xb - .3, lineY(xb - .3), z), .075, dark);
        rod(V(xa + .3, lineY(xa + .3) - .3, z), V(xb - .3, lineY(xb - .3) - .3, z), .04, brass);
        const posts = Math.max(2, Math.ceil((xb - xa) / 3.2));
        for (let k = 0; k < posts; k++){
          const x = xa + .5 + (xb - xa - 1) * k / (posts - 1);
          rod(V(x, .05, z), V(x, lineY(x), z), .07, dark); add(new THREE.CylinderGeometry(.17, .21, .1, 20), dark, x, .05, z);
        }
        rod(V(xa + .5, .4, z), V(xb - .5, .4, z), .04, dark);
      }
      for (const x of [xa + .5, xb - .5]) rod(V(x, .4, -zs), V(x, .4, zs), .04, dark);

      // ---- the bars, each on two felt pads over a pair of solenoids ----
      const canGeo = new THREE.CylinderGeometry(.09, .1, .26, 16), pinGeo = new THREE.CylinderGeometry(.035, .035, .34, 10), ringGeo = new THREE.TorusGeometry(.1, .02, 8, 20).rotateX(Math.PI / 2);
      notes.forEach((note, k) => {
        const b = S.bars[k], y = b.y - BALL_R, L = barLen(note), hi = (noteNum(note) - LO) / (HI - LO), glow = MINT.clone().lerp(SUN, hi);
        const barM = std({ color: 0x8c3b22, metalness: .15, roughness: .28, envMapIntensity: 1.1, emissive: glow.clone(), emissiveIntensity: .03 });
        const move = new THREE.Group(); move.position.set(b.x, y, 0); group.add(move);
        // the bar: a rounded plank, undercut in the middle as real ones are
        const s = new THREE.Shape(), l = L / 2;
        s.moveTo(-l, 0); s.lineTo(l, 0); s.lineTo(l, -BAR_T); s.lineTo(l * .62, -BAR_T); s.quadraticCurveTo(0, -BAR_T * .35, -l * .62, -BAR_T); s.lineTo(-l, -BAR_T); s.closePath();
        const geo = new THREE.ExtrudeGeometry(s, { depth: 2 * HALF_W, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -HALF_W).rotateY(Math.PI / 2);
        add(geo, barM, 0, 0, 0, move);
        const solM = new THREE.MeshStandardMaterial({ color: 0x0b1c26, emissive: new THREE.Color(COIL), emissiveIntensity: .1 });
        for (const sz of [-1, 1]){
          add(new THREE.CylinderGeometry(.05, .05, .012, 14), brass, 0, .006, sz * (l - .16), move);
          add(pinGeo, chrome, 0, -BAR_T - .17, sz * ZS, move);
          add(canGeo, dark, b.x, y - .52, sz * ZS); add(ringGeo, solM, b.x, y - .42, sz * ZS);
          rod(V(b.x, y - .6, sz * ZS), V(b.x, y - .6, sz * zs), .03, dark);
        }
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: glow, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        halo.position.set(b.x, y + .1, 0); group.add(halo);
        bars.push({ bar: plan.bars[k], move, y, barM, solM, halo, color: glow.getHex(), amp: Math.max(.01, ...plan.bars[k].amp) });
      });

      // ---- the foot (a cup per track) and the head (a plunger per track), on cross beams ----
      const wide = LANES * LANE_Z + .3;
      add(new THREE.BoxGeometry(.12, .1, 2 * zs), dark, S.cup.x + .1, S.cup.y - .62, 0);
      add(new THREE.BoxGeometry(.12, .1, 2 * zs), dark, S.nest.x - .1, S.nest.y - .95, 0);
      for (const [q, y] of [[S.cup.x + .1, S.cup.y - .62], [S.nest.x - .1, S.nest.y - .95]]) for (const sz of [-1, 1]) rod(V(q, .05, sz * zs), V(q, y, sz * zs), .05, dark);
      add(new THREE.BoxGeometry(.05, .5, wide), felt, S.cup.x + .62, S.cup.y + .15, 0);         // the backstop behind the cups

      // the coil: one helix, its axis the marble's path under the steps; a whole number of turns
      const dir = V(S.nest.x - S.cup.x, S.nest.y - S.cup.y, 0).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir);
      const a0 = .3, a1 = S.len - .3, RC = .2, wind = S.turns * 2 * Math.PI / S.len;
      class Helix extends THREE.Curve { getPoint(u, o = new THREE.Vector3()){ const s = a0 + (a1 - a0) * u; return o.set(s, RC * Math.cos(s * wind), RC * Math.sin(s * wind)); } }
      const coilGeo = new THREE.TubeGeometry(new Helix(), Math.round(S.turns * 14), .02, 5, false);
      const coilM = std({ color: 0xd8dde8, metalness: 1, roughness: .18, emissive: MINT.clone(), emissiveIntensity: .06 });
      const cupGeo = new THREE.LatheGeometry([[.03, -.24], [.13, -.21], [.2, -.1], [.215, .04]].map(p => new THREE.Vector2(...p)), 24);
      cupGeo.computeVertexNormals();
      const cupM = std({ color: 0xc99a55, metalness: 1, roughness: .24, side: THREE.DoubleSide });
      const ballGeo = new THREE.SphereGeometry(BALL_R, 26, 18);
      for (const ln of plan.lanes){
        const z = laneZ(ln.lane);
        const cup = new THREE.Group(); cup.position.set(S.cup.x, S.cup.y, z); group.add(cup);
        add(cupGeo, cupM, 0, 0, 0, cup); add(new THREE.CylinderGeometry(.03, .03, .34, 8), chrome, 0, -.4, 0, cup);
        const coil = new THREE.Group(); coil.position.set(S.cup.x, S.cup.y, z); coil.quaternion.copy(q); group.add(coil);
        const spin = new THREE.Group(); coil.add(spin); add(coilGeo, coilM, 0, 0, 0, spin);
        // the plunger: a sleeve that turns to aim, and the rod + dish that draws back and throws
        const aim = new THREE.Group(); aim.position.set(S.nest.x, S.nest.y, z); group.add(aim);
        const push = new THREE.Group(); aim.add(push);
        add(new THREE.CylinderGeometry(.13, .07, .07, 20), brass, 0, -BALL_R - .035, 0, push);
        add(new THREE.CylinderGeometry(.03, .03, .55, 8), chrome, 0, -BALL_R - .34, 0, push);
        add(new THREE.CylinderGeometry(.09, .09, .3, 16), dark, 0, -BALL_R - .72, 0, aim);
        const fireM = new THREE.MeshStandardMaterial({ color: 0x0b1c26, emissive: new THREE.Color(COIL), emissiveIntensity: .1 });
        add(new THREE.TorusGeometry(.095, .02, 8, 20).rotateX(Math.PI / 2), fireM, 0, -BALL_R - .62, 0, aim);
        const ball = add(ballGeo, chrome, 0, 0, z);
        const trail = Array.from({ length: TRAIL }, (_, j) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: MINT, transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(BALL_R * (3.8 - .3 * j)); s.position.z = z; group.add(s); return s; });
        // the cup gives for a quarter second a trip, the plunger for less: too brief for main's stillness
        // sampling (README, static merge), so they are never baked
        for (const part of [cup, spin, aim]) part.traverse(o => { if (o.isMesh) o.userData.noMerge = true; });
        balls.push({ ln, z, cup, spin, aim, push, fireM, ball, trail, edge: makeEdge(.25) });
      }
      return group;
    }

    function update(songTime, P, dt, { started, skipStrikes, onStrike }){
      if (!plan) return;
      const t = started ? songTime : start, { S } = plan;
      for (const b of balls){
        const s = marbleAt(plan, b.ln, t, start);
        b.ball.position.set(s.x, s.y, b.z);
        b.cup.position.set(S.cup.x + s.cup.x, S.cup.y + s.cup.y, b.z);
        b.spin.rotation.x = -2 * Math.PI * S.turns * (s.turn % 1);
        // the sleeve turns from upright to the throw's line as the plunger draws, and stays put until the marble is back on the coil
        const tilt = s.aim ? Math.atan2(s.aim.vx, s.aim.vy) : 0, d = Math.hypot(s.pull.x, s.pull.y);
        const full = s.aim ? 2 * Math.hypot(s.aim.vx, s.aim.vy) * .05 / Math.PI : 1;
        const after = aimAfter(b.ln, s);
        b.aim.rotation.z = -(s.aim ? tilt * (s.until - throwDt(s) < .05 ? 1 : Math.min(1, d / full)) : after);
        b.push.position.y = -d;
        b.fireM.emissiveIntensity = .1 + 2 * Math.min(1, d / .25);
        const v = s.mode === 'fly' ? 1 : 0;
        b.trail.forEach((sp, j) => {
          const tj = t - (j + 1) * TRAIL_DT, on = started && v && tj > start;
          sp.material.opacity = on ? .17 * (1 - (j + 1) / (TRAIL + 1)) : 0;
          if (on){ const p = marbleAt(plan, b.ln, tj, start); sp.position.set(p.x, p.y, b.z); }
        });
        if (started && !s.armed && b.edge.check(s.abs, s.since, skipStrikes)){
          const h = b.ln.hits[s.i], p = S.bars[h.k];
          onStrike?.({ note: plan.notes[h.k], vel: h.v, pos: new THREE.Vector3(p.x, p.y - BALL_R, b.z), color: bars[h.k].color, dur: 0, shake: 0,
            sparks: Math.round(2 + 5 * h.v), light: .7 + .6 * h.v });
        }
      }
      for (const b of bars){
        const s = barAt(b.bar, t, start), hit = s.armed ? 0 : b.bar.vel[s.i] * Math.exp(-s.since * 6);
        b.move.position.y = b.y + s.y;
        b.barM.emissiveIntensity = .03 + 1.1 * hit;
        b.solM.emissiveIntensity = .1 + 2 * Math.min(1, Math.max(0, -s.y) / b.amp);
        b.halo.material.opacity = .4 * hit; b.halo.scale.setScalar(1.6 + 1.4 * hit);
      }
    }
    const throwDt = s => s.aim ? s.aim.dt : 0;
    // after a throw the empty sleeve eases back upright (a pure fn of the time since it let go)
    function aimAfter(ln, s){
      const n = ln.hits.length;
      let inn = null, gone = 0;
      if (s.armed) return 0;                            // (armed and flying: handled below by its own throw)
      const prev = ln.legs[(s.i - 1 + n) % n];
      if (s.mode === 'fly' && ln.legs[s.i].inn && s.until <= ln.legs[s.i].inn.dt){ inn = ln.legs[s.i].inn; gone = inn.dt - s.until; }
      else if (prev.inn){ inn = prev.inn; gone = inn.dt + s.since; }
      if (!inn) return 0;
      const u = Math.max(0, 1 - gone / .5);
      return Math.atan2(inn.vx, inn.vy) * u * u * (3 - 2 * u);
    }
    return { build, update };
  },

  // an original two-part invention: a scale runs down, is answered going up, then the two overlap
  demo: {
    bpm: 116, beats: 32,
    part: (() => {
      const D = ['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'F6', 'G6'], out = [];
      const run = (b, list, v = .7, step = .5) => list.forEach((i, k) => out.push([b + k * step, D[i], k % 4 ? v : Math.min(1, v + .25)]));
      run(0, [11, 10, 9, 8, 7, 6, 5, 4]); run(4, [3, 4, 2, 3, 1, 2, 0]);
      run(8, [0, 2, 4, 5, 4, 7, 6, 4]); run(12, [5, 7, 9, 8, 7, 5, 4]);
      run(16, [11, 9, 10, 8, 9, 7, 8, 6]); run(16, [2, 4, 3, 5], .55, 1);
      run(20, [7, 5, 6, 4, 5, 3, 4, 2]); run(20, [0, 2, 1, 3], .55, 1);
      run(24, [4, 4, 5, 4, 7, 6], .75); run(28, [11, 9, 7, 4], .85); out.push([30, 'C5', 1], [30, 'E5', .8], [30, 'G5', .8], [30, 'C6', .9]);
      return out;
    })(),
  },
};
