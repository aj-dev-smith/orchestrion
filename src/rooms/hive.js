import * as THREE from 'three';
import { STAGE, radialTex } from './common.js';
import { makePulse } from './pulse.js';
import { makeSpine } from '../album/spine.js';
import { HIVE, solveHive, smooth } from './hive-score.js';
import { makeAir, WAX } from './hive-wax.js';
import { makeWall } from './hive-wall.js';
import { makeCombs } from './hive-comb.js';
import { makeSwatter } from './hive-swat.js';
import { makeSwarm, makeBumble } from './hive-bees.js';
import { waxStyle } from './hive-footing.js';
/* ============================================================
   THE HIVE (ONE MARBLE, world 3): the orchestra stands on the floor of a skep of living comb, two hundred units across,
   with the sun burning through its walls from outside.

   Everything in it is played by the song (hive-score.js, pure):
     · THE WALL IS A KEYBOARD: one cell along is a semitone, so the tune is a white-hot thread of touching cells that climbs
       from floor to crown and leaves its honey behind; the whole hive TURNS to keep the live cell over the stage
     · THE BUMBLEBEE hovers over whichever machine has the line, and the SWARM flies her path a little late
     · THE SWATTER rides the brass spine after her: three swats on three beats, three misses, three prints in the wax
     · at the top the swarm plays at being one colossal bee; the second swat bursts it
     · the quiet place is seen as a bee sees it, in ultraviolet, and the marble's tune blooms on the wall
     · honey falls on the bass, one coil a beat, and the vat fills with the song
   The machines stand on packs of wax columns (hive-footing.js); the seams of the floor light up round them as they strike.
   ============================================================ */
const MAX_PAD = 20;
function floorMat(air){
  const u = { ...air, uPad: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector3(0, 0, 1)) }, uPadC: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector3()) }, uN: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .62, metalness: 0 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vGW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGW; uniform vec3 uPad[${MAX_PAD}]; uniform vec3 uPadC[${MAX_PAD}]; uniform int uN;` + WAX + `
      vec4 hx(vec2 p){ vec2 r = vec2(1., 1.7320508), h = r * .5, a = mod(p, r) - h, b = mod(p - h, r) - h, g = dot(a, a) < dot(b, b) ? a : b; return vec4(g, p - g); }
      vec3 gEm; vec4 gH; float gE, gHo;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        { vec2 q = vGW.xz / 2.1; gH = hx(q); vec2 g = abs(gH.xy); gE = .5 - max(g.x, dot(g, vec2(.5, .8660254))); float sd = hh(floor(gH.zw * vec2(2., 1.1547005) + .5) * 1.37 + 3.), fade = 1. / (1. + pow(length(fwidth(q)) * 2.4, 2.)); gHo = step(.90, sd);
          vec2 sl = gH.xy * (gHo > .5 ? -.55 : .75 + .5 * sd) + normalize(gH.xy + 1e-5) * smoothstep(.13, .02, gE) * 1.1; sl += (vec2(hn(vGW.xz * 3.1), hn(vGW.zx * 3.1 + 9.)) - .5) * .14;
          normal = normalize(normal + mat3(viewMatrix) * vec3(sl.x, 0., sl.y) * fade); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .14, 0.);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec2 q = vGW.xz / 2.1; float fade = 1. / (1. + pow(length(fwidth(q)) * 2.4, 2.)), sd = hh(floor(gH.zw * vec2(2., 1.1547005) + .5) * 1.37 + 3.), seam = smoothstep(.10, .015, gE) * fade, r = length(vGW.xz + vec2(0., 6.));
          vec3 L = vec3(0.); float near = 0.; for (int i = 0; i < ${MAX_PAD}; i++){ if (i >= uN) break; vec2 d = vGW.xz - uPad[i].xy; float R = uPad[i].z, k = exp(-dot(d, d) / (R * R)); L += uPadC[i] * k; near += k; }
          vec3 wax = mix(vec3(.11, .052, .018), vec3(.21, .115, .045), sd) * (.75 + .4 * hn(vGW.xz * .21)); wax = mix(wax, vec3(.20, .06, .004), gHo); diffuseColor.rgb = grade(wax * (1. - .45 * seam));
          float s = sunIn(vec3(vGW.x, 20., vGW.z)) ; vec2 sd2 = normalize(vec2(.3, -.95)); float glow = uSun * exp(-pow(length(vGW.xz - sd2 * 62.) / 62., 2.));
          vec3 e = wax * (vec3(1., .60, .26) * (.06 + 1.1 * glow + .30 * s * smoothstep(50., 100., r)) + vec3(.26, .32, .55) * uCrown * .20 * exp(-r * r / 3600.)) + vec3(1., .40, .05) * seam * (.035 + .05 * uSun + .30 * glow) + vec3(1., .42, .05) * gHo * (.05 + .35 * glow);
          vec3 l = L * (.10 + 1.35 * seam + .55 * gHo + .12 * wax); { vec3 V = normalize(vGW - cameraPosition), Nw = normalize(vec3(gH.x * .10 + .05 * (hn(vGW.xz * .9) - .5), 1., gH.y * .10 + .05 * (hn(vGW.zx * .9 + 5.) - .5))), Rr = reflect(V, Nw); vec2 o = vGW.xz + vec2(0., 6.), dd = Rr.xz; float A = dot(dd, dd) + 1e-5, B = dot(o, dd), C = dot(o, o) - 10000., tt = (-B + sqrt(max(B * B - A * C, 0.))) / A; vec3 hit = vGW + Rr * tt;
            float fr = .05 + .75 * pow(1. - clamp(Rr.y, 0., 1.), 4.); e += vec3(1., .55, .17) * sunIn(hit) * fr * (.35 + .65 * (1. - seam)) * (.7 + .6 * gHo); }   // (the wall's own light, in the polish)
          e = grade(e) + mix(l, vec3(dot(l, vec3(.4))) * vec3(.4, .9, 1.4), uUv * .7); totalEmissiveRadiance += e; }`)
      .replace('#include <opaque_fragment>', `outgoingLight = air(outgoingLight, vGW, cameraPosition, .0025);\n#include <opaque_fragment>`).replace('#include <fog_fragment>', ''); };
  m.customProgramCacheKey = () => 'hive-floor'; m.fog = false;
  return { m, u };
}

export default {
  key: 'hive', label: 'The Hive',
  build(scene, { envMap, renderer }){
    const group = new THREE.Group(); group.name = 'hive'; const air = makeAir(), dot = radialTex(64, [[0, 1], [.25, .55], [.55, .16], [1, 0]]);
    const wall = makeWall(air, dot, envMap), combs = makeCombs(air, envMap), sw = makeSwatter(air, envMap, dot), swarm = makeSwarm(air, combs.seats), bee = makeBumble(air, envMap);
    const spine = makeSpine({ envMap, floor: STAGE.FLOOR, top: 182 }); spine.group.position.set(HIVE.SPINE[0], 0, HIVE.SPINE[1]); spine.brass.color.set(0xb87a2c); spine.brass.roughness = .27; spine.brass.envMapIntensity = 1.5; spine.brass.emissive = new THREE.Color(0x3a1a03); spine.brass.emissiveIntensity = .35; spine.iron.color.set(0x5a3414); spine.iron.metalness = .9; spine.iron.roughness = .38; spine.iron.envMapIntensity = 1; spine.group.traverse(o => { if (o.isMesh) o.userData.boxes = []; });
    const fm = floorMat(air), floor = new THREE.Mesh(new THREE.CircleGeometry(HIVE.R + 6, 96).rotateX(-Math.PI / 2), fm.m); floor.position.set(HIVE.X, STAGE.FLOOR - .02, HIVE.Z); floor.userData.boxes = []; floor.name = 'hive-floor';
    group.add(floor, wall.group, wall.fixed, combs.group, spine.group, sw.group, sw.crumbs, swarm.group, bee.group);
    const footing = waxStyle(), M = new Float32Array(6), fog = new THREE.FogExp2(0x6a3410, .0030), bg = new THREE.Color(0x1a0a03);

    let G = null, seen = null, anchors = [], stale = true, lit = []; const col = new THREE.Color(), s3 = [0, 0, 0];
    function score(cues){ if (G && cues === seen && !stale) return; seen = cues; stale = false; G = solveHive(cues, anchors); wall.score(G); swarm.score(G); }
    const resize = (w, h, pr) => { const v = h * pr / 2; wall.haloM.uniforms.uPx.value = v; sw.crumbM.uniforms.uPx.value = v; };
    if (renderer?.getSize){ const v = renderer.getSize(new THREE.Vector2()); resize(v.x, v.y, renderer.getPixelRatio()); }

    return { group, ...STAGE, far: 700, fog, background: bg, mood: { ambient: [0xffc98a, 1.25], hemi: [0xffdca8, 0x7a4a5e, 1.5] }, footing,
      place(list){ anchors = list; stale = true;
        lit = list.filter(a => a.cue?.length).slice(0, MAX_PAD).map(a => { col.set(a.color || '#ffd9a0'); const l = Math.max(col.r, col.g, col.b, .01); return { a, pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .4 }), r: col.r / l * .6 + .4, g: col.g / l * .6 + .22, b: col.b / l * .6 }; });
        lit.forEach(({ a }, i) => fm.u.uPad.value[i].set(a.x, a.z, Math.max(4.5, Math.max(a.w || 6, a.d || 6) * .72))); fm.u.uN.value = lit.length; },
      update(dt, songTime, camera, energy, cues){
        score(cues); const t = songTime; G.mood(t, M);
        air.uSun.value = M[0]; air.uUv.value = M[1]; air.uGar.value = M[2]; air.uCrown.value = M[3]; air.uT.value = t;
        fog.color.setRGB(.20 * (.25 + .75 * M[0]), .095 * (.25 + .75 * M[0]), .032 * (.25 + .75 * M[0])); if (M[1] > 0) fog.color.lerp(col.setRGB(.018, .016, .075), M[1]); if (scene.fog){ scene.fog.color.copy(fog.color); scene.fog.density = fog.density; }
        for (let i = 0; i < MAX_PAD; i++){ const v = fm.u.uPadC.value[i], L = lit[i]; if (!L){ v.set(0, 0, 0); continue; } const e = .05 + .8 * L.pulse.at(t) + .12 * L.pulse.next(t); v.set(L.r * e, L.g * e, L.b * e); }
        G.swat(t, s3); { const tau = G.tauOf(t); air.uShock.value.set(0, 0, 0, 0); for (const w of G.swats) if (tau > w.t && tau - w.t < 1.6) air.uShock.value.set(HIVE.SPINE[0] - HIVE.ARM, w.y, HIVE.SPINE[1], tau - w.t); combs.flag.position.z = -.5 * s3[2] * Math.cos(t * 46); }
        wall.update(t); combs.update(t, G, smooth(1 - M[4])); sw.update(t, G, combs.mat.uniforms.uPrint.value, combs.mat.uniforms.uPrintY.value); swarm.update(t, G); bee.update(t, G); spine.update(t / G.beat);
      },
      resize, dispose(){ footing.dispose(); dot.dispose(); wall.tex.dispose(); swarm.tex.dispose(); } };
  },
};
