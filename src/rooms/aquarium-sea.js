import * as THREE from 'three';
import { canvasTex, rng } from './common.js';
/* ============================================================
   THE WATER: one model of light for everything the room draws (no lights of its own: it is all in here).
     · CAUSTICS are computed, not painted: the surface is a handful of waves, and the light on the sand is
       1 / |det(I + H)|, what a real wave does to parallel light. Two wave trains belong to the two pianos
       (uFall: the falling figures, uRise: the harp's rising ones): when one stops playing its light goes still
     · COLOUR IS DISTANCE: red dies first. seaFog() is that, plus the glow the water itself has in a direction
     · THE WHALE'S SHADOW is subtracted from the same light, along the same rays
     · THE SURFACE is seen from below: inside 48.6 degrees of straight up the ray gets out (Snell's window) and
       finds last night's street bent round the rim; outside it is a mirror of the deep
   seaMat() makes every material of the street, the fish and the whale out of it.
   ============================================================ */
export const SURF = 66, RINGS = 8, WPTS = 9, BUBBLES = 40, SURGES = 3;

export function seaUniforms(){
  const v4 = n => Array.from({ length: n }, () => new THREE.Vector4());
  return { uT: { value: 0 }, uLean: { value: 0 }, uLight: { value: 1 }, uFall: { value: 0 }, uRise: { value: 0 }, uBelt: { value: new THREE.Vector2(0, -12) },
    uRing: { value: v4(RINGS) }, uCRing: { value: v4(RINGS) }, uWh: { value: v4(WPTS) }, uWOn: { value: 0 }, uBeat: { value: 0 }, uLamps: { value: 0 }, uOut: { value: 0 },
    uFront: { value: v4(4) }, uSu: { value: v4(SURGES) }, uSuK: { value: new Float32Array(SURGES) }, uSink: { value: 0 }, uDark: { value: new THREE.Vector2(0, -1) } };
}
export const SEA_GLSL = /* glsl */`
  uniform float uT, uLean, uLight, uFall, uRise, uWOn, uBeat, uLamps, uOut; uniform vec2 uBelt;
  uniform vec4 uRing[${RINGS}]; uniform vec4 uWh[${WPTS}];
  uniform vec4 uFront[4], uSu[${SURGES}]; uniform float uSuK[${SURGES}], uSink; uniform vec2 uDark;
  const vec3 LD = vec3(.20, .955, .22);                                   // toward the light
  float h21(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
  float fbm(vec2 p){ return .5 * vn(p) + .27 * vn(p * 2.03 + 7.1) + .15 * vn(p * 4.1 + 3.7) + .08 * vn(p * 8.3 + 1.9); }
  // the lights of the street in the two descents. 1 = burning. h 0..1: how high (they go out from the top down); when the tune comes back they
  // come on again from the lens to the far end of the avenue and from the pavement up, the first of them on the beat
  float alight(float z, float h){ float down = 1. - smoothstep(1. - uDark.x - .02, 1. - uDark.x + .02, h * .95 + .01); return max(down, smoothstep(0., .16, uDark.y - max(0., 34. - z) * .0085 - h * .42)); }
  // one wave: n its way, k its number, a how hard it bends light. grad is where the light lands, H how it bunches
  void wave(vec2 p, vec2 n, float k, float w, float ph, float a, inout vec2 g, inout vec3 H){ float f = dot(p, n) * k + w * uT + ph, c = a * cos(f); g += n * (a / k * sin(f)); H += c * vec3(n.x * n.x, n.x * n.y, n.y * n.y); }
  void waves(vec2 p, float s, out vec2 g, out vec3 H){ g = vec2(0.); H = vec3(0.);
    wave(p, vec2(.951, .309), .52 * s, .62, 0., .44, g, H); wave(p, vec2(-.454, .891), .61 * s, .71, 2.1, .46, g, H); wave(p, vec2(.156, -.988), .73 * s, .83, 4.4, .40, g, H); wave(p, vec2(-.809, -.588), .86 * s, .94, 1.3, .36, g, H);
    float a = .10 + .42 * uFall, b = .10 + .42 * uRise;                    // the two pianos: one comes from the left, falling; one from the right, rising
    wave(p, vec2(.985, .174), 1.12 * s, 2.07, .7, a, g, H); wave(p, vec2(.819, -.574), 1.31 * s, 2.07, 3.3, a * .8, g, H);
    wave(p, vec2(-.966, .259), 1.05 * s, 1.24, 5.2, b, g, H); wave(p, vec2(-.707, -.707), 1.24 * s, 1.24, 2.6, b * .8, g, H); }
  float focus(vec2 x, float s){ vec2 g; vec3 H; vec2 p = x; waves(p, s, g, H); p = x - g; waves(p, s, g, H); p = x - g; waves(p, s, g, H);
    float d = (1. + H.x) * (1. + H.z) - H.y * H.y; return 1. / (abs(d) + .16); }
  // each figure of the two pianos sends one bright front over the sand: a fall from left to right, a rise from right to left (uFront: x, how bright, its way)
  float fronts(vec2 p){ float s = 0., u = p.x + .28 * p.y; for (int i = 0; i < 4; i++){ vec4 f = uFront[i]; if (f.y <= 0.) continue; float x = (u - f.x) * f.z; s += f.y * (x > 0. ? exp(-x * x * .05) : exp(-x * x * .0045)); } return s; }
  float caustic(vec2 x){ float a = focus(x, .62), b = focus(x * mat2(.8, .6, -.6, .8) + 31., 1.18); return a * (.45 + .5 * b) * .62 * (.66 + fronts(x)); }
  // the great chords: a shell of pressure from the whale's belly, out through everything
  float shell(vec3 P){ float s = 0.; for (int i = 0; i < ${SURGES}; i++){ if (uSuK[i] <= 0.) continue; float d = distance(P, uSu[i].xyz), x = (d - uSu[i].w) / (4. + .05 * uSu[i].w); s += uSuK[i] * smoothstep(8., 40., uSu[i].w) * (x > 0. ? exp(-x * x * 2.) : exp(-x * x * .22)); } return s; }
  float whaleShade(vec3 P){ if (uWOn < .5) return 1.; float m = 1.; for (int i = 0; i < ${WPTS - 1}; i++){ vec4 a = uWh[i], b = uWh[i + 1]; float up = (a.y + b.y) * .5 - P.y; if (up < 0.) continue; vec2 q = P.xz + LD.xz / LD.y * up, ab = b.xz - a.xz; float u = clamp(dot(q - a.xz, ab) / dot(ab, ab), 0., 1.), r = mix(a.w, b.w, u), soft = 1.5 + up * .12; m = min(m, mix(1., smoothstep(r - soft * .5, r + soft, distance(q, a.xz + ab * u)), smoothstep(0., 7., up))); } return mix(.10, 1., m); }
  // what the open water looks like in a direction: bright above, the avenue glowing far down the street, ink below
  vec3 seaCol(vec3 d){ float y = d.y; vec3 c = mix(vec3(.0050, .0265, .0370), vec3(.066, .215, .160), smoothstep(-.05, .85, y)); c = mix(c, vec3(.004, .010, .024), smoothstep(.08, -.45, y));
    float down = max(0., dot(normalize(vec3(d.x, d.y * 1.5 - .10, d.z)), vec3(0., 0., -1.))); c += vec3(.070, .175, .125) * pow(down, 6.) * .60 + vec3(.36, .42, .22) * pow(down, 40.) * .30;
    return c * (.14 + .86 * uLight); }
  vec3 seaFogK(vec3 c, vec3 P, float K){ vec3 v = P - cameraPosition; float l = length(v), d = l * K; v *= K; return c * exp(-d * vec3(.0125, .0042, .0050)) + seaCol(v / d) * (1. - exp(-max(0., d - 24.) * .0068)); }
  vec3 seaFog(vec3 c, vec3 P){ return seaFogK(c, P, 1.); }
  float gCaus, gShell = 1.;
  vec3 seaLit(vec3 P, vec3 N, vec3 V, vec3 A, float gloss){
    vec2 q = P.xz + LD.xz / LD.y * (P.y + 5.5); float sh = whaleShade(P), c = caustic(q); gCaus = c * sh;
    float nl = max(0., (dot(N, LD) + .22) / 1.22), deep = exp(-max(0., ${SURF.toFixed(1)} - P.y) * .0075);
    float bright = .08 + .506 * c * c + .30 * c; bright = bright < 1.2 ? bright : 1.2 + (bright - 1.2) / (1. + .42 * (bright - 1.2));      // (the brightest lines are held back: from above they burn out)
    vec3 key = vec3(1.05, .94, .62) * uLight * sh * deep * nl * bright;
    vec3 hemi = mix(vec3(.022, .042, .044), vec3(.050, .150, .145), .5 + .5 * N.y) * (.35 + .65 * uLight) * (.55 + .45 * sh);
    vec3 R = reflect(-V, N); float f = pow(max(0., 1. - max(0., dot(N, V))), 4.); vec3 s = seaCol(R) * (.12 + f) * gloss * 1.6 + vec3(.9, 1., .85) * pow(max(0., dot(R, LD)), 40.) * gloss * 2.2 * c * sh * uLight;
    float su = shell(P) * gShell; return A * (key * (1. + 2.2 * su) + hemi * (1. + 3. * su) + vec3(.20, .62, .46) * su * (.45 + .55 * abs(N.y))) + s; }`;

/* a material of the street. v: GLSL after w (world position) and n are set · f: GLSL that may change A (albedo), E (its own light), N, gloss, ao, alpha */
export function seaMat(U, { name = 'sea', color = 0xffffff, decl = '', vdecl = '', v = '', fdecl = '', f = '', uniforms = {}, haze = 1, ...opt } = {}){
  const m = new THREE.ShaderMaterial({ ...opt, fog: false,
    uniforms: { ...U, uColor: { value: new THREE.Color(color) }, ...uniforms },
    vertexShader: `varying vec3 vP, vN, vC; varying vec2 vUv; ${SEA_GLSL} ${decl} ${vdecl}
      void main(){ vec3 p = position, n = normal; vUv = uv; vC = vec3(1.);
      #ifdef USE_COLOR
        vC = color;
      #endif
      #ifdef USE_INSTANCING_COLOR
        vC *= instanceColor;
      #endif
        mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
        M = modelMatrix * instanceMatrix;
      #endif
        vec4 w = M * vec4(p, 1.); n = mat3(M) * n; ${v}
        vP = w.xyz; vN = n; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP, vN, vC; varying vec2 vUv; uniform vec3 uColor; ${SEA_GLSL} ${decl} ${fdecl}
      void main(){ vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vP), A = uColor * vC, E = vec3(0.); float gloss = .15, ao = 1., alpha = 1.; ${f}
        vec3 c = seaFogK(seaLit(vP, N, V, A, gloss) * ao + E, vP, ${typeof haze === 'number' ? haze.toFixed(2) : haze}); gl_FragColor = vec4(max(vec3(0.), c), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  m.name = name; return m;
}
/* rust, verdigris, weed and barnacles, by where a thing faces and how low it stands (GLSL for `f`) */
export const GROWN = /* glsl */`{ vec2 g = abs(N.y) > .6 ? vP.xz : vec2(vP.x + vP.z, vP.y); float a = fbm(g * .23), b = fbm(g * 1.1 + 9.), fn = vn(g * 5.3), str = fbm(vec2(g.x * 1.7, g.y * .16) + 21.), low = smoothstep(26., -5., vP.y), ledge = max(0., N.y);
  A *= .66 + .50 * b + .20 * fn; float weed = smoothstep(.36, .92, .62 * a + .38 * str + .16 * low + .34 * ledge + .10 * (fn - .5)); A = mix(A, vec3(.085, .185, .125) * (.75 + .5 * fn), weed * .72);
  float rust = smoothstep(.45, .85, str) * (1. - ledge); A = mix(A, A * vec3(1.25, .82, .58), rust * .5); A = mix(A, vec3(.44, .43, .35), smoothstep(.50, .90, b + .10 * low + .12 * (fn - .5)) * .22); }`;

/* THE DOME of water round the eye, and THE SURFACE overhead */
function cityTex(){ return canvasTex(3072, 768, (x, W, H) => {                 // azimuth × elevation (0 the rim, 90 straight up)
  const r = rng(505), Y = e => H * (1 - e / 90), g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f3ecca'); g.addColorStop(.28, '#cfe0bd'); g.addColorStop(.55, '#7fb0a0'); g.addColorStop(.76, '#c78f78'); g.addColorStop(.92, '#ee7f5c'); g.addColorStop(1, '#b85a48'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 170; i++){ const w = 120 + 320 * r(), h = 18 + 44 * r(), q = x.createRadialGradient(0, 0, 0, 0, 0, 1), k = r() < .5 ? '255,248,220' : '34,78,78', a = .10 + .16 * r(); q.addColorStop(0, `rgba(${k},${a})`); q.addColorStop(1, `rgba(${k},0)`); const cx = r() * W, cy = Y(26 + 60 * r()); for (const o of [-W, 0, W]){ x.save(); x.translate(cx + o, cy); x.scale(w, h); x.fillStyle = q; x.fillRect(-1, -1, 2, 2); x.restore(); } }   // (the sky goes all the way round)
  for (const [far, col, top0, top1] of [[1, '#3a5a5c', 26, 44], [0, '#0b1a20', 20, 62]]){ let u = 0; while (u < W - 1){ let w = far ? 40 + 60 * r() : 70 + 120 * r(); if (W - u - w < (far ? 40 : 70)) w = W - u; const a = (u / W - .5) * 2, side = Math.abs(Math.sin(a * Math.PI)), e = (top0 + (top1 - top0) * r()) * (.42 + .58 * side), y = Y(e);
    x.fillStyle = col; x.fillRect(u, y, w, H - y);
    if (!far){ x.fillRect(u + w * .2, y - 16, w * .3, 18); if (r() < .45){ const tx = u + w * .62; x.fillRect(tx, y - 34, 26, 24); x.beginPath(); x.moveTo(tx - 3, y - 34); x.lineTo(tx + 13, y - 50); x.lineTo(tx + 29, y - 34); x.fill(); x.fillRect(tx + 3, y - 12, 3, 14); x.fillRect(tx + 20, y - 12, 3, 14); } }
    for (let q = y + 10; q < H - 6; q += far ? 11 : 17) for (let p = u + 7; p < u + w - 9; p += far ? 9 : 14) if (r() < (far ? .22 : .34)){ x.fillStyle = r() < .82 ? (r() < .5 ? '#ffcf83' : '#ffb35e') : '#bfe8e2'; x.fillRect(p, q, far ? 4 : 7, far ? 6 : 10); }
    u += w + (W - u - w < 1 ? 0 : far ? 2 : 6 * r()); } }
  const neon = (u, e, w, h, c) => { const y = Y(e); x.save(); x.shadowColor = c; x.shadowBlur = 40; x.fillStyle = c; x.globalAlpha = .9; x.fillRect(u, y, w, h); x.shadowBlur = 90; x.fillRect(u, y, w, h); x.restore(); x.fillStyle = '#fff2e6'; for (let i = 0; i < Math.max(w, h) / 26; i++) h > w ? x.fillRect(u + w * .28, y + 8 + i * 26, w * .44, 15) : x.fillRect(u + 8 + i * 26, y + h * .28, 15, h * .44); };
  [[210, 34, 30, 190, '#ff5a4a'], [520, 20, 210, 34, '#ffa23c'], [820, 30, 26, 150, '#ff6f91'], [1190, 17, 170, 30, '#ff5a4a'], [1700, 22, 28, 130, '#ffb347'], [1980, 31, 34, 180, '#ff4f63'], [2330, 19, 230, 34, '#54e0d0'], [2720, 34, 28, 200, '#ffa23c']].forEach(a => neon(...a));
}, { repeat: [1, 1] }); }

export function makeWater(U){
  const group = new THREE.Group(), own = [cityTex()]; group.name = 'aquarium:water';
  const still = m => { m.frustumCulled = false; m.userData.boxes = []; m.matrixAutoUpdate = false; group.add(m); return m; };
  const dome = still(new THREE.Mesh(new THREE.SphereGeometry(600, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: U,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }`,
    fragmentShader: `varying vec3 vD; ${SEA_GLSL} void main(){ gl_FragColor = vec4(seaCol(normalize(vD)), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }))); dome.renderOrder = -20;
  // the surface: its slope is slow swell, a chop, and a ring for every note that has come up
  const g = new THREE.CircleGeometry(620, 72).rotateX(Math.PI / 2).translate(0, SURF, 0);
  const top = still(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { ...U, uCity: { value: own[0] }, uSign: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 vP; uniform sampler2D uCity; uniform vec4 uCRing[${RINGS}]; ${SEA_GLSL}
      void main(){ vec3 v = vP - cameraPosition; float D = length(v); vec3 d = v / D; if (cameraPosition.y > ${SURF.toFixed(1)}) discard;
        vec2 g1, g2; vec3 H; waves(vP.xz * .30, 1., g1, H); waves(vP.xz * .92 + 17., 1., g2, H); vec2 s = (g1 * .030 + g2 * .020) * (.7 + .5 * uFall + .5 * uRise); float crest = 0.;
        for (int i = 0; i < ${RINGS}; i++){ vec4 q = uCRing[i]; if (q.z <= 0.) continue; vec2 e = vP.xz - q.xy; float r = length(e) + .001, x = r - q.w * 7.5, w = 1.6 + q.w * .9, k = exp(-x * x / (w * w)) * q.z; s += e / r * k * .34 * cos(x * 1.9); crest += k * exp(-q.w * .5); }
        s /= 1. + D * .006; vec3 n = normalize(vec3(-s.x, 1., -s.y)), o = refract(d, -n, 1.33), c; float ci = max(0., dot(d, n));
        vec3 r = reflect(d, -n); vec3 mir = seaCol(r) * 1.15 + vec3(.20, .30, .22) * uLight * smoothstep(.0, -.5, r.y) * (.5 + .8 * vn((vP.xz + r.xz * 40.) * .12)) * .5;
        if (dot(o, o) < .01) c = mir; else { float ct = max(0., dot(o, n)), fa = (1.33 * ci - ct) / (1.33 * ci + ct), fb = (ci - 1.33 * ct) / (ci + 1.33 * ct), F = .5 * (fa * fa + fb * fb);
          float el = asin(clamp(o.y, 0., 1.)) / 1.5708, az = atan(o.x, -o.z) / 6.28318 + .5; vec3 sky = textureLod(uCity, vec2(az, el), .6).rgb; sky = mix(sky, vec3(.90, .84, .60) * (.70 + .22 * vn(o.xz * 5. + uT * .02)), smoothstep(.50, .74, el)); sky = sky * sky * .92 + sky * .10; float rim = smoothstep(.0, .05, ct);
          c = mix(mir, sky * (.35 + .95 * uLight) * vec3(1.05, 1.12, 1.02), (1. - F) * rim) + vec3(.9, .25, .1) * (1. - smoothstep(.0, .10, ct)) * .10 + vec3(.1, .35, .5) * smoothstep(.06, .14, ct) * (1. - smoothstep(.14, .24, ct)) * .12; }
        c += vec3(.75, 1., .85) * crest * (.25 + .5 * uLight) * .55;
        vec3 f = seaFog(c, vP); gl_FragColor = vec4(mix(f, c, .45 * smoothstep(.5, .8, d.y)), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }))); top.name = 'aquarium:surface'; top.renderOrder = -10;

  // THE SHAFTS: light with something in it, slanting down through the water
  const r = rng(77), N = 12, sh = new THREE.PlaneGeometry(1, 1, 1, 1).translate(0, .5, 0), im = new THREE.InstancedMesh(sh, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: U,
    vertexShader: `varying vec2 vUv; varying vec3 vP; varying float vS; ${SEA_GLSL} void main(){ vUv = uv; vec4 b = instanceMatrix * vec4(0., 0., 0., 1.); vS = b.x * 1.7 + b.z; float wid = instanceMatrix[0][0]; vec3 to = cameraPosition - b.xyz; vec2 side = normalize(vec2(to.z, -to.x));
      float h = uv.y * ${(SURF + 5).toFixed(1)}; vec3 w = vec3(b.x, -5.5, b.z) + vec3(LD.x / LD.y * h * 1.5, h, LD.z / LD.y * h); w.xz += side * position.x * wid * (1.25 - .5 * uv.y); vP = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vP; varying float vS; ${SEA_GLSL} void main(){ // (three beams of different strength in each, none with an edge; they thin out toward the sand and dissolve near the lens)
      float a = 0.; for (int i = 0; i < 3; i++){ float q = float(i), c = .24 + .26 * q + .09 * (h21(vec2(vS, q)) - .5) + .02 * sin(uT * .21 + vS + q * 2.), w = .055 + .055 * h21(vec2(q + 3., vS)), x = (vUv.x - c) / w; a += exp(-x * x) * (.45 + .75 * h21(vec2(vS + 7., q))); } a *= smoothstep(0., .16, vUv.x) * smoothstep(1., .84, vUv.x);
      float k = (.35 + .9 * vn(vec2(vUv.x * 7. + vS, uT * .16 + vS)) * (.55 + .8 * vn(vec2(vUv.x * 19. - vS, uT * .27)))) * (.55 + .9 * vn(vec2(vUv.y * 5. - uT * .07, vS + vUv.x * 2.))); float near = smoothstep(25., 72., distance(vP, cameraPosition));
      a *= k * 1.35 * smoothstep(0., .62, vUv.y) * smoothstep(.97 - .40 * uSink, .62 - .40 * uSink, vUv.y) * near * uLight * uLight * whaleShade(vP) * (.8 + .5 * uFall + .3 * uRise) * (1. + 1.6 * shell(vP)); gl_FragColor = vec4(vec3(.62, .78, .46) * a * .27 * exp(-distance(vP, cameraPosition) * .004), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }), N);
  const spots = [[-30, -48, 13], [-12, -56, 9], [8, -46, 12], [24, -62, 16], [44, -36, 10], [-50, -20, 11], [-6, -92, 22], [40, -104, 20], [-42, -110, 24], [16, 2, 6], [-24, 14, 6], [-1, -34, 7]];
  const M = new THREE.Matrix4(); for (let i = 0; i < N; i++) im.setMatrixAt(i, M.makeScale(spots[i][2], 1, 1).setPosition(spots[i][0], 0, spots[i][1])); still(im); im.renderOrder = 6; im.name = 'aquarium:shafts';

  // MARINE SNOW: a box of it that goes where the eye goes, sinking and carried by the common swell
  const n = 2600, pos = new Float32Array(n * 3), sz = new Float32Array(n); for (let i = 0; i < n; i++){ pos[3 * i] = r() * 90; pos[3 * i + 1] = r() * 60; pos[3 * i + 2] = r() * 90; sz[i] = .35 + r() ** 5 * 1.6; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
  const uPx = { value: 360 }; const snow = still(new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { ...U, uPx },
    vertexShader: `attribute float aS; uniform float uPx; varying float vA; ${SEA_GLSL} void main(){ vec3 B = vec3(90., 60., 90.), p = position; float h = fract(position.x * 7.3); p.y -= uT * (.35 + .5 * h); p.x += uLean * 1.1 + sin(uT * .31 + h * 40.) * .8; p.z += cos(uT * .23 + h * 60.) * .8 + uT * .12; p = mod(p - cameraPosition, B) - B * .5 + cameraPosition; float d = distance(p, cameraPosition); vA = smoothstep(45., 22., d) * smoothstep(1.2, 5., d) * step(-5.4, p.y) * whaleShade(p) * (.25 + .75 * uLight) * (1. + 3.5 * shell(p));
      vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(1., aS * .085 * uPx * projectionMatrix[1][1] / -v.z); vA *= min(1., aS * .085 * uPx * projectionMatrix[1][1] / -v.z); }`,
    fragmentShader: `varying float vA; void main(){ vec2 q = gl_PointCoord - .5; float a = smoothstep(.25, .02, dot(q, q)) * vA; gl_FragColor = vec4(vec3(.62, .85, .74) * a * .55, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }))); snow.renderOrder = 7;

  // THE WATER BEFORE THE LENS: what the first metres of it scatter back. It is thin, and it only shows on what is black: lacquer under
  // water is never black, it is the sea's own colour. Drawn over everything, added
  { const veil = still(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, uniforms: U,
      vertexShader: `varying vec3 vD; void main(){ vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1., 1.); vD = transpose(mat3(viewMatrix)) * (v.xyz / v.w); gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `varying vec3 vD; ${SEA_GLSL} void main(){ vec3 d = normalize(vD); gl_FragColor = vec4((vec3(.0035, .0140, .0125) + seaCol(d) * .055) * (.45 + .55 * uLight), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }))); veil.renderOrder = 60; veil.name = 'aquarium:veil'; }

  // THE BUBBLES: each is a note of the tune on its way up (aquarium-score.js)
  const uBub = { value: Array.from({ length: BUBBLES }, () => new THREE.Vector4()) };
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { ...U, uBub },
    vertexShader: `uniform vec4 uBub[${BUBBLES}]; varying vec3 vP, vN; varying float vK, vY; ${SEA_GLSL} void main(){ vec4 b = uBub[gl_InstanceID]; vK = b.z; vY = 1. - smoothstep(.10, .24, b.y); float up = b.y, h = mix(7.5, ${SURF.toFixed(1)}, up), r = b.z * (.62 + .55 * up); vec3 sq = vec3(1. + .10 * sin(uT * 5. + b.w), 1. - .14 * sin(uT * 5. + b.w) - .22 * up, 1.);
      vec3 c = vec3(uBelt.x + b.x * 9.5 * (1. + .5 * up) + sin(uT * 1.7 + b.w) * (.3 + .9 * up), h, uBelt.y + 4.6 + cos(uT * 1.4 + b.w * 1.3) * (.2 + .9 * up)); vP = c + position * sq * r; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: `varying vec3 vP, vN; varying float vK, vY; ${SEA_GLSL} void main(){ if (vK <= 0.) discard; vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float f = max(0., 1. - max(0., dot(N, V))); vec3 R = reflect(-V, N);
      float rim = pow(f, 3.2), spec = pow(max(0., dot(R, LD)), 60.) + .35 * pow(max(0., dot(refract(-V, N, .8), -LD)), 14.); vec3 c = vec3(.72, 1., .92) * rim * (.45 + .6 * uLight) + vec3(1., 1., .92) * spec * 1.5; c = c * (1. + 1.6 * vY) + vec3(1., .86, .55) * vY * (.16 + .5 * rim); gl_FragColor = vec4(seaFog(c + seaCol(R) * .5, vP), clamp(.10 + rim * .9 + spec, 0., 1.));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }), BUBBLES);
  for (let i = 0; i < BUBBLES; i++) bub.setMatrixAt(i, M.identity()); still(bub); bub.renderOrder = 8; bub.name = 'aquarium:bubbles';
  return { group, uBub, px(v){ uPx.value = v; }, dispose(){ own.forEach(t => t.dispose()); } };
}
