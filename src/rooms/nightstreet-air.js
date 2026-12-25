import * as THREE from 'three';
import { rng } from './common.js';
import { HEAD, NIGHT } from './nightstreet-shade.js';
import { writer } from './nightstreet-kit.js';
import { rainRate } from './nightstreet-score.js';
/* THE AIR over the street: low cloud lit from underneath, with the brass ribs of the machine's own ceiling just readable
   through it; the rain (every drop a closed-form function of the fall's integral); the lamps' halos; the town clock. */
const OUT = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
export function makeSky(U){
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: HEAD + /* glsl */`varying vec3 vD; void main(){ vec3 d = normalize(vD); float up = max(d.y, 0.); vec2 q = d.xz / (up + .16) * 1.5; float n = n2(q + uTime * .012) * .5 + n2(q * 2.3 - uTime * .018 + 7.) * .3 + n2(q * 5.1 + 3.) * .2;
      vec3 c = mix(vec3(.034, .040, .038), vec3(.020, .049, .060), smoothstep(-.02, .30, up)); c *= .70 + .75 * smoothstep(.30, .78, n); c += vec3(.125, .056, .020) * exp(-up * 8.) * smoothstep(-.12, .02, d.y) * (.7 + .5 * n); c += NEON * uLeaf * .030 * exp(-up * 1.5) * smoothstep(-.2, -1., d.z) * n;
      // the chamber's ribs, meeting over the spine
      float a = atan(d.x, -d.z - .25), rib = smoothstep(.94, 1., cos(a * 10.)), hoop = smoothstep(.80, 1., cos(up * 34.)); c += vec3(.034, .021, .008) * max(rib, hoop * .7) * smoothstep(.42, .85, up) * (.3 + .7 * smoothstep(.62, .35, n));
      gl_FragColor = vec4(c, 1.);${OUT}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; s.name = 'nightstreet:sky'; s.userData.boxes = []; return s;
}
export function makeRain(U, floor, n = 5200){
  const R = rng(7), p = [], s = [], ix = [], BX = [104, 58, 150]; for (let i = 0; i < n; i++){ const q = [R(), R(), R(), R()]; for (let k = 0; k < 4; k++){ p.push(k % 2 ? 1 : -1, k > 1 ? 1 : 0, 0); s.push(...q); } const b = i * 4; ix.push(b, b + 1, b + 3, b, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 4)); g.setIndex(ix);
  const own = { uFall: { value: 0 }, uRain: { value: 0 }, uV: { value: 20 } }, m = new THREE.ShaderMaterial({ uniforms: { ...U, ...own }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec4 aS; uniform float uFall, uRain, uV, uMirror; varying vec3 vW; varying vec2 vQ; varying float vA; void main(){ vec3 B = vec3(${BX.join('., ')}.); float k = .85 + .3 * aS.w; vec3 c = vec3(cameraPosition.x, 0., cameraPosition.z);
      vec3 a = vec3(mod(aS.x * B.x - c.x + B.x * .5, B.x) - B.x * .5 + c.x, ${floor.toFixed(2)} + mod(aS.y * B.y - uFall * k, B.y), mod(aS.z * B.z - c.z + B.z * .5, B.z) - B.z * .5 + c.z); a.x += (a.y + 5.5) * .035;
      float len = uV * k * .030; vec3 dir = normalize(vec3(.035, 1., 0.)), e = a + dir * len * position.y; vec3 v = cameraPosition - e; float d = length(v); vec3 sd = normalize(cross(dir, v)); e += sd * position.x * max(.012, d * .00055);
      vW = e; vQ = position.xy; vA = step(fract(aS.w * 71.3), uRain) * step(uMirror, .5) * smoothstep(2., 7., d) * smoothstep(120., 60., d) * step(abs(a.x), 45.); gl_Position = projectionMatrix * viewMatrix * vec4(e, 1.); if (vA <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: HEAD + /* glsl */`varying vec3 vW; varying vec2 vQ; varying float vA; void main(){ vec3 L = lampLight(vW, vec3(0., 1., 0.)) * 6. + cityLight(vW, normalize(cameraPosition - vW)); float a = vA * (1. - abs(vQ.x)) * smoothstep(0., .25, vQ.y) * smoothstep(1., .6, vQ.y); gl_FragColor = vec4(L * a * .20, 1.);${OUT}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.name = 'nightstreet:rain'; mesh.userData.boxes = []; return { mesh, own, rate: rainRate };
}
/** round glows: the first `spare` belong to the headlamps (0, 1), a spark on the rail joint (2) and the marble's two places (3, 4); the rest stand on the lamps */
export function makeHalos(U, lamps, dot, spare = 5){
  const n = spare + lamps.length, a = new Float32Array(n * 3), s = new Float32Array(n * 2); lamps.forEach(([x, y, z], i) => { a.set([x, y, z], (i + spare) * 3); s.set([5.6, .30], (i + spare) * 2); });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new THREE.InstancedBufferAttribute(a, 3), S = new THREE.InstancedBufferAttribute(s, 2); g.setAttribute('aP', A); g.setAttribute('aS', S); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uMap: { value: dot } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 aP; attribute vec2 aS; varying vec2 vU; varying float vS, vD, vI; void main(){ vI = float(gl_InstanceID); vU = position.xy * .5 + .5; vS = aS.y; vec4 p = viewMatrix * vec4(aP, 1.); vD = -p.z; p.xy += position.xy * aS.x; p.z += min(1.5, -p.z * .3); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uLamp; varying vec2 vU; varying float vS, vD, vI; void main(){ float a = texture2D(uMap, vU).a; vec3 c = vI < 1.5 ? vec3(1., .84, .58) : vI < 2.5 ? vec3(.62, .80, 1.) * 2.2 : vI < 4.5 ? vec3(1., .66, .22) * 1.3 : vec3(1., .60, .27) * uLamp; gl_FragColor = vec4(c * a * vS * smoothstep(1., 8., vD) * exp(-vD * .003), 1.);${OUT}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'nightstreet:halos'; mesh.userData.boxes = [];
  return { mesh, set(i, x, y, z, r, k){ A.setXYZ(i, x, y, z); S.setXY(i, r, k); A.needsUpdate = S.needsUpdate = true; } };
}
/* THE TOWN CLOCK, down the avenue: its bell lights the belfry; under the dial six dark windows, one for each note of the
   marble's tune (height = pitch): they are lit once, in the quiet place, and it is the only time anybody sees who lives there */
export const CLOCK = { x: 35, z: -150, w: 13, dial: 63, R: 4.6 };
export function makeClock(U, floor, cityMat, midis){
  const group = new THREE.Group(); group.name = 'nightstreet:clock'; const { x, z, w, dial, R } = CLOCK, W = writer(), h = w / 2, BRK = 0x6e4436, ST = 0xa8997c, top = dial + 8; W.at((u, y, v) => [x + u, y, z + v]).kind('brick').box(-h, h, floor, top, -h, h, BRK, 'd'); W.kind('stone');
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) W.box(a * h - .9, a * h + .9, floor, top, b * h - .9, b * h + .9, ST, 'd'); for (const y of [6, 20, 34, dial - 26, dial - 7.2, top - .4]) W.box(-h - 1, h + 1, y, y + .9, -h - 1, h + 1, ST); W.box(-h - 1.5, h + 1.5, top + .5, top + 1.5, -h - 1.5, h + 1.5, ST);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) W.box(a * 5 - .8, a * 5 + .8, top + 1.5, top + 10, b * 5 - .8, b * 5 + .8, BRK); W.box(-6.4, 6.4, top + 10, top + 11.2, -6.4, 6.4, ST); W.kind('iron').lathe([[7.6, top + 11.2], [4.4, top + 17], [1.6, top + 25], [.15, top + 33]], 0, 0, 0x3d6256, 4, Math.PI / 4, Math.PI * 2.25).lathe([[0, top + 7.6], [.8, top + 7.2], [1.3, top + 5], [2.2, top + 3.2], [2.3, top + 3]], 0, 0, 0x9a7440, 20); W.lathe([[R + .7, 0], [R + .7, .5], [R, .7]], 0, 0, ST, 4);
  W.kind('stone'); const lo = Math.min(...midis, 72), hi = Math.max(...midis, lo + 1), tw = midis.map((m, i) => [(i - (midis.length - 1) / 2) * 1.86, dial - 24.4 + 12.4 * (m - lo) / (hi - lo)]); for (const [u, y] of tw) W.box(u - .85, u + .85, y - .3, y, h, h + .3, ST).box(u - .85, u + .85, y + 2.6, y + 3, h, h + .3, ST);
  const body = new THREE.Mesh(W.geo(), cityMat); body.userData.boxes = [[x - h - 1, x + h + 1, floor, top + 33, z - h - 1, z + h + 1]]; body.name = 'nightstreet:clocktower'; group.add(body);
  const own = { uHour: { value: 0 }, uBell: { value: 0 }, uTune: { value: new Float32Array(6) } }, pos = [], uv = [], q = []; const quad = (x0, x1, y0, y1, zz, id) => { for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]){ pos.push(x + x0 + (x1 - x0) * a, y0 + (y1 - y0) * b, z + zz); uv.push(a, b); q.push(id); } }; quad(-R - .6, R + .6, dial - R - .6, dial + R + .6, h + .12, 9); tw.forEach(([u, y], i) => quad(u - .68, u + .68, y, y + 2.6, h + .1, i)); quad(-4.2, 4.2, top + 1.5, top + 10, -3.5, 8);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aI', new THREE.Float32BufferAttribute(q, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...own }, vertexShader: `attribute float aI; varying float vI; varying vec2 vU; varying vec3 vW; void main(){ vI = aI; vU = uv; vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: HEAD + /* glsl */`varying float vI; varying vec2 vU; varying vec3 vW; uniform float uHour, uBell, uTune[6]; float hand(vec2 p, float a, float L, float w){ vec2 d = vec2(sin(a), cos(a)); float t = dot(p, d), s = abs(dot(p, vec2(d.y, -d.x))); return step(-.12, t) * step(t, L) * smoothstep(w + .012, w, s * (.6 + t)); }
      void main(){ vec3 c; if (vI > 8.5){ vec2 p = (vU - .5) * 2. * 1.13; float r = length(p); if (r > 1.13) discard; float a = atan(p.x, p.y), tk = abs(fract(a / 6.2831853 * 12. + .5) - .5) / 12. * 6.2831853 * r, ink = step(.74, r) * step(r, .93) * smoothstep(.045, .03, tk) + smoothstep(.02, .0, abs(r - .97)); ink = max(ink, max(hand(p, -uHour * .5236, .50, .045), hand(p, -uHour * 6.2831853, .84, .030))); c = r > 1. ? vec3(.10, .07, .04) : mix(vec3(1., .66, .33) * (.80 - .22 * r + .55 * uBell), vec3(.02), clamp(ink, 0., 1.)); }
        else if (vI > 7.5) c = vec3(1., .62, .28) * (.05 + 1.1 * uBell) * (1. - .7 * vU.y); else { float k = uTune[int(vI + .5)]; vec2 b = abs(vU - .5); c = vec3(.020, .028, .032) + vec3(1., .66, .20) * k * 2.7 * step(b.x, .44) * step(b.y, .47) * (step(.035, b.x) * .85 + .15) * (step(.02, abs(vU.y - .5)) * .85 + .15); }
        vec3 f = haze(c, vW); gl_FragColor = vec4(max(f, c * .72), 1.);${OUT}` });
  // each of the six throws a small glow on the brick round it: gold, the marble's own colour
  const hp = [], hu = [], hn = []; tw.forEach(([u, y], i) => { for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]){ hp.push(x + u + (a - .5) * 5.4, y + 1.3 + (b - .5) * 7, z + h + .4); hu.push(a * 2 - 1, b * 2 - 1); hn.push(i); } });
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('uv', new THREE.Float32BufferAttribute(hu, 2)); hg.setAttribute('aI', new THREE.Float32BufferAttribute(hn, 1));
  const halo = new THREE.Mesh(hg, new THREE.ShaderMaterial({ uniforms: { uTune: own.uTune }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float aI; uniform float uTune[6]; varying vec2 vU; varying float vK; void main(){ vU = uv; vK = uTune[int(aI + .5)]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vU; varying float vK; void main(){ float r = length(vU); gl_FragColor = vec4(vec3(1., .58, .16) * exp(-r * r * 4.) * smoothstep(1., .7, r) * vK * .55, 1.);${OUT}` })); halo.renderOrder = 5; halo.name = 'nightstreet:tunehalo'; halo.userData.boxes = []; group.add(halo);
  const lit = new THREE.Mesh(g, m); lit.name = 'nightstreet:dial'; lit.userData.boxes = []; group.add(lit); void NIGHT;
  return { group, own };
}
