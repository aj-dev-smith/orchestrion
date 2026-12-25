import * as THREE from 'three';
import { HOUSE } from './skygarden-score.js';
import { GLSL_TRACERY, SKYLIGHT } from './skygarden-house.js';
import { RAINS } from './skygarden-rain.js';
import { SHAFTS } from './skygarden-light.js';
/* ============================================================
   THE FLOOR: one enormous lily leaf of green glass and brass veins (the leaf the first great glasshouse was
   copied from). Water runs down two rills from the rain to a pool before the belt; the bass sends rings over
   it. The sun comes through the shut house in a few pools (skygarden-light.js) with the two whorls' own tracery
   in them, LACE; as the petals lie back it is everywhere. Every machine, the belt and the spine stand in their
   own shade and throw a shadow away from the sun. Six gold lotuses open on the marble's tune.
   ============================================================ */
export const POOL = { x: 0, z: 2.2, a: 10.2, b: 6.4 }, LEAF_R = 86.4;
const MAX_PAD = 20;
export const LOTUS = [[-7.0, 3.2], [-4.4, -.6], [-2.6, 5.6], [.9, .3], [3.6, 5.2], [6.6, 1.6]].map(([x, z]) => [POOL.x + x, POOL.z - 2.2 + z]);

export function makeFloor(floor, shared, envMap, shafts){
  const group = new THREE.Group(); group.name = 'floor';
  const v4 = n => Array.from({ length: n }, () => new THREE.Vector4());
  const u = { ...shared, uPad: { value: v4(MAX_PAD) }, uPadT: { value: v4(MAX_PAD) }, uPadC: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector3()) }, uPadG: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector3()) }, uN: { value: 0 }, uTw: { value: new THREE.Vector2(.46, -.46) }, uRip: { value: Array.from({ length: 4 }, () => new THREE.Vector2(99, 0)) }, uLot: { value: 0 }, uRill: { value: new THREE.Vector2(1, 1) }, uShaft: { value: shafts }, uLand: { value: new THREE.Vector4(0, 0, 99, 0) }, uDrop: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, 99)) } };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .42, metalness: 0, envMap, envMapIntensity: .25, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vGW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGW; uniform vec4 uPad[${MAX_PAD}], uPadT[${MAX_PAD}]; uniform vec3 uPadC[${MAX_PAD}], uPadG[${MAX_PAD}]; uniform int uN; uniform vec2 uTw, uRip[4]; uniform float uLot; uniform vec2 uRill; uniform vec4 uShaft[${SHAFTS.length}]; uniform vec3 uDrop[6]; uniform vec4 uLand;
      ${GLSL_TRACERY} ${SKYLIGHT}
      float seg(vec2 p, vec2 a, vec2 b, vec2 c){ float d = 1e9; vec2 q = a; for (int i = 1; i <= 14; i++){ float t = float(i) / 14.; vec2 r = mix(mix(a, b, t), mix(b, c, t), t), e = r - q, w = p - q; d = min(d, length(w - e * clamp(dot(w, e) / dot(e, e), 0., 1.))); q = r; } return d; }
      /* the light that falls at p through the shut house: walk up the sun's ray to the glass, read its panes */
      vec3 lace(vec2 p){ vec2 L = normalize(uSun.xz), o = p - vec2(${HOUSE.x.toFixed(1)}, ${HOUSE.z.toFixed(1)}); float tn = uSun.y / length(uSun.xz), y = 40., t = 60.; vec2 h = o;
        for (int i = 0; i < 4; i++){ float R = 95. * sqrt(max(.02, 1. - pow(y / 144., 2.2))), b = dot(o, L), c = dot(o, o) - R * R; t = -b + sqrt(max(0., b * b - c)); y = t * tn; h = o + L * t; }
        float s = clamp(y / 150., 0., 1.), az = atan(h.y, h.x) / 6.2831853; vec3 k = vec3(1.);
        for (int j = 0; j < 2; j++){ float n = j == 0 ? 12. : 8., x = az * n + (j == 0 ? 0. : -.5) - (j == 0 ? uTw.x : uTw.y) * s * s * n / 6.2831853, a = fract(x) * 2. - 1., q = ribQ(a, s), w = .055 + .02 * s;
          float rib = max(smoothstep(w + .07, w, abs(fract(q - .5) - .5)), max(smoothstep(.10, .035, abs(a)), smoothstep(.10, .03, 1. - abs(a))));
          float id = hash1(vec2(floor(q) * 7. + floor(abs(a) * 3.), floor(x) * 13. + sign(a))); vec3 tint = mix(vec3(1.05, 1., .84), vec3(.62, .95, .74), smoothstep(.25, .6, id)); tint = mix(tint, vec3(1.2, .72, .50), step(.80, id)); tint = mix(tint, vec3(.78, .60, 1.2), step(.92, id));
          k *= mix(tint, vec3(1.), j == 0 ? 0. : .5) * (1. - .62 * rib); }
        return k; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 p = vGW.xz, c0 = vec2(${POOL.x.toFixed(1)}, ${POOL.z.toFixed(1)}), d = p - c0, h0 = p - vec2(${HOUSE.x.toFixed(1)}, ${HOUSE.z.toFixed(1)}); float r = length(h0), az = atan(h0.y, h0.x), fw = max(fwidth(r), .002);
        vec3 v = normalize(vGW - cameraPosition);
        // the leaf: veins that fork as they go out, ring bars between them, green glass over cloud
        float n1 = 28., fork = smoothstep(26., 44., r), wob = .16 * sin(r * .13), a1 = az / 6.2831853 * n1 + wob;
        float f1 = abs(fract(a1 - .5) - .5) * 6.2831853 * r / n1, sp = fork * .25, f2 = abs(fract(a1 + sp - .5) - .5) * 6.2831853 * r / n1, f3 = abs(fract(a1 - sp - .5) - .5) * 6.2831853 * r / n1;
        float vein = r < 26. ? f1 : min(f2, f3), vw = mix(.075, .045, smoothstep(10., 84., r)); float cell = r < 26. ? floor(a1) : floor(a1 * 2.);
        float rr = r / 5.4 + .16 * mix(abs(sin(a1 * 3.14159)), abs(sin(a1 * 6.28318)), fork), ring = abs(fract(rr) - .5) * 5.4; ring = 2.7 - ring;
        float brass = (1. - smoothstep(vw, vw + fw * 1.5, min(vein, ring + .05))) * clamp(2.6 * vw / fw, .22, 1.);     // (from far off the lines thin out: the leaf stays green)
        float rid = hash1(vec2(cell, floor(rr))), n0 = vnoise(p * .35), n2 = vnoise(p * 2.6);
        vec3 glassC = mix(vec3(.020, .066, .056), vec3(.046, .104, .082), rid) * (.80 + .35 * n0); glassC = mix(glassC, vec3(.066, .100, .074), step(.86, rid) * .6); glassC += vec3(.05, .065, .07) * smoothstep(.45, .8, vnoise(p * .045 + uT * .05)) ;     // (cloud going by, under your feet)
        { float fr2 = fract(rr * 4.) , fa = fract((r < 26. ? a1 : a1 * 2.) * 4.), t1 = min(min(fr2, 1. - fr2) * 1.35, min(fa, 1. - fa) * 6.2831853 * r / (n1 * (r < 26. ? 4. : 8.))); glassC *= 1. + (.42 * vnoise(p * 1.1 + rid * 9.)) - .22; glassC += vec3(.010, .019, .012) * (.45 + .55 * uDay) * (1. - smoothstep(.018, .018 + fw * 1.4, t1)) * (1. - smoothstep(.03, .14, fw)); }     // (venation, up close)
        float bev = smoothstep(0., .5, min(vein, ring)); glassC *= .72 + .28 * bev;
        float vd = min(vein, ring + .05) / vw, dome = mix(sqrt(max(0., 1. - min(1., vd * vd))), .55, smoothstep(.4, 1.2, fw / vw)); vec3 alb = mix(glassC, vec3(.20, .105, .026) * (.35 + .85 * dome), brass * (.52 + .40 * uDay));
        // water: the pool and the two rills
        vec2 e = d / vec2(${POOL.a.toFixed(1)}, ${POOL.b.toFixed(1)}); float pool = (length(e) - 1. + .035 * sin(atan(d.y, d.x) * 5. + .6)) * ${POOL.b.toFixed(1)};
        float rill = min((1. - uRill.x) * 99. + seg(p, vec2(${-RAINS.x}, ${RAINS.z + 1.5}), vec2(-13.6, -9.), vec2(-8.6, 1.)), (1. - uRill.y) * 99. + seg(p, vec2(${RAINS.x}, ${RAINS.z + 1.5}), vec2(13.6, -9.), vec2(8.6, 1.))) - .62;
        float wd = min(pool, rill), water = 1. - smoothstep(-.02, .03, wd), lip = smoothstep(.30 + fw, .30, wd) * (1. - water);
        // light
        float day = uDay; vec3 lc = lace(p); float sunAmt = mix(1.35, 1.0, day) * (1. - .85 * uMist) * (1. - .85 * uDusk); vec2 sL = normalize(uSun.xz); float sEl = uSun.y / length(uSun.xz), sEs = uSun.y, spot = 0.; for (int i = 0; i < ${SHAFTS.length}; i++){ vec2 q = p - uShaft[i].xy; float al = dot(q, sL) * sEs, ac = dot(q, vec2(-sL.y, sL.x)); float lf = vnoise(q * 1.7 + vec2(uT * .10, 0.)) * .6 + vnoise(q * 4.1 - vec2(0., uT * .16)) * .4; spot = max(spot, uShaft[i].w * smoothstep(1.10, .66, length(vec2(al, ac)) / uShaft[i].z + .55 * (lf - .42)) * (.55 + .45 * smoothstep(.28, .52, lf))); }     // (a pool of sun, with the shade of leaves in it)
        float open = day * day, dark = 0.; vec3 beam = vec3(1.0, .74, .44) * mix(lc, vec3(1.), day * .72) * max(sunAmt * mix(.13, 1.5, open), spot * 4.2);
        float ao = 1.; vec3 G = vec3(0.); for (int i = 0; i < ${MAX_PAD}; i++){ if (i >= uN) break; vec4 P4 = uPad[i], T4 = uPadT[i]; vec2 q = p - P4.xy; q = vec2(T4.x * q.x - T4.y * q.y, T4.y * q.x + T4.x * q.y); vec2 b = abs(q) - P4.zw; float sd = length(max(b, 0.)) + min(max(b.x, b.y), 0.);
          { vec2 dl = vec2(T4.x * sL.x - T4.y * sL.y, T4.y * sL.x + T4.x * sL.y), iv = 1. / (dl + vec2(1e-4)), k = (P4.zw - .25) * abs(iv), m0 = -q * iv, lo = m0 - k, hi = m0 + k; float tn = max(max(lo.x, lo.y), 0.), tf = min(hi.x, hi.y), up = tn * sEl, soft = .5 + .13 * tn; dark = max(dark, smoothstep(0., soft * 2., tf - tn) * (1. - smoothstep(T4.w * .55, T4.w + .5, up)) * step(.1, T4.w) * uPadC[i].z); }
          float reach = 1.5 + .5 * T4.z; ao *= 1. - .80 * exp(-max(sd, 0.) / reach); G += uPadG[i] * exp(-max(sd, 0.) / 3.4); }
        vec3 L = (mix(vec3(.37, .49, .50), vec3(.44, .56, .74), day) + beam) * ao; L = veil(mix(L, vec3(.62, .72, .78) * ao, uMist * .5), .9);
        { float lp = dot(h0, -sL), lc2 = abs(dot(h0, vec2(-sL.y, sL.x))); dark = max(dark, .9 * smoothstep(4.4, 2.4, lc2) * smoothstep(0., 4., lp)); }                          // (the spine's, right across the house)
        L *= 1. - dark * mix(.45, .80, max(open, min(1., spot))) * (1. - .7 * uDusk) * (1. - .6 * uMist);
        alb = mix(alb, vec3(.24, .13, .034), lip); vec3 col = alb * L + alb * G * 2.4;
        // the polish: the house stands in it, faintly
        float fr = pow(1. - max(0., -v.y), 3.5); vec3 rv = reflect(v, normalize(vec3(.02 * (n2 - .5), 1., .02 * (n0 - .5)))); col += milk(rv) * (.035 + .46 * fr) * (.4 + .6 * ao) * (1. - brass * .3) + vec3(1., .74, .4) * brass * dome * (pow(max(dot(rv, uSun), 0.), 9.) * .55 + .05) * sunAmt;
        if (water > 0.){ vec2 g = vec2(0.); float crest = 0.; for (int i = 0; i < 4; i++){ float R = uRip[i].x * 5.5, w = length(d) - R; g += normalize(d + 1e-4) * uRip[i].y * exp(-uRip[i].x * .9) * sin(w * 3.4) * exp(-w * w * .22) * .35; crest += exp(-w * w * 2.) * uRip[i].y * exp(-uRip[i].x) * step(.02, uRip[i].x); }
          for (int i = 0; i < 6; i++){ vec2 q = p - uDrop[i].xy; float a = uDrop[i].z, w = length(q) - .9 - a * 3.6; g += normalize(q + 1e-4) * exp(-a * 1.1) * sin(w * 5.) * exp(-w * w * .6) * .30; }          // (each lotus opens with a ring of its own)
          float fl = rill < pool ? 1. : 0.; vec2 q = p * mix(vec2(2.6, 2.6), vec2(1.5, .9), fl) + vec2(0., -uT * 2.2 * fl); g += (vec2(vnoise(q * 1.4 + uT * .25), vnoise(q * 1.4 + 9. - uT * .22)) - .5) * mix(.12, .22, fl);
          vec3 wn = normalize(vec3(g.x, 1., g.y)), w2 = reflect(v, wn); float wf = .10 + .90 * pow(1. - max(0., dot(-v, wn)), 3.);
          float ca = pow(1. - abs(2. * vnoise(p * 1.15 + g * 3. + uT * .16) - 1.), 7.) + pow(1. - abs(2. * vnoise(p * 1.9 - g * 3. - uT * .12) - 1.), 9.) * .7;
          vec3 bed = vec3(.022, .085, .088) * L + vec3(.30, .52, .40) * ca * .30 * sunAmt * lc * (1. - .4 * day); vec3 rc = mix(milk(w2), vec3(.10, .24, .48) + milk(w2) * .5, day * .7);
          vec3 wc = mix(bed, min(rc, vec3(.52, .50, .44)) * 1.05, wf) + vec3(1., .82, .5) * pow(max(dot(w2, uSun), 0.), 180.) * 1.3 * sunAmt + vec3(1., .72, .28) * uLot * .10 + vec3(.95, .58, .20) * crest * .55 * (.5 + .5 * n2); col = mix(col, wc, water); }
        float away = distance(vec3(p.x, -5.5, p.y), cameraPosition); col = max(vec3(0.), mix(vec3(dot(col, vec3(.3, .5, .2))), col, 1. + .55 * uDay * smoothstep(40., 130., away))) * (1. - .16 * uDay * smoothstep(60., 150., away) * vec3(1.3, .5, 1.));     // (from the sky it is a leaf, not a pavement)
        { float a = uLand.z, w = distance(p, uLand.xy); col += vec3(1., .62, .22) * uLand.w * (exp(-pow((w - .6 - a * 7.) / (.35 + a * .8), 2.)) * exp(-a * 2.2) * 1.1 + exp(-w * w * .10) * exp(-a * 1.6) * .55) * (.35 + brass); }     // (the marble has landed)
        float rimD = smoothstep(${(LEAF_R - 3).toFixed(1)}, ${LEAF_R.toFixed(1)}, distance(p, vec2(${HOUSE.x.toFixed(1)}, ${HOUSE.z.toFixed(1)}))); col *= 1. - .4 * rimD;
        if (!gl_FrontFacing) col = vec3(.03, .08, .07) + vec3(.10, .16, .11) * (1. - brass);
        diffuseColor.rgb = alb * .16; totalEmissiveRadiance += col; }`); };
  m.customProgramCacheKey = () => 'skygarden-floor';
  const disc = new THREE.Mesh(new THREE.CircleGeometry(LEAF_R, 160).rotateX(-Math.PI / 2), m); disc.position.set(HOUSE.x, floor - .02, HOUSE.z); disc.name = 'leaf'; disc.userData.boxes = []; group.add(disc);

  // the leaf's curled rim, and the calyx that holds the house on its stem
  const iron = new THREE.MeshStandardMaterial({ color: 0x3f7a66, roughness: .45, metalness: .35, envMap, envMapIntensity: .5, side: THREE.DoubleSide });
  const brassM = new THREE.MeshStandardMaterial({ color: 0xe6aa4a, roughness: .28, metalness: .75, envMap, envMapIntensity: 1.2, emissive: 0x5a3608, emissiveIntensity: .6 });
  const put = (g, mat, name) => { const x = new THREE.Mesh(g, mat); x.position.set(HOUSE.x, 0, HOUSE.z); x.userData.boxes = []; x.name = name; group.add(x); return x; };
  put(new THREE.LatheGeometry([[LEAF_R - 1.6, floor], [LEAF_R - .5, floor + .2], [LEAF_R + .1, floor + 1.1], [LEAF_R - .25, floor + 1.9], [LEAF_R - .9, floor + 1.95], [LEAF_R - .75, floor + 1.5], [LEAF_R - .5, floor + 1.2]].map(p => new THREE.Vector2(...p)), 160), iron, 'rim');
  const cal = []; for (let i = 0; i <= 24; i++){ const t = i / 24; cal.push(new THREE.Vector2(4.2 + (LEAF_R + 5 - 4.2) * Math.pow(t, 1.7), floor - 62 + 58 * Math.pow(t, .75))); }
  const cg = new THREE.LatheGeometry([new THREE.Vector2(4.2, floor - 66), ...cal, new THREE.Vector2(LEAF_R + 3.5, floor - 2), new THREE.Vector2(LEAF_R - 1, floor - .4)], 128); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), k = 1 + .035 * Math.abs(Math.sin(a * 10)) * Math.min(1, r / 20); p.setX(i, x * k); p.setZ(i, z * k); } cg.computeVertexNormals(); }
  put(cg, iron, 'calyx');
  // the pool's lip, a real one
  const lip = new THREE.TorusGeometry(1, .02, 8, 120); { const p = lip.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), r = Math.hypot(x, y) - 1, k = 1 - .035 * Math.sin(a * 5 + .6); p.setXYZ(i, Math.cos(a) * (POOL.a * k + r * 9), z * 7, Math.sin(a) * (POOL.b * k + r * 9)); } lip.computeVertexNormals(); }
  const lm = new THREE.Mesh(lip, brassM); lm.position.set(POOL.x, floor + .03, POOL.z); lm.userData.boxes = []; lm.name = 'pool-lip'; group.add(lm);

  const col = new THREE.Color(); let lit = [];
  return { group, u, iron, brass: brassM,
    place(list){ lit = list.slice(0, MAX_PAD); lit.forEach((a, i) => { u.uPad.value[i].set(a.x, a.z, a.hw, a.hd); u.uPadT.value[i].set(Math.cos(a.yaw), Math.sin(a.yaw), a.h, a.tall); u.uPadC.value[i].set(0, 0, a.fixed ? .55 : .95); }); u.uN.value = lit.length; },
    update(t, S, twI, twO){ u.uTw.value.set(twI, twO); S.ripples(t, rip); for (let i = 0; i < 4; i++) u.uRip.value[i].set(rip[i * 2], rip[i * 2 + 1]);
      for (let i = 0; i < MAX_PAD; i++){ const v = u.uPadG.value[i], L = lit[i]; if (!L || i >= lit.length){ v.set(0, 0, 0); continue; } const e = .04 + .8 * L.pulse.at(t) + .15 * L.pulse.next(t); v.set(L.r * e, L.g * e, L.b * e); } } };
}
const rip = new Float32Array(8);
