/* ============================================================
   THE SEA round the tower's waist (its face at plan.js SEA), for the rides that go into it. All of it is a pure function
   of AIR.uTime: the surface (a sum of deep-water waves, w² = g·k, rain rings, one splash), seen from above (it mirrors the
   street's drum and its neon) and from below (Snell's window, and beyond it the mirror); shafts of light, jellyfish, kelp,
   fish, bubbles. Everything soft is hidden in a matte.
   ============================================================ */
import * as THREE from 'three';
import { AIR, SKY_GLSL } from './sky.js';
import { SEA } from './plan.js';
import { rng } from './tower.js';

const WAVES = /* glsl */`
uniform float uTime; uniform vec4 uSplash; uniform vec2 uSpl2;
float hgt(vec2 p){ float h = 0.; const float g = 14.5;
  h += .15 * sin(dot(p, vec2(.20, .09)) + sqrt(g * .22) * uTime) + .11 * sin(dot(p, vec2(-.13, .32)) + sqrt(g * .35) * uTime + 1.) + .07 * sin(dot(p, vec2(.41, -.37)) + sqrt(g * .55) * uTime + 2.3) + .042 * sin(dot(p, vec2(.62, .65)) + sqrt(g * .90) * uTime + 4.) + .020 * sin(dot(p, vec2(-1.2, .9)) + sqrt(g * 1.5) * uTime) + .009 * sin(dot(p, vec2(1.7, 2.0)) + sqrt(g * 2.6) * uTime + 5.) + .0045 * sin(dot(p, vec2(-2.4, 3.3)) + sqrt(g * 4.1) * uTime + .7);
  float u = uTime - uSplash.z; if (u > 0. && u < 9.){ float r = length(p - uSplash.xy), c = 5.2 * u, w = 1.1 + 2.0 * u; h += uSplash.w * exp(-u * .55) * cos((r - c) * 1.7) * exp(-(r - c * .8) * (r - c * .8) / (w * w)) / (1. + .10 * r); h -= 1.5 * uSplash.w * exp(-u * 5.) * exp(-r * r / (1. + 4. * u)); }
  return h; }`;

/** the surface. splash: { p: [x, y, z], t, a } · neon: how much of the street's drum it mirrors · ball: () → the marble's place */
export function makeSea({ c = [0, 36], splash = null, neon = 1, glow = [.010, .30, .30] } = {}){
  const NR = 150, NA = 220, pos = new Float32Array((NR + 1) * NA * 3), idx = []; for (let i = 0; i <= NR; i++) for (let j = 0; j < NA; j++){ const r = i ? .35 * (Math.pow(1.062, i) - 1) / .062 + (i > 130 ? Math.pow(i - 130, 3) * .4 : 0) : 0, a = j / NA * Math.PI * 2, k = (i * NA + j) * 3; pos[k] = c[0] + Math.cos(a) * r; pos[k + 1] = SEA; pos[k + 2] = c[1] + Math.sin(a) * r; if (i < NR){ const n = (j + 1) % NA; idx.push(i * NA + j, (i + 1) * NA + j, i * NA + n, i * NA + n, (i + 1) * NA + j, (i + 1) * NA + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const U = { ...AIR, uSplash: { value: new THREE.Vector4(splash?.p[0] || 0, splash?.p[2] || 0, splash ? splash.t : 1e6, splash?.a ?? .55) }, uSpl2: { value: new THREE.Vector2() }, uBall: { value: new THREE.Vector3(0, 1e4, 0) }, uNeon: { value: neon }, uRain: { value: 0 }, uIn: { value: new THREE.Vector3(...glow) } };
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `${WAVES} varying vec3 vW; void main(){ vec3 p = position; float f = 1. - smoothstep(60., 190., distance(p.xz, cameraPosition.xz)); p.y += hgt(p.xz) * f; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: /* glsl */`
    precision highp sampler3D; varying vec3 vW; uniform sampler3D uNoise; uniform vec3 uBall, uIn; uniform float uNeon, uRain; ${WAVES} ${SKY_GLSL}
    float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    vec2 rings(vec2 p, float s, float k){ p /= s; vec2 i = floor(p), g = vec2(0.); for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++){ vec2 q = i + vec2(a, b); float r = h2(q + k), t = uTime * (.9 + .5 * r) + r * 7., n = floor(t), f = t - n; vec2 o = q + .5 + (vec2(h2(q + n * 3.1), h2(q + n * 5.7 + 9.)) - .5) * .7 - p; float d = length(o), w = d - f * .75; g += o / max(d, .01) * cos(w * 34.) * exp(-w * w * 90.) * (1. - f) * (1. - f); } return g; }
    vec3 street(vec3 P, vec3 R, vec3 sky){                 // the drum over the water, met by the mirrored ray
      float a = dot(R.xz, R.xz), b = dot(P.xz, R.xz), c = dot(P.xz, P.xz) - 392., D = b * b - a * c; if (D < 0. || uNeon <= 0.) return sky; float t = (-b - sqrt(D)) / a; if (t < 0.) return sky; vec3 q = P + R * t; if (q.y > 246.) return sky;
      vec3 o = vec3(.010, .007, .014); float an = atan(q.x, q.z) * 20. / 6.28318, w = abs(fract(an + .5) - .5); if (q.y < 235.5){ o += vec3(1., .03, .28) * 1.5 * smoothstep(.10, .16, w) * smoothstep(216., 216.4, q.y) * smoothstep(228.5, 226., q.y + (w < .3 ? 2.5 : 0.)); vec3 e = exp(-pow((q.y - vec3(232.9, 232.35, 231.8)) / .20, vec3(2.))); o += (e.x * vec3(1., .03, .29) + e.y * vec3(.02, .69, 1.) + e.z * vec3(1., .43, .03)) * 6.; } return mix(sky, o, uNeon); }
    void main(){ vec3 V = cameraPosition - vW; float L = length(V); V /= L; float e = .02 + L * .0012; vec2 p = vW.xz; float h0 = hgt(p); vec3 N = vec3(h0 - hgt(p + vec2(e, 0.)), e, h0 - hgt(p + vec2(0., e))); N.xz *= 1. - smoothstep(90., 420., L) * .7; float near = 1. - smoothstep(10., 46., L);
      if (uRain > 0. && near > 0.){ vec2 r = rings(p, 1.25, 0.) + rings(p + 7.7, .85, 3.) * .7; N.xz += r * e * .32 * uRain * near; }
      N = normalize(N); vec3 col; bool under = cameraPosition.y < vW.y;
      if (!under){ float nv = clamp(dot(N, V), 0., 1.), F = .02 + .98 * pow(1. - nv, 5.); vec3 R = reflect(-V, N); R.y = abs(R.y); vec3 r = street(vW, R, skyBase(R)); vec3 b = uBall - vW; float s = max(dot(R, normalize(b)), 0.); r += vec3(1., .55, .16) * (14. * pow(s, 2600.) + .6 * pow(s, 60.)) * step(0., b.y);
        float rr = length(p), n = texture(uNoise, vec3(p * .016, uTime * .02)).b * .6 + texture(uNoise, vec3(p * .05, uTime * .05)).r * .5; vec3 deep = uIn * (exp(-max(rr - 22., 0.) / 17.) * (.07 + 1.15 * n * n) + .015); vec2 q = p - uSplash.xy; float u = uTime - uSplash.z, rs = length(q);
        col = mix(deep, r * 1.35, F); if (u > 0.) col += vec3(.45, .75, .8) * (exp(-u * 1.6) * smoothstep(1.2 + 4. * u, .4 * u, rs) * smoothstep(.35, .75, texture(uNoise, vec3(p * .22, uTime * .3)).g)) * .8; }
      else { vec3 I = -V, n = -N, T = refract(I, n, 1.33); float c = dot(-I, n); if (dot(T, T) > .5){ float F = .03 + .97 * pow(1. - clamp(abs(dot(T, n)), 0., 1.), 4.); col = mix(street(vW, T, skyBase(T) * 1.7) * 1.2, skyBase(reflect(I, n)), F); } else { vec3 R = reflect(I, n); col = skyBase(vec3(R.x, R.y * .7, R.z)) * 1.5; } col += uIn * .25 * smoothstep(.02, .16, length(N.xz)); }
      vec4 A = airTo(cameraPosition, vW); gl_FragColor = vec4(col * A.a + A.rgb, 1.); }` });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.userData.matte = 'hide'; return { mesh: q, U, update(ball, rain = 0){ U.uBall.value.set(...ball); U.uRain.value = rain; } };
}

const soft = (vertexShader, fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader: `precision highp sampler3D; uniform sampler3D uNoise; ${SKY_GLSL} ${fragmentShader}`, uniforms: { ...AIR, ...uniforms }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o });
const inst = (geo, n, attrs) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(attrs[k].flat()), attrs[k][0].length)); g.instanceCount = n; return g; };
const put = m => { m.frustumCulled = false; m.userData.matte = 'hide'; return m; };

/** shafts of light standing in the water: at = [[x, z, width, length], …] */
export function makeShafts(at, { color = [.10, .55, .55], top = SEA, dir = [.12, -1, .10], k = 1 } = {}){
  const amt = { value: k }, m = soft(/* glsl */`attribute vec4 a; varying vec2 u; varying vec3 vW; varying float s; uniform vec3 D; uniform float top; void main(){ u = uv; s = a.x * 3.1 + a.y; vec3 A = normalize(D), p0 = vec3(a.x, top, a.y), c = p0 + A * a.w * (1. - uv.y), w = normalize(cross(A, cameraPosition - c)); vW = c + w * position.x * a.z * (1. + 1.4 * (1. - uv.y)); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    /* glsl */`varying vec2 u; varying vec3 vW; varying float s; uniform vec3 C; uniform float uTime, K; void main(){ float x = abs(u.x - .5) * 2., n = texture(uNoise, vec3(s * .17, uTime * .035, .3)).b, f = texture(uNoise, vec3(s * .3 + u.x * .10, uTime * .05, .7)).b; float a = pow(max(1. - x, 0.), 1.6) * smoothstep(.0, .25, u.y) * smoothstep(1., .93, u.y) * smoothstep(.38, .68, n) * (.4 + 1.2 * f); vec4 A = airTo(cameraPosition, vW); gl_FragColor = vec4(C * a * A.a * K * smoothstep(1., 9., distance(cameraPosition, vW)), 1.); }`, { D: { value: new THREE.Vector3(...dir) }, C: { value: new THREE.Vector3(...color) }, top: { value: top }, K: amt });
  const q = put(new THREE.Mesh(inst(new THREE.PlaneGeometry(1, 1, 1, 12), at.length, { a: at }), m)); return { mesh: q, amt };
}

/** glass that shows by its edges and by what it mirrors; .uniforms.K: alight from inside */
export function glassMat({ color = [.45, 1, .95], k = 0, edge = .9, body = .035 } = {}){
  return soft(/* glsl */`varying vec3 vN, vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    /* glsl */`varying vec3 vN, vW; uniform vec3 C; uniform float K, edge, body; void main(){ vec3 V = normalize(cameraPosition - vW), n = normalize(vN); float d = abs(dot(n, V)), f = pow(1. - d, 2.6); vec3 r = reflect(-V, dot(n, V) < 0. ? -n : n), h = normalize(V + normalize(vec3(.25, 1., .25))); float s = pow(max(abs(dot(n, h)), 0.), 220.); vec4 A = airTo(cameraPosition, vW); gl_FragColor = vec4((C * (body + edge * f + K * (.12 + f)) + skyBase(r) * (.10 + f) * .8 + s * 1.6) * A.a * smoothstep(1.5, 9., distance(cameraPosition, vW)), 1.); }`, { C: { value: new THREE.Vector3(...color) }, K: { value: k }, edge: { value: edge }, body: { value: body } });
}

/** jellyfish: list = [{ p, r, hue: [r, g, b], ph }]; beat(t) 0..1: how far each has drawn itself in */
export function makeJellies(list, { period = 2, rise = .5 } = {}){
  const prof = []; for (let i = 0; i <= 14; i++){ const a = i / 14 * Math.PI * .56; prof.push(new THREE.Vector2(Math.max(.001, Math.sin(a)), Math.cos(a) * .82)); } for (const [r, y] of [[.93, -.20], [.80, -.14], [.5, .12], [.001, .3]]) prof.push(new THREE.Vector2(r, y));
  const G = new THREE.Group(), A = { a: list.map(q => [...q.p, q.r]), c: list.map(q => [...q.hue, q.ph]) }, U = { per: { value: period }, rise: { value: rise } }, move = /* glsl */`uniform float uTime, per, rise; float puls(float ph){ float x = fract(uTime / per + ph); return smoothstep(0., .22, x) * (1. - smoothstep(.22, 1., x)); } vec3 home(vec4 a, float ph){ float n = uTime / per + ph, f = fract(n); return a.xyz + vec3(sin(uTime * .3 + ph * 9.) * .5, rise * (floor(n) + smoothstep(.05, .8, f)) - rise * 3., cos(uTime * .23 + ph * 7.) * .5); }`;
  const bell = soft(/* glsl */`attribute vec4 a, c; varying vec3 vN, vW, vC; varying float y; ${move} void main(){ float s = puls(c.a); vec3 p = position; y = p.y; float k = 1. - .26 * s * smoothstep(.8, -.2, p.y); p.xz *= k; p.y *= 1. + .16 * s; float an = atan(p.z, p.x); p.y += .05 * sin(an * 8.) * smoothstep(.2, -.2, p.y); vec3 q = home(a, c.a) + p * a.w; vW = q; vN = normalize(vec3(normal.x, normal.y, normal.z)); vC = c.rgb * (.6 + 1.5 * s); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`,
    /* glsl */`varying vec3 vN, vW, vC; varying float y; void main(){ vec3 V = normalize(cameraPosition - vW); float f = 1. - abs(dot(normalize(vN), V)), an = atan(vN.z, vN.x); float rib = pow(abs(cos(an * 8.)), 14.); vec3 c = vC * (.05 + .75 * f * f * f + .16 * rib * smoothstep(.85, .0, y) + .35 * smoothstep(.02, -.12, y)); vec4 A = airTo(cameraPosition, vW); gl_FragColor = vec4(c * A.a, 1.); }`, U);
  G.add(put(new THREE.Mesh(inst(new THREE.LatheGeometry(prof, 40), list.length, A), bell)));
  const strand = [], per = 11; list.forEach(q => { for (let k = 0; k < per; k++) strand.push([...q.p, q.r, ...q.hue, q.ph, k / per * 6.2832, k % 3 ? .9 : .35, (k % 3 ? 2.6 : 4.2) * (1 + .25 * Math.sin(k * 5)), k % 3 ? .03 : .10]); });
  const tent = soft(/* glsl */`attribute vec4 a, c, d; varying vec2 u; varying vec3 vW, vC; ${move} void main(){ u = uv; float v = 1. - uv.y, s = puls(c.a), lag = puls(c.a - v * .30); vec3 h = home(a, c.a); float r = d.y * (1. - .26 * mix(s, lag, v)) * (1. - .25 * v); vec3 p = h + a.w * vec3(cos(d.x) * r, -.12 - d.z * v, sin(d.x) * r) + a.w * v * vec3(sin(uTime * 1.3 - v * 4. + d.x), 0., cos(uTime * 1.1 - v * 4. + d.x * 2.)) * .26; vec3 w = normalize(cross(vec3(0., 1., 0.), cameraPosition - p)); p += w * position.x * d.w * a.w * (1. + (d.w > .06 ? .5 * sin(v * 26. - uTime * 3.) : 0.)); vW = p; vC = c.rgb; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    /* glsl */`varying vec2 u; varying vec3 vW, vC; void main(){ vec4 A = airTo(cameraPosition, vW); gl_FragColor = vec4(vC * .42 * pow(u.y, 1.2) * smoothstep(0., .3, .5 - abs(u.x - .5)) * A.a, 1.); }`, U);
  G.add(put(new THREE.Mesh(inst(new THREE.PlaneGeometry(1, 1, 1, 18), strand.length, { a: strand.map(q => q.slice(0, 4)), c: strand.map(q => q.slice(4, 8)), d: strand.map(q => q.slice(8, 12)) }), tent))); return { group: G };
}

/** air going up: list = [{ t, p, r, life }]; each rises at its own steady speed, wobbling, and is gone at the surface */
export function makeBubbles(list, { color = [.5, .95, 1] } = {}){
  const m = soft(/* glsl */`attribute vec4 a, b; uniform float uTime; varying vec3 vN, vW; varying float vA; void main(){ float u = uTime - b.x, on = step(0., u) * step(u, b.z); vec3 p = a.xyz + vec3(sin(u * 7. + b.w) * .12, (2.6 + 3. * a.w) * u, cos(u * 6.1 + b.w * 2.) * .12); float s = a.w * smoothstep(0., .08, u) * on * step(p.y, ${SEA.toFixed(1)}); vN = normal; vW = p + position * s; vA = smoothstep(b.z, b.z * .7, u); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    /* glsl */`uniform vec3 C; varying vec3 vN, vW; varying float vA; void main(){ vec3 V = normalize(cameraPosition - vW); float d = dot(normalize(vN), V), f = 1. - abs(d); vec4 A = airTo(cameraPosition, vW); float g = pow(max(dot(normalize(vN), normalize(V + vec3(.2, 1., .1))), 0.), 40.); gl_FragColor = vec4(C * (.75 * f * f * f + 1.5 * g + .02) * A.a * vA, 1.); }`, { C: { value: new THREE.Vector3(...color) } }, { side: THREE.FrontSide });
  return { mesh: put(new THREE.Mesh(inst(new THREE.SphereGeometry(1, 12, 8), list.length, { a: list.map(q => [...q.p, q.r]), b: list.map((q, i) => [q.t, 0, q.life ?? 2.5, i * 1.7]) }), m)) };
}

/** giant kelp: roots = [[x, y0, z, height], …] */
export function makeKelp(roots, { seed = 9 } = {}){
  const R = rng(seed), L = []; for (const [x, y, z, h] of roots) for (let k = 0; k < h / .75; k++) L.push([x, y + k * .75, z, h, k * 2.4 + R(), .8 + R() * .9, x * .7 + z, R()]);
  const g = new THREE.PlaneGeometry(1, 1, 2, 6); g.translate(.5, 0, 0);
  const m = soft(/* glsl */`attribute vec4 a, b; uniform float uTime; varying vec2 u; varying vec3 vW; varying float vS; void main(){ u = uv; float x = uv.x, y = a.y; vec3 sw = vec3(sin(uTime * .7 + y * .07 + b.z), 0., cos(uTime * .53 + y * .06 + b.z * 1.7)) * (1.6 + .03 * y); float an = b.x + .35 * sin(uTime * 1.1 + b.w * 6.); vec3 d = vec3(cos(an), .55 - .7 * x + .2 * sin(uTime * 1.3 + b.w * 9.), sin(an)), s = vec3(-sin(an) * .35, 1., cos(an) * .35); vec3 p = vec3(a.x, y, a.z) + sw + d * x * 2.3 * b.y + s * position.y * .34 * b.y * sin(3.1416 * pow(x, .6)) ; vW = p; vS = b.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    /* glsl */`varying vec2 u; varying vec3 vW; varying float vS; uniform vec3 uKeyCol; void main(){ vec3 V = normalize(vW - cameraPosition); float r = .7 + .3 * sin(u.x * 60. + u.y * 9.), v = smoothstep(.06, .0, abs(u.y - .5)); vec3 c = mix(vec3(.10, .13, .015), vec3(.24, .20, .03), vS) * (skyBase(V) * 2.4 * r + uKeyCol * .05) + vec3(.02, .03, .004) * v; vec4 A = airTo(cameraPosition, vW); gl_FragColor = vec4(c * A.a + A.rgb, 1.); }`, {}, { transparent: false, depthWrite: true, blending: THREE.NormalBlending });
  return { mesh: put(new THREE.Mesh(inst(g, L.length, { a: L.map(q => q.slice(0, 4)), b: L.map(q => q.slice(4, 8)) }), m)) };
}

/** a school: n fish on their own closed ways round `c`; way(i, r, t) → { p, v } */
export function makeFish(n, way, { size = .5, color = 0xbfd8dc, metal, seed = 3 } = {}){
  const g = new THREE.BufferGeometry(), P = [], q = (a, b, c) => P.push(...a, ...b, ...c), N = [0, 0, 1], T = [0, 0, -.72], U = [0, .30, .15], D = [0, -.26, .15], l = [.13, 0, .2], r = [-.13, 0, .2], t1 = [0, .32, -1.15], t2 = [0, -.32, -1.15], t3 = [0, 0, -.95]; q(N, U, l); q(N, l, D); q(N, r, U); q(N, D, r); q(T, l, U); q(T, D, l); q(T, U, r); q(T, r, D); q(T, t1, t3); q(T, t3, t2); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, metal({ color, metalness: .6, roughness: .28, grime: 0, side: THREE.DoubleSide }), n), R = rng(seed), rr = Array.from({ length: n }, () => [R(), R(), R(), R()]), M = new THREE.Matrix4(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), s = new THREE.Vector3(); m.frustumCulled = false; m.userData.matte = 'hide';
  return { mesh: m, update(t){ for (let i = 0; i < n; i++){ const o = way(i, rr[i], t); z.set(...o.v).normalize(); x.set(0, 1, 0).cross(z).normalize(); const w = Math.sin(t * 11 + rr[i][0] * 9) * .22; z.addScaledVector(x, w).normalize(); x.set(0, 1, 0).cross(z).normalize(); y.crossVectors(z, x); const k = size * (.7 + .6 * rr[i][1]); M.makeBasis(x, y, z).scale(s.set(k, k, k)).setPosition(...o.p); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; } };
}
