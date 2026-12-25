/* THE CASTING FLOOR: black moulding sand, raked, with the pig bed cut in it. Metal comes down each stair into a sow
   (the trunk along the side) and every machine has its own pig (a runner to its pad): before each of its strikes a slug
   of light leaves in time to arrive on the note. Behind the stage the floor is iron plate, and under the ball it is a
   well. Round the edge, outside every footprint, the tools of the place. */
import * as THREE from 'three';
import { Bag, slab, bar, rod, forgeMat, at, F, PIT, NOISE, HEAT, LIT, OUT } from './furnace-light.js';
import { SUN, STEPS } from './furnace-score.js';
import { basin } from './furnace-falls.js';
export const MAX_PAD = 16, WELL = 41, SOW = 41.5, SLUG = 46;
const FRAG = /* glsl */`varying vec3 vW; uniform vec4 uPad[${MAX_PAD}]; uniform vec3 uPadC[${MAX_PAD}]; uniform int uNP; uniform vec4 uDrain; uniform float uSow; ${NOISE} ${HEAT} ${LIT}
  void main(){ vec2 p = vW.xz; if (distance(p, vec2(${SUN.x.toFixed(1)}, ${SUN.z.toFixed(1)})) < ${WELL.toFixed(1)}) discard; vec3 V = normalize(cameraPosition - vW); float px = max(fwidth(p.x) + fwidth(p.y), 1e-3), fine = 1. - smoothstep(.1, .5, px);
    float iron = smoothstep(43.6, 44., abs(p.x)); iron = max(iron, smoothstep(-32., -33., p.y)); iron = max(iron, smoothstep(47., 48., p.y));
    float n1 = vn(vec3(p * .13, 1.)), n2 = vn(vec3(p * .9, 2.)), n3 = vn(vec3(p * 5., 3.));
    // sand: raked lines that swirl round what stands in it
    float sw = p.x * .8 + 3.2 * vn(vec3(p * .055, 7.)) * 3.; float rk = sin(sw * 5.2 + p.y * .9); vec3 Ns = normalize(vec3(cos(sw * 5.2 + p.y * .9) * .26 * fine + (n2 - .5) * .35, 1., (n3 - .5) * .35 * fine + (vn(vec3(p * .9, 9.)) - .5) * .35)); vec3 aS = vec3(.050, .044, .043) * (.62 + .55 * n1 + .22 * rk * fine + .25 * (n3 - .5)); float flake = step(.985, h2(floor(p * 34.))) * fine * fine;
    // iron plate: big squares, checkered, worn
    vec2 pl = abs(fract(p / 7.) - .5); float seam = smoothstep(.480, .492, max(pl.x, pl.y)); vec2 ck = fract(vec2(p.x + p.y, p.x - p.y) * .9) - .5; float chk = smoothstep(.30, .22, abs(ck.x)) * smoothstep(.12, .06, abs(ck.y)) * fine; vec3 aI = vec3(.052, .050, .056) * (.6 + .6 * n1 + .5 * chk) * (1. - .7 * seam); aI = mix(aI, vec3(.09, .05, .032), smoothstep(.55, .8, n2 * .6 + n1 * .5) * .6); vec3 Ni = normalize(vec3((n2 - .5) * .10 + ck.x * chk * .5, 1., (vn(vec3(p * .9, 9.)) - .5) * .10));
    vec3 N = normalize(mix(Ns, Ni, iron)), alb = mix(aS, aI, iron); vec3 c = lit(vW, N, V, alb, mix(.42 - .12 * n1, .15 + .16 * n2, iron), mix(.10 + .5 * flake, .34 * (1. - seam), iron));
    for (int i = 0; i < ${MAX_PAD}; i++){ if (i >= uNP) break; vec2 d = p - uPad[i].xy; float r = uPad[i].z; c += alb * uPadC[i] * exp(-dot(d, d) / (r * r)) * 7.; }
    float sd = abs(abs(p.x) - ${SOW.toFixed(1)}); c += alb * heat(.75) * uSow * exp(-sd * .55) * smoothstep(-24., -14., p.y) * smoothstep(40., 30., p.y) * 5.;
    float wd = distance(p, vec2(${SUN.x.toFixed(1)}, ${SUN.z.toFixed(1)})) - ${WELL.toFixed(1)}; c += alb * heat(.2 + .6 * uHeat) * uHeat * exp(-wd * .12) * 2.;
    float dd = distance(p, uDrain.xy); c += alb * vec3(1., .68, .28) * uDrain.z * exp(-dd * dd / 14.) * 3.5;
    gl_FragColor = vec4(air(c, vW), 1.); ${OUT} }`;
const VW = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
/* a runner: one flat strip that is a channel: metal in the middle, a lip of sand each side, light on the sand beyond.
   aR: across −1..1, the way still to go to the pad (u), whose it is */
const RUN_F = /* glsl */`varying vec3 vW, vR; uniform vec4 uRun[${MAX_PAD + 2}]; ${NOISE} ${HEAT} ${LIT}
  void main(){ int i = int(vR.z + .5); vec4 S = uRun[i]; float go = vR.y, tap = i == ${MAX_PAD - 1} ? 1. : 0., a = abs(vR.x) / mix(1., mix(.42, 1., smoothstep(0., 7., go)), tap); float slug = exp(-pow((go - S.y) / 1.7, 2.)) * S.z + .55 * S.z * exp(-max(0., go - S.y) / 7.) * step(S.y, go), lvl = max(S.x * (.75 + .25 * vn(vec3(go * .7 + uT * 3., vR.z, 1.))), 0.);
    float e = .20 + .035 * vn(vec3(go * 1.3, vR.z * 7., 2.)), in_ = 1. - smoothstep(e - .02, e + .01, a); float n = vn(vec3(vW.xz * 2.6 + vec2(0., 0.), uT * .8)); float T = .20 + .55 * lvl + .55 * slug + .16 * (n - .5); T *= smoothstep(.0, .12, uHeat + S.w) * (1. - tap * uCold); vec3 m = heat(T) * (1. + .5 * slug);
    vec3 V = normalize(cameraPosition - vW); vec3 crust = lit(vW, normalize(vec3((n - .5) * .3, 1., (vn(vec3(vW.xz * 2.6, 5.)) - .5) * .3)), V, vec3(.05), .10, .6); m = max(m, crust); float run = vn(vec3(go * 1.1 + uT * 2.6, vR.x * 9., 3.)), run2 = vn(vec3(go * .35 + uT * 1.5, vR.x * 4., 8.)); m += S.w * vec3(.50, .60, .74) * smoothstep(.0, .5, uCold) * (.10 + .95 * run * run + .35 * run2) * (1. - .55 * smoothstep(.0, .22, a));   // (moonlight, running to the tap hole)
    float lip = smoothstep(e + .01, e + .05, a) * (1. - smoothstep(.40, .50, a)); vec3 sand = lit(vW, normalize(vec3(sign(vR.x) * (a < .36 ? -.9 : .9), 1., 0.)), V, vec3(.062, .054, .052), .5, .06) + vec3(.09, .05, .03) * heat(T) * (a < .36 ? 2.6 : .4);
    float glow = exp(-(a - .3) * 5.) * (1. - smoothstep(.7, 1., a)); vec3 g = heat(T * .85) * glow * .16 * smoothstep(.3, .6, T);
    float al = max(in_, lip); vec3 c = mix(sand, m, in_) * al + g * (1. - al); gl_FragColor = vec4(mix(c, air(c, vW), al), al); ${OUT} }`;
export function makeFloor(U){
  const group = new THREE.Group(); group.name = 'furnace:floor';
  const u = { uPad: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector4(0, 0, 1, 1)) }, uPadC: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector3()) }, uNP: { value: 0 }, uDrain: { value: new THREE.Vector4(4.5, 6, 0, 0) }, uSow: { value: 0 } };
  const fl = new THREE.Mesh(new THREE.CircleGeometry(PIT.R, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: VW, fragmentShader: FRAG })); fl.position.set(PIT.x, F, PIT.z); group.add(fl);
  // the well: a kerb, a brick throat, and the melt far down
  const iron = forgeMat(U, { col: [.07, .066, .07], rg: .26, f0: .34, rust: .5, scale: .4 }), brick = forgeMat(U, { col: [.10, .062, .046], rg: .6, f0: .05, rust: .4, scale: .3, side: THREE.BackSide, plates: 3 }), cast = forgeMat(U, { col: [.055, .052, .056], rg: .36, f0: .24, rust: .55, scale: .6 }), hot = { value: 0 }, warm = forgeMat(U, { col: [.07, .06, .058], rg: .4, f0: .15, rust: .4, scale: .7, hot });
  const K = new Bag(); K.add(new THREE.LatheGeometry([[WELL - .6, -3], [WELL - .6, .9], [WELL, 1.4], [WELL + 2.4, 1.4], [WELL + 3, .9], [WELL + 3.2, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 96), at(SUN.x, F, SUN.z)); for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; K.add(new THREE.CylinderGeometry(.3, .3, .3, 6), at(SUN.x + Math.cos(a) * (WELL + 1.2), F + 1.5, SUN.z + Math.sin(a) * (WELL + 1.2))); bar(K, [SUN.x + Math.cos(a) * (WELL + 2.6), F + 1, SUN.z + Math.sin(a) * (WELL + 2.6)], [SUN.x + Math.cos(a) * (WELL + 2.6), F + 3.2, SUN.z + Math.sin(a) * (WELL + 2.6)], .14); } for (const y of [2.1, 3.1]) K.add(new THREE.TorusGeometry(WELL + 2.6, .08, 5, 96).rotateX(Math.PI / 2), at(SUN.x, F + y, SUN.z)); group.add(new THREE.Mesh(K.geo(), iron));
  const throat = new THREE.Mesh(new THREE.CylinderGeometry(WELL - .5, WELL - .5, 44, 72, 1, true), brick); throat.position.set(SUN.x, F - 22, SUN.z); group.add(throat);
  const melt = new THREE.Mesh(new THREE.CircleGeometry(WELL - .5, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VW, fragmentShader: `varying vec3 vW; ${NOISE} ${HEAT} ${LIT} void main(){ float n = fbm(vec3(vW.xz * .12, uT * .12)), m = fbm(vec3(vW.xz * .4 + n * 3., uT * .2)); float T = (.35 + .7 * uHeat) * mix(.45, 1.05, smoothstep(.40, .60, m)) * smoothstep(0., .1, uHeat); gl_FragColor = vec4(air(heat(T) * .9 + vec3(.01), vW), 1.); ${OUT} }` })); melt.position.set(SUN.x, F - 43, SUN.z); group.add(melt);

  // the tools of the place: all outside the stage (|x| > 44), so nothing of them is ever in a machine's way
  const T = new Bag(), W = new Bag(), CAST = new Bag();
  const lathe = pts => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const ladle = (x, z, s, yaw) => { const m = at(x, F, z, 0, yaw, 0, s); const Q = (g, k, h = 0) => W.add(g, k.premultiply(m), h); Q(lathe([[0, 1.6], [2.6, 1.8], [3.3, 6.6], [3.6, 6.7], [3.6, 7.2], [3.1, 7.2], [2.9, 6.4], [2.3, 5.4], [0, 5.3]]), at(0, 0, 0), (a, y, c) => 0); Q(new THREE.CircleGeometry(2.7, 28).rotateX(-Math.PI / 2), at(0, 6.1, 0), 1); for (const y of [3, 5]) Q(new THREE.CylinderGeometry(3.05 + y * .04, 3 + y * .04, .6, 28, 1, true), at(0, y, 0)); for (const k of [-1, 1]){ Q(slab(.6, 5.6, 1.6, .12), at(k * 4, 3.6, 0)); Q(new THREE.CylinderGeometry(.5, .5, 1.6, 12).rotateZ(Math.PI / 2), at(k * 3.7, 5.2, 0)); } Q(slab(9.4, .8, 6, .2), at(0, 1.1, 0)); for (const a of [-1, 1]) for (const b of [-1, 1]) Q(new THREE.CylinderGeometry(.8, .8, .5, 18).rotateZ(Math.PI / 2), at(a * 3.6, .8, b * 2.1)); };
  ladle(-53, 16, 1.25, .3); ladle(-56, 33, 1, -.2); ladle(54, 24, 1.25, -.35); ladle(66, 4, 1.4, .8); ladle(-72, -6, 1.4, -.6);
  for (const s of [-1, 1]) for (const dx of [-3.6, 3.6]) bar(T, [s * 54 + dx, F + .12, -14], [s * 54 + dx, F + .12, 70], .28, .3);      // (their rails)
  for (const s of [-1, 1]) for (let z = -14; z < 70; z += 3) T.add(new THREE.BoxGeometry(9.6, .16, .8), at(s * 54, F + .06, z));
  const ingots = (x, z, n, yaw) => { const m = at(x, F, z, 0, yaw, 0); for (let l = 0; l < n; l++) for (let k = 0; k < n - l; k++) CAST.add(slab(1.5, 1, 6.4, .22), at((k - (n - l - 1) / 2) * 1.75, .5 + l * 1.02, (l * .7) % .5).premultiply(m)); }; ingots(-47, 27, 5, .2); ingots(48, 40, 6, -.3); ingots(49, 10, 4, 1.3); ingots(-48, 46, 5, -.5); ingots(64, 34, 6, .2); ingots(-66, 20, 6, .1);
  for (const [x, z, h] of [[47, -2, 5], [-46.5, 6, 4.4], [61, 48, 6], [-63, 44, 6]]) for (let k = 0; k < 3; k++){ CAST.add(slab(3.4, h, 3.4, .4), at(x + k * 1.2, F + h / 2, z + k * 4.2)); CAST.add(slab(4, .7, 4, .15), at(x + k * 1.2, F + h * .8, z + k * 4.2)); }
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++){ const x = s * 45.6, z = 50 + k * .9; rod(T, [x, F, z], [x - s * .8, F + 8 + (k % 3), z + .2], .13, 6); }
  // cranes: two bridges across the shaft, with hooks on long chains, clear of the stage
  const link = new THREE.TorusGeometry(.62, .17, 6, 12).scale(.72, 1.3, 1), CH = []; const chain = (x, z, y0, y1) => { let i = 0; for (let y = y0; y < y1; y += 1.35) CH.push(at(x, y, z, 0, (i++ % 2) * Math.PI / 2, 0)); };
  for (const [z, y] of [[-46, 116], [34, 96]]){ const w = Math.sqrt(PIT.R ** 2 - (z - PIT.z) ** 2) - 6; for (const dz of [-3, 3]) T.add(slab(2 * w, 4.4, 1.6, .2), at(PIT.x, y, z + dz)); for (const x of [-70, -31, 34, 66]){ T.add(slab(9, 3.4, 9, .4), at(x, y + 3.6, z)); rod(T, [x, y + 3.6, z - 4.6], [x, y + 3.6, z + 4.6], 1.9, 18); const low = 34 + 16 * Math.abs(Math.sin(x * 1.7 + z)); chain(x - 1, z, low + 4, y); chain(x + 1, z, low + 4, y); T.add(slab(3.4, 4, 1.6, .4), at(x, low + 3, z)); T.add(new THREE.TorusGeometry(1.5, .42, 8, 20, Math.PI * 1.45).rotateZ(-Math.PI * .72), at(x, low - .6, z)); } }
  const chains = new THREE.InstancedMesh(link, iron, CH.length); CH.forEach((m, i) => chains.setMatrixAt(i, m)); group.add(chains);
  group.add(new THREE.Mesh(T.geo(), iron), new THREE.Mesh(CAST.geo(), cast), new THREE.Mesh(W.geo(), warm));

  // THE RUNNERS (a constant buffer: place() refills it)
  const MAXV = 6 * 1500, rp = new Float32Array(MAXV * 3), rr = new Float32Array(MAXV * 3), rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('aR', new THREE.BufferAttribute(rr, 3)); rg.setDrawRange(0, 0);
  const run = Array.from({ length: MAX_PAD + 2 }, () => new THREE.Vector4()), rm = new THREE.Mesh(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, uRun: { value: run } }, vertexShader: 'attribute vec3 aR; varying vec3 vR, vW; void main(){ vR = aR; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: RUN_F })); rm.renderOrder = 1; rm.name = 'furnace:runners'; group.add(rm);
  let len = [];
  /** paths: [{ id, pts: [[x, z]…] }] from the sow to the pad */
  function lay(paths){ let v = 0; len = []; const HWID = 2.5;
    for (const { id, pts, w = HWID } of paths){ const P = []; for (let i = 0; i < pts.length - 1; i++){ const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.2)); for (let k = i ? 1 : 0; k <= n; k++) P.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
      for (let pass = 0; pass < 6; pass++) for (let i = 1; i < P.length - 1; i++) P[i] = [(P[i - 1][0] + 2 * P[i][0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * P[i][1] + P[i + 1][1]) / 4];
      const go = new Array(P.length).fill(0); for (let i = P.length - 2; i >= 0; i--) go[i] = go[i + 1] + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); len[id] = go[0];
      const side = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * w, (b[0] - a[0]) / l * w]; };
      for (let i = 0; i < P.length - 1 && v + 6 <= MAXV; i++){ const s0 = side(i), s1 = side(i + 1), y = F + .035 + .004 * (id % 5); const C = [[P[i], s0, -1, go[i]], [P[i], s0, 1, go[i]], [P[i + 1], s1, 1, go[i + 1]], [P[i], s0, -1, go[i]], [P[i + 1], s1, 1, go[i + 1]], [P[i + 1], s1, -1, go[i + 1]]]; for (const [p, s, k, g] of C){ rp[v * 3] = p[0] + s[0] * k; rp[v * 3 + 1] = y; rp[v * 3 + 2] = p[1] + s[1] * k; rr[v * 3] = k; rr[v * 3 + 1] = g; rr[v * 3 + 2] = id; v++; } } }
    rg.attributes.position.needsUpdate = rg.attributes.aR.needsUpdate = true; rg.setDrawRange(0, v); }
  group.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { group, u, run, hot, lay, length: id => len[id] ?? 0, foot: s => { const b = basin(s, STEPS - 1); return [b[0], b[2] + 6]; } };
}
