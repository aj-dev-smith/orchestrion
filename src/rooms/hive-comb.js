import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './common.js';
import { HIVE, rowOf, PITCH, smooth } from './hive-score.js';
import { WAX, combMat, cellGeometry } from './hive-wax.js';
/* ============================================================
   WHAT HANGS IN IT, AND DOES NOT TURN: wild comb, built the way bees build it (two layers of cells back to back,
   lower edges in catenary tongues), one sheet of it welded to the brass spine like a flag; the crown (six brass
   louvres over a round hole full of morning); the honey that pours from a tongue of comb into a vat, a bulge for every
   bass note, one coil a beat.
   ============================================================ */
const { SPINE, FLAG, FLOOR } = HIVE;
export const BLADES = [
  { x: (FLAG.x0 + FLAG.x1) / 2, z: SPINE[1], yaw: 0, w: FLAG.x0 - FLAG.x1, y0: FLAG.y0, y1: FLAG.y1, cell: 2.7, flag: true, sag: 9 },
  { x: 50, z: -43, yaw: -.42, w: 34, y0: 20, y1: 170, cell: 3.1, sag: 26 },
  { x: 71, z: -6, yaw: -1.25, w: 40, y0: 34, y1: 170, cell: 3.3, sag: 24 },
  { x: -72, z: -12, yaw: 1.15, w: 36, y0: 27, y1: 170, cell: 3.3, sag: 26 },
  { x: 44, z: 64, yaw: 2.6, w: 36, y0: 30, y1: 170, cell: 3.6, sag: 24 },
  { x: -48, z: 62, yaw: -2.6, w: 38, y0: 24, y1: 170, cell: 3.6, sag: 26 },
];
export const POUR = { x: 50, z: -43, y: 21, R: 6.2, H: 6 };                  // where the honey falls
/** is (u, y) inside blade b's outline? u across, −1..1 */
export function inBlade(b, u, y){
  const wob = .07 * Math.sin(y * .13 + b.x) + .05 * Math.sin(y * .31 + b.z), a = Math.abs(u + wob * .5) / (1 - .10 + wob); if (a > 1) return false;
  const low = b.y0 + b.sag * (Math.cosh(2.1 * a) - 1) / (Math.cosh(2.1) - 1) + 1.6 * Math.sin(u * 7 + b.x); if (y < low) return false;
  if (b.flag){ const top = b.y1 - 20 * (Math.cosh(2.1 * a) - 1) / (Math.cosh(2.1) - 1) + 2 * Math.sin(u * 5); return y < top; }
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw), X = b.x + u * b.w / 2 * c, Z = b.z - u * b.w / 2 * s; let r = rowOf(HIVE.ROWS - 1).rad; for (let q = 0; q < HIVE.ROWS; q++){ const o = rowOf(q); if (o.y >= y){ r = o.rad; break; } }
  return y < b.y1 && Math.hypot(X - HIVE.X, Z - HIVE.Z) < r + 1.5;
}

export function makeCombs(air, envMap){
  const group = new THREE.Group(); group.name = 'combs'; const R = rng(57), M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
  const mat = combMat(air, { dens: .0023 }); mat.uniforms.uHeadX.value = SPINE[0] - HIVE.ARM;
  const seats = [], POL = [0xe39a1c, 0xd9611f, 0x7a5aa6, 0x7d8f3a, 0xe8cf6a], col = new THREE.Color(); let flag = null;
  for (const b of BLADES){
    const L = [], K = [], C = [], g = cellGeometry(b.flag), h = b.cell * .8660254, c = Math.cos(b.yaw), s = Math.sin(b.yaw), gz = b.flag ? .02 : .02;
    for (const side of [1, -1]) for (let r = 0; b.y0 - 4 + r * h < b.y1; r++) for (let i = -Math.ceil(b.w / b.cell); i <= Math.ceil(b.w / b.cell); i++){
      const U = (i + (r % 2 ? .5 : 0) + (side < 0 ? .25 : 0)) * b.cell, y = b.y0 - 4 + r * h, u = U / (b.w / 2); if (!inBlade(b, u, y)) continue;
      const wx = b.x + U * c, wz = b.z - U * s, nx = s * side, nz = c * side, bow = 1.1 * Math.sin(U * .13 + y * .05);   // (natural comb is never quite flat)
      const d = b.cell * .95 + gz; X.set(c * side, 0, -s * side); Z.set(nx, 0, nz); const px = wx + nx * d + s * bow * (b.flag ? 0 : 1), pz = wz + nz * d + c * bow * (b.flag ? 0 : 1);
      L.push(new THREE.Matrix4().makeBasis(X.clone().multiplyScalar(b.cell), Y.clone().multiplyScalar(b.cell), Z.clone().multiplyScalar(b.cell)).setPosition(px - (b.flag ? 0 : 0), y, pz));
      const low = (y - b.y0) / 60, q = R() ; let k = q < .16 - .1 * low ? 0 : q < .5 ? 1 : q < .5 + .42 * Math.min(1, Math.max(0, low)) ? 2 : 0; if (k === 1 && R() < .10) k = 3;
      if (k === 3){ col.setHex(POL[Math.floor(R() * 5)]); C.push(col.r * 1.4, col.g * 1.4, col.b * 1.4); } else { const w = .85 + .3 * R(); C.push(w, w, w); }
      K.push(k + R() * .98); if (y < 120) seats.push(px + nx * .35, y, pz + nz * .35, nx, nz, b.flag ? 1 : 0); }
    const m = new THREE.InstancedMesh(g, mat, L.length); L.forEach((q, i) => m.setMatrixAt(i, q)); g.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(K), 1)); g.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(C), 3)); g.setAttribute('aCell', new THREE.InstancedBufferAttribute(new Float32Array(L.length * 2), 2));
    m.userData.boxes = []; m.frustumCulled = false; m.name = b.flag ? 'flag' : 'comb'; group.add(m); if (b.flag) flag = m;
  }
  void M;

  // ---- wax welds from the flag to the spine's collars, and the honey vat
  const waxM = new THREE.ShaderMaterial({ uniforms: { ...air }, vertexShader: `varying vec3 vP, vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: WAX + `varying vec3 vP, vN; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float up = .5 + .5 * N.y, s = sunIn(vP), e = fres(N, V, 2.); vec3 c = vec3(.90, .66, .36) * (.85 + .3 * hn(vP.xy * 1.4 + vP.z)) * (vec3(.14, .18, .34) * uCrown * (.2 + .7 * up) + vec3(1., .56, .24) * (.06 + .12 * uSun)) + vec3(1., .46, .12) * s * (.16 + .7 * e);
      gl_FragColor = vec4(air(grade(c), vP, cameraPosition, .0023), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const W = [];
  const web = new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => { const q = i / 14 * 2 - 1; return new THREE.Vector2(.26 + 1.15 * Math.abs(q) ** 3, q * 2.9); }), 12).rotateZ(Math.PI / 2).toNonIndexed();   // (drawn out thin in the middle, as wax is)
  for (let y = FLOOR + 21; y < 98; y += 4.5) W.push(web.clone().scale(1, .8 + .5 * R(), .6 + .3 * R()).rotateZ((R() - .5) * .5).translate(SPINE[0] - 5.9, y + R() * 2, SPINE[1] + (R() - .5) * 1.6)); web.dispose();
  const vat = new THREE.CylinderGeometry(POUR.R, POUR.R * .9, POUR.H, 6, 1, true), lip = new THREE.TorusGeometry(POUR.R * .99, .42, 10, 6); W.push(vat.translate(POUR.x, FLOOR + POUR.H / 2, POUR.z).toNonIndexed(), lip.rotateX(Math.PI / 2).rotateY(Math.PI / 6 * 0 + Math.PI / 2).translate(POUR.x, FLOOR + POUR.H, POUR.z).toNonIndexed());
  const welds = new THREE.Mesh(mergeGeometries(W.map(g => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; })), waxM); waxM.side = THREE.DoubleSide; welds.userData.boxes = []; welds.name = 'welds'; group.add(welds);
  const brass = new THREE.MeshStandardMaterial({ color: 0xc08a3a, metalness: .9, roughness: .3, envMap, envMapIntensity: 1.2, emissive: 0x3a1c04, emissiveIntensity: .4 });
  const bands = new THREE.Mesh(mergeGeometries([1.1, 4.6].map(y => new THREE.CylinderGeometry(POUR.R * (.9 + .1 * y / POUR.H) + .14, POUR.R * (.9 + .1 * y / POUR.H) + .1, .7, 6, 1, true).translate(POUR.x, FLOOR + y, POUR.z))), brass); brass.side = THREE.DoubleSide; bands.userData.boxes = []; group.add(bands);

  // ---- the honey: a ribbon whose thickness is the bass, that folds round once a beat where it lands; a pool that rises through the song, is brim
  // full at HIGH, and then runs over
  const honeyU = { ...air, uB: { value: Array.from({ length: 6 }, () => new THREE.Vector2(99, 0)) }, uTurn: { value: 0 }, uLevel: { value: 0 }, uOver: { value: 0 } }, TOPY = FLOOR + POUR.H + .30, LOW = FLOOR + 1.2;
  const HF = WAX + `varying vec3 vP, vN; varying float vThick; uniform float uOver; void main(){
      #ifdef RUN
        float a = atan(vP.z - ${POUR.z.toFixed(1)}, vP.x - ${POUR.x.toFixed(1)}) * 6., q = hn(vec2(a * 1.3, 3.)) * .55 + hn(vec2(a * 3.1, 8.)) * .45, low = ${TOPY.toFixed(2)} - uOver * (1.2 + 11. * q * q), tip = smoothstep(low, low + .5, vP.y); if (vP.y < low) discard;
      #endif
      vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float f = clamp(dot(N, V), 0., 1.), s = sunIn(vec3(vP.x, vP.y + 20., vP.z)), back = clamp(dot(-V, normalize(vec3(.61, .12, -.79))) * .5 + .5, 0., 1.);
      vec3 T = exp(-vec3(.16, 1.15, 4.6) * (.16 + vThick * f)), R = reflect(-V, N);                                                                       // looked through: straw at its thin edges, amber in its heart
      vec3 thru = vec3(1., .78, .36) * T * (.10 + s * .9 + uSun * .62 * back * back), edge = vec3(1., .72, .30) * pow(1. - f, 2.5) * (.06 + .42 * back * uSun);
      vec3 sp = vec3(1., .95, .82) * (pow(clamp(dot(R, normalize(vec3(-.45, .72, .52))), 0., 1.), 70.) * 1.5 + pow(clamp(dot(R, normalize(vec3(.70, .35, .62))), 0., 1.), 120.) * 1.1) * (.25 + uSun * .8) + vec3(.4, .5, .8) * uCrown * smoothstep(.75, 1., R.y) * .10;
      gl_FragColor = vec4(air(grade(thru + edge) + sp, vP, cameraPosition, .0023), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`;
  // (a bulge is a bass note on its way down: 22 u/s; they are swellings of one stream, never beads)
  const ropeVS = `uniform vec2 uB[6]; uniform float uTurn, uLevel, uT; varying vec3 vP, vN; varying float vThick;
      float rad(float s){ float r = mix(1.05, .46, smoothstep(0., .5, s)) + 2.0 * pow(clamp(1. - s / .16, 0., 1.), 2.2); for (int i = 0; i < 6; i++){ float d = s * ${(POUR.y - FLOOR).toFixed(1)} - 22. * uB[i].x; r += .55 * uB[i].y * exp(-d * d / 7.) * step(uB[i].x, 2.); } return r + .35 * smoothstep(.93, 1., s); }
      vec3 mid(float s, float yb){ float sway = pow(smoothstep(.45, 1., s), 2.), w = uTurn - (1. - s) * 5.; return vec3(${POUR.x.toFixed(1)} + sway * 1.15 * cos(w), mix(${(POUR.y + 1).toFixed(2)}, yb, s), ${POUR.z.toFixed(1)} + sway * 1.15 * sin(w)); }
      void main(){ float s = position.y, yb = mix(${LOW.toFixed(2)}, ${(TOPY - .1).toFixed(2)}, uLevel) + 1.1, r = rad(s), dr = (rad(min(1., s + .01)) - rad(max(0., s - .01))) / .02 / (${(POUR.y + 1).toFixed(2)} - yb); vec3 c = mid(s, yb); float w = uTurn * .5 - s * 6.; vec2 e = vec2(cos(w), sin(w)), o = position.xz;
        vec2 fl = o * r; fl += e * dot(fl, e) * .38 - vec2(-e.y, e.x) * dot(fl, vec2(-e.y, e.x)) * .22; vec4 wp = vec4(c + vec3(fl.x, 0., fl.y), 1.); vThick = r * 1.35; vP = wp.xyz; vN = normalize(vec3(o.x, dr, o.y)); gl_Position = projectionMatrix * viewMatrix * wp; }`;   // (a ribbon, not a pipe: flattened, and twisting as it falls)
  const ropeM = new THREE.ShaderMaterial({ uniforms: honeyU, vertexShader: ropeVS, fragmentShader: HF });
  const rg = new THREE.CylinderGeometry(1, 1, 1, 28, 170, true).translate(0, .5, 0), rope = new THREE.Mesh(rg, ropeM); rope.frustumCulled = false; rope.userData.boxes = []; rope.name = 'honey-rope'; group.add(rope);
  // the coil: folds of it lying on the pool, sinking into it as they spread, turning so that the top one is always under the ribbon
  class Coil extends THREE.Curve { getPoint(t, o = new THREE.Vector3()){ const a = t * Math.PI * 2 * 4, r = 1.15 + 1.5 * t; return o.set(Math.cos(a) * r, 1.25 * (1 - t) ** 1.3 - .30 * t, Math.sin(a) * r); } }
  const flat = `varying vec3 vP, vN; varying float vThick; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vThick = 1.0; gl_Position = projectionMatrix * viewMatrix * w; }`, stillM = new THREE.ShaderMaterial({ uniforms: honeyU, vertexShader: flat, fragmentShader: HF });
  const coil = new THREE.Mesh(new THREE.TubeGeometry(new Coil(), 260, .46, 12), stillM); coil.userData.boxes = [];
  const pg = new THREE.CircleGeometry(POUR.R * .97, 72, 0, Math.PI * 2); { const q = pg.attributes.position; for (let i = 1; i < q.count; i++){ const a = Math.atan2(q.getY(i), q.getX(i)), k = Math.cos(Math.PI / 6) / Math.cos(((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6); q.setXY(i, q.getX(i) * k, q.getY(i) * k); } pg.rotateX(-Math.PI / 2).rotateY(Math.PI / 6); }
  const pool = new THREE.Mesh(pg, stillM); pool.userData.boxes = []; group.add(coil, pool);
  // …and over the side: a skin of honey down the outside of the vat, in tongues
  const runG = new THREE.CylinderGeometry(POUR.R * 1.075 + .12, POUR.R * .93 + .42, POUR.H + .5, 6, 24, true).rotateY(0).translate(POUR.x, FLOOR + POUR.H / 2 + .1, POUR.z).toNonIndexed(), runM = new THREE.ShaderMaterial({ uniforms: honeyU, vertexShader: flat, fragmentShader: HF, defines: { RUN: 1 }, side: THREE.DoubleSide }), run = new THREE.Mesh(runG, runM); run.userData.boxes = []; run.name = 'honey-over'; group.add(run);

  // ---- the crown: a brass ring, six louvres, and the morning
  const top = rowOf(HIVE.ROWS - 1), cy = top.y + 1.5, cr = top.rad + 1, crown = new THREE.Group(); crown.position.set(HIVE.X, cy, HIVE.Z);
  const cring = new THREE.Mesh(new THREE.TorusGeometry(cr, 1.5, 14, 6).rotateX(Math.PI / 2), brass); cring.userData.boxes = []; crown.add(cring);
  const lg = new THREE.Shape(); lg.moveTo(-cr * .5, 0); lg.lineTo(cr * .5, 0); lg.lineTo(0, cr * .85); lg.closePath(); const leaf = new THREE.ExtrudeGeometry(lg, { depth: .5, bevelEnabled: true, bevelSize: .2, bevelThickness: .2, bevelSegments: 1 });
  const leaves = Array.from({ length: 6 }, (_, k) => { const piv = new THREE.Group(), m = new THREE.Mesh(leaf, brass), a = k * Math.PI / 3 + Math.PI / 6 * 0; piv.rotation.y = a; const in_ = new THREE.Group(); in_.position.z = cr * .866; m.rotation.y = Math.PI; m.userData.boxes = []; in_.add(m); piv.add(in_); crown.add(piv); return in_; });
  const skyM = new THREE.ShaderMaterial({ uniforms: { ...air }, side: THREE.DoubleSide, vertexShader: `varying vec2 vQ; void main(){ vQ = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: WAX + `varying vec2 vQ; void main(){ vec2 q = vQ * .05 + uT * .02; float n = hn(q) * .6 + hn(q * 2.3) * .3; vec3 c = mix(vec3(.16, .26, .62), vec3(.95, .96, 1.), smoothstep(.35, .75, n)) * (.25 + 1.05 * uCrown); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }), sky = new THREE.Mesh(new THREE.CircleGeometry(cr * 1.3, 40).rotateX(Math.PI / 2), skyM); sky.position.y = 6; sky.userData.boxes = []; crown.add(sky); group.add(crown);
  // the shaft of day that falls from it, with dust in it
  const shaftM = new THREE.ShaderMaterial({ uniforms: { ...air, uOpen: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vP, vN; varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vY = uv.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: WAX + `uniform float uOpen; varying vec3 vP, vN; varying float vY; void main(){ vec3 V = normalize(cameraPosition - vP); float f = pow(min(abs(dot(normalize(vN), V)), 1.), 2.2), a = atan(vP.x, vP.z), st = .55 + .45 * sin(a * 9. + sin(a * 4.) * 2. + uT * .15);
      vec3 c = mix(vec3(.40, .55, 1.), vec3(1., .70, .34), smoothstep(.1, .8, uSun)); c = mix(c, vec3(.35, .5, 1.2), uUv); gl_FragColor = vec4(c, f * st * (.18 + .82 * clamp(vY, 0., 1.)) * .085 * uCrown * uOpen); }` });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(cr * .75, 46, cy - FLOOR, 48, 1, true).translate(0, (cy + FLOOR) / 2, 0), shaftM); shaft.position.set(HIVE.X, 0, HIVE.Z); shaft.userData.boxes = []; shaft.frustumCulled = false; group.add(shaft);

  // three broad beams through the louvres, leaning away from the sun, each to its own place on the floor
  const beamM = shaftM.clone(); beamM.uniforms = { ...air, uOpen: shaftM.uniforms.uOpen }; beamM.fragmentShader = WAX + `uniform float uOpen; varying vec3 vP, vN; varying float vY; void main(){ vec3 V = normalize(cameraPosition - vP); float f = pow(min(abs(dot(normalize(vN), V)), 1.), 1.8), y = clamp(vY, 0., 1.);
      vec3 c = mix(vec3(.55, .60, 1.), vec3(1., .74, .40), smoothstep(.15, .8, uSun)) * uKey; c = mix(c, vec3(.35, .5, 1.2), uUv); gl_FragColor = vec4(c, f * (.30 + .70 * y) * smoothstep(0., .12, y) * smoothstep(1., .94, y) * (.82 + .18 * sin(uT * .31 + vP.x * .07)) * .16 * (.25 + .75 * uSun) * uOpen); }`;
  const beams = mergeGeometries([[-34, -44, 13], [22, -58, 10], [48, 16, 14]].map(([x, z, r]) => { const A = new THREE.Vector3(HIVE.X + x * .06, cy - 1, HIVE.Z), Bv = new THREE.Vector3(x, FLOOR, z), d = A.clone().sub(Bv); return new THREE.CylinderGeometry(cr * .42, r, d.length(), 32, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2); }));
  const beam = new THREE.Mesh(beams, beamM); beam.userData.boxes = []; beam.frustumCulled = false; beam.name = 'beams'; group.add(beam);

  const b2 = new Float32Array(12);
  return { group, mat, seats, flag, brass,
    update(t, G, open){ G.bass(t, b2, 6); for (let i = 0; i < 6; i++) honeyU.uB.value[i].set(Math.min(99, b2[i * 2]), b2[i * 2 + 1]);
      const tau = G.tauOf(t), x = Math.max(0, Math.min(1, tau / G.P)), k = t / G.beat; honeyU.uTurn.value = (k % 1) * Math.PI * 2; const full = G.form ? G.at(G.form.HIGH) - 2.2 * G.beat : G.P * .8, lv = Math.min(1, Math.max(0, tau) / full) * (1 - smooth((tau - G.P + .75) / .7)), py = LOW + (TOPY - LOW) * lv; honeyU.uLevel.value = lv; honeyU.uOver.value = tau > full ? (1 - Math.exp(-(tau - full) / 3.2)) * (1 - smooth((tau - G.P + .75) / .7)) : 0; run.visible = honeyU.uOver.value > .001; coil.position.set(POUR.x, py + .1, POUR.z); coil.rotation.y = -(k % 1) * Math.PI * 2; pool.position.set(POUR.x, py, POUR.z);
      for (const l of leaves) l.rotation.x = -(Math.PI / 2 + .16 + 1.1 * open); shaftM.uniforms.uOpen.value = 1.9 - .9 * open; } };
}
export { PITCH };
