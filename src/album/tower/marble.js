/* THE MARBLE: gold, lit from inside, two blued lines inlaid so its rolling can be read, a real lamp on what it passes,
   a glow that never lets it get lost in a wide, and a short streak of its own light where it has just been. */
import * as THREE from 'three';
import { again, Slots, T4, ball, torus, halo } from './kit.js';
import { RM, HATCH } from './path.js';

const CUT = `if (uDoorN.w > .5 && dot(vWP - uDoorC, uDoorN.xyz) < 0.){ vec3 dr = vWP - cameraPosition; vec3 q = cameraPosition + dr * dot(uDoorC - cameraPosition, uDoorN.xyz) / dot(dr, uDoorN.xyz); if (distance(q, uDoorC) > ${HATCH.R.toFixed(2)}) discard; }`;
export function makeMarble({ metals, tex, path }){
  const G = new THREE.Group(), body = new THREE.Group(), S = new Slots(); const gold = again(metals.gold); gold.emissive.set(0xff9a26); gold.emissiveIntensity = .42; gold.roughness = .17; gold.color.set(0xffae48); gold.envMapIntensity = .5;
  // its own look, so it is never one more gold thing: a hot heart, a dark edge, and on that edge a thin cold line of light
  const base = gold.onBeforeCompile; gold.onBeforeCompile = s => { base(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float fz = 1. - abs(dot(normalize(vViewPosition), normalize(vNormal))); outgoingLight = outgoingLight * (1. - .72 * smoothstep(.42, .86, fz)) + vec3(1., .62, .20) * .22 * pow(1. - fz, 2.) + vec3(.55, .78, 1.) * 1.5 * smoothstep(.80, .97, fz); }\n#include <opaque_fragment>'); }; gold.customProgramCacheKey = () => 'towermarble';
  // IN THE BARREL. A door's disc is a picture of a tunnel; the marble really goes on into it. While it is behind a door's plane its pixels are
  // drawn in front of the disc and cut at the opening's edge, so it is seen coming up out of the last world, and falling away into the next.
  const door = { uDoorC: { value: new THREE.Vector3() }, uDoorN: { value: new THREE.Vector4() } }, deep = m => { const b = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = s => { b(s); Object.assign(s.uniforms, door);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uDoorN;').replace('#include <fog_vertex>', 'if (uDoorN.w > .5) gl_Position.z = gl_Position.z * .02 - gl_Position.w * .98;\n#include <fog_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uDoorC; uniform vec4 uDoorN;').replace('#include <clipping_planes_fragment>', CUT); }; m.customProgramCacheKey = () => k + 'deep'; return m; };
  deep(gold); const blued = deep(again(metals.blued)), dark = new THREE.ShaderMaterial({ uniforms: door, vertexShader: 'varying vec3 vWP; uniform vec4 uDoorN; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vWP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; if (uDoorN.w > .5) gl_Position.z = gl_Position.z * .02 - gl_Position.w * .98; }', fragmentShader: `varying vec3 vWP; uniform vec3 uDoorC; uniform vec4 uDoorN; void main(){ ${CUT} gl_FragColor = vec4(0., 0., 0., 1.); }` });
  S.add('gold', ball(RM, 64)).add('blued', torus(RM * .994, .022, 96, 8), T4(0, 0, 0, .3, .2, 0)).add('blued', torus(RM * .994, .022, 96, 8), T4(0, 0, 0, 1.7, .5, 0)); body.add(S.mesh({ ...metals, gold, blued })); body.traverse(o => { if (o.isMesh) o.userData.dark = dark; }); G.add(body);
  const h1 = halo(tex, 0xffb648, .9, 1), h2 = halo(tex, 0xff8a2c, .22, 1), lamp = new THREE.PointLight(0xffb860, 60, 26, 2); G.add(h1, h2, lamp);
  const N = 26, pos = new Float32Array(N * 6), col = new Float32Array(N * 6), idx = []; for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); const streak = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); streak.frustumCulled = false; streak.userData.matte = 'hide';
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
  return { group: G, streak, gold, lamp,
    /** the door it is behind (or in), or null */
    behind(d){ door.uDoorN.value.w = d ? 1 : 0; if (d){ door.uDoorC.value.set(...d.c); door.uDoorN.value.set(...d.n, 1); } },
    /** L = { heat 0..1 (gold → white hot), glow, halo (how far its light reaches in a wide, 1 if unsaid), trail: seconds, light } */
    update(t, camera, L = {}){
      const { p } = path.at(t), q = path.spin(t); G.position.set(...p); body.quaternion.set(...q); const D = camera.position.distanceTo(G.position), k = Math.tan(camera.fov * Math.PI / 360), glow = L.glow ?? 1, min = D * k * .030 * (L.halo ?? 1);
      h1.scale.setScalar(Math.max(RM * 4.4, min)); h1.material.color.setRGB(1, .62, .22).multiplyScalar((.5 + .8 * Math.min(1, D / 90)) * glow); h2.scale.setScalar(Math.max(RM * 11, min * 3.4)); h2.material.color.setRGB(1, .42, .12).multiplyScalar((.05 + .22 * Math.min(1, D / 120)) * glow);
      const heat = L.heat || 0; gold.emissive.setRGB(1, .30 + .4 * heat, .025 + .4 * heat); gold.emissiveIntensity = .55 + 7 * heat; lamp.intensity = 46 * (L.light ?? 1) * (1 + 2 * heat);
      const secs = L.trail ?? .10; for (let i = 0; i < N; i++){ const u = i / (N - 1), a = path.at(t - u * secs), v = a.v; _a.set(...a.p); _b.set(...v); const sp = _b.length(); _c.subVectors(camera.position, _a).normalize(); _d.crossVectors(_b, _c); _d.lengthSq() > 1e-8 ? _d.normalize() : _d.set(0, 0, 0); const wd = Math.max(RM * .72, D * k * .0022) * (1 - u) ** .7, e = (1 - u) ** 2 * Math.min(1, sp / 14) * .55 * glow * (i ? 1 : .5);
        for (const s of [0, 1]){ const j = (i * 2 + s) * 3, w = s ? wd : -wd; pos[j] = _a.x + _d.x * w; pos[j + 1] = _a.y + _d.y * w; pos[j + 2] = _a.z + _d.z * w; col[j] = e; col[j + 1] = e * (.52 + .3 * heat); col[j + 2] = e * (.14 + .4 * heat); } }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; } };
}
