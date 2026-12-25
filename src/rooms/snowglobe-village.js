import * as THREE from 'three';
import { rng, trs, instanced } from './common.js';
import { foliageMat } from './snowglobe-tree.js';
/* ============================================================
   THE VILLAGE round the stage: gabled houses deep in snow, a church whose clock is counting down to
   midnight, street lamps, little pines. Every house belongs to a machine: its windows are dark until
   that machine first plays, then burn, and flare on its strikes (uP: one light level per slot).
   Everything stands outside the stage walls (RING inner edge), so no machine can ever be put in a house.
   ============================================================ */
export const RING = 56, MAX_LIT = 24;
const TAU = Math.PI * 2;
export const CHURCH = { x: -58, z: -43, yaw: .86 };

export function makeVillage(floor, edgeR, cx, cz){
  const group = new THREE.Group(); group.name = 'village';
  const R = rng(2412), B = { p: [], n: [], c: [] }, W = { p: [], s: [], uv: [] };
  const col = new THREE.Color(), SNOW = 0xe6f0ff;
  const face = (pts, hex, buf = B) => {                     // a convex planar polygon, counter-clockwise from outside
    const a = new THREE.Vector3(...pts[0]), n = new THREE.Vector3(...pts[1]).sub(a).cross(new THREE.Vector3(...pts[2]).sub(a)).normalize(); col.setHex(hex);
    for (let i = 1; i + 1 < pts.length; i++) for (const q of [pts[0], pts[i], pts[i + 1]]){ buf.p.push(...q); buf.n.push(n.x, n.y, n.z); buf.c.push(col.r, col.g, col.b); }
  };
  const frame = (x, z, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return (u, y, v) => [x + c * u + s * v, floor + y, z - s * u + c * v]; };
  const box = (f, u0, u1, y0, y1, v0, v1, hex, top = hex) => {
    const q = (a, b, c, d, h) => face([f(...a), f(...b), f(...c), f(...d)], h);
    q([u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1], hex); q([u1, y0, v0], [u0, y0, v0], [u0, y1, v0], [u1, y1, v0], hex);
    q([u1, y0, v1], [u1, y0, v0], [u1, y1, v0], [u1, y1, v1], hex); q([u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0], hex);
    q([u0, y1, v1], [u1, y1, v1], [u1, y1, v0], [u0, y1, v0], top); };
  const win = (f, u, y, v, w, h, side, slot, phase) => {    // a lit window: side 0 front (+v), 1 back, 2 +u, 3 −u
    const e = .06, P = side < 2 ? [[u - w, y - h], [u + w, y - h], [u + w, y + h], [u - w, y + h]].map(([a, b]) => f(side ? 2 * u - a : a, b, v + (side ? -e : e)))
      : [[v - w, y - h], [v + w, y - h], [v + w, y + h], [v - w, y + h]].map(([a, b]) => f(u + (side === 3 ? -e : e), b, side === 2 ? 2 * v - a : a));
    const U = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]){ W.p.push(...P[i]); W.uv.push(...U[i]); W.s.push(slot, phase); } };
  const gable = (f, hw, hd, y0, rise, over, wall, snow = .7) => {     // the ridge runs along v; the gable ends face ±v
    face([f(-hw, y0, hd), f(hw, y0, hd), f(0, y0 + rise, hd)], wall); face([f(hw, y0, -hd), f(-hw, y0, -hd), f(0, y0 + rise, -hd)], wall);
    const k = rise / hw, x1 = hw + over, y1 = y0 - over * k, D = hd + over, T = snow;
    for (const s of [-1, 1]){ const a = [s * x1, y1, D], b = [s * x1, y1, -D], c = [0, y0 + rise, -D], d = [0, y0 + rise, D], up = q => [q[0], q[1] + T, q[2]];
      const F = (...q) => face((s > 0 ? q : q.reverse()).map(z => f(...z)), SNOW);
      F(up(a), up(b), up(c), up(d)); F(a, b, up(b), up(a)); F(d, a, up(a), up(d)); F(b, c, up(c), up(b));
      face((s > 0 ? [d, c, b, a] : [a, b, c, d]).map(z => f(...z)), 0x3a2c2c); } };
  const WALL = [0xa8583f, 0xc48a4e, 0x7f4a58, 0x4f6f86, 0xb9a27c, 0x8c3d3a, 0x5d7a63];
  const houses = [];
  const spots = [];
  for (let ring = 0; ring < 2; ring++){ const n = ring ? 24 : 17; for (let i = 0; i < n; i++){
    const a = (i + (ring ? .5 : 0)) / n * TAU + .1 * (R() - .5), r = ring ? 84 + 5 * R() : 66 + 5 * R();
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    if (z < -28 && x > -38 && x < 48) continue;              // (the tree's clearing)
    if (Math.hypot(x - CHURCH.x, z - CHURCH.z) < 17) continue;
    if (z > 36 && Math.abs(x) < 17) continue;               // (the way in, at the front)
    spots.push([x, z, ring]); } }
  spots.forEach(([x, z, ring], i) => {
    const yaw = Math.atan2(cx - x, cz - z) + .35 * (R() - .5), f = frame(x, z, yaw), hw = 3 + 1.4 * R(), hd = 3.4 + 1.6 * R(), h = (4.2 + 2.6 * R()) * (z > 20 ? .8 : 1), rise = hw * (1 + .35 * R());
    const wall = WALL[Math.floor(R() * WALL.length)], slot = i % MAX_LIT;
    box(f, -hw, hw, -2, h, -hd, hd, wall); gable(f, hw, hd, h, rise, .7, wall);
    box(f, -.8, .8, 0, 2.3, hd, hd + .08, 0x3a2018);
    const cs = R() < .5 ? -1 : 1; box(f, cs * hw * .5 - .5, cs * hw * .5 + .5, h, h + rise + 1.1, -.6, .6, 0x5a3a34, SNOW);
    for (const [u, y] of [[-hw * .55, 1.7], [hw * .55, 1.7], ...(h > 4.6 ? [[-hw * .5, h - 1], [hw * .5, h - 1]] : []), [0, h + rise * .35]]) win(f, u, y, hd, .62, .78, 0, slot, R());
    for (const s of [2, 3]) for (const v of [-hd * .45, hd * .45]) win(f, s === 2 ? hw : -hw, h * .45, v, .6, .8, s, slot, R());
    houses.push({ x, z, slot, ring });
  });

  // the CHURCH: nave, tower, spire, bell louvres (slot 0 = the bells), and the clock
  { const f = frame(CHURCH.x, CHURCH.z, CHURCH.yaw), st = 0x8d8c98;
    box(f, -4.6, 4.6, -2, 9, -17, 0, st); gable(f, 4.6, 8.5, 9, 6.4, .7, st); // (gable centred on the frame: the nave's front half)
    { const g = frame(...(() => { const q = f(0, 0, -8.5); return [q[0], q[2]]; })(), CHURCH.yaw); gable(g, 4.6, 8.6, 9, 6.4, .7, st); }
    box(f, -3.6, 3.6, -2, 26, 0, 7.2, st, SNOW);
    for (const y of [9, 18.5, 26]) box(f, -3.9, 3.9, y, y + .5, -.3, 7.5, 0xa9a8b4, SNOW);
    const tip = f(0, 47, 3.6), c = [[-3.9, 7.5], [3.9, 7.5], [3.9, -.3], [-3.9, -.3]].map(([u, v]) => f(u, 26.5, v)); for (let i = 0; i < 4; i++) face([c[i], c[(i + 1) % 4], tip], 0xcfdcf2);
    box(f, -.09, .09, 46.6, 49.6, 3.5, 3.7, 0xe8c060); box(f, -.7, .7, 48.2, 48.4, 3.5, 3.7, 0xe8c060);
    for (const u of [-1.2, 1.2]) win(f, u, 14, 7.2, .5, 1.6, 0, 0, .3);
    for (const [s, u] of [[2, 3.6], [3, -3.6]]) for (const v of [2.4, 4.8]) win(f, u, 14, v, .5, 1.6, s, 0, .3);
    win(f, 0, 6.2, 7.2, 1.1, 1.5, 0, 0, .1); box(f, -1.3, 1.3, 0, 3.6, 7.2, 7.3, 0x3a2018);
    for (const s of [2, 3]) for (const v of [-3, -7, -11, -15]) win(f, s === 2 ? 4.6 : -4.6, 5, v, .7, 2.2, s, 0, .5);
  }
  const mk = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); return g; };
  const bg = mk(B); bg.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
  const walls = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0 })); walls.userData.boxes = [];
  group.add(walls);

  const wg = mk(W); wg.setAttribute('uv', new THREE.Float32BufferAttribute(W.uv, 2)); wg.setAttribute('aS', new THREE.Float32BufferAttribute(W.s, 2));
  const wm = new THREE.ShaderMaterial({ uniforms: { uP: { value: new Float32Array(MAX_LIT) }, uT: { value: 0 } },
    vertexShader: `attribute vec2 aS; uniform float uP[${MAX_LIT}]; uniform float uT; varying vec2 vUv; varying float vL;
      void main(){ vUv = uv; vL = uP[int(aS.x + .5)] * (.72 + .28 * fract(aS.y * 7.)) * (1. + .06 * sin(uT * 7. + aS.y * 30.)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vUv; varying float vL;
      void main(){ vec2 q = abs(fract(vUv * vec2(2., 2.)) - .5); float bar = smoothstep(.5, .43, q.x) * smoothstep(.5, .44, q.y);
        vec3 c = mix(vec3(.02, .03, .06), mix(vec3(1., .42, .10), vec3(1., .78, .42), clamp(vL * .6, 0., 1.)) * vL * 1.5, bar * min(1., vL * 4. + .25));
        gl_FragColor = vec4(c * (.7 + .3 * vUv.y), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const windows = new THREE.Mesh(wg, wm); windows.userData.boxes = []; group.add(windows);

  // the clock on the tower
  const cf = frame(CHURCH.x, CHURCH.z, CHURCH.yaw), cp = cf(0, 22.6, 7.34);
  const cm = new THREE.ShaderMaterial({ uniforms: { uHour: { value: .2 }, uL: { value: .5 } }, vertexShader: `varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uHour, uL; varying vec2 v; const float T = 6.2831853;
      float hand(vec2 p, float a, float L, float w){ vec2 d = vec2(sin(a), cos(a)); float s = clamp(dot(p, d), -.12, L); return smoothstep(w + .02, w, length(p - d * s)); }
      void main(){ float r = length(v); if (r > 1.) discard; float a = atan(v.x, v.y), k = fract(a / T * 12. + .5) - .5;
        float tick = smoothstep(.09, .06, abs(k)) * step(.74, r) * step(r, .9), rim = smoothstep(.93, .96, r);
        float h = max(tick, max(hand(v, -uHour * T, .74, .035), hand(v, -uHour * T / 12., .48, .055)));
        vec3 c = mix(vec3(1., .80, .48) * (1. - .35 * r) * uL * 1.25, vec3(.03, .02, .02), h); c = mix(c, vec3(.55, .38, .16) * (.4 + uL), rim); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const clock = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.2), cm); clock.position.set(...cp); clock.rotation.y = CHURCH.yaw; group.add(clock);

  // little pines, thick with snow
  { const gs = []; const p = [], n = [], c = [], dark = new THREE.Color(0x1c4a34), sn = new THREE.Color(0xe8f2ff), q = new THREE.Color();
    for (const [y, r, h] of [[.12, .34, .42], [.36, .27, .36], [.6, .18, .4]]){ const S = 9; for (let i = 0; i < S; i++){ const a = i / S * TAU, b = (i + 1) / S * TAU, j = 1 - .16 * (i % 2), jj = 1 - .16 * ((i + 1) % 2), m = (a + b) / 2;
      const A = [Math.cos(a) * r * j, y, Math.sin(a) * r * j], C = [Math.cos(b) * r * jj, y, Math.sin(b) * r * jj]; p.push(...C, ...A, 0, y + h, 0); for (let k = 0; k < 3; k++) n.push(Math.cos(m) * .8, .55, Math.sin(m) * .8);
      q.copy(dark).lerp(sn, i % 3 ? .35 : .1); c.push(q.r, q.g, q.b, q.r, q.g, q.b, sn.r, sn.g, sn.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const M = []; for (let i = 0; i < 900 && M.length < 230; i++){ const a = R() * TAU, r = RING + 2 + Math.sqrt(R()) * (edgeR - RING - 6), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (Math.hypot(x, z + 62) < 29 || Math.hypot(x - CHURCH.x, z - CHURCH.z) < 19 || (z > 30 && Math.abs(x) < 16) || houses.some(h => Math.hypot(h.x - x, h.z - z) < 7.6)) continue;
      const s = (z > 25 ? 5.5 : 8) + 7 * R() * (z > 25 ? .6 : 1); M.push(trs(x, floor - .3, z, 0, R() * 6, 0, s * .95, s, s * .95)); }
    const pm = foliageMat(); const pines = instanced(g, pm, M); group.add(pines); }

  // street lamps in a ring just outside the stage; their pools of light are painted into the snow (index)
  const lamps = []; for (let i = 0; i < 16; i++){ const a = (i + .5) / 16 * TAU, x = cx + Math.cos(a) * RING * .97, z = cz + Math.sin(a) * RING * .97; if ((z < -26 && Math.abs(x) < 34) || (z > 30 && Math.abs(x) < 14) || (Math.abs(x) < 39.5 && z > -35.5 && z < 43.5)) continue; lamps.push([x, z]); }
  const pole = new THREE.CylinderGeometry(.1, .17, 7, 8), hd = new THREE.CylinderGeometry(.55, .36, 1.2, 6), cap = new THREE.ConeGeometry(.85, .7, 6);
  const iron = new THREE.MeshStandardMaterial({ color: 0x1b2230, metalness: .6, roughness: .5 }), glassM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, .62) }), snowM = new THREE.MeshStandardMaterial({ color: SNOW, roughness: 1 });
  group.add(instanced(pole, iron, lamps.map(([x, z]) => trs(x, floor + 3.5, z))), instanced(hd, glassM, lamps.map(([x, z]) => trs(x, floor + 7.5, z))), instanced(cap, snowM, lamps.map(([x, z]) => trs(x, floor + 8.4, z))));

  return { group, houses, lamps, lit: wm.uniforms.uP.value, update(t, hour, l){ wm.uniforms.uT.value = t; cm.uniforms.uHour.value = hour; cm.uniforms.uL.value = l; } };
}
