import * as THREE from 'three';
import { eventTimes, makeEdge, smooth } from '../clock.js';
import { noteNum } from '../../engine.js';
import { fitPart, makeLine, lineAt, idsOf, xOf, nameOf, LO, HI, SPX, BALL_R, HOVER } from './solve.js';
import { thereminVoice } from './voice.js';

/* ============================================================
   THEREMIN — a walnut cabinet with a rail along its top, a tall pitch antenna at one end and a loop
   at the other. One marble floats over the rail: its place is the pitch, its height the loudness. A
   coil under every semitone throws it, brakes it and holds it up, and a wave of light stands between
   it and the antenna, more tightly wound the higher it sings. The math is solve.js; this draws it.
   ============================================================ */
const COLOR = '#b48cff', VIOLET = new THREE.Color(0xa678ff), ROSE = new THREE.Color(0xff8fd0), ICE = new THREE.Color(0x6fd0ff);
const Y = 2.7;                                       // the rail (the rods' centres)
const ROD_R = .035, ROD_Z = .13;                     // two rods, the marble rides between them
const REST = Math.sqrt((BALL_R + ROD_R) ** 2 - ROD_Z ** 2);   // a resting marble's centre above the rods
const LEN = (HI - LO) * SPX, X_ANT = LEN / 2 + .95, X_LOOP = -LEN / 2 - .95;
const TRAIL = 12, TRAIL_DT = .022, SEG = 160;

/* a standing wave of light from the marble to an antenna (a camera-facing-enough vertical ribbon) */
function wave(color){
  const pos = new Float32Array((SEG + 1) * 6), idx = [];
  for (let i = 0; i <= SEG; i++){ pos.set([i / SEG, -1, 0, i / SEG, 1, 0], i * 6); if (i < SEG){ const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const U = { uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uAmp: { value: 0 }, uCyc: { value: 4 }, uPh: { value: 0 }, uCol: { value: color.clone() } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec3 uA, uB; uniform float uAmp, uCyc, uPh; varying float vS, vE;
      void main(){ float s = position.x, e = sin(3.14159 * s);
        vec3 p = mix(uA, uB, s); p.y += uAmp * .42 * e * sin(6.28318 * uCyc * s) * cos(uPh) + position.y * .045;
        vS = position.y; vE = (.25 + .75 * e) * min(1., .4 + .6 * distance(uA, uB) / (uCyc * .5)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uAmp; varying float vS, vE;
      void main(){ float c = max(0.0, 1.0 - vS * vS);   // (max: seen from far off the ribbon is thinner than a pixel, vS is extrapolated past ±1 there, and squared it blew up)
        gl_FragColor = vec4(uCol * 1.5, c * c * vE * uAmp * .8); }` }));
  m.frustumCulled = false;
  return { m, U };
}

export default {
  key: 'theremin',
  label: 'Theremin',
  wet: true,
  lookHeight: 3.1,
  camera: { dist: 10.5, up: 2.6 },
  color: COLOR,
  stage: { w: 12, d: 4 },

  voice: id => thereminVoice(id),
  voiceIds(part, ctx = { rollT: 2.6, beat: .5, P: 1e4 }){ return [...new Set(idsOf(makeLine(eventTimes(fitPart(part).events, ctx), ctx.P)))]; },

  make({ envMap, glowTex }){
    let M = null, start = -Infinity;
    const col = new THREE.Color();

    function build(part, { rollT, beat, P, start: s0 = -Infinity }){
      const group = new THREE.Group();
      M = null; start = s0;
      const { events, warnings } = fitPart(part);
      const line = makeLine(eventTimes(events, { rollT, beat }), P);
      if (line.thinned) warnings.push(`thinned ${line.thinned} note${line.thinned > 1 ? 's' : ''} closer than the marble can travel`);
      for (const w of warnings) console.warn(`[theremin] ${w}`);
      if (!line.notes.length) return group;

      const std = o => new THREE.MeshStandardMaterial({ envMap, ...o });
      const walnut = std({ color: 0x5a2c16, metalness: .1, roughness: .35, envMapIntensity: 1 });
      const chrome = std({ color: 0xd8dde8, metalness: 1, roughness: .12 });
      const brass = std({ color: 0xc99a55, metalness: 1, roughness: .24 });
      const dark = std({ color: 0x1c1f29, metalness: .6, roughness: .5 });
      const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
      const W = 2 * X_ANT + .7, top = Y - .34, H = 1.05;

      // ---- the cabinet: a stepped deco box with rounded ends, brass lines, a glowing grille, turned legs ----
      const slab = (w, d, h, r) => { const s = new THREE.Shape(), a = w / 2, b = d / 2;
        s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0, false); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2, false);
        s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, 1.5 * Math.PI, false);
        return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 16 }).rotateX(Math.PI / 2); };
      add(slab(W, 1.5, H, .7), walnut, 0, top, 0);
      add(slab(W * .8, 1.7, H * .72, .3), walnut, 0, top - H * .14, 0);
      for (const y of [top - .03, top - H + .08]) add(slab(W + .05, 1.55, .05, .72), brass, 0, y, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(.09, .05, top - H, 16), brass, sx * (W / 2 - 1.1), (top - H) / 2, sz * .45);
      const grilleM = new THREE.MeshStandardMaterial({ color: 0x10081c, emissive: VIOLET.clone(), emissiveIntensity: .25 });
      for (let k = -8; k <= 8; k++) add(new THREE.BoxGeometry(.1, .5 - Math.abs(k) * .024, .03), grilleM, k * .24, top - H * .5, .86);

      // ---- the rail, its posts, and a coil block under every semitone (dark for the sharps, brass studs on the Cs) ----
      for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(ROD_R, ROD_R, LEN + 1, 12).rotateZ(Math.PI / 2), chrome, 0, Y, sz * ROD_Z);
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(.12, .42, .5), dark, sx * (LEN / 2 + .5), Y - .17, 0);
      const n = HI - LO + 1, blockM = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(SPX * .72, .13, .62), blockM, n), m4 = new THREE.Matrix4();
      for (let k = 0; k < n; k++){ blocks.setMatrixAt(k, m4.makeTranslation(xOf(LO + k), Y - .19, 0)); blocks.setColorAt(k, col.set(0)); }
      blocks.frustumCulled = false; group.add(blocks);
      for (let k = LO; k <= HI; k += 12) add(new THREE.SphereGeometry(.055, 14, 10), brass, xOf(k), top + .03, .55);

      // ---- the antennas ----
      const yTip = Y + 3.4;
      add(new THREE.CylinderGeometry(.045, .055, yTip - top, 14), chrome, X_ANT, (yTip + top) / 2, 0);
      add(new THREE.SphereGeometry(.11, 20, 14), brass, X_ANT, yTip, 0);
      add(new THREE.CylinderGeometry(.16, .22, .16, 24), brass, X_ANT, top + .08, 0);
      const loopY = Y + .55;
      add(new THREE.TorusGeometry(.55, .045, 12, 48).rotateX(Math.PI / 2), chrome, X_LOOP - .1, loopY, 0);
      add(new THREE.CylinderGeometry(.045, .045, loopY - top, 12), chrome, X_LOOP + .45, (loopY + top) / 2, 0);
      add(new THREE.CylinderGeometry(.13, .18, .14, 24), brass, X_LOOP + .45, top + .07, 0);

      // ---- the marble, its halo and ghost trail, and the two standing waves ----
      const ballM = std({ color: 0xe9e4f6, metalness: 1, roughness: .06, envMapIntensity: 1.4, emissive: VIOLET.clone(), emissiveIntensity: .1 });
      const ball = add(new THREE.SphereGeometry(BALL_R, 32, 24), ballM, 0, 0, 0);
      const sprite = (color, s) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false })); q.scale.setScalar(s); group.add(q); return q; };
      const halo = sprite(VIOLET, 2.2), trail = Array.from({ length: TRAIL }, (_, j) => sprite(VIOLET, BALL_R * (4 - .18 * j)));
      const toPitch = wave(VIOLET), toLoop = wave(ICE); group.add(toPitch.m, toLoop.m);
      toPitch.U.uB.value.set(X_ANT, Y + 1.9, 0); toLoop.U.uB.value.set(X_LOOP + .45, loopY, 0);
      M = { line, ids: idsOf(line), blocks, ball, ballM, halo, trail, toPitch, toLoop, grilleM, edge: makeEdge(.25) };
      return group;
    }

    const yOf = s => Y + REST + s.h;
    function update(songTime, P, dt, { started, skipStrikes, onStrike }){
      if (!M) return;
      const t = started ? songTime : start, s = lineAt(M.line, t, start), r = s.armed ? null : M.line.notes[s.i];
      const vel = r ? r.v : 0, y = yOf(s), hi = (s.pitch - LO) / (HI - LO), on = s.loud * (.5 + .5 * vel);
      const hue = col.copy(VIOLET).lerp(ROSE, hi).getHex();
      M.ball.position.set(s.x, y, 0);
      M.ballM.emissive.setHex(hue); M.ballM.emissiveIntensity = .08 + .7 * on + (r ? .9 * vel * Math.exp(-s.since * 8) : 0);
      M.halo.position.set(s.x, y, 0); M.halo.material.color.setHex(hue); M.halo.material.opacity = .28 * on;
      M.halo.scale.setScalar(1.7 + .8 * on);
      M.trail.forEach((q, j) => {
        const tj = t - (j + 1) * TRAIL_DT, b = started && s.sliding && tj > start ? lineAt(M.line, tj, start) : null;
        q.material.opacity = b && b.sliding ? .16 * (1 - j / TRAIL) * Math.min(1, Math.abs(b.x - s.x) / BALL_R / (j * .5 + 1)) : 0;   // (a ghost still under the marble adds nothing)
        if (b){ q.position.set(b.x, yOf(b), 0); q.material.color.setHex(hue); }
      });
      // the coils: the ones under the marble hold it up, the ones it is pushing on blaze (behind it to
      // throw, ahead of it to brake), and the next note's coil warms as its moment comes
      const near = smooth(.7, 0, s.until), push = Math.abs(s.acc), side = -Math.sign(s.acc);
      for (let k = LO; k <= HI; k++){
        const x = xOf(k), d = (x - s.x) / SPX, under = Math.exp(-d * d * .5), kick = Math.exp(-((d - side * 2.2) ** 2) * .22) * push;
        const sharp = nameOf(k).includes('#'), base = sharp ? .012 : .045, aim = Math.abs(x - s.target) < .01 ? near * near : 0;
        col.setRGB(base, base, base * 1.5);
        const a = under * (.08 + .75 * s.h / HOVER) + 1.5 * kick + .5 * aim;
        col.r += ICE.r * a * .8; col.g += ICE.g * a; col.b += ICE.b * a * 1.2;
        M.blocks.setColorAt(k - LO, col);
      }
      M.blocks.instanceColor.needsUpdate = true;
      const field = (w, amp, cyc, ph) => { w.m.visible = amp > .01; w.U.uA.value.set(s.x, y, 0); w.U.uAmp.value = amp; w.U.uCyc.value = cyc; w.U.uPh.value = ph % (2 * Math.PI); };
      field(M.toPitch, on, 2 + 9 * hi, t * 13); M.toPitch.U.uCol.value.setHex(hue);
      field(M.toLoop, on * .55, 2, t * 9);
      M.grilleM.emissiveIntensity = .25 + 1.1 * on;
      if (started && r && M.edge.check(s.abs, s.since, skipStrikes))
        onStrike?.({ note: M.ids[s.i], vel, pos: new THREE.Vector3(xOf(r.n), y, 0), color: hue, dur: 0, shake: 0, sparks: Math.round(3 * vel), light: .6 + .5 * vel });
    }
    return { build, update };
  },

  // after Saint-Saëns, "The Swan" (1886, public domain): the opening phrases, set from memory
  demo: {
    bpm: 84, beats: 24,
    part: [
      [0, 'G5', .85, 1], [1, 'F#5', .7, 1], [2, 'B4', .7, 1], [3, 'E5', .75, 1], [4, 'D5', .7, 1], [5, 'G4', .7, 1],
      [6, 'A4', .75, 1.5], [7.5, 'B4', .7, .5], [8, 'C5', .85, 3.6],
      [12, 'E4', .65, 1], [13, 'F#4', .7, .5], [13.5, 'G4', .7, .5], [14, 'A4', .75, .5], [14.5, 'B4', .8, .5], [15, 'C5', .8, .5], [15.5, 'E5', .85, .5],
      [16, 'B5', 1, 3.5], [20, 'G5', .7, .4], [20.5, 'D5', .65, .4], [21, 'B4', .7, .5], [21.5, 'A4', .65, .5], [22, 'G4', .8, 2],
    ],
  },
};
