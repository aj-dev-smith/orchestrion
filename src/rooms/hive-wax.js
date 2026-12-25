import * as THREE from 'three';
/* ============================================================
   WAX, and the light in it. One set of uniforms and one block of GLSL shared by everything the hive is made of
   (the wall, the hanging combs, the caps, the honey, the crown, the bees), so the whole room changes light together.
   The sun is OUTSIDE: wax is a lampshade. `sunIn(p)` is how much of it stands behind the point p of the wall, `grade`
   is the hive's own colour script (garnet when it is angry, a bee's ultraviolet when it is quiet), `air` the haze.
   ============================================================ */
export const makeAir = () => ({ uSun: { value: .85 }, uUv: { value: 0 }, uGar: { value: 0 }, uCrown: { value: .9 }, uT: { value: 0 }, uShock: { value: new THREE.Vector4(0, 0, 0, 0) },
  uKey: { value: new THREE.Vector3(1, 1, 1) }, uHot: { value: .8 }, uDusk: { value: .7 }, uShockK: { value: 1 }, uFlash: { value: 0 }, uHero: { value: new THREE.Vector4(0, 0, 0, 0) } });

export const WAX = /* glsl */`
  uniform float uSun, uUv, uGar, uCrown, uT, uHot, uDusk, uShockK, uFlash; uniform vec4 uShock, uHero; uniform vec3 uKey;
  #define SUN_A .66
  float fres(vec3 N, vec3 V, float k){ return pow(clamp(1. - abs(dot(N, V)), 0., 1.), k); }   // (clamped: a normal stretched a hair past 1 is a NaN here, and one NaN pixel is a black square once the bloom has spread it)
  vec3 fin(vec3 c){ return c.r + c.g + c.b < 1e4 && c.r + c.g + c.b > -1e4 ? c : vec3(.02, .01, .005); }
  vec3 heroAt(vec3 p, vec3 N){ if (uHero.w < .001) return vec3(0.); vec3 b = uHero.xyz - p; float d = length(b); return vec3(1., .66, .24) * uHero.w * (.35 + .65 * max(dot(N, b / max(d, .01)), 0.)) / (1. + .035 * d * d); }   // the gold marble's own light, on whatever it goes past
  float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float hn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + 1.), f.x), f.y); }
  float sunIn(vec3 p){                                       // the sun behind the wall at p: it stands on the RIGHT. A hot patch, a wide warm third, and the far side in shade
    vec2 q = vec2(p.x, p.z + 6.); float a = atan(q.x, -q.y), d = abs(a - SUN_A); d = min(d, 6.2832 - d); float y = (p.y - 44.) / 100.;
    float d2 = abs(a - 2.75); d2 = min(d2, 6.2832 - d2);
    float far = smoothstep(30., 100., length(q));
    return uSun * (.022 + (.86 * uHot * exp(-d * d / .06 - y * y * 11.) + .34 * exp(-d * d / .40 - y * y * 3.4) + .15 * exp(-d2 * d2 / .5 - y * y * 2.4)) * (.45 + .55 * far)); }
  vec3 grade(vec3 c){ float g = uGar * (1. - uUv);
    c *= mix(vec3(1.), vec3(1.0, .50, .34), g); c *= mix(uKey, vec3(1.), uUv); float l = dot(c, vec3(.42, .42, .16));
    c = mix(c, l * vec3(.98, .56, .98) + vec3(.0060, .0022, .0095), .66 * min(1.2, uDusk) * (1. - uUv) * (1. - smoothstep(.015, .20, l)));   // (the shade is violet: the light has gone out of it)
    return mix(c, l * vec3(.34, .30, 1.42) + vec3(.004, .004, .022), uUv); }
  vec3 gradeGlow(vec3 c){ float l = dot(c, vec3(.4, .4, .2)); return mix(c, l * vec3(.38, 1.05, 1.5), uUv); }   // (lit honey fluoresces)
  vec3 airC(vec3 p){ float s = sunIn(vec3(p.x, max(p.y, 8.), p.z)); return grade(vec3(.60, .29, .080) * (.012 + .80 * s)) + mix(vec3(.021, .010, .027), vec3(.010, .012, .045), uUv) * uDusk * .40 + vec3(.05, .07, .16) * .22 * uCrown * smoothstep(40., 170., p.y); }
  vec3 air(vec3 c, vec3 p, vec3 eye, float dens){ float d = length(p - eye) * dens * 2.35; return fin(mix(airC(p), c, exp(-d * d))); }   // (pale on the sun's side, violet on the other: the far wall lifts off what stands before it)
`;

/** one honeycomb cell, a pitch wide (flat to flat), its mouth at z = 0 facing +z, pointy side up. aKind of vertex:
    aD depth 0..1 (0 rim, 1 floor), aSide 0..5 the neighbour this wall is shared with, aFloor 1 for the floor / honey / cap */
export function cellGeometry(fine = true){
  const p = [], n = [], d = [], sd = [], fl = [], ix = [];
  const V = (x, y, z, nx, ny, nz, dd, s, f) => { p.push(x, y, z); n.push(nx, ny, nz); d.push(dd); sd.push(s); fl.push(f); return p.length / 3 - 1; };
  const C = k => { const a = (k * 60 + 30) * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; }, r0 = 1 / Math.sqrt(3);
  // [radius, z, depth, how far the normal leans outward (+) or inward (−)]: outer foot, crown of the rim, inner lip, wall, wall foot
  const rings = fine ? [[r0, -.03, 0, .7], [r0 * .945, .035, 0, .1], [r0 * .87, .012, .03, -.75], [r0 * .835, -.36, .45, -1], [r0 * .80, -.84, 1, -1]] : [[r0, -.01, 0, .3], [r0 * .87, .02, .02, -.5], [r0 * .80, -.84, 1, -1]];
  for (let k = 0; k < 6; k++){ const A = C(k - 1), B = C(k), m = k * Math.PI / 3, mx = Math.cos(m), my = Math.sin(m); let pa = -1, pb = -1;   // (side k faces 60k°)
    for (const [r, z, dd, o] of rings){ const nz = Math.sqrt(Math.max(0, 1 - o * o)), a = V(A[0] * r, A[1] * r, z, mx * o, my * o, nz, dd, k, 0), b = V(B[0] * r, B[1] * r, z, mx * o, my * o, nz, dd, k, 0);
      if (pa >= 0) ix.push(pa, pb, b, pa, b, a); pa = a; pb = b; } }
  // the floor: a disc that is membrane, honey, pollen or cap; the shader sets its height (z = 0 here) and its dome (aD carries the radius 0..1)
  const c = V(0, 0, 0, 0, 0, 1, 0, 6, 1), ring = (r, e) => Array.from({ length: 6 }, (_, k) => { const q = C(k); return V(q[0] * r0 * .86 * r, q[1] * r0 * .86 * r, 0, q[0] * e, q[1] * e, 1, r, 6, 1); });
  const r1 = ring(.62, .0), r2 = ring(1, .0); for (let k = 0; k < 6; k++){ const j = (k + 1) % 6; ix.push(c, r1[k], r1[j], r1[k], r2[k], r2[j], r1[k], r2[j], r1[j]); }
  const g = new THREE.BufferGeometry(); const f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', p, 3); f('normal', n, 3); f('aD', d, 1); f('aSide', sd, 1); f('aFloor', fl, 1); g.setIndex(ix); return g;
}

/* the comb material. WALL: a cell's light and honey come from the state texture (glow, honey, pop, –), and its
   neighbours' light bleeds through the shared wall. Otherwise (hanging comb) a cell is only what it is.
   instance attributes: aCell (column, row), aKind (what stands in it: 0 empty, 1 capped, 2 honey, 3 pollen; + a seed in the fraction), aTint */
export function combMat(air, { wall = false, state = null, cols = 96, rows = 1, dens = .0025 } = {}){
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, defines: wall ? { WALL: 1, COLS: cols, ROWS: rows } : {},
    uniforms: { ...air, uState: { value: state }, uDens: { value: dens }, uBloomC: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 99)) }, uPrint: { value: new THREE.Vector3(0, 0, 0) }, uPrintY: { value: new THREE.Vector3(0, 0, 0) }, uHeadX: { value: 0 }, uBack: { value: 1 } },
    vertexShader: WAX + /* glsl */`
      attribute float aD, aSide, aFloor, aKind; attribute vec2 aCell; attribute vec3 aTint;
      uniform sampler2D uState; uniform vec4 uBloomC[6];
      varying vec3 vP, vN, vT; varying vec4 vS; varying float vD, vF, vK, vSeed, vR, vB, vPl; varying vec2 vQ;
      #ifdef WALL
      vec4 cellS(float c, float r){ if (r < 0. || r >= float(ROWS)) return vec4(0.); return texelFetch(uState, ivec2(int(mod(c + .5, float(COLS))), int(r + .5)), 0); }
      #endif
      void main(){
        float kind = floor(aKind + .001), seed = fract(aKind); vSeed = seed; vec3 q = position, n = normal; vec4 S = vec4(0.); float nb = 0.;
        #ifdef WALL
          S = cellS(aCell.x, aCell.y); vec2 o = aSide < .5 ? vec2(1., 0.) : aSide < 1.5 ? vec2(0., 1.) : aSide < 2.5 ? vec2(-1., 1.) : aSide < 3.5 ? vec2(-1., 0.) : aSide < 4.5 ? vec2(0., -1.) : vec2(1., -1.);
          if (aSide < 5.5) nb = cellS(aCell.x + o.x, aCell.y + o.y).r;
          if (S.g > .001) kind = 2.;
        #endif
        vec3 c0 = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float bl = 0.;
        #ifdef WALL
          for (int i = 0; i < 6; i++){ float a = uBloomC[i].w; if (a < 9.){ float d = distance(c0, uBloomC[i].xyz), R = 3. + 40. * (1. - exp(-a * 1.1)); bl += (.05 + .95 * uUv) * (1.9 * (.45 + .55 * exp(-a * 1.1)) * exp(-d * d / 34.) + 1.5 * exp(-a * 1.05) * exp(-(d - R) * (d - R) / 11.)); } }
          { float w = distance(c0, uShock.xyz) - 190. * uShock.w; bl += step(1e-4, uShock.w) * exp(-uShock.w * 2.4) * .75 * uShockK * exp(-w * w / 130.); }   // a blow runs round the whole wall
        #endif
        vB = bl; vR = aD; vPl = step(.001, S.g);
        if (aFloor > .5){ float r = aD, z = -.86, dome = 0.;
          if (kind < .5){ z = -.95 + .12 * r * r; n = normalize(vec3(-position.xy * .5, 1.)); }                               // the membrane: a shallow cup
          else if (kind < 1.5){ z = -.03 + .075 * (1. - r * r) * (.4 + seed) - .02 * step(r, .1); n = normalize(vec3(position.xy * (.55 + .5 * seed), 1.)); }   // a cap
          else if (kind < 2.5){ float h = S.g > .001 ? S.g : .35 + .5 * seed; z = -.86 + .78 * h + .05 * (r * r); n = normalize(vec3(-position.xy * .42, 1.)); }   // honey, with a meniscus
          else { z = -.40 - .3 * seed + .06 * (1. - r); n = normalize(vec3(position.xy * .3, 1.)); }
          q.z += z; }
        float hs = kind > 1.5 && kind < 2.5 ? (S.g > .001 ? S.g : .35 + .5 * seed) : 0.;
        vec4 w = modelMatrix * instanceMatrix * vec4(q, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * n); vS = vec4(S.r, hs, S.b, nb); vD = aD; vF = aFloor; vK = kind; vT = aTint; vQ = position.xy;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: WAX + (wall ? '#define THICK\n#define PLAYED (vPl * 1.0)\n' : '#define THICK * .34\n#define PLAYED .05\n') + /* glsl */`
      uniform float uDens, uHeadX, uBack; uniform vec3 uPrint, uPrintY;
      varying vec3 vP, vN, vT; varying vec4 vS; varying float vD, vF, vK, vSeed, vR, vB, vPl; varying vec2 vQ;
      void main(){
        vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N;
        float sun = sunIn(vP) THICK, up = clamp(.5 + .5 * N.y, 0., 1.), grain = .86 + .28 * hn(vQ * 9. + vSeed * 40.), old = 1. - .32 * smoothstep(30., -4., vP.y);
        vec3 cool = vec3(.10, .115, .20) * uCrown * (.10 + .90 * up) * (.22 + .78 * smoothstep(0., 150., vP.y));                    // the crown's daylight, from above
        vec3 warm = vec3(1., .52, .20) * (.035 + .075 * uSun);                                                                      // the hive lighting itself
        vec3 wax = mix(vec3(.74, .42, .14), vec3(.92, .68, .36), vSeed) * vT * old * grain, c;
        float eyeD = distance(cameraPosition, vP), close = smoothstep(12., 62., eyeD), fresh = vS.b, lee = .34 + .86 * smoothstep(.02, .36, sunIn(vP) / max(uSun, .05)), lip = mix(1.30, .42, smoothstep(-.36, .40, vQ.y)), quiet = 1. - .78 * uUv;   // (how new the honey is; the sun's side and the other; every cell dark under its lip and bright at the foot, where the honey lies)
        float g = vS.r * mix(.62, 1., close), hot = g * g; vec3 lit = vec3(0.);
        if (vF < .5){                                        // ---- the walls and their rims
          float rim = 1. - smoothstep(0., .10, vD);
          vec3 thru = mix(vec3(1.0, .52, .12), vec3(.80, .20, .02), smoothstep(0., .9, vD));                                      // light through the wax: pale where thin, red where thick
          c = wax * (cool + warm) * mix(.55, 1.15, rim) + thru * sun * mix(.42 * (1. - .45 * vD), .30, rim) * vT;
          lit = mix(vec3(1., .42, .07), vec3(1., .86, .52), rim * .6 + hot * .4) * (g * (1.35 - .5 * vD) + vS.a * .7 * (1. - .4 * vD) + .34 * vPl * vS.g * (.30 + .70 * fresh) * lee * quiet * (.45 + uSun * .75));
          c *= 1. - .25 * smoothstep(.55, 1., vD);
        } else if (vK < .5){                                 // ---- an empty cell: the membrane, three leaning facets, the sun straight through
          float a = atan(vQ.y, vQ.x), f3 = floor(mod(a / 2.0944 + .25, 3.)); 
          c = wax * (cool * .5 + warm * .6) + mix(vec3(1., .47, .085), vec3(1., .60, .17), vSeed) * vT * sun * (.80 + .10 * f3) * (1. - .28 * vR) * grain;
        } else if (vK < 1.5){                                // ---- capped: matte wax, a little sunk or domed
          c = wax * vec3(.95, .80, .66) * (cool * 1.2 + warm * 1.1) * (.8 + .4 * hn(vQ * 22. + vSeed * 90.)) + vec3(.80, .33, .08) * sun * .34 * (1. - .4 * vR * vR);
        } else if (vK < 2.5){                                // ---- honey: deep = garnet, thin = straw
          float h = vS.g, dep = h * (1.25 - .35 * vR * vR); vec3 T = exp(-vec3(.30, 1.25, 4.2) * dep);
          c = vec3(1., .70, .26) * T * (sun * 1.45 + .13) * mix(1., lip, .55); lit = vec3(1., .56, .12) * g * mix(1.5, 2.6, close) * mix(vec3(1.), T, .55) + vec3(1., .93, .72) * hot * mix(.8, 2.2, close) * (1. - vR * .7);
          lit += mix(vec3(1., .40, .035), vec3(1., .60, .15), fresh) * PLAYED * h * (.33 + .62 * fresh) * (.68 + .5 * vSeed) * lee * lip * quiet * (.45 + uSun * .75) * mix(vec3(1.), T, .75);   // what was played: a few seconds bright, then dark honey
          vec3 R = reflect(-V, N); float sky = smoothstep(.55, .95, R.y); c += cool * .45 * sky + vec3(1., .85, .6) * pow(clamp(dot(R, normalize(vec3(.35, .42, -.83))), 0., 1.), 24.) * uSun * .5 + (.03 + .4 * fres(N, V, 4.)) * (cool * .5 + warm) * .6;
          { vec3 gl = normalize(vec3(-vP.x, 0., -6. - vP.z) + vec3(1e-4)) + vec3(0., .36, 0.); c += vec3(1., .88, .62) * pow(clamp(dot(R, normalize(gl)), 0., 1.), 110.) * (.25 + uSun * .85) * h * (1. - .6 * uUv) * mix(1., .16, smoothstep(30., 90., eyeD)); }   // (the crown, seen in the honey: a glint that walks as you do)
          float bub = smoothstep(.075, .05, distance(vQ, vec2(cos(vSeed * 44.), sin(vSeed * 71.)) * .25)); c += bub * .10 * (sun + g);
        } else { c = vT * (cool + warm * 1.6 + sun * .28) * (.62 + .62 * hn(vQ * 26. + vSeed * 50.)); }
        #ifndef WALL
          { vec2 q = vec2(vP.x - uHeadX, 0.); for (int i = 0; i < 3; i++){ float y = i == 0 ? uPrintY.x : i == 1 ? uPrintY.y : uPrintY.z, k = i == 0 ? uPrint.x : i == 1 ? uPrint.y : uPrint.z; vec2 e = abs(vec2(q.x, vP.y - y)); float in_ = step(max(e.x * .866 + e.y * .5, e.y), 5.4); c *= 1. - .62 * k * in_ * uBack; lit += in_ * k * uBack * vec3(.10, .03, .0); } }
        #endif
        #ifdef WALL
          { float s = fract(vSeed * 37.31), b = step(.955, s) * (1. - smoothstep(.16, .5, uSun)) * (1. - .8 * uUv) * (1. - vPl); lit += b * vec3(1., .44, .09) * (vF > .5 ? .55 : .28) * (.12 + .88 * pow(.5 + .5 * sin(uT * 1.35 + s * 600.), 3.)); }   // (asleep: here and there one breathes)
        #endif
        lit += vec3(1., .80, .48) * vB * (vF > .5 ? 1.25 : .7); c += wax * heroAt(vP, N) * .9;
        c = grade(c) + gradeGlow(lit); c = air(c, vP, cameraPosition, uDens);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
