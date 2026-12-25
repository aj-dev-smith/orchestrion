import * as THREE from 'three';
import { rng } from './common.js';
/* THE SNOW: one Points cloud, every flake a closed-form function of (its seed, the fall and swirl
   INTEGRALS, the last shakes' ages): no flake remembers anything. It falls inside the ball: a flake
   that would leave the glass is drawn in to it. */
export function makeSnow(C, Rg, floor, dot, n = 14000){
  const R = rng(1818), seed = [], top = C.y + Rg * .8;
  for (let i = 0; i < n; i++) seed.push(Math.sqrt(R()), R(), R(), R());
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(seed, 4));
  const u = { uMap: { value: dot }, uT: { value: 0 }, uFall: { value: 0 }, uSwirl: { value: 0 }, uStorm: { value: .3 }, uShake: { value: new Float32Array(6).fill(0) }, uC: { value: new THREE.Vector4(C.x, C.y, C.z, Rg - 2) }, uY: { value: new THREE.Vector2(floor, top) }, uPx: { value: 360 }, uOut: { value: 0 }, uRate: { value: new THREE.Vector2(1.5, 0) }, uTint: { value: new THREE.Color(1, 1, 1) } };
  for (let k = 0; k < 3; k++) u.uShake.value[k * 2] = 99;
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: `
      attribute vec4 aS; uniform float uT, uFall, uSwirl, uStorm, uPx, uOut, uShake[6]; uniform vec4 uC; uniform vec2 uY, uRate; varying float vA, vL; varying vec2 vD;
      void main(){
        float H = uY.y - uY.x, big = fract(aS.w * 17.3), k = .55 + .9 * aS.w;
        float y = mod(aS.z * H - uFall * k, H), r = aS.x * uC.w, a = aS.y * 6.2831853 + uSwirl * (1.5 - .9 * aS.x) ;
        float ph = aS.w * 40.; vec3 p = vec3(cos(a) * r, y, sin(a) * r);
        p.x += (.8 + 2.2 * uStorm) * sin(uFall * .23 * k + ph); p.z += (.8 + 2.2 * uStorm) * cos(uFall * .19 * k + ph * 1.7);
        for (int i = 0; i < 3; i++){ float d = uShake[i * 2], w = uShake[i * 2 + 1], e = (1. - exp(-d * 3.2)) * exp(-d * .42), lo = exp(-y / 13.);
          p.y += w * e * lo * (12. + 30. * aS.w); p.xz *= 1. + w * e * lo * .12 * (aS.y - .3); }
        vec3 q = vec3(uC.x + p.x, uY.x + p.y, uC.z + p.z), dC = q - uC.xyz; float L = length(dC); if (L > uC.w) q = uC.xyz + dC * (uC.w / L);
        vec4 mv = viewMatrix * vec4(q, 1.); float z = -mv.z;
        vA = (.30 + .55 * uStorm) * smoothstep(1.5, 7., z) * (.55 + .45 * big) * smoothstep(0., 1.5, y) * step(fract(aS.y * 91.7), .24 + .8 * uStorm);
        vA = min(1., vA * (1. + 1.6 * uOut)); gl_Position = projectionMatrix * mv;
        float s = clamp((.20 + .34 * big * big) * (1. + .5 * uStorm * uStorm) * (1. + 2.4 * uOut) * projectionMatrix[1][1] * uPx / z, uPx * .0032, uPx * mix(.09, .022, uStorm));
        // a flake in the wind is a streak: how far it goes on screen while a shutter is open (from the same rates its path is the integral of)
        float w = uRate.y * (1.5 - .9 * aS.x) * r; vec4 e = projectionMatrix * viewMatrix * vec4(q + .035 * vec3(-sin(a) * w, -uRate.x * k, cos(a) * w), 1.);
        vec2 dv = e.w > .5 ? (e.xy / e.w - gl_Position.xy / max(gl_Position.w, .5)) * uPx * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.) : vec2(0.); float len = length(dv);
        vL = min(len / s, 7.); vD = len > .01 ? dv / len : vec2(1., 0.); vA /= 1. + .3 * vL; gl_PointSize = s * (1. + vL); }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uTint; varying float vA, vL; varying vec2 vD; void main(){ vec2 c = vec2(gl_PointCoord.x - .5, .5 - gl_PointCoord.y) * (1. + vL); vec2 q = vec2(dot(c, vD), dot(c, vec2(-vD.y, vD.x))); q.x = sign(q.x) * max(abs(q.x) - vL * .5, 0.); float a = max(abs(q.x), abs(q.y)) > .5 ? 0. : texture2D(uMap, q + .5).a; a = smoothstep(.05, .9, a); float e = 2. * dot(c, vD) / (1. + vL); a *= mix(1., (1. - e * e) * smoothstep(.5, .1, abs(q.y)), min(1., vL)); gl_FragColor = vec4(uTint, a * vA); }`,
    transparent: true, depthWrite: false });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; pts.name = 'snow';
  return { pts, u };
}
