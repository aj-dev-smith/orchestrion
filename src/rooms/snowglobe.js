import * as THREE from 'three';
import { STAGE, rng, radialTex } from './common.js';
import { makePulse } from './pulse.js';
import { solveGlobe, lastShakes, fallRate, swirlRate } from './snowglobe-score.js';
import { makeTree, TREE } from './snowglobe-tree.js';
import { makeVillage, MAX_LIT, RING } from './snowglobe-village.js';
import { makeSnow } from './snowglobe-snow.js';
import { makeOutside } from './snowglobe-outside.js';
import { presentStyle } from './snowglobe-footing.js';
/* ============================================================
   THE SNOW GLOBE: the orchestra is inside it, on a table by the fire, on Christmas Eve.

   Everything in it is played by the song (snowglobe-score.js, pure):
     · the TREE's garland is the melody, one bulb a note, coloured by pitch; its star lights on one chord
     · every HOUSE belongs to a machine: dark until that machine first plays, then its windows burn and
       flare on its strikes; the CHURCH is the bells', its clock counts down to midnight
     · the SNOW falls and swirls by the song's own weather, and big crashes shake the globe
     · the snow under each machine takes its colour as it strikes
     · the winding KEY outside is wound before the first note and unwinds while it plays
   The machines stand on presents (snowglobe-footing.js).
   The far things (glass, table, lights out of focus) need a long camera: `far` (rooms/index.js sets it).
   ============================================================ */
export const GLOBE = { x: 0, y: 30, z: -8, R: 112 };
const MAX_PAD = 20;

function groundMat(lamps){
  const u = { uPad: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector3(0, 0, 1)) }, uPadC: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector3()) }, uN: { value: 0 },
              uTree: { value: 0 }, uStar: { value: 0 }, uTime: { value: 0 }, uLamp: { value: lamps.concat(Array.from({ length: 16 - lamps.length }, () => [9999, 9999])).map(([x, z]) => new THREE.Vector2(x, z)) } };
  const m = new THREE.MeshStandardMaterial({ color: 0xc9d8f2, roughness: .95, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vGW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGW; uniform vec3 uPad[${MAX_PAD}]; uniform vec3 uPadC[${MAX_PAD}]; uniform int uN; uniform float uTree, uStar, uTime; uniform vec2 uLamp[16];
      float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh(i), gh(i + vec2(1., 0.)), f.x), mix(gh(i + vec2(0., 1.)), gh(i + 1.), f.x), f.y); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 q = vGW.xz; float dr = .72 + .28 * gn(q * .16) + .12 * (gn(q * 1.3) - .5); diffuseColor.rgb *= dr; vec3 L = vec3(0.);
        for (int i = 0; i < ${MAX_PAD}; i++){ if (i >= uN) break; vec2 d = q - uPad[i].xy; float r = uPad[i].z; L += uPadC[i] * exp(-dot(d, d) / (r * r)); }
        for (int i = 0; i < 16; i++){ vec2 d = q - uLamp[i]; L += vec3(1., .58, .24) * .50 * exp(-dot(d, d) / 60.); }
        float td = distance(q, vec2(${TREE.x.toFixed(1)}, ${TREE.z.toFixed(1)})); L += vec3(1., .62, .30) * uTree * .75 * exp(-td / 26.) + vec3(1., .82, .5) * uStar * .34 * exp(-td / 75.);
        vec2 c = floor(q * 5.); float sp = step(.9965, gh(c)) * pow(.5 + .5 * sin(uTime * .8 + gh(c + 7.) * 60. + dot(normalize(cameraPosition - vGW), vec3(37., 21., 29.))), 12.);
        totalEmissiveRadiance += diffuseColor.rgb * L + sp * vec3(.8, .9, 1.) * (.5 + L); }`); };
  m.customProgramCacheKey = () => 'globe-snow';
  return { m, u };
}
/* the ground: dead level where the machines stand, rolling into drifts against the glass */
function groundGeometry(R0, floor){
  const g = new THREE.CircleGeometry(1, 128), rings = 60, seg = 144, p = [], ix = []; g.dispose();
  const wob = (x, z) => Math.sin(x * .11 + 1.3) * Math.cos(z * .09) + .6 * Math.sin(x * .23 + z * .17);
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++){ const r = R0 * (i / rings) ** .8, a = j / seg * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const k = Math.max(0, Math.min(1, (Math.hypot(x, z + GLOBE.z) - RING - 2) / 30)), e = Math.max(0, (r - R0 * .9) / (R0 * .1)); p.push(x, floor - .02 + k * .5 * wob(x, z) * (1 - e) + e * e * .4, z); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++){ const a = i * (seg + 1) + j, b = a + seg + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setIndex(ix); o.computeVertexNormals(); return o;
}

export default {
  key: 'snowglobe', label: 'The Snow Globe',
  build(scene, { envMap, renderer }){
    const group = new THREE.Group(); group.name = 'snowglobe';
    const floor = STAGE.FLOOR, C = new THREE.Vector3(GLOBE.x, GLOBE.y, GLOBE.z), edgeR = Math.sqrt(GLOBE.R ** 2 - (C.y - floor) ** 2) - .4;
    const dot = radialTex(64, [[0, 1], [.25, .75], [.55, .22], [1, 0]]);
    const tree = makeTree(floor, dot), village = makeVillage(floor, edgeR, C.x, C.z), snow = makeSnow(C, GLOBE.R, floor, dot), out = makeOutside(C, GLOBE.R, floor, envMap);
    const gm = groundMat(village.lamps), ground = new THREE.Mesh(groundGeometry(edgeR, floor), gm.m); ground.position.set(C.x, 0, C.z); ground.userData.boxes = []; ground.name = 'snow-ground';
    group.add(out.group, ground, village.group, tree.group, snow.pts);
    tree.group.traverse(o => { if (o.isMesh || o.isInstancedMesh) o.userData.boxes ||= [[TREE.x - TREE.R, TREE.x + TREE.R, floor, floor + TREE.H, TREE.z - TREE.R, TREE.z + TREE.R]]; });
    const footing = presentStyle();

    let G = null, seen = null, lit = [];
    const shake = snow.u.uShake.value, houseOf = new Int16Array(MAX_LIT), col = new THREE.Color();
    function score(cues){ if (G && cues === seen) return; seen = cues; G = solveGlobe(cues); tree.score(G); }

    const resize = (w, h, pr) => { const v = h * pr / 2; snow.u.uPx.value = v; tree.px(v); };   // (a flake is a size in the world, whatever the picture's)
    if (renderer?.getSize){ const v = renderer.getSize(new THREE.Vector2()); resize(v.x, v.y, renderer.getPixelRatio()); }

    return { group, ...STAGE, far: 1900, fog: new THREE.FogExp2(0x16233f, .0022), background: new THREE.Color(0x0b0609),
      mood: { ambient: [0x2c3c6e, 1.0], hemi: [0x7f9fe8, 0x4a3038, .5] }, footing,
      place(anchors){
        // the bells own the church (slot 0); every other machine gets a run of houses
        const live = anchors.filter(a => a.cue?.length), bells = live.find(a => a.key === 'bells'), order = [bells || live[0], ...live.filter(a => a !== (bells || live[0]))].filter(Boolean).slice(0, MAX_PAD);
        lit = order.map(a => { const first = a.cue.reduce((m, c) => Math.min(m, c.t), Infinity); col.set(a.color || '#ffd9a0'); const l = Math.max(col.r, col.g, col.b, .01);
          return { key: a.key, first, P: a.P, start: a.start, pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .5 }), r: col.r / l, g: col.g / l, b: col.b / l, hung: a.kind === 'hung' || a.kind === 'belt' }; });
        order.forEach((a, i) => { gm.u.uPad.value[i].set(a.x, a.z + (lit[i].hung ? 4 : 0), Math.max(5, Math.max(a.w || 6, a.d || 6) * .78)); });
        gm.u.uN.value = lit.length;
        for (let s = 0; s < MAX_LIT; s++) houseOf[s] = lit.length ? s % lit.length : -1;
      },
      update(dt, songTime, camera, energy, cues){
        score(cues);
        const t = songTime, tau = t < 0 ? t : t % G.P, storm = G.storm(t), star = G.star(t), k = tree.update(t);
        for (let i = 0; i < MAX_PAD; i++){ const v = gm.u.uPadC.value[i], L = lit[i]; if (!L){ v.set(0, 0, 0); continue; } const e = .05 + .62 * L.pulse.at(t) + .12 * L.pulse.next(t); v.set(L.r * e, L.g * e, L.b * e); }
        for (let s = 0; s < MAX_LIT; s++){ const L = lit[houseOf[s]]; let v = .0; if (L && tau >= L.first){ const w = Math.min(1, (tau - L.first) / .25), o = 1 - Math.max(0, Math.min(1, (tau - (G.P - .5 + (s % 5) * .03)) / .3)); v = (.42 * w + .95 * L.pulse.at(t)) * o; } village.lit[s] = v; }
        village.update(t, G.hour(t), .55 + .5 * star + .5 * (lit[0] ? lit[0].pulse.at(t) : 0));
        const u = snow.u; u.uT.value = t; u.uFall.value = G.fall(t); u.uSwirl.value = G.swirl(t); u.uStorm.value = storm; u.uRate.value.set(fallRate(storm), swirlRate(storm)); lastShakes(G, t, shake);
        u.uTint.value.setRGB(.86 + .14 * star, .93 + .02 * star, 1 - .14 * star);
        gm.u.uTree.value = k; gm.u.uStar.value = star; gm.u.uTime.value = t;
        u.uOut.value = out.update(t, camera, G, storm, .25 * k, Math.min(1, shake[1] * Math.exp(-shake[0] * 1.6)));
      },
      resize, dispose(){ footing.dispose(); dot.dispose(); } };
  },
};
