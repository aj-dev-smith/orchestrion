import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './common.js';
import { SW, SWH, HIVE, OUT } from './hive-score.js';
import { WAX } from './hive-wax.js';
/* ============================================================
   THE SWARM and THE BUMBLEBEE.
   Every bee of the swarm flies the bumblebee's own path, a little late and a little to one side: when she stops dead the
   swarm piles into her, when she dashes it is pulled out like a string. Asleep, they sit on the comb. For the peak
   they play at being ONE bee, thirty-six units long, gold bands lit and black bands not, and the swatter bursts it.
   All of it happens in the vertex shader, from the path (a small float texture) and the time.
   ============================================================ */
export const SWARM = 1900;
const BODY = { black: 0, gold: 1, wing: 2, eye: 3, leg: 4 };

/** where bee i stands in the giant: { p: [x, y, z] in its frame (+z its nose), n, band, hinge (−1 / 1 for a wing; for the rest, under .5: how much bigger or
    smaller than the others this one is, .25 = the same) } */
export function giantForm(n = SWARM){
  const R = rng(404), out = [], G = 2.399963;
  const shell = (c, r, m, band, skip, size = .25) => { for (let i = 0; i < m; i++){ const y = 1 - 2 * (i + .5) / m, a = i * G, q = Math.sqrt(1 - y * y), v = [q * Math.cos(a), q * Math.sin(a), y], p = [c[0] + v[0] * r[0], c[1] + v[1] * r[1], c[2] + v[2] * r[2]]; if (skip?.(v, p)) continue; out.push({ p, n: v, band: band(v, p), hinge: size }); } };
  const K = n / 1900, near = (p, s) => Math.hypot((p[0] - s * 3.15) / 1.75, (p[1] - .9) / 2.9, (p[2] - 14.3) / 2.35) < .98;
  shell([0, 0, -9], [7.6, 7.2, 10.5], Math.round(560 * K), v => v[2] > .55 ? BODY.gold : v[2] > .12 ? BODY.black : v[2] > -.22 ? BODY.gold : v[2] > -.6 ? BODY.black : BODY.gold);   // abdomen
  shell([0, 1.4, 5.5], [6.6, 6.2, 6.4], Math.round(340 * K), v => v[2] > .25 ? BODY.gold : v[2] > -.45 ? BODY.black : BODY.gold);                                                // thorax
  shell([0, .2, 13.4], [4.0, 4.4, 3.6], Math.round(210 * K), () => BODY.black, (v, p) => v[2] < -.5 || near(p, -1) || near(p, 1), .20);                                               // head: a clean dark face, nobody in front of the eyes
  for (const s of [-1, 1]) shell([s * 3.15, .9, 14.3], [1.75, 2.9, 2.35], Math.round(120 * K), () => BODY.eye, v => v[0] * s < -.55, .16);                                              // eyes: two domes, packed close, that shine as one thing
  for (const s of [-1, 1]){
    for (const [L, W, z, a] of [[20, 7.2, 6.5, .30], [13.5, 5.2, 1.5, -.32]]) for (let i = 0, m = Math.round((L > 15 ? 124 : 68) * K); i < m; i++){ const edge = i % 5 < 2, u = edge ? .97 : Math.sqrt((i + .5) / m), th = edge ? i / m * 6.2832 : i * G, x = .5 + .5 * u * Math.cos(th), y = u * Math.sin(th) * Math.sin(Math.acos(Math.max(-1, Math.min(1, 2 * x - 1)))) ** .5 * .5; out.push({ p: [s * (2.6 + x * L), 7.2, z + y * W * 2 * .5 - x * L * a * .6], n: [0, 1, 0], band: BODY.wing, hinge: s }); }
    // legs and antennae: ropes of bees, three thick at the body and one at the tip
    const rope = (m, at, r0, r1, z0, z1) => { for (let i = 0; i < m; i++){ const t = (i + .5) / m, c = at(t), a = i * G * 1.7, r = r0 + (r1 - r0) * t; out.push({ p: [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a) * .4, c[2] + r * Math.sin(a)], n: [s * Math.cos(a) * .6 + s * .4, .3, Math.sin(a)], band: BODY.leg, hinge: z0 + (z1 - z0) * t }); } };
    for (const [z, k] of [[9, .5], [5.5, 0], [1.5, -.6]]) rope(Math.round(30 * K), t => [s * (3.4 + 5.6 * Math.sin(t * 2.3)), -3.2 - 8.2 * t ** 1.15, z + k * 7 * t], 1.05, .12, .34, .14);
    rope(Math.round(22 * K), t => [s * (1.3 + 4.2 * t), 3.8 + 4.8 * Math.sin(t * 2.0), 15.8 + 5.4 * t], .45, .12, .20, .22);
  }
  while (out.length < n){ const e = out[Math.floor(R() * out.length)]; out.push(e.band === BODY.eye || e.band === BODY.leg ? { ...e } : { ...e, p: e.p.map(v => v + (R() - .5) * 1.4) }); }
  // shuffled, so that whoever wakes first is spread all over it
  for (let i = out.length - 1; i > 0; i--){ const j = Math.floor(R() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out.slice(0, n);
}
/** how its head and tail are tipped: reared up, and a nod on every bar */
export const nodOf = (rear, beats) => -.06 - .42 * rear + .07 * Math.sin(beats * Math.PI);
export const BIG = 1.32;
/** a place in its frame → the world, as the shader puts it (g = [x, y, z, yaw, size, rear]) */
export function giantAt(p, g, beats = 0){ const a = nodOf(g[5], beats), cn = Math.cos(a), sn = Math.sin(a), k = BIG * g[4], x = p[0] * k, y = (p[1] * cn - p[2] * sn) * k, z = (p[1] * sn + p[2] * cn) * k, c = Math.cos(g[3]), s = Math.sin(g[3]); return [g[0] + x * c + z * s, g[1] + y, g[2] - x * s + z * c]; }

export function makeSwarm(air, seats, danger = []){
  const group = new THREE.Group(); group.name = 'swarm'; const R = rng(5), n = SWARM, F = giantForm(n), rnd = [], dir = [], seat = [], sn = [], form = [], fn = [];
  const nS = Math.floor(seats.length / 6), flagS = [], restS = []; for (let i = 0; i < nS; i++) { const x = seats[i * 6], y = seats[i * 6 + 1]; if (seats[i * 6 + 5] && seats[i * 6 + 4] > 0 && danger.some(([hx, hy, r]) => Math.hypot(x - hx, y - hy) < r)) continue; (seats[i * 6 + 5] ? flagS : restS).push(i); }   // (three misses: nobody sits where it will land)
  for (let i = 0; i < n; i++){ rnd.push(R(), R(), R(), R()); const y = 2 * R() - 1, a = R() * 6.2832, q = Math.sqrt(1 - y * y), k = .12 + 1.05 * R() ** .85; dir.push(q * Math.cos(a) * k, y * k, q * Math.sin(a) * k);
    const L = R() < .3 && flagS.length ? flagS : restS.length ? restS : flagS, o = (L[Math.floor(R() * L.length)] ?? 0) * 6; seat.push(seats[o] + (R() - .5) * 1.6, seats[o + 1] + (R() - .5) * 1.4, seats[o + 2] + (R() - .5) * .3); sn.push(seats[o + 3] || 0, 0, seats[o + 4] || 1); form.push(...F[i].p, F[i].hinge); fn.push(...F[i].n, F[i].band); }
  const data = new Float32Array(SW * SWH * 4), tex = new THREE.DataTexture(data, SW, SWH, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const u = { ...air, uPath: { value: tex }, uTau: { value: 0 }, uP: { value: 80 }, uG: { value: new THREE.Vector4(0, 46, -44, 0) }, uFlap: { value: 0 }, uNod: { value: 0 }, uBeat: { value: 0 }, uHit: { value: new THREE.Vector4(0, 0, 0, -1) }, uKick: { value: 0 }, uSize: { value: 1 }, uSpread: { value: 1 }, uClear: { value: new THREE.Vector4(0, 0, 0, 0) }, uLook: { value: new THREE.Vector3(0, .5, .8) }, uAmp: { value: 0 } };
  const VS = WAX + /* glsl */`
    attribute vec4 aRnd, aForm, aFN; attribute vec3 aDir, aSeat, aSN, aCol; attribute float aWing;
    uniform sampler2D uPath; uniform float uTau, uP, uFlap, uNod, uKick, uSize, uSpread; uniform vec4 uG, uHit;
    varying vec3 vP, vN, vC, vGN; varying float vW, vG, vB, vF, vPu; varying vec2 vQ;
    vec4 row(float t, int off){ float x = clamp(t / uP, 0., .999999) * ${(SW * 2 - 1).toFixed(1)}, i = floor(x); int a = int(i), b = a + 1; vec4 A = texelFetch(uPath, ivec2(a % ${SW}, a / ${SW} + off), 0), B = texelFetch(uPath, ivec2(b % ${SW}, b / ${SW} + off), 0); return mix(A, B, x - i); }
    void main(){
      vec4 now = row(uTau, 2); float lag = (.16 + 1.9 * aRnd.x * aRnd.x) * (1. - .93 * now.w); vec4 s0 = row(uTau - lag, 0); vec4 s1 = row(uTau - lag, 2);
      float up = smoothstep(aRnd.y * .86, aRnd.y * .86 + .14, s0.w), g = smoothstep(0., 1., clamp(now.y * 1.7 - aRnd.w * .7, 0., 1.)) * step(.02, s0.w + now.y);
      // the second swat: they leave in every direction from under the blow, the nearest first, and drift back to her path (a closed form of the seconds since)
      float hit = uHit.w, burst = step(0., hit) * step(hit, 1.7) * step(1.5, uKick); if (burst > .5) g = 1. - smoothstep(.35, 1.45, hit + .25 * (aRnd.w - .5));
      float w = 1.6 + 2.2 * aRnd.z, ph = aRnd.w * 6.2832; vec3 e = normalize(aDir + vec3(1e-4)), e1 = normalize(cross(e, vec3(.31, 1., .17))), e2 = cross(e, e1); float len = length(aDir), sp = s1.x;
      float a = ph + uT * w; vec3 o = (e * cos(a) + e1 * sin(a)) * len * sp + e2 * sin(uT * 2.3 + ph * 3.) * sp * .25; o *= vec3(1.3, .82, 1.); vec3 od = (-e * sin(a) + e1 * cos(a)) * len * sp * w;
      vec3 pf = s0.xyz + o + .18 * vec3(sin(uT * 19. + ph * 7.), cos(uT * 23. + ph * 5.), sin(uT * 17. + ph)); pf.y = 9. + .5 * ((pf.y - 9.) + sqrt((pf.y - 9.) * (pf.y - 9.) + 9.));
      vec3 v = (row(uTau - lag + .03, 0).xyz - row(uTau - lag - .03, 0).xyz) / .06 + od * vec3(1.35, .62, .95);
      // sitting: head up, or not quite
      vec3 ps = aSeat, su = normalize(aSN), sf = normalize(vec3(sin(aRnd.z * 9.) * su.z, cos(aRnd.z * 9.) , -sin(aRnd.z * 9.) * su.x));
      // the giant: its frame, its wings beating about their hinges
      float cy = cos(uG.w), sy = sin(uG.w); vec3 q = aForm.xyz, qn = aFN.xyz; if (abs(aForm.w) > .5){ float fl = uFlap * aForm.w; q.z = mix(3. + (q.z - 4.) * .55 - abs(q.x) * .55, q.z, uSpread); vec2 d = q.xy - vec2(aForm.w * 2.6, 7.2); q.xy = vec2(aForm.w * 2.6, 7.2) + vec2(d.x * cos(fl) - d.y * sin(fl), d.x * sin(fl) + d.y * cos(fl)); }
      q *= 1.32 * uSize; { float cn = cos(uNod), sn = sin(uNod); q.yz = vec2(q.y * cn - q.z * sn, q.y * sn + q.z * cn); qn.yz = vec2(qn.y * cn - qn.z * sn, qn.y * sn + qn.z * cn); }
      q += (abs(aFN.w - 3.) < .5 ? .05 : .20) * vec3(sin(uT * 13. + ph * 5.), cos(uT * 11. + ph * 9.), sin(uT * 12. + ph * 2.));
      vec3 pg = uG.xyz + vec3(q.x * cy + q.z * sy, q.y, -q.x * sy + q.z * cy), gn = vec3(qn.x * cy + qn.z * sy, qn.y, -qn.x * sy + qn.z * cy), gf = normalize(vec3(sy, .001, cy));
      vec3 kd = vec3(0.); float ka = 0.;
      if (burst > .5){ vec3 o3 = uHit.xyz, away = pg - o3; float D = length(away); ka = max(0., hit - D / 400.); kd = normalize(away / max(D, 1e-3) + 1.1 * (vec3(aRnd.x, aRnd.y, aRnd.z) - .5) + vec3(0., 0., .12)); pg += kd * (130. + 210. * aRnd.w) * (1. - exp(-5. * ka)) / 5. - vec3(0., 2.4 * ka * ka, 0.); }
      vec3 c = mix(mix(ps, pf, up), pg, g);
      // the other blows: whoever is flying is thrown outward, whoever is sitting on the comb jumps out of her skin
      if (hit >= 0. && burst < .5){ vec3 away = c - uHit.xyz; float D = length(away), a2 = max(0., hit - D / 190.); vec3 dd = away / max(D, 1e-3);
        c += up * dd * uKick * 34. * exp(-D * D / 1400.) * a2 * exp(-3.2 * a2) * 2.4; c += (1. - up) * (su * .95 + vec3(0., .25, 0.)) * exp(-7. * a2) * abs(sin(14. * a2)) * exp(-D * D / 1500.) * step(1e-4, a2); }
      vec3 f = normalize(mix(mix(sf, normalize(v + vec3(0., 0., 1e-3)), up), mix(gf, kd, smoothstep(0., .06, ka)), g) + vec3(1e-4)), U = normalize(mix(mix(su, vec3(0., 1., 0.), up), gn, g) + vec3(0., 1e-4, 0.));
      vec3 X = normalize(cross(U, f)); U = cross(f, X); float isW = 1. - step(.5, abs(aFN.w - 2.)), s = 1.25 * (.8 + .4 * aRnd.x) * mix(1., mix(1.75, 1.05, isW), burst > .5 ? g * (1. - .35 * smoothstep(0., .5, ka)) : g); s *= mix(1., mix(4. * aForm.w, 1., isW) * mix(1., uSize, .75), g);
      vec3 p = position; float jump = hit >= 0. ? exp(-hit * 5.) * (1. - step(1., g)) : 0., fly = max(max(up, g), jump); if (aWing > .5){ float sd = sign(p.x); vec3 h = vec3(sd * .12, .30, .12), d = p - h; float fold = 1. - fly; float an = 1.15 * fold * sd; d.xz = vec2(d.x * cos(an) + d.z * sin(an) * -1., d.x * sin(an) + d.z * cos(an)); p = h + d * vec3(1., 1., 1.); }
      vec3 wp = c + (X * p.x + U * p.y + f * p.z) * s; vP = wp; vN = normalize(X * normal.x + U * normal.y + f * normal.z); vC = aCol; vW = aWing; vG = g; vB = aFN.w; vF = fly; vQ = uv; vGN = gn; vPu = s1.z * max(up, g);
      gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.); }`;
  const FS = WAX + /* glsl */`
    varying vec3 vP, vN, vC, vGN; varying float vW, vG, vB, vF, vPu; varying vec2 vQ; uniform float uBeat; uniform vec3 uLook;
    const vec3 SUND = vec3(.585, .22, -.78);                                  // where the sun stands behind the wall
    void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP), GN = normalize(vGN); if (dot(N, V) < 0.) N = -N; float s = sunIn(vec3(vP.x * 1.6, vP.y, vP.z - 40.)), up = .5 + .5 * N.y, far = distance(cameraPosition, vP);
      float back = pow(clamp(dot(-V, SUND) * .5 + .5, 0., 1.), 5.) * uSun;    // (how much of the sun is behind this one, seen from here)
      float isG = vG;
      #ifdef WING
        float a = vQ.x; float ve = smoothstep(.06, 0., abs(fract(vQ.y * 3.) - .5) * .4) * .3; vec3 c = mix(vec3(.62, .44, .26), vec3(.42, .46, .66), .5 + .5 * sin(vQ.y * 9. + vP.x)) * (.10 + .20 * uSun + .8 * s) + vec3(1., .52, .13) * back * 1.15; c += vec3(1., .62, .22) * vPu * .9;
        float wg = 1. - step(.5, abs(vB - 2.)), gd = 1. - step(.5, abs(vB - 1.)); c = mix(c, wg * (vec3(1., .72, .38) * .22 + vec3(1., .55, .18) * back * .7) + gd * vec3(1., .50, .08) * .5, isG);
        float al = (.20 + ve) * mix(.45, 1.1, vF) * mix(1., wg * .9 + gd * .12, isG) * mix(1., .34, smoothstep(26., 85., far) * (1. - isG)); gl_FragColor = vec4(air(grade(c) * (1. - .3 * uUv) + uUv * vec3(.1, .25, .5), vP, cameraPosition, .0023), al);
      #else
        float rim = fres(N, V, 2.2), band = vB;
        float gold = 1. - step(.5, abs(band - 1.)), black = 1. - step(.5, abs(band)), wing = 1. - step(.5, abs(band - 2.)), eye = 1. - step(.5, abs(band - 3.)), leg = 1. - step(.5, abs(band - 4.));
        vec3 k = mix(vC, vC * .10, isG * (black + eye * .8 + leg * .7));
        vec3 c = k * (vec3(.17, .16, .32) * uCrown * (.2 + .8 * up) + vec3(1., .66, .34) * (.09 + .26 * uSun) * (.45 + .55 * max(dot(N, SUND), 0.) + .3 * up)) + vec3(1., .56, .16) * rim * mix(.52, 1., smoothstep(22., 70., far)) * ((s + .05) * .8 + back * 1.5) * mix(1., mix(.10, .30, gold + wing), isG);
        c += vec3(1., .60, .18) * vPu * (.30 + .9 * rim) * (1. - .6 * isG);     // (the tune, running back through them)
        // the giant is lit as ONE body: a warm key from up in front, the sun's edge behind it, a dark belly
        float key = clamp(dot(GN, normalize(vec3(.30, .62, .72))), 0., 1.), belly = smoothstep(-.75, .25, GN.y), edge = fres(GN, V, 2.);
        vec3 l = gold * mix(vec3(.66, .12, .006), vec3(1., .40, .018), .25 + .75 * key) * (.14 + .86 * key) * mix(.25, 1., belly) * (.92 + .28 * uBeat) + (gold * .30 + black * .10) * vec3(1., .50, .12) * edge * (.25 + back) + wing * vec3(1., .66, .32) * (.13 + .30 * back)
          + eye * (vec3(.020, .012, .012) + vec3(.55, .24, .07) * edge * edge * .6 + vec3(1., .88, .64) * 1.7 * smoothstep(.945, .965, dot(GN, normalize(uLook)))) + leg * (vec3(.030, .017, .010) + vec3(1., .5, .14) * edge * (.10 + .35 * back)) + black * vec3(.022, .012, .008);
        l *= mix(.62 + .38 * max(dot(N, V), 0.), 1., eye); c = mix(c, c * mix(.55, .35, gold + wing) + 0., isG); c *= 1. - isG * (.8 * black + .97 * eye + .85 * leg); c = grade(c) + gradeGlow(l * isG) + uUv * vC.r * vec3(.05, .22, .42) * (1. - isG); gl_FragColor = vec4(air(c, vP, cameraPosition, .0023), 1.);
      #endif
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  // one honeybee, a unit and a bit long, nose along +z
  const S = (x, y, z, a, b, c, col, w = 9, h = 7) => { const g = new THREE.SphereGeometry(1, w, h).scale(a, b, c).translate(x, y, z), p = g.attributes.position, cc = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i++){ q.set(typeof col === 'function' ? col(p.getZ(i)) : col); cc.set([q.r, q.g, q.b], i * 3); } g.setAttribute('aCol', new THREE.BufferAttribute(cc, 3)); return g; };
  const body = mergeGeometries([S(0, -.04, -.42, .26, .25, .48, z => (Math.floor((z + 2) * 7.5) % 2 ? '#c8801e' : '#241206'), 7, 9), S(0, .02, .12, .25, .24, .25, '#8a5a24', 7, 5), S(0, -.04, .42, .17, .18, .14, '#2e1a0c', 6, 4), S(-.13, -.01, .46, .07, .11, .08, '#0a0605', 4, 3), S(.13, -.01, .46, .07, .11, .08, '#0a0605', 4, 3)]);   // (~280 triangles: most of them are ten pixels long)
  const quadW = (sd, z, L, W, a) => { const g = new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2).scale(L / 2, 1, W / 2).translate(L / 2, 0, 0).rotateY(a); if (sd < 0) g.scale(-1, 1, 1); g.translate(sd * .12, .30, z); g.setAttribute('aCol', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
  const wings = mergeGeometries([-1, 1].flatMap(s => [quadW(s, .12, .95, .46, .18), quadW(s, .0, .62, .34, .62)]));
  const inst = (src, wing) => { const g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k of ['position', 'normal', 'uv', 'aCol']) if (src.attributes[k]) g.setAttribute(k, src.attributes[k]); g.setAttribute('aWing', new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count).fill(wing), 1));
    const I = (k, a, s) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), s)); I('aRnd', rnd, 4); I('aDir', dir, 3); I('aSeat', seat, 3); I('aSN', sn, 3); I('aForm', form, 4); I('aFN', fn, 4); g.instanceCount = n; return g; };
  const m1 = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS }), m2 = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, defines: { WING: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const b1 = new THREE.Mesh(inst(body, 0), m1), b2 = new THREE.Mesh(inst(wings, 1), m2); for (const b of [b1, b2]){ b.frustumCulled = false; b.userData.boxes = []; group.add(b); } b1.name = 'bees'; b2.name = 'bee-wings'; b2.renderOrder = 2;
  const q = [0, 0, 0, 0, 1, 0, 1], sw = [0, 0, 0], L = new THREE.Vector3(), look = new THREE.Vector3(), HX = HIVE.SPINE[0] - HIVE.ARM, HZ = HIVE.SPINE[1] + HIVE.FACE + .5;
  return { group, tex, score(G){ data.set(G.swarm); tex.needsUpdate = true; u.uP.value = G.P; },
    update(t, G){ u.uTau.value = Math.max(0, G.tauOf(t)); G.giant(t, q); const bob = Math.sin(t / G.beat * Math.PI); u.uG.value.set(q[0], q[1] + .7 * bob, q[2], q[3]); u.uSize.value = q[4]; u.uSpread.value = q[6]; u.uFlap.value = .12 + .10 * q[6] + (.10 + .42 * q[6]) * Math.sin(t / G.beat * Math.PI * 4); u.uNod.value = nodOf(q[5], t / G.beat); u.uBeat.value = Math.exp(-(t / G.beat % 1 + 1) % 1 * 3);
      const tau = G.tauOf(t); u.uHit.value.w = -1; G.swats.forEach((w, i) => { if (tau >= w.t && tau - w.t < 2.4){ u.uHit.value.set(HX, w.y, HZ, tau - w.t); u.uKick.value = i === 1 ? 2 : i === 2 ? 1 : 0; } });
      // where the giant looks: out over the band, until something red comes up beside it
      L.set(Math.sin(q[3]) * .8 + .1, .55, Math.cos(q[3]) * .8 + .25).normalize(); const S2 = G.swats[1]; if (S2){ G.swat(t, sw); const k = Math.max(0, Math.min(1, (tau - S2.t + .62) / .38)), a = sw[0], hx = HIVE.SPINE[0] - HIVE.ARM * Math.cos(a), hz = HIVE.SPINE[1] + HIVE.ARM * Math.sin(a) + 3; if (tau < S2.t + .1){ const e = k * k * (3 - 2 * k); L.lerp(look.set(hx - q[0], sw[1] - q[1] + 6, hz - q[2] + 26).normalize(), e).normalize(); } } u.uLook.value.copy(L); } };
}

/* ---- SHE: a buff-tailed bumblebee, five units long and nearly as wide, in real fur (shells) ---- */
export function makeBumble(air, envMap, { k = 1.15, path = (G, t, o) => { G.bee(t, o); return o[1] < OUT; } } = {}){
  const group = new THREE.Group(); group.name = 'bumblebee'; const L = 18;
  const furU = { ...air }, geoFrom = (a, b, c, x, y, z, w = 28, h = 20) => new THREE.SphereGeometry(1, w, h).scale(a, b, c).translate(x, y, z);
  const src = mergeGeometries([geoFrom(1.42, 1.36, 1.28, 0, .10, .62), geoFrom(1.60, 1.48, 1.95, 0, -.16, -1.62), geoFrom(.78, .80, .62, 0, -.16, 1.98, 20, 14)]);
  const fg = new THREE.InstancedBufferGeometry(); fg.index = src.index; for (const k of ['position', 'normal']) fg.setAttribute(k, src.attributes[k]); fg.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: L }, (_, i) => i / (L - 1))), 1)); fg.instanceCount = L;
  const fur = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: furU, vertexShader: `attribute float aL; varying vec3 vP, vN, vO; varying float vL; void main(){ vec3 n = normalize(normal); float len = position.z > 1.75 ? .12 : .34; vec3 p = position + n * aL * len + vec3(0., -.10, -.16) * aL * aL * len * 2.; vO = position; vL = aL; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: WAX + /* glsl */`varying vec3 vP, vN, vO; varying float vL; float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){ vec3 c0 = floor(vO * 17.); float h = h3(c0), r = length(fract(vO * 17.) - .5); if (vL > .02 && (h < vL * .86 || r > .62 * (1.15 - vL))) discard;
        float z = vO.z + .10 * (h - .5); vec3 blk = vec3(.022, .016, .013), yel = vec3(.86, .40, .022), wht = vec3(.66, .58, .46);
        vec3 k = z > 1.75 ? blk : z > .98 ? yel : z > -.55 ? blk : z > -1.35 ? yel : z > -2.45 ? blk : wht; k *= .55 + .75 * vL; k *= .8 + .4 * h;
        vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float up = .5 + .5 * N.y, rim = fres(N, V, 2.); vec3 key = normalize(vec3(.35, .75, .55));
        vec3 c = k * (vec3(.36, .42, .70) * uCrown * (.25 + .8 * up) + vec3(1., .76, .46) * (.26 + .36 * uSun) + vec3(1., .92, .78) * .62 * max(dot(N, key), 0.)) + (k * .45 + .03) * vec3(1., .62, .26) * rim * (.25 + .8 * uSun) * (.4 + .6 * vL);
        c = mix(c, grade(c) + k * vec3(.05, .16, .3), .72 * uUv) + k * heroAt(vP, N) * 1.3; gl_FragColor = vec4(fin(c), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); fur.frustumCulled = false; fur.userData.boxes = []; group.add(fur);
  const dark = new THREE.MeshStandardMaterial({ color: 0x120c0a, roughness: .22, metalness: .35, envMap, envMapIntensity: 1.6 }), bas = new THREE.MeshStandardMaterial({ color: 0xe8871a, roughness: .7, emissive: 0x6a2c02, emissiveIntensity: .5 });
  const seg = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); return new THREE.CylinderGeometry(r1, r0, d.length(), 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); };
  const still = [], legs = [];
  for (const s of [-1, 1]){ still.push(new THREE.SphereGeometry(1, 20, 16).scale(.30, .50, .36).rotateY(s * .35).translate(s * .62, -.02, 2.22), seg([s * .22, .30, 2.52], [s * .42, .86, 2.95], .055, .05), seg([s * .42, .86, 2.95], [s * .78, .72, 3.62], .05, .07));
    for (const [z, k] of [[1.15, .35], [.45, .05], [-.25, -.45]]) legs.push([s, z, k]); }
  still.push(new THREE.ConeGeometry(.16, .5, 10).rotateX(Math.PI * .85).translate(0, -.85, 2.35)); const face = new THREE.Mesh(mergeGeometries(still), dark); face.userData.boxes = []; group.add(face);
  const glint = new THREE.Mesh(mergeGeometries([-1, 1].flatMap(s => [new THREE.SphereGeometry(.075, 10, 8).translate(s * .80, .24, 2.47), new THREE.SphereGeometry(.035, 8, 6).translate(s * .70, .02, 2.57)])), new THREE.MeshBasicMaterial({ color: 0xfff2dc })); glint.userData.boxes = []; group.add(glint);
  const legM = legs.map(([s, z, k]) => { const g = mergeGeometries([seg([0, 0, 0], [s * .75, -.35, k * .5], .11, .09), seg([s * .75, -.35, k * .5], [s * .95, -1.15, k * 1.2], .09, .06), seg([s * .95, -1.15, k * 1.2], [s * 1.15, -1.45, k * 1.2 + .25], .05, .035)]), m = new THREE.Mesh(g, dark); m.position.set(s * .8, -.85, z); m.userData.boxes = []; m.userData.s = s; m.userData.i = z; group.add(m); if (k < -.4){ const b = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10).scale(.22, .34, .26), bas); b.position.set(s * .92, -.85, k * .95); b.userData.boxes = []; m.add(b); } return m; });
  const wm = new THREE.ShaderMaterial({ uniforms: { ...air, uBlur: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `varying vec3 vP; varying vec2 vQ; void main(){ vQ = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: WAX + `uniform float uBlur; varying vec3 vP; varying vec2 vQ; void main(){ vec2 q = vQ * 2. - 1.; float r = length(q), v = smoothstep(.045, .0, abs(fract(q.y * 2.2 + q.x * .7) - .5) * .35) * smoothstep(-1., .2, -q.x) + smoothstep(.10, .0, abs(r - .95)) * .8; vec3 c = mix(vec3(.80, .74, .66), vec3(.62, .74, 1.), .5 + .5 * sin(q.x * 5. + q.y * 7. + uT * .7)) * (.5 + .7 * uSun); c = mix(c, vec3(.4, .8, 1.3), uUv * .6);
      gl_FragColor = vec4(c, (.20 + .42 * v) * mix(1., .55, uBlur));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const wg = (l, w) => new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(l / 2, 1, w / 2).translate(l / 2 + .1, 0, 0), g1 = wg(3.9, 1.7), g2 = wg(2.6, 1.3);
  const wing = [-1, 1].flatMap(s => [0, 1, 2].flatMap(gh => [[g1, .75, .1], [g2, .05, .42]].map(([g, z, a]) => { const piv = new THREE.Group(), m = new THREE.Mesh(g, wm); piv.position.set(s * .5, 1.28, z); m.userData.boxes = []; m.renderOrder = 3; piv.scale.x = s; piv.add(m); piv.userData = { s, gh, a }; group.add(piv); return piv; })));
  const o = new Float32Array(8), e = new THREE.Euler(0, 0, 0, 'YXZ'); group.scale.setScalar(k);
  return { group, o, update(t, G){ group.visible = path(G, t, o); if (!group.visible) return; group.position.set(o[0], o[1], o[2]); e.set(o[4], o[3], o[5]); group.quaternion.setFromEuler(e); const w = o[6]; group.scale.set(k * (2 - o[7]), k * (2 - o[7]), k * o[7]); wm.uniforms.uBlur.value = w;
      for (const p of wing){ const { gh, a } = p.userData, ph = Math.sin(t * 2 * Math.PI * 21.7 + gh * 2.1), f = w * ph * .85 + .12; p.visible = gh === 0 || w > .15; p.rotation.set(0, (a + (1 - w) * (1.15 - a * .5)) * p.userData.s, f * p.userData.s * (.3 + .7 * w)); }
      for (const l of legM){ const hang = w * .5; l.rotation.set(.35 * hang + .10 * Math.sin(t * 9 + l.userData.i * 3) * w, 0, l.userData.s * (-.35 * hang)); } } };
}
