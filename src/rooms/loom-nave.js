import * as THREE from 'three';
import { rng, trs } from './common.js';
import { CLOTH } from './loom-score.js';
import { COMMON, PATH, S_MAX, pathAt, sunlit, FLOOR_Y } from './loom-light.js';
import { SKY } from './loom-sky.js';
import { BAY } from './loom-cloth.js';
import { merge, rbox, beam } from './loom-frame.js';
/* ============================================================
   THE MILL: a cathedral whose vault was never built. Piers of colossal spools down both sides, bent ash ribs
   meeting over nothing, skeins hung to dry in the aisles, a pale stone floor worn to a shine. The music roofs it.
   ============================================================ */
const F = FLOOR_Y, TAU = Math.PI * 2;
export const NAVE = { X: 50, SPRING: 66, APEX: 107, BAYS: 10, Z0: -38, X1: 84, BACK: -84, FRONT: 236 };
export const pierZ = k => NAVE.Z0 + BAY * k;
const MAX_BOX = 20;

/* a rounded bar swept along a curve: `up` keeps its height in the plane of the arch */
function sweep(pts, w, h, side){
  const n = pts.length, prof = []; const c = Math.min(w, h) * .22; for (const [x, y, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (const q of [0, 1]){ const k = (a + q) % 2; prof.push([x * (w / 2 - (k ? c : 0)), y * (h / 2 - (k ? 0 : c))]); }
  const p = [], nn = [], ix = [], m = prof.length, T = new THREE.Vector3(), U = new THREE.Vector3(), S = new THREE.Vector3(...side), v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < n; i++){ T.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); U.crossVectors(S, T).normalize(); const S2 = v.crossVectors(T, U).clone();
    for (let j = 0; j < m; j++){ const a = prof[j], b = prof[(j + 1) % m], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny); q.copy(S2).multiplyScalar(nx / l).addScaledVector(U, ny / l); for (const e of [a, b]){ p.push(pts[i].x + S2.x * e[0] + U.x * e[1], pts[i].y + S2.y * e[0] + U.y * e[1], pts[i].z + S2.z * e[0] + U.z * e[1]); nn.push(q.x, q.y, q.z); } } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++){ const a = (i * m + j) * 2, b = a + m * 2; ix.push(a, a + 1, b, a + 1, b + 1, b, a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); return g;
}
/* half an arch: from a pier's head to the ridge */
const half = (s, z0, z1, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; return new THREE.Vector3(s * (NAVE.X * a + 45 * b), NAVE.SPRING * a + 97 * b + NAVE.APEX * c, z0 + (z1 - z0) * t); });

export function makeNave(light, { envMap } = {}){
  const group = new THREE.Group(); group.name = 'nave'; const R = rng(1703);
  const std = o => new THREE.MeshStandardMaterial({ envMap, envMapIntensity: .5, ...o }), dye = { value: new THREE.Vector4() };
  const ash = sunlit(std({ color: 0xb48a58, roughness: .7, side: THREE.DoubleSide }), light, { detail: 'wood', up: 0, wave: 1 }), oak = sunlit(std({ color: 0x9c7046, roughness: .72 }), light, { detail: 'wood' }), stone = sunlit(std({ color: 0xc9bca4, roughness: .9 }), light, { detail: 'stone' }), iron = sunlit(std({ color: 0x3a3530, roughness: .5, metalness: .7 }), light, { detail: 'metal' }),
    brass = sunlit(std({ color: 0xd2994a, roughness: .3, metalness: .85, envMapIntensity: 1.2, emissive: 0x2a1804 }), light, { detail: 'metal' }), yarn = sunlit(std({ color: 0xffffff, roughness: .95, envMapIntensity: .15 }), light, { detail: 'thread', back: .35, dye });
  const add = (g, m, n, boxes) => { const o = new THREE.Mesh(g, m); o.name = n; if (boxes) o.userData.boxes = boxes; group.add(o); return o; };

  /* the piers: seven spools high, on a stone drum */
  const SH = (NAVE.SPRING - F - 2.4) / 7, lathe = (pts, n) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), fl = 1.0;
  const woundG = lathe([[3.5, fl - .1], [4.35, fl], [4.55, fl + .8], [4.62, SH / 2], [4.55, SH - fl - .8], [4.35, SH - fl], [3.5, SH - fl + .1]], 22);
  const woodG = merge([0, SH - fl].map(y => [lathe([[4, 0], [5.15, 0], [5.4, .26], [5.4, fl - .26], [5.15, fl], [4, fl]], 22), trs(0, y, 0)]));
  const at = [], tint = [], voice = [], c = new THREE.Color(); const LINEN = ['#b8a27c', '#8f7852', '#d2c3a2', '#6f5a3e', '#a88f68'];
  const piers = []; for (let k = 0; k <= NAVE.BAYS; k++) for (const s of [-1, 1]) piers.push([s * NAVE.X, pierZ(k), s, k]); for (const s of [-1, 1]) piers.push([s * NAVE.X, pierZ(-1), s, -1]);
  // each voice has its own pier (its dye climbs it as the voice comes in), and a spool here and there down the nave
  for (const [x, z, s, k] of piers) for (let i = 0; i < 7; i++){ at.push(trs(x, F + 2.4 + i * SH, z, 0, R() * TAU, 0)); c.set(LINEN[Math.floor(R() * 5)]).multiplyScalar(.86 + .2 * R()); tint.push(c.clone());
    const own = k === 0 ? (s < 0 ? 0 : 3) : k === 1 ? (s < 0 ? 1 : 2) : -1; voice.push(own >= 0 ? (i === 1 || i === 4 ? own : -1) : (R() < .11 ? (s < 0 ? (R() < .5 ? 0 : 1) : (R() < .5 ? 2 : 3)) : -1)); }
  const inst = (g, m, mats, cols, v, name) => { const o = new THREE.InstancedMesh(g, m, mats.length); mats.forEach((q, i) => { o.setMatrixAt(i, q); if (cols) o.setColorAt(i, cols[i]); }); if (v) g.setAttribute('aV', new THREE.InstancedBufferAttribute(Float32Array.from(v), 1)); o.computeBoundingSphere(); o.name = name; group.add(o); return o; };
  const pBox = piers.map(([x, z]) => [x - 5.4, x + 5.4, F, NAVE.SPRING, z - 5.4, z + 5.4]);
  const spools = inst(woundG, yarn, at, tint, voice, 'spools'); spools.userData.boxes = pBox; inst(woodG, oak, at, null, null, 'flanges').userData.boxes = [];
  const drums = [], caps = []; for (const [x, z] of piers){ drums.push([lathe([[0, 0], [6.6, 0], [6.6, .8], [6.2, 1.1], [6.2, 1.9], [5.8, 2.4], [0, 2.4]], 40), trs(x, F, z)]); caps.push([lathe([[0, 0], [5.6, 0], [6, .5], [6, 1.4], [5.2, 2], [0, 2]], 32), trs(x, NAVE.SPRING, z)]); }
  add(merge(drums), stone, 'pier drums', []); add(merge(caps), iron, 'pier shoes', []);

  /* the ribs: a pointed arch over every pier, two crossing in every bay, a ridge of short pieces with gaps in it */
  const ribs = [], shoes = []; for (let k = 0; k <= NAVE.BAYS; k++) for (const s of [-1, 1]){ ribs.push([sweep(half(s, pierZ(k), pierZ(k)), 1.7, 2.6, [0, 0, 1]), null]); if (k < NAVE.BAYS){ const m = pierZ(k) + BAY / 2; for (const z of [pierZ(k), pierZ(k + 1)]) ribs.push([sweep(half(s, z, m), .95, 1.5, [0, 0, 1]), null]); } }
  for (let k = 0; k < NAVE.BAYS; k++) ribs.push([rbox(1.1, 1.3, BAY - 1.4, .16), trs(0, NAVE.APEX + .2, pierZ(k) + BAY / 2)]);
  for (let k = 0; k <= NAVE.BAYS; k++) shoes.push([rbox(3, 3.4, 2.6, .3), trs(0, NAVE.APEX, pierZ(k))]);
  add(merge(ribs), ash, 'ribs', []);
  // the two brass rails the cloth's rod runs on: up the towers, over the shoulder, down the nave
  const q = [0, 0, 0], rail = s => sweep(Array.from({ length: 150 }, (_, i) => { pathAt(S_MAX * i / 149, q); return new THREE.Vector3(s * (CLOTH.HALF + 2.1), q[1], q[0]); }), .42, .6, [1, 0, 0]);
  add(merge([[rail(-1), null], [rail(1), null]]), brass, 'cloth rails', []);
  for (let k = 0; k <= NAVE.BAYS; k++) for (const s of [-1, 1]) if (pierZ(k) > PATH.ZC - 4) shoes.push(beam([s * (CLOTH.HALF + 2.1), PATH.YC + PATH.RC - .3, pierZ(k)], [s * (CLOTH.HALF + 1.4), PATH.YC + PATH.RC + 3, pierZ(k)], .5, .7, .08));
  add(merge(shoes), iron, 'rib shoes', []);

  /* skeins hung to dry between the piers */
  const strand = o => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => { const u = i / 14, a = u * TAU * 1.6 + o, r = .42 * Math.sin(Math.PI * Math.min(1, u * 1.15 + .04)) ** .6; return new THREE.Vector3(Math.cos(a) * r, -8.6 * u, Math.sin(a) * r); })), 12, .42, 4);
  const skG = merge([[strand(0), null], [strand(TAU / 3), null], [strand(2 * TAU / 3), null]]), sm = [], sc = [], sv = [], poles = [];
  for (let k = -1; k < NAVE.BAYS; k++) for (const s of [-1, 1]) for (const [y, x] of [[37, 0], [52, 3.4]]){ const zc = pierZ(k) + BAY / 2, X = s * (NAVE.X + x); poles.push([new THREE.CylinderGeometry(.22, .22, BAY - 8, 10).rotateX(Math.PI / 2), trs(X, y, zc)]);
    const own = k === -1 ? (s < 0 ? 0 : 3) : k === 0 ? (s < 0 ? 0 : 3) : k === 1 ? (s < 0 ? 1 : 2) : -1; for (let i = 0; i < 8; i++){ const l = .8 + .45 * R(); sm.push(trs(X, y, zc - 7.6 + i * 2.17, 0, R() * TAU, 0, 1.15, l, 1.15)); c.set(LINEN[Math.floor(R() * 5)]).multiplyScalar(.9 + .16 * R()); sc.push(c.clone()); sv.push(own >= 0 && y < 40 ? own : R() < .12 ? Math.floor(R() * 4) : -1); } }
  inst(skG, yarn, sm, sc, sv, 'skeins').userData.boxes = []; add(merge(poles), oak, 'drying poles', []);

  /* how big it is: a stair and a gallery round one pier, stools, baskets, a door-high rack of ordinary shuttles */
  const st = [], rl = []; { const [x, z] = [-NAVE.X, pierZ(2)], r0 = 6.9; for (let i = 0; i < 132; i++){ const a = i / 40 * TAU, y = F + .3 + i * .28; st.push([new THREE.BoxGeometry(2.4, .12, .62), new THREE.Matrix4().multiplyMatrices(trs(x, y, z, 0, -a, 0), trs(r0, 0, 0))]); if (i % 3 === 0) rl.push([new THREE.CylinderGeometry(.035, .035, 1.5, 5), new THREE.Matrix4().multiplyMatrices(trs(x, y + .75, z, 0, -a, 0), trs(r0 + 1.15, 0, 0))]); }
    const pts = Array.from({ length: 133 }, (_, i) => { const a = i / 40 * TAU; return new THREE.Vector3(x + Math.cos(a) * (r0 + 1.15), F + 1.85 + i * .28, z + Math.sin(a) * (r0 + 1.15)); }); rl.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, .06, 6), null]); }
  for (const [x, z] of [[-43.5, 16], [-43.2, 18.4], [-43.7, 20.6], [43.4, 17], [43.8, 19.3], [43.3, 44], [-43.4, 46], [43.6, 70]]){ st.push([new THREE.CylinderGeometry(.62, .6, .16, 20), trs(x, F + 1.25, z)]); for (let i = 0; i < 3; i++){ const a = i / 3 * TAU; st.push(beam([x + Math.cos(a) * .34, F + 1.2, z + Math.sin(a) * .34], [x + Math.cos(a) * .62, F, z + Math.sin(a) * .62], .11)); } }
  for (const [x, z] of [[-42.8, 24], [43, 23.6], [-43, 50]]) st.push([lathe([[0, 0], [1.05, 0], [1.4, .9], [1.55, 1.6], [1.4, 1.62], [1.2, .9], [.9, .2], [0, .2]], 24), trs(x, F, z)]);
  add(merge(st), oak, 'stairs and stools', []); add(merge(rl), iron, 'handrail', []);

  /* doves on the ribs */
  const dv = merge([[new THREE.SphereGeometry(.42, 14, 10).scale(1, .8, 1.7), null], [new THREE.SphereGeometry(.24, 12, 8), trs(0, .42, .62)], [new THREE.ConeGeometry(.3, 1, 10).rotateX(-Math.PI / 2).scale(1, .35, 1), trs(0, .05, -1)], [new THREE.ConeGeometry(.06, .2, 6).rotateX(Math.PI / 2), trs(0, .4, .92)]]), dm = [], P3 = half(-1, pierZ(1), pierZ(1)), P4 = half(1, pierZ(2), pierZ(2));
  for (const [P, i, r] of [[P3, 7, .4], [P3, 8, 2.8], [P3, 9, .2], [P3, 12, 1.2], [P4, 6, -.5], [P4, 7, .6], [P4, 10, 3]]) dm.push(trs(P[i].x, P[i].y + 2.0, P[i].z, 0, r, 0, 1.5, 1.5, 1.5)); inst(dv, stone, dm, null, null, 'doves').userData.boxes = [];

  /* the floor */
  const fu = { uBox0: { value: Array.from({ length: MAX_BOX }, () => new THREE.Vector4(0, 0, 0, 0)) }, uBox1: { value: Array.from({ length: MAX_BOX }, () => new THREE.Vector4(0, 0, 0, 0)) }, uTint: { value: Array.from({ length: MAX_BOX }, () => new THREE.Vector3()) }, uRug: { value: Array.from({ length: MAX_BOX }, () => new THREE.Vector4(0, 0, 0, 0)) }, uRugD: { value: Array.from({ length: MAX_BOX }, () => new THREE.Vector4(0, 0, 0, 0)) }, uRugC: { value: Array.from({ length: MAX_BOX }, () => new THREE.Vector3()) }, uNB: { value: 0 }, uIn: dye };
  const fm = new THREE.ShaderMaterial({ uniforms: { ...light.u, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...fu }, fog: true,
    vertexShader: `varying vec3 vP;
      #include <fog_pars_vertex>
      void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; vec4 mvPosition = viewMatrix * vec4(vP, 1.); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vP; uniform vec4 uBox0[${MAX_BOX}], uBox1[${MAX_BOX}], uIn; uniform vec3 uTint[${MAX_BOX}], uRugC[${MAX_BOX}]; uniform vec4 uRug[${MAX_BOX}], uRugD[${MAX_BOX}]; uniform int uNB;
      #include <fog_pars_fragment>
      ${COMMON} ${SKY}
      void main(){ vec3 p = vP, V = normalize(cameraPosition - p); vec2 q = p.xz; float ax = abs(q.x);
        // flags of pale limestone, laid in courses, worn hollow where people have walked
        float row = floor(q.y / 5.2), off = lh(vec2(row, 4.)) * 6., col = floor((q.x + off) / 7.4); vec2 cell = vec2(col, row), f2 = vec2(fract((q.x + off) / 7.4) * 7.4, fract(q.y / 5.2) * 5.2), e2 = min(f2, vec2(7.4, 5.2) - f2); float fw = max(fwidth(q.x), fwidth(q.y)), joint = 1. - smoothstep(.03, .07 + fw, min(e2.x, e2.y)); joint *= 1. - smoothstep(.15, .9, fw) * .75;
        float tone = lh(cell + 9.), grain = lf(q * .55 + tone * 30.), fine = (ln(q * 9.) - .5) * (1. - smoothstep(.04, .3, fw)); vec3 alb = mix(vec3(.42, .375, .31), vec3(.60, .55, .47), tone * .55 + grain * .5) * (.90 + .16 * fine); alb *= mix(.88, .42, joint);
        float wear = smoothstep(26., 6., ax) * .5 + .5 * lf(q * .11 + 5.);
        // bars of brass let into the stone, one for every bar's length of cloth; a rail down each side
        float br = 1. - smoothstep(.05, .09 + fw, abs(fract(q.y / 9.1 + .5) * 9.1 - 4.55)); br *= step(ax, 34.) * (1. - smoothstep(.2, 1., fw)); br = max(br, 1. - smoothstep(.12, .17 + fw, abs(ax - 34.6))); 
        // four runnels of dye, two down each aisle, filled as the voices come in
        float r1 = 1. - smoothstep(.55, .62 + fw, abs(ax - 37.2)), r2 = 1. - smoothstep(.55, .62 + fw, abs(ax - 39.6)), inner = q.x < 0. ? uIn.y : uIn.z, outer = q.x < 0. ? uIn.x : uIn.w; vec3 di = q.x < 0. ? uDye[1] : uDye[2], dO = q.x < 0. ? uDye[0] : uDye[3];
        float runs = smoothstep(0., 1., r1 * step(q.y, -38. + inner * 280.) + r2 * step(q.y, -38. + outer * 280.)); vec3 dy = r1 > .5 ? di : dO; alb = mix(alb, vec3(.16, .14, .12), max(r1, r2) * .8); br = max(br, max(smoothstep(.5, .56, abs(ax - 37.2)) * (1. - smoothstep(.72, .78 + fw, abs(ax - 37.2))), smoothstep(.5, .56, abs(ax - 39.6)) * (1. - smoothstep(.72, .78 + fw, abs(ax - 39.6))))) ;
        // under every machine a carpet of the mill's own weaving, in the dye of the voice it sings (uRug: where, uRugD: how big, which way, uRugC: the dye)
        float onRug = 0.; vec3 lamp = vec3(0.); for (int i = 0; i < ${MAX_BOX}; i++){ if (i >= uNB) break; vec4 g = uRugD[i]; if (g.x <= 0.) continue; vec2 o = q - uRug[i].xy, l = vec2(o.x * uRug[i].z - o.y * uRug[i].w, o.x * uRug[i].w + o.y * uRug[i].z), e = g.xy - abs(l); float m = min(e.x, e.y);
          float fringe = step(-.55, e.x) * step(e.x, 0.) * step(0., e.y) * (.35 + .65 * smoothstep(.35, .5, abs(fract(l.y * 2.6) - .5) + fw)), k = max(smoothstep(-fw, fw, m), fringe); if (k <= .01) continue; vec3 dye = uRugC[i];
          float weave = mix(1., .78 + .34 * lh(vec2(floor(l.x * 7.), floor(l.y * 7.) + float(i))) , 1. - smoothstep(.03, .14, fw)), stripe = smoothstep(.5 - fw, .5 + fw, abs(fract(l.x * .42) - .5) * 2.), border = smoothstep(.42 - fw, .42, m) * (1. - smoothstep(.60, .60 + fw, m)) + smoothstep(1.0 - fw, 1.0, m) * (1. - smoothstep(1.08, 1.08 + fw, m));
          vec3 cl = (dye * .62 + dye * dye * .35) * mix(.62, 1., stripe) * mix(.8, 1.1, step(m, .5)) * weave; cl = mix(cl, vec3(.80, .56, .22), clamp(border, 0., 1.)); cl = mix(cl, vec3(.62, .55, .42), step(m, 0.)); alb = mix(alb, cl, k); joint *= 1. - k; onRug = max(onRug, k); lamp += uTint[i] * k; }
        br *= 1. - onRug;
        // the machines' own shadows, thrown toward us (a box each, its edges as soft as it is deep), and what gathers under them
        float sh = 1., ao = 1.; vec3 near = vec3(0.); for (int i = 0; i < ${MAX_BOX}; i++){ if (i >= uNB) break; vec3 a = uBox0[i].xyz, b = uBox1[i].xyz; vec3 k0 = (a - p) / uSun, k1 = (b - p) / uSun, lo = min(k0, k1), hi = max(k0, k1); float tn = max(max(lo.x, lo.z), max(lo.y, 0.)), tf = min(min(hi.x, hi.z), hi.y); sh *= 1. - uBox0[i].w * smoothstep(0., 2.6, tf - tn);
          vec2 c = (a.xz + b.xz) * .5, hs = (b.xz - a.xz) * .5, d = max(abs(q - c) - hs, 0.); float dd = length(d); ao *= 1. - .45 * uBox1[i].w * exp(-dd * .9); near += uTint[i] * exp(-dd * .34); }
        for (int s = 0; s < 2; s++){ float x0 = s == 0 ? -${f(NAVE.X)} : ${f(NAVE.X)}; float pz = floor((q.y + 38.) / ${f(BAY)} + .5) * ${f(BAY)} - 38., dd = max(0., length(vec2(q.x - x0, q.y - pz)) - 6.6); ao *= 1. - .5 * exp(-dd * .55); }
        // the unbuilt vault's shadow: bars of the ribs, where the sun comes over the wall
        float rk = (100. - p.y) / uSun.y, rz = p.z + rk * uSun.z, rib = smoothstep(1.9, .8, abs(mod(rz + 38. + ${f(BAY / 2)}, ${f(BAY)}) - ${f(BAY / 2)})) * step(-34., rz) * step(rz, 217.); 
        vec3 L = sunAt(p, 1.6) * sh * (1. - .6 * rib) * uSun.y; vec3 amb = mix(vec3(.20, .215, .25), vec3(.30, .23, .17), .5) * (1. - .72 * uDusk) * (1. - .25 * uCloud) * hourly(vec3(1.)) + uSunC * .045; float cq = 1. - .82 * uCalm * smoothstep(-27., -33., p.z) * smoothstep(40., 26., ax); L *= cq; amb *= cq * (1. - .38 * clamp(uStain - 1., 0., 1.));
        vec3 c = alb * (L * 1.05 + amb * ao + near * .62) + lamp * alb * .5; c = mix(c, vec3(.62, .40, .16) * (L * .7 + amb * 1.2), br * .85);
        c += dy * runs * (.34 + .22 * sin(q.y * .9 + uTime * 5.) * lf(vec2(q.x * 3., q.y * .5 + uTime * 3.)));
        // polish: the stone gives back the cloth and the sky
        vec3 r = reflect(-V, normalize(vec3((lf(q * .7) - .5) * .05, 1., (lf(q * .7 + 40.) - .5) * .05))); float fr = .035 + .55 * pow(clamp(1. - V.y, 0., 1.), 4.); fr *= mix(.55, 1., wear) * (1. - joint * .8) * ao * (1. - .85 * onRug) * cq;
        vec2 h = trace(p, r); vec3 sky = skyBase(r) + vec3(1., .8, .5) * uSunC * .5 * pow(max(dot(r, uSun), 0.), 60.), re = sky; float on = isCloth(h.y) * step(abs(h.x), ${f(CLOTH.HALF)});
        if (h.y < 0.) re = mix(sky, uSunC * .42 + .05, .55 * step(abs(h.x), 30.)); if (on > .5){ float t = wovenAt(h.y); vec4 d = dyeOf(texture2D(uSA, scoreUV(h.x, t), 2.4)), m = texture2D(uSB, scoreUV(h.x, t), 2.); re = mix(mix(sky * .4, uSunC * .16, .5), d.rgb * uSunC * .75, d.a) + uGold * uSunC * m.r * (1. - d.a) * .4; }
        c += hourly(re) * fr * mix(.5, 1., sh);
        gl_FragColor = vec4(c, 1.);
        #include <fog_fragment>
      }` });
  add(new THREE.PlaneGeometry(2 * NAVE.X1, NAVE.FRONT - NAVE.BACK).rotateX(-Math.PI / 2).translate(0, F, (NAVE.FRONT + NAVE.BACK) / 2), fm, 'floor', []);
  // its edge: a low parapet, and the drop beyond it
  const par = []; for (const s of [-1, 1]) for (let z = NAVE.BACK; z < NAVE.FRONT; z += 13) par.push([new THREE.BoxGeometry(1.6, 2.2, 12.2), trs(s * (NAVE.X1 - .8), F + 1.1, z + 6.5)], [new THREE.BoxGeometry(2.4, 3, 1.6), trs(s * (NAVE.X1 - .8), F + 1.5, z)]);
  for (let x = -NAVE.X1; x < NAVE.X1; x += 14) par.push([new THREE.BoxGeometry(13.2, 2.2, 1.6), trs(x + 7, F + 1.1, NAVE.BACK + .8)], [new THREE.BoxGeometry(13.2, 2.2, 1.6), trs(x + 7, F + 1.1, NAVE.FRONT - .8)]);
  add(merge(par), stone, 'parapet', []);
  return { group, dye, floor: fu, MAX_BOX };
}
function f(v){ const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; }
