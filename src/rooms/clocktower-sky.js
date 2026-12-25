import * as THREE from 'three';
import { GLSL, NOISE } from './clocktower-light.js';
import { merge } from './clocktower-dial.js';
/* OUTSIDE: the dawn, the last stars, a thin moon, and the sea of cloud the tower stands in. The cloud is real relief
   (a displaced sheet out to 1700 u), rising to a bank at the horizon that the sun has to clear; every stroke of the
   hour and every great chord goes out across it as a ring. */
const TAU = Math.PI * 2;
export function makeSky(U){
  const group = new THREE.Group(); group.name = 'outside';
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1850, 48, 32), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); w.xyz += cameraPosition; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,   // (it goes with the eye: from outside, far off, its other side would lie past the far plane)
    fragmentShader: `varying vec3 vW; ${NOISE} ${GLSL}
      void main(){ vec3 d = normalize(vW - cameraPosition), c = ctSky(d); float night = 1. - smoothstep(.10, .42, uDay);
        // long bars of high cloud, catching the light from under
        float el = d.y / max(.18, length(d.xz)); vec2 p = d.xz / max(.10, d.y + .16); float w1 = n2(p * vec2(1.1, 5.5) + vec2(uT * .004, 3.)), w2 = n2(p * vec2(2.6, 15.) + 11.), ci = smoothstep(.50, .86, w1 * .68 + w2 * .32) * smoothstep(.02, .14, d.y) * (1. - smoothstep(.35, .8, el));
        float az = dot(normalize(d.xz), normalize(uSun.xz)) * .5 + .5; c = mix(c, mix(uMid * 1.25, uEast * vec3(.95, .82, .85), az * az * smoothstep(.55, .02, d.y)), ci * .62);
        // stars, and a moon two days old
        vec3 g = floor(d * 140.), l = fract(d * 140.) - .5; float s = h1(g.xy + g.z * 17.3), tw = .7 + .3 * sin(uT * (1.5 + 3. * s) + s * 90.); c += vec3(.80, .88, 1.) * step(.9925, s) * smoothstep(.36, .02, length(l)) * (.35 + 90. * (s - .9925)) * tw * night * smoothstep(.05, .35, d.y);
        vec3 M = normalize(vec3(.36, .50, -.80)); float a = acos(clamp(dot(d, M), -1., 1.)), b = acos(clamp(dot(d, normalize(M + vec3(.006, .010, 0.))), -1., 1.)); c += vec3(1., .94, .82) * smoothstep(.0215, .0200, a) * smoothstep(.0190, .0215, b) * (1.5 * night + .10) + vec3(.10, .13, .20) * smoothstep(.0215, .0200, a) * night * .30;
        // the sun: a disc with an edge, and the bar of cloud it has to climb over
        float se = asin(clamp(d.y, -1., 1.)), sz = abs(atan(d.x, -d.z) - atan(uSun.x, -uSun.z)), lip = .118 + .010 * (n2(vec2(d.x * 26., 3.)) - .5) + .004 * n2(vec2(d.x * 90., 9.)), bar = smoothstep(lip + .002, lip - .004, se) * smoothstep(.030, .075, se) * smoothstep(.62, .22, sz) * smoothstep(.30, .42, uDay) * smoothstep(.80, .60, uDay);
        c = mix(c, uMid * .75 + uEast * .13, bar * .9); c += (uEast * .9 + uSunC * uDisc * .10) * exp(-pow((se - lip) / .0045, 2.)) * smoothstep(.34, .0, sz) * smoothstep(.36, .44, uDay) * smoothstep(.80, .60, uDay);
        float q = acos(clamp(dot(d, uSun), -1., 1.)); c = mix(c, uSunC * vec3(.52, .44, .36) * (1. - .30 * smoothstep(.0, .034, q)), uDisc * (1. - bar) * smoothstep(.0350, .0332, q)); c += uSunC * uDisc * (.050 * exp(-max(0., q - .033) * 34.) + .014 * exp(-q * 9.)); 
        gl_FragColor = vec4(min(c, vec3(3.4)), 1.); }` }));
  dome.renderOrder = -10; dome.frustumCulled = false; group.add(dome);

  // the sea of cloud
  const rings = 150, seg = 260, R = 1720, p = [], ix = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++){ const r = 18 + (R - 18) * (i / rings) ** 2.1, a = j / seg * TAU; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++){ const a = i * (seg + 1) + j, b = a + seg + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(ix);
  const HEIGHT = `uniform float uWave[10];
      float bill(vec2 p){ float a = 0., w = .56; for (int i = 0; i < 4; i++){ float n = n2(p) * 2. - 1.; a += w * (1. - abs(n)) ; w *= .46; p = mat2(1.62, 1.18, -1.18, 1.62) * p + 13.7; } return a; }
      float cloudH(vec2 q){ float r = length(q); vec2 d = q + vec2(uT * 1.1, uT * .35); float n = bill(d * .0075), m = n2(d * .0023 + 4.);
        float far = smoothstep(420., 1300., r), h = -86. + (n * n) * mix(38., 60., far) + m * mix(14., 40., far) + far * 44. + 17. * smoothstep(215., 135., r);      // (it lies up against the feet of the walls)
        for (int i = 0; i < 5; i++){ if (uWave[2 * i] > 20.) break; float x = (r - 150. - uWave[2 * i] * 95.) / 17., y = x + 1.9; h += 26. * smoothstep(128., 172., r) * uWave[2 * i + 1] * (exp(-x * x) - .7 * exp(-y * y)) * exp(-uWave[2 * i] * .20); } return h; }`;
  const cloud = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, fog: false, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vW; uniform float uT; ${NOISE} ${HEIGHT} void main(){ vec3 w = position; w.y = cloudH(w.xz); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `varying vec3 vW; ${NOISE} ${GLSL} ${HEIGHT}
      void main(){ vec2 q = vW.xz; float r = length(q), e = 2.2 + r * .010, h = cloudH(q); vec3 N = normalize(vec3(h - cloudH(q + vec2(e, 0.)), e, h - cloudH(q + vec2(0., e))));
        float fine = n2(q * .085 + uT * .03) * .6 + .4 * n2(q * .21); N = normalize(N + vec3(fine - .5, 0., n2(q * .09 + 31.) - .5) * .5);
        vec3 V = normalize(vW - cameraPosition); float crest = smoothstep(-74., -34. + 60. * smoothstep(420., 1300., r), vW.y), az = dot(normalize(V.xz), normalize(uSun.xz)) * .5 + .5;
        vec3 lowSun = normalize(vec3(uSun.x, max(uSun.y, .05) + .10, uSun.z)); float nl = clamp((dot(N, lowSun) + .25) / 1.25, 0., 1.), thru = pow(max(dot(V, lowSun), 0.), 5.) * crest;
        vec3 c = mix(uZen * .85 + uMid * .22, uMid * .62 + uHor * .30, crest * (.6 + .4 * N.y));                                     // the troughs stay blue
        c += (uEast * .55 * (.35 + .65 * az) + uSunC * uDisc * .10) * nl * (.30 + .70 * crest) + (uEast * .38 + uSunC * uDisc * .07) * thru * (.5 + .6 * fine);
        { vec2 s = normalize(uSun.xz); float along = -dot(q, s), across = abs(q.x * s.y - q.y * s.x); c *= 1. - .42 * uDisc * smoothstep(125., 85., across) * smoothstep(60., 130., along) * smoothstep(1500., 200., along); }   // the tower's own shadow, going west
        for (int i = 0; i < 5; i++){ if (uWave[2 * i] > 20.) break; float x = (r - 150. - uWave[2 * i] * 95.) / 13., y = (x + 1.9 * 17. / 13.) / 1.3, w = min(1., uWave[2 * i + 1] * 1.15) * smoothstep(128., 172., r) * exp(-uWave[2 * i] * .20); c *= 1. - .55 * w * exp(-y * y); c += (uEast * .95 + vec3(.20, .24, .32) + uSunC * uDisc * .05) * w * exp(-x * x); }   // a bright crest, a dark trough behind
        vec3 fogC = ctSky(normalize(vec3(V.x, .012, V.z))); c = mix(c, fogC, 1. - exp(-pow(r * .00088, 1.7)));
        gl_FragColor = vec4(min(c, vec3(2.4)), 1.); }` }));
  cloud.renderOrder = -9; cloud.frustumCulled = false; group.add(cloud);

  // the tops of other towers, very far off
  const g = []; for (const [x, z, h, w] of [[-520, -640, 62, 13], [-610, -590, 34, 10], [430, -820, 78, 15], [780, -420, 50, 14], [-880, 120, 60, 16], [260, 900, 64, 15]]) g.push(new THREE.CylinderGeometry(w * .5, w * .56, 130, 8).translate(x, h - 100, z), new THREE.ConeGeometry(w * .62, w * 1.9, 8).translate(x, h - 35 + w * .95, z));
  const far = new THREE.Mesh(merge(g), new THREE.ShaderMaterial({ uniforms: U, fog: false,
    vertexShader: `varying vec3 vW, vN; void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`,
    fragmentShader: `varying vec3 vW, vN; ${GLSL} void main(){ vec3 V = normalize(vW - cameraPosition); vec3 c = uAmb * .10 + uSunC * uDisc * .10 * max(0., dot(vN, uSun)); gl_FragColor = vec4(mix(c, ctSky(normalize(vec3(V.x, max(V.y, .012), V.z))), .52), 1.); }` }));
  far.name = 'other towers'; far.userData.boxes = []; group.add(far);
  return { group };
}
