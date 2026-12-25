import * as THREE from 'three';
/* ============================================================
   THE ORRERY's LIGHT: one block of uniforms, shared by everything the room draws. A room owns no lights, and this
   world's light is the story, so every surface computes it itself from the same few numbers: where the sun bead
   really is on its hoop, how much of Jupiter's day falls on us, the little lamp on the axle, and the four colours
   of the sky (which is also what the brass reflects).
   ============================================================ */
export const ORR = { zS: -38, D: 1000, R: 420, SUN: 1450, DIAL: 90, LAMP_Y: 47 };      // the axle's z · Jupiter's distance and radius · the hoop · the dial · the orrery's lamp
export const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
export const f1 = (x = 0) => ({ value: x });

export function makeUniforms(){
  return { uT: f1(), uZen: v3(), uMid: v3(), uHor: v3(), uNad: v3(),
    uSunP: v3(0, 0, -1450), uSunJ: v3(),                                               // the sun: where, and its light as it falls on Jupiter
    uSunS: v3(),                                                                       // … and as it falls on us (nothing until it clears the limb)
    uJup: v3(0, 150, -1038), uJax: v3(0, 1, 0), uShine: v3(),                          // Jupiter: where, its axis, the light it throws back at us
    uLampP: v3(0, ORR.LAMP_Y, ORR.zS), uLampC: v3(), uEye: v3() };
}
/* (a base that rounding pushes a hair below zero is a NaN, and one NaN pixel goes black over the whole frame in the bloom) */
export const PW = `
  #define pw(a, b) pow(max((a), 1e-6), b)
`;
export const NOISE = /* glsl */`${PW}
  float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
  float fbm3(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * vn3(p); p = p.zxy * 2.03 + 17.1; a *= .5; } return s / .9375; }`;
export const SKY = /* glsl */`
  #ifndef pw
  #define pw(a, b) pow(max((a), 1e-6), b)
  #endif
  uniform float uT; uniform vec3 uZen, uMid, uHor, uNad, uSunP, uSunJ, uSunS, uJup, uJax, uShine, uLampP, uLampC;
  vec3 skyCol(vec3 d){ float y = d.y; vec3 c = y > 0. ? mix(uMid, uZen, smoothstep(.04, .8, y)) : mix(uMid, uNad, smoothstep(0., .55, -y));
    c = mix(c, uHor, .85 * exp(-abs(y + .03) * 11.)); return c; }
  /* what brass sees: the sky, a dark horizon line, Jupiter, the lamp on the axle, the sun */
  vec3 envCol(vec3 P, vec3 r, float rough){ vec3 c = skyCol(r) * 1.15 + uHor * .10; c *= mix(.55 + .55 * smoothstep(-.05, .08, r.y), 1., rough * .7);
    { float az = atan(r.x, r.z), st = smoothstep(.15, .85, .5 + .5 * sin(r.y * 5.2 + .6)) * (.55 + .45 * sin(az * 3. + 1.1)); c *= mix(.42 + 1.35 * st, 1., rough * 1.1); }      // (softboxes: brass is only as good as what it has to look at)
    vec3 j = normalize(uJup - P); float g = mix(.05, .30, rough); c = mix(c, uShine, smoothstep(.915 - g, .915 + g, dot(r, j)) * step(.0001, dot(uShine, vec3(1.))) * .9);
    return c; }
  vec3 shade(vec3 P, vec3 N, vec3 alb, float metal, float rough){
    vec3 V = normalize(cameraPosition - P); if (dot(N, V) < 0.) N = -N; vec3 R = reflect(-V, N), Ls = normalize(uSunP - P), Ll = uLampP - P; float dl = length(Ll); Ll /= dl;
    float gl = mix(240., 10., rough), fr = pw(1. - max(dot(N, V), 0.), 4.);
    vec3 lampE = uLampC / (1. + dl * dl / 5200.);
    vec3 spec = envCol(P, normalize(mix(R, N, rough * .35)), rough) * (1. + fr) + uSunS * (pw(max(dot(R, Ls), 0.), gl) * mix(5., .9, rough) + .16 * max(dot(N, Ls), 0.)) + lampE * (pw(max(dot(R, Ll), 0.), gl * .6) * mix(3., .6, rough) + .22 * max(dot(N, Ll), 0.));
    vec3 dif = mix(uNad, uMid, .5 + .5 * N.y) * .75 + uHor * .18 + uSunS * max(dot(N, Ls), 0.) + lampE * max(dot(N, Ll), 0.) + uShine * .5 * max(dot(N, normalize(uJup - P)), 0.);
    return alb * mix(dif, spec, metal); }`;
export const TAIL = `
        #include <tonemapping_fragment>
        #include <colorspace_fragment>`;
export const VWORLD = /* glsl */`
  varying vec3 vP, vN; varying vec3 vCol; varying vec2 vU;
  vec4 toWorld(){ vec4 p = vec4(position, 1.); vec3 n = normal; vCol = vec3(1.);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
    #endif
    #ifdef USE_COLOR
      vCol = color;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vCol *= instanceColor;
    #endif
    vU = uv; vec4 w = modelMatrix * p; vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); return w; }`;

/** a lit material: brass by default. `glow` (vec3 GLSL expression) is added after the light; `head` declares what it needs */
export function litMat(U, { color = 0xc8923f, metal = 1, rough = .34, grain = .25, glow = null, head = '', alb = null, uniforms = {}, vertexColors = false, side = THREE.FrontSide } = {}){
  const c = new THREE.Color(color);
  return new THREE.ShaderMaterial({ uniforms: { ...U, uAlb: { value: c }, ...uniforms }, vertexColors, side, fog: false,
    vertexShader: `${VWORLD} void main(){ gl_Position = projectionMatrix * viewMatrix * toWorld(); }`,
    fragmentShader: `${NOISE} ${SKY} uniform vec3 uAlb; varying vec3 vP, vN, vCol; varying vec2 vU; ${head}
      void main(){ vec3 A = uAlb * vCol; float ro = ${rough.toFixed(3)}, me = ${metal.toFixed(3)}; vec3 N = normalize(vN);
        ${grain ? `float gr = vn3(vP * .55) * .6 + vn3(vP * 2.7) * .4; A *= ${(1 - grain * .5).toFixed(3)} + ${grain.toFixed(3)} * gr; ro = clamp(ro + ${(grain * .5).toFixed(3)} * (gr - .5), .05, .95);` : ''}
        ${alb || ''}
        vec3 c = shade(vP, N, A, me, ro); ${glow ? `c += ${glow};` : ''}
        gl_FragColor = vec4(c, 1.);${TAIL}
      }` });
}
/** many simple geometries → one buffer (position, normal, uv, optional colour). Frees what it is given */
export function weld(list){
  let n = 0; const L = list.map(e => Array.isArray(e) ? e : [e, null]).map(([g, c]) => { const h = g.index ? g.toNonIndexed() : g; if (h !== g) g.dispose(); n += h.attributes.position.count; return [h, c]; });
  const p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2), k = new Float32Array(n * 3); let o = 0;
  for (const [g, c] of L){ const m = g.attributes.position.count; p.set(g.attributes.position.array, o * 3); if (g.attributes.normal) q.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) u.set(g.attributes.uv.array, o * 2); for (let i = 0; i < m; i++) k.set(c || [1, 1, 1], (o + i) * 3); o += m; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(k, 3)); return g;
}
/** a toothed ring about y: inner r0, root r1, tip r2, n teeth, from y0 to y1 (bevelled tips) */
export function gearRing(r0, r1, r2, n, y0, y1, bevel = 0){
  const p = [], ix = [], prof = []; for (let i = 0; i < n; i++) for (const [f, r] of [[0, r1], [.18, r1], [.30, r2], [.62, r2], [.74, r1]]) prof.push([(i + f) / n * Math.PI * 2, r]);
  const m = prof.length, out = [];
  const quad = (a, b, c, d) => out.push(...a, ...b, ...c, ...a, ...c, ...d);
  const pt = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (let i = 0; i < m; i++){ const [a, r] = prof[i], [a2_, r2_] = prof[(i + 1) % m], a2 = i === m - 1 ? a2_ + Math.PI * 2 : a2_, e = bevel;
    quad(pt(a, r, y0 + e), pt(a2, r2_, y0 + e), pt(a2, r2_, y1 - e), pt(a, r, y1 - e));
    quad(pt(a, r - e, y1), pt(a, r, y1 - e), pt(a2, r2_, y1 - e), pt(a2, r2_ - e, y1)); quad(pt(a, r, y0 + e), pt(a, r - e, y0), pt(a2, r2_ - e, y0), pt(a2, r2_, y0 + e));
    quad(pt(a, r0, y1), pt(a, r - e, y1), pt(a2, r2_ - e, y1), pt(a2, r0, y1)); quad(pt(a, r - e, y0), pt(a, r0, y0), pt(a2, r0, y0), pt(a2, r2_ - e, y0));
    quad(pt(a2, r0, y0), pt(a, r0, y0), pt(a, r0, y1), pt(a2, r0, y1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(out.length / 3 * 2), 2)); g.computeVertexNormals(); void p; void ix; return g;
}
/** a bar between two points (square section) */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1);
export function bar(a, b, w, h = w){ _a.set(...a); _b.set(...b); const L = _a.distanceTo(_b), g = new THREE.BoxGeometry(w, h, L); _q.setFromUnitVectors(_z, _b.clone().sub(_a).normalize()); return g.applyQuaternion(_q).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); }
export const far = o => { o.traverse?.(m => { if (m.isMesh || m.isInstancedMesh || m.isPoints) m.userData.boxes = []; }); return o; };
