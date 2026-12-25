import * as THREE from 'three';
import { canvasTex } from './common.js';
import { ORR, PW, NOISE, SKY, TAIL, litMat, weld, gearRing, bar, far, f1 } from './orrery-light.js';
import { N_RING, N_BULB } from './orrery-score.js';
/* ============================================================
   THE DIAL the orchestra stands on: the orrery's hub plate, polished blue steel let in with brass, centred on the axle.
     · twelve houses, one a pitch, lit by the tune · three toothed rings let into the floor that step on one, two and three
       in the dance · a pool of colour under every machine · and, because it is polished, the sky in it, and Jupiter
     · round it four toothed rings in tiers, the four wheels of the ostinato: every note lights one lamp and moves its ring
       one tooth · and a balustrade of lamp globes, which go out one by one before the hymn
   ============================================================ */
export const MAX_PAD = 20;
const Rd = ORR.DIAL, TAU = Math.PI * 2;
export function makeDial(U, floor){
  const group = new THREE.Group(); group.name = 'dial';
  // the letters of the houses, in a strip
  const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const strip = canvasTex(3072, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 190px Georgia, "Times New Roman", serif'; names.forEach((n, i) => x.fillText(n, (i + .5) * w / 12, h * .54)); }, { srgb: false });
  strip.wrapS = THREE.RepeatWrapping; strip.anisotropy = 8;
  const u = { uPad: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector4(0, 9999, 1, 1)) }, uPadC: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector3()) }, uPadR: { value: new Float32Array(MAX_PAD) }, uN: { value: 0 }, uHouse: { value: new Float32Array(12) }, uInlay: { value: new Float32Array(3) }, uStrip: { value: strip }, uJs: { value: new THREE.Vector3() }, uDrain: f1(0) };
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, fog: false,
    vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${NOISE} ${SKY} varying vec3 vP; uniform vec4 uPad[${MAX_PAD}]; uniform vec3 uPadC[${MAX_PAD}], uJs; uniform float uPadR[${MAX_PAD}], uHouse[12], uInlay[3]; uniform int uN; uniform sampler2D uStrip;
      float ln(float d, float w, float px){ return smoothstep(w + px, max(0., w - px * .3), abs(d)) * min(1., w * 2.2 / max(px, .0001) + .15); }
      void main(){ vec2 q = vP.xz - vec2(0., ${ORR.zS.toFixed(1)}); float r = length(q), a = atan(q.x, -q.y), px = length(fwidth(vP)) * .7 + .0008, pr = fwidth(r) * .7 + .0008; vec2 tq = vec2(-q.y, q.x) / max(r, .01); float pt = (abs(dot(dFdx(q), tq)) + abs(dot(dFdy(q), tq))) * .7 + .0008; vec3 V = normalize(cameraPosition - vP);
        float gr = vn2(vec2(r * 9., a * 3.)) * .5 + vn2(vec2(r * 31., a * 7.)) * .5, cloud = fbm3(vec3(q * .045, 2.)); vec3 A = mix(vec3(.026, .040, .100), vec3(.050, .072, .150), cloud) * (.80 + .36 * gr); float brass = 0., en = 0.; vec3 enC = vec3(.02, .045, .20), li = vec3(0.);
        // concentric scales: hair lines, and three of degrees
        for (int k = 0; k < 9; k++) brass = max(brass, ln(r - (13. + 8.6 * float(k)), .07, pr));
        for (int k = 0; k < 3; k++){ float R0 = k == 0 ? 30.2 : k == 1 ? 56. : 81.6, dg = a * 57.29578, f1_ = abs(fract(dg + .5) - .5) * r / 57.29578, f5 = abs(fract(dg / 5. + .5) - .5) * r * 5. / 57.29578, f15 = abs(fract(dg / 15. + .5) - .5) * r * 15. / 57.29578; float w1 = step(R0, r) * step(r, R0 + .7), w5 = step(R0, r) * step(r, R0 + 1.2), w15 = step(R0, r) * step(r, R0 + 1.9);
          brass = max(brass, max(max(ln(f1_, .035, pt) * w1, ln(f5, .06, pt) * w5), max(ln(f15, .10, pt) * w15, ln(r - R0, .09, pr)))); }
        // three toothed rings, let in and turning
        for (int k = 0; k < 3; k++){ float R1 = k == 0 ? 22.4 : k == 1 ? 47.2 : 72.8, n = k == 0 ? 48. : k == 1 ? 96. : 144., an = a - uInlay[k], tooth = smoothstep(.22, .30, abs(fract(an / 6.2831853 * n) - .5)); float inner = step(R1, r), outer = step(r, R1 + 3. + tooth * .9), band = inner * outer; vec3 bc = vec3(1.); float rv = length(vec2((fract(an / 6.2831853 * n / 4.) - .5) * 6.2831853 / n * 4. * r, r - R1 - 1.5));
          brass = max(brass, band * (1. - .55 * smoothstep(.62 + px, .5 - px, rv))); brass *= 1. - .8 * ln(r - R1 + .12, .10, pr); brass = max(brass, band * .0); }
        // the houses
        { float s = (a + .2617994) / .5235988, f = fract(s), k = floor(s); int h = int(mod(k + 12., 12.)); float w = step(62.4, r) * step(r, 70.6), side = min(f, 1. - f) * .5235988 * r; en = max(en, w * step(.35, side)); brass = max(brass, max(w * ln(side - .2, .14, pt), max(ln(r - 62.4, .12, pr), ln(r - 70.6, .12, pr))));
          vec2 tuv = vec2((float(h) + .5 - (f - .5) * .5235988 * r / 8.4 * .9) / 12., .5 - (r - 66.5) / 8.4 * .98); float tx = abs(f - .5) * .5235988 * r < 4. ? textureLod(uStrip, tuv, clamp(log2(px * 30.), 0., 5.)).r : 0.; brass = max(brass, w * tx); float hv = uHouse[h]; enC = mix(enC, vec3(.03, .09, .34), .5 * vn2(q * .7)); li += w * hv * (vec3(1., .60, .22) * (.16 + .75 * tx)) ; }
        { float a24 = abs(fract(a / .2617994 + .5) - .5) * .2617994 * r; brass = max(brass, ln(a24, .05, pt) * step(35., r) * step(r, 46.) ); float ro = step(35., r) * step(r, 46.); vec2 cell = vec2(fract(a / .2617994) - .5, (r - 40.5) / 5.); float dm = abs(cell.x) * 2.1 + abs(cell.y); en = max(en, ro * step(dm, .78)); brass = max(brass, ro * ln((dm - .8) * 3., .11, px * 1.4)); }
        { float aa = a - .1308997, s8 = abs(fract(aa / .3926991 + .5) - .5) * 2., star = r * (.55 + .45 * (1. - s8)); en = max(en, step(star, 9.6)); brass = max(brass, ln(star - 9.8, .12, px)); }
        float rough = mix(.30, .16, brass); vec3 alb = mix(mix(A, enC, en), vec3(.80, .47, .165) * (.80 + .35 * gr) * (.50 + 1.05 * pw(abs(cos(a - atan(cameraPosition.x, -(cameraPosition.z - ${ORR.zS.toFixed(1)})) + .5)), 5.) + .35 * pw(abs(cos(a * 1.5 + .7)), 9.)), brass);   // (turned brass: the light stands in it in rays)
        vec3 N = normalize(vec3((vn2(q * .9) - .5) * .022, 1., (vn2(q * .9 + 7.) - .5) * .022)); vec3 R = reflect(-V, N), Ls = normalize(uSunP - vP), Ll = uLampP - vP; float dl = length(Ll); Ll /= dl; float fr = pw(1. - max(V.y, 0.), 5.);
        vec3 rc = skyCol(R); { float b = dot(uJup - vP, R), d2 = dot(uJup - vP, uJup - vP) - b * b, Rj = ${ORR.R.toFixed(1)}; if (b > 0.){ float e = sqrt(max(d2, 0.)) / Rj, cov = smoothstep(1.03, .97, e); if (cov > 0.){ vec3 n = normalize(vP + R * (b - sqrt(max(0., Rj * Rj - d2))) - uJup); float lt = dot(n, uJax), g = dot(n, normalize(uSunP - uJup)), bd = .5 + .5 * sin(lt * 29. + 1.4 * vn2(vec2(lt * 9., 3.))); vec3 jc = mix(vec3(.92, .78, .54), vec3(.62, .26, .12), smoothstep(.35, .8, bd)); rc = mix(rc, jc * uSunJ * smoothstep(-.05, .5, g) * .62 + vec3(.010, .010, .026) + uJs * .25, cov); } } }
        float F = mix(.10 + .55 * fr, .55, brass); vec3 c = alb * (uMid * .55 + uZen * .35 + uHor * .30 + uSunS * max(dot(N, Ls), 0.) * .8 + uShine * .34) + rc * mix(vec3(1.), alb * 1.25, brass) * F * mix(.62, 1., brass);
        vec3 lampE = uLampC / (1. + dl * dl / 4200.); c += alb * lampE * (.9 * max(Ll.y, 0.)) + lampE * pw(max(dot(R, Ll), 0.), 70.) * (.25 + brass); c += uSunS * pw(max(dot(R, Ls), 0.), mix(60., 160., brass)) * (.35 + 1.2 * brass);
        for (int i = 0; i < ${MAX_PAD}; i++){ if (i >= uN) break; vec2 d = vP.xz - uPad[i].xy; float cs = cos(uPadR[i]), sn = sin(uPadR[i]); vec2 l = vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs), e = max(abs(l) - uPad[i].zw, 0.); float dd = length(e), sh = smoothstep(0., 3.4, dd); c *= mix(.55, 1., sh); c += uPadC[i] * (exp(-dd * dd / 9.) * .30 + exp(-dd / 6.) * .20) * (.35 + 1.5 * alb + brass * .8); }
        c += li; c *= smoothstep(${(Rd + 1).toFixed(1)}, ${(Rd - 1).toFixed(1)}, r) * .25 + .75;
        gl_FragColor = vec4(c, 1.);${TAIL}
      }` });
  const plate = new THREE.Mesh(new THREE.CircleGeometry(Rd + .6, 160).rotateX(-Math.PI / 2), m); plate.position.set(0, floor - .02, ORR.zS); plate.name = 'plate'; plate.userData.boxes = []; group.add(plate);

  // ---- the four wheels, in tiers round the rim ----
  const uRim = f1(1), rings = [], RT = Array.from({ length: N_RING }, (_, k) => ({ r: Rd + 1 + 5.2 * k, y: floor + .5 + 1.25 * k })), tone = [0xd6a04a, 0xb97a3a, 0xc9a264, 0xa8642e];
  const bA = new THREE.InstancedBufferAttribute(new Float32Array(N_RING * N_BULB), 1), bg = new THREE.SphereGeometry(.62, 12, 8); bg.setAttribute('aL', bA);
  const bulbs = new THREE.InstancedMesh(bg, new THREE.ShaderMaterial({ uniforms: { uRot: { value: new Float32Array(N_RING) } }, fog: false, vertexShader: `attribute float aL; uniform float uRot[${N_RING}]; varying float vL; varying vec3 vN, vV; void main(){ vL = aL; int k = gl_InstanceID / ${N_BULB}; vec4 p = instanceMatrix * vec4(position * (1. + .55 * aL), 1.); float c = cos(uRot[k]), s = sin(uRot[k]); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); vec4 mv = modelViewMatrix * p; vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vL; varying vec3 vN, vV; void main(){ float f = max(dot(normalize(vN), normalize(vV)), 0.); gl_FragColor = vec4(vec3(.10, .055, .025) * (.4 + f) + vec3(1., .66, .26) * vL * (.55 + 1.2 * f), 1.);${TAIL}\n }` }), N_RING * N_BULB);
  const mm = new THREE.Matrix4();
  RT.forEach(({ r, y }, k) => { const o = new THREE.Mesh(weld([gearRing(r, r + 3.6, r + 4.6, 144, y - 1.5, y, .12), gearRing(r + .2, r + .7, r + .71, 96, y, y + .28), gearRing(r + 2.9, r + 3.3, r + 3.31, 96, y, y + .28)]), litMat(U, { color: tone[k], rough: .28 + .05 * k, grain: .3 })); o.position.set(0, 0, ORR.zS); o.name = 'wheel' + k; group.add(o); rings.push(o);
    for (let j = 0; j < N_BULB; j++){ const a = j / N_BULB * TAU; bulbs.setMatrixAt(k * N_BULB + j, mm.makeTranslation(Math.sin(a) * (r + 1.8), y + .42, Math.cos(a) * (r + 1.8))); } });
  bulbs.position.z = ORR.zS; bulbs.frustumCulled = false; bulbs.name = 'bulbs'; group.add(bulbs);

  // ---- the balustrade, its lamps, four telescopes; and the dial's under side ----
  const last = RT[N_RING - 1], rb = last.r + 7, yb = last.y - .8, G = [], NL = 48; G.push(gearRing(last.r + 4.9, rb + 2, rb + 2.01, 144, yb - 2.4, yb));
  for (let i = 0; i < NL * 4; i++){ const a = i / (NL * 4) * TAU, s = Math.sin(a), c = Math.cos(a); if (i % 4) G.push(new THREE.CylinderGeometry(.14, .22, 2.3, 7).translate(s * rb, yb + 1.15, c * rb)); else G.push(new THREE.CylinderGeometry(.34, .5, 3.1, 10).translate(s * rb, yb + 1.55, c * rb), new THREE.CylinderGeometry(.13, .13, 2.4, 8).translate(s * rb, yb + 4.2, c * rb), new THREE.CylinderGeometry(.62, .36, .34, 12).translate(s * rb, yb + 5.35, c * rb)); }
  G.push(new THREE.TorusGeometry(rb, .26, 8, 192).rotateX(Math.PI / 2).translate(0, yb + 2.45, 0), new THREE.TorusGeometry(rb, .16, 8, 192).rotateX(Math.PI / 2).translate(0, yb + .45, 0));
  for (const a of [.62, -.62, 2.25, -2.25, 1.35, -1.35]){ const s = Math.sin(a), c = Math.cos(a), P = [s * (rb - 2.6), yb + 1.2, c * (rb - 2.6)], up = .72, d = [s * Math.cos(up), Math.sin(up), c * Math.cos(up)], q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d)), T = (g, k) => G.push(g.applyQuaternion(q).translate(P[0] + d[0] * k, P[1] + 3.4 + d[1] * k, P[2] + d[2] * k));
    T(new THREE.CylinderGeometry(.75, .62, 5.4, 24), .6); T(new THREE.CylinderGeometry(.95, .95, .5, 24), 3.2); T(new THREE.CylinderGeometry(.46, .46, 2.6, 20), -3); T(new THREE.CylinderGeometry(.62, .5, .5, 20), -4.4); G.push(new THREE.CylinderGeometry(.2, .3, 3.6, 12).translate(P[0], P[1] + 1.4, P[2]), new THREE.SphereGeometry(.6, 14, 10).translate(P[0], P[1] + 3.3, P[2])); for (let k = 0; k < 3; k++){ const b = k * TAU / 3 + a; G.push(bar([P[0], P[1] + 1.6, P[2]], [P[0] + Math.sin(b) * 1.5, P[1] - .9, P[2] + Math.cos(b) * 1.5], .18)); } }
  const rail = new THREE.Mesh(weld(G), litMat(U, { color: 0xbf883c, rough: .3, grain: .25 })); rail.position.z = ORR.zS; rail.name = 'balustrade'; group.add(rail);
  const lA = new THREE.InstancedBufferAttribute(new Float32Array(NL), 1), lg = new THREE.SphereGeometry(.92, 18, 12); lg.setAttribute('aL', lA); const globes = new THREE.InstancedMesh(lg, bulbGlass(), NL); for (let i = 0; i < NL; i++){ const a = i / NL * TAU; globes.setMatrixAt(i, mm.makeTranslation(Math.sin(a) * rb, yb + 6.35, Math.cos(a) * rb)); } globes.position.z = ORR.zS; globes.frustumCulled = false; globes.name = 'globes'; group.add(globes);
  { const L = [[Rd + 26, -4.2], [Rd + 24, -9], [Rd + 6, -13], [70, -17], [34, -27], [14, -46], [6.2, -74], [3.4, -120]].map(([r, y]) => new THREE.Vector2(r, y)), g = new THREE.LatheGeometry(L.reverse(), 96), K = [g]; for (let i = 0; i < 24; i++){ const a = i / 24 * TAU, p = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; K.push(bar(p(Rd + 24, -11), p(34, -29), 1.6, 3), bar(p(34, -29), p(8, -66), 1.4, 2.6)); } K.push(gearRing(20, 40, 43, 72, -33, -27, .4), new THREE.SphereGeometry(6, 24, 16).translate(0, -122, 0));
    const b = new THREE.Mesh(weld(K), litMat(U, { color: 0x8a6434, rough: .42, grain: .4, side: THREE.DoubleSide, uniforms: { uRim }, head: 'uniform float uRim;',
      glow: 'vec3(1., .58, .22) * uRim * (step(.62, fract(atan(vP.x, vP.z + 38.) * 22.918)) * step(abs(fract(vP.y * .30) - .5), .20) * step(.45, h21(vec2(floor(atan(vP.x, vP.z + 38.) * 22.918), floor(vP.y * .30)))) * smoothstep(-66., -40., vP.y) * smoothstep(-32.5, -33.5, vP.y)) + uMid * .10' })); b.position.z = ORR.zS; b.name = 'keel'; group.add(b); }
  far(group);
  return { group, u, rb, yb,
    update(S, t, L, on){
      const o = S.out(t); uRim.value = .25 + .65 * Math.min(1, L.rim) * o; for (let j = 0; j < 12; j++) u.uHouse.value[j] = S.house(j, t); for (let j = 0; j < 3; j++) u.uInlay.value[j] = S.inlay(j, t) % TAU;
      for (let k = 0; k < N_RING; k++){ const a = S.ring(k, t) % TAU; rings[k].rotation.y = a; bulbs.material.uniforms.uRot.value[k] = a; } S.bulbs(t, bA.array); for (let i = 0; i < bA.array.length; i++) bA.array[i] = bA.array[i] * 1.25 * o; bA.needsUpdate = true;
      const b = S.beats(t); for (let i = 0; i < NL; i++){ const f = i / NL, side = Math.abs(((f + .5) % 1) - .5) * 2, lo = S.lampOut(.70 + .30 * (1 - side), t); lA.array[i] = Math.max(.0, L.rim) * (b < S.F.fall ? 1 : b < S.F.great ? lo * 1 : 1) * o * .95; } lA.needsUpdate = true;
    } };
}
const bulbGlass = () => new THREE.ShaderMaterial({ fog: false, vertexShader: 'attribute float aL; varying float vL; varying vec3 vN, vV; void main(){ vL = aL; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }',
  fragmentShader: `${PW} varying float vL; varying vec3 vN, vV; void main(){ float f = max(dot(normalize(vN), normalize(vV)), 0.); gl_FragColor = vec4(vec3(.05, .05, .08) * (.4 + pw(1. - f, 2.) * 2.) + vec3(1., .66, .30) * vL * (.42 + .72 * f), 1.);${TAIL}\n }` });
