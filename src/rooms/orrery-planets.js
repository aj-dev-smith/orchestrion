import * as THREE from 'three';
import { ORR, PW, SKY, TAIL, VWORLD, litMat, weld, gearRing, bar, far, f1 } from './orrery-light.js';
import { N_PLANET } from './orrery-score.js';
import { makeSpine, SPINE } from '../album/spine.js';
/* ============================================================
   THE ORRERY itself: the album's spine is its axle. Five planets hang from trussed arms that climb the axle like a stair,
   each in its own material, lit by the small lamp on the axle (so each has a true day and night side); every arm's angle
   is solved backward from the conjunction (orrery-score.js). And the causeway: an arm as wide as a street that goes out
   to Jupiter, with a lamp every 25 u, the only ruler there is for how far that is.
   Arms and stems stay above y 42 inside the stage walls.
   ============================================================ */
//              r    y    R   arm    colour
const SPEC = [[ 62,  49,  5.2, 62 ], [ 96, 62, 7.6, 79 ], [ 136, 80, 9.2, 100 ], [ 182, 104, 6.6, 122 ], [ 330, 122, 25, 176 ]];
const Q3 = 'float lo = vU.x * 6.2831853; float la = (vU.y - .5) * 3.14159265; vec3 q = vec3(cos(lo) * cos(la), sin(la), sin(lo) * cos(la));';
const FACE = [
  { color: 0x9c9890, metal: .92, rough: .38, grain: 0, alb: `${Q3} N = normalize(N + .55 * (vec3(vn3(q * 9.), vn3(q * 9. + 5.), vn3(q * 9. + 9.)) - .5)); A *= .65 + .6 * fbm3(q * 4.);` },
  { color: 0xf2e2c2, metal: .05, rough: .3, grain: 0, alb: `${Q3} float sw = fbm3(vec3(q.x * 2., q.y * 7., q.z * 2.) + 1.6 * fbm3(q * 2.4)); A = mix(vec3(.98, .86, .62), vec3(.80, .46, .24), smoothstep(.35, .72, sw));`, glow: 'A * (.10 + .30 * uLampC) * pw(max(dot(N, normalize(cameraPosition - vP)), 0.), .8) * .5' },
  { color: 0x1c58d8, metal: .1, rough: .2, grain: 0, alb: `${Q3} float ld = fbm3(q * 1.9 + 3.1), co = smoothstep(.50, .515, ld), wi = 1. - smoothstep(.0, .012, abs(ld - .508)), cl = smoothstep(.52, .70, fbm3(vec3(q.x * 2.2, q.y * 5., q.z * 2.2) + 2.2 * fbm3(q * 3. + 7.)));
      A = mix(mix(vec3(.015, .10, .55), vec3(.03, .34, .78), smoothstep(.3, .5, ld)), mix(vec3(.10, .34, .16), vec3(.42, .36, .14), fbm3(q * 5.)), co); A = mix(A, vec3(1., .70, .28), wi * .9); me = mix(me, .9, wi); A = mix(A, vec3(.86, .92, 1.), cl * .85);` },
  { color: 0xb04a22, metal: .35, rough: .62, grain: 0, alb: `${Q3} float ru = fbm3(q * 3.2 + fbm3(q * 7.)); A = mix(vec3(.74, .24, .08), vec3(.26, .075, .04), smoothstep(.36, .66, ru)); A = mix(A, vec3(.95, .88, .80), smoothstep(.88, .93, abs(q.y))); N = normalize(N + .35 * (vec3(vn3(q * 16.), vn3(q * 16. + 5.), vn3(q * 16. + 9.)) - .5));` },
  { color: 0xa8804a, metal: .55, rough: .38, grain: 0, alb: `${Q3} float bs = sin(q.y * 26. + 2. * fbm3(vec3(q.x, q.y * 3., q.z) * 3.)); A = mix(vec3(.86, .66, .36), vec3(.36, .22, .12), .5 + .5 * bs) * (.7 + .5 * fbm3(q * vec3(4., 14., 4.)));` },
];

export function makePlanets(U, envMap, floor){
  const group = new THREE.Group(); group.name = 'orrery';
  const brass = litMat(U, { color: 0xc8903e, rough: .30, grain: .25, vertexColors: true }), steel = litMat(U, { color: 0x3a4664, rough: .42, grain: .3 });

  // ---- the axle: the album's spine, its lamp, and what goes on up above the ceiling and down below the dial ----
  const spine = makeSpine({ envMap, floor, top: 60 }); spine.group.position.set(0, 0, ORR.zS); group.add(spine.group);
  spine.group.traverse(o => { if (o.userData.boxes?.length) o.userData.boxes = o.userData.boxes.map(([a, b, c, d, e, f]) => [a, b, c, d, e + ORR.zS, f + ORR.zS]); });    // (its solid box is said in world coordinates: carried with it)
  { const G = [], y1 = 214, r = SPINE.R; G.push(new THREE.CylinderGeometry(r * .97, r * .97, y1 - 60, 36).translate(0, (60 + y1) / 2, 0)); for (let y = 66; y < y1; y += 9) G.push(new THREE.CylinderGeometry(r * 1.16, r * 1.16, 1.1, 36).translate(0, y, 0));
    for (let i = 0; i < 24; i++){ const a = i / 24 * Math.PI * 2; G.push(new THREE.CylinderGeometry(.26, .26, y1 - 60, 6).translate(Math.cos(a) * r, (60 + y1) / 2, Math.sin(a) * r)); }
    G.push(new THREE.SphereGeometry(5.4, 28, 18).translate(0, y1 + 3, 0), new THREE.ConeGeometry(1.5, 22, 16).translate(0, y1 + 18, 0)); for (let i = 0; i < 3; i++) G.push(new THREE.TorusGeometry(9.5, .35, 8, 56).rotateY(i * Math.PI / 3).translate(0, y1 + 3, 0));
    const m = new THREE.Mesh(weld(G), brass); m.position.z = ORR.zS; m.name = 'axle'; group.add(far(m)); }
  const lampG = new THREE.Group(); lampG.position.set(0, ORR.LAMP_Y, ORR.zS); group.add(lampG);
  { const G = []; for (const y of [-4.6, 4.6]) G.push(gearRing(3.4, 6.9, 7.4, 36, y - .5, y + .5, .1), gearRing(3.4, 5.6, 5.61, 36, y + Math.sign(y) * .9 - .4, y + Math.sign(y) * .9 + .4)); for (let i = 0; i < 12; i++){ const a = (i + .5) / 12 * Math.PI * 2; G.push(new THREE.CylinderGeometry(.17, .17, 9, 8).translate(Math.sin(a) * 6.5, 0, Math.cos(a) * 6.5)); } lampG.add(new THREE.Mesh(weld(G), brass)); }
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 8.2, 12, 1, true), new THREE.ShaderMaterial({ uniforms: { uLampC: U.uLampC }, fog: false, vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main(){ vU = uv; vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `${PW} uniform vec3 uLampC; varying vec2 vU; varying vec3 vN, vV; void main(){ float f = max(dot(normalize(vN), normalize(vV)), 0.), h = 1. - pw(abs(vU.y * 2. - 1.), 3.) * .55; gl_FragColor = vec4(vec3(.02, .02, .035) + uLampC * h * (.34 + .55 * f), 1.);${TAIL}\n }` })); lampG.add(glass); far(lampG);

  // ---- the arms ----
  const sph = new THREE.SphereGeometry(1, 72, 48), arms = SPEC.map(([r, y, s, ay], i) => {
    const g = new THREE.Group(); g.position.set(0, ay, ORR.zS); g.name = `arm${i}`; const G = [], w = i === 4 ? 4.2 : 1.7 + .25 * i, h = i === 4 ? 6 : 2.3 + .3 * i, n = Math.round(r / (h * 1.9)), P = (k, a, b) => [a * w * (1 - .55 * k / n) * .5, b * h * (1 - .5 * k / n), -(4 + (r - 4) * k / n)], t = i === 4 ? .75 : .34;
    for (const [a, b] of [[-1, 0], [1, 0], [0, 1]]) G.push(bar(P(0, a, b), P(n, a, b), t));
    for (let k = 0; k < n; k++){ const q = k % 2; G.push(bar(P(k, -1, 0), P(k + 1, 0, 1), t * .5), bar(P(k, 1, 0), P(k + 1, 0, 1), t * .5), bar(P(k, q ? 1 : -1, 0), P(k + 1, q ? -1 : 1, 0), t * .5), bar(P(k, -1, 0), P(k, 1, 0), t * .5), bar(P(k, 0, 1), P(k, 1, 0), t * .4)); }
    const cl = Math.min(34, r * .26); G.push(bar([0, h * .3, 4], [0, h * .1, cl], t * 1.6)); G.push(new THREE.CylinderGeometry(h * .9, h * .9, w * 1.5, 32).rotateZ(Math.PI / 2).translate(0, h * .1, cl), new THREE.CylinderGeometry(h * .55, h * .55, w * 1.9, 24).rotateZ(Math.PI / 2).translate(0, h * .1, cl));   // (its counterweight)
    G.push(gearRing(3.5, 6.2 + .3 * i, 7 + .3 * i, 32 + 4 * i, -1.6, .4, .15), new THREE.CylinderGeometry(4.6, 4.6, h + 2.4, 40, 1, true).translate(0, h * .4, 0), new THREE.TorusGeometry(4.6, .3, 8, 40).rotateX(Math.PI / 2).translate(0, h * .4 + h * .5 + 1.2, 0));
    G.push(new THREE.CylinderGeometry(t * 2.4, t * 1.6, 2.4, 20).translate(0, -.6, -r)); g.add(new THREE.Mesh(weld(G), brass));
    const hang = new THREE.Group(); hang.position.set(0, y - ay, -r); g.add(hang); const uG = f1(0), L = ay - y;
    const body = new THREE.Mesh(sph, litMat(U, { ...FACE[i], uniforms: { uG }, head: 'uniform float uG;', glow: `${FACE[i].glow ? FACE[i].glow + ' + ' : ''}mix(A, vec3(1., .74, .42), .35) * uG * (.10 + .75 * pw(max(dot(N, normalize(cameraPosition - vP)), 0.), 2.))` })); body.scale.setScalar(s); body.rotation.z = [.02, .05, .41, .44, .1][i]; hang.add(body);
    const B = [new THREE.CylinderGeometry(t * .7, t * .7, L + 9, 12).translate(0, (L + 9) / 2 + s - 6, 0), new THREE.CylinderGeometry(s * .16, s * .24, s * .2, 24).translate(0, s * 1.02, 0), new THREE.SphereGeometry(s * .1, 14, 10).translate(0, -s * 1.08, 0), gearRing(s * 1.10, s * 1.16, s * 1.20, 60, -s * .02, s * .02)]; if (i < 4) B.push(new THREE.TorusGeometry(s * 1.13, s * .022, 8, 72));
    hang.add(new THREE.Mesh(weld(B), brass)); let moon = null, rings = null;
    if (i === 2){ moon = new THREE.Group(); const mg = weld([gearRing(s * 1.72, s * 1.76, s * 1.80, 80, -.12, .12), bar([0, 0, s * 1.2], [0, 0, s * 1.75], .2), bar([0, 0, -s * 1.2], [0, 0, -s * 1.75], .2)]); moon.add(new THREE.Mesh(mg, brass)); const pm = new THREE.Mesh(sph, litMat(U, { color: 0xe9e4da, metal: .1, rough: .3, grain: 0, uniforms: { uG }, head: 'uniform float uG;', glow: 'A * uG * .8' })); pm.scale.setScalar(2.1); pm.position.set(0, 0, s * 1.76); moon.add(pm); hang.add(moon); }
    if (i === 4){ rings = new THREE.Group(); const R = []; for (let k = 0; k < 34; k++){ const a = s * (1.32 + k * .037), gap = k === 20 || k === 21; if (gap) continue; const v = .55 + .5 * Math.abs(Math.sin(k * 2.1)) * (k > 21 ? .8 : 1); R.push([gearRing(a, a + s * .026, a + s * .0261, 96, -.22, .22), [v * 1.1, v * .98, v * .80]]); }
      for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2; R.push([bar([Math.sin(a) * s * 1.02, 0, Math.cos(a) * s * 1.02], [Math.sin(a) * s * 2.6, 0, Math.cos(a) * s * 2.6], .55, .3), [.6, .5, .4]]); } rings.add(new THREE.Mesh(weld(R), litMat(U, { color: 0xe0b070, metal: .75, rough: .34, grain: 0, vertexColors: true, uniforms: { uG }, head: 'uniform float uG;', glow: 'A * uG * .5' }))); hang.add(rings); }
    group.add(far(g)); return { g, hang, uG, y: y - ay, moon, rings, body }; });

  // ---- the causeway to Jupiter ----
  const cause = new THREE.Group(); cause.position.set(0, -13.5, ORR.zS); cause.name = 'causeway'; const r0 = 94, r1 = 578, G = [], N = 44, st = (r1 - r0) / N;
  for (const x of [-5.5, 5.5]){ G.push(bar([x, 0, -r0], [x, 0, -r1], .9, 1.3), bar([x * .62, -7, -r0], [x * .62, -7, -r1], .7)); for (let k = 0; k < N; k++) G.push(bar([x, 0, -(r0 + k * st)], [x * .62, -7, -(r0 + (k + 1) * st)], .4), bar([x * .62, -7, -(r0 + k * st)], [x, 0, -(r0 + (k + 1) * st)], .4)); G.push(bar([x, 2.2, -r0], [x, 2.2, -r1], .22)); }
  for (let k = 0; k <= N; k++) G.push(bar([-5.5, 0, -(r0 + k * st)], [5.5, 0, -(r0 + k * st)], .6, .8)); for (let k = 0; k < 150; k++) G.push([new THREE.BoxGeometry(9.6, .22, 1.9).translate(0, .55, -(r0 + (k + .5) * (r1 - r0) / 150)), [.42, .40, .46]]);
  G.push(new THREE.CylinderGeometry(1.5, 1.5, r1 - r0, 16).rotateX(Math.PI / 2).translate(0, -3.6, -(r0 + r1) / 2)); for (let k = 1; k < 12; k++) G.push(new THREE.CylinderGeometry(2.4, 2.4, 2, 24).rotateX(Math.PI / 2).translate(0, -3.6, -(r0 + k * (r1 - r0) / 12)));
  for (const s of [-1, 1]) G.push(bar([s * 13, -46, -r1], [s * 13, 5, -r1], 4)); G.push(bar([-16, -30, -r1], [16, -30, -r1], 6));
  const cm = new THREE.Mesh(weld(G), litMat(U, { color: 0x9a6f36, rough: .42, grain: .3, vertexColors: true })); cause.add(cm);
  const lp = [], LAMP = 40; for (let k = 0; k < LAMP; k++) lp.push([(k % 2 ? 1 : -1) * 5.5, 5.6, -(r0 + 8 + k * 12.2)]);
  cause.add(new THREE.Mesh(weld(lp.flatMap(([x, , z]) => [new THREE.CylinderGeometry(.16, .26, 5, 8).translate(x, 2.6, z), new THREE.CylinderGeometry(.7, .4, .5, 12).translate(x, 4.9, z)])), brass));
  const lA = new THREE.InstancedBufferAttribute(new Float32Array(LAMP), 1), lg = new THREE.SphereGeometry(1.05, 14, 10); const li = new THREE.InstancedMesh(lg, new THREE.ShaderMaterial({ fog: false, vertexShader: 'attribute float aL; varying float vL; varying vec3 vN, vV; void main(){ vL = aL; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying float vL; varying vec3 vN, vV; void main(){ float f = max(dot(normalize(vN), normalize(vV)), 0.); gl_FragColor = vec4(vec3(.03, .03, .05) + vec3(1., .62, .26) * vL * (.5 + .8 * f), 1.);${TAIL}\n }` }), LAMP); lp.forEach(([x, y, z], i) => li.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z))); lg.setAttribute('aL', lA); cause.add(li); group.add(far(cause)); li.frustumCulled = false;
  const age = new Float32Array(3); void VWORLD; void SKY;

  return { group, spine, arms, SPEC,
    update(S, t, L, on){
      const o = S.out(t), beats = S.beats(t); spine.update(beats);
      for (let i = 0; i < N_PLANET; i++){ const A = arms[i], a = S.planet(i, t); A.g.rotation.y = -a; A.hang.position.y = A.y + S.dip(i, t) * (i === 4 ? 6 : 2.6 + .5 * i); A.body.rotation.y = a * 3 + t * .05; A.uG.value = Math.max(S.struck(i, t), i === 2 ? Math.max(S.guest(4, t), 0) : 0) * o;
        if (A.moon) A.moon.rotation.y = beats / 3 * Math.PI * 2 * .25 + S.dance(t) * 0; if (A.rings){ A.rings.rotation.set(.36 + .10 * S.dip(4, t), 0, .20 + .07 * S.dip(3, t)); } }
      if (S.guest(5, t) > 0) arms[2].uG.value = Math.max(arms[2].uG.value, S.guest(5, t) * o);
      cause.rotation.y = -S.jupiter(t).az; S.ripples(t, age); const x = S.tau(t) - S.at(S.F.end), s0 = S.since(t), base = (.10 + .42 * Math.min(1, L.rim)) * o;
      for (let k = 0; k < LAMP; k++){ const d = 8 + k * 12.2, u = (d + r0) / 600; let v = base * S.lampOut(.35 + .65 * (1 - u), t); if (x < 0) for (let j = 0; j < 3; j++){ const q = (age[j] * 640 - d) / 34; v += 1.3 * Math.exp(-q * q) * Math.exp(-age[j] * 1.1) * (beats > S.F.fall && beats < S.F.great ? .25 : 1); } else { const q = (500 - x * 330 - d) / 40; v = Math.max(v * .5, 1.6 * Math.exp(-q * q)); } if (x < 0 && s0 >= 0){ const q = (s0 * 520 - d) / 46; v += 2.4 * Math.exp(-q * q); } lA.array[k] = v; } lA.needsUpdate = true;
    }, dispose(){ spine.dispose(); } };
}
