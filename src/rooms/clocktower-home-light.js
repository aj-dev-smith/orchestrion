import * as THREE from 'three';
import { rng } from './common.js';
/* HOME's light. The clocktower's sky by the hour (clocktower-light.js setSky) and, laid over it: full noon; the
   colour of the world that is being remembered; the eclipse. It only writes the room's shared uniforms, so the
   dome, the glass, the floor, the metal and the fills all change together. Plus what an eclipse has to show: the
   moon's disc and the corona, and stars by day. */
//            zenith              middle              horizon             under the sun       sunlight           fill
const NOON  = [[.022, .100, .360], [.095, .265, .560], [.300, .440, .600], [.640, .590, .480], [4.5, 3.85, 2.80], [.215, .265, .360]];
const TOTAL = [[.006, .012, .044], [.022, .036, .094], [.250, .130, .085], [.330, .165, .085], [.55, .60, .75], [.075, .092, .150]];
const KEYS = ['uZen', 'uMid', 'uHor', 'uEast', 'uSunC', 'uAmb'];
const mix = (v, c, w) => { v.x += (c[0] - v.x) * w; v.y += (c[1] - v.y) * w; v.z += (c[2] - v.z) * w; };
export function makeLight(U, air){
  const shafts = air.children.filter(o => o.name.startsWith('shafts')).map(o => ({ u: o.material.uniforms.uK, k: o.material.uniforms.uK.value }));
  const group = new THREE.Group(); group.name = 'home:sky';
  const u = { ...U, uM: { value: 9 }, uLeft: { value: 1 }, uK: { value: 0 } }, RS = .034;
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `uniform vec3 uSun; varying vec2 vQ; void main(){ vec3 z = normalize(uSun), x = normalize(cross(vec3(0., 1., 0.), z)), y = cross(z, x); vQ = position.xy * .9; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (z + x * vQ.x + y * vQ.y) * 1500., 1.); gl_Position.z = gl_Position.w * .99999; }`,
    fragmentShader: `varying vec2 vQ; uniform float uM, uLeft, uK, uT; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
      void main(){ float R = ${RS.toFixed(4)}, r = length(vQ) / R; vec2 m = vQ / R - vec2(-uM * .94, uM * .34); float rm = length(m), sun = smoothstep(1.02, .98, r), moon = smoothstep(1.045, 1.015, rm), dark = 1. - uLeft, tot = smoothstep(.80, 1., dark);
        float a = atan(vQ.y, vQ.x), ray = .50 + .62 * n(vec2(a * 5. + 9., 2.)) + .55 * n(vec2(a * 13., 7. + r * .12)) - .22 * abs(sin(a)); float eq = pow(abs(cos(a - .35)), 3.);
        float cor = (1.15 * exp(-(r - 1.) * 5.5) + .42 * exp(-(r - 1.) * 1.5) * ray + .20 * exp(-(r - 1.) * .60) * (ray * .7 + eq * .8)) * step(.96, r) * smoothstep(13., 6., r) * tot;       // streamers along its equator, plumes at its poles
        vec3 c = vec3(.92, .95, 1.) * cor + vec3(1., .20, .30) * exp(-pow((rm - 1.05) / .035, 2.)) * smoothstep(.62, .80, n(vec2(a * 4. + 3., 1.))) * 1.6 * tot * (1. - moon);
        float left = sun * (1. - moon); c += vec3(3.2, 2.7, 1.9) * left; c += vec3(1., .86, .62) * (1. - tot * .4) * dark * exp(-max(0., r - 1.) * .55) * .55 * smoothstep(.0, .06, uLeft);   // what is left of it still dazzles
        vec2 bead = normalize(vec2(-uM * .94, uM * .34) + 1e-5) * -1.; float ring = smoothstep(.05, .012, abs(uM) * .5) * 0. + smoothstep(.30, .10, abs(uM)) * smoothstep(.02, .06, abs(uM)); float db = length(vQ / R - bead * 1.0); c += vec3(3., 2.7, 2.2) * ring * (exp(-db * db * 9.) + .30 * exp(-db * 1.7)) * 1.2;                              // the diamond
        float al = max(sun, moon * tot) * step(.001, dark); c = mix(c, vec3(.010, .012, .024), moon * max(sun, tot)); gl_FragColor = vec4(c * uK, al * uK); }` }));
  veil.frustumCulled = false; veil.renderOrder = -9.5; veil.name = 'the eclipse'; veil.userData.boxes = []; group.add(veil);
  const N = 900, R = rng(2712), p = new Float32Array(N * 3), s = new Float32Array(N * 2); for (let i = 0; i < N; i++){ const a = R() * Math.PI * 2, y = .03 + .97 * R(), c = Math.sqrt(1 - y * y); p.set([Math.cos(a) * c * 1480, y * 1480, Math.sin(a) * c * 1480], 3 * i); s[2 * i] = R() ** 5; s[2 * i + 1] = R() * 6.28; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2));
  const su = { uT: U.uT, uK: { value: 0 }, uPx: { value: 720 } }, stars = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: su, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aS; uniform float uT, uPx; varying float vI; void main(){ vI = (.30 + 2.2 * aS.x) * (.8 + .2 * sin(uT * 2.1 + aS.y)); gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); gl_Position.z = gl_Position.w * .99999; gl_PointSize = uPx / 720. * (1.7 + 3.4 * aS.x); }`,
    fragmentShader: `varying float vI; uniform float uK; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.86, .92, 1.) * vI * uK * smoothstep(1., .1, r), 1.); }` }));
  stars.frustumCulled = false; stars.renderOrder = -9.4; stars.name = 'stars by day'; stars.userData.boxes = []; group.add(stars);
  const c = [1, 1, 1];
  return { group, px(v){ su.uPx.value = v; }, off(){ for (const a of shafts) a.u.value = a.k; },
    set(S, t){
      const k = S.noon(t); for (const a of shafts) a.u.value = a.k * (.55 - .42 * k);      // (the high sun is in the air less: the hall clears)
      const left = S.over(t), w = 1 - left; for (let i = 0; i < 6; i++) mix(U[KEYS[i]].value, NOON[i], k);
      S.cast(t, c); for (let i = 1; i < 6; i++){ const v = U[KEYS[i]].value, f = i === 4 ? 1 : i === 5 ? .8 : .72; v.x *= 1 + (c[0] - 1) * f; v.y *= 1 + (c[1] - 1) * f; v.z *= 1 + (c[2] - 1) * f; }
      const e = w ** 1.6; for (let i = 0; i < 6; i++) mix(U[KEYS[i]].value, TOTAL[i], i === 4 ? w : e);
      U.uDisc.value *= Math.max(left, .0); u.uM.value = S.moon(t); u.uLeft.value = left; veil.visible = w > 0; u.uK.value = Math.min(1, w * 12); const n = Math.max(0, (w - .72) / .28); stars.visible = n > 0; su.uK.value = n * n;
    } };
}
