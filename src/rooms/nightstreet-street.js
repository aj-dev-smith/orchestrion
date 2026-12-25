import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { HEAD, NIGHT } from './nightstreet-shade.js';
import { writer } from './nightstreet-kit.js';
import { KEYS } from './nightstreet-score.js';
/* THE WET STREET: a real mirror (three's Reflector: the whole set drawn once more, upside down, at reduced size) under
   asphalt, setts, tram rails and puddles. While that pass runs uMirror is 1, so the windows, the shops and the walls show
   the LEFT hand's city (nightstreet-shade.js); machines, marbles, the train and the sign are simply reflected. */
export const MAX_PAD = 20, SCALE = .6, STREET = { x: 300, z0: -960, z1: 420 };
const SHADER = { name: 'NightStreet', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main(){ vUv = textureMatrix * vec4(position, 1.); vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: HEAD + /* glsl */`
    uniform sampler2D tDiffuse; varying vec4 vUv; varying vec3 vW; uniform vec2 uTexel, uDrip[6]; uniform vec3 uPad[${MAX_PAD}], uPadC[${MAX_PAD}]; uniform int uN; uniform float uRain, uWetT, uRing; uniform vec4 uMark[2]; uniform vec3 uFront; uniform float uSheet, uEdge;
    // one ring of a drop: p from its centre, a its age 0..1 → the slope of the water
    vec2 ring(vec2 p, float a, float R){ float d = length(p), r = a * R, w = exp(-sq((d - r) * 5.)) * (1. - a) * (1. - a); return p / (d + .01) * w * sin((d - r) * 14.); }
    void main(){
      vec2 q = vW.xz; float dist = distance(cameraPosition, vW), far = smoothstep(60., 260., dist); vec3 V = normalize(cameraPosition - vW);
      // what is underfoot: asphalt, a strip of setts along the rails, wheel ruts
      float grain = n2(q * 5.) * .5 + n2(q * 17.) * .5, patchy = n2(q * .11 + 3.), low = n2(q * vec2(.16, .07) + 11.) * .62 + n2(q * vec2(.42, .20) + 5.) * .38;
      vec2 s = vec2(q.x / 1.3, q.y / .86); s.x += .5 * mod(floor(s.y), 2.); vec2 e = min(fract(s), 1. - fract(s)) * vec2(1.3, .86); float fine = clamp(1. - max(fwidth(q.x), fwidth(q.y)) / .22, 0., 1.);
      float ax = abs(q.x), setts = smoothstep(8.2, 8., ax) + smoothstep(34.8, 35., ax) * smoothstep(39.6, 39.4, ax); setts = max(setts, step(-67.5, q.y) * step(q.y, -39.5)); setts *= 1. - .75 * smoothstep(.62, .72, patchy);
      float joint = smoothstep(.0, .11, min(e.x, e.y)), tone = h2(floor(s)); vec3 asph = vec3(.030, .034, .038) * (.65 + .7 * grain), sett = vec3(.052, .050, .046) * (.55 + .8 * tone) * mix(1., .25 + .75 * joint, fine);
      vec3 alb = mix(asph, sett, setts); float rail = 0.; for (int i = 0; i < 2; i++){ float c = i == 0 ? 3.4 : 6.0; rail = max(rail, smoothstep(.17, .13, abs(ax - c)) - smoothstep(.05, .03, abs(ax - c - .11))); }
      // how wet: the low places are puddles, the ruts and the gutters too; from the last chord it is all one sheet
      // (the flood comes out of the drain and runs to the kerbs: uFront = the drain's x, z, how far it has got)
      float fd = distance(q, uFront.xy), fr0 = fd + (n2(q * .35) - .5) * 5., sheet = max(uSheet, uFront.z > 0. ? smoothstep(uFront.z + .5, uFront.z - 1.5, fr0) : 0.), edge = uFront.z > 0. ? exp(-sq((fr0 - uFront.z) / 1.7)) * uEdge : 0.;
      float rut = exp(-sq((ax - 15.5) / 2.2)) * .16 + smoothstep(37., 39.3, ax) * .3 + smoothstep(9., 4., ax) * .05; rut += .30 * exp(-sq(sq(q.x / 24.)) - sq(sq((q.y - 34.) / 8.5))) + .26 * exp(-sq(sq(q.x / 17.)) - sq(sq((q.y - 15.) / 11.))) + .20 * exp(-sq((q.x + 9.) / 8.) - sq((q.y - 12.) / 9.)) + .20 * exp(-sq((q.x - 6.) / 9.) - sq((q.y - 72.) / 9.)); float lvl = low + rut, thr = mix(.64, .40, uWetT) - sheet * .75 + (uFront.z > 0. ? .34 * (1. - sheet) : 0.), pud = smoothstep(thr, thr + .055, lvl), damp = smoothstep(thr - .34, thr, lvl);
      // rain on the water: small rings, and the six drips from the viaduct that land on the left hand's beats
      vec2 sl = vec2(0.); if (dist < 90.){ for (int k = 0; k < 2; k++){ vec2 g = q * (k == 0 ? .55 : .82) + float(k) * 7.3, c = floor(g); float h = h2(c), pe = 1.1 + h * .8, ph = uRing / pe + h * 9., on = step(h2(c + floor(ph) * 3.1), uRain * .8); sl += on * ring((g - c - .5 - .3 * (vec2(h2(c + 1.7 + floor(ph)), h2(c + 5.1 + floor(ph))) - .5)) * 2., fract(ph), .8); }
        for (int i = 0; i < 6; i++) if (uDrip[i].y < 1.) sl += 1.6 * ring((q - vec2(uDrip[i].x, 30. - 9. * float(i) + 20. * h1(float(i)))) * .8, uDrip[i].y, 3.); } sl *= 1. - smoothstep(40., 90., dist);
      // the marble's two rings: where it came in and where it goes out
      vec3 gold = vec3(0.); for (int i = 0; i < 2; i++) if (uMark[i].z < 1.){ vec2 p = q - uMark[i].xy; float a = uMark[i].z, R = uMark[i].w, d = length(p); sl += 2.4 * ring(p, a, R) * (1. - a); gold += vec3(1., .62, .20) * (exp(-sq((d - a * R) / (.35 + a * .9))) * 1.5 * sq(1. - a) + exp(-d * d / (1.5 + 14. * a)) * .5 * sq(1. - a)); }
      if (edge > .001) sl += normalize(q - uFront.xy + .001) * edge * sin((fr0 - uFront.z) * 4.) * 1.6;
      vec2 swell = (vec2(n2(q * .7 + uTime * .25), n2(q * .7 + 40. - uTime * .22)) - .5) * .010 * (1. - uAgree * .8);
      vec2 rough = ((vec2(n2(q * 3.1), n2(q * 3.1 + 17.)) - .5) * smoothstep(6., 34., dist) * .8 + (vec2(n2(q * 17.), n2(q * 17. + 9.)) - .5) * .42 * smoothstep(60., 14., dist)) * mix(.050, .0, pud) * (1. + setts);      // (coarse grain far off, fine grain at the feet: a coarse one seen close is wood)
      // the mirror: sharp in a puddle, smeared downward on a merely wet stone
      vec4 uv = vUv; float w = uv.w; uv.xy += (swell + sl * .022 + rough * (1. - .6 * far)) * w; float sm = mix(15., 1.3, pud) * mix(1., .35, far), spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
      vec3 refl = vec3(0.); for (int i = 0; i < 13; i++){ float o = (float(i) + spin) / 13. - .5; vec2 j = vec2(sin(o * 39. + spin * 6.) * sm * .16, o * 2. * sm) * uTexel; refl += min(texture2DProj(tDiffuse, uv + vec4(j * w, 0., 0.)).rgb, vec3(2.5)); } refl /= 13.;
      float cosv = clamp(V.y, 0., 1.), fres = mix(.10 + .62 * pow(1. - cosv, 3.), .42 + .58 * pow(1. - cosv, 2.), pud) * mix(.35 + .65 * damp, 1., pud); fres = max(fres, rail * .5);
      vec3 L = cityLight(vW, vec3(0., 1., 0.)) * vec3(.62, .72, .84); vec3 P = vec3(0.); for (int i = 0; i < ${MAX_PAD}; i++){ if (i >= uN) break; vec2 d = q - uPad[i].xy; float r = uPad[i].z; P += uPadC[i] * exp(-dot(d, d) / (r * r)); } P = mix(P, dot(P, vec3(.35, .45, .2)) * vec3(1.35, .82, .40), .62);      // (a machine's own colour, seen by gaslight)
     
      // the lamps' long smears on wet ground
      vec3 c = mix(alb, alb * .32, max(pud, damp * .45)) * (L * 1.2 + P * 9.) + rail * vec3(.10, .11, .11) * L + refl * fres * 1.12 + P * mix(.10, .055, pud) * (.85 + .15 * grain) + gold * (.25 + .75 * max(pud, damp)) + (refl * .8 + hazeC(vW + vec3(0., 4., 0.)) * 1.2) * edge * .5;
      c = haze(c, vW); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` };
export function makeStreet(U, floor, w, h){
  const V2 = n => Array.from({ length: n }, () => new THREE.Vector2()), V3 = n => Array.from({ length: n }, () => new THREE.Vector3());
  const own = { uTexel: { value: new THREE.Vector2(1 / 512, 1 / 512) }, uDrip: { value: V2(6) }, uPad: { value: V3(MAX_PAD) }, uPadC: { value: V3(MAX_PAD) }, uN: { value: 0 }, uRain: { value: 0 }, uWetT: { value: .5 }, uRing: { value: 0 }, uMark: { value: [0, 1].map(() => new THREE.Vector4(0, 0, 1, 6)) }, uFront: { value: new THREE.Vector3() }, uSheet: { value: 0 }, uEdge: { value: 0 } };
  const geo = new THREE.PlaneGeometry(2 * STREET.x, STREET.z1 - STREET.z0), mesh = new Reflector(geo, { shader: SHADER, textureWidth: Math.max(256, Math.round(w * SCALE)), textureHeight: Math.max(256, Math.round(h * SCALE)), multisample: 4, clipBias: .002 });
  Object.assign(mesh.material.uniforms, U, own); mesh.rotation.x = -Math.PI / 2; mesh.position.set(0, floor, (STREET.z0 + STREET.z1) / 2); mesh.userData.boxes = []; mesh.name = 'nightstreet:street'; mesh.frustumCulled = false;
  const pass = mesh.onBeforeRender, size = (a, b) => { const x = Math.max(256, Math.round(a * SCALE)), y = Math.max(256, Math.round(b * SCALE)); mesh.getRenderTarget().setSize(x, y); own.uTexel.value.set(1 / x, 1 / y); }; own.uTexel.value.set(1 / Math.max(256, w * SCALE), 1 / Math.max(256, h * SCALE));
  /* what is too small to be missed in wet asphalt (a bolt, a rail's knob) is not drawn a second time. The list is made once for each
     staging (street.stale, set by the room's place); nothing that rings, rolls or glows is on it: only still, opaque, tiny parts */
  const tiny = []; let stale = true; const _s = new THREE.Vector3();
  const sift = scene => { tiny.length = 0; stale = false; const room = mesh.parent; scene?.traverse?.(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || o.geometry.type === 'SphereGeometry' || o.material?.transparent || Array.isArray(o.material)) return; for (let p = o; p; p = p.parent) if (p === room) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.getWorldScale(_s); if (o.geometry.boundingSphere.radius * Math.max(_s.x, _s.y, _s.z) < .42) tiny.push(o); }); };
  const hid = [];
  // the flip: the left hand's city while the mirror is being drawn
  mesh.onBeforeRender = function (r, s, c){ const was = U.uMirror.value; if (stale) sift(s); hid.length = 0; for (const o of tiny) if (o.visible){ o.visible = false; hid.push(o); } U.uMirror.value = 1; try { pass.call(this, r, s, c); } finally { U.uMirror.value = was; for (const o of hid) o.visible = true; } };
  return { mesh, own, size, restage(){ stale = true; }, get tiny(){ return tiny.length; } };
}
/* THE CROSSING: a raised stone crossing laid out as a keyboard, 52 white stones and 36 iron sharps, z 46 … 57, in front
   of the stage. Every note either hand plays presses its real key: down on the beat, up when the note ends. */
export const KEYB = { z0: 45.6, z1: 56.6, w: 1.5 };
export function makeKeys(U, floor){
  const W = writer(), own = { uKey: { value: Array.from({ length: KEYS }, () => new THREE.Vector2()) } }, BLACK = new Set([1, 3, 6, 8, 10]); let n = 0; const bev = (x0, x1, y0, y1, z0, z1, hex, b) => { W.box(x0, x1, y0, y1 - b, z0, z1, hex, 'du'); const a = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], i = [[x0 + b, z0 + b], [x1 - b, z0 + b], [x1 - b, z1 - b], [x0 + b, z1 - b]]; for (let k = 0; k < 4; k++){ const j = (k + 1) % 4; W.poly([[a[j][0], y1 - b, a[j][1]], [a[k][0], y1 - b, a[k][1]], [i[k][0], y1, i[k][1]], [i[j][0], y1, i[j][1]]], hex); } W.poly([[i[3][0], y1, i[3][1]], [i[2][0], y1, i[2][1]], [i[1][0], y1, i[1][1]], [i[0][0], y1, i[0][1]]], hex); };
  for (let k = 0; k < KEYS; k++){ const pc = (k + 21) % 12, x = (n - 25.5) * KEYB.w; if (BLACK.has(pc)){ const c = x - KEYB.w / 2; W.kind('iron', k, 1); bev(c - .42, c + .42, floor + .02, floor + .92, KEYB.z0, KEYB.z0 + 6.8, 0x15191b, .09); } else { W.kind('stone', k, 0); bev(x - .69, x + .69, floor + .02, floor + .50, KEYB.z0, KEYB.z1, 0xd6d2c4, .07); n++; } }
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...own }, vertexShader: /* glsl */`attribute vec3 color; attribute vec4 aK; uniform vec2 uKey[${KEYS}]; varying vec3 vW, vN, vC; varying vec3 vG; void main(){ vec2 k = uKey[int(aK.y + .5)]; vec4 p = vec4(position, 1.); float t = clamp((p.z - ${KEYB.z0.toFixed(2)}) / ${(KEYB.z1 - KEYB.z0).toFixed(2)}, 0., 1.); p.y -= (p.y - ${(floor).toFixed(2)}) > .1 ? k.x * (.13 + .36 * t) * (aK.z > .5 ? 1.5 : 1.) : 0.; p = modelMatrix * p; vW = p.xyz; vN = normal; vC = color; vG = vec3(k, aK.z); gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: HEAD + /* glsl */`varying vec3 vW, vN, vC, vG; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float worn = .74 + .16 * n2(vW.xz * vec2(2.4, .7)) + .12 * n2(vW.xz * 6.), wet = n2(vW.xz * .5 + 2.); vec3 L = cityLight(vW, N); float fr = pow(clamp(1. - dot(N, V), 0., 1.), 3.); vec3 g = vG.y > 0. ? WARM * 4. * vG.y : GAS * 1.5 * -vG.y;
      vec3 c = vC * worn * L * (vG.z > .5 ? .62 : .54) + hazeC(vW + vec3(0., 9., 0.)) * fr * (1. + wet) * (vG.z > .5 ? 1.3 : .7) + g * (.42 + 1.0 * (1. - max(N.y, 0.)) + .34 * smoothstep(${(KEYB.z0 + 6).toFixed(1)}, ${KEYB.z1.toFixed(1)}, vW.z)) * (vG.z > .5 ? .8 : 1.); c = haze(c, vW); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Mesh(W.geo(), m); mesh.name = 'nightstreet:crossing'; mesh.userData.boxes = []; mesh.frustumCulled = false;
  return { mesh, own };
}
