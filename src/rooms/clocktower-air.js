import * as THREE from 'three';
import { GLSL, NOISE } from './clocktower-light.js';
import { rng, STAGE } from './common.js';
/* THE AIR: what the sunlight looks like on its way across the hall. Two stacks of additive slices (one facing the
   dial, one facing the side walls: whichever faces the eye is the one that is seen), each point of them asking
   ctLight how much sun is there; and brass dust, which only shows inside a beam. */
export function makeAir(U){
  const group = new THREE.Group(); group.name = 'air';
  const frag = `varying vec3 vW; ${NOISE} ${GLSL} uniform float uK, uHaze; uniform vec3 uAx;
    void main(){ vec3 V = normalize(vW - cameraPosition); float face = abs(dot(V, uAx)), near = smoothstep(4., 22., distance(vW, cameraPosition)); face = smoothstep(.45, .80, face); if (face * near < .004) discard;
      float L = ctLight(vW); if (L < .004) discard; float d = .55 + .9 * n2(vW.xy * .045 + vec2(uT * .05, vW.z * .05)) * n2(vW.zy * .06 + 5.), m = max(dot(V, uSun), 0.), ph = .035 + .16 * pow(m, 3.) + .55 * pow(m, 24.) + 1.5 * pow(m, 160.);      // (the haze gathers round the sun: everywhere else the iron stays black)
      gl_FragColor = vec4(uSunC * L * d * ph * face * near * uK * uHaze * mix(.35, 1., smoothstep(-90., -40., vW.z)) * smoothstep(-24., -4., vW.y), 1.); }`;
  const vert = `varying vec3 vW; void main(){ vec4 w = vec4(position, 1.);
      #ifdef USE_INSTANCING
        w = instanceMatrix * w;
      #endif
      w = modelMatrix * w; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const mk = (ax, k, n, place, w, h) => { const m = new THREE.ShaderMaterial({ uniforms: { ...U, uK: { value: k }, uAx: { value: ax } }, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const I = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, h), m, n); for (let i = 0; i < n; i++) I.setMatrixAt(i, place(i, n)); I.frustumCulled = false; I.renderOrder = 6; I.userData.boxes = []; group.add(I); return I; };
  const Z = mk(new THREE.Vector3(0, 0, 1), .0024, 20, (i, n) => new THREE.Matrix4().makeTranslation(0, 36, -92 + 134 * i / (n - 1)), 150, 116); Z.name = 'shafts';
  const X = mk(new THREE.Vector3(1, 0, 0), .0052, 14, (i, n) => new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-46 + 92 * i / (n - 1), 36, -14), 164, 116); X.name = 'shafts across';

  const N = 1500, R = rng(8), p = new Float32Array(N * 3), s = new Float32Array(N * 2); for (let i = 0; i < N; i++){ p[3 * i] = (R() - .5) * 96; p[3 * i + 1] = STAGE.FLOOR + 1 + R() * 58; p[3 * i + 2] = -70 + R() * 118; s[2 * i] = R(); s[2 * i + 1] = .5 + R(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2));
  const du = { ...U, uPx: { value: 540 } }, dust = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: du, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute vec2 aS; varying float vL; uniform float uPx; ${GLSL} void main(){ vec3 q = position; float a = aS.x * 6.2831853; q += vec3(sin(uT * .13 * aS.y + a), sin(uT * .09 + a * 3.), cos(uT * .11 * aS.y + a * 2.)) * vec3(3., 1.6, 3.); vL = smoothstep(130., 50., distance(q, cameraPosition)) * ctLight(q) * (.4 + .6 * abs(sin(uT * .7 * aS.y + a * 5.))); vec4 mv = viewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * .075 * aS.y / max(.1, -mv.z), 1., 4.); }`,
    fragmentShader: `varying float vL; ${GLSL.split('vec3 ctSky')[0]} void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(uSunC * vL * .16 * smoothstep(.5, .05, r), 1.); }` }));
  dust.frustumCulled = false; dust.renderOrder = 7; dust.name = 'dust'; group.add(dust);
  let headset = false;
  return { group, px(v){ du.uPx.value = v; }, xr(on){ headset = on; }, update(){ const on = U.uDisc.value > .001; Z.visible = X.visible = on && !headset; dust.visible = on; } };
}
