import * as THREE from 'three';
/* ============================================================
   THE STREET's light. A room owns no lamps the renderer knows of, so the city lights itself: ONE set of uniforms (makeU)
   and one GLSL function (cityLight) shared by everything that is built here: cloud and street bounce, the gas lamps along
   the kerbs, the neon leaf, the passing train, and the two hands of the music washing over the walls.

   THE MIRROR'S TRICK: uMirror is 1 while the wet street's reflection is being drawn and 0 otherwise (nightstreet-street.js
   flips it). The same geometry therefore has two states: above, the right hand; below, the left. uAgree brings them together.
   ============================================================ */
export const NIGHT = { X: 46, KERB: 39.5, LAMP: { x: 41.6, y: 5.2, dz: 28, z0: 84, z1: -196 }, LEAF: [0, 46, -58.5], FOG: 0x0d1d22 };
const f = x => Number(x).toFixed(3);
export function makeU(){
  const v2 = n => Array.from({ length: n }, () => new THREE.Vector2());
  return { uMirror: { value: 0 }, uAgree: { value: 0 }, uAwake: { value: .2 }, uLamp: { value: 1 }, uLeaf: { value: 0 }, uTime: { value: 0 }, uStep: { value: 0 }, uFlood: { value: 0 },
    uWash: { value: v2(4) }, uStride: { value: new THREE.Vector2() }, uTr: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uR: { value: new Float32Array(24) }, uL: { value: new Float32Array(12) }, uShop: { value: new Float32Array(24) }, uShopC: { value: Array.from({ length: 24 }, () => new THREE.Vector3(1, .7, .4)) },
    uClimb: { value: new THREE.Vector2(-99, 0) }, uBand: { value: new THREE.Vector2(-99, 0) }, uDim: { value: 1 }, uLevel: { value: .7 }, uPane: { value: 1 }, uAxle: { value: 0 },
    uAtlas: { value: null }, uSil: { value: null }, uCut: { value: -99 } };
}
export const HEAD = /* glsl */`
  uniform float uMirror, uAgree, uAwake, uLamp, uLeaf, uTime, uStep, uFlood, uCut, uDim, uLevel, uPane, uAxle; uniform vec2 uWash[4], uStride, uClimb, uBand; uniform vec4 uTr[3];
  float sq(float x){ return x * x; }                                                           // (never pow(x, 2.): a negative base is undefined in GLSL)
  float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
  const vec3 WARM = vec3(1., .50, .175), GAS = vec3(.20, 1., .47), ROSE = vec3(1., .12, .24), NEON = vec3(1., .30, .10);
  // the whole storey at height y, for the runs and the falling octaves (0..1): under the climb's front, a hotter top row; or one band alone
  float rows(float y){ float c = uClimb.y * smoothstep(uClimb.x + 2.7, uClimb.x + 2.5, y) * (.62 + .9 * smoothstep(uClimb.x - 4.2, uClimb.x - 1., y)); return max(c, uBand.y * step(abs(y - uBand.x), 2.55) * 1.25); }
  vec3 lampLight(vec3 p, vec3 n){
    vec3 L = vec3(0.); float dz = p.z - ${f(NIGHT.LAMP.dz)} * floor(p.z / ${f(NIGHT.LAMP.dz)} + .5);
    for (int s = 0; s < 2; s++){ vec3 d = vec3((s == 0 ? -1. : 1.) * ${f(NIGHT.LAMP.x)} - p.x, ${f(NIGHT.LAMP.y)} - p.y, -dz); float r2 = dot(d, d); L += WARM * (max(dot(n, d) / sqrt(r2 + .01), 0.) * .92 + .08) * 34. / (r2 + 16.); }
    return L * uLamp;
  }
  vec3 cityLight(vec3 p, vec3 n){
    float up = n.y * .5 + .5, y = p.y + 5.5;
    vec3 L = mix(vec3(.30, .19, .10), vec3(.17, .30, .36), up) * .27;                       // the street from below, the low cloud from above
    L += vec3(.55, .30, .12) * exp(-y / 9.) * .42;                                          // the haze at the foot of the walls
    L *= .42 + .58 * uDim; L += lampLight(p, n);
    vec3 d = vec3(${NIGHT.LEAF.map(f).join(', ')}) - p; float r2 = dot(d, d); L += NEON * uLeaf * (max(dot(n, d) / sqrt(r2 + .01), 0.) * .8 + .12) * 1500. / (r2 + 900.);
    for (int i = 0; i < 3; i++){ vec3 e = uTr[i].xyz - p; float q = dot(e, e); L += vec3(1., .80, .52) * uTr[i].w * (max(dot(n, e) / sqrt(q + .01), 0.) * .9 + .1) * 150. / (q + 60.); }
    { vec3 e = vec3(0., 23.2, -47.6) - p; float q = dot(e, e); L += vec3(.62, .80, 1.) * uAxle * (max(dot(n, e) / sqrt(q + .01), 0.) * .9 + .1) * 60. / (q + 14.); }      // a wheel on the rail joint
    if (uMirror > .5) L *= mix(vec3(.30, .52, .56), vec3(1.), uAgree);                        // (the city below is a cooler, darker town until the two agree)
    float wr = 0.; for (int i = 0; i < 4; i++){ float q = (p.y - uWash[i].x) / 3.4; wr += uWash[i].y * exp(-q * q); } wr = wr / (1. + .5 * wr);                      // (a glow, however many notes are ringing: never a slab)
    float wall = smoothstep(.4, .7, abs(n.x)) * smoothstep(30., 44., abs(p.x)) * smoothstep(-210., -120., p.z), lq = (p.y - 1.) / 12., low = exp(-lq * lq);
    vec3 above = WARM * wr * 1.7 * uDim, below = (GAS * uStride.x * low * step(p.x, 0.) * 2.1 + ROSE * uStride.y * low * step(0., p.x) * 3.6) * uDim;
    vec3 both = above + WARM * (uStride.x + uStride.y) * low * .55 * uDim; L += wall * mix(uMirror > .5 ? below : above, both, uAgree);
    return L;
  }
  vec3 hazeC(vec3 p){ return vec3(.016, .038, .047) + vec3(.26, .13, .050) * exp(-max(p.y + 5.5, 0.) / 20.) * .34 + vec3(.05, .035, .02) * exp(-abs(p.x) / 40.) * smoothstep(-120., -700., p.z); }
  // a wall seen dead edge-on can hand its pixel a value from nowhere, and the bloom would make a black square of it
  vec3 sane(vec3 c){ return any(isnan(c)) || any(isinf(c)) ? vec3(.02, .04, .05) : clamp(c, 0., 24.); }
  vec3 haze(vec3 c, vec3 p){ float d = max(distance(cameraPosition, p) - 26., 0.); return mix(c, hazeC(p), 1. - exp(-pow(d * .0052, 1.15))); }
`;
/* the CITY material: everything that is built (nightstreet-kit.js writes it). aK = kind, slot, a, b:
   0 stone · 1 brick · 2 wet iron · 3 glazed brick · 4 painted wood · 5 a signboard (uv: the atlas) · 6 awning · 7 a lamp that burns
   8 a train window · 9 a far house (uv: windows across, storeys up) · 10 cloth on a line · 11 paving · 12 a chasing bulb · 13 dark glass */
export function cityMaterial(U){
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: /* glsl */`
      attribute vec3 color; attribute vec4 aK; centroid varying vec3 vW, vN; varying vec3 vC; varying vec4 vK; varying vec2 vU; uniform float uTime;
      void main(){ vec4 p = vec4(position, 1.); vec3 n = normal; float seed = 0.;
        if (aK.x > 9.5 && aK.x < 10.5){ float s = aK.z; p.z += s * (.5 * sin(uTime * 1.1 + p.x * .35 + aK.w) + .22 * sin(uTime * 2.3 + p.x * .9 + aK.w * 2.)); }
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n; seed = dot(instanceMatrix[3].xyz, vec3(.37, .11, .73));
        #endif
        vC = color;
        #ifdef USE_INSTANCING_COLOR
          vC *= instanceColor;
        #endif
        p = modelMatrix * p; vW = p.xyz; vN = normalize(mat3(modelMatrix) * n); vK = aK; if (aK.x > 7.5 && aK.x < 8.5) vK.w = seed; vU = uv; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: HEAD + /* glsl */`
      centroid varying vec3 vW, vN; varying vec3 vC; varying vec4 vK; varying vec2 vU; uniform sampler2D uAtlas, uSil; uniform float uR[24], uL[12], uShop[24]; uniform vec3 uShopC[24];
      void main(){
        int k = int(vK.x + .5); vec3 N = normalize(vN), V = normalize(cameraPosition - vW), alb = vC, E = vec3(0.); float spec = .10, gl = 18.;
        vec2 q = abs(N.x) > .6 ? vec2(vW.z, vW.y) : abs(N.y) > .6 ? vW.xz : vec2(vW.x, vW.y); vec2 fw = fwidth(q);
        float grime = .78 + .34 * n2(q * vec2(.9, .10)) - .22 * n2(q * .33 + 9.), wet = smoothstep(.35, .75, n2(q * vec2(1.3, .12) + 4.));
        if (k == 1 || k == 3){ vec2 s = k == 1 ? vec2(1.05, .40) : vec2(1.4, .62); float r = floor(q.y / s.y); vec2 b = vec2(q.x / s.x + .5 * mod(r, 2.), q.y / s.y), e = min(fract(b), 1. - fract(b)) * s;
          float fine = clamp(1. - max(fw.x, fw.y) / .16, 0., 1.), mort = smoothstep(.0, .05, min(e.x, e.y)), tint = h2(vec2(floor(b.x), r));
          alb *= mix(1., (.52 + .48 * mort) * (.76 + .48 * tint), fine); alb *= grime; spec = k == 3 ? .45 : .10 + .25 * wet; if (k == 1) alb *= 1. - .25 * wet; }
        else if (k == 0 || k == 11){ alb *= grime * (.9 + .2 * n2(q * 3.)); if (k == 11){ vec2 b = abs(fract(q / 3.4) - .5) * 3.4; alb *= mix(.45, 1., smoothstep(0., .07, 1.7 - max(b.x, b.y))); spec = .5; gl = 60.; } }
        else if (k == 2 || k == 12){ spec = .75; gl = 34.; alb *= .8 + .4 * n2(q * 2.); }
        else if (k == 4) alb *= .85 + .3 * n2(q * vec2(6., .4));
        else if (k == 6){ alb *= step(.5, fract(vU.x)) > .5 ? 1. : .0; alb += step(fract(vU.x), .5) * vec3(.62, .55, .43); alb *= grime; spec = .3; }
        else if (k == 13){ spec = 1.; gl = 90.; }
        else if (k == 10) alb *= .55 + .45 * sin(vW.x * 5. + .6 * sin(vW.y * 1.3)) * .6 + .35 * n2(vW.xy * vec2(7., .5));
        vec3 L = cityLight(vW, N);
        float fr = pow(clamp(1. - dot(N, V), 0., 1.), 4.);
        vec3 H = normalize(V + normalize(vec3(0., .5, 0.) + vec3(-sign(N.x) * .1, 0., 0.) + N)); 
        vec3 c = alb * L * 1.05 + spec * (fr * .55 + pow(max(dot(N, H), 0.), gl) * .10) * hazeC(vec3(vW.x, 4., vW.z)) * 2.2 + spec * wet * lampLight(vW, N) * .10;
        if (k == 5){ vec4 t = texture2D(uAtlas, vU); int s = int(vK.y + .5); float on = s < 24 ? uShop[s] : .3; c = t.rgb * (L * .8 + (.16 + 1.25 * on) * (s < 24 ? mix(vec3(1., .72, .42), uShopC[s], .25) : WARM)); }
        else if (k == 7) c = vC * vK.z * uLamp;
        else if (k == 12){ int s = int(vK.y + .5); float ph = fract((vU.x - floor(uStep * 4.)) / 3.); c += vec3(1., .72, .36) * (uShop[s] * (ph < .34 ? 1.7 : .16) + .05); }
        else if (k == 8){ vec2 w = fract(vU); float n = floor(vU.x) + floor(vK.w * 9.); vec4 sil = texture2D(uSil, vec2((mod(floor(h1(n * 3.7) * 8.), 8.) + clamp(w.x * 1.12 - .06, .01, .99)) / 8., clamp(w.y * .94 - .02, .005, .99) / 3.)); sil.a *= step(.22, h1(n * 7.3));      // (who rides the last train; some seats are empty)
         
          float fr2 = step(.05, w.x) * step(w.x, .95) * step(.05, w.y) * step(w.y, .96); c = mix(alb * .1, vec3(1., .56, .20) * (.44 + .66 * w.y) * mix(1., .06, sil.a), fr2); }
        else if (k == 9 && abs(N.y) < .5){ vec2 g = floor(vU), w = fract(vU); float r = h2(g + floor(vK.y)), on = smoothstep(.20, .24, w.x) * smoothstep(.80, .76, w.x) * smoothstep(.22, .26, w.y) * smoothstep(.82, .78, w.y), px = clamp(1. - fwidth(vU.x) * 1.4, 0., 1.);
          float a = r < .10 + .30 * uAwake + .55 * uAgree ? mix(.16, .55, uAgree) + mix(.26, .6, uAgree) * h1(r * 19.) : 0., b = r > .86 ? .3 : 0.; float flash = 0.; for (int i = 0; i < 4; i++){ float z = (vW.y - uWash[i].x) / 2.8; flash += uWash[i].y * exp(-z * z); } a += flash * step(.4, h1(r * 91.)) * 1.3; a = max(a * (1. - .85 * min(1., uBand.y * 1.3)), rows(vW.y) * step(.2, h1(r * 53.))); b += (vW.x < 0. ? uStride.x : uStride.y) * step(.4, h1(r * 37.)) * step(vW.y, 22.) * 1.2; a *= uDim * uPane; b *= uDim * uPane;
          vec3 A = WARM * a, B = mix(GAS, ROSE, step(0., vW.x)) * b; vec3 pick = uMirror > .5 ? mix(B, max(A, WARM * b), uAgree) : mix(A, max(A, WARM * b), uAgree);
          c = alb * grime * L + pick * smoothstep(uCut - 2., uCut + 2., vW.y) * mix(.26, on, px) * 1.1; }
        c = haze(c, vW); if (k == 7) c = max(c, vC * vK.z * uLamp * .5);
        gl_FragColor = vec4(sane(c), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  m.name = 'nightstreet:city'; return m;
}
/* a WINDOW (instanced, uv 0..1, facing +z of its instance): a pane with a room behind it. aW = right slot, left slot, seed, silhouette (−1 none) */
export function windowMaterial(U){
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: /* glsl */`
      attribute vec4 aW; varying vec4 vWn; varying vec2 vU; centroid varying vec3 vW, vT; varying vec3 vNn;
      void main(){ vec4 p = instanceMatrix * vec4(position, 1.); vec3 T = normalize(instanceMatrix[0].xyz), B = normalize(instanceMatrix[1].xyz), N = normalize(instanceMatrix[2].xyz);
        p = modelMatrix * p; vW = p.xyz; vec3 e = p.xyz - cameraPosition; vT = vec3(dot(e, T) / length(instanceMatrix[0].xyz), dot(e, B) / length(instanceMatrix[1].xyz), -dot(e, N) / 2.6); vNn = N; vU = uv; vWn = aW; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: HEAD + /* glsl */`
      varying vec4 vWn; varying vec2 vU; centroid varying vec3 vW, vT; varying vec3 vNn; uniform sampler2D uSil; uniform float uR[24], uL[12], uShop[24]; uniform vec3 uShopC[24];
      void main(){
        float sd = vWn.z, a = 0., b = 0., struck = 0.; int r = int(vWn.x + .5), l = int(vWn.y + .5); bool shop = vWn.x > 99.;
        // a: its light over the street (the right hand's) · b: in the wet street (the left's)
        // (while they disagree whoever is merely up keeps a low light, so that a struck row is news; when they agree nearly everybody is up)
        if (shop){ int s = r - 100; a = .20 + uShop[s] * 1.1; b = .10 + (l >= 0 ? uL[l] * 1.5 : 0.); }
        else { bool who = vWn.w > -.5; float up = sd < .06 + .30 * uAwake + .55 * uAgree ? mix(.05 + .10 * uAwake, .55, uAgree) + mix(.14 + .16 * uAwake, .60, uAgree) * h1(sd * 77.) : 0.;
          float dusk = smoothstep(.14, .52, uAwake); up *= .20 + .80 * smoothstep(.14, .46, uAwake); a = who ? (vWn.w < 7.5 ? mix(.24, .92, dusk) : mix(.16, .44, dusk) + .18 * uAgree) : up; b = sd > .80 && !who ? .20 : 0.;
          // a storey is 3.3 slots high: a little of the neighbours too, so that every note is somebody's whole row and only one row is the brightest
          if (vWn.x > -.5){ float n = max(uR[r], max(.62 * max(r > 0 ? uR[r - 1] : 0., r < 23 ? uR[r + 1] : 0.), .24 * max(r > 1 ? uR[r - 2] : 0., r < 22 ? uR[r + 2] : 0.))); a += n * (3.5 + 1.8 * uLevel); struck = n; }
          if (vWn.y > -.5) b += (uL[l] * 1.6 + (vW.x < 0. ? uStride.x : uStride.y) * 2.) * (.75 + .5 * uLevel);
          float q = rows(vW.y); a = max(a * (1. - .85 * min(1., uBand.y * 1.3)), q * 1.9); }
        a = min(a, mix(4.6, 2.7, uAgree)) * uDim * uPane; b *= uDim * uPane;
        vec3 dirT = vT; float zz = max(dirT.z, .02);
        vec2 back = vU + dirT.xy / zz * .55; vec2 cl = clamp(back, 0., 1.); float inside = step(abs(back.x - .5), .5) * step(abs(back.y - .5), .5);
        vec3 paper = mix(vec3(.85, .60, .36), vec3(.62, .66, .42), h1(sd * 13.)) * (.75 + .25 * step(.5, fract(cl.x * 7.)));
        vec2 lp = cl - vec2(.5, .80); float lampG = exp(-dot(lp, lp) * 26.);
        vec3 room = mix(vec3(.42, .27, .16), paper, inside) * (.45 + .55 * inside) + vec3(1., .8, .5) * lampG * .9;
        float bl = h1(sd * 31.) * .62 + .06; if (vWn.w > -.5) bl = 1.; if (shop) bl = 0.;
        float blind = smoothstep(1. - bl - .008, 1. - bl + .008, vU.y), hem = smoothstep(.025, .0, abs(vU.y - 1. + bl));
        vec3 cloth = vec3(1., .82, .56) * (.62 + .30 * exp(-dot(vU - .5, vU - .5) * 3.)) * (.95 + .05 * sin(vU.x * 120.)) * (1. - .35 * hem);
        if (shop){ float sh = fract(vU.y * 3.2), col = floor(vU.x * 15.), g = h2(vec2(col, floor(vU.y * 3.2) + sd * 40.)); float goods = step(sh, .20 + .55 * g) * step(.12, abs(fract(vU.x * 15.) - .5) * -1. + .5 + .06 * g) * step(vU.y, .93); room *= mix(1., .30 + .25 * g, goods); room *= 1. - .7 * smoothstep(.05, .03, sh); }
        float cur = h1(sd * 57.) > .45 && !shop ? smoothstep(.20, .24, abs(vU.x - .5) - .10 * (1. - vU.y) * (1. - vU.y) + .02) : 0.;
        vec3 lit = mix(room, cloth, blind); if (vWn.w < -.5) lit = mix(lit, vec3(.80, .52, .34) * (.55 + .25 * sin(vU.x * 70.)), cur * (1. - blind) * .8);
        if (vWn.w > -.5){ // somebody at the window (nightstreet-people.js). The dancers change their pose on every half beat; every other couple dances the other way round. A lamp stands behind the blind
          bool dances = vWn.w < 7.5; float n = dances ? mod(vWn.w + floor(uStep * 2.), 8.) : vWn.w - 8., ux = dances && mod(vWn.w, 2.) > .5 ? 1. - vU.x : vU.x; vec4 s = texture2D(uSil, vec2((n + clamp(ux, .012, .988)) / 8., ((dances ? 2. : 1.) + clamp(vU.y, .012, .988)) / 3.));
          vec2 lq = (vU - vec2(.5, .60)) * vec2(.8, 1.); lit = cloth * (.34 + 1.05 * exp(-dot(lq, lq) * 6.5)); lit = mix(lit, vec3(.050, .022, .014), s.a * .97); }
        vec3 tintA = shop ? vec3(1., .62, .28) : mix(vec3(1., .47, .14), vec3(1., .70, .34), h1(sd * 5.)), tintB = l >= 8 || (vWn.y < -.5 && vW.x > 0.) ? ROSE * 1.15 : GAS;
        tintA = mix(tintA, vec3(1., .88, .62), .75 * smoothstep(.25, .8, struck) * (1. - .6 * uAgree));      // (a struck row burns whiter than one that is merely up)
        float both = max(a, b); vec3 la = tintA * a, lb = tintB * b, ag = tintA * both;
        vec3 e = uMirror > .5 ? mix(lb, ag, uAgree) : mix(la, ag, uAgree);
        vec3 V = normalize(cameraPosition - vW); float fr = .06 + .94 * pow(clamp(1. - dot(V, vNn), 0., 1.), 4.);
        vec3 c = lit * (e * smoothstep(uCut - 2., uCut + 2., vW.y) + vec3(.020, .032, .040)) + vec3(.006, .014, .018) * (.6 + .9 * n2(vW.zy * .35 + vU)) + hazeC(vW) * fr * .9 + lampLight(vW, vNn) * .02 * h1(sd * 3.);
        c = haze(c, vW); gl_FragColor = vec4(sane(c), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  m.name = 'nightstreet:window'; return m;
}

/* what the machines stand on (nightstreet-footing.js), in the street's own light: tops are wet setts or planks, sides are the kind
   0 brownstone · 1 black iron · 2 the landing's planks. own = the street's uniforms (each machine's pool of light) */
export function footMaterial(U, own, kind, nPad){
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uPad: own.uPad, uPadC: own.uPadC, uN: own.uN }, vertexShader: /* glsl */`centroid varying vec3 vW, vN; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vW = p.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: HEAD + /* glsl */`centroid varying vec3 vW, vN; uniform vec3 uPad[${nPad}], uPadC[${nPad}]; uniform int uN;
      void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW), alb; bool top = N.y > .6; float spec; vec2 q = top ? vW.xz : vec2(abs(N.x) > .6 ? vW.z : vW.x, vW.y);
        float fine = clamp(1. - max(fwidth(q.x), fwidth(q.y)) / .2, 0., 1.), wet = smoothstep(.35, .65, n2(q * .55 + 3.));
        if (top && ${kind === 2 ? 'true' : 'false'}){ float b = q.x / .62, e = min(fract(b), 1. - fract(b)) * .62, t = h1(floor(b)); alb = vec3(.155, .095, .055) * (.6 + .7 * t) * (.7 + .5 * n2(q * vec2(9., .7))) * mix(1., smoothstep(.0, .05, e) * .8 + .2, fine); spec = .55; }
        else if (top){ vec2 s = vec2(q.x / 1.5, q.y / 1.0); s.x += .5 * mod(floor(s.y), 2.); vec2 e = min(fract(s), 1. - fract(s)) * vec2(1.5, 1.); alb = vec3(.150, .132, .112) * (.6 + .65 * h2(floor(s))) * (.75 + .4 * n2(q * 6.)) * mix(1., .25 + .75 * smoothstep(.0, .09, min(e.x, e.y)), fine); spec = .6; }
        else if (${kind === 0 ? 'true' : 'false'}){ float r = floor(q.y / .7); alb = vec3(.20, .135, .10) * (.75 + .4 * n2(q * 3.)) * (.8 + .3 * h1(r)); spec = .25; }
        else { alb = vec3(.040, .046, .044) * (.8 + .5 * n2(q * 3.)); spec = .8; }
        vec3 L = cityLight(vW, N), P = vec3(0.); for (int i = 0; i < ${nPad}; i++){ if (i >= uN) break; vec2 d = vW.xz - uPad[i].xy; float r = uPad[i].z; P += uPadC[i] * exp(-dot(d, d) / (r * r)); }
        P = mix(P, WARM * dot(P, vec3(.33)), .6) * uDim;
        float fr = pow(clamp(1. - dot(N, V), 0., 1.), 4.); vec3 R = reflect(-V, N), H = normalize(N + V);
        // the lit walls in the wet: warm low down, cloud above, a lamp's streak where it would stand
        vec3 env = mix(vec3(.62, .33, .13), vec3(.030, .055, .066), smoothstep(.0, .55, abs(R.y))) * (.55 + .45 * smoothstep(.2, .9, abs(R.x))) * (.4 + .6 * uLamp);
        vec3 c = alb * (L * 1.25 + P * (top ? 4.5 : 2.6)) + spec * (wet * .7 + .3) * env * (.05 + .75 * fr) + spec * lampLight(vW, H) * .035 * wet;
        c = haze(c, vW); gl_FragColor = vec4(sane(c), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  m.name = 'nightstreet:footing'; return m;
}
