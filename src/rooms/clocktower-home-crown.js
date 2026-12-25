import * as THREE from 'three';
import { GLSL, NOISE, litMat } from './clocktower-light.js';
import { merge, ext, annulus, quadShape } from './clocktower-dial.js';
import { CROWN, PIN, MOD, NW, HINGE } from './clocktower-home-score.js';
/* ============================================================
   HOME's machine: the CROWN (a ring gear of 144 teeth hung from the eye of the vault, turned by a pinion of 56 on the
   album's spine), eight toothed racks through it, and the eight GLASS MARBLES at their ends. All motion is
   clocktower-home-score.js. The glass: a pearl when it is asleep (the dial's own opal), clear when its world is remembered.
   ============================================================ */
const TAU = Math.PI * 2, RC = MOD * CROWN.TEETH / 2, RP = MOD * CROWN.PINION / 2, LEN = 64, RK = 2.0;
export const CAP = 13.7;                                                     // from a marble's centre up to the foot of its rack
/** the colour each world throws */
const COL = [[.62, 1, .55], [1, .62, .16], [.62, .55, 1], [1, .38, .42], [.22, 1, .88], [1, .36, .12], [.55, .78, 1], [1, .60, .66]];
/** a flat gear lying in xz, pitch radius from its teeth, a hole in it */
function flatGear(n, hole, depth, bevel = .12, seg = 96){ const s = new THREE.Shape(), R = MOD * n / 2, a = TAU / n, add = MOD * .92, ded = MOD * 1.1;
  for (let i = 0; i < n; i++) for (const [u, r] of [[-.5, R - ded], [-.30, R - ded], [-.245, R], [-.10, R + add], [.10, R + add], [.245, R], [.30, R - ded]]){ const x = Math.cos((i + u) * a) * r, y = Math.sin((i + u) * a) * r; i || u > -.5 ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, hole, 0, TAU, true); s.holes.push(h); return ext(s, depth, bevel, 0, seg).rotateX(-Math.PI / 2); }
const rod = (a, b, r, n = 8) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); return new THREE.CylinderGeometry(r, r, l, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); };
const pol = (a, r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r];              // (0 = toward the great dial, like the score)

export function makeCrown(U, envMap, mats){
  const group = new THREE.Group(); group.name = 'home:crown'; const { iron, blue } = mats, none = o => { o.userData.boxes = []; o.frustumCulled = false; return o; };
  const wear = `{ float n = n2(vLP.xz * .35 + vLP.y) * .6 + .4 * n2(vLP.xz * 1.9 + vLP.y * 2.); diffuseColor.rgb *= .66 + .56 * n; roughnessFactor = clamp(.18 + .40 * n, .1, 1.); }`;
  const brass = litMat(U, { color: 0xd0984a, metalness: .95, roughness: .3, envMap, envMapIntensity: 1 }, { detail: wear, sheen: 1.15 });
  const M = (g, m, name, to = group) => { const o = none(new THREE.Mesh(g, m)); o.name = name; to.add(o); return o; };

  // what stands still: the rail the crown runs on, and eight ties to the eye of the vault
  const still = [new THREE.TorusGeometry(35, .55, 10, 120).rotateX(Math.PI / 2).translate(0, 111, 0), new THREE.TorusGeometry(35, .3, 8, 120).rotateX(Math.PI / 2).translate(0, 113, 0)];
  for (let i = 0; i < 16; i++){ const a = (i + .5) / 16 * TAU; still.push(rod(pol(a, 35, 111), pol(a, 24, 171), i % 2 ? .22 : .42)); }
  const rail = M(merge(still), iron, 'crown rail'); rail.position.set(CROWN.x, 0, CROWN.z);

  // the crown itself
  const crown = new THREE.Group(); crown.name = 'the crown'; crown.position.set(CROWN.x, CROWN.Y, CROWN.z); group.add(crown);
  const L = [flatGear(CROWN.TEETH, 48.2, 1.8), ext(annulus(34.2, 36.2), 1.2, .16, 0, 120).rotateX(-Math.PI / 2).translate(0, 5.8, 0), ext(annulus(48.8, 50.0), .9, .16, 0, 120).rotateX(-Math.PI / 2).translate(0, 5.6, 0)];
  for (let i = 0; i < 64; i++){ const a = i / 64 * TAU, b = (i + .5) / 64 * TAU, c = (i + 1) / 64 * TAU; L.push(rod(pol(a, 49.4, .6), pol(b, 49.7, 5.4), .16, 6), rod(pol(b, 49.7, 5.4), pol(c, 49.4, .6), .16, 6), rod(pol(a, 48.8, .6), pol(b, 35.4, 5.4), .18, 6), rod(pol(b, 35.4, 5.4), pol(c, 48.8, .6), .18, 6)); }
  for (let k = 0; k < NW; k++){ const a = -k * TAU / NW, s = [], bx = (w, h, d, x, y, z) => s.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z)); bx(.6, 9, 4.2, -1.5, 2.6, 0); bx(.6, 9, 4.2, 1.5, 2.6, 0); bx(3.6, .7, 4.6, 0, 7.2, 0); bx(3.6, .7, 4.6, 0, -1.9, 0);   // (a housing for each rack: two cheeks and two plates)
    s.push(new THREE.SphereGeometry(.7, 20, 12).scale(1, .8, 1).translate(0, 8.2, 2.1), new THREE.SphereGeometry(.7, 20, 12).scale(1, .8, 1).translate(0, 8.2, -2.1)); for (const g of s) L.push(g.translate(0, 0, -CROWN.R).rotateY(-a)); }
  M(merge(L), brass, 'crown gear', crown);
  // the pinion, on the spine
  const PL = [flatGear(CROWN.PINION, RP * .80, 1.7), ext(annulus(3.3, 5.2), 3.6, .2, 0, 48).rotateX(-Math.PI / 2)]; for (let i = 0; i < 8; i++) PL.push(ext(quadShape([[-.75, 4.8], [.75, 4.8], [.55, RP * .82], [-.55, RP * .82]]), 1.2, .16).rotateX(-Math.PI / 2).rotateY(i / 8 * TAU));
  const pinion = M(merge(PL), brass, 'crown pinion'); pinion.position.set(PIN[0], CROWN.Y, PIN[1]);
  const psi = Math.atan2(-(PIN[1] - CROWN.z), PIN[0] - CROWN.x), PH = Math.PI + psi + (Math.PI - (psi * CROWN.TEETH)) / -CROWN.PINION;      // (the line of centres, in the gears' own xy; a tooth of the crown there meets a gap of the pinion)

  // the racks and the wheels that let them down
  const rg = [new THREE.BoxGeometry(.9, LEN, .9).translate(0, LEN / 2, 0)], pitch = TAU * RK / 14; for (let y = pitch; y < LEN - .5; y += pitch) rg.push(new THREE.CylinderGeometry(.30, .46, .5, 4, 1).rotateY(Math.PI / 4).scale(1.1, 1, .9).rotateX(Math.PI / 2).translate(0, y, .62));
  rg.push(new THREE.SphereGeometry(1.0, 24, 16).translate(0, LEN + .8, 0), new THREE.ConeGeometry(.5, 2.4, 16).translate(0, LEN + 2.6, 0), new THREE.CylinderGeometry(1.2, .8, .8, 24).translate(0, LEN, 0));
  const racks = none(new THREE.InstancedMesh(merge(rg), brass, NW)); racks.name = 'racks'; group.add(racks);
  const sg = []; for (let i = 0; i < 14; i++) sg.push(new THREE.BoxGeometry(1.5, .5, .46).translate(0, RK + .12, 0).rotateX(i / 14 * TAU)); sg.push(new THREE.CylinderGeometry(RK, RK, 1.5, 36).rotateZ(Math.PI / 2)); const spur = none(new THREE.InstancedMesh(merge(sg), blue, NW)); spur.name = 'rack wheels'; group.add(spur);

  // the marbles' fittings: a cap with six claws, a belt below its waist, a drop at the foot
  const B = CROWN.BALL, cg = [new THREE.LatheGeometry([[0, B + 1.9], [.7, B + 1.9], [.8, B + 1.5], [1.9, B + 1.2], [2.2, B + .7], [3.4, B - .02], [3.7, B - .60], [3.5, B - .66], [0, B - .2]].map(([x, y]) => new THREE.Vector2(x, y)), 48)];
  for (let i = 0; i < 6; i++){ const a = i / 6 * TAU, pts = Array.from({ length: 9 }, (_, j) => { const q = .32 + j / 8 * .52, r = B + .10 + .10 * Math.sin(j / 8 * Math.PI) + (j === 8 ? .3 : 0); return new THREE.Vector3(Math.cos(a) * Math.sin(q) * r, Math.cos(q) * r, Math.sin(a) * Math.sin(q) * r); }); cg.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, .17, 8), new THREE.SphereGeometry(.34, 14, 10).translate(pts[8].x, pts[8].y, pts[8].z)); }
  const BY = -B * .60, BR = Math.sqrt((B + .1) ** 2 - BY * BY); cg.push(new THREE.TorusGeometry(BR, .15, 8, 128).rotateX(Math.PI / 2).translate(0, BY, 0), new THREE.LatheGeometry([[0, -B - 2.9], [.12, -B - 2.6], [.5, -B - 1.7], [.3, -B - 1.2], [.75, -B - .7], [1.7, -B - .25], [1.9, -B + .18], [0, -B + .1]].map(([x, y]) => new THREE.Vector2(x, y)), 36));
  for (let i = 0; i < 60; i++){ const a = i / 60 * TAU; cg.push(new THREE.BoxGeometry(.10, i % 5 ? .34 : .7, .16).translate(0, BY, BR + .10).rotateY(a)); }      // (its belt is divided like a dial: sixty minutes)
  const caps = none(new THREE.InstancedMesh(merge(cg), brass, NW)); caps.name = 'marble fittings'; group.add(caps);

  // the glass itself
  const gu = { ...U, uWake: { value: new Float32Array(NW) }, uHeat: { value: new Float32Array(NW) }, uCol: { value: Array.from({ length: NW }, () => new THREE.Vector3(1, 1, 1)) } };
  const VERT = `varying vec3 vW, vN, vL; varying float vK; void main(){ vK = float(gl_InstanceID); vL = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
  const glassMat = back => new THREE.ShaderMaterial({ uniforms: gu, transparent: true, depthWrite: !back, side: back ? THREE.BackSide : THREE.FrontSide, fog: false, vertexShader: VERT,
    fragmentShader: `varying vec3 vW, vN, vL; varying float vK; ${NOISE} ${GLSL} uniform float uWake[${NW}], uHeat[${NW}]; uniform vec3 uCol[${NW}];
      void main(){ int k = int(vK + .5); float wk = uWake[k], ht = uHeat[k]; vec3 V = normalize(vW - cameraPosition), N = normalize(vN)${back ? ' * -1.' : ''}; float nv = clamp(-dot(N, V), 0., 1.), fr = .03 + .97 * pow(1. - nv, ${back ? '3.' : '4.2'}); vec3 R = reflect(V, N); R.y = R.y < 0. ? -R.y * .5 : R.y; vec3 sky = ctSky(normalize(R)); float sun = ctLight(vW + N * .3);
        ${back ? `// the far wall of the glass: the sun gathered on it, and the sky bent round the edge
        float thru = pow(max(dot(-N, -uSun), 0.), 40.), wide = pow(max(dot(-N, -uSun), 0.), 7.); vec3 c = sky * fr * .55 + uSunC * sun * (thru * .10 + wide * .006) + uCol[k] * ht * .06; float a = clamp(fr * .5 + thru * .2 + .02, 0., 1.) * wk; gl_FragColor = vec4(min(c, vec3(2.4)) * wk, a); }`
        : `vec3 H = normalize(uSun - V); float hl = max(dot(N, H), 0.), sp = pow(hl, 900.) * 9. + pow(hl, 60.) * .10; float edge = smoothstep(.34, .0, nv);
        // asleep: a pearl, lit through from behind like the dial's glass
        float n = n2(vL.xy * .5 + vL.z * .3) * .6 + n2(vL.yz * 1.1 + 4.) * .4, back = pow(max(dot(V, uSun), 0.), 3.), side = clamp(dot(N, uSun) * .5 + .5, 0., 1.);
        vec3 pearl = (sky * .22 + (uHor * .5 + uMid * .5) * (.36 + .34 * n)) * (.62 + .5 * N.y * .5 + .2) + uSunC * uDisc * (.030 * back + .030 * side * side * sun + .008) + (.5 + .5 * cos(6.283 * (vec3(0., .33, .67) + nv * 1.3 + n * .35))) * uMid * .16;
        vec3 clear = min(sky, vec3(1.1)) * fr * .85 + uCol[k] * edge * (.05 + .16 * ht) + uSunC * uDisc * edge * .006; float ca = clamp(fr * .72 + edge * .10, 0., 1.);
        vec2 q = vec2(atan(vL.x, vL.z), vL.y); float front = smoothstep(wk * 1.35 - .25, wk * 1.35 - .05, (vL.y / ${B.toFixed(1)} * .5 + .5) + .12 * (n - .5));      // it clears from the foot upward
        vec3 c = mix(clear, pearl, front) + uSunC * uDisc * sp * (.35 + .65 * sun); float a = mix(ca, .97, front); a = clamp(a + sp * .4, 0., 1.);
        c += uCol[k] * smoothstep(.12, .0, abs(front - .5)) * step(.01, wk) * step(wk, .99) * .5; gl_FragColor = vec4(min(c, vec3(3.)) * a, a); }`}`,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const ball = new THREE.SphereGeometry(B, 64, 48), g0 = none(new THREE.InstancedMesh(ball, glassMat(true), NW)), g1 = none(new THREE.InstancedMesh(ball, glassMat(false), NW)); g0.renderOrder = -1; g1.renderOrder = 5; g0.name = 'marbles, far wall'; g1.name = 'marbles'; group.add(g0, g1);

  // the light each marble throws: the sun through it, a coloured lens on the floor
  const pm = new THREE.ShaderMaterial({ uniforms: gu, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 vU; varying vec3 vW; varying float vK, vI; void main(){ vU = position.xy; vK = float(gl_InstanceID); vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; vI = 1.; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 vU; varying vec3 vW; varying float vK, vI; ${NOISE} ${GLSL} uniform float uWake[${NW}], uHeat[${NW}]; uniform vec3 uCol[${NW}]; void main(){ int k = int(vK + .5); float r = length(vU); if (r > 1. || length(vW.xz - vec2(0., 4.)) > 57.) discard; float a = atan(vU.y, vU.x), c = .30 * smoothstep(1., .82, r) + .55 * smoothstep(.10, .0, abs(r - .84 - .03 * sin(a * 5. + uT * .3))) + .9 * exp(-r * r * 9.) + .35 * smoothstep(.06, .0, abs(r - .45 - .10 * sin(a * 3. - uT * .22))); gl_FragColor = vec4(uCol[k] * uCol[k] * uSunC * uDisc * c * uWake[k] * (.20 + .16 * uHeat[k]) * smoothstep(57., 50., length(vW.xz - vec2(0., 4.))), 1.); }` });
  const pools = none(new THREE.InstancedMesh(new THREE.CircleGeometry(1, 40), pm, NW)); pools.name = 'lens light'; pools.renderOrder = 2; group.add(pools);
  COL.forEach((c, k) => gu.uCol.value[k].set(...c));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), e = new THREE.Euler(), o = [0, 0, 0, 0];
  return { group, gu, brass,
    update(S, t){
      const a = S.turn(t); crown.rotation.y = -a; pinion.rotation.y = PH + a * CROWN.TEETH / CROWN.PINION;
      for (let k = 0; k < NW; k++){ S.place(k, t, o); q.setFromAxisAngle(up, o[3]); m.compose(p.set(o[0], o[1], o[2]), q, one); caps.setMatrixAt(k, m); g0.setMatrixAt(k, m); g1.setMatrixAt(k, m); m.compose(p.set(o[0], o[1] + CAP, o[2]), q, one); racks.setMatrixAt(k, m);
        const r = CROWN.R - RK - .9, s = Math.sin(-o[3]), c = Math.cos(-o[3]); e.set((o[1] - CROWN.PARK) / RK, o[3], 0, 'YXZ'); q.setFromEuler(e); m.compose(p.set(CROWN.x + s * r, CROWN.Y + 3, CROWN.z - c * r), q, one); spur.setMatrixAt(k, m); { const S2 = U.uSun.value, e = Math.max(.12, S2.y), h = (o[1] + 5.40) / e, l = CROWN.BALL * .92; m.compose(p.set(o[0] - S2.x * h, -5.40, o[2] - S2.z * h), flat, sc.set(l, Math.min(30, l / e), 1)); pools.setMatrixAt(k, m); }
        gu.uWake.value[k] = S.wake(k, t); gu.uHeat.value[k] = S.heat(k, t); }
      for (const x of [caps, g0, g1, racks, spur, pools]) x.instanceMatrix.needsUpdate = true; } };
}

/** THE PETALS: the three walls that are not the great dial lie back on their hinges. Written over the walls' own instances */
export function makePetals(walls){
  const names = ['walls', 'dial iron', 'dial brass', 'minute hands', 'hour hands'], inst = names.map(n => walls.group.children.find(o => o.name === n)), opal = walls.group.children.filter(o => o.name === 'opal');
  const base = [0, 1, 2, 3].map(i => { const m = new THREE.Matrix4(); inst[0].getMatrixAt(i, m); return m; }), A = new THREE.Matrix4(), B = new THREE.Matrix4(), T0 = new THREE.Matrix4(), T1 = new THREE.Matrix4(), W = new THREE.Matrix4(), Z = new THREE.Matrix4().makeTranslation(0, 0, -.15);
  T1.makeTranslation(0, HINGE.DOWN, 0); T0.makeTranslation(0, -HINGE.DOWN, 0); let was = 0;
  return { set(angle, hand){ if (!angle && !was) return; was = angle; for (let i = 1; i < 4; i++){ A.copy(base[i]).multiply(T0).multiply(B.makeRotationX(-angle)).multiply(T1); for (const k of [0, 1, 2]) inst[k].setMatrixAt(i, A); for (const k of [3, 4]) inst[k].setMatrixAt(i, W.multiplyMatrices(A, B.makeRotationZ(-hand[k - 3])));
      const o = opal[i]; if (o){ W.multiplyMatrices(A, Z); W.decompose(o.position, o.quaternion, o.scale); } } for (const x of inst) x.instanceMatrix.needsUpdate = true; } };
}
export { RC, RP };
