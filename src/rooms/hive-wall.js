import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, radialTex } from './common.js';
import { HIVE, PITCH, DA, rowOf, cellAngle, idxOf, TOP_ROW } from './hive-score.js';
import { WAX, combMat, cellGeometry } from './hive-wax.js';
/* ============================================================
   THE DRUM: the hive itself. Five thousand cells of comb round the stage, straight for 85 u and then closing over like a
   straw skep (a conformal dome: the cells shrink but stay hexagons), and all of it turns, on a brass ring gear, to
   keep the note being played over the stage. The cells the tune visits are capped until it reaches them: the cap pops
   off and falls, the cell flashes and keeps its honey.
   ============================================================ */
const POLLEN = [0xe39a1c, 0xd9611f, 0xa8652c, 0x7a5aa6, 0x7d8f3a, 0xe8cf6a, 0x4f6f9e];
export const MAX_CAPS = 420, TRAIL = 26;

export function makeWall(air, dot, envMap){
  const group = new THREE.Group(); group.name = 'drum'; group.position.set(HIVE.X, 0, HIVE.Z);
  const { COLS, ROWS } = HIVE, N = COLS * ROWS, R = rng(31), M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  const state = new Float32Array(N * 4), tex = new THREE.DataTexture(state, COLS, ROWS, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const mat = combMat(air, { wall: true, state: tex, cols: COLS, rows: ROWS }), geo = cellGeometry(true);
  /** the frame of cell (r, c) in the drum: x right, y up the wall, z out of its mouth */
  const frame = (r, c, m = M, out = 0) => { const o = rowOf(r), a = cellAngle(r, c), ca = Math.cos(a), sa = Math.sin(a), cl = Math.cos(o.lean), sl = Math.sin(o.lean), s = PITCH * o.s;
    X.set(ca, 0, sa); Z.set(-sa * cl, -sl, ca * cl); Y.crossVectors(Z, X); m.makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), Z.multiplyScalar(s)); m.setPosition(sa * (o.rad - out), o.y, -ca * (o.rad - out)); return m; };
  const mesh = new THREE.InstancedMesh(geo, mat, N), kind = new Float32Array(N), tint = new Float32Array(N * 3), cell = new Float32Array(N * 2), col = new THREE.Color();
  // what stands in the cells nobody plays: brood caps in patches, honey under the crown, a band of pollen between (as in a real hive)
  const patch = (r, c) => { const a = c * DA; return .5 + .25 * Math.sin(a * 3 + r * .21) + .25 * Math.sin(a * 5 - r * .33 + 2); };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++){ const i = idxOf(r, c), p = patch(r, c), u = R(), s = R() * .98; let k = 0; tint.set([1, 1, 1], i * 3);
    if (p > .72 && u < .86) k = 1; else if (p > .60 && u < .30){ k = 3; col.setHex(POLLEN[Math.floor(R() * POLLEN.length)]); tint.set([col.r, col.g, col.b], i * 3); } else if (p < .20 && u < .6) k = 2; else if (u < .05) k = 1;
    if (k !== 3){ const old = Math.max(0, Math.min(1, (Math.sin(c * DA * 2 + r * .16 + 1) + .6 * Math.sin(c * DA * 7 - r * .27) - .35) * 1.6)), w = (.9 + .25 * R()) * (1 - .62 * old); tint.set([w, w * (.98 - .22 * old), w * (.95 - .4 * old)], i * 3);   // (old brood comb is nearly brown)
      }
    kind[i] = k + s; cell[i * 2] = c; cell[i * 2 + 1] = r; mesh.setMatrixAt(i, frame(r, c)); }
  const base = kind.slice();
  const aKind = new THREE.InstancedBufferAttribute(kind, 1); geo.setAttribute('aKind', aKind); geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3)); geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2));
  mesh.frustumCulled = false; mesh.userData.boxes = []; mesh.name = 'comb-wall'; group.add(mesh);
  // a dark skin outside it, so no sky shows between cells
  const prof = []; for (let r = -2; r <= ROWS; r++){ const o = rowOf(Math.max(r, -2)); prof.push(new THREE.Vector2(o.rad + PITCH * o.s * .97, o.y)); }
  const skinM = new THREE.MeshBasicMaterial({ color: 0x2a1204, side: THREE.BackSide }), skin = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), skinM); skin.userData.boxes = []; group.add(skin);

  // ---- the caps that pop
  const cg = new THREE.CylinderGeometry(.47, .44, .10, 6, 1).rotateX(Math.PI / 2).toNonIndexed(); cg.computeVertexNormals();
  const capAge = new Float32Array(MAX_CAPS).fill(-1), capSeed = new Float32Array(MAX_CAPS).map(() => R());
  const aAge = new THREE.InstancedBufferAttribute(capAge, 1); cg.setAttribute('aAge', aAge); cg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(capSeed, 1));
  const capM = new THREE.ShaderMaterial({ uniforms: { ...air }, vertexShader: WAX + `attribute float aAge, aSeed; varying vec3 vP, vN; varying vec2 vQ; varying float vS;
      void main(){ float a = max(aAge, 0.), s = aAge > 7. ? 0. : 1.; vec3 ax = normalize(vec3(sin(aSeed * 40.), cos(aSeed * 71.), .4)); float w = a * (2. + 5. * aSeed); vec3 p = position, n = normal;
        p = mix(p, p * cos(w) + cross(ax, p) * sin(w) + ax * dot(ax, p) * (1. - cos(w)), step(1e-4, a)); n = mix(n, n * cos(w) + cross(ax, n) * sin(w) + ax * dot(ax, n) * (1. - cos(w)), step(1e-4, a));
        vec4 c = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.); vec3 inw = normalize(vec3(-c.x, 0., -6. - c.z)); vec3 o = mat3(modelMatrix) * mat3(instanceMatrix) * (p * s);
        vec3 at = c.xyz + inw * (4. + 5. * aSeed) * a * step(0., aAge) + vec3(0., (5. + 5. * aSeed) * a - 7.25 * a * a, 0.); if (at.y < -8.) o *= 0.;
        vP = at + o; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * n); vQ = position.xy; vS = aSeed; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: WAX + `varying vec3 vP, vN; varying vec2 vQ; varying float vS; void main(){ vec3 N = normalize(vN); float up = .5 + .5 * N.y, s = sunIn(vP); vec3 c = vec3(.60, .32, .115) * (.75 + .35 * hn(vQ * 14. + vS * 50.)) * (vec3(.10, .115, .20) * uCrown * (.25 + .6 * up) + vec3(1., .56, .24) * (.05 + .16 * uSun)) + vec3(.80, .33, .08) * s * .40; gl_FragColor = vec4(air(grade(c), vP, cameraPosition, .0025), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const caps = new THREE.InstancedMesh(cg, capM, MAX_CAPS); caps.count = 0; caps.frustumCulled = false; caps.userData.boxes = []; caps.name = 'caps'; group.add(caps);

  // ---- light in the air in front of the last cells played
  const hp = new Float32Array(TRAIL * 3), hc = new Float32Array(TRAIL * 2), hg = new THREE.BufferGeometry(), hPos = new THREE.BufferAttribute(hp, 3), hA = new THREE.BufferAttribute(hc, 2); hg.setAttribute('position', hPos); hg.setAttribute('aA', hA);
  const haloM = new THREE.ShaderMaterial({ uniforms: { ...air, uMap: { value: dot }, uPx: { value: 360 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: WAX + `attribute vec2 aA; uniform float uPx; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vA = aA.x * mix(.22, 1., smoothstep(24., 80., -mv.z)); gl_PointSize = 26. * aA.y * projectionMatrix[1][1] * uPx / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: WAX + `uniform sampler2D uMap; varying float vA; void main(){ float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(gradeGlow(vec3(1., .62, .22)) * vA * .55, a); }` });
  const halo = new THREE.Points(hg, haloM); halo.frustumCulled = false; group.add(halo);

  // ---- what it turns on: a brass ring gear in the floor, and three pinions that never leave their place
  const brass = new THREE.MeshStandardMaterial({ color: 0xc08a3a, metalness: .9, roughness: .36, envMap, envMapIntensity: 1.1, emissive: 0x3a1c04, emissiveIntensity: .45 });
  const teeth = 384, Rg = HIVE.R - 4.4, tg = new THREE.BoxGeometry(.8, 1.5, 1.2), T = []; for (let i = 0; i < teeth; i++){ const a = i / teeth * Math.PI * 2; T.push(new THREE.Matrix4().makeRotationY(-a).setPosition(Math.sin(a) * (Rg - .5), HIVE.FLOOR + .9, -Math.cos(a) * (Rg - .5))); }
  const ringT = new THREE.InstancedMesh(tg, brass, teeth); T.forEach((m, i) => ringT.setMatrixAt(i, m)); ringT.frustumCulled = false; ringT.userData.boxes = [];
  const lp = [[Rg + 3.4, -.3], [Rg, -.3], [Rg, 1.9], [Rg + .5, 2.2], [Rg + 1.6, 2.2], [Rg + 2, 3.1], [Rg + 3.4, 3.1]].map(([x, y]) => new THREE.Vector2(x, HIVE.FLOOR + y)), ring = new THREE.Mesh(new THREE.LatheGeometry(lp, 192), brass); ring.userData.boxes = []; brass.side = THREE.DoubleSide; group.add(ring, ringT);
  const fixed = new THREE.Group(); fixed.position.copy(group.position); const pn = 28, pr = Rg * pn / teeth, sh = new THREE.Shape(); for (let i = 0; i < pn * 4; i++){ const a = (i + .5) / (pn * 4) * Math.PI * 2, r = i % 4 < 2 ? pr + .55 : pr - .6; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  for (let k = 0; k < 5; k++){ const h = new THREE.Path(), a = k / 5 * 6.2832; h.absellipse(Math.cos(a) * pr * .55, Math.sin(a) * pr * .55, pr * .2, pr * .2, 0, 6.2832, true); sh.holes.push(h); }
  const pg = mergeGeometries([new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 1 }).rotateX(-Math.PI / 2), new THREE.CylinderGeometry(1.1, 1.3, 3.4, 24).translate(0, 1.2, 0).toNonIndexed(), new THREE.SphereGeometry(1.1, 20, 10, 0, 6.3, 0, 1.6).translate(0, 2.9, 0).toNonIndexed()]);
  const pinions = [-.72, .62, 2.5].map(a => { const m = new THREE.Mesh(pg, brass); m.position.set(Math.sin(a) * (Rg - pr - .2), HIVE.FLOOR + .5, -Math.cos(a) * (Rg - pr - .2)); m.userData.boxes = []; m.userData.a = a; fixed.add(m); return m; });

  // ---- one song on it
  let G = null, order = null; const s3 = [0, 0, 0], v = new THREE.Vector3(), W = new THREE.Vector3();
  function score(g){ G = g; kind.set(base); state.fill(0);
    order = g.cells; let n = 0; for (const k of order){ if (n < MAX_CAPS && k.idx < N){ kind[k.idx] = (kind[k.idx] % 1); caps.setMatrixAt(n, frame(k.r, k.c, M, PITCH * rowOf(k.r).s * .02)); k.cap = n++; } else k.cap = -1; }
    caps.count = n; caps.instanceMatrix.needsUpdate = true; aKind.needsUpdate = true; }
  /** a pitch's place on the wall right now (world) */
  const where = (r, c, turn, out) => { const o = rowOf(r), a = cellAngle(r, c) + turn, q = o.rad - 1.5; return out.set(HIVE.X + Math.sin(a) * q, o.y, HIVE.Z - Math.cos(a) * q); };
  return { group, fixed, mat, haloM, where, tex, score,
    update(t){ if (!G) return; const tau = G.tauOf(t), turn = G.turn(t); group.rotation.y = -turn;
      for (const k of order){ G.cellState(k, tau, s3); const i = k.idx * 4; state[i] = s3[0]; state[i + 1] = s3[1]; state[i + 2] = s3[2]; if (k.cap >= 0) capAge[k.cap] = s3[2]; }
      for (const k of G.spill){ G.spillState(k, tau, s3); const i = k.idx * 4; state[i] = s3[0]; state[i + 1] = s3[1]; state[i + 2] = s3[2]; }
      tex.needsUpdate = true; aAge.needsUpdate = true;
      let j = -1; { let lo = 0, hi = G.notes.length; while (lo < hi){ const m = (lo + hi) >> 1; if (G.notes[m].t <= tau) lo = m + 1; else hi = m; } j = lo - 1; }
      for (let i = 0; i < TRAIL; i++){ const e = G.notes[j - i]; let a = 0; if (e){ const d = tau - e.t; a = e.w * (i ? .5 : 1) * (.85 * Math.exp(-d / .09) + .15 * Math.exp(-d / .3)); const o = rowOf(e.r), an = cellAngle(e.r, e.c); hp[i * 3] = Math.sin(an) * (o.rad - 3.5); hp[i * 3 + 1] = o.y; hp[i * 3 + 2] = -Math.cos(an) * (o.rad - 3.5); } else hp[i * 3] = hp[i * 3 + 1] = hp[i * 3 + 2] = 0; hc[i * 2] = a; hc[i * 2 + 1] = i ? .5 : .72 + .28 * a; }
      hPos.needsUpdate = hA.needsUpdate = true;
      for (const p of pinions) p.rotation.y = -turn * teeth / pn + p.userData.a;
      const U = mat.uniforms.uBloomC.value; for (let i = 0; i < 6; i++){ const e = G.tune[i]; if (!e || tau < e.t){ U[i].w = 99; continue; } const r = 11; let c = ((e.m - 48 - 4 * r) % 12 + 12) % 12, best = 1e9, bc = c;   // (any octave: the one nearest the middle of the stage)
        const turnAt = G.turn(e.t); for (let q = c; q < COLS; q += 12){ let a = cellAngle(r, q) + turnAt - .12; a = Math.abs(a - Math.round(a / 6.2832) * 6.2832); if (a < best){ best = a; bc = q; } }
        where(r, bc, turn, W); U[i].set(W.x, W.y, W.z, tau - e.t); }
      void v; } };
}
export { TOP_ROW };
