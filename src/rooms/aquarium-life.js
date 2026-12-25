import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, trs } from './common.js';
import { seaMat, SEA_GLSL as SEA, WPTS } from './aquarium-sea.js';
import { MAX_JELLY } from './aquarium-score.js';
/* ============================================================
   WHAT LIVES IN THE STREET, and what of the music each thing is:
     · JELLIES: the glasses, one bell a pitch, low to high from left to right. On its note a bell squeezes, light runs
       down its tentacles, and it rides up; it sinks back in time for its next note (aquarium-score.js)
     · THE SHOAL: the runs. 2,400 fish hang nearly invisible, edge on; a scale is a band of silver going down (or up)
       through them, and the whole shoal pours after it. It opens for the whale
     · THE KELP: piano one's falling tens. With each of them a light drops down the bladders of every fourth plant, one a note;
       the whole forest leans over one bar and back the next
     · GARDEN EELS in the sand at the kerb: they duck at the string bass, when a run goes over them, and in the whale's shadow
   ============================================================ */
const put = (group, m, name, order) => { m.name = `aquarium:${name}`; m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.boxes = []; if (order) m.renderOrder = order; group.add(m); return m; };
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** where the bells hang (rest), low pitch to high: the five of the light (G#5 A5 B5 C6 … E6) on the left, in the order the tune climbs, the others to the right, all above the machines */
export const PERCH = [[-49, 21, -27], [-43, 29, -34], [-38.5, 20, -45], [-29, 28, -48], [21, 37, -60], [40, 21, -27], [27, 36, -38], [-20, 20, -57], [44, 32, -33], [24, 23, -50]];
export const JR = 4.3;

/** what a shell of light does to what it goes through: out of its way as it arrives, and slowly back */
export const PUSHED = `vec2 pushed(vec3 P){ vec2 o = vec2(0.); for (int i = 0; i < 3; i++){ if (uSuK[i] <= 0.) continue; vec2 e = P.xz - uSu[i].xz; float d = distance(P, uSu[i].xyz), a = (uSu[i].w - d) / 72.; if (a > 0.) o += e / (length(e) + 1.) * uSuK[i] * a / .16 * exp(1. - a / .16) * exp(-d * .006); } return o; }`;
export function makeLife(U){
  const group = new THREE.Group(); group.name = 'aquarium:life'; const r = rng(41), M = new THREE.Matrix4();
  const v4 = n => Array.from({ length: n }, () => new THREE.Vector4());

  // ---- JELLIES -------------------------------------------------------------------------------------
  const ju = { uJ: { value: v4(MAX_JELLY) }, uJs: { value: v4(MAX_JELLY) } };
  const JV = /* glsl */`uniform vec4 uJ[${MAX_JELLY}], uJs[${MAX_JELLY}];   // uJ: x y z scale · uJs: squeeze, light, opening, since
    // a point of the bell: q 0 the crown … 1 the margin, a round it
    vec3 bell(float q, float a, vec4 s, float id){ float br = .5 + .5 * sin(uT * .9 + id * 1.9), c = s.x - .55 * s.z - .10 * br; float R = sin(min(q * 1.72, 1.72)) * (1. - .34 * c * smoothstep(.35, 1., q)), y = cos(q * 1.72) * .66 * (1. + .22 * c) - .06 * c; R += .045 * sin(a * 16.) * smoothstep(.86, 1., q); y -= .05 * abs(sin(a * 8.)) * smoothstep(.86, 1., q); return vec3(cos(a) * R, y, sin(a) * R); }`;
  { const g = new THREE.PlaneGeometry(1, 1, 96, 28), im = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { ...U, ...ju },
      vertexShader: `varying vec3 vP, vN; varying vec2 vQ; varying vec4 vS; varying float vI; ${SEA} ${JV} void main(){ int i = gl_InstanceID; vec4 j = uJ[i], s = uJs[i]; vI = float(i); vS = s; float q = 1. - uv.y, a = uv.x * 6.28318; vQ = vec2(q, a); vec3 p = bell(q, a, s, vI), e = bell(q + .01, a, s, vI) - p, f = bell(q, a + .02, s, vI) - p; vec3 n = q < .01 ? vec3(0., 1., 0.) : normalize(cross(f, e)); if (n.y < 0. && q < .6) n = -n;
        float tl = .16 * sin(uT * .37 + vI * 2.3); mat2 m = mat2(cos(tl), sin(tl), -sin(tl), cos(tl)); p.xy = m * p.xy; n.xy = m * n.xy; vP = j.xyz + p * j.w; vN = n; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: `varying vec3 vP, vN; varying vec2 vQ; varying vec4 vS; varying float vI; ${SEA} void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float f = max(0., 1. - abs(dot(N, V))), rim = pow(f, 2.2), q = vQ.x, a = vQ.y; float sh = whaleShade(vP);
        float canal = pow(max(0., .5 + .5 * cos(a * 16. + sin(q * 14.) * .5)), 18.) * smoothstep(.25, .5, q) * .5, marg = smoothstep(.90, .99, q), lob = 0.; for (int k = 0; k < 4; k++){ float b = float(k) * 1.5708 + .785; vec2 c = vec2(cos(a), sin(a)) * q - vec2(cos(b), sin(b)) * .30; float d = length(c); lob += smoothstep(.030, .012, abs(d - .125)) + .35 * smoothstep(.13, .08, d); }
        vec3 tint = mix(vec3(.62, .90, .95), vec3(.95, .74, .86), fract(vI * .37)), warm = mix(vec3(1., .62, .26), vec3(1., .34, .46), fract(vI * .61)); float l = vS.y * 1.25 + .10 * vS.z, ring = exp(-pow((q - (.10 + .92 * smoothstep(0., .30, vS.w))) / .11, 2.)) * exp(-vS.w * 3.2) * step(vS.w, 3.);
        vec3 c = tint * (.10 + .55 * rim + .30 * canal + .35 * marg + .40 * lob) * (.25 + .75 * uLight) * (.4 + .6 * sh) + warm * l * (.14 + .55 * lob + .40 * canal + 1.15 * marg + .45 * rim) + warm * ring * 1.6 * smoothstep(0., .04, vS.w) + vec3(1.) * pow(max(0., dot(reflect(-V, N), LD)), 50.) * .7 * sh * uLight;
        float near = smoothstep(8., 20., distance(vP, cameraPosition)); float al = near * clamp(.10 + .60 * rim + .28 * lob + .3 * marg + .2 * canal + .25 * l + .5 * ring, 0., .92); gl_FragColor = vec4(seaFog(c, vP), al * (1. - smoothstep(120., 220., distance(vP, cameraPosition))));${END}}` }), MAX_JELLY); for (let i = 0; i < MAX_JELLY; i++) im.setMatrixAt(i, M.identity()); put(group, im, 'jellies', 4); }
  // tentacles (32 fine ones from the margin) and four frilled arms from the middle: strips, one geometry
  { const P = [], K = [], ix = [], strip = (a, len, w, arm, seg) => { const o = P.length / 3; for (let i = 0; i <= seg; i++) for (const s of [-1, 1]){ P.push(s, i / seg, 0); K.push(a, len, w, arm); if (i < seg && s < 0){ const b = o + 2 * i; ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } } };
    for (let i = 0; i < 26; i++) strip(i / 26 * Math.PI * 2 + .16 * r(), 1.4 + 3.6 * r() ** 1.6, .013 + .010 * r(), 0, 30); for (let i = 0; i < 4; i++) for (const e of [-.12, .12]) strip(i * Math.PI / 2 + Math.PI / 4 + e, 2.1 + .5 * r(), .17, 1, 34);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(ix);
    const im = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { ...U, ...ju },
      vertexShader: `attribute vec4 aK; varying vec3 vP; varying float vD, vA, vX, vI; varying vec4 vS; ${SEA} ${JV} void main(){ int i = gl_InstanceID; vec4 j = uJ[i], s = uJs[i]; vI = float(i); vS = s; float d = position.y, a = aK.x, arm = aK.w; vec3 b = arm > .5 ? vec3(cos(a), 0., sin(a)) * .22 + vec3(0., .12, 0.) : bell(.985, a, s, vI);
        float L = aK.y * d, lag = uT * 1.5 - L * 1.5 + vI * 2.; vec3 p = b; p.y -= L * (1. - .10 * s.x * (1. - d)); p.xz += vec2(cos(a), sin(a)) * (-.18 * smoothstep(0., .5, d) + .07 * sin(lag + a * 3.)) * (arm > .5 ? .5 : 1.) + vec2(sin(lag * .7 + a), cos(lag * .6 + a * 2.)) * .10 * L + vec2(uLean * .05, 0.) * L * L;
        vec3 side = arm > .5 ? vec3(cos(a + 1.3 * sin(d * 9. + uT * .5)), .15 * sin(d * 40.), sin(a + 1.3 * sin(d * 9. + uT * .5))) : normalize(vec3(cameraPosition.z - j.z, 0., j.x - cameraPosition.x)); p += side * position.x * aK.z * (arm > .5 ? (1. - .7 * d) * (1. + .35 * sin(d * 60. + a * 5.)) : 1. - .5 * d);
        vP = j.xyz + p * j.w; vD = L; vA = arm; vX = position.x; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: `varying vec3 vP; varying float vD, vA, vX, vI; varying vec4 vS; ${SEA} void main(){ float vDD = clamp(vD, 0., 6.), rq = (vDD - vS.w * 2.6) / .32, run = exp(-rq * rq) * exp(-vS.w * .75) * step(vS.w, 6.); vec3 tint = mix(vec3(.55, .88, .92), vec3(.95, .72, .82), fract(vI * .37)), warm = mix(vec3(1., .62, .26), vec3(1., .34, .46), fract(vI * .61)); float e = vA > .5 ? .22 + .5 * pow(min(abs(vX), 1.), 3.) : .5;
        float D = distance(vP, cameraPosition); vec3 c = smoothstep(8., 20., D) * (tint * (.08 + .22 * uLight) * (.4 + .6 * whaleShade(vP)) * e + warm * (run * 1.5 + vS.y * .16 * exp(-vDD)) * (vA > .5 ? .16 : 1.)) * (1. - .85 * smoothstep(1., 4.6, vDD)) * exp(-D * .006); gl_FragColor = vec4(c, 1.);${END}}` }), MAX_JELLY); for (let i = 0; i < MAX_JELLY; i++) im.setMatrixAt(i, M.identity()); put(group, im, 'tentacles', 4); }

  // ---- THE SHOAL -------------------------------------------------------------------------------------
  const su = { uRun: { value: new THREE.Vector4(0, -1, 0, 0) }, uRunB: { value: new THREE.Vector4(0, -1, 0, 0) }, uPour: { value: 0 }, uLow: { value: 0 } };
  { const N = 2400, prof = [[0, .02], [.05, .13], [.13, .24], [.28, .34], [.42, .345], [.57, .28], [.72, .17], [.86, .07]], P = [], ix = [], seg = 11; prof.forEach(([x, h], i) => { for (let k = 0; k < seg; k++){ const a = k / seg * Math.PI * 2; P.push(.5 - x, Math.cos(a) * h * .5, Math.sin(a) * h * .20); if (i) { const o = (i - 1) * seg, b = (k + 1) % seg; ix.push(o + k, o + seg + k, o + b, o + b, o + seg + k, o + seg + b); } } });
    const o = P.length / 3; P.push(-.34, 0, 0, -.56, .19, 0, -.47, 0, 0, -.56, -.19, 0, .12, .16, 0, -.10, .27, 0, -.16, .12, 0); ix.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 4, o + 5, o + 6);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); const F = new Float32Array(N * 4); const gs = () => (r() + r() + r() - 1.5) / 1.5; for (let i = 0; i < N; i++) F.set([gs() * 1.25, gs(), gs(), r()], 4 * i); g.setAttribute('aF', new THREE.InstancedBufferAttribute(F, 4));
    const im = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { ...U, ...su },
      vertexShader: `attribute vec4 aF; uniform vec4 uRun, uRunB; uniform float uPour; varying vec3 vP, vN; varying float vFl, vB, vXx; ${SEA}
        // the shoal's line: a slow ring behind the stage, rising on one side
        vec3 line(float a){ return vec3(45. * sin(a), 25. + 8. * sin(a * 2. + 1.) + 4. * cos(a), -66. + 27. * cos(a)); }
        float band(vec4 r, float s){ float at = r.y < 0. ? 1. - r.x : r.x, x = r.y < 0. ? s - at : at - s; return r.z * (exp(-x * x * 190.) + .22 * smoothstep(0., .5, x)); }
        void main(){ float a = aF.x * 1.15 + uT * .062, pour = uPour; vec3 c = line(a), t = normalize(line(a + .05) - c), sd = normalize(cross(t, vec3(0., 1., 0.))), up = cross(sd, t); float thick = 1. - .45 * abs(aF.x);
          vec3 o = c + sd * aF.y * 8.5 * thick + up * aF.z * 8. * thick; o += vec3(sin(uT * .8 + aF.w * 40.), cos(uT * .9 + aF.w * 63.), sin(uT * .7 + aF.w * 51.)) * .55; o.y -= pour * (5. + 5. * aF.w); o.y = max(o.y, 8.);
          for (int i = 0; i < ${WPTS}; i++){ if (uWOn < .5) break; vec3 e = o - uWh[i].xyz; float d = length(e), R = uWh[i].w + 13.; if (d < R) o += e / d * (R - d) * .85; } { vec2 e = o.xz - vec2(37., -49.); float d = length(e); if (d < 9.) o.xz += e / d * (9. - d); }
          float s = clamp(.5 + .5 * (o.x / 46. * .55 + (o.y - 25.) / 13. * .6), 0., 1.); vFl = band(uRun, s) + band(uRunB, s);
          float size = (1.15 + .9 * aF.w) * smoothstep(5., 13., distance(o, cameraPosition)), wig = sin(uT * (7. + 3. * aF.w) + aF.w * 50. - position.x * 5.) * .10 * (.5 - position.x), ro = vFl * 1.25 + .25 * sin(uT * .5 + aF.w * 30.); vec3 u2 = up * cos(ro) + sd * sin(ro), s2 = sd * cos(ro) - up * sin(ro);
          vec3 p = position; p.z += wig; vP = o + (t * p.x + u2 * p.y + s2 * p.z) * size * 1.3; vN = t * normal.x + u2 * normal.y + s2 * normal.z; vB = p.y; vXx = p.x; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: `varying vec3 vP, vN; varying float vFl, vB, vXx; ${SEA} void main(){ vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vP); vec3 R = reflect(-V, N); vec3 A = mix(vec3(.50, .58, .56), vec3(.07, .15, .16), smoothstep(-.02, .10, vB)); A *= .75 + .5 * smoothstep(.30, .22, vXx) + .15 * sin(vXx * 60. + vB * 40.); float ey = length(vec2(vXx - .385, vB - .022)); A = mix(A, mix(vec3(.01), vec3(.75, .70, .45), smoothstep(.013, .017, ey)), smoothstep(.030, .024, ey)); vec3 c = seaLit(vP, N, V, A, .9) + seaCol(R) * .35 + vec3(.86, 1., .95) * vFl * (.55 + .9 * pow(abs(N.z), 2.)); gl_FragColor = vec4(seaFog(c, vP), 1.);${END}}` }), N); for (let i = 0; i < N; i++) im.setMatrixAt(i, M.identity()); put(group, im, 'shoal'); }

  // ---- THE KELP --------------------------------------------------------------------------------------
  const ku = { uFig: { value: v4(2) }, uFigV: { value: new THREE.Vector2() } };                    // the last two falls: index, seconds since, how many notes, how long · how loud
  { const H = 46, parts = [], K = []; const add = (g, kind, b) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count; for (let i = 0; i < n; i++) K.push(kind, b); parts.push(g); };
    add(new THREE.CylinderGeometry(.10, .19, H, 6, 40, true).translate(0, H / 2, 0), 0, 0); const n = 30;
    for (let i = 0; i < n; i++){ const y = 4 + (H - 5) * i / (n - 1), a = i * 2.4, L = 6.5 * (1 - .45 * i / n) * (.8 + .4 * r()), g = new THREE.PlaneGeometry(1, 1, 2, 7), p = g.attributes.position; for (let k = 0; k < p.count; k++){ const u = .5 - p.getY(k), s = p.getX(k); p.setXYZ(k, u * L, -u * u * L * .42 + .10 * Math.sin(u * 16 + i), s * .95 * Math.sin(Math.PI * Math.min(1, u * 1.02 + .06)) ** .7 + .06 * Math.sin(u * 22)); } g.computeVertexNormals(); g.applyMatrix4(trs(.25 * Math.cos(a), y, -.25 * Math.sin(a), 0, a, 0)); add(g, 1, i / n);
      const b = new THREE.SphereGeometry(.30, 6, 5).scale(1.35, 1, 1).translate(.42, 0, 0); b.applyMatrix4(trs(.05 * Math.cos(a), y, -.05 * Math.sin(a), 0, a, .35)); add(b, 2, i / (n - 1)); }
    const g = mergeGeometries(parts); parts.forEach(x => x.dispose()); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2));
    const spots = []; for (const s of [-1, 1]){ for (let z = 52; z > -260; z -= 7.5 + 5 * r()){ if (z < -96 && z > -128) continue; spots.push([s * (46.5 + 6 * r()), z + 3 * r(), .62 + .55 * r()]); } for (let i = 0; i < 7; i++) { const q = [s * (33 + 14 * r()), -42 - 22 * r(), .55 + .5 * r()]; if (s < 0) q[1] -= 27;                                                   // (the jellies' corner is kept clear)
      if (Math.hypot(q[0] - 37, q[1] + 49) > 8) spots.push(q); } } for (let i = 0; i < 9; i++) spots.push([-30 + 62 * r(), -124 - 40 * r(), .6 + .5 * r()]);
    const ids = new Float32Array(spots.length).map((_, i) => i); g.setAttribute('aI', new THREE.InstancedBufferAttribute(ids, 1));
    const im = new THREE.InstancedMesh(g, seaMat(U, { name: 'aquarium-kelp', side: THREE.DoubleSide, uniforms: ku, vdecl: `attribute vec2 aK; attribute float aI; varying vec3 vK; ${PUSHED}`, fdecl: `varying vec3 vK; uniform vec4 uFig[2]; uniform vec2 uFigV; float lit(vec4 g, float v){ if (g.x < 0. || mod(vK.z + g.x, 4.) > .5) return 0.; float age = g.y - floor((1. - vK.y) * g.z * .9999) / g.z * g.w; return age < 0. ? 0. : v * exp(-age * 6.5); }`,
      v: /* glsl */`vK = vec3(aK, aI); float h = max(0., w.y + 5.5) / ${H.toFixed(1)}, ph = instanceMatrix[3].x * .11 + instanceMatrix[3].z * .17; w.x += h * h * (4.6 * uLean + 1.6 * sin(uT * .43 + ph)) + h * .7 * sin(uT * .9 - h * 6. + ph * 2.); w.z += h * h * (1.8 * sin(uT * .37 + ph * 1.7)) + h * .5 * cos(uT * .8 - h * 5. + ph); w.y -= h * h * h * 1.4 * uLean * uLean; w.xz += pushed(w.xyz) * h * 3.2; if (aK.x > .5 && aK.x < 1.5) w.y += .35 * sin(uT * 1.3 + p.x * .9 + p.y * 1.7 + ph);`,
      f: /* glsl */`float k = vK.x; A = k < .5 ? vec3(.20, .21, .07) : k < 1.5 ? mix(vec3(.17, .21, .05), vec3(.42, .37, .09), vn(vP.xy * .8 + vK.z) * .6 + .4 * vUv.y) : vec3(.50, .47, .16); if (k > .5 && k < 1.5) E += A * (.35 + .65 * vn(vP.xz * .3)) * uLight * whaleShade(vP) * .55 * max(0., .4 + .6 * abs(dot(N, V))); gloss = .5;
        if (k > 1.5){ E += vec3(.92, 1., .42) * (lit(uFig[0], uFigV.x) + lit(uFig[1], uFigV.y)) * 3.2; }` }), spots.length);
    spots.forEach(([x, z, s], i) => im.setMatrixAt(i, trs(x, -5.7, z, 0, i * 2.1, 0, s, s, s))); put(group, im, 'kelp'); }

  // ---- THE GARDEN EELS -------------------------------------------------------------------------------
  const eel = { spots: [], im: null, H: i => 1.5 + 1.5 * ((i * 7) % 10) / 10 }; { const g = new THREE.CylinderGeometry(.05, .085, 1, 9, 26).translate(0, .5, 0), n = 168;
    // in colonies, as they live: a dozen or so in a patch of sand, all facing the current
    const at = [[-31, 24], [32, 30], [-35, 9], [34, 12], [-30, -13], [31, -18], [-9, 35], [12, 36], [-22, 36.5], [24, 38], [-36, -28], [36, -30]]; for (let i = 0; i < n; i++){ const c = at[i % at.length], q = Math.sqrt(r()) * 3.6, a = r() * 6.283; eel.spots.push([c[0] + q * Math.cos(a) * 1.3, c[1] + q * Math.sin(a)]); }
    const im = new THREE.InstancedMesh(g, seaMat(U, { name: 'aquarium-eel', uniforms: su, vdecl: 'uniform vec4 uRun, uRunB; uniform float uLow; varying float vH, vA; float duckOf(vec4 r, float s){ float at = r.y < 0. ? 1. - r.x : r.x, x = r.y < 0. ? s - at : at - s; return r.z * smoothstep(-.03, .02, x) * (1. - .5 * smoothstep(.3, 1.2, x)); }', fdecl: 'varying float vH, vA;',
      v: /* glsl */`{ vec3 o = instanceMatrix[3].xyz; float sc = instanceMatrix[1].y, id = h21(o.xz), s = .5 + o.x / 76.; float duck = max(duckOf(uRun, s), duckOf(uRunB, s)); duck = max(duck, uLow * (.55 + .4 * id)); duck = max(duck, 1. - smoothstep(.2, .9, whaleShade(vec3(o.x, -5.5, o.z)))); float H = sc * (1. - duck * .92); vH = p.y; vA = atan(p.z, p.x + 1e-4); float h = p.y;
        float fat = 1. + .55 * smoothstep(.84, .92, h) * smoothstep(1.0, .955, h) - .75 * smoothstep(.965, 1., h); w.xyz = o + vec3(p.x * fat, h * H, p.z * fat); float bend = (.42 + .34 * uLean + .10 * sin(uT * .9 + id * 6.)) * H; w.x += bend * h * h + .045 * sin(h * 6. - uT * 1.6 + id * 9.) * H; w.z += .06 * sin(uT * .8 + id * 7.) * h * h * H; w.x += smoothstep(.80, 1., h) * .34; w.y -= smoothstep(.84, 1., h) * .13 * H; }`,
      f: 'A = mix(vec3(.40, .37, .27), vec3(.30, .29, .22), vn(vec2(vH * 34., vA * 1.6 + vP.x))); A = mix(A, vec3(.50, .47, .36), smoothstep(.2, .9, cos(vA)) * .4); A *= .7 + .3 * smoothstep(.0, .25, vH); float ey = length(vec2((vH - .945) * 9., abs(vA) - 1.45)); A = mix(A, vec3(.008), smoothstep(.34, .24, ey)); gloss = .45;' }), n); eel.im = im; eel.spots.forEach(([x, z], i) => im.setMatrixAt(i, trs(x, -5.5, z, 0, 0, 0, 1, eel.H(i), 1))); put(group, im, 'eels'); }

  const J = [0, 0, 0, 0, 99], F = [0, 0, 0, 0, 0];
  return { group,
    /** an eel keeps out of what the machines stand on */
    place(boxes){ eel.spots.forEach(([x, z], i) => { const hit = boxes.some(b => x > b[0] - .8 && x < b[1] + .8 && z > b[4] - .8 && z < b[5] + .8); eel.im.setMatrixAt(i, trs(x, hit ? -9 : -5.5, z, 0, 0, 0, 1, hit ? .001 : eel.H(i), 1)); }); eel.im.instanceMatrix.needsUpdate = true; },
    update(G, t, st){ const n = G.jellies.length;
      for (let i = 0; i < MAX_JELLY; i++){ const p = PERCH[i], a = ju.uJ.value[i], b = ju.uJs.value[i]; if (i >= n){ a.set(0, -400, 0, .001); b.set(0, 0, 0, 99); continue; } G.jelly(i, t, J);
        let x = p[0] + 1.2 * Math.sin(t * .13 + i * 2.1), y = p[1] + J[0] + .5 * Math.sin(t * .31 + i), z = p[2] + 1.1 * Math.cos(t * .11 + i * 1.3);
        if (st) for (let k = 0; k < st.length / 7; k += 2){ const dx = x - st[7 * k], dy = y - 4 - st[7 * k + 1], dz = z - st[7 * k + 2], d = Math.hypot(dx, dy, dz) || 1, R = 25; if (d < R){ const q = (R - d) ** 2 / (R * 1.4) + (R - d) * .35; x += dx / d * q; z += dz / d * q; y += Math.max(-.4, dy / d) * q * .5; } }   // (it is moved by what goes by)
        for (let k = 0; k < 3; k++){ G.surge(t, k, F); if (F[4] <= 0) continue; const dx = x - F[0], dy = y - F[1], dz = z - F[2], d = Math.hypot(dx, dy, dz) || 1, s = (4 + 72 * F[3] - d) / 72; if (s > 0){ const q = 2.6 * F[4] * s / .16 * Math.exp(1 - s / .16) * Math.exp(-d * .006) / d; x += dx * q; y += Math.max(0, dy * q); z += dz * q; } }                // (and by the great chords)
        a.set(Math.max(-51, Math.min(51, x)), y, z, JR * (1.12 - .045 * i)); b.set(J[1], J[2], J[3], J[4]); }
      G.flash(t, F); su.uRun.value.set(F[0], F[1], F[2], F[3]); G.flash(t, F, 1); su.uRunB.value.set(F[0], F[1], F[2], F[3]); su.uPour.value = G.pour(t); su.uLow.value = G.low(t);
      G.figure(G.falls, t, F, 0); const d0 = G.falls[F[0]]?.d ?? 1; ku.uFig.value[0].set(F[0], F[4], F[2], d0); const v0 = F[3]; G.figure(G.falls, t, F, 1); ku.uFig.value[1].set(F[0], F[4], F[2], G.falls[F[0]]?.d ?? 1); ku.uFigV.value.set(v0, F[3]); } };
}
