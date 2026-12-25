import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, trs } from './common.js';
import { seaMat, GROWN, RINGS, SEA_GLSL as SEA } from './aquarium-sea.js';
import { LAMPS } from './aquarium-score.js';
/* ============================================================
   THE DROWNED STREET: an avenue under sixty-odd units of water, its upper floors still up in the rain.
     · the FLOOR: cobbles and one tram line, sand drifted over them; it takes the caustics, the machines' colours
       and the pools of the lamps
     · the BLOCKS either side (real window bays, cornices, awnings, fire escapes), a cross street behind the stage
     · FORTY LAMPS, two rows into the haze: one is struck on every bar, so the avenue is how far the piece has come
     · the ELEVATED LINE across the end of the block: riveted trestles, a train that never left, a station, and
       on its roof six dead letters. They light one by one on the six notes of the marble's own tune
   ============================================================ */
export const ST = { FX: 55, LX: 42.5, Z0: 38, DZ: 15, EL: { z: -114, y: 19 }, SIGN: { x: -12, y: 35, z: -106, h: 10, dx: 9.6 } };
export const MAX_PAD = 20;
const FL = -5.5;

/** parts with a colour, merged into one mesh */
export class Kit {
  constructor(){ this.g = []; this.c = new THREE.Color(); }
  add(g, hex, m = null){ g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); const n = g.attributes.position.count, a = new Float32Array(n * 3); this.c.set(hex); for (let i = 0; i < n; i++) this.c.toArray(a, 3 * i);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.g.push(g); return this; }
  box(x0, x1, y0, y1, z0, z1, hex){ return this.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex); }
  /** a bar from a to b, w × d */
  bar(a, b, w, d, hex){ const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), m = new THREE.Matrix4(), up = Math.abs(B.y - A.y) > L * .98 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0); m.lookAt(A, B, up).setPosition(A.add(B).multiplyScalar(.5)); return this.add(new THREE.BoxGeometry(w, d, L), hex, m); }
  done(){ const g = mergeGeometries(this.g); this.g.forEach(x => x.dispose()); this.g = []; return g; }
}
/** which bar strikes which lamp (by its place: 2 × row + side). The first eight are the rows the opening looks at; the two rows beside the lens come after three phrases */
export const STRIKE = i => i < 4 ? i + 12 : i < 16 ? i - 4 : i;
export const LAMP_GLSL = /* glsl */`
  float lampOn(float n){ float i = n < 3.5 ? n + 12. : n < 15.5 ? n - 4. : n, a = uLamps - i; if (n < -.5) return 0.; if (a <= 0. || i < 0. || n > ${LAMPS - 1}.5) return 0.; a *= 4.; return (a < .12 ? .8 * step(.03, a) : a < .22 ? .15 : a < .34 ? .9 : a < .42 ? .35 : 1.) * (.9 + .1 * sin(uT * 1.3 + i * 5.)) * (1. - uOut) * (1. + .7 * exp(-max(0., a - .42) * .9) + 1.5 * exp(-max(0., a - .10) * 1.7)) * (.22 + .78 * alight(${ST.Z0.toFixed(1)} - floor(n * .5 + .01) * ${ST.DZ.toFixed(1)}, .22)); }
  const vec3 SODIUM = vec3(1., .56, .20);
  vec3 lampPools(vec3 P){ vec3 L = vec3(0.); float k = floor((${ST.Z0.toFixed(1)} - P.z) / ${ST.DZ.toFixed(1)} + .5); for (float s = 0.; s < 2.; s++) for (float j = -1.; j < 2.; j++){ float q = k + j; vec2 l = vec2((s * 2. - 1.) * ${(ST.LX - 3).toFixed(1)}, ${ST.Z0.toFixed(1)} - q * ${ST.DZ.toFixed(1)}); vec3 d = vec3(l.x, 10.2, l.y) - P; float r2 = dot(d, d); L += SODIUM * lampOn(q * 2. + s) * 95. / (40. + r2) * (.4 + .6 * d.y / sqrt(r2)) * exp(-r2 * .0016); } return L; }`;

export function makeStreet(U){
  const group = new THREE.Group(); group.name = 'aquarium:street';
  const put = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.userData.boxes = []; m.matrixAutoUpdate = false; m.name = `aquarium:${name}`; group.add(m); return m; };
  const many = (geo, mat, list, name) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.userData.boxes = []; im.frustumCulled = false; im.matrixAutoUpdate = false; im.name = `aquarium:${name}`; group.add(im); return im; };
  const r = rng(1886), rl = rng(61);                                                          // (rl: the other lit windows, so the houses stay as they were)

  // ---- THE FLOOR -------------------------------------------------------------------------------------
  const v3 = n => Array.from({ length: n }, () => new THREE.Vector3());
  const fu = { uPad: { value: v3(MAX_PAD) }, uPadC: { value: v3(MAX_PAD) }, uN: { value: 0 }, uDrain: { value: new THREE.Vector3(0, 0, 0) } };
  put(new THREE.PlaneGeometry(900, 900, 1, 1).rotateX(-Math.PI / 2).translate(0, FL, -120), seaMat(U, { name: 'aquarium-floor', uniforms: fu, decl: LAMP_GLSL, fdecl: /* glsl */`
      uniform vec3 uPad[${MAX_PAD}], uPadC[${MAX_PAD}]; uniform int uN; uniform vec3 uDrain;
      // x: height, y: how much is sand, z: the joint between two stones
      vec3 ground(vec2 p){ float d = fbm(p * .045 + 3.), sand = smoothstep(.36, .56, d + .25 * smoothstep(20., 42., abs(p.x)) - .10 * smoothstep(9., 3., abs(p.x)));
        vec2 c = p * vec2(.86, 1.25); c.x += .5 * mod(floor(c.y), 2.); vec2 q = fract(c) - .5; float e = max(abs(q.x), abs(q.y)), st = 1. - smoothstep(.30, .47, e);
        float rip = .5 + .5 * sin(dot(p, vec2(.35, 1.)) * 4.2 + 5. * vn(p * .32) + 1.5 * vn(p * 1.1)); return vec3(mix(st * .42 + .22 * h21(floor(c)), .55 + .30 * rip * rip, sand), sand, st); }`,
    f: /* glsl */`{ vec2 p = vP.xz; float D = distance(vP, cameraPosition), fade = 1. / (1. + pow(D / 62., 2.)); vec3 g = ground(p); float e = .05 + D * .0016;
      vec2 s = vec2(ground(p + vec2(e, 0.)).x - g.x, ground(p + vec2(0., e)).x - g.x) / e; float grit = vn(p * 9.) * .5 + vn(p * 23.) * .5;
      vec3 sand = mix(vec3(.50, .46, .36), vec3(.66, .61, .47), grit * .6 + .4 * fbm(p * .3)), stone = mix(vec3(.10, .125, .13), vec3(.23, .25, .24), h21(floor(p * vec2(.86, 1.25) + 3.)) * .7 + grit * .3);
      A = mix(stone * (.35 + .65 * g.z), sand, g.y); gloss = mix(.75, .12, g.y); N = normalize(vec3(-s.x * .16 * fade, 1., -s.y * .16 * fade));
      float side = smoothstep(${(ST.LX - 5.2).toFixed(1)}, ${(ST.LX - 5).toFixed(1)}, abs(p.x)); { vec2 f = fract(p / 5.2); float j = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); A = mix(A, mix(vec3(.20, .23, .22) * (.6 + .4 * smoothstep(.0, .02, j)), sand, g.y * .8), side); }
      float rail = abs(abs(p.x) - 2.35); if (abs(p.x) < 6. ){ float on = smoothstep(.20, .13, rail), slot = smoothstep(.05, .02, abs(rail - .02)); A = mix(A, vec3(.46, .47, .43) * (1. - .85 * slot), on * (1. - .75 * smoothstep(.75, 1., g.y))); gloss = mix(gloss, 1.4, on); }
      vec3 L = lampPools(vP); float dark = 1.;
      for (int i = 0; i < ${MAX_PAD}; i++){ if (i >= uN) break; vec2 d = p - uPad[i].xy; float R = uPad[i].z, k = dot(d, d) / (R * R); L += uPadC[i] * exp(-k * 1.1); dark *= 1. - .42 * exp(-k * k * 1.6); }
      { vec2 w = p + 1.6 * vec2(fbm(p * .16 + uT * .05), fbm(p * .16 + 40. - uT * .05)); float rg = 0.; for (int i = 0; i < ${RINGS}; i++){ vec4 q = uRing[i]; if (q.z <= 0.) continue; float x = distance(w, q.xy + .8) - 1.5 - q.w * 10.5, k = .35 + q.w * .42; rg += q.z * exp(-x * x / (k * k)); } L += vec3(.80, 1., .82) * rg * (.35 + .65 * uLight) * whaleShade(vP) * 1.15; }
      ao *= dark; E = A * L * (.55 + .45 * g.z + .3 * g.y); float dr = distance(p, uDrain.xy); E += vec3(1., .20, .03) * uDrain.z * (exp(-dr * dr * .035) * 1.0 + exp(-dr * dr * .22) * 3.2) * A; }` }), 'floor');

  // ---- THE DRAIN: what is under it -------------------------------------------------------------------------
  // the hole the marble leaves by (its brass is the marble's own, album/hero.js). Seen in the lens as what it is: a brick shaft going down to the
  // furnace. The eye's ray is followed to its wall or to the fire; the marble falls down the middle (uFell: seconds since it went through)
  { const uFell = { value: -1 }, own = new THREE.Group(); own.name = 'aquarium:drain'; group.add(own); fu.uFell = uFell; fu.drain = own; own.visible = false;
    const base = { transparent: true, depthWrite: false, fog: false, uniforms: { ...U, uDrain: fu.uDrain, uFell } }, add = (g, m, name, order) => { const x = new THREE.Mesh(g, m); x.userData.boxes = []; x.frustumCulled = false; x.renderOrder = order; x.name = `aquarium:${name}`; own.add(x); return x; };
    const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
    add(new THREE.CircleGeometry(.93, 56).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...base, vertexShader: `uniform vec3 uDrain; varying vec3 vP; varying vec2 vO; void main(){ vO = position.xz; vP = vec3(uDrain.x, ${(FL + .07).toFixed(2)}, uDrain.y) + position; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: `uniform vec3 uDrain; uniform float uFell; varying vec3 vP; varying vec2 vO; __SEA__ void main(){ vec3 d = normalize(vP - cameraPosition); float R = .95, D = 8.; vec2 o = vO; float a = dot(d.xz, d.xz) + 1e-5, b = dot(o, d.xz), t = (-b + sqrt(max(0., b * b - a * (dot(o, o) - R * R)))) / a, y = -d.y * t; vec3 c;
        if (y < D){ vec2 w = o + d.xz * t; float an = atan(w.y, w.x), row = y * 3.2; vec2 q = vec2(an * 3.2 + .5 * mod(floor(row), 2.), row); vec2 f = fract(q); float j = step(.07, f.x) * step(.12, f.y); float h = y / D; c = mix(vec3(.075, .008, .004), vec3(3.0, .74, .12), h * h * h) * (.45 + .55 * j) * (.7 + .5 * h21(floor(q))) * (1. + .25 * sin(uT * 3.1 + y * 2.)); }
        else { t = D / -d.y; vec2 w = (o + d.xz * t) * 1.6; float n = fbm(w + vec2(uT * .5, -uT * .35)), m = fbm(w * 2.1 - uT * .4 + n * 2.); c = mix(vec3(1.5, .20, .02), vec3(4.6, 2.3, .62), smoothstep(.30, .70, .5 * n + .5 * m)); }
        c += vec3(1., .16, .02) * .22 * exp(-dot(o, o));
        if (uFell >= 0.){ vec3 g = vec3(0., -min(uFell * 6. + 7.25 * uFell * uFell, 40.), 0.), p0 = vec3(o.x, 0., o.y); float s = max(0., dot(g - p0, d)), e = distance(p0 + d * s, g), k = step(g.y, 0.) * step(-g.y, D); c += (vec3(3., 2., .8) * smoothstep(.30, .24, e) + vec3(1., .6, .15) * exp(-e * e * 5.)) * k; }
        gl_FragColor = vec4(c, smoothstep(0., .22, uDrain.z));__END__}`.replace('__SEA__', SEA).replace('__END__', END) }), 'throat', 2);
    // its light in the water over it, and what rises in that
    add(new THREE.CylinderGeometry(1.9, .85, 9, 36, 1, true).translate(0, 4.5, 0), new THREE.ShaderMaterial({ ...base, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'uniform vec3 uDrain; varying vec3 vP, vN; varying float vH; void main(){ vH = uv.y; vN = normal; vP = vec3(uDrain.x, -5.4, uDrain.y) + position; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
      fragmentShader: `uniform vec3 uDrain; varying vec3 vP, vN; varying float vH; __SEA__ void main(){ vec3 V = normalize(cameraPosition - vP); float e = pow(abs(dot(normalize(vec3(vN.x, 1e-4, vN.z)), normalize(vec3(V.x, 1e-4, V.z)))), 2.5) * smoothstep(.98, .55, abs(V.y)); float n = .55 + .9 * vn(vec2(atan(vN.z, vN.x) * 2.5, vH * 3. - uT * .8)); gl_FragColor = vec4(vec3(1., .26, .05) * e * n * pow(max(0., 1. - vH), 1.7) * .20 * uDrain.z, 1.);__END__}`.replace('__SEA__', SEA).replace('__END__', END) }), 'throat-light', 6);
    const n = 12, src = new THREE.BufferGeometry(); src.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * n), 3)); src.setAttribute('aI', new THREE.BufferAttribute(new Float32Array(n).map((_, i) => i), 1));
    add(quads(src, n), new THREE.ShaderMaterial({ ...base, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: `attribute float aI; attribute vec2 aC; uniform vec3 uDrain; varying vec2 vQ; varying float vA; uniform float uT; void main(){ vQ = aC; float k = fract(uT * (.24 + .02 * aI) + aI * .381), a = aI * 2.4 + k * 3., r = (.25 + .45 * fract(aI * .618)) * (1. + 1.1 * k); vA = smoothstep(0., .08, k) * (1. - k) * uDrain.z; vec4 v = viewMatrix * vec4(uDrain.x + cos(a) * r, -5.6 + 7.5 * k, uDrain.y + sin(a) * r, 1.); v.xy += aC * (.05 + .05 * fract(aI * .27)) * 2.; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 vQ; varying float vA; void main(){ float r = length(vQ), e = smoothstep(1., .82, r) * smoothstep(.45, .85, r) + exp(-dot(vQ - vec2(-.25, .3), vQ - vec2(-.25, .3)) * 14.); gl_FragColor = vec4(vec3(1.5, .62, .18) * e * vA, 1.);${END}}` }), 'throat-embers', 7); }

  // ---- THE BLOCKS ------------------------------------------------------------------------------------
  const wall = new Kit(), trim = new Kit(), wins = [], winLit = [], awn = [], esc = [];
  const BRICK = ['#7a3b2e', '#8a5a3c', '#5f4a44', '#7d6a55', '#6a3a38', '#55504e', '#8c7658'], STONE = '#a39a80';
  const block = (side, z0, z1, h, o = {}) => { const X = side * ST.FX, back = side * (ST.FX + 34), lo = Math.min(X, back), hi = Math.max(X, back), top = FL + h, c = BRICK[Math.floor(r() * BRICK.length)], cap = Math.min(top, 72);
    wall.box(lo, hi, FL, cap, z0, z1, c); const F = (a, b) => side > 0 ? [X - b, X - a] : [X + a, X + b], w = z1 - z0;
    const band = (y, d, t, hex = STONE) => { const [a, b] = F(-.1, d); trim.box(a, b, y, y + t, z0 - d * .3, z1 + d * .3, hex); };
    band(FL + 9.6, .9, .9); band(FL + 10.5, .5, .5); if (cap > FL + 28) band(FL + 26.2, .5, .5);
    if (top < 60){ band(top - 2.6, .7, .6); band(top - 1.6, 1.5, .55); band(top - 1.05, 2.1, .7); band(top - .35, .8, 1.5); for (let z = z0 + 1; z < z1; z += 1.9){ const [a, b] = F(0, 1.5); trim.box(a, b, top - 2.4, top - 1.6, z - .3, z + .3, STONE); }
      if (r() < .75){ const tz = z0 + w * (.3 + .4 * r()), tx = X + side * (8 + 8 * r()), R = 3.4, m = '#5a4632'; for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) trim.bar([tx + u * 2.4, top - .5, tz + v * 2.4], [tx + u * 2.1, top + 6, tz + v * 2.1], .4, .4, '#2c302e'); trim.bar([tx - 2.3, top + 2, tz - 2.3], [tx + 2.2, top + 5, tz - 2.2], .25, .25, '#2c302e'); trim.bar([tx - 2.3, top + 2, tz + 2.3], [tx + 2.2, top + 5, tz + 2.2], .25, .25, '#2c302e');
        trim.add(new THREE.CylinderGeometry(R, R * 1.06, 6.6, 20).translate(tx, top + 9.3, tz), m); for (const y of [7, 9.2, 11.4]) trim.add(new THREE.TorusGeometry(R * 1.05, .1, 5, 24).rotateX(Math.PI / 2).translate(tx, top + y, tz), '#2c302e'); trim.add(new THREE.ConeGeometry(R * 1.2, 2.6, 20).translate(tx, top + 13.8, tz), '#3a3a34'); } }
    const n = Math.max(2, Math.round(w / 6.4)), dz = w / n, H = 7.6;
    for (let y = FL + 11.6; y + 6 < Math.min(top - 2, 71); y += H) for (let i = 0; i < n; i++){ const z = z0 + dz * (i + .5); wins.push(trs(X, y, z, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0)); winLit.push((r() < .11 ? .5 + .5 * r() : 0) || (rl() < .26 ? .5 + .5 * rl() : 0)); }
    // the end walls of the cross street have windows too (plain ones)
    for (const [z, on, ry] of [[z1, o.front, 0], [z0, o.back, Math.PI]]) if (on) for (let y = FL + 11.6; y + 6 < Math.min(top - 2, 71); y += H) for (let i = 0; i < 4; i++){ wins.push(trs(X + side * (5 + 8 * i), y, z, 0, ry, 0)); winLit.push((r() < .08 ? .7 : 0) || (rl() < .26 ? .5 + .5 * rl() : 0)); }
    // the shops: piers, a dark front, an awning gone soft
    for (let i = 0; i <= n; i += 2){ const z = z0 + dz * Math.min(i, n), [a, b] = F(-.1, 1.1); trim.box(a, b, FL, FL + 9.6, Math.max(z0, z - .8), Math.min(z1, z + .8), STONE); }
    for (let i = 0; i < n; i += 2){ const a0 = z0 + dz * i + .9, a1 = z0 + dz * Math.min(n, i + 2) - .9, [a, b] = F(.02, .1); wall.box(a, b, FL + 1.6, FL + 7.4, a0, a1, '#0c1a1c'); const [e, f] = F(0, .55); trim.box(e, f, FL, FL + 1.6, a0, a1, '#2b3a36'); trim.box(e, f, FL + 7.4, FL + 8, a0, a1, '#2b3a36'); for (let q = a0; q < a1; q += 2.9){ const [u, v] = F(0, .3); trim.box(u, v, FL + 1.6, FL + 7.4, q - .1, q + .1, '#3b4a44'); }
      if (r() < .7) awn.push([trs(X, FL + 8.7, (a0 + a1) / 2, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, (a1 - a0), 1, 1), ['#9a3a34', '#2f6a5c', '#c08a3e', '#3e5a7a'][Math.floor(r() * 4)]]); }
    if (o.escape){ const z = z0 + dz * (n > 3 ? 1.5 : 1); for (let y = FL + 10.6; y + H < Math.min(top - 2, 71); y += H) esc.push(trs(X, y, z, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 1, 1, 1)); } };
  // (heights over the floor. To the right beyond the line the roofs are low: the whale comes in over them)
  block(-1, 118, 172, 90); block(-1, 64, 116, 58, { escape: 1 }); block(-1, 22, 62, 90, { escape: 1 }); block(-1, -14, 20, 46, {}); block(-1, -54, -16, 90, { back: 1, escape: 1 });
  block(1, 112, 168, 90); block(1, 70, 110, 90); block(1, 30, 68, 50, { escape: 1 }); block(1, -6, 28, 90, { escape: 1 }); block(1, -50, -8, 40, { back: 1 });
  block(-1, -176, -132, 74, { front: 1, escape: 1 }); block(-1, -216, -178, 48); block(-1, -262, -218, 90); block(-1, -312, -264, 60); block(-1, -372, -314, 90);
  block(1, -168, -132, 21, { front: 1 }); block(1, -206, -170, 16); block(1, -250, -208, 22); block(1, -300, -252, 17); block(1, -360, -302, 24);
  const brick = /* glsl */`{ vec2 b = vec2(abs(N.x) > .6 ? vP.z : vP.x, vP.y) * vec2(.62, 1.55); b.x += .5 * mod(floor(b.y), 2.); vec2 q = fract(b); float fd = 1. - smoothstep(60., 150., distance(vP, cameraPosition)); float j = step(.06, q.x) * step(.10, q.y); A *= mix(1., (.45 + .55 * j) * (.8 + .4 * h21(floor(b))), fd * step(abs(N.y), .5)); }`;
  const pools = 'E += A * lampPools(vP) * .8;';
  put(wall.done(), seaMat(U, { name: 'aquarium-brick', vertexColors: true, decl: LAMP_GLSL, f: brick + GROWN + pools }), 'walls');
  put(trim.done(), seaMat(U, { name: 'aquarium-stone', vertexColors: true, decl: LAMP_GLSL, f: GROWN + pools }), 'trim');
  // one window bay: surround, keystone, sill, a sash with its bars, and the glass behind it (uv.x < 0 marks glass)
  { const k = new Kit(), S = '#b0a68a', I = '#22302e'; k.box(-2.1, -1.55, -.2, 5.2, 0, .45, S); k.box(1.55, 2.1, -.2, 5.2, 0, .45, S); k.box(-2.3, 2.3, 5.0, 5.75, 0, .6, S); k.box(-.4, .4, 4.9, 6.1, 0, .85, S); k.box(-2.5, 2.5, -.75, -.2, 0, .95, S); k.box(-1.6, 1.6, 2.35, 2.65, .02, .3, I); k.box(-.1, .1, -.2, 5, .02, .22, I); k.box(-1.6, -1.42, -.2, 5, .02, .26, I); k.box(1.42, 1.6, -.2, 5, .02, .26, I); k.box(-1.6, 1.6, 4.82, 5, .02, .26, I); k.box(-1.6, 1.6, -.2, 0, .02, .26, I);
    const glass = new THREE.PlaneGeometry(3.2, 5.2).translate(0, 2.4, .05); glass.attributes.uv.array.forEach((v, i, a) => { if (!(i % 2)) a[i] = v - 2; }); k.add(glass, '#0a1614');
    const im = many(k.done(), seaMat(U, { name: 'aquarium-window', vertexColors: true, decl: LAMP_GLSL, vdecl: 'attribute float aLit; varying float vL;', v: 'vL = aLit * alight(instanceMatrix[3].z, clamp(instanceMatrix[3].y / 72., 0., 1.));', fdecl: 'varying float vL;', f: `if (vUv.x < -.5){ gloss = 1.6; vec2 q = vUv + vec2(2., 0.); float cur = smoothstep(.30, .34, abs(q.x - .5) + .05 * sin(q.y * 9. + vL * 30.)); vec3 warm = mix(vec3(1., .60, .26), vec3(1., .42, .15), cur) * (.55 + .45 * smoothstep(1.1, .1, q.y)); E += warm * step(.01, vL) * vL * (1.0 + .10 * sin(uT * .7 + vL * 50.)) * (1. - .55 * cur); } else { ${GROWN} } ${pools}` }), wins, 'windows');
    im.geometry.setAttribute('aLit', new THREE.InstancedBufferAttribute(new Float32Array(winLit), 1)); }

  // an awning: cloth that breathes with the swell, striped
  { const g = new THREE.PlaneGeometry(1, 1, 18, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), v = .5 - p.getY(i); p.setXYZ(i, x, -v * 2.6, .1 + v * 4.6); } g.computeVertexNormals();
    const im = many(g, seaMat(U, { name: 'aquarium-awning', side: THREE.DoubleSide, decl: LAMP_GLSL, v: 'float q = 1. - uv.y; w.y += q * (.45 * sin(uT * .9 + w.z * .35 + uv.x * 5.) + .35 * uLean) + q * q * .5 * sin(uT * 1.7 + uv.x * 11.);', f: `A = mix(A, vec3(.72, .68, .55), step(.5, fract(vUv.x * 7.))) * (.65 + .35 * vn(vP.zy * 1.3)); ${pools}` }), awn.map(a => a[0]), 'awnings'); const c = new THREE.Color(); awn.forEach((a, i) => im.setColorAt(i, c.set(a[1]))); }
  // a fire escape: one landing, its rail and the stair to the next
  { const k = new Kit(), I = '#38423c'; for (let i = 0; i < 9; i++) k.box(-4.6, 4.6, -.08, .04, .3 + i * .42, .42 + i * .42, I); k.box(-4.7, 4.7, -.2, 0, 3.9, 4.05, I); for (const x of [-4.6, 4.6]) k.box(x - .07, x + .07, -.2, 0, .1, 4, I);
    for (const y of [1.25, 2.4]){ k.box(-4.7, 4.7, y - .05, y + .05, 3.92, 4.02, I); for (const x of [-4.6, 4.6]) k.box(x - .05, x + .05, y - .05, y + .05, .1, 4, I); } for (let x = -4.6; x < 4.7; x += .92) k.box(x - .04, x + .04, 0, 2.4, 3.93, 4.01, I);
    for (const z of [1.4, 2.9]) k.bar([-3.4, 0, z], [2.6, 7.6, z], .1, .3, I); for (let i = 1; i < 12; i++) k.box(-3.6 + i * .5, -3.1 + i * .5, i * .633 - .04, i * .633 + .04, 1.4, 2.9, I); for (const x of [-4, 4]) k.bar([x, -.1, 3.8], [x, -2.6, .1], .12, .12, I);
    many(k.done(), seaMat(U, { name: 'aquarium-iron', vertexColors: true, decl: LAMP_GLSL, f: GROWN + pools }), esc, 'escapes'); }

  // ---- THE LAMPS -------------------------------------------------------------------------------------
  const lampM = [], lampI = []; for (let i = 0; i < LAMPS; i++){ const s = i % 2 ? 1 : -1; lampM.push(trs(s * ST.LX, FL, ST.Z0 - Math.floor(i / 2) * ST.DZ, 0, s > 0 ? Math.PI : 0, 0)); lampI.push(i); }
  { const k = new Kit(), I = '#2e3f38', prof = [[0, 0], [1.05, 0], [1.05, .5], [.85, .7], [.8, 1.9], [.62, 2.2], [.66, 2.5], [.42, 2.9], [.34, 3.4], [.40, 3.6], [.30, 3.9], [.22, 9], [.19, 13.4], [.30, 13.6], [.30, 13.9], [.17, 14.1], [.15, 15], [0, 15]].map(([x, y]) => new THREE.Vector2(x, y));
    k.add(new THREE.LatheGeometry(prof, 14), I); const crook = new THREE.CatmullRomCurve3([[0, 14.6, 0], [0, 16.4, 0], [.6, 17.7, 0], [1.8, 18.1, 0], [2.8, 17.6, 0], [3, 16.8, 0]].map(p => new THREE.Vector3(...p))); k.add(new THREE.TubeGeometry(crook, 26, .13, 7), I);
    const curl = new THREE.CatmullRomCurve3([[.05, 14.8, 0], [.9, 15.2, 0], [1.5, 16, 0], [1.2, 16.7, 0], [.7, 16.4, 0], [.9, 16, 0]].map(p => new THREE.Vector3(...p))); k.add(new THREE.TubeGeometry(curl, 20, .07, 5), I);
    k.add(new THREE.LatheGeometry([[0, .9], [.18, .9], [.25, .55], [.95, .1], [1.25, -.25], [1.25, -.4], [1.05, -.3], [0, .1]].map(([x, y]) => new THREE.Vector2(x, y)), 22).translate(3, 16, 0), I);
    const g = k.done(); many(g, seaMat(U, { name: 'aquarium-lamp', vertexColors: true, side: THREE.DoubleSide, decl: LAMP_GLSL, f: GROWN + pools }), lampM, 'lamps');
    const globe = new THREE.SphereGeometry(.86, 20, 14).scale(1, 1.1, 1).translate(3, 15.35, 0); globe.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(lampI), 1));
    many(globe, seaMat(U, { name: 'aquarium-globe', decl: LAMP_GLSL, vdecl: 'attribute float aI; varying float vI;', v: 'vI = aI;', fdecl: 'varying float vI;', f: 'float on = lampOn(vI); A = vec3(.40, .46, .38); gloss = 1.; E = mix(SODIUM, vec3(1., .82, .52), pow(max(0., dot(N, V)), 1.5)) * on * 2.5;' }), lampM, 'globes');
    const hp = new Float32Array(LAMPS * 3), q = new THREE.Vector3(); lampM.forEach((m, i) => q.set(3, 15.35, 0).applyMatrix4(m).toArray(hp, 3 * i)); const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('aI', new THREE.BufferAttribute(new Float32Array(lampI), 1));
    const halo = new THREE.Mesh(quads(hg, LAMPS), haloMat(U, { decl: LAMP_GLSL, size: '15.', light: 'SODIUM * lampOn(aI) * (.26 + .08 * lampOn(aI))' })); halo.frustumCulled = false; halo.userData.boxes = []; halo.renderOrder = 5; halo.name = 'aquarium:halos'; group.add(halo); }

  // ---- THE ELEVATED LINE, the train that never left, the station ---------------------------------------------
  { const k = new Kit(), I = '#3f5a50', D = '#2a3d38', { z, y } = ST.EL, x0 = -190, x1 = 190; const rivets = [];
    for (const s of [-1, 1]){ const gz = z + s * 5.4; k.box(x0, x1, y - .5, y, gz - .5, gz + .5, I); k.box(x0, x1, y - 4.2, y - 3.7, gz - .5, gz + .5, I); for (let x = x0; x < x1; x += 4){ k.box(x - .14, x + .14, y - 3.8, y - .4, gz - .3, gz + .3, D); k.bar([x, y - 3.7, gz], [x + 4, y - .5, gz], .24, .24, D); k.bar([x + 4, y - 3.7, gz], [x, y - .5, gz], .24, .24, D); } for (let x = x0; x < x1; x += 1) rivets.push(trs(x, y - .25, gz + s * .5), trs(x, y - 3.95, gz + s * .5)); }
    for (let x = x0; x < x1; x += 1.7) k.box(x, x + .7, y, y + .35, z - 5, z + 5, '#4a4030'); for (const s of [-3.1, -.9, 2]) k.box(x0, x1, y + .35, y + .65, z + s - .1, z + s + .1, '#7a6a55');
    for (let x = -182; x < 190; x += 26){ for (const s of [-1, 1]){ const gz = z + s * 5.4; for (const u of [-.8, .8]) k.box(x + u - .2, x + u + .2, FL, y - 4.2, gz - .8, gz + .8, I); for (let h = FL + 2; h < y - 6; h += 2.4) k.bar([x - .7, h, gz + s * .7], [x + .7, h + 2.1, gz + s * .7], .16, .16, D); k.box(x - 1.7, x + 1.7, FL, FL + 1.2, gz - 1.6, gz + 1.6, '#77705c'); k.bar([x - .6, y - 9, gz], [x - 5, y - 4.2, gz], .5, .5, I); k.bar([x + .6, y - 9, gz], [x + 5, y - 4.2, gz], .5, .5, I); }
      k.box(x - .5, x + .5, y - 6, y - 4.2, z - 6, z + 6, I); k.bar([x, FL + 3, z - 5], [x, y - 6, z + 5], .3, .3, D); k.bar([x, FL + 3, z + 5], [x, y - 6, z - 5], .3, .3, D); }
    // the station: a platform on this side, posts, a scalloped canopy, the scaffold of the sign
    const a = -42, b = 17, pz = z + 6; k.box(a, b, y + .6, y + 1.6, pz, pz + 7.4, '#6b5a40'); for (let x = a; x <= b; x += .95) k.box(x - .02, x + .02, y + 1.6, y + 1.64, pz, pz + 7.4, '#33291c');
    for (let x = a + 1; x <= b; x += 8.2){ k.box(x - .22, x + .22, y - 1.5, y + 8.4, pz + 6.4, pz + 6.8, I); k.bar([x, y + 6, pz + 6.6], [x + 2.6, y + 8.3, pz + 6.6], .2, .2, I); k.bar([x, y + 6, pz + 6.6], [x - 2.6, y + 8.3, pz + 6.6], .2, .2, I); k.bar([x, y - 1.2, pz + 6.6], [x, y - 4, pz], .4, .4, I); }
    k.box(a - 1, b + 1, y + 8.4, y + 9, pz - 1, pz + 8.4, '#2f5a50'); for (let x = a - 1; x < b + 1; x += .8) k.add(new THREE.CylinderGeometry(.4, .4, .16, 9, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 * 0).translate(x + .4, y + 8.45, pz + 8.45), '#c9b98e');
    for (const h of [2.8, 3.6]) k.box(a, b, y + h - .06, y + h + .06, pz + 7.2, pz + 7.34, I); for (let x = a; x <= b; x += 1.15) k.box(x - .05, x + .05, y + 1.6, y + 3.6, pz + 7.2, pz + 7.34, I);
    const S = ST.SIGN; for (const h of [.3, 4.4, S.h]) k.box(S.x - 29, S.x + 29, S.y + h - .14, S.y + h + .14, S.z - 1.4, S.z - 1.1, D); for (let i = 0; i <= 12; i++){ const x = S.x - 29 + i * 58 / 12; k.box(x - .16, x + .16, y + 9, S.y + S.h + .2, S.z - 1.5, S.z - 1.2, D); if (i < 12){ k.bar([x, y + 9, S.z - 1.35], [x + 58 / 12, S.y + .3, S.z - 1.35], .16, .16, D); k.bar([x + 58 / 12, y + 9, S.z - 1.35], [x, S.y + .3, S.z - 1.35], .16, .16, D); } if (i % 2 === 0) k.bar([x, S.y + 6, S.z - 1.4], [x, y + 9, S.z - 6], .2, .2, D); }
    // the train: riveted cars with clerestory roofs, their lights still on
    for (const cx of [-52.5, -85.5, -118.5]){ const cz = z - 1, fy = y + 1.9, l = 15.6, w2 = 3.6, c = '#6d2f2a'; k.box(cx - l, cx + l, fy, fy + 2.7, cz - w2, cz + w2, c); k.box(cx - l, cx + l, fy + 5.3, fy + 6.3, cz - w2, cz + w2, c); k.box(cx - l - .2, cx + l + .2, fy + 6.3, fy + 6.7, cz - w2 - .25, cz + w2 + .25, D); k.box(cx - l + .6, cx + l - .6, fy + 6.7, fy + 7.7, cz - 1.7, cz + 1.7, D); k.box(cx - l + .3, cx + l - .3, fy + 7.7, fy + 7.95, cz - 2, cz + 2, D); k.box(cx - l, cx + l, fy + 2.5, fy + 2.75, cz - w2 - .12, cz + w2 + .12, '#c2a25c');
      for (let i = 0; i <= 8; i++){ const x = cx - l + i * (2 * l) / 8; k.box(x - .35, x + .35, fy + 2.7, fy + 5.3, cz - w2, cz + w2, c); } for (const e of [-1, 1]) for (const u of [-1.4, 1.4]) for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(1, 1, .4, 16).rotateX(Math.PI / 2).translate(cx + e * 10 + u, y + 1.3, cz + s * 2), D); k.box(cx + l, cx + l + 1.4, fy + .2, fy + .8, cz - 1, cz + 1, D); }
    put(k.done(), seaMat(U, { name: 'aquarium-el', vertexColors: true, decl: LAMP_GLSL, f: GROWN + pools }), 'elevated');
    many(new THREE.SphereGeometry(.17, 6, 4), seaMat(U, { name: 'aquarium-rivet', color: 0x57756a }), rivets, 'rivets');
    const win = new THREE.PlaneGeometry(31, 2.6), panes = []; for (const cx of [-52.5, -85.5, -118.5]) panes.push(trs(cx, y + 5.9, z - 1 + 3.2)); many(win, seaMat(U, { name: 'aquarium-train', f: 'vec2 q = vec2(vUv.x * 8., vUv.y); float id = floor(q.x) + floor(vP.x / 33.) * 8.; float dead = step(.72, h21(vec2(id, 3.))); float fish = smoothstep(.10, .05, length((fract(q) - vec2(.5 + .35 * sin(uT * .4 + id * 2.), .45 + .1 * sin(uT * .9 + id))) * vec2(1., 2.6))); A = vec3(.03, .06, .06); gloss = 1.4; E = mix(vec3(1., .66, .30), vec3(.75, .9, .55), h21(vec2(id, 8.)) * .6) * (1. - dead) * (.75 + .1 * sin(uT * 1.1 + id)) * (1. - .85 * fish) * (.6 + .4 * vUv.y);' }), panes, 'train-lights'); }

  // ---- THE SIGN: six letters, one a note ---------------------------------------------------------------
  const uSign = { value: new Float32Array(6) };
  { const S = ST.SIGN, H = S.h, W = 6.6, arc = (cx, cy, rx, ry, a0, a1, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; }), q = Math.PI / 2;
    const L = { M: [[[0, 0], [0, 1], [.5, .36], [1, 1], [1, 0]]], A: [[[0, 0], [.5, 1], [1, 0]], [[.2, .36], [.8, .36]]], R: [[[0, 0], [0, 1], [.55, 1], ...arc(.55, .74, .42, .26, q, -q), [0, .48]], [[.5, .48], [1, 0]]], B: [[[0, 0], [0, 1], [.5, 1], ...arc(.5, .76, .40, .24, q, -q), [0, .52]], [[.5, .52], ...arc(.52, .26, .46, .26, q, -q), [0, 0]]], L: [[[0, 1], [0, 0], [.92, 0]]], E: [[[.92, 1], [0, 1], [0, 0], [.92, 0]], [[0, .52], [.76, .52]]] };
    const box = new Kit(), tubes = [], glow = [];
    [...'MARBLE'].forEach((ch, i) => { const x0 = S.x + (i - 2.5) * S.dx - W / 2, P = ([u, v], z = 0) => [x0 + u * W, S.y + v * H, S.z + z];
      for (const st of L[ch]){ for (let j = 1; j < st.length; j++) box.bar(P(st[j - 1]), P(st[j]), 1.7, .5, '#5a2a28'); for (const p of st) box.add(new THREE.CylinderGeometry(.85, .85, .5, 14).rotateX(q).translate(...P(p)), '#5a2a28');
        const c = new THREE.CurvePath(); for (let j = 1; j < st.length; j++) c.add(new THREE.LineCurve3(new THREE.Vector3(...P(st[j - 1], .55)), new THREE.Vector3(...P(st[j], .55)))); const g = new THREE.TubeGeometry(c, Math.max(10, st.length * 7), .20, 8).toNonIndexed(), n = g.attributes.position.count; g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(n).fill(i), 1)); tubes.push(g);
        for (let j = 1; j < st.length; j++) for (let e = 0; e < 1; e += .34){ const A = P(st[j - 1], .7), B = P(st[j], .7); glow.push([A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e, A[2], i]); } } });
    // (the sheet the tubes are mounted on takes their light)
    const sheet = box.done(), sp = sheet.attributes.position, sl = new Float32Array(sp.count); for (let i = 0; i < sp.count; i++) sl[i] = Math.max(0, Math.min(5, Math.round((sp.getX(i) - S.x) / S.dx + 2.5))); sheet.setAttribute('aL', new THREE.BufferAttribute(sl, 1));
    put(sheet, seaMat(U, { name: 'aquarium-letters', vertexColors: true, uniforms: { uSign }, vdecl: 'attribute float aL; uniform float uSign[6]; varying float vS;', v: 'vS = uSign[int(aL + .5)];', fdecl: 'varying float vS;', f: `${GROWN} E += vec3(1., .16, .08) * vS * 1.5 * max(0., N.z);` }), 'letters');
    const tg = mergeGeometries(tubes); tubes.forEach(g => g.dispose()); put(tg, seaMat(U, { name: 'aquarium-neon', uniforms: { uSign }, vdecl: 'attribute float aL; uniform float uSign[6]; varying float vS;', v: 'vS = uSign[int(aL + .5)];', fdecl: 'varying float vS;', f: 'A = vec3(.55, .60, .56); gloss = 1.4; E = mix(vec3(1., .16, .07), vec3(1., .50, .30), pow(max(0., dot(N, V)), 2.)) * vS * 12.;' }), 'neon');
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(glow.flatMap(p => p.slice(0, 3))), 3)); hg.setAttribute('aI', new THREE.BufferAttribute(new Float32Array(glow.map(p => p[3])), 1));
    const h = new THREE.Mesh(quads(hg, glow.length), haloMat(U, { uniforms: { uSign }, decl: 'uniform float uSign[6];', size: '10.', light: 'vec3(1., .16, .07) * uSign[int(aI + .5)] * .082' })); h.frustumCulled = false; h.userData.boxes = []; h.renderOrder = 5; h.name = 'aquarium:sign-glow'; group.add(h); }
  return { group, floor: fu, sign: uSign.value };
}

/** a soft light at each point: quads that turn to the eye (points have a size limit; these don't) */
export function quads(src, n){ const p = src.attributes.position.array, a = src.attributes.aI.array, P = new Float32Array(n * 12), I = new Float32Array(n * 4), C = new Float32Array(n * 8), ix = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++){ P.set(p.subarray(3 * i, 3 * i + 3), 12 * i + 3 * j); I[4 * i + j] = a[i]; C[8 * i + 2 * j] = j % 2 * 2 - 1; C[8 * i + 2 * j + 1] = j > 1 ? 1 : -1; if (!j) ix.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 2, 4 * i + 1, 4 * i + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aI', new THREE.BufferAttribute(I, 1)); g.setAttribute('aC', new THREE.BufferAttribute(C, 2)); g.setIndex(ix); src.dispose(); return g; }
export function haloMat(U, { decl = '', size, light, uniforms = {} }){
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { ...U, ...uniforms },
    vertexShader: `attribute float aI; attribute vec2 aC; varying vec2 vQ; varying vec3 vL; __SEA__ ${decl} void main(){ vQ = aC; vec4 v = viewMatrix * vec4(position, 1.); float d = -v.z; vL = ${light} * exp(-d * vec3(.0085, .0060, .0075)); v.xy += aC * (${size}) * (1. + d * .003); v.z += 1.5; gl_Position = projectionMatrix * v; }`.replace('__SEA__', SEA),
    fragmentShader: `varying vec2 vQ; varying vec3 vL; void main(){ float r = length(vQ); float a = max(0., 1. - r); gl_FragColor = vec4(vL * (a * a * .35 + pow(a, 7.) * 1.1), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
}

