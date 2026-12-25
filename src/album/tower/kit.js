/* ============================================================
   THE WORKSHOP: metals and parts. Every material breathes the same air (sky.js airTo) and is dressed by the floor it
   stands on: frost at the crown, green copper, wet at the street, soot at the furnace (AIR's uniforms, by altitude).
   Finishes are a watchmaker's, done as small tilts of the normal: 'sun' (sunray brushing on wheels), 'geneva' stripes,
   'perlage'. Parts return THREE geometries; Slots merges them, one mesh per metal.
   ============================================================ */
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { AIR, SKY_GLSL } from './sky.js';

const FIN = { none: 0, sun: 1, geneva: 2, perlage: 3, brushed: 4 };
/** o: { green: how much verdigris takes it, grime, fin, air: false, …MeshStandardMaterial } */
export function metal({ green = 0, grime = .5, fin = 'none', back = 0, ...o } = {}){
  const Cls = o.clearcoat || o.transmission ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, m = new Cls({ metalness: 1, roughness: .3, ...o }); m.fog = false;
  const F = FIN[fin] || 0, k = { uGreen: { value: green }, uGrime: { value: grime }, uBack: { value: back } }; m.userData.k = k; m.defines = { ...(m.defines || {}), FIN: F, ...(back ? { BACKLIT: 1 } : {}) };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, AIR, k);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP, vLP, vTX, vTY, vLN;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.); mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
        M = modelMatrix * instanceMatrix;
      #endif
      vWP = (M * q).xyz; vLP = position; vLN = normal; mat3 V = mat3(viewMatrix * M); vTX = V * vec3(1., 0., 0.); vTY = V * vec3(0., 1., 0.); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler3D; varying vec3 vWP, vLP, vTX, vTY, vLN; uniform sampler3D uNoise; uniform float uGreen, uGrime, uBack, uFrost, uWet, uSoot, uSea, uTime; uniform vec3 uKeyCol; ${SKY_GLSL}`)
    .replace('#include <emissivemap_fragment>', `
      { vec3 wn = inverseTransformDirection(normal, viewMatrix); vec4 n1 = texture(uNoise, vWP * .021), n2 = texture(uNoise, vWP * .13), n3 = texture(uNoise, vec3(vWP.x * .31, vWP.y * .035, vWP.z * .31));
        #if FIN == 1
          float r_ = length(vLP.xy), a_ = atan(vLP.y, vLP.x); vec2 tg = vec2(-vLP.y, vLP.x) / max(r_, .01); float sw = sin(a_ * 23. + n2.b * 2.) * .5 + sin(a_ * 61.) * .3; if (abs(vLN.z) > .8){ normal = normalize(normal + (normalize(vTX) * tg.x + normalize(vTY) * tg.y) * sw * .085); roughnessFactor *= .85 + .3 * n2.r; }
        #elif FIN == 2
          if (abs(vLN.z) > .8){ float s_ = fract((vLP.x * .8 + vLP.y * .6) * .62) - .5; normal = normalize(normal + normalize(vTX) * s_ * .26); }
        #elif FIN == 3
          if (abs(vLN.z) > .8){ vec2 g_ = vLP.xy * .8; g_.x += .5 * mod(floor(g_.y), 2.); vec2 f_ = fract(g_) - .5; normal = normalize(normal + (normalize(vTX) * f_.x + normalize(vTY) * f_.y) * .42 * smoothstep(.62, .40, length(f_))); }
        #elif FIN == 4
          normal = normalize(normal + normalize(vTX) * (texture(uNoise, vLP * vec3(3.1, .12, 3.1)).a - .5) * .16);
        #endif
        normal = normalize(normal + (vec3(n2.b, n3.b, n2.g) - vec3(.5, .5, .45)) * .07);
        float g = clamp(smoothstep(.62, .40, n1.b + (n3.b - .5) * .8 + (n2.g - .5) * .35 - uGreen * .55 + .18) * uGreen * 1.35 + smoothstep(.3, .9, wn.y) * uGreen * .25, 0., 1.);
        vec3 pat = mix(vec3(.075, .235, .195), vec3(.24, .50, .41), n2.r * .8 + n3.b * .3); diffuseColor.rgb = mix(diffuseColor.rgb, pat, g); metalnessFactor *= 1. - g * .92; roughnessFactor = mix(roughnessFactor, .82, g);
        diffuseColor.rgb *= 1. - g * .45 * smoothstep(.10, .0, abs(fract(vWP.y * .42) - .5)) ; float gr = smoothstep(.38, .78, n3.b * .6 + n2.b * .5 + max(-wn.y, 0.) * .16) * uGrime; diffuseColor.rgb *= mix(vec3(1.), vec3(.42, .34, .27), gr); roughnessFactor = clamp(roughnessFactor + gr * .22 + (n2.g - .5) * .12, .05, 1.);
        float fr = uFrost * smoothstep(538., 566., vWP.y) * smoothstep(.30, .85, wn.y * .9 + n2.r * .45 - .10); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .87, .95), fr * .85); metalnessFactor *= 1. - fr * .9; roughnessFactor = mix(roughnessFactor, .55, fr);
        float mo = smoothstep(560., 535., vWP.y) * smoothstep(478., 512., vWP.y) * smoothstep(.45, .95, wn.y * .55 + n1.r * .55 + n2.b * .35) * uGrime * 1.2; mo = min(mo, 1.); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.05, .13, .025), vec3(.16, .28, .05), n2.r), mo); metalnessFactor *= 1. - mo; roughnessFactor = mix(roughnessFactor, .95, mo);
        float wt = uWet * (.35 + .65 * smoothstep(.35, .7, n1.b)); roughnessFactor = mix(roughnessFactor, roughnessFactor * .45 + .02, wt); diffuseColor.rgb *= 1. - .3 * wt * (1. - metalnessFactor);
        float so = uSoot * smoothstep(.25, .75, n2.b * .7 + n1.b * .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.016, .014, .013), so * .85); roughnessFactor = mix(roughnessFactor, .8, so * .8); metalnessFactor *= 1. - so * .6;
        float se = uSea * smoothstep(.35, .65, n1.b * .6 + n2.r * .5); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.02, .07, .055), vec3(.12, .17, .12), n2.g), se * .85); roughnessFactor = mix(roughnessFactor, .9, se); metalnessFactor *= 1. - se;
        if (uSea > .001){ vec2 q_ = vWP.xz + vWP.y * vec2(.24, .17); float c_ = min(texture(uNoise, vec3(q_ * .030 + uTime * vec2(.010, .004), uTime * .016)).g, texture(uNoise, vec3(q_ * .037 - uTime * vec2(.006, .011), .5 + uTime * .013)).g); c_ = smoothstep(.42, .72, c_); totalEmissiveRadiance += (diffuseColor.rgb * .8 + .03) * uKeyCol * uSea * c_ * c_ * 1.5 * (.15 + max(wn.y, 0.)) * smoothstep(110., 205., vWP.y); }   // (the net of light a rippled surface throws)
      }
      #include <emissivemap_fragment>`)
    .replace('#include <opaque_fragment>', `
      #ifdef BACKLIT
        { vec3 wv = normalize(vWP - cameraPosition), wn2 = inverseTransformDirection(normal, viewMatrix); float th = pow(max(dot(wv, uSun), 0.), 3.); outgoingLight += diffuseColor.rgb * uBack * (skyBase(normalize(wv + wn2 * .2 * n_noise())) * .6 + uKeyCol * th * 1.6 * smoothstep(-.1, .05, uSun.y)); }
      #endif
      #include <opaque_fragment>`.replace(' * n_noise()', ''))
    .replace('#include <fog_fragment>', `{ vec4 A = airTo(cameraPosition, vWP); gl_FragColor.rgb = gl_FragColor.rgb * A.a + A.rgb * gl_FragColor.a; }`); };
  m.customProgramCacheKey = () => 'tower' + F + (back ? 'b' : ''); return m;
}
/** the same metal once more, to change (a plain .clone() forgets the workshop's shader) */
export function again(m, o = {}){ const c = m.clone(); c.defines = { ...m.defines }; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.setValues(o); return c; }
/** a light that shines by itself (windows, neon, embers), seen through the same air. add: additive */
export function glowMat(color, k = 1, { add = false, map = null, side = THREE.FrontSide, opacity = 1 } = {}){
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side, map, ...(add ? { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity } : {}) }); m.fog = false; m.toneMapped = false;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, AIR); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        q = instanceMatrix * q;
      #endif
      vWP = (modelMatrix * q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; ${SKY_GLSL}`).replace('#include <fog_fragment>', `{ vec4 A = airTo(cameraPosition, vWP); gl_FragColor.rgb = gl_FragColor.rgb * A.a${add ? '' : ' + A.rgb'}; }`); };
  m.customProgramCacheKey = () => 'towerglow' + (add ? 1 : 0); return m;
}
export function makeMetals(){
  return {
    brass: metal({ color: 0xdcb870, roughness: .24, grime: .5 }), wheel: metal({ color: 0xe0bd76, roughness: .23, grime: .35, fin: 'sun' }), plate: metal({ color: 0xd2ad6c, roughness: .27, grime: .55, fin: 'geneva' }), perl: metal({ color: 0xb5935f, roughness: .33, grime: .6, fin: 'perlage' }),
    gold: metal({ color: 0xffd07a, roughness: .15, grime: .12 }), bronze: metal({ color: 0x6e553c, roughness: .42, grime: .6, green: .30 }), iron: metal({ color: 0x2b2c31, roughness: .44, metalness: .85, grime: .4 }), blued: metal({ color: 0x24459c, roughness: .17, grime: .08 }),
    steel: metal({ color: 0xb9bec6, roughness: .22, grime: .22, fin: 'brushed' }), copper: metal({ color: 0xb8623a, roughness: .30, grime: .3 }), verdigris: metal({ color: 0x9a5a38, roughness: .5, green: 1, grime: .45 }), roof: metal({ color: 0x9a5a38, roughness: .5, green: .85, grime: .5 }),
    enamel: metal({ color: 0xe9e4d6, metalness: 0, roughness: .16, grime: .18, clearcoat: 1, clearcoatRoughness: .08 }), black: metal({ color: 0x0b0b0d, metalness: 0, roughness: .25, grime: 0 }), wood: metal({ color: 0x5a2f1b, metalness: 0, roughness: .42, grime: .3, clearcoat: .6, clearcoatRoughness: .25, fin: 'brushed' }),
    ruby: metal({ color: 0xb00f22, metalness: 0, roughness: .06, grime: 0, clearcoat: 1, clearcoatRoughness: .03, emissive: 0x7a0010, emissiveIntensity: .9 }),
    glass: metal({ color: 0xcfe6e2, metalness: 0, roughness: .05, grime: 0, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }), ice: metal({ color: 0xd9ecff, metalness: 0, roughness: .10, grime: 0, transparent: true, opacity: .62, clearcoat: 1, clearcoatRoughness: .05 }),
  };
}

/* ---------- shapes ---------- */
const flat = g => g.index ? g.toNonIndexed() : g;
export const T4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
/** a frame: origin p, its z along n, its y as near `up` as may be */
export function basis(p, n, up = [0, 1, 0]){ const z = new THREE.Vector3(...n).normalize(), u = new THREE.Vector3(...up); if (Math.abs(u.dot(z)) > .995) u.set(1, 0, 0); const x = new THREE.Vector3().crossVectors(u, z).normalize(), y = new THREE.Vector3().crossVectors(z, x); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(...p); }
export class Slots {                                       // geometry by metal, merged at the end
  constructor(){ this.g = {}; }
  add(slot, geo, m = null){ let g = flat(geo); if (g === geo) g = geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); if (m) g.applyMatrix4(m); if (m && m.determinant() < 0){ const p = g.attributes.position.array, n = g.attributes.normal.array; for (const a of [p, n]) for (let i = 0; i < a.length; i += 9) for (let q = 0; q < 3; q++){ const z = a[i + 3 + q]; a[i + 3 + q] = a[i + 6 + q]; a[i + 6 + q] = z; } } (this.g[slot] ||= []).push(g); return this; }
  merge(o, m = null){ for (const k in o.g) for (const g of o.g[k]) this.add(k, g, m); return this; }
  geos(){ const out = {}; for (const k in this.g) out[k] = mergeGeometries(this.g[k]); return out; }
  mesh(metals, { cast = true, recv = true } = {}){ const G = new THREE.Group(), q = this.geos(); for (const k in q){ const m = new THREE.Mesh(q[k], metals[k] || k); m.castShadow = cast && !m.material.transparent; m.receiveShadow = recv; m.name = k; G.add(m); } return G; }
  /** one instanced mesh per metal */
  inst(metals, mats, { cast = true, recv = true } = {}){ const G = new THREE.Group(), q = this.geos(); for (const k in q){ const m = new THREE.InstancedMesh(q[k], metals[k], mats.length); mats.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = cast && !m.material.transparent; m.receiveShadow = recv; m.name = k; m.computeBoundingSphere(); G.add(m); } return G; }
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (r, h, n = 24, r2 = r, open = false) => new THREE.CylinderGeometry(r2, r, h, n, 1, open);
export const ball = (r, n = 16) => new THREE.SphereGeometry(r, n, Math.max(6, n * .6 | 0));
export const torus = (R, r, n = 64, k = 10, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, k, n, arc);
/** turned on the lathe: pts [[r, y], …], sharp where the profile is */
export function lathe(pts, n = 64){ return toCreasedNormals(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])), n), .6); }
export function pipe(pts, r, { n = 0, k = 8, closed = false } = {}){ const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'centripetal'); return new THREE.TubeGeometry(c, n || Math.max(6, pts.length * 6), r, k, closed); }
/** cut from plate: centred in z, with a bright chamfer */
export function cut(shape, d, bevel = .08, seg = 1, curve = 10){ return new THREE.ExtrudeGeometry(shape, { depth: d - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: curve }).translate(0, 0, -d / 2 + bevel); }
/** a bevelled bar: its length along x, its face up z */
export function bar(L, w, d, { bevel = .07, hole = 0 } = {}){ const s = new THREE.Shape(), a = L / 2, b = w / 2, r = Math.min(.12, b * .4); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  if (hole) for (const q of [-1, 1]){ const h = new THREE.Path(); h.absarc(q * L * .276, 0, hole, 0, 6.2832, true); s.holes.push(h); } return cut(s, d, bevel, 2, 5); }

/* ---------- wheels ---------- */
export const MODULE = .62;                               // the tower's one tooth size: pitch radius = MODULE × teeth / 2
export const pitchR = N => MODULE * N / 2;
/** a crossed-out wheel in the xy plane: tooth 0 points along +x. sp spokes, thick w */
export function wheelGeo(N, { w = 1.1, sp = 6, rim = 0, hub = 0, m = MODULE } = {}){
  const R = m * N / 2, ro = R + m * .92, ri = R - m * 1.12, s = new THREE.Shape(), a = Math.PI * 2 / N; rim ||= Math.max(1.0, R * .11); hub ||= Math.max(1.1, R * .17);
  for (let i = 0; i < N; i++) for (const [q, r] of [[-.31, ri], [-.27, R - m * .2], [-.13, ro - .06 * m], [-.09, ro], [.09, ro], [.13, ro - .06 * m], [.27, R - m * .2], [.31, ri]]){ const x = Math.cos((i + q) * a) * r, y = Math.sin((i + q) * a) * r; i || q > -.31 ? s.lineTo(x, y) : s.moveTo(x, y); }
  const r1 = ri - rim, half = Math.max(.35, R * .045);
  if (sp && r1 > hub + 1.2) for (let i = 0; i < sp; i++){ const h = new THREE.Path(), A = i / sp * Math.PI * 2, B = (i + 1) / sp * Math.PI * 2, d0 = Math.asin(half * 1.5 / hub), d1 = Math.asin(half * .8 / r1), n = 10;      // the crossings: spokes that swell to the hub
    for (let k = 0; k <= n; k++){ const q = A + d1 + (B - A - 2 * d1) * k / n; k ? h.lineTo(Math.cos(q) * r1, Math.sin(q) * r1) : h.moveTo(Math.cos(q) * r1, Math.sin(q) * r1); }
    for (let k = 0; k <= 4; k++){ const q = B - d0 - (B - A - 2 * d0) * k / 4; h.lineTo(Math.cos(q) * hub, Math.sin(q) * hub); } s.holes.push(h); }
  const c = new THREE.Path(); c.absarc(0, 0, Math.min(.55, hub * .4), 0, Math.PI * 2, true); s.holes.push(c);
  const g = cut(s, w, Math.min(.12, w * .2), 1, 16); return g;
}
/** the hub's jewel, collar and screws */
export function wheelHub(R, w){ const S = new Slots(), h = Math.max(1.1, R * .17); S.add('gold', torus(h * .78, .13, 40, 8), T4(0, 0, w / 2)).add('gold', torus(h * .78, .13, 40, 8), T4(0, 0, -w / 2)).add('blued', cyl(h * .40, w + 1.0, 28), T4(0, 0, 0, Math.PI / 2)).add('ruby', torus(h * .52, h * .10, 32, 10), T4(0, 0, w / 2 + .05)).add('ruby', torus(h * .52, h * .10, 32, 10), T4(0, 0, -w / 2 - .05));
  return S; }
/** how far wheel b (Nb teeth, seen in direction d from wheel a) has turned when a (Na) has turned by A: a tooth always in a gap */
export const mesh = (A, Na, Nb, d) => d + Math.PI - Math.PI / Nb + (d - A) * Na / Nb;
/** one tooth a beat, as an escapement lets it go: a step, a small recoil, still */
export function tick(beats){ const b = Math.floor(beats), f = (beats - b) * .5 / .17; return b + (f >= 1 ? 1 : 1 - (1 - f) ** 3 * Math.cos(f * 7.5)); }

/* ---------- things that ring ---------- */
/** an English handbell, mouth down, crown at the origin; r its mouth */
export function bellGeo(r){ const S = new Slots(); S.add('gold', lathe([[.0, 0], [r * .22, 0], [r * .42, -r * .10], [r * .55, -r * .45], [r * .62, -r * .95], [r * .76, -r * 1.35], [r, -r * 1.62], [r * 1.0, -r * 1.70], [r * .93, -r * 1.68], [r * .70, -r * 1.33], [r * .56, -r * .93], [r * .48, -r * .45], [r * .1, -r * .12]], 40)).add('brass', torus(r * .985, r * .045, 48, 8), T4(0, -r * 1.66, 0, Math.PI / 2)).add('blued', cyl(r * .10, r * .5, 14), T4(0, r * .22, 0)).add('blued', ball(r * .17, 14), T4(0, r * .48, 0)); return S; }
/** a sprung bar's stroke, u seconds from its strike: it winds back, swings, meets the marble at 0 still moving, follows through and settles */
export function swat(u, amp = .34){ if (u < -.5) return 0; if (u < -.11){ const x = (u + .5) / .39; return -amp * x * x * (3 - 2 * x); } if (u < 0){ const x = (u + .11) / .11; return -amp * (1 - x ** 1.7); } return amp * .52 * Math.exp(-u * 7.5) * Math.sin(u * 27) ; }
/** how long a bar sounds as (a bar's length goes as 1 / √f) */
export const barLen = (midi, at60 = 3.7) => at60 * Math.pow(2, (60 - midi) / 24);
/** a bar the marble strikes: hit = { t, c: the contact, n: its face (unit) }, `along` the way it lies. → { group, update(t) }: its face is AT c when it is struck */
export function struckBar(metals, hit, { L, w = 1.05, d = .30, along, slot = 'brass', amp = .34, trim = 'blued' }){
  const g = new THREE.Group(), S = new Slots(); S.add(slot, bar(L, w, d, { hole: .15, bevel: .06 }), T4(0, 0, -d / 2)); for (const q of [-1, 1]) S.add(trim, cyl(.12, .5, 12), T4(q * L * .276, 0, -d - .05, Math.PI / 2)).add('gold', torus(.17, .05, 20, 8), T4(q * L * .276, 0, .01)); S.add('bronze', box(L * .64, .34, .12), T4(0, 0, -d - .34)); g.add(S.mesh(metals));
  const B = basis(hit.c, hit.n, along); B.multiply(T4(0, 0, 0, 0, 0, Math.PI / 2)); g.matrixAutoUpdate = false; const N = new THREE.Vector3(...hit.n), M = new THREE.Matrix4();
  return { group: g, B, foot: [0, 1, 2].map(i => hit.c[i] - hit.n[i] * (d + .5)), update(t){ const k = swat(t - hit.t, amp); M.makeTranslation(N.x * k, N.y * k, N.z * k); g.matrix.multiplyMatrices(M, B); g.matrixWorldNeedsUpdate = true; } };
}
/** a light lattice beam through points (a stair's stringer): two chords `h` apart and the zigzag between */
export function truss(S, pts, { h = .9, r = .09, pitch = 1.1, slot = 'brass', web = 'bronze' } = {}){ const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), L = c.getLength(), n = Math.max(4, Math.round(L / pitch)), A = c.getSpacedPoints(n), dn = p => [p.x, p.y - h, p.z], T = (a, b, q) => S.add(web, rod(a, b, q)); S.add(slot, new THREE.TubeGeometry(c, n * 4, r * 1.35, 10)).add(slot, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(A.map(p => new THREE.Vector3(...dn(p)))), n * 4, r, 9));
  for (let i = 0; i < n; i++){ const a = A[i], b = A[i + 1]; T(a.toArray(), dn(a), r * .55); T(i % 2 ? a.toArray() : dn(a), i % 2 ? dn(b) : b.toArray(), r * .5); } for (const e of [A[0], A[n]]) S.add('gold', ball(r * 2.6, 16), T4(e.x, e.y, e.z)); return S; }
export function rod(a, b, r, k = 8){ const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), k, 1); return g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); }
/** a cock: a pierced cantilever plate from the wall point a out to b (its foot `deep` tall), the tower's one kind of bracket */
export function cock(S, a, b, { deep = 4, w = .32, tip = .5, slot = 'plate' } = {}){ const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), H = b[1] - a[1], s = new THREE.Shape(); s.moveTo(0, tip); s.quadraticCurveTo(L * .5, H * .35 + tip, L, H + tip * .8); s.absarc(L, H, tip * .8, Math.PI / 2, -Math.PI / 2, true); s.quadraticCurveTo(L * .42, H * .30 - tip * 1.0, 0, -deep); s.closePath();
  const lo = u => { const q = 1 - u; return q * q * (H - tip * .8) + 2 * q * u * (H * .30 - tip) + u * u * -deep; }, hi = u => { const q = 1 - u; return q * q * (H + tip * .8) + 2 * q * u * (H * .35 + tip) + u * u * tip; }, xl = u => (1 - u) * (1 - u) * L + 2 * (1 - u) * u * L * .42, xh = u => (1 - u) * (1 - u) * L + 2 * (1 - u) * u * L * .5; if (L > 4) for (const [u0, u1] of [[.40, .60], [.66, .80], [.85, .95]]){ const h = new THREE.Path(), m = 6, k = .24; for (let i = 0; i <= m; i++){ const u = u0 + (u1 - u0) * i / m, y0 = lo(u), y1 = hi(u); i ? h.lineTo(xh(u), y1 + (y0 - y1) * k) : h.moveTo(xh(u), y1 + (y0 - y1) * k); } for (let i = m; i >= 0; i--){ const u = u0 + (u1 - u0) * i / m, y0 = lo(u), y1 = hi(u); h.lineTo(xl(u), y0 + (y1 - y0) * k); } if (hi(u0) - lo(u0) > .9) s.holes.push(h); }
  S.add(slot, cut(s, w, .06, 1, 14), T4(a[0], a[1], a[2], 0, -Math.atan2(dz, dx), 0)); S.add('blued', ball(.16, 12), T4(...b)); return S; }
/** a stand-off arm from a to b that leaves a straight and arrives flat */
export function arm(S, a, b, r = .16, slot = 'iron'){ const m = [a[0] + (b[0] - a[0]) * .5, b[1] + (a[1] - b[1]) * .25, a[2] + (b[2] - a[2]) * .5]; S.add(slot, pipe([a, [a[0] + (m[0] - a[0]) * .35, a[1] + (m[1] - a[1]) * .75, a[2] + (m[2] - a[2]) * .35], [m[0] + (b[0] - m[0]) * .4, m[1] + (b[1] - m[1]) * .8, m[2] + (b[2] - m[2]) * .4], b], r, { n: 16, k: 8 })); return S; }

/** the marble's rail: two rods under it, sleepers at an even pitch (their ticks ARE its speed). F = railFrames */
export function railGeo(F, { rod = .085, gauge = .5, R = .45, slot = 'brass', tie = 'bronze', pitch = 1.1, from = 0, to = 1, shod = null, open = false } = {}){   // open: no spine and few sleepers, for a wall of rail the eye must look through
  if (open) pitch *= 2.6;
  const S = new Slots(), L = F[F.length - 1].s, G2 = gauge / 2, sp = (G2 * (R + rod)) / R, dn = Math.sqrt((R + rod) ** 2 - sp * sp), A = F.filter(f => f.s >= from * L - 1e-6 && f.s <= to * L + 1e-6);
  const V = (f, x, y) => new THREE.Vector3(f.p[0] + f.S[0] * x + f.U[0] * y, f.p[1] + f.S[1] * x + f.U[1] * y, f.p[2] + f.S[2] * x + f.U[2] * y);
  for (const q of [-1, 1]){ const c = new THREE.CatmullRomCurve3(A.map(f => V(f, q * sp, -dn))); S.add(slot, new THREE.TubeGeometry(c, A.length * 2, rod, 9)); }
  const tie_ = bar(sp * 2 + .34, .2, .09, { bevel: .03 }); let k = 0;
  for (let s = from * L + pitch / 2; s < to * L; s += pitch){ while (k < F.length - 2 && F[k + 1].s < s) k++; const f = F[k], p = V(f, 0, -dn - rod - .03), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...f.S), new THREE.Vector3(...f.T), new THREE.Vector3(...f.U)).setPosition(p); S.add(shod && s / L >= shod[0] && s / L <= shod[1] ? 'copper' : tie, tie_, m); }
  if (!open){ const c = new THREE.CatmullRomCurve3(A.map(f => V(f, 0, -dn - rod - .22))); S.add(tie, new THREE.TubeGeometry(c, A.length, .1, 7)); }      // the spine under the sleepers
  if (shod) for (const q of [-1, 1]){ const B = F.filter(f => f.s >= shod[0] * L && f.s <= shod[1] * L); if (B.length > 3){ const c = new THREE.CatmullRomCurve3(B.map(f => V(f, q * (sp + .24), -dn + .10))); S.add('copper', new THREE.TubeGeometry(c, B.length * 2, .13, 8)); } }
  return S;
}

/* ---------- the round door: a watch jewel ----------
   Ruby ring, gold chaton, three blued screws, eight petals that open like a flower. It faces +z; the opening is R. */
/** the light behind a door: a barrel seen into (ray against tube, so it has parallax), a hot heart, a deep rim, slow rays. It is a
    LAMP: alpha −50 tells the lens to lay no corner shade on it. ball(p): a soft dark round the marble, so gold never sits on gold */
export function doorLight(R, { core = 0xffe6b8, mid = 0xffb060, rim = 0x7a3010 } = {}){
  const c = x => ({ value: new THREE.Color(x) }), U = { ...AIR, uCore: c(core), uMidC: c(mid), uRim: c(rim), uBall: { value: new THREE.Vector3(0, 0, 99) } };
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP, vE, vWP; void main(){ vP = position; vWP = (modelMatrix * vec4(position, 1.)).xyz; vE = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vP, vE, vWP; uniform vec3 uCore, uMidC, uRim, uBall; uniform float uTime; ${SKY_GLSL}
    void main(){ vec3 d = normalize(vP - vE); vec2 p = vP.xy / ${R.toFixed(3)}, q = d.xy / max(-d.z, .05); float A = dot(q, q), B = dot(p, q), C = dot(p, p) - 1.06, z = (-B + sqrt(max(B * B - A * C, 0.))) / max(A, 1e-5), D = 1.5, far_ = smoothstep(D * .97, D * 1.03, z); z = min(z, D); vec2 h = p + q * z; float r = length(h), a = atan(h.y, h.x);
      float ray = .5 + .5 * sin(a * 9. + uTime * .21 + sin(a * 4. - uTime * .13) * 1.4), ray2 = .5 + .5 * sin(a * 23. - uTime * .17 + sin(a * 5.) * 2.), k = z / D; vec3 c, w = mix(uRim * .35, uMidC * .8, k * k * k) * (.62 + .38 * smoothstep(.0, .22, abs(fract(z * 5.2) - .5)));
      { c = mix(uRim, uMidC, smoothstep(1.05, .42, r)); c = mix(c, uCore, smoothstep(.62, .02, r)); c *= .62 + .9 * exp(-r * r * 3.4); c *= mix(1., .58 + .62 * ray * ray + .22 * ray2, smoothstep(.10, .55, r)); } c = mix(w, c, far_);
      vec3 b = uBall; vec2 e = (vP.xy + (b.z > .0 ? (vE.xy - vP.xy) * clamp(b.z / max(vE.z, .1), 0., .95) : vec2(0.)) - b.xy); c *= 1. - .62 * exp(-dot(e, e) * 1.5) * smoothstep(9., 2., abs(b.z));
      vec4 F = airTo(cameraPosition, vWP); gl_FragColor = vec4(c * 1.15 * F.a + F.rgb, -50.); }` }); m.blending = THREE.NoBlending; return m;
}
/** what each world does to its door: ring (enamel), bead, petal (a metal), vein, and the colours of the light in it (WORLDS[i].jewel) */
export function jewel({ metals, R, glow, dress = {} }){
  const G = new THREE.Group(), S = new Slots(), en = o => metal({ metalness: 0, roughness: .12, grime: .1, clearcoat: 1, clearcoatRoughness: .05, ...o }), own = { ring: en({ color: dress.ring ?? 0x5e0612, ...(dress.lit ? { emissive: dress.lit, emissiveIntensity: dress.shine ?? .35 } : { emissive: dress.ring ?? 0x5e0612, emissiveIntensity: .18 }) }) }; metals = { ...metals, ring: own.ring };
  if (dress.wound){ S.add('ring', torus(R + .42, .36, 96, 16)); for (let i = 0; i < 150; i++){ const a = i / 150 * 6.2832; S.add(i % 15 < 2 ? 'gold' : 'ring', torus(.40, .055, 14, 5), T4(Math.cos(a) * (R + .42), Math.sin(a) * (R + .42), 0, 0, 0, a).multiply(T4(0, 0, 0, Math.PI / 2 - .25, 0, 0))); } }   // (a ring of wound thread)
  else S.add('ring', torus(R + .42, .42, 96, 22)); if (dress.bead) for (let i = 0; i < 36; i++){ const a = (i + .5) / 36 * 6.2832; S.add(dress.bead, ball(.085, 10), T4(Math.cos(a) * (R + .42), Math.sin(a) * (R + .42), .40)); }
  S.add('gold', lathe([[R + .78, -.5], [R + .80, .22], [R + 1.0, .38], [R + 1.22, .30], [R + 1.30, .05], [R + 1.75, .0], [R + 1.95, -.14], [R + 2.0, -.6], [R + .78, -.6]], 96), T4(0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 48; i++) S.add('gold', ball(.10, 8), T4(Math.cos(i / 48 * 6.2832) * (R + 1.5), Math.sin(i / 48 * 6.2832) * (R + 1.5), .05));
  for (let i = 0; i < 3; i++){ const a = i / 3 * 6.2832 + .52, x = Math.cos(a) * (R + 1.36), y = Math.sin(a) * (R + 1.36); S.add('blued', lathe([[0, .30], [.42, .28], [.5, .20], [.5, -.2]], 28), T4(x, y, .06, Math.PI / 2)).add('black', box(.84, .10, .05), T4(x, y, .355, 0, 0, a * 2.3)); }
  S.add('bronze', lathe([[R + .1, -.4], [R + .1, -5.8], [R + 1.9, -5.8], [R + 2.1, -3.2], [R + 1.7, -.5]], 64), T4(0, 0, 0, Math.PI / 2));
  for (const z of [-1.4, -2.8, -4.2]) S.add('brass', torus(R + 1.98, .13, 72, 8), T4(0, 0, z));
  G.add(S.mesh(metals));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R + .25, 96), doorLight(R, dress.light || { mid: glow })); disc.position.z = -.35; disc.userData.matte = 'disc'; G.add(disc);       // the film shows here
  // its leaves: 'petal' (they taper), or whole sectors that close without a chink: 'plate' (straight edges: shutters, wax cells), 'blade' (edges swept round, like a turbine's)
  const { n = 12, shape = 'petal', sweep = 0 } = dress.leaf || {}, ps = new THREE.Shape(), w = Math.PI / n;
  if (shape !== 'petal'){ const E = (s, u) => { const r = R * 1.03 * u, a = s * w + sweep * (1 - u) * (1 - u); return [Math.sin(a) * r, Math.cos(a) * r]; }, gap = .985; ps.moveTo(0, 0); for (let i = 1; i <= 12; i++) ps.lineTo(...E(-gap, i / 12)); for (let i = 1; i <= 10; i++) ps.lineTo(...E(-gap + 2 * gap * i / 10, 1)); for (let i = 11; i >= 1; i--) ps.lineTo(...E(gap, i / 12)); ps.lineTo(0, 0); }
  else { ps.moveTo(0, 0); ps.quadraticCurveTo(-Math.tan(w) * R * .62, R * .42, -Math.sin(w) * R * 1.03, R * Math.cos(w)); ps.lineTo(0, R * 1.04); ps.lineTo(Math.sin(w) * R * 1.03, R * Math.cos(w)); ps.quadraticCurveTo(Math.tan(w) * R * .62, R * .42, 0, 0); }
  const pg = cut(ps, .09, .03, 1, 8).translate(0, -R * .97, 0), rb = pipe([.12, .5, .94].map((q, i) => { const u = 1 - q, a = sweep * q * q; return [Math.sin(a) * R * u, Math.cos(a) * R * u - R * .97, [.05, .10, .07][i]]; }), shape === 'petal' ? .045 : .075, { n: 10, k: 6 }), petals = [];                            // hinged at its foot, tip toward the middle
  for (let i = 0; i < n; i++){ const h = new THREE.Group(), q = new THREE.Group(), a = new THREE.Mesh(pg, metals[dress.petal] || metals.gold), b = new THREE.Mesh(rb, metals[dress.vein] || metals.blued); a.castShadow = true; q.add(a, b); q.position.set(0, R * .97, .02); h.rotation.z = i / n * Math.PI * 2; h.add(q); G.add(h); petals.push(q); }
  const _b = new THREE.Vector3(); return { group: G, disc, /** the marble's place, world */ ball(p){ _b.set(...p); G.updateWorldMatrix(true, false); G.worldToLocal(_b); disc.material.uniforms?.uBall.value.copy(_b); }, /** 0 shut … 1 a flower */ open(u){ petals.forEach((q, i) => { const k = Math.max(0, Math.min(1, u * 1.35 - (shape === 'petal' ? i % 2 : shape === 'blade' ? 0 : i / n) * .35)); q.rotation.x = -(k * k * (3 - 2 * k)) * 2.05; }); } };
}
/** a soft round light */
export function haloTex(){ const N = 128, d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++){ const x = (i % N + .5) / N * 2 - 1, y = (Math.floor(i / N) + .5) / N * 2 - 1, r = Math.hypot(x, y), a = Math.max(0, 1 - r) ** 2 * .35 + Math.exp(-r * r * 26) * .65; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255 * Math.min(1, a * (r < 1 ? 1 : 0)); d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
export function halo(tex, color, k, size){ const m = new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(color).multiplyScalar(k), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false }), s = new THREE.Sprite(m); s.scale.setScalar(size); s.userData.matte = 'hide'; return s; }
