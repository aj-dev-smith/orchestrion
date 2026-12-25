/* THE MOON IN THE LACQUER. The grand's case is black, and in a dark hall a black case is a hole. But black lacquer is a
   mirror: what it shows is the lake with the moon in it. So the room lays a skin of light, a hair off the case's
   sides (its own outline, from the machine's own arithmetic: string lengths draw the bentside), that reflects what is really there:
   the moon, its image in the water, the pale horizon under it, and the rings going by. Additive, no light of its own: when the
   moon is put out, so is this. One draw, built once a song. */
import * as THREE from 'three';
import { STAGE } from './common.js';
import { RINGS_GLSL } from './moonpool-glsl.js';
import { stringLen, layoutStrings, H, BALL_R } from '../instruments/dulcimer/solve.js';
const GRAND = { W: 11.6, D: 10 }, OFF = .014, MAX = 90;                     // (the station it is built to: stations.js)
/** the case's faces in the grand's own frame: [[x0, z0, x1, z1, y0, y1], …], each seen from its left-hand side; ms = its pitches */
export function caseOf(ms){
  const n = ms.length; if (n < 2) return [];
  const ZF = GRAND.D / 2 - 2.15, { xs } = layoutStrings(n, GRAND.W - 1.5), xL = xs[0] - .4, xR = xs[n - 1] + .4, zEnd = ms.map(m => ZF - stringLen(m)), back = k => zEnd[k] - .9, v = (x, z) => new THREE.Vector3(x, 0, z);
  const bent = new THREE.CatmullRomCurve3([v(xL, back(0)), ...xs.map((x, k) => v(x, back(k))), v(xR, back(n - 1))], false, 'centripetal').getPoints(Math.max(24, n * 3)), ZC = ZF + .45, top = 2.35 + H + BALL_R - .38, T = .22 + OFF;
  const line = [v(xL, ZC + 1.55), ...bent, v(xR, ZC + 1.55)], out = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = v(b.x - a.x, b.z - a.z).normalize(); return v(p.x + d.z * T, p.z - d.x * T); });
  const f = []; for (let i = 0; i + 1 < out.length; i++){ const a = out[i], b = out[i + 1], key = i === 0 || i === out.length - 2; f.push([a.x, a.z, b.x, b.z, .95, key ? 1.95 : top]); }
  f.push([xR + T, ZC + 1.55 + OFF, xL - T, ZC + 1.55 + OFF, .95, 1.95]);                                  // the key slip
  const x0 = xL - .3 - OFF, x1 = xR + .3 + OFF, z0 = Math.min(back(0), back(n - 1)) - .3 - OFF, z1 = ZC + 1.55 + OFF; for (const q of [[x0, z1, x0, z0], [x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1]]) f.push([...q, 0, .29]);   // the plinth
  return f;
}
const VERT = /* glsl */`varying vec3 vW, vN; void main(){ vW = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const FRAG = /* glsl */`
  precision highp float; varying vec3 vW, vN; uniform vec4 uMoon; uniform float uLight, uUp; uniform vec3 uNight; ${RINGS_GLSL}
  const float FL = ${STAGE.FLOOR.toFixed(2)};
  /* what stands in direction d from o: the hall's pale foot, the moon (y over the water), its glow */
  vec3 hallAt(vec3 o, vec3 d, float y, float night){ vec3 e = vec3(uMoon.x, FL + y, uMoon.z) - o; float b = dot(e, d), r = sqrt(max(0., dot(e, e) - b * b)), az = max(0., dot(normalize(d.xz), normalize(e.xz))), over = smoothstep(-1., 2., o.y + d.y * b - FL) * step(0., b);
    return vec3(.052, .098, .118) * (1. - .72 * smoothstep(0., .7, d.y)) * (1. - .45 * night) + vec3(.09, .135, .15) * pow(az, 6.) * exp(-d.y * 4.) + (vec3(.86, .92, .96) * smoothstep(uMoon.w * 1.03, uMoon.w * .93, r) * over + vec3(.13, .18, .20) * exp(-max(0., r - uMoon.w) / 26.)); }
  void main(){
    vec3 V = normalize(vW - cameraPosition), n = normalize(vN); float c = -dot(V, n); if (c <= 0.) discard;
    vec3 R = reflect(V, n), col; float night = nightAt(uNight, distance(vW.xz, uMoon.xz));
    if (R.y >= 0.) col = hallAt(vW, R, uMoon.y, night);
    else { vec2 q = vW.xz - R.xz / min(R.y, -.02) * (vW.y - FL); vec4 w = pool(q, .25); vec3 U = normalize(vec3(R.x - 1.6 * w.x, max(.01, -R.y), R.z - 1.6 * w.y)), o = vec3(q.x, FL, q.y);
      col = max(hallAt(o, U, uMoon.y, night), hallAt(o, U, -uMoon.y, night)) * .9 + vec3(.74, .87, 1.) * max(0., w.z) * .8 + vec3(1., .66, .24) * w.w * 3.; }
    gl_FragColor = vec4(min(col, vec3(1.2)) * uLight * (.62 + .6 * pow(1. - c, 3.)) * (.82 + .18 * smoothstep(0., 3., vW.y - FL)), 0.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
export function makeLacquer(U){
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(18 * MAX), 3), N = new THREE.BufferAttribute(new Float32Array(18 * MAX), 3); g.setAttribute('position', P); g.setAttribute('normal', N); g.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uRA: U.uRA, uRB: U.uRB, uMoon: U.uMoon, uLight: U.uLight, uUp: U.uUp, uNight: U.uNight }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
  mesh.frustumCulled = false; mesh.name = 'moonpool:lacquer'; mesh.userData.boxes = [];
  return { meshes: [mesh],
    /** a: where the grand stands { x, z (the middle of its plinth), y (its deck), yaw } or null · ms: its pitches, sorted */
    fit(a, ms){ let n = 0; if (a) { const c = Math.cos(a.yaw || 0), s = Math.sin(a.yaw || 0), f = caseOf(ms).slice(0, MAX), zs = f.slice(-4).flatMap(q => [q[1], q[3]]), zc = f.length ? (Math.min(...zs) + Math.max(...zs)) / 2 : 0, nrm = f.map(q => { const dx = q[2] - q[0], dz = q[3] - q[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; });
        // (along the bentside the normals run into each other: it is one curve)
        const mix = (i, j) => { const p = nrm[i], q = nrm[j]; if (!q || p[0] * q[0] + p[1] * q[1] < .8) return p; const x = p[0] + q[0], z = p[1] + q[1], l = Math.hypot(x, z); return [x / l, z / l]; };
        f.forEach(([x0, z0, x1, z1, y0, y1], i) => { const A = mix(i, i - 1), B = mix(i, i + 1); for (const [x, z, y, m] of [[x0, z0, y0, A], [x1, z1, y0, B], [x1, z1, y1, B], [x0, z0, y0, A], [x1, z1, y1, B], [x0, z0, y1, A]]){ P.setXYZ(n, a.x + c * x + s * (z - zc), a.y + y, a.z - s * x + c * (z - zc)); N.setXYZ(n, c * m[0] + s * m[1], 0, -s * m[0] + c * m[1]); n++; } }); }
      g.setDrawRange(0, n); P.needsUpdate = N.needsUpdate = true; } };
}
