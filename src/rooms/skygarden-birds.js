import * as THREE from 'three';
import { MAX_BIRDS, HOUSE } from './skygarden-score.js';
import { RAINS } from './skygarden-rain.js';
import { VINE } from './skygarden-vine.js';
import { SKYLIGHT } from './skygarden-house.js';
/* ============================================================
   PAPER. Blank sheets hang on two lines strung from the rain's stems to the spine, like washing. Each note of the
   song in the middle folds one into a bird, finishing on the note; they sit on the line; and when the first wave
   comes back they go, one a note, up and out through the crown as it opens.
   A sheet and a bird are the same thirteen points of paper: the shader folds one into the other.
   ============================================================ */
export function makeBirds(floor, shared){
  // the points: [sheet x, y] → [bird x (along), y, z (wing)]
  const V = { a: [[-1, 1], [-1.5, .55, 0]], b: [[0, 1], [0, .12, -.95]], c: [[1, 1], [1.0, .95, 0]], d: [[-1, 0], [-.55, .05, .18]], e: [[0, 0], [0, .16, 0]], f: [[1, 0], [.60, .10, .14]], g: [[-1, -1], [-.55, .05, -.18]], h: [[0, -1], [0, .12, .95]], i: [[1, -1], [1.42, .72, 0]], j: [[0, .02], [.05, -.42, 0]] };
  const tris = [['a', 'd', 'e'], ['a', 'e', 'b'], ['b', 'e', 'f'], ['b', 'f', 'c'], ['d', 'g', 'e'], ['e', 'g', 'h'], ['e', 'h', 'f'], ['f', 'h', 'i'], ['f', 'i', 'c'], ['d', 'j', 'e'], ['e', 'j', 'f']], p = [], q = [], w = [];
  for (const t of tris) for (const k of t){ p.push(...V[k][0], 0); q.push(...V[k][1]); w.push(k === 'b' ? -1 : k === 'h' ? 1 : 0); }
  const base = new THREE.InstancedBufferGeometry(); base.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); base.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 3)); base.setAttribute('aW', new THREE.Float32BufferAttribute(w, 1));
  const A = { aH: new THREE.InstancedBufferAttribute(new Float32Array(MAX_BIRDS * 4), 4), aT: new THREE.InstancedBufferAttribute(new Float32Array(MAX_BIRDS * 4), 4) }; for (const k in A) base.setAttribute(k, A[k]); base.instanceCount = 0;
  const u = { ...shared, uTau: { value: -9 }, uHang: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute vec3 aQ; attribute float aW; attribute vec4 aH, aT; uniform float uTau, uT, uHang; varying vec3 vW; varying float vGold; varying vec2 vS;
      vec3 path(float a, float s){ float r0 = length(aH.xz - vec2(${HOUSE.x.toFixed(1)}, ${HOUSE.z.toFixed(1)})), th0 = atan(aH.z - ${HOUSE.z.toFixed(1)}, aH.x), k = smoothstep(0., 2.5, a), th = th0 + (.42 * a - .42 * (1. - exp(-a))) * (.8 + .4 * s), r = mix(r0, 25. + 9. * s, smoothstep(0., 5., a)) + 1.1 * (1. - exp(-a * 1.6)) + max(0., a - 9.) * 11.; float y = aH.y - 1.1 * a * a * exp(-a * 1.5) * 4. + (a * a / (a + 1.6)) * (8.2 + 2.2 * s); return vec3(${HOUSE.x.toFixed(1)} + cos(th) * r, y, ${HOUSE.z.toFixed(1)} + sin(th) * r); }
      void main(){ float fo = clamp((uTau - aT.x + 1.1) / 1.1, 0., 1.); fo = fo * fo * (3. - 2. * fo); float st = floor(fo * 4.) / 4. + smoothstep(.1, .9, fract(fo * 4.)) / 4.; if (fo >= 1.) st = 1.; float a = max(0., uTau - aT.y), fly = smoothstep(0., .35, a);
        vec3 S = vec3(position.xy * vec2(.66, 1.05 * uHang) - vec2(0., 1.05 * uHang), .10 * sin(position.y * 2. + uT * 1.6 + aH.x) * (1. - position.y)), B = aQ; float fl = fly * sin(uTau * (9. + 2. * aT.w) + aT.w * 20.) * (1. - .4 * smoothstep(8., 10., a)) + (1. - fly) * .10 * sin(uT * 2. + aT.w * 9.); B.y += abs(aW) * (.62 * fl + .35 * (1. - fly)); B.z *= 1. - .22 * abs(fl) - .45 * (1. - fly);
        vec3 c = aH.xyz, fw = vec3(cos(aH.w), 0., sin(aH.w)); if (a > 0.){ c = path(a, aT.w); fw = normalize(mix(fw, normalize(path(a + .06, aT.w) - c + fw * .02), smoothstep(.1, .8, a))); }
        vec3 sd = normalize(cross(fw, vec3(0., 1., 0.))), up = cross(sd, fw); vec3 P1 = vec3(cos(aH.w), 0., sin(aH.w)) * S.x + vec3(0., S.y, 0.) + sd * S.z, P2 = fw * B.x + up * (B.y + .3 * (1. - fly)) + sd * B.z;
        vW = c + mix(P1, P2 * (1.35 + 1.1 * smoothstep(0., 4., a)), st) * 1.25; vGold = aT.z; vS = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: SKYLIGHT + `varying vec3 vW; varying float vGold; varying vec2 vS; void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(n, v) > 0.) n = -n; vec3 b = mix(vec3(.80, .76, .66), vec3(.95, .55, .12), vGold); b *= .94 + .06 * sin(vS.y * 40.); vec3 c = daylit(b * .8, n, v, .8) + b * vec3(.62, .58, .52) * uDusk * (.35 + .4 * abs(n.y)); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(base, mat); m.frustumCulled = false; m.userData.boxes = []; m.name = 'paper'; const group = new THREE.Group(); group.name = 'birds'; group.add(m);
  // the lines
  const sag = 2.6, at = (s, f, row) => [s * RAINS.x * (1 - f) + VINE.x + s * 3.4 * f, floor + 30.5 + 7.5 * row + 3 * f - sag * 4 * f * (1 - f), (RAINS.z - 2.4) * (1 - f) + (VINE.z + 2) * f], lp = [];
  for (const s of [-1, 1]) for (const r of [0, 1]) for (let i = 0; i < 40; i++) lp.push(...at(s, i / 40, r), ...at(s, (i + 1) / 40, r));
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); const line = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x4d5a50 })); line.name = 'lines'; group.add(line);
  return { group, u, score(S){ const n = S.birds.length; S.birds.forEach((b, i) => { const s = i % 2 ? 1 : -1, r = (i >> 1) % 2, m2 = Math.ceil(n / 4), f = ((i >> 2) + .8) / (m2 + .7), p = at(s, f, r), q = at(s, f + .01, r); A.aH.setXYZW(i, ...p, Math.atan2(q[2] - p[2], q[0] - p[0])); A.aT.setXYZW(i, b.fold, b.fly, i % 7 === 3 ? 1 : 0, ((i * 7) % 11) / 11); }); base.instanceCount = n; A.aH.needsUpdate = A.aT.needsUpdate = true; },
    // in the breath the birds are long gone, and a fresh wash of sheets unrolls from the lines: the first frame of the next lap
    update(t, S){ const o = t < 0 ? 0 : S.out(t); u.uTau.value = o < 1 ? -9 : S.tau(t); u.uHang.value = 1 - (o < 1 ? o : 0); } };
}
