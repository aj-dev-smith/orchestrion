import * as THREE from 'three';
import { eventTimes, laneClock, at, makeEdge } from '../clock.js';
import { fitPart, makePlan, headAt, fieldOf, nameOf, dish, normal, PAN_R, DEPTH, FIELD_UP, BALL_R, RAIL_R, CART, LO, HI, PART_LIMITS } from './solve.js';
import { panVoice } from './voice.js';

/* ============================================================
   STEEL PAN — one mirror-bright dished pan hung on cords inside a ring rail. Carriages run round the
   rail, each reaching in over the bowl with a telescoping arm and a quill that carries one marble on
   a magnet. The arm flings the marble outward, it meets the slope of the bowl square on the beat and
   comes straight back, and the quill dips to fetch it. The math is solve.js; this only draws it.
   ============================================================ */
const COLOR = '#ff6fb0', CORAL = new THREE.Color(0xff5a5f), PINK = new THREE.Color(0xff7ac0), AQUA = new THREE.Color(0x4fe6ff), COIL = 0x6fd0ff;
const STRAW = new THREE.Color(0xd9a95c), PLUM = new THREE.Color(0xa86a94), BLUE = new THREE.Color(0x5b7fd6);   // the colours steel takes when a pan is burned
const Y0 = 1.5;                                      // the bowl's bottom (local y); the solve's y 0
const Y_ARM = Y0 + 2.78, Y_RAIL = Y_ARM - .3;        // the arms' axis; the rail's centre line
const S0 = 2.5, STAGE = .95, STAGES = 3;             // the arm: a fixed sleeve [S0, S0+STAGE] and three tubes sliding out of it
const QUILL = 2.35, CUP = .17;                       // the quill's length; the magnet's height
const TRAIL = 6, TRAIL_DT = .022, WAVE = 72;

const hue = (n, out = new THREE.Color()) => { const u = (n - LO) / (HI - LO); return u < .5 ? out.copy(CORAL).lerp(PINK, u * 2) : out.copy(PINK).lerp(AQUA, u * 2 - 1); };
const temper = n => { const u = (n - LO) / (HI - LO); return u < .45 ? STRAW.clone().lerp(PLUM, u / .45) : PLUM.clone().lerp(BLUE, (u - .45) / .55); };

/* a patch of the bowl's own surface: an ellipse about (r, th), from radius k0 to k1 of (a, b), lifted by up(k) */
function patch(f, k0, k1, up, rings, segs = 44){
  const pos = [], idx = [], n = segs + 1;
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= segs; j++){
    const k = k0 + (k1 - k0) * i / rings, q = 2 * Math.PI * j / segs, r = f.r + k * f.b * Math.cos(q), th = f.th + k * f.a * Math.sin(q) / f.r;
    const [nr, ny] = normal(r), u = up(k), R = r + nr * u;
    pos.push(R * Math.sin(th), dish(r) + ny * u, R * Math.cos(th));
    if (i < rings && j < segs){ const a = i * n + j; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; if (N.getY(n * rings >> 1) < 0){ for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}

export default {
  key: 'steelpan',
  label: 'Steel Pan',
  wet: true,
  lookHeight: 2.7,
  camera: { dist: 7.6, up: 5.3 },                    // looking down into the bowl
  color: COLOR,
  stage: { w: 8, d: 8 },
  PART_LIMITS,

  voice: id => panVoice(id),
  voiceIds: part => [...new Set(fitPart(part).events.map(e => e[1]))],

  make({ envMap, glowTex }){
    let M = null, start = -Infinity;
    const col = new THREE.Color();

    function build(part, { rollT, beat, P, start: s0 = -Infinity }){
      const group = new THREE.Group();
      M = null; start = s0;
      const { events, warnings } = fitPart(part), plan = makePlan(eventTimes(events, { rollT, beat }), P);
      if (plan.dropped) warnings.push(`thinned ${plan.dropped} of ${events.length} notes: more than the carriages can reach`);
      for (const w of warnings) console.warn(`[steelpan] ${w}`);
      if (!plan.heads.length) return group;

      const std = o => new THREE.MeshStandardMaterial({ envMap, ...o });
      const mirror = std({ color: 0xa9bccd, metalness: 1, roughness: .17, envMapIntensity: 1.25, side: THREE.DoubleSide });
      const skirt = std({ color: 0x7f95ab, metalness: 1, roughness: .28, envMapIntensity: 1.1, side: THREE.DoubleSide });
      const chrome = std({ color: 0xd8dde8, metalness: 1, roughness: .14 });
      const brass = std({ color: 0xc99a55, metalness: 1, roughness: .24 });
      const dark = std({ color: 0x232733, metalness: .7, roughness: .45 });
      const cord = std({ color: 0xe8dcc8, metalness: 0, roughness: .9 });
      const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
      const V = (r, th, y) => new THREE.Vector3(r * Math.sin(th), y, r * Math.cos(th));
      const rod = (a, b, r, mat) => { const d = b.clone().sub(a), m = add(new THREE.CylinderGeometry(r, r, d.length(), 14), mat, 0, 0, 0);
        m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };

      // ---- the pan: the dish, its rolled rim, the short skirt of the drum it was cut from ----
      const prof = Array.from({ length: 37 }, (_, i) => new THREE.Vector2(Math.max(.001, PAN_R * i / 36), dish(PAN_R * i / 36)));
      add(new THREE.LatheGeometry(prof, 96), mirror, 0, Y0, 0);
      add(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p.x, p.y - .03)), 96), skirt, 0, Y0, 0);
      add(new THREE.TorusGeometry(PAN_R + .02, .055, 12, 120).rotateX(Math.PI / 2), chrome, 0, Y0 + DEPTH, 0);
      add(new THREE.CylinderGeometry(PAN_R + .02, PAN_R + .02, .62, 96, 1, true), skirt, 0, Y0 + DEPTH - .31, 0);
      for (const y of [.2, .62]) add(new THREE.TorusGeometry(PAN_R + .02, .028, 8, 120).rotateX(Math.PI / 2), chrome, 0, Y0 + DEPTH - y, 0);

      // ---- the stand: three posts carry the ring rail; the pan hangs from it on cords ----
      add(new THREE.TorusGeometry(RAIL_R, .075, 12, 140).rotateX(Math.PI / 2), chrome, 0, Y_RAIL, 0);
      add(new THREE.CylinderGeometry(RAIL_R + .1, RAIL_R + .1, .07, 120, 1, true), brass, 0, Y_RAIL - .02, 0).material.side = THREE.DoubleSide;
      add(new THREE.TorusGeometry(RAIL_R, .05, 10, 120).rotateX(Math.PI / 2), dark, 0, .42, 0);
      for (let k = 0; k < 3; k++){
        const th = Math.PI / 3 + k * 2 * Math.PI / 3;
        rod(V(RAIL_R, th, .1), V(RAIL_R, th, Y_RAIL - .05), .085, dark);
        const foot = V(RAIL_R, th, .05); add(new THREE.CylinderGeometry(.24, .3, .1, 28), dark, foot.x, foot.y, foot.z);
        const cap = V(RAIL_R, th, .42); add(new THREE.SphereGeometry(.12, 20, 14), brass, cap.x, cap.y, cap.z);
        for (const s of [-1, 1]) rod(V(RAIL_R - .02, th + s * .02, Y_RAIL - .05), V(PAN_R + .04, th + s * .11, Y0 + DEPTH + .03), .02, cord);
        const eye = V(RAIL_R, th, Y_RAIL - .16); add(new THREE.CylinderGeometry(.12, .12, .14, 24), brass, eye.x, eye.y, eye.z);
      }

      // ---- the fields: every pitch the pan has, played or not ----
      const by = new Map();
      for (const h of plan.heads) for (const x of h.hits) (by.get(x.n) || by.set(x.n, []).get(x.n)).push(x);
      const fields = [], line = std({ color: 0x141821, metalness: .5, roughness: .6 });
      const lift = k => FIELD_UP * Math.min(1, (1 - k) / .1);
      for (let n = LO; n <= HI; n++){
        const f = fieldOf(n), hits = by.get(n), glow = hue(n);
        const m = std({ color: temper(n), metalness: 1, roughness: .2, envMapIntensity: 1.35, emissive: glow.clone(), emissiveIntensity: .03 });
        // concentric rings, denser at the bevelled edge
        const mesh = add(patch(f, .001, 1, lift, 20), m, 0, Y0, 0);
        const edgeM = hits ? new THREE.MeshStandardMaterial({ color: 0x120a10, emissive: glow.clone(), emissiveIntensity: .4 }) : line;
        add(patch(f, 1.0, 1.075, () => .006, 1), edgeM, 0, Y0, 0);
        if (!hits) continue;
        mesh.userData.noMerge = true;
        const s = hits.map(x => ({ s: x.s, v: x.v })).sort((a, b) => a.s - b.s), [nr, ny] = normal(f.r);
        fields.push({ m, edgeM, mesh, L: laneClock(s.map(x => x.s), P), vel: s.map(x => x.v), n: new THREE.Vector3(nr * Math.sin(f.th), ny, nr * Math.cos(f.th)) });
      }

      // ---- the carriages ----
      const sprite = (s, z = 0) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false })); q.scale.setScalar(s); q.renderOrder = z; group.add(q); return q; };
      const tubes = [.085, .069, .054, .04].map(r => new THREE.CylinderGeometry(r, r, STAGE, 18).rotateX(Math.PI / 2));
      const lampGeo = new THREE.TorusGeometry(.15, .024, 8, 26).rotateX(Math.PI / 2);
      const heads = plan.heads.map((h, k) => {
        const turn = new THREE.Group(); group.add(turn);             // local +z = outward along the arm
        // the truck: a body over the rail, two rollers on it, a pinion on the brass rack outside
        add(new THREE.BoxGeometry(2 * CART - .04, .17, .3), dark, 0, Y_RAIL + .24, RAIL_R, turn);
        add(new THREE.BoxGeometry(.3, .2, .42), dark, 0, Y_ARM + .04, RAIL_R - .04, turn);
        const rollers = [-1, 1].map(s => {
          const w = new THREE.Group(); w.position.set(s * .22, Y_RAIL + .175, RAIL_R); turn.add(w);
          add(new THREE.CylinderGeometry(.1, .1, .12, 20).rotateX(Math.PI / 2), chrome, 0, 0, 0, w);
          for (let j = 0; j < 3; j++) add(new THREE.BoxGeometry(.03, .16, .35), brass, 0, 0, 0, w).rotation.z = j * Math.PI / 3;
          return w;
        });
        add(new THREE.CylinderGeometry(.11, .13, .1, 24), brass, 0, Y_ARM + .19, RAIL_R - .04, turn);
        add(tubes[0], chrome, 0, Y_ARM, S0 + STAGE / 2, turn);
        add(new THREE.TorusGeometry(.09, .02, 8, 22), brass, 0, Y_ARM, S0, turn);
        const stages = [1, 2, 3].map(j => { const g = new THREE.Group(); turn.add(g);
          add(tubes[j], j === 2 ? brass : chrome, 0, Y_ARM, STAGE / 2, g); if (j < 3) add(new THREE.TorusGeometry(.075 - .014 * j, .014, 8, 20), dark, 0, Y_ARM, .01, g); return g; });
        // the hand at the arm's end: a block, and the pinion that drives the quill through it
        const hand = new THREE.Group(); turn.add(hand);
        add(new THREE.BoxGeometry(.17, .24, .19), dark, 0, Y_ARM, 0, hand);
        const pinion = new THREE.Group(); pinion.position.set(.1, Y_ARM, 0); hand.add(pinion);
        add(new THREE.CylinderGeometry(.095, .095, .05, 18).rotateZ(Math.PI / 2), brass, 0, 0, 0, pinion);
        add(new THREE.BoxGeometry(.06, .15, .03), dark, .005, 0, 0, pinion);
        const quill = new THREE.Group(); hand.add(quill);           // origin = the seat (a held marble's centre)
        const yCup = BALL_R + CUP / 2;
        add(new THREE.CylinderGeometry(.034, .034, QUILL, 14), chrome, 0, BALL_R + CUP + QUILL / 2, 0, quill);
        add(new THREE.SphereGeometry(.055, 16, 12), brass, 0, BALL_R + CUP + QUILL, 0, quill);
        add(new THREE.CylinderGeometry(.075, .15, .1, 24), brass, 0, BALL_R + CUP + .05, 0, quill);
        add(new THREE.CylinderGeometry(.15, .13, CUP, 26), dark, 0, yCup, 0, quill);
        const coilM = new THREE.MeshStandardMaterial({ color: 0x0b1c26, emissive: new THREE.Color(COIL), emissiveIntensity: .1 });
        add(lampGeo, coilM, 0, yCup, 0, quill);
        const ballM = std({ color: 0xeef2f8, metalness: 1, roughness: .06, envMapIntensity: 1.4, emissive: new THREE.Color(0xffffff), emissiveIntensity: .03 });
        const ball = add(new THREE.SphereGeometry(BALL_R, 30, 22), ballM, 0, 0, 0);
        // the wave a strike sends through the steel: a ring lying on the bowl
        const g = new THREE.BufferGeometry(), idx = [];
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((WAVE + 1) * 6), 3));
        for (let j = 0; j < WAVE; j++){ const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        g.setIndex(idx);
        const waveM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        const wave = add(g, waveM, 0, Y0, 0); wave.frustumCulled = false;
        // main bakes each rigid piece of a carriage into one draw; a carriage that hardly plays may only
        // move while main isn't looking, so it stays loose
        ball.userData.noMerge = true;
        if (h.hits.length < 3) turn.traverse(c => { c.userData.noMerge = true; });
        return { k, turn, rollers, stages, hand, quill, pinion, coilM, ball, ballM, wave, waveM, halo: sprite(1.6, 2), trail: Array.from({ length: TRAIL }, (_, j) => sprite(BALL_R * (3.8 - .4 * j), 1)), edge: makeEdge(.25) };
      });
      M = { plan, fields, heads };
      return group;
    }

    /* the wave ring about field f, `x` seconds after the strike */
    function layWave(attr, hit, x){
      const f = fieldOf(hit.n), cx = f.r * Math.sin(hit.th), cz = f.r * Math.cos(hit.th), R = .25 + 2.3 * x, w = .035 + .05 * x, a = attr.array;
      for (let j = 0; j <= WAVE; j++){
        const q = 2 * Math.PI * j / WAVE, s = Math.sin(q), c = Math.cos(q);
        for (let e = 0; e < 2; e++){
          let X = cx + s * (R + e * w), Z = cz + c * (R + e * w); const r = Math.hypot(X, Z), lim = PAN_R - .03;
          if (r > lim){ X *= lim / r; Z *= lim / r; }                 // it stops at the rim
          const i = (j * 2 + e) * 3; a[i] = X; a[i + 1] = dish(Math.min(r, lim)) + FIELD_UP + .012; a[i + 2] = Z;
        }
      }
      attr.needsUpdate = true;
    }

    function update(songTime, P, dt, { started, skipStrikes, onStrike }){
      if (!M) return;
      const t = started ? songTime : start;
      for (const f of M.fields){
        const c = at(f.L, t, start), v = c.armed ? 0 : f.vel[c.i], hit = c.armed ? 0 : v * Math.exp(-c.since * 6), ring = c.armed ? 0 : v * Math.exp(-c.since * 1.9);
        const soon = Math.exp(-Math.max(0, c.until) * 7);              // the field warms as its marble comes
        f.m.emissiveIntensity = .03 + .16 * soon * (c.until < .5 ? 1 - c.until * 2 : 0) + .35 * ring + .5 * hit;
        f.edgeM.emissiveIntensity = .4 + 1.1 * ring + 1.8 * hit;
        // the dome gives under the blow and rings: exactly flat at the strike
        f.mesh.position.copy(f.n).multiplyScalar(c.armed ? 0 : -.022 * v * Math.sin(c.since * 46) * Math.exp(-c.since * 7)); f.mesh.position.y += Y0;
      }
      for (const h of M.heads){
        const s = headAt(M.plan, h.k, t, start), note = (s.hit || s.next)?.n ?? LO, sin = Math.sin(s.th), cos = Math.cos(s.th), ext = S0 - s.r;
        h.turn.rotation.y = s.th;
        h.rollers.forEach(w => { w.rotation.z = -s.th * RAIL_R / .1; });
        h.stages.forEach((g, j) => { g.position.z = S0 - ext * (j + 1) / STAGES; });
        h.hand.position.z = s.r; h.quill.position.y = Y0 + s.y; h.pinion.rotation.x = s.y / .095;
        h.ball.position.set(s.ball.r * sin, Y0 + s.ball.y, s.ball.r * cos);
        // the coil: lit while it holds, brighter while the quill hauls the marble up
        const lift = s.held ? Math.max(0, (s.y - headAt(M.plan, h.k, t - .02, start).y) / .02) : 0;
        h.coilM.emissiveIntensity = s.held ? .9 + .32 * Math.min(5, lift) : .06;
        const x = s.since, v = s.armed ? 0 : s.hit.v, hit = v * Math.exp(-x * 8);
        hue(note, col);
        h.ballM.emissiveIntensity = .03 + .7 * hit; h.ballM.emissive.copy(col);
        h.halo.material.color.copy(col); h.halo.material.opacity = s.armed ? 0 : .5 * hit; h.halo.scale.setScalar(1 + 1.4 * v * Math.min(1, x * 5 + .4) || 1);
        const on = !s.armed && x < .75;
        h.waveM.opacity = on ? .5 * v * (1 - x / .75) ** 2 : 0; h.wave.visible = on; h.waveM.color.copy(col);
        if (!s.armed){
          const f = fieldOf(s.hit.n);
          h.halo.position.set(f.r * Math.sin(s.hit.th), Y0 + dish(f.r) + .14, f.r * Math.cos(s.hit.th));
          if (on) layWave(h.wave.geometry.attributes.position, s.hit, x);
        }
        hue(s.until < .6 && s.next ? s.next.n : note, col);
        h.trail.forEach((q, j) => {
          const tj = t - (j + 1) * TRAIL_DT, p = started && tj > start ? headAt(M.plan, h.k, tj, start) : null, show = p && !p.held;
          q.material.opacity = show ? .3 * (1 - j / TRAIL) : 0;
          if (show){ q.position.set(p.ball.r * Math.sin(p.th), Y0 + p.ball.y, p.ball.r * Math.cos(p.th)); q.material.color.copy(col); }
        });
        if (started && !s.armed && h.edge.check(s.abs, s.since, skipStrikes)){
          const f = fieldOf(s.hit.n), c = hue(s.hit.n);
          onStrike?.({ note: nameOf(s.hit.n), vel: v, pos: new THREE.Vector3(f.r * Math.sin(s.hit.th), Y0 + dish(f.r) + FIELD_UP, f.r * Math.cos(s.hit.th)),
            color: c.getHex(), dur: 0, shake: s.hit.n < 65 ? .015 * v : 0, sparks: Math.round(2 + 5 * v), light: .8 + .6 * v });
        }
      }
    }
    return { build, update };
  },

  // an original calypso: a tune over its bass notes, a run up all round the pan, an open chord
  demo: {
    bpm: 108, beats: 32,
    part: [
      [0, 'C4', .95], [0, 'E5', .8], [.75, 'G5', .7], [1.5, 'E5', .6], [2, 'G4', .6], [2.5, 'C5', .7], [3.25, 'D5', .6],
      [4, 'F4', .95], [4, 'A5', .85], [4.75, 'G5', .65], [5.5, 'F5', .6], [6, 'C5', .6], [6.5, 'A4', .7], [7.25, 'C5', .6],
      [8, 'G4', .95], [8, 'B5', .85], [8.75, 'A5', .65], [9.5, 'G5', .6], [10, 'D5', .6], [10.5, 'B4', .7], [11.25, 'D5', .6],
      [12, 'C4', .95], [12, 'C6', 1], [13, 'G5', .65], [13.5, 'E5', .6], [14, 'C5', .75], [14.5, 'G4', .6], [15, 'E5', .7], [15.5, 'B4', .6],
      [16, 'A4', .95], [16, 'E5', .85], [16.75, 'C6', .75], [17.5, 'A5', .6], [18, 'E5', .6], [18.5, 'C5', .65], [19.25, 'A4', .55],
      [20, 'F4', .95], [20, 'D6', .9], [20.75, 'C6', .7], [21.5, 'A5', .6], [22, 'F5', .65], [22.5, 'D5', .6], [23.25, 'A4', .55],
      [24, 'C4', .8], [24.5, 'D4', .6], [25, 'E4', .65], [25.5, 'G4', .65], [26, 'A4', .7], [26.5, 'C5', .75], [27, 'D5', .8], [27.5, 'E5', .85],
      [28, 'G5', .95], [28.75, 'D5', .6], [29.25, 'B4', .6], [30, 'C4', 1], [30, 'E5', .75], [30, 'C6', .9]
    ],
  },
};
