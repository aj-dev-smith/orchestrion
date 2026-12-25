import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CLOTH, V } from './loom-score.js';
import { COMMON, COMMON_V, PATH, S_MAX, S_ROOF, BAY, pathAt } from './loom-light.js';
/* ============================================================
   WHAT IS WOVEN: the cloth (the score, sung), the warp (the score, coming), the four shuttles that turn one
   into the other, and the threads that run from the machines and the bobbins to those shuttles.
   Everything is placed by loom-score.js; nothing here keeps a state.
   ============================================================ */
export const RAILS = [[25.0, -36.5], [24.15, -35.7], [23.3, -34.9], [22.45, -34.1]];   // the four shuttles' own rails [y, z], stepped down to the front
/** how far the cloth hangs under its path at (x, s) */
export const sag = (x, s) => { const k = Math.min(1, Math.max(0, (s - 12) / 40)), z = s < S_ROOF ? 0 : PATH.ZC + s - S_ROOF; return k * (1.5 * (1 - (x / CLOTH.HALF) ** 2) + (s < S_ROOF ? .9 * k : .9 + 1.1 * Math.sin(Math.PI * (z - PATH.ZC) / BAY) ** 2)); };

function clothGeometry(){
  const nx = 28, ns = 460, p = [], n = [], sx = [], sg = [], ix = [], q = [0, 0, 0];
  for (let j = 0; j <= ns; j++){ const s = S_MAX * j / ns; pathAt(s, q); const ny = Math.sin(q[2]), nz = -Math.cos(q[2]);
    for (let i = 0; i <= nx; i++){ const x = CLOTH.HALF * (2 * i / nx - 1), d = sag(x, s); p.push(x, q[1] - ny * d, q[0] - nz * d); n.push(0, ny, nz); sx.push(x, s); sg.push(d); } }
  for (let j = 0; j < ns; j++) for (let i = 0; i < nx; i++){ const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(sx, 2)); g.setAttribute('aG', new THREE.Float32BufferAttribute(sg, 1)); g.setIndex(ix); return g;
}
const FOG = `\n#include <fog_pars_fragment>\n`;
export function makeCloth(light, { envMap } = {}){
  const group = new THREE.Group(); group.name = 'cloth'; const px = { value: 900 };
  const uni = extra => ({ ...light.u, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uPx: px, ...extra });

  /* ---- the cloth ---- */
  const cloth = new THREE.Mesh(clothGeometry(), new THREE.ShaderMaterial({ uniforms: uni({}), side: THREE.DoubleSide, transparent: true, depthWrite: true, fog: true, forceSinglePass: true,
    vertexShader: `attribute vec2 aS; attribute float aG; varying vec2 vS; varying vec3 vP, vN; ${COMMON_V}
      #include <fog_pars_vertex>
      void main(){ vS = aS; vN = normal; vec3 p = position; float free = smoothstep(0., 12., uClock.y - aS.y), loose = smoothstep(4., 40., aS.y) * free; float blow = blowAt(aS.y), taut = uStroke.x < 0. ? 0. : exp(-uStroke.x * .8) * smoothstep(0., .09, uStroke.x); p += normal * aG * max(1. - free, .62 * taut) + normal * free * (2.1 * blow - .8 * dot(strokeAt(aS.y), vec3(.6))) + normal * loose * (1. - .7 * taut) * (.32 * sin(aS.y * .16 - uTime * 1.1 + aS.x * .09) + .20 * sin(aS.y * .37 - uTime * 1.7 - aS.x * .21)); vP = p; vec4 mvPosition = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vS; varying vec3 vP, vN; ${FOG}
      ${COMMON}
      void main(){ float s = vS.y, x = vS.x; if (s < uClock.z || s > uClock.y || s < 0.) discard;
        float t = uClock.x - s / ${V.toFixed(4)}, m = t * ${V.toFixed(4)}; vec2 uv = scoreUV(x, t), cell = vec2(x / .25, m / .16), fw = fwidth(cell), dx = dFdx(uv), dy = dFdy(uv);
        float near = 1. - smoothstep(.22, .62, max(fw.x, fw.y)); vec2 ci = floor(cell) + .5, cf = fract(cell); vec2 uq = mix(uv, scoreUV(ci.x * .25, ci.y * .16 / ${V.toFixed(4)}), near);
        vec4 raw = textureGrad(uSA, uq, dx, dy), d = dyeOf(raw), k = textureGrad(uSB, uq, dx, dy); float dyed = smoothstep(.12, .62, d.a), rim = k.r * (1. - dyed);
        vec3 vv = normalize(cameraPosition - vP); float inside = step(dot(vv, vN), 0.), sd = max(dot(-vv, uSun), 0.);
        d.rgb *= mix(1., leadOf(raw), 1. - smoothstep(18., 34., s));                              // (the newest cloth: the voice with the subject in front)
        // relief: a weft-faced weave where there is dye, open gauze where nobody sings
        float over = mod(ci.x + ci.y, 2.), rib = sin(3.1416 * cf.y), war = sin(3.1416 * cf.x), relief = mix(1., .58 + .52 * rib * (.72 + .28 * war) + .12 * over, near);
        float hole = near * (1. - max(smoothstep(.18, .34, .5 - abs(cf.x - .5)), smoothstep(.22, .36, .5 - abs(cf.y - .5)))) ;
        float slub = .90 + .16 * lh(vec2(ci.y, 3.)) * near + .10 * ln(vec2(x * .5, m * .35));
        // light: from under it, the sun comes through; from over it, it lies on it
        float phase = mix(.62 * max(dot(vN, uSun), 0.) + .30, .50 + .42 * pow(sd, 5.) + 1.5 * (1. - .7 * min(uAll, 1.)) * pow(sd, 60.), inside); vec3 lit = uSunC * phase + vec3(.10, .115, .15) * (1. - .55 * uDusk);
        vec3 linen = hourly(vec3(.21, .165, .15)) * mix(1.5, 1., inside), c = linen * lit * .42;
        c = mix(c, d.rgb * (lit + uSunC * .30 * inside) * mix(.8, 1.45, inside) * mix(.55, 1.45, k.r) * relief, dyed);
        // while a subject runs, the old cloth stands back and the old subjects answer
        vec2 r2 = relit2(t); float rt = r2.x, rl = k.r * rt, old = smoothstep(4., 16., s); c *= mix(1., mix(.32, .20, k.r), uDim * old * (1. - min(1., rl * 2.8))); float selv = smoothstep(29.1, 29.4, abs(x)), gd = k.g * mix(1. - dyed * .85, 1., selv);
        c = mix(c, uGold * lit * .95, clamp(rim * mix(.55, 1.2, near), 0., 1.) * mix(1., .55, uDim * old * (1. - min(1., rl * 2.)))); c = mix(c, uGold * vec3(1., .74, .34) * (lit * .7 + .2), clamp(gd * 1.7, 0., 1.)); c = mix(c, c * .55 + uGold * lit * .22, k.b * .5 * (1. - dyed));
        float halo = r2.y > .01 ? smoothstep(.015, .30, textureLod(uSB, uv, 5.7).r) * r2.y : 0.; c += (rl * (uGold * .9 * (1. - .85 * dyed) + d.rgb * dyed * 2.6) + mix(mix(uGold * vec3(1., .72, .40), dyeOf(textureLod(uSA, uv, 4.6) * 3.).rgb, .45) * 3.2, d.rgb * 3.4, dyed) * halo) * (.65 + .35 * (1. - uDusk)); float bl = blowAt(s); vec3 sk = strokeAt(s); c *= 1. + 1.0 * bl; c += (uGold * .05 + d.rgb * dyed * .35) * bl + uGold * .42 * crestAt(s) + sk * .13 + (d.rgb * .55 + sk * .5) * dyed * max(sk.r, max(sk.g, sk.b));
        c += d.rgb * dyed * max(-uWarm, 0.) * .34;                                               // (in the grey, the thread keeps a light of its own)
        float hot = exp(-s / 1.5) + .28 * exp(-s / 7.); c += dyed * hot * (d.rgb * 1.2 + .03); c *= slub; c = held(c, mix(1.7, 1.15 + .7 * r2.y * k.r, dyed));
        c = mix(c, c * .8 + vec3(.30, .22, .11) * lit * .5, selv * (1. - step(.3, k.g)));
        float a = mix(.86, .985, max(max(dyed, clamp(rim * 1.6, 0., 1.)), max(selv * .9, k.g))); a *= 1. - hole * (1. - max(dyed, selv) * .92);
        gl_FragColor = vec4(c, a);
        #include <fog_fragment>
      }` }));
  cloth.frustumCulled = false; cloth.renderOrder = -6; cloth.name = 'the cloth'; cloth.userData.boxes = []; group.add(cloth);

  /* ---- the warp: every fourth of a unit a thread, half of them up and half down, changing places on the beat ---- */
  const NT = Math.round(CLOTH.W / .25) + 9, seg = 30, wp = [], wi = [];
  for (let j = 0; j <= seg; j++) wp.push(-1, j / seg, 0, 1, j / seg, 0); for (let j = 0; j < seg; j++){ const a = j * 2; wi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const wg = new THREE.InstancedBufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setIndex(wi); wg.instanceCount = NT;
  wg.setAttribute('aI', new THREE.InstancedBufferAttribute(Float32Array.from({ length: NT }, (_, i) => i), 1));
  const wu = { uShed: { value: 0 }, uSx: { value: new THREE.Vector4() }, uSa: { value: new THREE.Vector4() } };
  const warp = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: uni(wu), side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: true, forceSinglePass: true,
    vertexShader: `attribute float aI; uniform float uShed, uPx, uTime; uniform vec4 uSx, uSa; varying vec3 vP; varying float vA, vI; varying vec4 vG;
      #include <fog_pars_vertex>
      void main(){ float u = position.y, y = mix(-1.2, ${PATH.YF.toFixed(1)}, u), x = (aI - ${((NT - 1) / 2).toFixed(1)}) * .25, odd = mod(aI, 2.) * 2. - 1.; vI = aI;
        float hed = y < 11.5 ? smoothstep(-1.2, 11.5, y) : 1. - (y - 11.5) / 14.5; vec4 dx = (x - uSx) / .9; vG = uSa * exp(-dx * dx);
        vec3 p = vec3(x, y, ${PATH.ZW.toFixed(1)} + odd * uShed * hed * 1.5 - (1. - u) * 1.5); p.x += dot(vG, vec4(1.)) * .13 * sin(uTime * 74. + aI * 2.) * sin(3.1416 * u);
        vec4 mvPosition = viewMatrix * vec4(p, 1.); float one = -mvPosition.z * 2. / (projectionMatrix[1][1] * uPx), w = max(.032, one * .55); vA = min(1., .036 / w); mvPosition.x += position.x * w; vP = p; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vP; varying float vA, vI; varying vec4 vG; ${FOG}
      ${COMMON}
      void main(){ float s = vP.y - ${PATH.YF.toFixed(1)}, t = uClock.w - s / ${V.toFixed(4)}; float x = (vI - ${((NT - 1) / 2).toFixed(1)}) * .25; vec2 uv = scoreUV(x, t); vec4 raw = texture2D(uSA, uv), d = dyeOf(raw), k = texture2D(uSB, uv);
        vec3 vv = normalize(cameraPosition - vP); float sd = max(dot(-vv, uSun), 0.); vec3 lit = uSunC * (.52 + .7 * pow(sd, 4.)) + vec3(.10, .115, .14) * (1. - .5 * uDusk);
        d.rgb *= mix(1., leadOf(raw), smoothstep(-17., -5., s)); float come = exp(s / 9.), jit = smoothstep(.15, .7, d.a + .25 * (lh(vec2(vI, floor(t * 9.))) - .5)); vec3 c = vec3(.60, .53, .43) * lit * (.82 + .3 * lh(vec2(vI, 7.))) * mix(1., .58, smoothstep(-15., -4., s)) * (1. - .86 * uCalm * smoothstep(3., -3., s)); c = hourly(c);
        c = mix(c, (d.rgb * (1.5 + 1.5 * come + .9 * exp(s / 1.1)) + .015) * (lit * .8 + .32) * (1. - .55 * uCalm * smoothstep(-2., -8., s)), jit * (.86 + .12 * come)); c = mix(c, uGold * (lit * 1.1 + .15), k.r * (1. - jit) * clamp(.25 + 1.1 * come, 0., 1.) * (1. - .7 * uCalm)); c += (uDye[0] * vG.x + uDye[1] * vG.y + uDye[2] * vG.z + uDye[3] * vG.w) * (.3 + .6 * exp(s / 7.)); c = held(c, mix(1.6, 1.15, jit));
        gl_FragColor = vec4(c, vA * .95);
        #include <fog_fragment>
      }` }));
  warp.frustumCulled = false; warp.renderOrder = -7; warp.name = 'the warp'; warp.userData.boxes = []; group.add(warp);

  /* ---- the threads: from a machine (or a bobbin) to its shuttle ---- */
  const MAX = 24, S2 = 44, tp = [], ti = []; for (let j = 0; j <= S2; j++) tp.push(-1, j / S2, 0, 1, j / S2, 0); for (let j = 0; j < S2; j++){ const a = j * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const tg = new THREE.InstancedBufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setIndex(ti); tg.instanceCount = MAX; tg.setAttribute('aI', new THREE.InstancedBufferAttribute(Float32Array.from({ length: MAX }, (_, i) => i), 1));
  const vecs = () => Array.from({ length: MAX }, () => new THREE.Vector3(0, -50, 0)), tu = { uA: { value: vecs() }, uB: { value: vecs() }, uC: { value: vecs() }, uK: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) } };
  const threads = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: uni(tu), side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: true, forceSinglePass: true,
    vertexShader: `attribute float aI; uniform vec3 uA[${MAX}], uB[${MAX}], uC[${MAX}]; uniform vec4 uK[${MAX}]; uniform float uPx, uTime; varying vec3 vC; varying float vA, vU, vE;
      #include <fog_pars_vertex>
      vec3 at(int i, float u){ vec4 k = uK[i]; vec3 p = mix(uA[i], uB[i], u); float b = u * (1. - u) * 4.; p.y -= b * k.y; float w = k.x * sin(3.1416 * 3. * u) * sin(uTime * 61. + aI) + k.x * .7 * sin(3.1416 * 7. * u - uTime * 40.); p.y += w * b * .42; p.x += w * b * .16; return p; }
      void main(){ int i = int(aI + .5); float u = position.y; vec3 p = at(i, u), q = at(i, min(1., u + .01)), o = at(i, max(0., u - .01)); vec4 mvPosition = viewMatrix * vec4(p, 1.); vec2 d = normalize((viewMatrix * vec4(q - o, 0.)).xy + 1e-6);
        float one = -mvPosition.z * 2. / (projectionMatrix[1][1] * uPx), w0 = uK[i].z, w = max(w0, one * .6); vA = min(1., w0 * 1.25 / w) * step(1e-4, w0); mvPosition.xy += vec2(-d.y, d.x) * position.x * w; vC = uC[i] * (.42 + uK[i].w); vU = u; vE = position.x; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vC; varying float vA, vU, vE; ${FOG}
      void main(){ gl_FragColor = vec4(vC * (1.15 - .5 * vE * vE), vA);
        #include <fog_fragment>
      }` }));
  threads.frustumCulled = false; threads.renderOrder = -4; threads.name = 'the threads'; threads.userData.boxes = []; group.add(threads);

  /* ---- the shuttles ---- */
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a30, roughness: .38, metalness: .05, envMap, envMapIntensity: .8 }), brass = new THREE.MeshStandardMaterial({ color: 0xe0ac58, roughness: .25, metalness: .9, envMap, envMapIntensity: 1.3, emissive: 0x4a2c08, emissiveIntensity: .6 });
  const prof = Array.from({ length: 25 }, (_, i) => { const u = i / 24 * 2 - 1; return new THREE.Vector2(.62 * (1 - Math.abs(u) ** 2.6) ** .62 + .004, u * 2.35); });
  const hull = new THREE.LatheGeometry(prof, 28).rotateZ(Math.PI / 2).scale(1, .72, 1), tip = new THREE.ConeGeometry(.2, .75, 20).rotateZ(-Math.PI / 2).translate(2.55, 0, 0), tip2 = tip.clone().rotateY(Math.PI), slot = new RoundedBoxGeometry(2.7, .5, .74, 3, .16).translate(0, .26, 0), cop = new THREE.CylinderGeometry(.33, .33, 2.3, 20).rotateZ(Math.PI / 2).translate(0, .36, 0);
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b120a, roughness: .8 });
  const sh = [0, 1, 2, 3].map(i => { const g = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffffff, emissiveIntensity: 1, roughness: .7 }); for (const [ge, ma] of [[hull, wood], [tip, brass], [tip2, brass], [slot, dark], [cop, cm]]){ const m = new THREE.Mesh(ge, ma); m.userData.boxes = []; g.add(m); } g.position.set(0, RAILS[i][0], RAILS[i][1]); group.add(g); return { g, cm }; });
  return { group, warp: wu, threads: tu, shuttles: sh, MAX, px, cloth };
}
