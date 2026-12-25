import * as THREE from 'three';
import { rng } from './common.js';
import { COMMON_V, FLOOR_Y } from './loom-light.js';
/* ============================================================
   THE AIR: lint and light. A shaft is a line of air pointing at the sun, so all of it has one colour: the
   colour of the bit of cloth it comes through (looked up once, at its foot). A mote takes the same light.
   ============================================================ */
export function makeAir(light, { shafts = 130, motes = 1500 } = {}){
  const group = new THREE.Group(); group.name = 'air'; const R = rng(68), px = { value: 900 };
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, .33, 0, 1, .33, 0, -1, .66, 0, 1, .66, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6, 5, 7, 6]);
  const ft = []; for (let i = 0; i < shafts; i++) ft.push((R() * 2 - 1) * 33, R() ** 1.5 * 150 - 14, .7 + 1.9 * R(), .4 + .6 * R()); g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(ft), 4)); g.instanceCount = shafts;
  const m = new THREE.ShaderMaterial({ uniforms: { ...light.u, uGain: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, forceSinglePass: true,
    vertexShader: `attribute vec4 aF; varying vec3 vC; varying vec2 vU; ${COMMON_V}
      void main(){ vec3 o = vec3(aF.x + 1.5 * sin(uTime * .05 + aF.y), ${FLOOR_Y.toFixed(2)}, aF.y); vec2 h = trace(o, uSun); float far = h.y > 1e5 ? 90. : (uSun.z < -.01 && o.z > -38. ? min((-38. - o.z) / uSun.z, 100.) : 90.);
        vec3 p = o + uSun * far * position.y; vec3 v = normalize(cameraPosition - p), s = normalize(cross(uSun, v)); p += s * position.x * aF.z; float t = wovenAt(h.y); vec4 d = dyeOf(textureLod(uSA, scoreUV(h.x, t), 4.)); float on = isCloth(h.y) * step(abs(h.x), 31.);
        float edge = length(cross(uSun, v)); vC = uSunC * mix(vec3(.022, .020, .016), d.rgb * d.a * .17 * min(uStain, 1.) + .003, on) * aF.w * uRays * smoothstep(.12, .6, edge); vU = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec3 vC; varying vec2 vU; void main(){ float a = 1. - vU.x * vU.x; a = a * a * smoothstep(0., .12, vU.y) * smoothstep(1., .5, vU.y); gl_FragColor = vec4(vC * a, 1.); }` });
  const beams = new THREE.Mesh(g, m); beams.frustumCulled = false; beams.renderOrder = 4; beams.name = 'shafts'; beams.userData.boxes = []; group.add(beams);
  const p = [], q = []; for (let i = 0; i < motes; i++){ p.push((R() * 2 - 1) * 42, FLOOR_Y + .5 + R() * 40, R() < .7 ? -34 + R() * 74 : 40 + R() * 120); q.push(R() * 6.28, .5 + R()); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); mg.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2));
  const mm = new THREE.ShaderMaterial({ uniforms: { ...light.u, uPx: px }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute vec2 aQ; uniform float uPx; varying vec3 vC; ${COMMON_V}
      void main(){ vec3 p = position; p += vec3(sin(uTime * .13 + aQ.x * 3.), sin(uTime * .09 + aQ.x * 5.) + .0, cos(uTime * .11 + aQ.x * 2.)) * 1.6; vec3 L = sunAt(p, 3.); vec4 mv = viewMatrix * vec4(p, 1.); vec3 v = normalize(cameraPosition - p); float s = .045 * aQ.y * projectionMatrix[1][1] * uPx * .5 / -mv.z;
        float tw = .5 + .5 * sin(uTime * (1. + aQ.y) + aQ.x * 9.); vC = L * (.20 + 1.1 * pow(max(dot(-v, uSun), 0.), 3.)) * tw * min(1., s * s * .5); gl_PointSize = clamp(s, 1.3, 7.); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * smoothstep(1., .2, r), 1.); }` });
  const pts = new THREE.Points(mg, mm); pts.frustumCulled = false; pts.renderOrder = 5; pts.name = 'lint'; group.add(pts);
  return { group, px };
}
