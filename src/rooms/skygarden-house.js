import * as THREE from 'three';
import { WHORL, HOUSE, NS, midrib, openAt } from './skygarden-score.js';
/* ============================================================
   THE HOUSE: a glasshouse that is a flower. Two whorls of petals (12 and 8: threes over twos, in the iron),
   each one mesh of glass and one of real wrought iron, instanced; the vertex shader lays every vertex on the
   petal's own midrib (skygarden-score.js midrib: a table of 33 stations, one uniform). The twelve inner
   petals are the twelve pitch classes: a note sends light up its petal's iron.
   ============================================================ */
export const SUN = new THREE.Vector3(-.50, .50, -.72).normalize();   // (behind the orchestra, over its left shoulder: everything green is lit through)
const TAU = Math.PI * 2;

/* the iron's own drawing: whiplash ribs that leave the midrib and sweep up and out. The glass shader, the ribs' geometry
   and the lace of shadow on the floor all read this one function: q(a, s) is an integer on a rib */
export const RIBS = 9;
export const GLSL_TRACERY = /* glsl */`
  float ribQ(float a, float s){ float w = abs(a); return (s - .17 * pow(w, 1.7) * (1.2 - .55 * s) + .02 * sin(w * 6.2831)) * ${RIBS}.; }
  float line(float x, float w){ float d = abs(fract(x - .5) - .5); return 1. - smoothstep(w, w + fwidth(x) * 1.2 + 1e-4, d); }
  float hash1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash1(i), hash1(i + vec2(1., 0.)), f.x), mix(hash1(i + vec2(0., 1.)), hash1(i + 1.), f.x), f.y); }`;
const ribS = (k, w) => { let s = k / RIBS; for (let i = 0; i < 6; i++) s = k / RIBS + .17 * Math.pow(w, 1.7) * (1.2 - .55 * s) - .02 * Math.sin(w * TAU); return s; };

const VERT = /* glsl */`
  attribute float aK; uniform vec4 uRib[${NS}]; uniform vec2 uHR[${NS}]; uniform float uN, uBase, uTwist; uniform vec3 uC; uniform float uSpin;
  varying vec2 vQ; varying vec3 vN, vW; varying float vA, vK, vHw;
  void place(vec3 q, vec3 ln, out vec3 P, out vec3 Nn){
    float x = clamp(q.y, 0., .99999) * ${NS - 1}., f = fract(x); int i = int(x);
    vec4 S = mix(uRib[i], uRib[i + 1], f); vec2 H = mix(uHR[i], uHR[i + 1], f); float A = min(1., S.w);
    float th = (aK + uBase) / uN * 6.2831853 + uTwist * q.y * q.y * (1. - A), c = cos(th), z = sin(th);
    float psm = max(.02, H.x / max(.5, H.y)) * (1. - .52 * A), rho = H.x / psm, ps = q.x * psm;
    vec2 n = normalize(vec2(-(1. - A) - A * sin(S.z), A * cos(S.z) + 1e-5));
    float d = rho * (1. - cos(ps)), t = rho * sin(ps), lay = q.x * .55 + q.z + A * abs(q.x) * abs(q.x) * abs(q.x) * (1.6 * sin(q.y * 17. + aK * 2.1) - 1.2);
    vec2 R = S.xy + n * d + n * cos(ps) * lay; float tt = t - sin(ps) * lay;
    P = uC + vec3(c * R.x - z * tt, R.y, z * R.x + c * tt);
    vec3 er = vec3(c, 0., z), et = vec3(-z, 0., c), sn = normalize(er * n.x * cos(ps) + vec3(0., n.y * cos(ps), 0.) - et * sin(ps));
    vec3 al = normalize(er * cos(S.z) + vec3(0., sin(S.z), 0.)), ac = cross(al, sn);
    Nn = normalize(ac * ln.x + al * ln.y + sn * ln.z); vA = A; vHw = H.x;
  }`;
export const SKYLIGHT = /* glsl */`
  uniform vec3 uSun; uniform float uMist, uT, uDay, uDusk;
  /* a cloud before the sun: the glass goes to blue slate, and what the music lights can be seen to be lit */
  vec3 veil(vec3 c, float k){ return c * mix(vec3(1.), vec3(.20, .32, .52), uDusk * k); }
  /* the light that comes through milky glass, looking along v (from the eye) */
  vec3 milk(vec3 v){ float m = max(dot(v, uSun), 0.);
    vec3 c = mix(vec3(.105, .170, .155), vec3(.190, .260, .225), smoothstep(-.25, .75, v.y)) + vec3(.52, .30, .13) * pow(m, 4.) * .95 + vec3(1., .72, .38) * pow(m, 34.) * .75;
    return veil(mix(c, vec3(.17, .215, .235) + vec3(.10, .09, .08) * m, uMist * .8), 1.); }
  /* daylight on a leaf, a petal, a painted bar: the sky, the sun, and the sun THROUGH it (back) */
  vec3 daylit(vec3 base, vec3 n, vec3 v, float back){ float s = dot(n, uSun), up = .5 + .5 * n.y;
    vec3 L = mix(vec3(.16, .20, .15), vec3(.46, .56, .56), up) + vec3(1.25, .92, .56) * max(s, 0.) * (.42 + .8 * uDay) * (1. - .7 * uMist);
    vec3 T = vec3(1.2, .95, .50) * back * (.25 + .75 * max(-s, 0.)) * (.30 + .9 * pow(max(dot(v, uSun), 0.), 2.)) * (.55 + .7 * uDay) * (1. - .6 * uMist);
    return base * veil(L + T, .82); }`;

export function makeHouse(){
  const group = new THREE.Group(); group.name = 'house';
  const lit = Array.from({ length: 12 }, () => new THREE.Vector3(99, 0, 0));          // age, velocity, level
  const shared = { uSun: { value: SUN }, uMist: { value: 0 }, uT: { value: 0 }, uDay: { value: 0 }, uDusk: { value: 0 }, uFog: { value: 1 }, uLit: { value: lit }, uC: { value: new THREE.Vector3(HOUSE.x, 0, HOUSE.z) }, uGain: { value: 1 } };

  // a petal's glass: a grid in (across, along)
  function glassGeo(nu, nv){ const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(i / nu * 2 - 1, j / nv, 0);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++){ const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; }
  /* the iron: bars drawn in the petal's plane (across, along) with a real section, h into the house.
     position = (across, along, h); aO = the section's offset in units (sideways, along, in) */
  function ironGeo(w){
    const p = [], o = [], n = [], q = [], ix = []; const sec = 6, wAt = s => w.half[Math.min(NS - 1, Math.round(s * (NS - 1)))];
    function bar(pts, r0, r1, deep, kind){                     // pts: [[across, along]…]
      const base = p.length / 3;
      pts.forEach(([a, s], j) => { const u = j / (pts.length - 1), r = r0 + (r1 - r0) * u, k = Math.min(j, pts.length - 2), da = (pts[k + 1][0] - pts[k][0]) * wAt(s), ds = (pts[k + 1][1] - pts[k][1]) * w.L, l = Math.hypot(da, ds) || 1, sx = ds / l, sy = -da / l;
        for (let i = 0; i < sec; i++){ const f = i / sec * TAU + Math.PI / 6, c = Math.cos(f), d = Math.sin(f); p.push(a, s, 0); o.push(sx * c * r, sy * c * r, d * r * deep + .1); n.push(sx * c, sy * c, d); q.push(kind, u); } });
      for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < sec; i++){ const a = base + j * sec + i, b = base + j * sec + (i + 1) % sec; ix.push(a, b, a + sec, b, b + sec, a + sec); }
    }
    const run = (f, m) => Array.from({ length: m + 1 }, (_, i) => f(i / m));
    bar(run(u => [0, u], 48), 1.35, .2, 1.9, 0);                                             // the midrib, an I-beam's depth
    for (const k of [-1, 1]){ bar(run(u => [k * .992, u], 44), .66, .14, 1.3, 1);              // the rims
      bar(run(u => [k * (.30 + .16 * Math.sin(u * 9.5)) * (1 - .25 * u), .02 + u * .93], 48), .27, .1, 1.2, 2);    // two long whiplash lines, weaving
      for (let i = 0; i < RIBS; i++){ const end = 1; bar(run(u => { const a = u * end; return [k * a * .99, Math.min(.995, Math.max(0.001, ribS(i, a)))]; }, 14), .46 - .026 * i, .13, 1.3, 1);
        // a tendril curling back off each rib
        const s0 = ribS(i, .55), sc = .034 - .0022 * i; if (i < RIBS - 1) bar(run(u => { const f = u * 7.4, r = sc * Math.pow(1 - u, .8); return [k * (.55 + (r * Math.sin(f) + .012 * u) * w.L / wAt(s0) * .9), s0 - .002 - sc * .55 + r * Math.cos(f) * .9 + sc * .15]; }, 22), .20, .07, 1.1, 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(o, 3)); g.setAttribute('aN', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); g.setIndex(ix); return g;
  }

  const whorls = {};
  for (const [name, w] of Object.entries(WHORL)){
    const inner = name === 'inner', rib = Array.from({ length: NS }, () => new THREE.Vector4()), flat = new Float32Array(NS * 4);
    const u = { ...shared, uRib: { value: rib }, uHR: { value: Array.from({ length: NS }, (_, i) => new THREE.Vector2(w.half[i], w.rs[i])) }, uN: { value: w.n }, uBase: { value: w.base }, uTwist: { value: w.twist }, uAlpha: { value: 1 }, uInner: { value: inner ? 1 : 0 } };
    const aK = new THREE.InstancedBufferAttribute(Float32Array.from({ length: w.n }, (_, k) => k), 1), I = new THREE.Matrix4();
    const mk = (geo, mat, nm, order) => { geo.setAttribute('aK', aK); const m = new THREE.InstancedMesh(geo, mat, w.n); for (let k = 0; k < w.n; k++) m.setMatrixAt(k, I); m.frustumCulled = false; m.renderOrder = order; m.userData.boxes = []; m.name = `${name}-${nm}`; group.add(m); return m; };
    const glass = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      vertexShader: VERT + `void main(){ vec3 P, N; place(position, vec3(0., 0., 1.), P, N); vQ = position.xy; vN = N; vW = P; vK = aK; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`,
      fragmentShader: GLSL_TRACERY + SKYLIGHT + /* glsl */`
        varying vec2 vQ; varying vec3 vN, vW; varying float vA, vK, vHw; uniform float uFog, uAlpha, uInner, uGain; uniform vec3 uC; uniform vec3 uLit[12];
        void main(){
          vec3 v = normalize(vW - cameraPosition), n = normalize(vN); float a = vQ.x, s = vQ.y, w = abs(a), facing = abs(dot(v, n));
          float q = ribQ(a, s), qi = floor(q), across = w * vHw / 5.2, ci = floor(across + .35 * sin(q * 1.7));
          vec2 cell = vec2(qi * 7. + ci, vK * 13. + sign(a) * 3.), c2 = vec2(floor(q * 2.), ci); float h = hash1(cell), h2 = hash1(cell + c2 * 1.7);
          // opal: cream and celadon, a little shell, now and then a wisteria pane
          vec3 tint = mix(vec3(1.10, 1.0, .82), vec3(.58, .92, .74), smoothstep(.25, .6, h)); tint = mix(tint, vec3(1.15, .74, .56), step(.80, h) * .8); tint = mix(tint, vec3(.80, .62, 1.15), step(.92, h) * .9);
          tint *= .86 + .22 * h2; tint = mix(tint, vec3(.66, .88, .72), .55 * smoothstep(.24, 0., s));
          vec3 L = milk(v); float sun = max(dot(-n, uSun) * sign(dot(-n, -v)) , 0.);
          float cloud = .84 + .30 * vnoise(vW.xz * .012 + vW.y * .009 + uT * .035);                                  // (weather, outside, a rumour)
          vec3 c = L * tint * cloud;
          // from outside, shut: porcelain in the morning
          float outs = smoothstep(-.05, .15, dot(v, n)) * step(20., distance(cameraPosition.xz, uC.xz) - 70. + max(0., cameraPosition.y - 90.)); vec3 on = -n; if (outs > 0.){ float ls = max(dot(on, uSun), 0.), fr2 = pow(1. - facing, 3.); vec3 pc = tint * (mix(vec3(.13, .19, .22), vec3(.24, .33, .40), .5 + .5 * on.y) + vec3(1., .66, .36) * ls * .85 + vec3(.55, .36, .18) * pow(max(dot(v, uSun), 0.), 2.) * .8) + vec3(.34, .46, .60) * fr2 * .5 + vec3(1., .85, .6) * pow(max(dot(reflect(v, on), uSun), 0.), 60.) * .8; c = mix(c, pc * cloud, outs * (1. - uDay)); }
          // open in the sun: the sky in the glass and the sun on its cup
          float ref = pow(1. - facing, 3.); vec3 r = reflect(v, n); float sp = pow(max(dot(r, uSun), 0.), 90.) + pow(max(dot(-r, uSun), 0.), 90.) * .4;
          vec3 day = tint * tint * (mix(vec3(.05, .15, .15), vec3(.34, .36, .16), abs(dot(n, uSun))) + vec3(.75, .50, .20) * pow(max(dot(v, uSun), 0.), 3.)) + vec3(.22, .36, .54) * ref * .7;
          c = mix(c, day, uDay * .8) + vec3(1., .86, .62) * sp * uDay * .9;
          // lead: fine bars, thinning with distance
          float px = fwidth(across), fade = 1. - smoothstep(.04, .22, px); float bars = max(line(q * 2., .020) * .7, line(across + .35 * sin(q * 1.7), .018)) * fade;
          float edge = smoothstep(.0, .05, 1. - w);
          c *= 1. - .55 * bars; c *= .82 + .18 * edge;
          // condensation, heavier toward the hinge, and the runs it leaves
          float drip = vnoise(vec2(a * vHw * 1.7, s * 6. + uT * .02)) * vnoise(vec2(a * vHw * 7., s * 90. - uT * .25)); c += .10 * uFog * smoothstep(.45, .8, drip) * (1. - s);
          // a note lights its petal: a warmth that climbs from the hinge
          float glow = 0.; if (uInner > .5){ vec3 l = uLit[int(vK + .5)]; float f = l.x * .75; glow = l.z * smoothstep(f + .06, f - .45, s) * (.35 + .65 * exp(-w * 1.8)) + l.y * exp(-l.x * 1.5) * exp(-pow((s - f) * 9., 2.)) * .9; }
          c += tint * vec3(1., .74, .40) * glow * .42 * uGain * (1. - .45 * uDay) * (1. + 1.6 * uDusk);
          float al = mix(mix(.30, .97, uFog), 1., .55 * ref + .4 * bars + .16 * step(.80, h) * uDay) * uAlpha;
          gl_FragColor = vec4(c, clamp(al + sp * uDay * .5, 0., 1.));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const iron = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, fog: false,
      vertexShader: VERT + `attribute vec3 aO, aN; attribute vec2 aQ; varying vec2 vB;
        void main(){ float hw = max(.06, mix(uHR[int(clamp(position.y, 0., .99999) * ${NS - 1}.)].x, .1, 0.)); vec3 P, N; float thin = 1.; place(vec3(position.x + aO.x / hw, position.y + aO.y / ${w.L.toFixed(1)}, aO.z + ${inner ? '.12' : '-.02'}), aN, P, N); vQ = position.xy; vN = N; vW = P; vK = aK; vB = aQ; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`,
      fragmentShader: SKYLIGHT + /* glsl */`
        varying vec2 vQ, vB; varying vec3 vN, vW; varying float vA, vK, vHw; uniform float uInner, uGain; uniform vec3 uLit[12];
        void main(){
          vec3 v = normalize(vW - cameraPosition), n = normalize(vN); if (dot(n, v) > 0.) n = -n;
          // eau-de-nil enamel, gilt where the hand has worn it
          float gilt = vB.x > 2.5 ? 1. : vB.x > 1.5 ? .75 : smoothstep(.985, 1., abs(vQ.x)) * .0; vec3 base = mix(vec3(.040, .115, .095), vec3(.50, .30, .09), gilt * .8);
          float up = .5 + .5 * n.y, rim = pow(1. - abs(dot(n, v)), 3.);
          vec3 c = daylit(base * 1.5, n, v, 0.) + milk(reflect(v, n)) * (.10 + .5 * rim) * mix(vec3(.8, 1., .95), vec3(1.2, .95, .55), gilt);
          c = mix(c, milk(v) * vec3(.62, .74, .72), .04 + .30 * smoothstep(50., 220., distance(vW, cameraPosition)) * (1. - .75 * uDay));
          if (uInner > .5){ vec3 l = uLit[int(vK + .5)]; float s = vQ.y + (vB.x > .5 ? 0. : 0.), f = l.x * .75;
            float g = l.y * exp(-l.x * 1.5) * (exp(-pow((s - f) * 11., 2.)) * 2.4 + smoothstep(f + .02, f - .30, s) * .55) + l.z * .34 * smoothstep(f + .05, f - .5, s);
            c += vec3(1., .66, .26) * g * (vB.x < .5 ? 1.15 : .7) * uGain * (1. + 1.2 * uDusk); }
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const G1 = mk(glassGeo(18, 64), glass, 'glass', inner ? -3 : -4), G2 = mk(ironGeo(w), iron, 'iron', 0);
    whorls[name] = { w, u, rib, flat, G1, G2 };
  }

  const pose = { inner: 0, outer: 0 };
  function set(name, o, breath){ const x = whorls[name]; midrib(x.w, o, x.flat); for (let i = 0; i < NS; i++) x.rib[i].fromArray(x.flat, i * 4); x.u.uTwist.value = x.w.twist * (1 + breath * 2.2); }
  set('inner', 0, 0); set('outer', 0, 0);
  return { group, lit, shared, whorls, openAt,
    update(t, S){
      S.house(t, pose); const b = S.breath(t), day = Math.max(0, Math.min(1, (pose.outer - .12) / .5));
      set('inner', pose.inner, b); set('outer', pose.outer, b);
      shared.uT.value = t; shared.uMist.value = S.mist(t); shared.uDusk.value = S.dusk(t) * (1 - .85 * day); shared.uDay.value = day * day * (3 - 2 * day); shared.uFog.value = 1 - .9 * shared.uDay.value;
      whorls.inner.u.uAlpha.value = .66 + .1 * shared.uDay.value; whorls.outer.u.uAlpha.value = 1.0;
      for (let k = 0; k < 12; k++){ const o = S.petal(k, t, tmp); lit[k].set(o.age, o.v, o.level); }
      return shared.uDay.value;
    } };
}
const tmp = { age: 99, v: 0, level: 0 };
