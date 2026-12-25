import * as THREE from 'three';
import { ORR, NOISE, SKY, TAIL, VWORLD, litMat, weld, gearRing, bar, far, f1, v3 } from './orrery-light.js';
import { N_DRUM, MAX_JEWEL, N_MOON, smooth } from './orrery-score.js';
/* ============================================================
   JUPITER, a machine 840 u across: thirteen latitude drums in marbled enamel, every colour fenced from the next by a
   gold wire (cloisonné), a toothed brass ring in every seam with a furnace behind it; carnelians set in by the hymn;
   the Great Red Spot, a cabochon; four moons on wires; a brass meridian to read the tune against; all standing in a
   ring of brass with eight claws. What you see of it at night is a hole in the stars.
   Local frame: the globe's centre, its face toward the stage is +z. No motion here is made up: orrery-score.js.
   ============================================================ */
const D2R = Math.PI / 180, R = ORR.R, H = 12.4 * D2R;                                  // (a drum's height; the caps take the rest)
export const latOf = i => (i - 6) * H;
const edges = i => i === 0 ? [-Math.PI / 2, latOf(1) - H / 2] : i === N_DRUM - 1 ? [latOf(N_DRUM - 2) + H / 2, Math.PI / 2] : [latOf(i) - H / 2, latOf(i) + H / 2];
export const drumR = i => R + (i % 2 ? 6 : 0);
// the enamel: ground, second, accent, per drum (south to north): umber caps, cream zones, rust and apricot belts
const ENAMEL = [
  [0x5d6272, 0x3d4254, 0x9aa0a8], [0xb39a78, 0x7b6050, 0xe2d2b2], [0xd8c29c, 0xa67d58, 0xf2e4c8], [0x9c4a2c, 0xcf8650, 0x5a2016], [0xe9d3a8, 0xc98f5a, 0xfaf0da], [0xb5522c, 0xe0a066, 0x6c2418],
  [0xf0dfba, 0xdcae74, 0xfff6e2], [0xc8662f, 0x7d2c1a, 0xf0b878], [0xeed8b0, 0xcf9a62, 0xfbf1dc], [0x8f4a34, 0xc98a5c, 0x54231c], [0xd9c6a4, 0xa2856c, 0xf0e4ce], [0x93806f, 0x5f5a62, 0xc8b89c], [0x4c5468, 0x323a4e, 0x8c94a0],
].map(l => l.map(h => new THREE.Color(h)));

export const GLOBE_LIGHT = /* glsl */`
  uniform vec4 uMoon[4]; uniform float uIgn; uniform vec3 uIgnA;
  /* how much of the sun a point of the globe gets: the four moons' shadows, and (in the hymn's first bar) the light on its way round */
  float sunAt(vec3 P, vec3 L){ float s = 1.; for (int j = 0; j < 4; j++){ vec3 d = uMoon[j].xyz - P; float b = dot(d, L); if (b > 0.){ float q = length(d - L * b); s *= mix(.10, 1., smoothstep(uMoon[j].w * .72, uMoon[j].w * 1.3, q)); } } return s; }
  float lit01(vec3 P){ vec3 e = (P - uJup) / ${R.toFixed(1)}; return smoothstep(uIgn + .12, uIgn - .12, dot(e, uIgnA)); }`;

export function makeJupiter(U, floor){
  const group = new THREE.Group(); group.name = 'jupiter';
  const globe = new THREE.Group(); globe.rotation.set(5 * D2R, 0, -5 * D2R); group.add(globe);
  const u = { uAng: { value: new Float32Array(N_DRUM) }, uSing: { value: new Float32Array(N_DRUM) }, uMoon: { value: Array.from({ length: N_MOON }, () => new THREE.Vector4(0, 0, 0, 1)) }, uIgn: f1(-1.4), uIgnA: v3(.8, .6, 0), uSeam: f1(.1), uDay: f1(0), uRib: f1(0), uWake: f1(1),
    uA: { value: ENAMEL.map(c => c[0]) }, uB: { value: ENAMEL.map(c => c[1]) }, uC: { value: ENAMEL.map(c => c[2]) }, uSpotG: f1(0) };
  const SPIN = /* glsl */`uniform float uAng[${N_DRUM}]; vec3 spin(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }`;

  // ---- the drums ----
  { const pos = [], nor = [], at = [], ix = [], SEG = 288; let o = 0;
    for (let i = 0; i < N_DRUM; i++){ const [l0, l1] = edges(i), cap = i === 0 || i === N_DRUM - 1, n = cap ? 14 : 9, r = drumR(i);
      for (let k = 0; k <= n; k++){ const v = k / n, lat = l0 + (l1 - l0) * v, e = Math.min(v, 1 - v) * (l1 - l0) * r, q = Math.max(0, 1 - e / 7), rr = r - 7 * q * q, tilt = (v < .5 ? 1 : -1) * -q * .9;
        for (let j = 0; j <= SEG; j++){ const a = j / SEG * Math.PI * 2, nl = lat + tilt * (cap && (i ? v > .5 : v < .5) ? 0 : 1); const rs = cap && (i ? v > .5 : v < .5) ? r : rr;
          pos.push(Math.sin(a) * Math.cos(lat) * rs, Math.sin(lat) * rs, Math.cos(a) * Math.cos(lat) * rs); nor.push(Math.sin(a) * Math.cos(nl), Math.sin(nl), Math.cos(a) * Math.cos(nl)); at.push(i, v * 2 - 1, (l1 - l0) * r); } }
      for (let k = 0; k < n; k++) for (let j = 0; j < SEG; j++){ const a = o + k * (SEG + 1) + j, b = a + SEG + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } o += (n + 1) * (SEG + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, fog: false,
      vertexShader: `${SPIN} attribute vec3 aD; varying vec3 vP, vN, vL, vD; void main(){ float a = uAng[int(aD.x + .5)]; vL = position; vD = aD; vec4 w = modelMatrix * vec4(spin(position, a), 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * spin(normal, a)); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${NOISE} ${SKY} ${GLOBE_LIGHT} varying vec3 vP, vN, vL, vD;
        /* noise that stops where a pixel does: f = how much of a noise cell one pixel covers */
        float fb(vec3 p, float f){ float s = 0., a = .5, w = 0.; for (int i = 0; i < 4; i++){ float k = a * smoothstep(.75, .30, f); s += k * vn3(p) + (a - k) * .5; p = p.zxy * 2.03 + 17.1; a *= .5; f *= 2.03; } return s / .9375; }
        uniform vec3 uA[${N_DRUM}], uB[${N_DRUM}], uC[${N_DRUM}]; uniform float uSing[${N_DRUM}], uSeam, uDay, uRib, uWake;
        void main(){ int id = int(vD.x + .5); vec3 cA = uA[id], cB = uB[id], cC = uC[id]; float sg = uSing[id], v = vD.y, fi = vD.x; vec3 dl = normalize(vL); float cl = length(dl.xz);
          float px = length(fwidth(vP)) * .72;                                               // (one pixel, in units of the globe)
          // the marbling: slow noise bent by noise, drawn out along the turning
          vec3 q = dl * vec3(5.2, 19., 5.2) + fi * 7.3; float t = uT * .010;
          float pf = px / ${R.toFixed(1)} * 14.; float w1 = fb(q * .8 + vec3(0., t, 0.), pf * .8), w2 = fb(q * 1.25 + vec3(9., 2.6 * w1 - t, 4.), pf * 1.4);
          vec3 q2 = q + vec3(1.9 * (w2 - .5), 2.6 * (w1 - .5) * 2., 1.9 * (w1 - .5)); float amp = .75 + .55 * mod(fi, 2.);
          float w3 = fb(q2 * .95, pf * 1.6), h = v * .62 + amp * 2.1 * (w3 - .5) + .55 * (w2 - .5);
          float fine = fb(q2 * vec3(2.6, 5., 2.6), pf * 6.5) - .5;
          vec3 c = mix(cA, cB, smoothstep(.02, .16, h)); c = mix(c, cC, smoothstep(-.20, -.34, h)); c = mix(c, mix(cB, cC, .5) * .8, smoothstep(.44, .56, h));
          c *= 1. + .55 * fine; { float lu = dot(c, vec3(.3, .55, .15)); c = max(vec3(0.), mix(vec3(lu), c, 1.28)) * (.40 + .52 * lu); } c = mix(c, c * vec3(1.05, .93, .84), smoothstep(.5, .62, w1) * .7);
          // gold wire along the borders of the colours: as thick as wire is, never thinner than a pixel
          float gh = max(fwidth(h), 1e-4), ax = max(1.05, px * .75), hit = 0.; for (int k = 0; k < 3; k++){ float lv = k == 0 ? .09 : k == 1 ? -.27 : .50; float du = abs(h - lv); hit = max(hit, (1. - smoothstep(.016, .016 + max(gh * 1.3, .006), du)) * min(1., .03 / max(gh, .001)));}
          // panels: a seam every 24 degrees with its rivets; one gold rib a drum, all in line only at the start and on the last chord
          float lon = atan(dl.x, dl.z), Rl = ${R.toFixed(1)} * cl, pa = abs(fract(lon / .418879 + .5) - .5) * .418879 * Rl, seam = 1. - smoothstep(.5, 1.1 + px, pa);
          float edge = (1. - abs(v)) * vD.z * .5, rv = length(vec2(pa - 3.4, (fract((v * .5 + .5) * floor(vD.z / 8.)) - .5) * 8.)), riv = 1. - smoothstep(.6, 1.0 + px, rv);
          float rib = 1. - smoothstep(2.4, 3.0 + px, abs(lon) * Rl), trim = 1. - smoothstep(4.2, 5. + px, edge);
          c *= 1. - .42 * seam; float gold = clamp(max(max(hit * .85, riv * .8), max(rib, trim * .9)), 0., 1.);
          vec3 N = normalize(vN); float bmp = h * 1.6 + fine * .5; vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1); vec3 sG = sign(det) * (dFdx(bmp) * r1 + dFdy(bmp) * r2); N = normalize(abs(det) * N - min(1., .55 / max(px, .1)) * .7 * sG);
          vec3 V = normalize(cameraPosition - vP), L = normalize(uSunP - uJup), G = normalize(vN); float nv = max(dot(G, V), 0.), g0 = dot(G, L), nl = dot(N, L);
          float day = smoothstep(-.05, .28, g0) * clamp(.25 + .95 * nl, 0., 1.2) * sunAt(vP, L) * lit01(vP), warm = 1. - smoothstep(.0, .42, g0);
          vec3 sun = uSunJ * mix(vec3(1.), vec3(1.25, .62, .30), warm * .8) * day;
          vec3 goldA = vec3(1., .66, .27), rf = reflect(-V, N);
          vec3 body = c * sun * mix(.42, 1., pw(nv, .55)) * .74 + c * vec3(.028, .024, .060) * (.35 + .65 * nv) * uWake;        // (its night is never black: a faint violet body)
          body += sun * (pw(max(dot(rf, L), 0.), 42.) * .16 + pw(max(dot(rf, L), 0.), 7.) * .035);                          // (fired enamel: a gloss)
          vec3 met = goldA * (sun * (.42 + 1.1 * pw(max(dot(rf, L), 0.), 9.)) + (skyCol(rf) * .22 + vec3(.020, .014, .010)) * uWake);
          body = mix(body, met, gold) + vec3(.0035, .0035, .0085) * (1. - uWake);
          // the drum that sings: a furnace in both its seams, and a light under the enamel
          float s2 = sg * sg, fz = max(0., vP.z - uJup.z) / ${R.toFixed(1)}; body += vec3(1., .42, .10) * (exp(-edge / 3.2) * (uSeam + 2.6 * sg) + exp(-edge / 16.) * .34 * sg) + c * vec3(1., .72, .42) * s2 * .30 * nv * (1. - .5 * uDay);
          body += goldA * rib * uRib * 1.5;
          gl_FragColor = vec4(clamp(body, 0., 6.), 1.);${TAIL}
        }` });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'drums'; mesh.frustumCulled = false; globe.add(mesh); }

  // ---- the furnace inside: what you see through a seam (and why no star shines through the hole) ----
  { const m = new THREE.Mesh(new THREE.SphereGeometry(R - 11, 96, 64), new THREE.ShaderMaterial({ uniforms: u, fog: false, vertexShader: 'varying vec3 vL; void main(){ vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uSing[${N_DRUM}], uSeam, uWake; varying vec3 vL; void main(){ float x = asin(clamp(vL.y / ${(R - 11).toFixed(1)}, -1., 1.)) / ${H.toFixed(6)} + 6.5; int a = clamp(int(x + .5), 0, ${N_DRUM - 1}), b = max(a - 1, 0); gl_FragColor = vec4(vec3(1., .42, .10) * (uSeam * .5 + 1.5 * max(uSing[a], uSing[b])) + vec3(.004, .004, .008) * uWake, 1.);${TAIL}\n }` })); m.name = 'furnace'; globe.add(m); }

  // ---- a toothed ring in every seam, turning with the drum above it ----
  const SPUN = (glow, o = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...u, uAlb: { value: new THREE.Color(o.color ?? 0xd09a48) } }, fog: false,
    vertexShader: `${SPIN} attribute float aI; varying vec3 vP, vN; varying float vI; void main(){ float a = uAng[int(aI + .5)]; vI = aI; vec4 w = modelMatrix * vec4(spin(position, a), 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * spin(normal, a)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${NOISE} ${SKY} ${GLOBE_LIGHT} uniform vec3 uAlb; uniform float uSing[${N_DRUM}], uSeam, uWake; varying vec3 vP, vN; varying float vI;
      void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP), L = normalize(uSunP - uJup), R = reflect(-V, N), G = normalize(vP - uJup); float g0 = dot(G, L), day = smoothstep(-.05, .25, g0) * sunAt(vP, L) * lit01(vP); vec3 sun = uSunJ * mix(vec3(1.), vec3(1.25, .62, .30), .8 * (1. - smoothstep(0., .42, g0))) * day;
        vec3 c = uAlb * (sun * (.18 + .55 * max(dot(N, L), 0.) + 1.6 * pw(max(dot(R, L), 0.), 12.)) + (skyCol(R) * .30 + vec3(.012, .010, .014)) * (.25 + .75 * uWake)); int a = int(vI + .5), b = max(0, a - 1); float s = max(uSing[a], uSing[b]);
        c += vec3(1., .42, .10) * (uSeam * .30 + s * .85) * (.4 + .6 * abs(N.y)); ${glow || ''}
        gl_FragColor = vec4(c, 1.);${TAIL}
      }` });
  { const G = [], I = []; for (let i = 1; i < N_DRUM; i++){ const l = i === 1 ? edges(0)[1] : edges(i)[0], y = Math.sin(l) * (R + 2), r = Math.cos(l) * (R + 2), n = Math.round(r * Math.PI * 2 / 21), g = gearRing(r - 9, r + 6.5, r + 14, n, y - 2.6, y + 2.6, .7); I.push([i, g.attributes.position.count]); G.push(g); }
    const g = weld(G), a = new Float32Array(g.attributes.position.count); let o = 0; for (const [i, n] of I){ a.fill(i, o, o + n); o += n; } g.setAttribute('aI', new THREE.BufferAttribute(a, 1)); g.deleteAttribute('color'); g.deleteAttribute('uv'); const m = new THREE.Mesh(g, SPUN()); m.name = 'teeth'; m.frustumCulled = false; globe.add(m); }

  // ---- the stones: a carnelian a note, set in its drum ----
  const jw = new THREE.InstancedBufferGeometry();
  { const s = new THREE.SphereGeometry(1, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2); jw.index = s.index; jw.setAttribute('position', s.attributes.position); }
  const jA = new THREE.InstancedBufferAttribute(new Float32Array(MAX_JEWEL * 4), 4), jT = new THREE.InstancedBufferAttribute(new Float32Array(MAX_JEWEL * 4), 4), jS = new THREE.InstancedBufferAttribute(new Float32Array(MAX_JEWEL * 4), 4);
  jw.setAttribute('aA', jA); jw.setAttribute('aT', jT); jw.setAttribute('aS', jS); jw.instanceCount = 0;
  const stones = new THREE.Mesh(jw, new THREE.ShaderMaterial({ uniforms: { ...U, ...u, uTau: f1(), uOut: f1(1) }, fog: false,
    vertexShader: `${SPIN} attribute vec4 aA, aT, aS; uniform float uTau; varying vec3 vP, vN, vQ; varying vec4 vS; varying float vGl;
      float env(float t0, float h){ float x = uTau - t0; return x < 0. ? 0. : min(1., x / .06) * (x < h ? 1. - .3 * x / max(.1, h) : .7 * exp(-(x - h) / .9)); }
      void main(){ int i = int(aA.x + .5); float lon = aA.y + uAng[i], lat = aA.z, r = aA.w, big = aS.z, g = big > .5 ? 1. : smoothstep(-.04, .16, uTau - aT.x);
        vec3 n = vec3(sin(lon) * cos(lat), sin(lat), cos(lon) * cos(lat)), e = vec3(cos(lon), 0., -sin(lon)), k = vec3(-sin(lon) * sin(lat), cos(lat), -cos(lon) * sin(lat));
        vec3 sz = vec3(aS.xy * g, (big > .5 ? 13. : 8.5) * g), p = n * (r - 1.2) + e * position.x * sz.x + k * position.y * sz.y + n * position.z * sz.z;
        p -= n * (position.x * position.x * sz.x * sz.x) / (2. * r);                          // (it follows the drum's curve)
        vec3 nn = normalize(e * position.x / max(sz.x, .01) + k * position.y / max(sz.y, .01) + n * position.z / max(sz.z, .01));
        vQ = position; vS = vec4(aS.xyz, aS.w); vGl = max(env(aT.x, aT.y), env(aT.z, aT.w)); vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * nn); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${NOISE} ${SKY} ${GLOBE_LIGHT} varying vec3 vP, vN, vQ; varying vec4 vS; varying float vGl; uniform float uDay, uOut;
      void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP), L = normalize(uSunP - uJup), rf = reflect(-V, N), G = normalize(vP - uJup); float g0 = dot(G, L), day = smoothstep(-.05, .28, g0) * sunAt(vP, L) * lit01(vP); vec3 sun = uSunJ * mix(vec3(1.), vec3(1.25, .62, .3), .8 * (1. - smoothstep(0., .42, g0))) * day;
        float q = length(vQ.xy), rim = smoothstep(vS.z > .5 ? .90 : .84, vS.z > .5 ? .92 : .87, q), nv = max(dot(N, V), 0.);
        float an = atan(vQ.y, vQ.x), sw = .5 + .5 * sin(an * 2. - 9. * q + (vS.z > .5 ? -uT * .22 : 0.) + 3. * vn3(vec3(vQ.xy * 5., vS.w)));
        vec3 st = mix(mix(vec3(.62, .085, .035), vec3(1., .30, .08), sw * .7), mix(vec3(.30, .012, .012), vec3(.86, .085, .035), sw), step(.5, vS.z)), deep = mix(st, st * .45, q * q);
        vec3 c = deep * (sun * (.50 + .5 * max(dot(N, L), 0.)) + vec3(.035, .022, .03)) + sun * pw(max(dot(rf, L), 0.), 60.) * 1.1 + skyCol(rf) * .10 * pw(1. - nv, 3.);
        float gl = vGl * uOut, bg = step(.5, vS.z); c += mix(mix(vec3(1., .34, .07), vec3(1., .80, .42), gl * (1. - q * .75)) * (1.9 - 1.2 * q), mix(vec3(.42, .012, .006), vec3(1.25, .20, .035), sw * sw), bg) * gl + st * .11 * uOut * (1. - uDay) * smoothstep(1., .2, q);       // (sung, it burns; afterwards it keeps an ember)
        vec3 met = vec3(1., .66, .27) * (sun * (.40 + 1.2 * pw(max(dot(rf, L), 0.), 8.)) + skyCol(rf) * .3 + vec3(.02, .013, .008) + vec3(1., .5, .16) * gl * .8);
        gl_FragColor = vec4(mix(c, met, rim), 1.);${TAIL}
      }` })); stones.name = 'stones'; stones.frustumCulled = false; globe.add(stones);

  // ---- the air: a thin shell, brightest where the light grazes it ----
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.030, 160, 96), new THREE.ShaderMaterial({ uniforms: { ...U, ...u, uAir: f1(1) }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `varying vec3 vP, vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${SKY} ${GLOBE_LIGHT} varying vec3 vP, vN; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP), L = normalize(uSunP - uJup); float nv = clamp(dot(N, V), 0., 1.), s = dot(N, L), x = 1. - nv;
      float back = smoothstep(.2, .95, dot(L, -V)), body = pw(x, 5.) * smoothstep(.0, .16, nv) * smoothstep(-.12, .5, s), lx = (nv - .185) / .040, line = exp(-lx * lx) * smoothstep(-.62, .10, s) * (.30 + 3.2 * back * (.45 + .55 * smoothstep(-.3, .35, s)));
      vec3 c = mix(vec3(1., .50, .20), vec3(.62, .72, 1.), smoothstep(.1, .7, s)) * body * .55 + vec3(1., .60, .28) * line; gl_FragColor = vec4(c * uSunJ * lit01(vP), 1.); }` })); air.name = 'air'; air.renderOrder = 3; group.add(air);

  // ---- the brass that holds it: a meridian to read by, the axle, the ring with its claws ----
  const brass = litMat(U, { color: 0xb8823a, rough: .32, grain: .3 }), G = [];
  { const mr = R + 34; G.push(gearRing(mr - 4, mr + 3, mr + 3.01, 180, -2.4, 2.4).rotateX(Math.PI / 2).rotateY(Math.PI / 2));                            // (it stands in the plane of the axis and the eye)
    for (const s of [-1, 1]){ G.push(new THREE.CylinderGeometry(7, 11, 46, 24).translate(0, s * (R + 18), 0)); G.push(new THREE.CylinderGeometry(20, 24, 7, 40).translate(0, s * (R + 5), 0)); } }
  const mer = new THREE.Mesh(weld(G), brass); mer.name = 'meridian'; globe.add(mer);
  const zR = R * R / ORR.D, ri = Math.sqrt(R * R - zR * zR) + 30, ring = [], win = [];
  { const g = gearRing(ri, ri + 34, ri + 44, 168, -11, 11, 2).rotateX(Math.PI / 2); ring.push([g, [1, 1, 1]]);
    ring.push([gearRing(ri + 6, ri + 9, ri + 9.01, 120, 11, 14).rotateX(Math.PI / 2), [1.25, 1.2, 1.1]], [gearRing(ri + 25, ri + 28, ri + 28.01, 120, 11, 14).rotateX(Math.PI / 2), [1.25, 1.2, 1.1]]);
    for (let i = 0; i < 180; i++){ const a = i / 180 * Math.PI * 2, L = i % 15 ? i % 5 ? 4 : 8 : 14, c = Math.cos(a), s = Math.sin(a), r0 = ri + 10; ring.push([bar([s * r0, c * r0, 13], [s * (r0 + L), c * (r0 + L), 13], 1.1, 2), [.32, .30, .34]]); }
    for (let i = 0; i < 8; i++){ const a = (i + .5) / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), P = (r, z) => [s * r, c * r, z]; ring.push([bar(P(ri + 38, 0), P(ri + 8, 30), 16, 16), [1, 1, 1]], [bar(P(ri + 12, 26), P(ri - 26, 20), 12, 12), [1.1, 1.05, 1]], [bar(P(ri - 26, 20), P(ri - 36, 4), 8, 9), [1.2, 1.15, 1.05]], [new THREE.SphereGeometry(8, 20, 14).translate(...P(ri + 20, 27)), [1.2, 1.1, 1]]); }
    for (let i = 0; i < 96; i++) if (i % 12 !== 6){ const a = i / 96 * Math.PI * 2; win.push(new THREE.PlaneGeometry(2.4, 5).rotateZ(-a).translate(Math.sin(a) * (ri + 19), Math.cos(a) * (ri + 19), 11.6)); } }
  const setting = new THREE.Mesh(weld(ring), litMat(U, { color: 0xa87432, rough: .36, grain: .35, vertexColors: true })); setting.name = 'setting'; setting.position.z = zR; group.add(setting);
  const uWin = f1(1), wins = new THREE.Mesh(weld(win), new THREE.ShaderMaterial({ uniforms: { uWin }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uWin; void main(){ gl_FragColor = vec4(vec3(1.5, .82, .34) * uWin, 1.);${TAIL}\n }`, fog: false })); wins.position.z = zR; group.add(wins);

  // ---- four moons on their wires ----
  const MO = [[492, 13, 0xe6c24a, 0xff9a3c], [548, 11, 0xe8e2d2, 0xbfd8ff], [606, 19, 0x9a8f86, 0xd8c8ff], [664, 17, 0x5b5552, 0xffc890]], moons = [], wires = [];
  for (const [r] of MO) wires.push(gearRing(r - .9, r + .9, r + .91, 90, -.9, .9));
  const wire = new THREE.Mesh(weld(wires), litMat(U, { color: 0xd8a858, rough: .3, grain: 0 })); wire.rotation.x = 3 * D2R; globe.add(wire);
  const sph = new THREE.SphereGeometry(1, 48, 32), cr = new THREE.TorusGeometry(1.18, .05, 8, 48).rotateX(Math.PI / 2);
  MO.forEach(([r, s, c, l]) => { const uG = f1(0), m = new THREE.Mesh(sph, litMat(U, { color: c, metal: 0, rough: .8, grain: 0, uniforms: { uG, uGC: { value: new THREE.Color(l) } }, head: 'uniform float uG; uniform vec3 uGC;', alb: `vec3 mq = vU.xyx * vec3(18., 9., 1.); A *= .55 + .9 * fbm3(mq + ${r.toFixed(1)}); { vec3 LJ = normalize(uSunP - uJup); A *= 1.; }`,
      glow: 'A * uSunJ * .7 * max(dot(N, normalize(uSunP - uJup)), 0.) + uGC * uG * (.35 + 1.1 * pw(max(dot(N, normalize(cameraPosition - vP)), 0.), 1.5))' })); m.scale.setScalar(s); const hold = new THREE.Mesh(cr, brass); hold.scale.setScalar(s); globe.add(m, hold); moons.push({ m, hold, uG, r, s }); });
  far(group);

  const _w = new THREE.Vector3(), _x = new THREE.Vector3();
  return { group, globe, u, uWin, ringBottom: -ri - 40, zR, ri,
    score(S){ const J = S.jewels; let n = 0; const put = (i, lon, w, h, t, h1, t2, h2, big, seed) => { jA.setXYZW(n, i, lon, latOf(i), drumR(i)); jT.setXYZW(n, t, h1, t2, h2); jS.setXYZW(n, w, h, big, seed); n++; };
      put(S.spot.i, S.spot.lon - .25, 84, 43, S.spot.t, S.spot.hold, 1e6, 0, 1, 3.3);                                             // (it comes up TO the meridian, and stops: under it, the causeway's head would stand in front of it)
      for (const j of J){ const w = Math.min(46, 9 + 16.5 * j.len), h = Math.min(25, 12 + 5.5 * j.len); put(j.i, j.lon, w, h, j.t, j.hold, j.t2, j.hold2, 0, j.n * 1.7); }
      jw.instanceCount = n; jA.needsUpdate = jT.needsUpdate = jS.needsUpdate = true; },
    /** the azimuth it stands at, its height, the light: everything from the score at songTime t */
    update(S, t, L, on){
      const j = S.jupiter(t), a = -j.az; group.rotation.y = a; group.position.set(Math.sin(j.az) * ORR.D, j.y, ORR.zS - Math.cos(j.az) * ORR.D); group.updateMatrixWorld(true);
      U.uJup.value.copy(group.position); U.uJax.value.set(0, 1, 0).transformDirection(globe.matrixWorld);
      for (let i = 0; i < N_DRUM; i++){ u.uAng.value[i] = S.drum(i, t) % (Math.PI * 2); u.uSing.value[i] = S.sing(i, t); }
      u.uIgn.value = S.ignite(t); const b = S.beats(t); u.uSeam.value = b < S.F.hymn ? 0 : .10 * on; u.uDay.value = L.day; u.uWake.value = .12 + .88 * smooth((b - S.F.pickup) / 14); uWin.value = .25 + .75 * Math.min(1, L.lamp + (b > S.F.hymn ? .15 : 0)) * S.lampOut(1, t);
      u.uRib.value = b > S.F.end ? Math.min(1, (b - S.F.end) * 2) * S.out(t) : 0; stones.material.uniforms.uTau.value = S.tau(t); stones.material.uniforms.uOut.value = S.out(t);
      moons.forEach((o, k) => { const q = S.moon(k, t); _w.set(Math.sin(q) * o.r, 0, Math.cos(q) * o.r).applyEuler(wire.rotation); o.m.position.copy(_w); o.hold.position.copy(_w); o.uG.value = S.guest(k, t); o.m.getWorldPosition(_x); u.uMoon.value[k].set(_x.x, _x.y, _x.z, o.s * 1.5); });
    } };
}
