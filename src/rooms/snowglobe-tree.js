import * as THREE from 'three';
import { rng, trs, instanced, radialTex } from './common.js';
import { MAX_BULBS } from './snowglobe-score.js';
/* ============================================================
   THE TREE: a spruce as tall as the globe allows, behind the belt. Its garland is the SCORE: a spiral
   with one bulb per melody note, coloured by pitch, dark until it is played (snowglobe-score.js).
   Fairy lights come up as the garland climbs; the star lights on one chord.
   ============================================================ */
export const TREE = { x: 0, z: -62, H: 74, R: 25 };
const TAU = Math.PI * 2, GOLD = 2.399963;

/** the tree's outline at height u (0 = lowest boughs, 1 = tip): tiers, wider at each tier's foot */
export const treeR = u => TREE.R * Math.pow(1 - u, .92) * (1 + .1 * (1 - ((u * 11) % 1)) - .05) + .25;

/* one spruce spray along +x, length 1: a stem and swept twigs, snow lying along the stem */
export function sprayGeometry(snow = .55, twigs = 9, seed = 3){
  const R = rng(seed), p = [], c = [], n = [];
  const g0 = new THREE.Color(0x1d5a3c), g1 = new THREE.Color(0x3f8d58), w = new THREE.Color(0xeaf4ff);
  const tri = (a, b, d, ca, cb, cd) => { p.push(...a, ...b, ...d); for (const k of [ca, cb, cd]) c.push(k.r, k.g, k.b);
    const u = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)), v = new THREE.Vector3().subVectors(new THREE.Vector3(...d), new THREE.Vector3(...a));
    const m = u.cross(v).normalize(); if (m.y < 0) m.negate(); m.y += .6; m.normalize(); for (let i = 0; i < 3; i++) n.push(m.x, m.y, m.z); };
  const Y = s => -.24 * s * s + .06 * s;
  for (let i = 0; i < twigs; i++) for (const k of [-1, 1]){
    const s = .06 + .9 * i / twigs + .03 * R(), L = (.42 - .27 * s) * (.8 + .4 * R()), x1 = s + L * .75, h = Y(s), tip = [x1, Y(Math.min(1.1, x1)) - .05 * R(), k * L * .8];
    const mid = [s + L * .3, h + .035, k * L * .42], ws = snow * (.6 + .7 * R());
    const base = g0.clone().lerp(w, Math.min(1, ws)), m = g0.clone().lerp(g1, R() * .6).lerp(w, Math.min(1, ws * .55));
    tri([s - .05, h, 0], mid, tip, base, m, g1.clone().lerp(w, ws * .12)); tri([s + .09, h, 0], tip, mid, base, g1.clone().lerp(w, ws * .12), m);
  }
  tri([.9, Y(.9), -.05], [1.12, Y(1.12), 0], [.9, Y(.9), .05], g1, g1, g1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}
/* foliage: lit by the room, plus the glow of whatever light hangs in it */
export function foliageMat(){
  const u = { uGlow: { value: new THREE.Color(0, 0, 0) } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.uGlow = u.uGlow;
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uGlow;\nvoid main() {')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * uGlow;'); };
  m.customProgramCacheKey = () => 'globe-foliage';
  m.userData.u = u;
  return m;
}
/** a pitch's colour on the garland: low red → gold → green → ice blue → violet (an octave and a half) */
export function pitchColor(midi, out = new THREE.Color()){ const h = (((midi - 55) / 26) % 1 + 1) % 1; return out.setHSL(h * .82, .95, .56); }

export function makeTree(floor, dot){
  const group = new THREE.Group(); group.name = 'tree';
  const y0 = floor + 5, H = TREE.H - 5, R = rng(11), at = (u, a, k = 1) => { const r = treeR(u) * k; return [TREE.x + Math.cos(a) * r, y0 + u * H, TREE.z + Math.sin(a) * r]; };
  // the boughs: a golden-angle spiral, denser toward the tip's thin rings
  const spray = sprayGeometry(.26), mat = foliageMat(), M = [];
  const n = 3400;
  for (let i = 0; i < n; i++){
    const u = 1 - Math.sqrt(1 - (i + .5) / n * .9995), a = i * GOLD, r = treeR(u), L = Math.min(r * .78, 3.2 + r * .3) * (.8 + .45 * R());
    const inner = Math.max(0, r - L * .92) * (R() < .28 ? .8 : 1);
    M.push(trs(TREE.x + Math.cos(a) * inner, y0 + u * H + .8, TREE.z + Math.sin(a) * inner, 0, -a, -.16 - .3 * (1 - u) * R(), L, L * 1.1, L * (.95 + .3 * R())));
  }
  const boughs = instanced(spray, mat, M); boughs.frustumCulled = false; group.add(boughs);
  // the dark inside (no daylight through it) + the trunk
  const core = new THREE.Mesh(new THREE.ConeGeometry(TREE.R * .70, H * .86, 20, 1), new THREE.MeshStandardMaterial({ color: 0x06160f, roughness: 1 }));
  core.position.set(TREE.x, y0 + H * .42, TREE.z); group.add(core);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.8, 8, 12), new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 1 }));
  trunk.position.set(TREE.x, floor + 3, TREE.z); group.add(trunk);

  // baubles
  const bg = new THREE.SphereGeometry(1, 18, 12), bm = new THREE.MeshStandardMaterial({ metalness: .85, roughness: .16, emissive: 0x220806, emissiveIntensity: .5 });
  const BM = [], BC = []; for (let i = 0; i < 150; i++){ const u = .015 + .9 * (1 - Math.sqrt(1 - i / 150)), a = i * GOLD * 1.7 + 1, s = .62 + .55 * R() * (1 - u * .5); BM.push(trs(...at(u, a, 1.0), 0, 0, 0, s, s, s)); BC.push([0xd41f2f, 0xe8b04a, 0xe8b04a, 0xb8172a, 0xdfe8f5][i % 5]); }
  const baubles = instanced(bg, bm, BM); const cc = new THREE.Color(); BC.forEach((h, i) => baubles.setColorAt(i, cc.setHex(h))); group.add(baubles);

  // fairy lights: thousands of warm pinpricks, coming up with the garland
  const fN = 1500, fp = [], fr = []; for (let i = 0; i < fN; i++){ const u = 1 - Math.sqrt(1 - R() * .985), a = R() * TAU; fp.push(...at(u, a, .93 + .1 * R())); fr.push(u, R(), R()); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('aR', new THREE.Float32BufferAttribute(fr, 3));
  const fm = new THREE.ShaderMaterial({ uniforms: { uMap: { value: dot }, uT: { value: 0 }, uUp: { value: 0 }, uAll: { value: .2 }, uDim: { value: 1 }, uPx: { value: 360 } },
    vertexShader: `attribute vec3 aR; uniform float uT, uUp, uAll, uPx, uDim; varying vec3 vC;
      void main(){ float tw = .62 + .38 * sin(uT * (1.2 + 2.4 * aR.y) + aR.z * 40.);
        float on = uAll + (1. - uAll) * smoothstep(-.02, .05, uUp - aR.x);
        vC = mix(vec3(1., .62, .25), vec3(1., .82, .55), aR.y) * tw * on * uDim;
        vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = max(uPx * .004, (.7 + .5 * aR.z) * projectionMatrix[1][1] * uPx / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying vec3 vC; void main(){ float a = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vC * 1.6, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const fairy = new THREE.Points(fg, fm); fairy.frustumCulled = false; group.add(fairy);

  // THE GARLAND: positions + colours are refilled when the song changes (a constant pool)
  const gp = new Float32Array(MAX_BULBS * 3), gc = new Float32Array(MAX_BULBS * 3), gt = new Float32Array(MAX_BULBS * 2);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('aC', new THREE.BufferAttribute(gc, 3)); gg.setAttribute('aT', new THREE.BufferAttribute(gt, 2));
  gg.setDrawRange(0, 0);
  const gm = new THREE.ShaderMaterial({ uniforms: { uMap: { value: dot }, uT: { value: -9 }, uOut: { value: 1 }, uDim: { value: 1 }, uPx: { value: 360 } },
    vertexShader: `attribute vec3 aC; attribute vec2 aT; uniform float uT, uOut, uPx, uDim; varying vec3 vC; varying float vHot;
      void main(){ float d = uT - aT.x, on = step(0., d), hot = on * exp(-max(d, 0.) * 2.6), pre = (1. - on) * smoothstep(.35, 0., -d);
        vHot = hot; vC = mix(aC, vec3(1., .96, .88), .75 * hot) * (.022 + uOut * (.78 * on + 2.4 * hot * aT.y) + .3 * pre) * uDim;
        vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = clamp((2.4 + 3.6 * hot) * projectionMatrix[1][1] * uPx / -mv.z, uPx * .006, uPx * .24); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying vec3 vC; varying float vHot;
      void main(){ vec2 q = gl_PointCoord - .5; float r = length(q) * 2., k = 1. + 3.2 * vHot, core = smoothstep(.5 / k, .3 / k, r), a = texture2D(uMap, gl_PointCoord).a;
        gl_FragColor = vec4(vC * (core * 1.7 + a * .55), 1.); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const garland = new THREE.Points(gg, gm); garland.frustumCulled = false; group.add(garland);
  const wireP = new Float32Array(MAX_BULBS * 3), wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wireP, 3)); wg.setDrawRange(0, 0);
  const wire = new THREE.Line(wg, new THREE.LineBasicMaterial({ color: 0x3a2c18 })); wire.frustumCulled = false; group.add(wire);
  const TURNS = 9.5, bulbAt = f => { const u = 1 - Math.sqrt(1 - f * .975), a = Math.PI / 2 - f * 0 + TAU * TURNS * u; return at(u, a, 1.045); };

  // the star: a faceted five-pointer with a burst of light behind it
  const sp = []; { const pts = []; for (let i = 0; i < 10; i++){ const r = i % 2 ? 1.35 : 3.5, a = Math.PI / 2 + i * TAU / 10; pts.push([Math.cos(a) * r, Math.sin(a) * r, 0]); }
    for (let i = 0; i < 10; i++){ const a = pts[i], b = pts[(i + 1) % 10]; sp.push(...a, ...b, 0, 0, 1, ...b, ...a, 0, 0, -1); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.computeVertexNormals();
  const sm = new THREE.MeshStandardMaterial({ color: 0xffd98a, metalness: .9, roughness: .25, emissive: 0xffc766, emissiveIntensity: .12, flatShading: true });
  const star = new THREE.Mesh(sg, sm); star.position.set(TREE.x, floor + TREE.H + 1.2, TREE.z); group.add(star);
  const hg = new THREE.PlaneGeometry(1, 1), hm = new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uT: { value: 0 } },
    vertexShader: `uniform float uA; varying vec2 v; void main(){ v = uv - .5; vec4 mv = modelViewMatrix * vec4(0., 0., 0., 1.); mv.xy += position.xy * (30. + 90. * uA); mv.z += 3.; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uA, uT; varying vec2 v;
      void main(){ float r = length(v) * 2., a = atan(v.y, v.x); float ray = pow(abs(cos(a * 2.)), 60.) * .9 + pow(abs(cos(a * 2. + .785)), 90.) * .4 + .16 * pow(.5 + .5 * sin(a * 13. + uT * .3), 4.);
        float f = max(0., 1. - r), g = pow(f, 7.) * 1.4 + ray * f * f * f * .8; gl_FragColor = vec4(vec3(1., .84, .55) * g * uA, 1.); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const halo = new THREE.Mesh(hg, hm); halo.position.copy(star.position); halo.frustumCulled = false; group.add(halo);

  let g = null, up = null;
  return { group, star, px(v){ gm.uniforms.uPx.value = fm.uniforms.uPx.value = v; },
    score(G){                                               // a new song: hang its notes
      g = G; const n = G.bulbs.length;
      G.bulbs.forEach((b, i) => { const p = bulbAt(n > 1 ? i / (n - 1) : 0); gp.set(p, i * 3); pitchColor(b.midi, cc); gc[i * 3] = cc.r; gc[i * 3 + 1] = cc.g; gc[i * 3 + 2] = cc.b; gt[i * 2] = b.t; gt[i * 2 + 1] = .45 + .55 * b.v; wireP.set(p, i * 3); });
      for (const k of ['position', 'aC', 'aT']) gg.attributes[k].needsUpdate = true; wg.attributes.position.needsUpdate = true;
      gg.setDrawRange(0, n); wg.setDrawRange(0, n);
    },
    update(t){
      if (!g) return 0;
      const tau = t < 0 ? -9 : t % g.P, st = g.star(t), out = 1 - Math.max(0, Math.min(1, (tau - (g.P - .45)) / .4)), gl = g.glow(t);   // (all out in the breath, before it is wound again)
      let lo = 0, hi = g.bulbs.length; while (lo < hi){ const m = (lo + hi) >> 1; if (g.bulbs[m].t <= tau) lo = m + 1; else hi = m; }
      const f = g.bulbs.length ? lo / g.bulbs.length : 0, u = 1 - Math.sqrt(1 - f * .975);
      gm.uniforms.uT.value = tau; gm.uniforms.uOut.value = out; gm.uniforms.uDim.value = fm.uniforms.uDim.value = gl;
      fm.uniforms.uT.value = t; fm.uniforms.uUp.value = u * out + .1 * st; fm.uniforms.uAll.value = .035 + .965 * st * out;
      sm.emissiveIntensity = .5 + 2.8 * st; hm.uniforms.uA.value = st; hm.uniforms.uT.value = t;
      star.rotation.y = .25 * Math.sin(t * .4);
      const k = ((.1 + .75 * u) * out + .7 * st) * (.4 + .6 * gl); mat.userData.u.uGlow.value.setRGB(.5 * k, .3 * k, .12 * k);
      return k;                                             // how much light the tree throws on the snow
    } };
}
