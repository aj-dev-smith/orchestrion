/* THE CHOIR: the wall of the shaft. A terrace of furnace mouths for every semitone, low notes low, four octaves of
   them, two hundred and sixteen mouths to a ring. A sung note throws open the shutters of its own terrace, in its own
   voice's bays, for as long as it lasts. (One cylinder: the mouths are cut by its shader, with real rooms of fire
   behind them. The piers, arches and galleries are iron and stone.) */
import * as THREE from 'three';
import { Bag, slab, bar, forgeMat, at, F, PIT, NOISE, HEAT, LIT, OUT } from './furnace-light.js';
import { BAYS, ROWS, choirTable } from './furnace-score.js';
const PER = 9, CELL = 2 * Math.PI * PIT.R / (BAYS * PER);
const FRAG = /* glsl */`varying vec3 vW; uniform sampler2D uTab; uniform float uTick; ${NOISE} ${HEAT} ${LIT}
  void main(){
    vec2 c = vW.xz - vec2(${PIT.x.toFixed(1)}, ${PIT.z.toFixed(1)}); float an = atan(c.x, -c.y) / 6.2831853; an = fract(an); vec3 N0 = normalize(vec3(-c.x, 0., -c.y)), Tn = vec3(-N0.z, 0., N0.x), V = normalize(cameraPosition - vW);
    float bay = an * ${BAYS.toFixed(1)}, gx = bay * ${PER.toFixed(1)}, ro = (vW.y - ${PIT.Y0.toFixed(1)}) / ${PIT.DY.toFixed(1)}; vec2 id = floor(vec2(gx, ro)); vec2 q = vec2((fract(gx) - .5) * ${CELL.toFixed(3)}, fract(ro) * ${PIT.DY.toFixed(1)}); bool in_ = ro > 0. && ro < ${ROWS.toFixed(1)};
    float px = max(fwidth(vW.y), 1e-3), far = smoothstep(.16, .5, px);
    float rnd = h2(id + 3.), W = 1.12, y0 = .5, sp = 1.55; float d = q.y < sp ? max(abs(q.x) - W, y0 - q.y) : length(vec2(q.x, q.y - sp)) - W; if (!in_) d = 2.;
    vec4 tb = in_ ? texture2D(uTab, (vec2(floor(bay), id.y) + .5) / vec2(${BAYS.toFixed(1)}, ${ROWS.toFixed(1)})) : vec4(0.), up = in_ && id.y < ${(ROWS - 1).toFixed(1)} ? texture2D(uTab, (vec2(floor(bay), id.y + 1.) + .5) / vec2(${BAYS.toFixed(1)}, ${ROWS.toFixed(1)})) : vec4(0.);
    float op = smoothstep(rnd * .62, rnd * .62 + .34, tb.r * 1.25);
    // the wall: brick courses, each arch turned in stone, a ledge under every terrace, soot above every mouth
    vec2 bk = vec2(q.x + step(.5, fract(vW.y / .84)) * .55, vW.y); float mort = (1. - smoothstep(.0, .06, abs(fract(bk.y / .42) - .5) - .40)) * (1. - smoothstep(0., .05, abs(fract(bk.x / 1.1) - .5) - .45)); mort = mix(mort, .82, far);
    float tone = .60 + .5 * vn(vec3(bay * 3., vW.y * .12, 1.)) + .30 * vn(vec3(gx * 1.7, vW.y * .9, 4.)) + .25 * (h2(floor(vec2(bk.x / 1.1, bk.y / .42))) - .5) * (1. - far);
    vec3 alb = vec3(.085, .062, .054) * tone * mix(.55, 1., mort); float ring = smoothstep(.0, .05, d) * (1. - smoothstep(.36, .42, d)); alb = mix(alb, vec3(.12, .10, .092) * tone, ring);
    float soot = exp(-abs(q.x) * .9) * smoothstep(sp + W, sp + W + .1, q.y); alb *= 1. - .75 * soot; float ledge = 1. - smoothstep(.26, .32, q.y); alb = mix(alb, vec3(.075, .072, .078), ledge);
    vec2 gd = q.y < sp ? (abs(q.x) - W > y0 - q.y ? vec2(sign(q.x), 0.) : vec2(0., -1.)) : normalize(vec2(q.x, q.y - sp) + 1e-4); vec3 N = N0; N += (Tn * gd.x + vec3(0., gd.y, 0.)) * (smoothstep(.06, .0, d) * .8 - smoothstep(.34, .4, d) * (1. - smoothstep(.4, .5, d)) * -.7) * (1. - far); N += vec3(0., .9, 0.) * ledge * smoothstep(.12, .3, q.y); N = normalize(N);
    vec3 col = lit(vW, N, V, alb, .55, .06) * (1. - .45 * smoothstep(.3, .0, abs(q.y - .36)) * (1. - ledge));
    // inside a mouth: a brick room two metres deep, fire at the back, and an iron shutter that slides up
    float aa = px * .7 + .012, hole = 1. - smoothstep(-aa, aa, d); float glow = .05 + .05 * rnd;
    if (hole > .001){ vec3 v = -V; vec3 l = vec3(dot(v, Tn), v.y, -dot(v, N0)); l.z = max(l.z, .05); float t1 = 2.6 / l.z; vec3 hp = vec3(q, 0.) + l * t1; float side = max(abs(hp.x) - W, 0.); float tx = side > 0. ? (W - sign(l.x) * q.x) / max(abs(l.x), 1e-3) : t1; hp = vec3(q, 0.) + l * tx; float z = clamp(hp.z / 2.6, 0., 1.);
      float fl = fbm(vec3(clamp(hp.x, -2., 2.) * 1.3 + rnd * 30., clamp(hp.y, -2., 5.) * 1.1 - uT * (2.2 + rnd), hp.z + uT * .7)); float T = (.25 + .60 * op) * (.62 + .62 * fl) * mix(.72, 1., z) * (1.08 - .16 * clamp(hp.y, 0., 3.2)) * (.80 + .35 * uHeat);
      float fw = tb.b * (.72 + .5 * rnd); vec3 fire = heat(T * (.86 + .30 * tb.r * (1. - .6 * tb.b)) * (1. - .25 * tb.b) + .20 * fw) * (1.3 - .35 * tb.b); float lip = y0 + op * 2.35 + .07 * uHeat; float plate = smoothstep(-aa * .6, aa * .6, q.y - lip); vec3 sh = lit(vW, normalize(N0 + .3 * vec3(0., sin(q.y * 9.), 0.) * (1. - far)), V, vec3(.055, .052, .056) * (.7 + .5 * rnd), .3, .3); sh += heat(.42) * exp(-(q.y - lip) * 7.) * step(lip, q.y) * uHeat * (.35 + op);
      col = mix(col, mix(fire, sh, plate), hole); }
    // what spills: light on the stone round an open mouth, and metal over its lip
    float sp1 = op * tb.r; col += alb * heat(.95) * sp1 * exp(-max(d, 0.) * 1.5) * 4.2 * (1. - hole);
    float dx = q.x + .16 * sin(vW.y * 2.3 + rnd * 9.), run = smoothstep(.52, .30, abs(dx)) * step(.25, h2(id + 11.)), runU = smoothstep(.52, .30, abs(dx)) * step(.25, h2(id + vec2(11., 12.)));
    float g1 = tb.g * (q.y < y0 ? 1. : 0.) * run, g2 = up.g * (q.y > sp + W + .02 ? 1. : 0.) * runU; float gl = max(g1, g2) * (.7 + .5 * vn(vec3(q.x * 4., vW.y * 1.4 + uT * 5., rnd * 9.))); col += heat(.25 + .72 * gl) * smoothstep(.05, .3, gl) * .95;
    gl_FragColor = vec4(air(col, vW), 1.); ${OUT} }`;
export function makeWall(U, envMap){
  const group = new THREE.Group(); group.name = 'furnace:wall'; void envMap;
  const data = new Uint8Array(ROWS * BAYS * 4), tab = new THREE.DataTexture(data, BAYS, ROWS, THREE.RGBAFormat, THREE.UnsignedByteType); tab.magFilter = tab.minFilter = THREE.NearestFilter; tab.wrapS = THREE.RepeatWrapping; tab.needsUpdate = true;
  const H = PIT.TOP - F, wall = new THREE.Mesh(new THREE.CylinderGeometry(PIT.R, PIT.R, H, 240, 1, true), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...U, uTab: { value: tab } }, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: FRAG })); wall.position.set(PIT.x, F + H / 2, PIT.z); group.add(wall);

  const stone = forgeMat(U, { col: [.082, .068, .062], rg: .6, f0: .06, rust: .25, scale: .2, side: THREE.DoubleSide }), iron = forgeMat(U, { col: [.06, .058, .064], rg: .3, f0: .3, rust: .6, scale: .3 });
  const ang = b => b / BAYS * Math.PI * 2, spot = (b, r, y) => [PIT.x + Math.sin(ang(b)) * r, y, PIT.z - Math.cos(ang(b)) * r], face = (b, r, y) => { const m = new THREE.Matrix4().makeRotationY(-ang(b)); return m.setPosition(...spot(b, r, y)); };   // (local +z looks at the shaft's middle)
  const OCT = 12 * PIT.DY, inst = (geo, mat, M) => { const m = new THREE.InstancedMesh(geo, mat, M.length); M.forEach((x, i) => m.setMatrixAt(i, x)); m.frustumCulled = false; group.add(m); return m; };
  // piers between the bays, banded at each octave
  const pr = new Bag(); pr.add(slab(5.4, H, 4.6, .5)); pr.add(slab(3.2, H, 1.2, .25), at(0, 0, 2.6)); for (let k = 0; k < 4; k++){ const y = PIT.Y0 + OCT * (k + 1) - 2.4 - F - H / 2; pr.add(slab(7.6, 3.4, 7, .5), at(0, y, 0)); pr.add(slab(6.6, 1.4, 6, .3), at(0, y - 3, 0)); pr.add(slab(6.4, 5, 6, .5), at(0, y - OCT + 7, 0)); }
  inst(pr.geo(), stone, Array.from({ length: BAYS }, (_, b) => face(b, PIT.R - 1.4, F + H / 2)));
  // the great relieving arches: one a bay an octave
  const span = CELL * PER - 5, ar = new THREE.Shape(), rw = 2.2, rise = 9.5; { const n = 28, P = (k, r) => [Math.cos(Math.PI * k / n) * (span / 2 + r - rw), Math.sin(Math.PI * k / n) * (rise + r - rw)]; ar.moveTo(...P(0, rw)); for (let k = 1; k <= n; k++) ar.lineTo(...P(k, rw)); ar.lineTo(-(span / 2 - rw), -.01); for (let k = n; k >= 0; k--) ar.lineTo(...P(k, 0)); ar.closePath(); }
  const ag = new Bag(); ag.add(new THREE.ExtrudeGeometry(ar, { depth: 2.6, bevelEnabled: true, bevelSize: .25, bevelThickness: .25, bevelSegments: 1 })); ag.add(slab(3, 4.4, 4.2, .4), at(0, rise - .6, 1.4)); const AM = []; for (let k = 0; k < 4; k++) for (let b = 0; b < BAYS; b++) AM.push(face(b + .5, PIT.R - .9, PIT.Y0 + OCT * (k + 1) - 14.4)); inst(ag.geo(), stone, AM);
  // a gallery at each octave: cornice, brackets, a rail a man can lean on
  const prof = [[0, -3], [-2.2, -2.6], [-2.6, -1.4], [-5.2, -.9], [-5.6, 0], [-5.2, .3], [0, .3]].map(([r, y]) => new THREE.Vector2(PIT.R + r, y));
  for (let k = 0; k <= 4; k++){ const y = PIT.Y0 + OCT * k, m = new THREE.Mesh(new THREE.LatheGeometry(prof, 192), stone); m.position.set(PIT.x, y, PIT.z); group.add(m); }
  const rg = new Bag(); { const w = CELL * PER / 3; for (const y of [.95, 1.75]) bar(rg, [-w / 2, y, 0], [w / 2, y, 0], .16); for (let i = 0; i < 7; i++) bar(rg, [(i / 7 - .5) * w, 0, 0], [(i / 7 - .5) * w, 1.75, 0], .13); } const RM = []; for (let k = 0; k <= 4; k++) for (let b = 0; b < BAYS * 3; b++) RM.push(face((b + .5) / 3, PIT.R - 5.4, PIT.Y0 + OCT * k + .3)); inst(rg.geo(), iron, RM);
  // pipes up the wall, with flanges
  const pp = new Bag(); pp.add(new THREE.CylinderGeometry(.95, .95, H, 12)); for (let y = -H / 2 + 4; y < H / 2; y += 11) pp.add(new THREE.CylinderGeometry(1.35, 1.35, .8, 12), at(0, y, 0)); inst(pp.geo(), iron, [.13, 3.88, 4.12, 6.13, 8.87, 12.12, 15.88, 17.87, 19.88, 20.12, 23.87].map(b => face(b, PIT.R - 4.6, F + H / 2)));
  // the roof: a cone of ribs up to the port, and the night in it
  const RY = PIT.TOP, r1 = 34, hR = 62, cone = new THREE.Mesh(new THREE.CylinderGeometry(r1, PIT.R, hR, 72, 1, true), forgeMat(U, { col: [.045, .042, .046], rg: .6, f0: .08, rust: .3, scale: .15, side: THREE.BackSide, plates: 14 })); cone.position.set(PIT.x, RY + hR / 2, PIT.z); group.add(cone);
  const rb = new Bag(); for (let b = 0; b < BAYS; b++){ const p = spot(b, PIT.R - 2, RY), q = spot(b, r1, RY + hR); bar(rb, p, q, 2.4, 3.6); } for (const [r, y] of [[r1, RY + hR], [98, RY + 30]]) rb.add(new THREE.TorusGeometry(r, 2, 8, 72).rotateX(Math.PI / 2), at(PIT.x, y, PIT.z)); const ribs = new THREE.Mesh(rb.geo(), iron); group.add(ribs);
  const sky = new THREE.Mesh(new THREE.CircleGeometry(r1, 48).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uAmb: U.uAmb, uCold: U.uCold }, vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 vQ; uniform float uAmb, uCold; ${NOISE} void main(){ vec3 c = mix(vec3(.10, .17, .27), vec3(.20, .30, .42), uCold); float s = step(.985, h2(floor(vQ * 1.6))); gl_FragColor = vec4(c * uAmb * (.8 + .3 * vn(vec3(vQ * .1, 1.))) + s * .5, 1.); ${OUT} }` })); sky.position.set(PIT.x, RY + hR, PIT.z); group.add(sky);
  group.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { group, update(G, t){ choirTable(G, t, data); tab.needsUpdate = true; }, dispose(){ tab.dispose(); } };
}
