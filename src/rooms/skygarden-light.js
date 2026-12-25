import * as THREE from 'three';
import { SKYLIGHT, SUN } from './skygarden-house.js';
/* ============================================================
   THE SUN IN THE HOUSE. While it is shut the sun gets in through a handful of clear panes: a few long warm shafts,
   each ending in a pool of light on the floor (the floor's shader reads the same list). A cloud (dusk) puts all but
   three of them out: one falls on the marble's own pad, two are for the song in the middle. When the petals lie back there is sun everywhere, and
   the shafts are gone.
   ============================================================ */
/** where each shaft lands: x, z, radius, how much of it a cloud leaves */
export const SHAFTS = [[25.0, 13.5, 5.2, .95], [3.0, 3.6, 6.2, 0], [-12.0, 14.5, 5.4, 0], [-7.6, -9.4, 3.4, .92], [13.0, -1.5, 4.6, 0], [-22.5, -17.5, 4.8, 0], [1.5, 24.5, 5.2, 0], [22.0, -16.5, 4.4, 0], [-26.0, 4.5, 4.2, .0], [-3.5, 15.5, 3.4, .55]];
const LONG = 92;

export function makeShafts(floor, shared){
  const n = SHAFTS.length, power = Array.from({ length: n }, (_, i) => new THREE.Vector4(SHAFTS[i][0], SHAFTS[i][1], SHAFTS[i][2], 0));
  const base = new THREE.PlaneGeometry(2, 1, 1, 12).translate(0, .5, 0), g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2 * 4), 4); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) a.setXYZW(i * 2 + k, SHAFTS[i][0], SHAFTS[i][1], SHAFTS[i][2] * (k ? .55 : 1), i + (k ? .5 : 0)); g.setAttribute('aS', a); g.instanceCount = n * 2;
  const u = { ...shared, uShaft: { value: power } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aS; uniform vec3 uSun; uniform vec4 uShaft[${n}]; varying vec2 vU; varying float vP, vId, vNear; void main(){ int i = int(aS.w); vP = uShaft[i].w; vId = aS.w; vec3 o = vec3(aS.x, ${floor.toFixed(2)}, aS.y), c = o + uSun * position.y * ${LONG.toFixed(1)}; vec3 r = normalize(cross(uSun, cameraPosition - c)); vU = vec2(position.x, position.y);
      vec3 P = c + r * position.x * aS.z * (1. - .25 * position.y); vNear = distance(P, cameraPosition); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`,
    fragmentShader: SKYLIGHT + `varying vec2 vU; varying float vP, vId, vNear; float h(float x){ return fract(sin(x * 91.7 + vId * 17.3) * 4375.85); } float n1(float x){ float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)); }
      void main(){ float w = abs(vU.x), e = exp(-w * w * 3.2) * smoothstep(1., .55, w), s = .55 + .45 * n1(vU.x * 5. + uT * .05) * (.6 + .8 * n1(vU.x * 13. - uT * .03)); float along = smoothstep(0., .02, vU.y) * smoothstep(1., .45, vU.y);
        gl_FragColor = vec4(vec3(1., .78, .46) * e * s * along * vP * .095 * smoothstep(2., 22., vNear) * smoothstep(100., 80., length(cameraPosition.xz + vec2(0., 34.))), 1.); }` }));
  m.frustumCulled = false; m.userData.boxes = []; m.name = 'shafts'; m.renderOrder = 6; const group = new THREE.Group(); group.name = 'sunlight'; group.add(m);
  return { group, u, power, update(day, mist, dusk){ const q = Math.max(0, 1 - day * 1.6) * (1 - .8 * mist * (1 - dusk)); let any = 0; SHAFTS.forEach((s, i) => { power[i].w = q * (1 + (s[3] - 1) * Math.min(1, dusk * 1.25)); any += power[i].w; }); m.visible = any > .01; } };
}
export { SUN };
