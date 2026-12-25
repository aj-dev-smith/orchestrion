import * as THREE from 'three';
import { rng, STAGE } from './common.js';
import { HIVE } from './hive-score.js';
import { WAX, cellGeometry } from './hive-wax.js';
import { BLADES, POUR } from './hive-comb.js';
/* ============================================================
   THE GROUND, past the band: stumps of comb that never grew up, six-sided like everything here, standing in clumps
   and ridges round the foot of the wall (nothing on the stage, nothing under the hanging combs' cameras); and THE DRAIN
   the marble leaves by: a small ring of cells full of honey, drawn up round the brass, that takes the gold of it as it
   goes through and keeps it a little while.
   ============================================================ */
export const CLUMPS = [];                                                   // [x, z, radius, height]: where they stand
{ const R = rng(77);
  for (let i = 0; i < 400 && CLUMPS.length < 26; i++){ const a = R() * 6.2832, d = 56 + 31 * Math.sqrt(R()), x = Math.sin(a) * d, z = HIVE.Z - Math.cos(a) * d, r = 3 + 4.5 * R(), h = 1.5 + (d - 50) / 37 * (4 + 8 * R());
    if (Math.abs(x) < STAGE.HW + r + 6 && z > STAGE.BACK - r - 4 && z < STAGE.FRONT + r + 12) continue;            // (the stage and the way in stay clear)
    if (Math.hypot(x - POUR.x, z - POUR.z) < POUR.R + r + 13 || Math.hypot(x - HIVE.SPINE[0], z - HIVE.SPINE[1]) < 9 + r || (Math.abs(x + 54) < 22 && z < -44 && z > -76)) continue;
    if (CLUMPS.some(c => Math.hypot(x - c[0], z - c[1]) < (r + c[2]) * .8)) continue; CLUMPS.push([x, z, r, h]); } }
void BLADES;

const VS = `attribute float aSeed; varying vec3 vP, vN, vO; varying float vS, vTop; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vO = position; vS = aSeed; vTop = step(.9, normal.y); gl_Position = projectionMatrix * viewMatrix * w; }`;

export function makeGround(air){
  const group = new THREE.Group(); group.name = 'ground'; const R = rng(41), M = [], seed = [], a = .92, m4 = new THREE.Matrix4();
  for (const [cx, cz, r, h] of CLUMPS){ const n = Math.ceil(r / (a * 2)) + 1; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++){ const x = (i + (j & 1 ? .5 : 0)) * a * 2, z = j * a * 1.732, d = Math.hypot(x, z) / r; if (d > 1 + .2 * R()) continue;
    const H = Math.max(.25, h * (1 - d * d * .85) * (.55 + .6 * R())); M.push(m4.clone().makeScale(1, H, 1).setPosition(cx + x, HIVE.FLOOR, cz + z)); seed.push(R()); } }
  const g = new THREE.CylinderGeometry(a * 1.02, a * 1.13, 1, 6, 1).translate(0, .5, 0).toNonIndexed(); g.computeVertexNormals(); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seed), 1));
  const stump = new THREE.ShaderMaterial({ uniforms: { ...air }, vertexShader: VS, fragmentShader: WAX + `varying vec3 vP, vN, vO; varying float vS, vTop; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float up = .5 + .5 * N.y, s = sunIn(vP), h = clamp((vP.y + 5.5) / 9., 0., 1.), e = fres(N, V, 3.), r = length(vO.xz), honey = vTop * step(.66, vS) * smoothstep(.80, .74, r);
      vec3 toSun = normalize(vec3(.61, .10, -.79)); float lit = max(dot(N, toSun), 0.) * .7 + .3;
      vec3 c = vec3(.80, .50, .20) * (.72 + .5 * hn(vP.xy * 1.7 + vP.z)) * (vec3(.10, .10, .22) * uCrown * (.2 + .8 * up) + vec3(1., .56, .24) * (.04 + .09 * uSun)) + vec3(1., .50, .13) * s * (.10 + .75 * lit * (.35 + .65 * h) + .5 * e) + vTop * smoothstep(.70, .90, r) * vec3(1., .62, .26) * .10 * (s * 4. + .3);
      c = mix(c, vec3(1., .42, .04) * (.10 + 1.1 * s) + vec3(1., .8, .5) * e * .4 * (s + .1), honey); c += vec3(.80, .50, .20) * heroAt(vP, N); gl_FragColor = vec4(air(grade(c), vP, cameraPosition, .0023), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.InstancedMesh(g, stump, M.length); M.forEach((q, i) => mesh.setMatrixAt(i, q)); mesh.frustumCulled = false; mesh.userData.boxes = []; mesh.name = 'stumps'; group.add(mesh);

  // ---- the drain
  const p = .62, D = [], ds = [], Q = new THREE.Matrix4().makeRotationX(-Math.PI / 2), T = new THREE.Matrix4();
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++){ const x = (i + (j & 1 ? .5 : 0)) * p, z = j * p * .8660254, d = Math.hypot(x, z); if (d < 1.52 || d > 3.5 + .5 * Math.sin(Math.atan2(z, x) * 3 + 1) || z < -1.15) continue; const h = .62 * Math.max(.12, 1 - (d - 1.5) / 2.2) + .10 * R();   // (highest at the brass; nothing under the belt)
    D.push(T.clone().makeTranslation(x, h, z).multiply(Q).multiply(new THREE.Matrix4().makeScale(p, p, Math.max(.45, h + .1)))); ds.push(R()); }
  const dg = cellGeometry(true); dg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(ds), 1));
  const du = { ...air, uGold: { value: new THREE.Vector4(0, 9, 0, 0) } }, dm = new THREE.ShaderMaterial({ uniforms: du, side: THREE.DoubleSide,
    vertexShader: `attribute float aD, aFloor, aSeed; varying vec3 vP, vN, vL; varying float vD, vF, vS; void main(){ vec3 q = position; float lv = .50 + .36 * aSeed; vec3 n = normal; if (aFloor > .5){ q.z += -.86 + .80 * lv + .05 * aD * aD; n = normalize(vec3(-position.xy * .5, 1.)); } vec4 l = instanceMatrix * vec4(q, 1.), w = modelMatrix * l; vL = l.xyz; vP = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * n); vD = aD; vF = aFloor; vS = aSeed; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: WAX + `uniform vec4 uGold; varying vec3 vP, vN, vL; varying float vD, vF, vS; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float up = .5 + .5 * N.y; vec3 b = uGold.xyz - vL; float d = length(b), hit = uGold.w * (.30 + .70 * max(dot(N, b / max(d, .01)), 0.)) / (1. + .22 * d * d), rim = fres(N, V, 3.);
      vec3 amb = vec3(.13, .12, .20) * uCrown * up + vec3(1., .58, .22) * (.06 + .20 * uSun), c;
      if (vF < .5) c = vec3(.90, .52, .16) * amb * mix(1.1, .40, smoothstep(.1, 1., vD)) + vec3(1., .62, .20) * hit * mix(.9, 1.6, smoothstep(.1, .9, vD));      // (thin wax: it glows through)
      else { vec3 Rr = reflect(-V, N); c = vec3(1., .40, .02) * (amb * 1.1 + .06) + vec3(1., .50, .07) * hit * 2.6 + vec3(1., .86, .6) * (pow(clamp(dot(Rr, normalize(vec3(.6, .5, -.55))), 0., 1.), 30.) * uSun * .7 + pow(clamp(dot(Rr, b / max(d, .01)), 0., 1.), 40.) * uGold.w * 1.6) + rim * vec3(1., .72, .42) * .22; }
      gl_FragColor = vec4(air(grade(c), vP, cameraPosition, .0023), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const drain = new THREE.InstancedMesh(dg, dm, D.length); D.forEach((q, i) => drain.setMatrixAt(i, q)); drain.frustumCulled = false; drain.userData.boxes = []; drain.name = 'drain-comb'; drain.visible = false; group.add(drain);
  return { group, drain, place(at){ drain.visible = !!at; if (at) drain.position.set(at[0], HIVE.FLOOR, at[1]); },
    update(t, G){ if (!drain.visible || !(G.drainAt > 0)){ du.uGold.value.set(0, 9, 0, 0); return; } const s = G.tauOf(t) - G.drainAt, h = s < 0 ? Math.min(40, 7.25 * s * s + 12 * Math.max(0, -s - .1) * 0) : -1.2;
      du.uGold.value.set(0, s < 0 ? h + .3 : -.4 - Math.min(2, s * 6), 0, s < 0 ? 1.5 * Math.exp(-h / 5) * (s > -1.6 ? 1 : 0) : 1.7 * Math.exp(-s / .62)); } };
}
