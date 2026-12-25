import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NIGHT } from './nightstreet-shade.js';
import { writer } from './nightstreet-kit.js';
/* THE SIGN: a sugar maple leaf bent out of neon tube, 25 u across, hung on the album's spine. Six tubes, one struck at
   the head of each strain: the four side lobes, the crown, and last the stem, the veins and the club's name.
   The dark glass is there before it is lit. The name under it comes on a word at a time: MAPLE when the band comes in, LEAF with the train
   at the trio, and CLUB, with the stem, on the downbeat of the peak. */
const HALF = [[0, 0], [.13, -.06], [.29, -.05], [.43, -.12], [.45, .01], [.60, .04], [.48, .14], [.37, .23], [.50, .27], [.66, .24], [.71, .36], [.94, .49], [.73, .55], [.71, .69], [.52, .60], [.34, .49], [.235, .50], [.24, .64], [.29, .78], [.42, .86], [.26, .93], [.17, 1.08], [.10, 1.11], [0, 1.34]];
const K = 13.2, OX = 0, OY = -8.4;
export const leafPoint = (x, y) => [x * K + OX, y * K + OY];
const LET = { M: [[[0, 0], [0, 1.5], [.5, .6], [1, 1.5], [1, 0]]], A: [[[0, 0], [.5, 1.5], [1, 0]], [[.2, .55], [.8, .55]]], P: [[[0, 0], [0, 1.5], [.6, 1.5], [.95, 1.3], [.95, .95], [.6, .72], [0, .72]]], L: [[[0, 1.5], [0, 0], [.85, 0]]], E: [[[.9, 1.5], [0, 1.5], [0, 0], [.9, 0]], [[0, .78], [.7, .78]]],
  F: [[[.9, 1.5], [0, 1.5], [0, 0]], [[0, .78], [.7, .78]]], C: [[[.95, 1.2], [.7, 1.48], [.3, 1.48], [0, 1.1], [0, .4], [.3, .02], [.7, .02], [.95, .3]]], U: [[[0, 1.5], [0, .4], [.3, .02], [.7, .02], [1, .4], [1, 1.5]]], B: [[[0, 0], [0, 1.5], [.6, 1.5], [.88, 1.3], [.88, 1], [.6, .78], [0, .78]], [[.6, .78], [.95, .6], [.95, .22], [.6, 0], [0, 0]]] };
export function makeSign(U, cityMat){
  const group = new THREE.Group(); group.name = 'nightstreet:sign'; group.position.set(...NIGHT.LEAF);
  const tubes = [], tube = (pts, r, seg, z, tone) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, z)), false, 'catmullrom', .16), Math.max(8, pts.length * 9), r, 9, false), n = g.attributes.position.count; g.setAttribute('aS', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 2 }, (_, i) => i % 2 ? tone : seg), 2)); tubes.push(g); };
  const side = (s, a, b, seg) => { const p = HALF.slice(a, b + 1).map(([x, y]) => leafPoint(s * x, y)); tube(p, .24, seg, .5, 0); tube(p.map(([x, y]) => [x * .90, (y - .8) * .90 + .8]), .15, seg, .3, 1); };
  side(-1, 0, 7, 0); side(1, 0, 7, 1); side(-1, 7, 16, 2); side(1, 7, 16, 3); side(-1, 16, 23, 4); side(1, 16, 23, 4);
  const V = (x0, y0, x1, y1, seg) => tube([leafPoint(x0, y0), leafPoint((x0 + x1) / 2 + .01, (y0 + y1) / 2 + .012), leafPoint(x1, y1)], .13, seg, .42, 1);
  tube([leafPoint(.01, .04), leafPoint(-.01, -.16), leafPoint(.04, -.315)], .24, 5, .5, 0); V(0, .03, 0, 1.06, 5); for (const s of [-1, 1]){ V(0, .04, s * .40, .035, 5); V(0, .06, s * .70, .41, 5); V(s * .33, .23, s * .44, .43, 5); V(0, .52, s * .17, .82, 5); }
  // the club's name: a word at a time (score.word)
  const text = 'MAPLE LEAF CLUB', H = 1.75, adv = 1.42 * H; let x = -(text.length * adv - .4 * H) / 2, word = 6; for (const c of text){ if (c === ' ') word++; else for (const st of LET[c]) tube(st.map(([a, b]) => [x + a * H, b * H - 15.4]), .135, word, .35, 2); x += adv; }
  const g = mergeGeometries(tubes); tubes.forEach(q => q.dispose());
  const own = { uSeg: { value: new Float32Array(9) } }, mat = new THREE.ShaderMaterial({ uniforms: own, vertexShader: `attribute vec2 aS; varying vec2 vS; varying vec3 vN, vP; void main(){ vS = aS; vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec2 vS; varying vec3 vN, vP; uniform float uSeg[9]; void main(){ float k = uSeg[int(vS.x + .5)], f = max(dot(normalize(cameraPosition - vP), normalize(vN)), 0.); vec3 hot = vS.y > .5 ? vec3(1., .20, .24) : vec3(1., .34, .07), dark = (vS.y > 1.5 ? vec3(.030, .016, .018) : vS.y > .5 ? vec3(.10, .035, .045) : vec3(.11, .055, .03)) + pow(1. - f, 3.) * (vS.y > 1.5 ? .05 : .10); vec3 c = dark + hot * k * (1.7 + 1.9 * f * f) * (vS.y > 1.5 ? .86 : 1.) + vec3(1., .75, .5) * k * (vS.y > 1.5 ? .8 : .55) * pow(f, 6.); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const neon = new THREE.Mesh(g, mat); neon.name = 'nightstreet:neon'; neon.userData.boxes = []; neon.frustumCulled = false; group.add(neon);
  // behind it: a sheet-iron leaf with a turned edge, and the frame that carries it
  const sh = new THREE.Shape(), full = [...HALF.map(([a, b]) => leafPoint(a * 1.05, (b - .5) * 1.05 + .5)), ...HALF.slice(1, -1).reverse().map(([a, b]) => leafPoint(-a * 1.05, (b - .5) * 1.05 + .5))]; full.forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b));
  const plate = new THREE.ExtrudeGeometry(sh, { depth: .35, bevelEnabled: true, bevelSize: .16, bevelThickness: .12, bevelSegments: 2 }), n = plate.attributes.position.count, pc = new THREE.Color(0x3a1712); plate.setAttribute('color', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [pc.r, pc.g, pc.b][i % 3]), 3)); plate.setAttribute('aK', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => i % 4 ? 0 : 2), 4)); plate.translate(0, 0, -.45);
  const W = writer(), I = 0x1e2628; W.kind('iron'); for (const y of [-6.5, -1, 4.5]) W.box(-9.5 + Math.abs(y) * .5, 9.5 - Math.abs(y) * .5, y - .12, y + .12, -1.2, -.9, I).bar([-6, y, -1], [-2.6, y, -4.2], .3, I).bar([6, y, -1], [2.6, y, -4.2], .3, I); for (const u of [-6, 0, 6]) W.box(u - .12, u + .12, -11.4, 6, -1.25, -.95, I); W.box(-18.8, 18.8, -11.9, -11.6, -.2, .2, I).box(-18.8, 18.8, -15.95, -15.7, -.2, .2, I).box(-18.8, 18.8, -15.7, -11.9, -.35, -.2, 0x2b1210); for (const u of [-18, -9, 9, 18]) W.bar([u, -11.8, -.2], [Math.sign(u) * 3, -9, -3], .18, I); for (const u of [-6, 6]) W.bar([u, -11.6, -.3], [u * .5, -8, -3], .2, I);
  const back = mergeGeometries([plate, W.geo()]); plate.dispose(); const bm = new THREE.Mesh(back, cityMat), [lx, ly, lz] = NIGHT.LEAF; bm.userData.boxes = [[lx - 13, lx + 13, ly - 11, ly + 10, lz - 2, lz + 1], [lx - 19, lx + 19, ly - 16, ly - 11.5, lz - 1, lz + 1]]; bm.name = 'nightstreet:signback'; bm.frustumCulled = false; group.add(bm); void U;
  // the light it throws into the wet air round it
  const hm = new THREE.ShaderMaterial({ uniforms: { uLeaf: U.uLeaf }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vU; uniform float uLeaf; void main(){ float r = length(vU), a = exp(-r * r * 4.5) * smoothstep(1., .75, r); gl_FragColor = vec4(vec3(1., .17, .045) * a * uLeaf * uLeaf * .24, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const air = new THREE.Mesh(new THREE.PlaneGeometry(74, 66), hm); air.position.set(0, -1, 1.6); air.renderOrder = 5; air.userData.boxes = []; air.name = 'nightstreet:signair'; group.add(air);
  return { group, seg: own.uSeg.value };
}
