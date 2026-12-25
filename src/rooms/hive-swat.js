import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './common.js';
import { HIVE } from './hive-score.js';
import { WAX } from './hive-wax.js';
/* ============================================================
   THE SWATTER. Somebody's fly swatter, brass with a red enamel head, twenty-five units long, on a carriage that rides up and down the spine after
   the bee. It creeps back, it swings, it lands flat on the comb exactly on the beat, and she is not there. Each blow
   leaves its print in the wax and a puff of crumbs.
   ============================================================ */
export function makeSwatter(air, envMap, dot){
  const { SPINE, ARM, HEAD, FACE } = HIVE, group = new THREE.Group(); group.name = 'swatter'; group.position.set(SPINE[0], 0, SPINE[1]);
  const brass = new THREE.MeshStandardMaterial({ color: 0xd9a24a, metalness: .92, roughness: .26, envMap, envMapIntensity: 1.35, emissive: 0x4a2606, emissiveIntensity: .5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a2116, metalness: .2, roughness: .5, envMap, envMapIntensity: .6 });
  const red = new THREE.MeshPhysicalMaterial({ color: 0xc21312, metalness: 0, roughness: .32, clearcoat: 1, clearcoatRoughness: .12, envMap, envMapIntensity: .9, emissive: 0x9a0a04, emissiveIntensity: .24 });   // (red enamel: the one red thing this big in an amber room)
  const P = [], D = [], E = [], up = new THREE.Vector3(0, 1, 0), z = FACE + .55;
  const rod = (a, b, r, L = P, n = 8) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); L.push(g.toNonIndexed()); };
  const V = k => [-ARM + HEAD * Math.cos(k * Math.PI / 3), HEAD * Math.sin(k * Math.PI / 3), z];
  for (let k = 0; k < 6; k++){ rod(V(k), V(k + 1), .34, E, 12); E.push(new THREE.SphereGeometry(.42, 12, 8).translate(...V(k)).toNonIndexed()); }
  // the mesh: comb again, in wire
  const p = 1.24, r = p / Math.sqrt(3), inside = (x, y) => Math.max(Math.abs(x) * .8660254 + Math.abs(y) * .5, Math.abs(y)) < HEAD * .866 - .12;
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++){ const cx = (i + (j & 1 ? .5 : 0)) * p, cy = j * p * .8660254; for (const k of [0, 1, 2]){ const a = (k * 60 + 30) * Math.PI / 180, b = a + Math.PI / 3, A = [cx + Math.cos(a) * r, cy + Math.sin(a) * r], B = [cx + Math.cos(b) * r, cy + Math.sin(b) * r]; if (inside(...A) && inside(...B)) rod([-ARM + A[0], A[1], z], [-ARM + B[0], B[1], z], .12, E, 5); } }
  // the handle: two wires twisted together, a leather grip, a hinge block, a coil spring
  class Twist extends THREE.Curve { constructor(f){ super(); this.f = f; } getPoint(t, o = new THREE.Vector3()){ const x = -ARM + HEAD - .1 + t * (ARM - HEAD - 6.2), a = t * 34 + this.f, q = .24 * Math.min(1, t * 6, (1 - t) * 6 + .3); return o.set(x, Math.cos(a) * q, z + Math.sin(a) * q); } }
  for (const f of [0, Math.PI]) P.push(new THREE.TubeGeometry(new Twist(f), 220, .17, 7).toNonIndexed());
  D.push(new THREE.CylinderGeometry(.5, .42, 4.4, 14).rotateZ(Math.PI / 2).translate(-8.6, 0, z).toNonIndexed());
  // the carriage: a split collar with rollers, open on the side of the comb
  const lp = [[5.7, -1.4], [6.5, -1.4], [6.8, -1], [6.8, 1], [6.5, 1.4], [5.7, 1.4], [5.7, -1.4]].map(([a, b]) => new THREE.Vector2(a, b)); P.push(new THREE.LatheGeometry(lp, 64).toNonIndexed());
  for (let k = 0; k < 6; k++){ const a = k * Math.PI / 3 + .5; D.push(new THREE.CylinderGeometry(1.05, 1.05, .8, 18).rotateX(Math.PI / 2).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * 4.8, 1.6, Math.sin(a) * 4.8).toNonIndexed()); }
  P.push(new THREE.BoxGeometry(3.4, 1.7, 1.7).translate(-6.4, 0, z).toNonIndexed());
  const strip = g => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; };
  const arm = new THREE.Group(), a1 = new THREE.Mesh(mergeGeometries(P.map(strip)), brass), a2 = new THREE.Mesh(mergeGeometries(D.map(strip)), dark), a3 = new THREE.Mesh(mergeGeometries(E.map(strip)), red); a1.userData.boxes = a2.userData.boxes = a3.userData.boxes = []; arm.add(a1, a2, a3); group.add(arm);

  // crumbs of wax (a closed form of the seconds since the blow)
  const R = rng(9), N = 260, a = [], q = []; for (let i = 0; i < N; i++){ const t = R() * 6.283, rim = i % 5 < 3, s = rim ? HEAD * (.93 + .1 * R()) : Math.round(Math.sqrt(R()) * 7) / 7 * HEAD * .85, big = i % 13 === 0; q.push(Math.cos(t) * s, Math.sin(t) * s, 0);   // (from under the rim, and through the holes)
    a.push(Math.cos(t) * (rim ? 11 : 4) * (.5 + R()) + (R() - .5) * 3, Math.sin(t) * (rim ? 7 : 2) * (.5 + R()) + 2 + 5 * R(), big ? 3 + 4 * R() : 4 + R() * 13, big ? .8 + .7 * R() : .16 + .4 * R() * R()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(a, 4));
  const m = new THREE.ShaderMaterial({ uniforms: { ...air, uMap: { value: dot }, uPx: { value: 360 }, uAge: { value: 99 }, uAt: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aV; uniform vec3 uAt; uniform float uAge, uPx; varying float vA, vS; void main(){ float k = (1. - exp(-uAge * 1.2)) / 1.2; vec3 p = uAt + position + aV.xyz * k - vec3(0., 7.25 * uAge * uAge, 0.); float fl = step(p.y, ${(HIVE.FLOOR + .1).toFixed(2)}); p.y = max(p.y, ${(HIVE.FLOOR + .1).toFixed(2)}); vS = aV.w;   // (the world's own gravity, a little drag, and they stay where they land)
      vA = 1. - smoothstep(2.4, 3.4, uAge); float tumble = .72 + .28 * sin(uAge * (9. + 40. * fract(aV.x * 7.1)) + aV.y * 9.) * (1. - fl); vec4 mv = viewMatrix * vec4(p, 1.); gl_PointSize = vA > 0. ? aV.w * tumble * projectionMatrix[1][1] * uPx / -mv.z : 0.; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: WAX + `uniform sampler2D uMap; varying float vA, vS; void main(){ vec2 c = abs(gl_PointCoord * 2. - 1.); float a = mix(texture2D(uMap, gl_PointCoord).a, smoothstep(.95, .75, max(c.x * .866 + c.y * .5, c.y)), step(.62, vS)); gl_FragColor = vec4(grade(vec3(1., .74, .42) * (.35 + .6 * uSun)), min(1., a * 2.) * vA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const crumbs = new THREE.Points(g, m); crumbs.frustumCulled = false; const s = [0, 0, 0];
  return { group, crumbs, crumbM: m, update(t, G, print, printY){ G.swat(t, s); group.position.y = s[1]; arm.rotation.y = s[0]; const tau = G.tauOf(t); m.uniforms.uAge.value = 99; print.set(0, 0, 0);
      G.swats.forEach((w, i) => { const d = tau - w.t; if (d >= 0){ const g = Math.min(1, Math.max(0, (G.P - .05 - tau) / .6)); print.setComponent(i, g * g * (3 - 2 * g));   // (healed by the next lap)
        if (d < 4){ m.uniforms.uAge.value = d; m.uniforms.uAt.value.set(SPINE[0] - ARM, w.y, SPINE[1] + FACE + .4); } } printY.setComponent(i, w.y); }); } };
}
