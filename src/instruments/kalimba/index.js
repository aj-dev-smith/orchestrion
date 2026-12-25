import * as THREE from 'three';
import { eventTimes, lanesByNote, makeEdge } from '../clock.js';
import { noteNum } from '../../engine.js';
import { fitPart, makeLane, laneAt, places, tineLen, BALL_R, APEX, D_MAX, LO, HI } from './solve.js';
import { tineVoice } from './voice.js';

/* ============================================================
   KALIMBA — a thumb piano the size of a cart. Spring-steel tines fan out over a wooden sound box,
   the longest in the middle. A marble sits in the spoon at each tine's tip; the tine is bent down
   and latched, and on the beat it flings its marble up and sings. The marble's own fall cocks the
   tine for the next note. The math is solve.js; this only draws it.
   ============================================================ */
const COLOR = '#ffd27a', AMBER = new THREE.Color(0xff9a3a), HONEY = new THREE.Color(0xffe7a8), COIL = 0x6fd0ff;
const SP = .62;                        // tine spacing across the box
const Y = 2.55;                        // the tines' rest line
const Z_BRIDGE = -1.45;                // where every tine is clamped; they run toward the audience (+z)
const BOX_T = 1.1, BOX_TOP = Y - .62;  // the sound box
const TINE_T = .05, TINE_W = .26, TAIL = .75;
const TRAIL = 6, TRAIL_DT = .026;

export default {
  key: 'kalimba',
  label: 'Kalimba',
  wet: true,
  lookHeight: 2.9,
  camera: { dist: 9.4, up: 4 },
  color: COLOR,
  stage: { w: 10, d: 6 },

  voice: id => tineVoice(id),
  voiceIds: part => [...new Set(fitPart(part).events.map(e => e[1]))],

  make({ envMap, glowTex }){
    let lanes = [], start = -Infinity, holeM = null;

    function build(part, { rollT, beat, P, start: s0 = -Infinity }){
      const group = new THREE.Group();
      lanes = []; start = s0; holeM = null;
      const { events, warnings } = fitPart(part);
      const byNote = lanesByNote(eventTimes(events, { rollT, beat }));
      const notes = Object.keys(byNote).sort((a, b) => noteNum(a) - noteNum(b));
      const n = notes.length;
      if (!n){ for (const w of warnings) console.warn(`[kalimba] ${w}`); return group; }

      const std = o => new THREE.MeshStandardMaterial({ envMap, ...o });
      const wood = std({ color: 0x7a3f1c, metalness: .08, roughness: .42, envMapIntensity: .9 });
      const edge = std({ color: 0x3a1a0b, metalness: .1, roughness: .5 });
      const chrome = std({ color: 0xd8dde8, metalness: 1, roughness: .14 });
      const brass = std({ color: 0xc99a55, metalness: 1, roughness: .24 });
      const dark = std({ color: 0x232733, metalness: .7, roughness: .45 });
      const felt = std({ color: 0x8a1f2b, metalness: 0, roughness: .95 });
      const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
      const box = (w, h, d, mat, x, y, z, parent) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);

      // ---- the sound box: a rounded slab with a lit sound hole, on four turned feet ----
      const W = Math.max(4.6, n * SP + 1.1), Lmax = tineLen(notes[0]);
      const zBack = Z_BRIDGE - 1.35, zFront = Z_BRIDGE + Math.max(2.6, Lmax) + .75, D = zFront - zBack, zMid = (zBack + zFront) / 2;
      const slab = (inset, depth) => { const s = new THREE.Shape(), w = W / 2 - inset, d = D / 2 - inset, r = .55;
        s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d);
        s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d);
        return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3, curveSegments: 10 }).rotateX(Math.PI / 2); };
      add(slab(0, BOX_T), wood, 0, BOX_TOP - .06, zMid);
      for (const y of [BOX_TOP - .24, BOX_TOP - BOX_T + .06]) add(slab(-.05, .05), brass, 0, y, zMid);
      holeM = new THREE.MeshStandardMaterial({ color: 0x140a04, emissive: AMBER.clone(), emissiveIntensity: .4 });
      add(new THREE.CircleGeometry(.34, 40), holeM, 0, BOX_TOP - .64, zFront + .075);
      add(new THREE.TorusGeometry(.37, .04, 10, 48), brass, 0, BOX_TOP - .64, zFront + .08);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(.2, .12, BOX_TOP - BOX_T - .12, 18), edge,
        sx * (W / 2 - .65), (BOX_TOP - BOX_T - .12) / 2, zMid + sz * (D / 2 - .65));

      // ---- the bridge: two chrome bars over the tines, one wooden saddle under them, a tail block ----
      const BW = n * SP + .5;
      box(BW, Y - TINE_T / 2 - BOX_TOP, .22, edge, 0, (Y - TINE_T / 2 + BOX_TOP) / 2, Z_BRIDGE);
      add(new THREE.CylinderGeometry(.07, .07, BW, 14).rotateZ(Math.PI / 2), chrome, 0, Y + TINE_T / 2 + .07, Z_BRIDGE - .02);
      box(BW, .14, .3, dark, 0, Y + .02 + TINE_T, Z_BRIDGE - .55);
      box(BW, Y - BOX_TOP - .06, .2, edge, 0, (Y + BOX_TOP - .06) / 2, Z_BRIDGE - .62);
      for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(.08, .08, .3, 14), brass, sx * (BW / 2 - .1), Y + .12, Z_BRIDGE - .55);

      const at0 = places(n);
      const ballGeo = new THREE.SphereGeometry(BALL_R, 28, 20);
      const spoonGeo = new THREE.TorusGeometry(BALL_R * .72, .035, 8, 26).rotateX(Math.PI / 2);
      const canGeo = new THREE.CylinderGeometry(.1, .12, .3, 16);
      const coilGeo = new THREE.TorusGeometry(.115, .022, 8, 22).rotateX(Math.PI / 2);
      const sprite = (color, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(s); group.add(m); return m; };
      let thinned = 0;

      notes.forEach((note, k) => {
        const ev = byNote[note], x = at0[k] * SP, len = tineLen(note), z = Z_BRIDGE + len;
        const lane = makeLane(ev.map(e => e.t), ev.map(e => e.vel), P); thinned += lane.thinned;
        const glow = AMBER.clone().lerp(HONEY, (noteNum(note) - LO) / (HI - LO));
        const tineM = std({ color: 0xb9c0cf, metalness: 1, roughness: .2, envMapIntensity: 1.3, emissive: glow.clone(), emissiveIntensity: .04 });
        box(TINE_W * .8, TINE_T, TAIL, chrome, x, Y, Z_BRIDGE - TAIL / 2);           // the tail, clamped and still
        // the free tine bends as a cantilever: three segments, each carrying the next, share the bend
        const seg = [], sl = len / 3;
        let parent = group;
        for (let j = 0; j < 3; j++){
          const p = new THREE.Group(); p.position.set(j ? 0 : x, j ? 0 : Y, j ? sl : Z_BRIDGE); parent.add(p);
          box(TINE_W * (1 + .12 * j), TINE_T, sl + .02, tineM, 0, 0, sl / 2, p);
          seg.push(p); parent = p;
        }
        // the spoon: a small ring the marble sits in, always level under the marble
        const spoon = new THREE.Group(); spoon.position.set(x, Y, z); group.add(spoon);
        add(new THREE.CylinderGeometry(BALL_R * .95, BALL_R * .8, TINE_T, 24), tineM, 0, 0, 0, spoon);
        add(spoonGeo, brass, 0, TINE_T / 2 + .01, 0, spoon);
        // the latch in front of the spoon: a post, a solenoid, and a felt-lined hook that swings over the lip
        const zl = z + BALL_R + .2;
        add(canGeo, dark, x, BOX_TOP + .15, zl);
        const coilM = new THREE.MeshStandardMaterial({ color: 0x0b1c26, emissive: new THREE.Color(COIL), emissiveIntensity: .1 });
        add(coilGeo, coilM, x, BOX_TOP + .25, zl);
        const hook = new THREE.Group(); hook.position.set(x, BOX_TOP + .3, zl); group.add(hook);
        const latch = new THREE.Group(); hook.add(latch);
        // (its height follows the winch: the hook grips the lip wherever the tine is wound to)
        const post = box(.05, .5, .05, chrome, 0, 0, 0, latch), tooth = box(.13, .045, .17, felt, 0, 0, -.07, latch);

        const ball = add(ballGeo, chrome, x, Y, z), halo = sprite(glow, 1.4); halo.position.set(x, Y + .15, z);
        const trail = Array.from({ length: TRAIL }, (_, j) => { const s = sprite(glow, BALL_R * (3.8 - .35 * j)); s.position.set(x, Y, z); return s; });
        lanes.push({ note, lane, len, seg, spoon, latch, post, tooth, coilM, tineM, ball, halo, trail, color: glow.getHex(),
                     contact: new THREE.Vector3(x, Y + TINE_T / 2, z), edge: makeEdge(.25) });
      });
      if (thinned) warnings.push(`thinned ${thinned} repeat${thinned > 1 ? 's' : ''} too fast for one tine`);
      for (const w of warnings) console.warn(`[kalimba] ${w}`);
      return group;
    }

    function update(songTime, P, dt, { started, skipStrikes, onStrike }){
      const t = started ? songTime : start;
      let hole = 0;
      for (const ln of lanes){
        const s = laneAt(ln.lane, t, start), vel = s.armed ? 0 : ln.lane.vel[s.i];
        if (started && !s.armed && ln.edge.check(s.abs, s.since, skipStrikes))
          onStrike?.({ note: ln.note, vel, pos: ln.contact.clone(), color: ln.color, dur: 0, shake: 0, sparks: Math.round(2 + 4 * vel), light: .7 + .5 * vel });
        // the bend: angles a, 2a, 3a from the clamp (steeper toward the tip); tip drop = Σ (L/3)·sin(…)
        const a = Math.asin(Math.max(-.9, Math.min(.9, -s.tine / ln.len))) * .5;
        ln.seg[0].rotation.x = a; ln.seg[1].rotation.x = a; ln.seg[2].rotation.x = a;
        ln.spoon.position.y = Y + s.tine; ln.spoon.rotation.x = 0;
        ln.ball.position.y = Y + TINE_T / 2 + BALL_R + s.ball;
        // the latch: shut, its felt tooth sits on the spoon's lip; open, it tips away toward the audience
        const yLip = (Y + Math.min(0, s.tine) + TINE_T / 2 + .03) - (BOX_TOP + .3);
        ln.post.scale.y = Math.max(.1, yLip) / .5; ln.post.position.y = yLip / 2; ln.tooth.position.y = yLip;
        ln.latch.rotation.x = .75 * (1 - s.latch);
        ln.coilM.emissiveIntensity = .1 + 1.5 * s.latch * (.35 + .65 * s.load);
        const hit = s.armed ? 0 : vel * Math.exp(-s.since * 6), ring = s.armed ? 0 : vel * Math.exp(-s.since * 2);
        hole += ring;
        ln.tineM.emissiveIntensity = .04 + 1.5 * hit + .25 * ring;
        ln.halo.material.opacity = .5 * hit; ln.halo.scale.setScalar(1 + 1.2 * hit);
        const v = s.mode === 'air' ? Math.min(1, Math.abs(s.vy) / 4) : 0;
        ln.trail.forEach((sp, j) => {
          const tj = t - (j + 1) * TRAIL_DT, on = started && tj > start && v > .05;
          sp.material.opacity = on ? .2 * v * (1 - (j + 1) / (TRAIL + 1)) : 0;
          if (on) sp.position.y = Y + BALL_R + laneAt(ln.lane, tj, start).ball;
        });
      }
      if (holeM) holeM.emissiveIntensity = .3 + .55 * Math.min(1.6, hole);
    }
    return { build, update };
  },

  // an original piece in the mbira's rolling triplet feel: two interlocking hands over a low ostinato
  demo: {
    bpm: 112, beats: 24,
    part: (() => {
      const low = ['G3', 'D4', 'B3', 'G3', 'D4', 'C4', 'E4', 'C4', 'G3', 'D4', 'A3', 'D4'];
      const top = ['B4', 'D5', 'G5', 'D5', 'B4', 'E5', 'G5', 'E5', 'C5', 'A4', 'D5', 'F#5'];
      const out = [];
      for (let k = 0; k < 24; k++){
        out.push([k, low[(k >> 1) % 12], k % 4 ? .55 : .9]);
        if (k >= 6) out.push([k + 1 / 3, top[(k * 2) % 12], .6], [k + 2 / 3, top[(k * 2 + 1) % 12], k % 2 ? .75 : .5]);
      }
      return out.map(([b, n, v]) => [Math.round(b * 1e6) / 1e6, n, v]);
    })(),
  },
};
