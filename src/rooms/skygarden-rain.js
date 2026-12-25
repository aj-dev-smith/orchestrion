import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RAIN, FALL } from './skygarden-score.js';
import { SKYLIGHT } from './skygarden-house.js';
/* ============================================================
   THREE AGAINST TWO, FALLING. A tall iron stem either side of the belt carries two spouts at one height. Every
   note of the threes is a gold drop, every note of the twos a green one, let go √(2H/g) before its note so
   that it lands on it (the engine's own g: these fall exactly as the marbles do). Two drops that will land
   together are level all the way down, and a thread of light joins them: a ladder comes down with a rung on
   every beat the two hands share, and between the rungs three hang against two.
   ============================================================ */
export const RAINS = { x: 16.5, z: -24, lane: 2.1 };
/** what can be in the air, or on the water, at once (the notes of FALL seconds; more than this and the last wait) */
export const LIVE = { drops: 72, rungs: 36, splashes: 40 }, SPLASH = .95;
const LAND = 1.15;                                            // the lily's water stands this far over the floor

export function makeRain(floor, shared, envMap, brassM, ironM){
  const group = new THREE.Group(); group.name = 'rain'; const yb = floor + LAND, sides = [-1, 1];
  const u = { ...shared }; let N = new Float32Array(0), NT = new Float64Array(0), R = N, RT = NT;
  const side = sides.map(sx => { const h = new THREE.Group(); h.userData.sx = sx; h.name = sx < 0 ? 'rain-left' : 'rain-right'; group.add(h); return h; });     // (either side can stand down: a machine may want the place)
  const inst = (geo, mat, max, attrs, name, order = 2) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); const A = {}; for (const [k, n] of Object.entries(attrs)){ A[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); A[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); }
    g.instanceCount = 0; for (const h of side){ const m = new THREE.Mesh(g, mat); m.position.x = h.userData.sx * RAINS.x; m.frustumCulled = false; m.userData.boxes = []; m.name = name; m.renderOrder = order; h.add(m); } return { g, A }; };
  const fall = `float yOf(float tl){ float a = uT - (tl - ${FALL.toFixed(6)}); return (a < 0. || uT >= tl) ? -1. : ${RAIN.H.toFixed(1)} - ${(RAIN.G / 2).toFixed(3)} * a * a; }`;

  // the drops: a bead of water, drawn a little longer the faster it goes
  const bead = new THREE.SphereGeometry(1, 14, 10);
  const drops = inst(bead, new THREE.ShaderMaterial({ uniforms: u, fog: false,
    vertexShader: `attribute vec4 aD; attribute vec2 aE; uniform float uT; varying vec3 vN, vW; varying float vG, vY; ${fall}
      void main(){ float y = yOf(aD.x); vG = aD.y; vY = y; float r = (.38 + .28 * aD.z), a = uT - (aD.x - ${FALL.toFixed(6)}), st = 1. + .035 * a * ${RAIN.G.toFixed(1)} * .5; vec3 p = position; p.y = p.y * st + .32 * max(0., position.y) * position.y * position.y * st; p.xz /= sqrt(st);
        float sw = smoothstep(0., .12, a); vec3 P = vec3(aE.x, ${yb.toFixed(3)} + y, aE.y) + p * r * sw; if (y < 0.) P = vec3(0., -900., 0.); vN = normal; vW = (modelMatrix * vec4(P, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.); }`,
    fragmentShader: SKYLIGHT + `varying vec3 vN, vW; varying float vG, vY;
      void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(vN); float f = 1. - abs(dot(n, v)); vec3 c0 = mix(vec3(1., .42, .03), vec3(.03, .66, .48), vG), dk = mix(vec3(.34, .13, .01), vec3(.0, .15, .13), vG);
        float up = dot(n, normalize(vec3(-.4, .75, .5))), lens = smoothstep(.75, -.85, dot(n, normalize(uSun * vec3(1., 1., -.6)))); vec3 c = dk * .55 + c0 * lens * lens * 1.25 * (1. - .75 * f * f); c += c0 * .22 * (1. - f); c += vec3(1.7, 1.6, 1.4) * smoothstep(.93, .975, up); c = mix(c, milk(reflect(v, n)) * 1.5, pow(f, 3.) * .75); c += c0 * (.10 + .42 * uDusk);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }), LIVE.drops, { aD: 4, aE: 2 }, 'drops', 1);

  // the rungs: a thread between two that are level
  const quad = new THREE.PlaneGeometry(1, 1, 24, 1);
  const rungs = inst(quad, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aD; attribute vec2 aE; uniform float uT; varying vec2 vU; varying float vA; ${fall}
      void main(){ float y = yOf(aD.x), a = uT - (aD.x - ${FALL.toFixed(6)}); vU = uv; vA = smoothstep(.15, .8, a) * (.45 + .75 * smoothstep(.40, 0., aD.x - uT)); vec3 P = vec3(aE.x + position.x * ${(RAINS.lane * 2 - .5).toFixed(2)}, ${yb.toFixed(3)} + y + position.y * (.15 + .20 * vA) - .10 * (1. - 4. * position.x * position.x), aE.y); if (y < 0.) P = vec3(0., -900., 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.); }`,
    fragmentShader: `varying vec2 vU; varying float vA; uniform float uDusk; void main(){ float w = 1. - abs(vU.y - .5) * 2.; vec3 c = mix(vec3(1., .62, .16), vec3(.12, .9, .62), vU.x); c = mix(c, vec3(1., .95, .8), .6 * (1. - abs(vU.x - .5) * 2.)); gl_FragColor = vec4(c * w * vA * (.95 + .5 * uDusk), 1.); }` }), LIVE.rungs, { aD: 4, aE: 2 }, 'rungs', 3);

  // the splash: a ring on the water and a crown of beads, thrown and falling under the same g
  const parts = [], ring = new THREE.RingGeometry(.86, 1, 36, 1).rotateX(-Math.PI / 2); { const n = ring.attributes.position.count; ring.setAttribute('aV', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); parts.push(ring); }
  for (let i = 0; i < 9; i++){ const a = i / 9 * Math.PI * 2, b = new THREE.IcosahedronGeometry(.085, 0); const n = b.attributes.position.count, v = []; for (let k = 0; k < n; k++) v.push(Math.cos(a) * (1.1 + .3 * (i % 2)), 4.6 + 1.1 * ((i * 7) % 3), Math.sin(a) * (1.1 + .3 * (i % 2))); b.setAttribute('aV', new THREE.Float32BufferAttribute(v, 3)); parts.push(b); }
  const flat = parts.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }), crown = mergeGeometries(flat);
  const splash = inst(crown, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aV; attribute vec4 aD; attribute vec2 aE; uniform float uT; varying float vA, vG, vL; void main(){ float a = uT - aD.x; vG = aD.y; vL = aD.w; float on = (a >= 0. && a < .95) ? 1. : 0.; vec3 P; if (aV.y < .5){ P = position * (.25 + (2.1 + .7 * aD.w) * sqrt(max(a, 0.))) + vec3(0., .02, 0.); vA = exp(-a * 3.4) * .8; } else { P = position * (1. - .6 * a) + aV * a * (.62 + .42 * aD.z + .3 * aD.w) - vec3(0., ${(RAIN.G / 2).toFixed(2)} * a * a, 0.); vA = P.y < 0. ? 0. : 1.; }
      P += vec3(aE.x, ${yb.toFixed(3)}, aE.y); if (on < .5) P = vec3(0., -900., 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.); }`,
    fragmentShader: `varying float vA, vG, vL; void main(){ vec3 c = mix(vec3(1., .60, .16), vec3(.22, .85, .62), vG); c = mix(c, vec3(1., .93, .75), .35 + .4 * vL); gl_FragColor = vec4(c * (.75 + .9 * vL), vA);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }), LIVE.splashes, { aD: 4, aE: 2 }, 'splashes', 3);

  // the iron: a stem that leans out into two curls, a spout on each; a brass lily under them
  const top = yb + RAIN.H, boxes = [];
  const tube = (pts, r, l, n = 64) => l.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, 10));
  const strip = l => l.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; });
  for (const h of side){ const sx = h.userData.sx, ig = [], bg = [], box = [], x = sx * RAINS.x, z = RAINS.z, zb = z - 2.4;
    const st = new THREE.LatheGeometry([[1.5, floor], [1.5, floor + .3], [.95, floor + .55], [.62, floor + 1.6], [.46, floor + 4], [.40, floor + 12], [.52, floor + 12.4], [.36, floor + 12.9], [.33, floor + 26], [.46, floor + 26.4], [.30, floor + 27], [.24, top + 1.2]].map(p => new THREE.Vector2(...p)), 20); st.translate(x, 0, zb); ig.push(st);
    for (const k of [-1, 1]){ const L = k * RAINS.lane;
      tube([[x, top - 9, zb], [x + L * .3, top - 5, zb + .2], [x + L * .9, top - 1.4, zb + .7], [x + L * 1.35, top + 1.5, zb + 1.5], [x + L * 1.12, top + 2.6, z - .3], [x + L, top + 1.9, z], [x + L, top + .75, z]], .20, ig);
      tube([[x + L * .8, top - 2, zb + .6], [x + L * 1.7, top - 1.7, zb + .7], [x + L * 2.0, top - .4, zb + .8], [x + L * 1.65, top + .35, zb + .8], [x + L * 1.42, top - .25, zb + .8], [x + L * 1.6, top - .7, zb + .8]], .11, ig, 40);
      tube([[x + L * .12, floor + 13, zb], [x + L * .9, floor + 15.5, zb], [x + L * 1.1, floor + 18, zb], [x + L * .55, floor + 18.9, zb], [x + L * .3, floor + 17.6, zb], [x + L * .62, floor + 17.1, zb]], .10, ig, 40);
      bg.push(new THREE.LatheGeometry([[.12, .9], [.34, .8], [.30, .4], [.62, .02], [.70, 0], [.60, .1], [.2, .45]].map(p => new THREE.Vector2(...p)), 24).translate(x + L, top + .02, z)); }
    // the lily: a brass bowl with a turned-back lip, on a short foot
    const bowl = new THREE.LatheGeometry([[.5, 0], [1.1, .05], [.8, .3], [1.6, .55], [3.4, .95], [4.0, 1.32], [4.25, 1.30], [4.05, 1.18], [3.4, 1.02]].map(p => new THREE.Vector2(...p)), 64); { const p = bowl.attributes.position; for (let i = 0; i < p.count; i++){ const X = p.getX(i), Z = p.getZ(i), a = Math.atan2(Z, X), r = Math.hypot(X, Z), k = 1 + .07 * Math.cos(a * 8) * Math.max(0, r - 2.4) / 1.8; p.setX(i, X * k); p.setZ(i, Z * k * .72); p.setY(i, p.getY(i) + .10 * Math.cos(a * 8) * Math.max(0, r - 3) ); } bowl.computeVertexNormals(); }
    bg.push(bowl.translate(x, floor, z)); box.push([x - 4.6, x + 4.6, floor, floor + 1.6, z - 3.4, z + 3.2], [x - .7, x + .7, floor, top + 2, zb - .7, zb + .7]);
    const w = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), waterMat(u)); w.scale.set(3.5, 1, 2.5); w.position.set(x, yb, z); w.userData.boxes = []; w.name = 'lily-water'; h.add(w); boxes.push(box);
    const M = (l, mat, name) => { const m = new THREE.Mesh(mergeGeometries(strip(l)), mat); m.userData.boxes = box; m.name = name; h.add(m); }; M(ig, ironM, 'rain-iron'); M(bg, brassM, 'rain-brass'); }

  return { group, u, side,
    /** where something else stands, that side stands down */
    place(solid){ side.forEach((h, i) => { h.visible = !solid.some(b => boxes[i].some(r => r[0] < b[1] + .3 && r[1] > b[0] - .3 && r[2] < b[3] && r[3] > b[2] && r[4] < b[5] + .3 && r[5] > b[4] - .3)); }); return side; },
    /* the whole piece's rain, sorted once; only the notes that are falling (or have just landed) are ever sent to the GPU */
    score(S){ const lv = new Set(S.level.map(l => Math.round(l.t * 500))), all = []; for (const [k, l] of [[0, S.three], [1, S.two]]) for (const n of l) all.push([n.t, k, n.v, lv.has(Math.round(n.t * 500)) ? 1 : 0]); all.sort((a, b) => a[0] - b[0]);
      N = Float32Array.from(all.flat()); NT = Float64Array.from(all, a => a[0]); R = Float32Array.from(S.level.flatMap(l => [l.t, 0, l.v, 1])); RT = Float64Array.from(S.level, l => l.t); },
    update(t){ fill(drops, N, NT, t, t + FALL, true); fill(splash, N, NT, t - SPLASH, t, true); fill(rungs, R, RT, t, t + FALL, false); } };
  function fill(q, D, T, a, b, laned){ let lo = 0, hi = T.length; while (lo < hi){ const m = (lo + hi) >> 1; if (T[m] < a) lo = m + 1; else hi = m; }
    const D4 = q.A.aD.array, E2 = q.A.aE.array, max = q.A.aD.count; let n = 0; for (let i = lo; i < T.length && T[i] <= b && n < max; i++, n++){ const o = i * 4; D4[n * 4] = D[o]; D4[n * 4 + 1] = D[o + 1]; D4[n * 4 + 2] = D[o + 2]; D4[n * 4 + 3] = D[o + 3]; E2[n * 2] = laned ? (D[o + 1] ? 1 : -1) * RAINS.lane : 0; E2[n * 2 + 1] = RAINS.z; }
    for (let i = n; i < q.g.instanceCount; i++){ D4.fill(0, i * 4, i * 4 + 4); E2.fill(0, i * 2, i * 2 + 2); }     // (the buffer is a pure function of the moment, the unused end of it too)
    if (n || q.g.instanceCount){ q.A.aD.needsUpdate = q.A.aE.needsUpdate = true; } q.g.instanceCount = n; }
}
function waterMat(u){ return new THREE.ShaderMaterial({ uniforms: u, fog: false, vertexShader: `varying vec3 vW; varying vec2 vU; void main(){ vU = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: SKYLIGHT + `varying vec3 vW; varying vec2 vU; void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(vec3(.05 * sin(vU.x * 14. + uT * 4.), 1., .05 * sin(vU.y * 11. - uT * 3.4))); float f = pow(1. - max(0., dot(-v, n)), 3.); vec3 c = mix(vec3(.02, .10, .10), milk(reflect(v, n)) * 1.2, .15 + .8 * f); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }); }
