import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { eventTimes, makeEdge, smooth } from '../clock.js';
import { fitPart, makeHarp, fingerAt, stringAt, bendAt, place, radiusOf, PART_LIMITS, RC, RAIL_R, CAR_W, STOP_W, railOf, R_BALL, FINGER, HINGE_N, HINGE_Y, phiFor, R, riseAt } from './solve.js';
import { harpVoice } from './voice.js';

/* ============================================================
   HARP COLUMN — a fluted ivory column with a harp wrapped round it: the strings stand in an arc between a
   lacquered soundbox that climbs from the basses to the trebles and a gilt neck that comes down to meet it.
   Inside the strings, on curved rails held off the column, ride the carriages, each with one hinged finger
   and a pearl marble at its tip. It reaches out beside a string, draws it aside and lets it roll off the
   marble on the beat, then curls back behind the strings to go to the next. C strings are red and F strings
   blue, as on a concert harp. The math is solve.js; this only draws it.
   ============================================================ */
const COLOR = '#ff9ec4', ROSE = new THREE.Color(0xff8fbe), COIL = 0x6fd0ff;
const LOOK = {                                       // [the string's gut, its light]: a pure fn of the note's letter
  C: [0xc4182f, 0xff4a5c], F: [0x2440c8, 0x5f86ff], other: [0xf1e8d4, 0xffd9b0],
};
const lookOf = note => note.includes('#') ? LOOK.other : LOOK[note[0]] || LOOK.other;
const AXIS_Z = -1.3;                                 // the column stands this far behind the station's middle
const BASE = .5;                                     // the plinth's top
const ROWS = 30, SIDES = 6;                          // a string's mesh

/** a smooth curve through (xs, ys) that never overshoots (monotone cubic), flat beyond its ends */
function through(xs, ys){
  const n = xs.length, s = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const m = xs.map((_, i) => i && i < n - 1 ? (s[i - 1] * s[i] > 0 ? 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]) : 0) : s[i ? n - 2 : 0] || 0);
  return x => {
    if (n < 2 || x <= xs[0]) return ys[0] + (n < 2 ? 0 : m[0] * (x - xs[0]));
    if (x >= xs[n - 1]) return ys[n - 1] + m[n - 1] * (x - xs[n - 1]);
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return ys[i] * (2 * u3 - 3 * u2 + 1) + m[i] * h * (u3 - 2 * u2 + u) + ys[i + 1] * (3 * u2 - 2 * u3) + m[i + 1] * h * (u3 - u2);
  };
}
/** a bent bar: a box section [r0, r1] × [lo(x), hi(x)] swept round the column from arc x0 to x1 */
function bar(x0, x1, r0, r1, lo, hi, step = .12){
  const n = Math.max(2, Math.ceil((x1 - x0) / step)), pos = [];
  const ring = i => { const x = x0 + (x1 - x0) * i / n, a = x / RC, s = Math.sin(a), c = Math.cos(a), l = lo(x), h = hi(x);
    return [[r1 * s, l, r1 * c], [r1 * s, h, r1 * c], [r0 * s, h, r0 * c], [r0 * s, l, r0 * c]]; };
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  let p = ring(0);
  quad(p[0], p[1], p[2], p[3]);
  for (let i = 1; i <= n; i++){ const q = ring(i); for (let k = 0; k < 4; k++){ const j = (k + 1) % 4; quad(p[k], q[k], q[j], p[j]); } p = q; }
  quad(p[3], p[2], p[1], p[0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  g.computeVertexNormals();
  return g;
}
/** the envelope of a swinging string: a unit spindle, bright along its middle */
function spindle(){
  const pos = [], col = [], idx = [], n = 24;
  for (let i = 0; i <= n; i++){ const u = i / n, w = Math.sin(Math.PI * u); pos.push(-w, u, 0, 0, u, 0, w, u, 0); col.push(.12, .12, .12, 1, 1, 1, .12, .12, .12);
    if (i < n){ const a = i * 3; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

export default {
  key: 'harpcolumn',
  label: 'Harp Column',
  wet: true,
  lookHeight: 4,
  camera: { dist: 12.5, up: 1.6, x: 2.5 },
  color: COLOR,
  stage: { w: 7.4, d: 5 },
  PART_LIMITS,

  voice: id => harpVoice(id),
  voiceIds: part => [...new Set(fitPart(part).events.map(e => e[1]))],

  make({ envMap, glowTex }){
    let H = null, fingers = [], strings = [], start = -Infinity;

    function build(part, { rollT, beat, P, start: s0 = -Infinity }){
      const group = new THREE.Group();
      H = null; fingers = []; strings = []; start = s0;
      const { events, warnings } = fitPart(part);
      const harp = makeHarp(eventTimes(events, { rollT, beat }), P);
      if (harp.thinned) warnings.push(`thinned ${harp.thinned} note${harp.thinned > 1 ? 's' : ''} no free finger could reach`);
      for (const w of warnings) console.warn(`[harpcolumn] ${w}`);
      if (!harp.strings.length) return group;
      H = harp;

      const std = o => new THREE.MeshStandardMaterial({ envMap, ...o });
      const ivory = std({ color: 0xe9dfcc, metalness: 0, roughness: .5, envMapIntensity: .7 });
      const gilt = std({ color: 0xd6a55a, metalness: 1, roughness: .22, envMapIntensity: 1.2 });
      const satin = std({ color: 0xc08a48, metalness: .75, roughness: .5 });
      const lacquer = std({ color: 0x24408c, metalness: .3, roughness: .2, envMapIntensity: 1.6, emissive: new THREE.Color(0x0a1230), emissiveIntensity: .8 });
      const dark = std({ color: 0x232733, metalness: .7, roughness: .45 });
      const chrome = std({ color: 0xd8dde8, metalness: 1, roughness: .14 });
      const line = std({ color: 0x2a0f1c, emissive: ROSE.clone(), emissiveIntensity: .7 });
      const axis = new THREE.Group(); axis.position.z = AXIS_Z; group.add(axis);
      const add = (geo, mat, x = 0, y = 0, z = 0, parent = axis) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
      const live = m => { m.userData.noMerge = true; return m; };
      const spin = (x, parent = axis) => { const g = new THREE.Group(); g.rotation.y = x / RC; parent.add(g); return g; };   // its +z points out through arc place x

      const { xs, strings: ss } = harp, N = ss.length;
      const foot = through(xs, ss.map(s => s.foot)), top = through(xs, ss.map(s => s.top));
      const X = Math.max(1, xs[N - 1] + .34);                       // the soundbox's half-length along the arc
      const yTop = ss[0].top + .55;                                 // the column's height

      // ---- the plinth: two fan-shaped steps, a line of light between them ----
      const fan = (r, back, h, y, mat) => {
        const a = X / RC + .05, s = new THREE.Shape();
        s.absarc(0, 0, r, Math.PI / 2 - a, Math.PI / 2 + a, false);
        s.absarc(0, 0, back, Math.PI / 2 + Math.max(a, 1.9), Math.PI * 2.5 - Math.max(a, 1.9), false);
        add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 }).rotateX(Math.PI / 2), mat, 0, y, 0);
      };
      fan(3.62, 1.12, .24, .24, dark); fan(3.55, 1.05, .04, .28, line); fan(3.5, 1, BASE - .28, BASE, lacquer);

      // ---- the soundbox: a curved chest whose lid climbs with the strings' feet ----
      const flat = y => () => y;
      add(bar(-X + .06, X - .06, 2.92, 3.3, flat(BASE), x => foot(x) - .1), lacquer);
      add(bar(-X, X, 2.84, 3.38, x => foot(x) - .1, x => foot(x)), satin);
      add(bar(-X, X, 2.86, 3.36, flat(BASE), flat(BASE + .08)), gilt);

      // ---- the column: twenty flutes between gilt mouldings ----
      const fl = new THREE.Shape(), n = 160;
      for (let i = 0; i <= n; i++){ const a = i / n * 2 * Math.PI, r = .5 - .06 * Math.sqrt(Math.abs(Math.sin(a * 10))); fl[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); }
      add(new THREE.ExtrudeGeometry(fl, { depth: yTop - .95 - BASE, bevelEnabled: false }).rotateX(Math.PI / 2), ivory, 0, yTop - .55, 0);
      const turned = (pts, y) => add(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 40), gilt, 0, y, 0);
      turned([[.001, 0], [.8, 0], [.8, .12], [.68, .16], [.74, .24], [.62, .32], [.56, .4], [.001, .4]], BASE);
      turned([[.001, 0], [.5, 0], [.58, .05], [.5, .1], [.54, .2], [.7, .38], [.84, .46], [.84, .56], [.001, .56]], yTop - .56);
      turned([[.001, 0], [.34, 0], [.2, .12], [.3, .3], [.26, .46], [.1, .62], [.001, .78]], yTop);

      // ---- the neck, and the arms that hold it off the capital ----
      const neck = []; for (let i = 0; i <= 60; i++){ const x = -X + 2 * X * i / 60; neck.push(new THREE.Vector3(...place(x, 0, top(x) + .06))); }
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(neck), 90, .095, 12), gilt);
      for (const e of [neck[0], neck.at(-1)]) add(new THREE.SphereGeometry(.17, 24, 18), gilt, e.x, e.y, e.z);
      for (const x of [-X, 0, X]){
        const [ex, ey, ez] = place(x, 0, top(x) + .06), a = x / RC, y0 = yTop - .06;
        add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(.7 * Math.sin(a), y0, .7 * Math.cos(a)),
          new THREE.Vector3(2.7 * Math.sin(a), y0 + .25, 2.7 * Math.cos(a)), new THREE.Vector3(ex, ey, ez)), 30, .055, 10), gilt);
      }

      const sprite = (color, s, parent) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(s); parent.add(m); return m; };

      // ---- the strings: gut, a ferrule in the lid, a pin through the neck, an inlay down the soundbox that lights with it ----
      const veil = spindle();
      ss.forEach(st => {
        const [gut, light] = lookOf(st.note), r = radiusOf(st.note), g = spin(st.x), len = st.top - st.foot;
        const mat = std({ color: gut, metalness: 0, roughness: .4, emissive: new THREE.Color(light), emissiveIntensity: .1 });
        const geo = new THREE.CylinderGeometry(r, r, 1, SIDES, ROWS, true), ref = geo.attributes.position.array.slice();
        const mesh = live(add(geo, mat, 0, 0, 0, g)); mesh.frustumCulled = false;
        add(new THREE.CylinderGeometry(r + .02, r + .045, .07, 12), chrome, 0, st.foot + .035, RC, g);
        add(new THREE.CylinderGeometry(.03, .03, .36, 10).rotateX(Math.PI / 2), chrome, 0, st.top + .06, RC, g);
        const inM = std({ color: 0x3a2a18, metalness: .5, roughness: .4, emissive: new THREE.Color(light), emissiveIntensity: .1 });
        const lo = BASE + .16, hi = st.foot - .18;
        add(new THREE.BoxGeometry(.045, hi - lo, .03), inM, 0, (hi + lo) / 2, 3.305, g);
        const env = live(add(veil, new THREE.MeshBasicMaterial({ color: light, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
          depthWrite: false, side: THREE.DoubleSide }), 0, st.foot, RC, g)); env.scale.set(.001, len, 1);
        const halo = sprite(light, .9, g); halo.position.set(0, harp.groups[st.g].y + riseAt(phiFor(R)), RC + .03);
        const S = { st, G: harp.groups[st.g], mesh, ref, mat, inM, env, halo, r, moved: true };
        bend(S, null); strings.push(S);
      });

      // ---- the fingers: per group a rail held off the column, a carriage with its motor, and the finger ----
      harp.groups.forEach(G => {
        const y = G.y - HINGE_Y, [x0, x1] = railOf(xs, G), rh = RC - HINGE_N;
        add(bar(x0, x1, RAIL_R - .05, RAIL_R + .05, flat(y - .13), flat(y - .03), .08), chrome);
        for (const x of [x0, x1]) add(new THREE.BoxGeometry(STOP_W, .2, .2), dark, 0, y - .08, RAIL_R, spin(x));
        const arms = x1 - x0 > 1.6 ? [x0 + .3, x1 - .3] : [(x0 + x1) / 2];
        for (const x of arms){
          const g = spin(x);
          add(new THREE.CylinderGeometry(.035, .05, RAIL_R - .5, 12).rotateX(Math.PI / 2), gilt, 0, y - .08, (RAIL_R + .38) / 2, g);
          add(new THREE.SphereGeometry(.09, 16, 12), gilt, 0, y - .08, .5, g);
        }
        // (each moving body is one mesh per material, merged here: main's sampled merge could take a finger with
        // one pluck a loop for a still part, so its meshes stay noMerge)
        const car = spin(0), fin = new THREE.Group(); fin.position.set(0, y, rh); car.add(fin);
        const box = (w, h, d, px, py, pz) => new THREE.BoxGeometry(w, h, d).translate(px, py, pz);
        const rod = (ra, rb, h, n) => new THREE.CylinderGeometry(ra, rb, h, n);
        const body = (parent, mat, ...geos) => { live(add(mergeGeometries(geos), mat, 0, 0, 0, parent)); geos.forEach(g => g.dispose()); };
        body(car, dark, box(CAR_W, .1, .2, 0, y - .08, RAIL_R + .165), box(CAR_W, .04, .3, 0, y - .01, RAIL_R + .08));   // the saddle: in front of the rail, and over it
        body(car, gilt, box(.045, .17, .13, -.105, y - .02, rh), box(.045, .17, .13, .105, y - .02, rh),                 // the hinge's cheeks
          rod(.085, .085, .17, 20).translate(0, y + .1, RAIL_R - .02));                                                  // the motor
        body(car, chrome, rod(.028, .028, .27, 10).rotateZ(Math.PI / 2).translate(0, y, rh));
        const motorM = new THREE.MeshStandardMaterial({ color: 0x0b1c26, emissive: new THREE.Color(COIL), emissiveIntensity: .1 });
        body(car, motorM, new THREE.TorusGeometry(.088, .016, 8, 24).rotateX(Math.PI / 2).translate(0, y + .15, RAIL_R - .02));
        const shaft = FINGER - R_BALL * .8;
        body(fin, gilt, new THREE.SphereGeometry(.07, 18, 14), rod(.045, .03, .07, 14).rotateX(Math.PI / 2).translate(0, 0, FINGER - R_BALL - .01));
        body(fin, chrome, rod(.02, .042, shaft, 12).rotateX(Math.PI / 2).translate(0, 0, shaft / 2));
        const ballM = std({ color: 0xfff1f4, metalness: .25, roughness: .12, envMapIntensity: 1.2, emissive: ROSE.clone(), emissiveIntensity: .25 });
        live(add(new THREE.SphereGeometry(R_BALL, 28, 20), ballM, 0, 0, FINGER, fin));                                   // (a sphere of its own: VR never skips a ball)
        const halo = sprite(ROSE, .7, fin); halo.position.z = FINGER;
        fingers.push({ G, car, fin, motorM, ballM, halo, edge: makeEdge(.25), at: null });
      });
      return group;
    }

    /** write string S's shape for its state s (null: straight). One row of vertices sits exactly at the bend. */
    function bend(S, s){
      const { st, ref, r } = S, a = S.mesh.geometry.attributes.position, p = a.array, len = st.top - st.foot;
      const kink = s ? Math.round((st.top - s.y) / len * ROWS) : -1, W = SIDES + 1;
      for (let i = 0; i <= ROWS; i++){
        const y = i === kink ? s.y : st.top - len * i / ROWS, x = s ? bendAt(st, s, y) : 0, z = Math.sqrt(RC * RC - x * x);
        for (let j = 0; j < W; j++){ const q = (i * W + j) * 3; p[q] = ref[q] + x; p[q + 1] = y; p[q + 2] = ref[q + 2] + z; }
      }
      a.needsUpdate = true;
    }

    const _v = new THREE.Vector3();
    function update(songTime, P, dt, { started, skipStrikes, onStrike }){
      if (!H) return;
      const t = started ? songTime : start;
      for (const F of fingers){
        const f = F.at = fingerAt(F.G, t, start), hit = f.armed ? 0 : F.G.hits[f.i].v * Math.exp(-f.since * 9);
        F.car.rotation.y = f.x / RC;
        F.fin.rotation.x = -f.phi;                       // + = up and back
        F.motorM.emissiveIntensity = .1 + 2.2 * f.pull;
        const near = smooth(.6, 0, f.until);
        F.ballM.emissiveIntensity = .22 + .5 * near + 1.1 * hit;
        F.halo.material.opacity = .1 + .22 * near + .4 * hit;
        if (started && !f.armed && F.edge.check(f.abs, f.since, skipStrikes)){
          const h = F.G.hits[f.i], st = H.strings[h.k];
          _v.set(...place(h.x + h.d * h.del, 0, F.G.y + riseAt(phiFor(R)))).z += AXIS_Z;
          onStrike?.({ note: st.note, vel: h.v, pos: _v.clone(), color: lookOf(st.note)[1], dur: 0, shake: 0, sparks: Math.round(1 + 4 * h.v), light: .35 + .6 * h.v });
        }
      }
      for (const S of strings){
        const s = stringAt(S.st, S.G, fingers[S.st.g].at, t, start), ring = s.held ? 0 : s.amp / .108, moving = s.held || s.amp > 1e-4;
        if (moving || S.moved) bend(S, moving ? s : null);
        S.moved = moving;
        const hit = s.held || !(s.since < 9) ? 0 : s.vel * Math.exp(-s.since * 6);
        S.mat.emissiveIntensity = .1 + (s.held ? .5 * Math.abs(s.off) / .24 : 1.1 * Math.sqrt(ring) + 1.6 * hit);
        S.env.scale.x = moving && !s.held ? Math.max(.001, s.amp * .9 + .012) : .001;
        S.env.material.opacity = s.held ? 0 : Math.min(.5, .5 * ring);
        S.inM.emissiveIntensity = .08 + (s.since < 9 ? 1.7 * s.vel * smooth(0, .09, s.since) * Math.exp(-s.since * 1.4) : 0);
        S.halo.material.opacity = .45 * hit; S.halo.scale.setScalar(.6 + .55 * hit);
      }
    }
    return { build, update };
  },

  // an original study in C: rolling arpeggios under a small tune, a run down the strings, and
  // chords plucked together at the end
  demo: {
    bpm: 66, beats: 24,
    part: (() => {
      const out = [], put = (b, n, v, d = 2) => out.push([+b.toFixed(4), n, v, d]);
      const roll = (b, step, vs, ns) => ns.split(' ').forEach((n, i) => put(b + i * step, n, vs[0] + (vs[1] - vs[0]) * i / Math.max(1, ns.split(' ').length - 1)));
      roll(0, .25, [.75, .6], 'C3 G3 C4 E4 G4 C5 E5');  put(2, 'G5', 1);
      roll(2.25, .25, [.5, .4], 'E4 C5 G4');             put(3, 'E5', .85); put(3.5, 'D5', .7);
      roll(4, .25, [.75, .6], 'A2 E3 A3 C4 E4 A4 C5');  put(6, 'E5', 1);
      roll(6.25, .25, [.5, .4], 'C4 A4 E4');             put(7, 'C5', .85); put(7.5, 'B4', .7);
      roll(8, .25, [.75, .6], 'F2 A3 C4 F4 A4 C5 E5');  put(10, 'A4', .95); put(10, 'A3', .5);
      roll(10.25, .25, [.45, .4], 'C4 F4');              put(11, 'C5', .85); put(11.5, 'D5', .8);
      roll(12, .25, [.8, .65], 'G2 G3 D4 G4 B4 D5 G5');
      roll(14, 1 / 3, [1, .6], 'E5 D5 C5 B4 A4 G4');
      roll(16, .25, [.8, .6], 'C3 E3 G3 C4 E4 G4 C5 E5');
      [['F2', 'C4', 'A4', 'C5'], ['G2', 'D4', 'B4', 'D5'], ['C3', 'G3', 'E4', 'C5', 'G5']].forEach((c, i) => c.forEach((n, j) => put([18, 19, 20][i], n, j === c.length - 1 ? 1 : .75, 4)));
      return out;
    })(),
  },
};
