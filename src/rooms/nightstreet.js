import * as THREE from 'three';
import { STAGE, radialTex } from './common.js';
import { makePulse } from './pulse.js';
import { makeSpine } from '../album/spine.js';
import { solveStreet, NR, NL, SEGS } from './nightstreet-score.js';
import { makeU, cityMaterial, windowMaterial, NIGHT } from './nightstreet-shade.js';
import { signAtlas } from './nightstreet-kit.js';
import { peopleAtlas } from './nightstreet-people.js';
import { makeDress } from './nightstreet-dress.js';
import { makeFacades, yOfHeight } from './nightstreet-facades.js';
import { makeEl } from './nightstreet-el.js';
import { makeSign } from './nightstreet-sign.js';
import { makeStreet, makeKeys, MAX_PAD } from './nightstreet-street.js';
import { makeSky, makeRain, makeHalos, makeClock } from './nightstreet-air.js';
import { streetStyle } from './nightstreet-footing.js';
/* ============================================================
   MAPLE LEAF STREET: midnight, 1899, after rain. THE TWO CITIES.
   Ragtime is a steady left hand under a right hand that will not land with it, and here you can see the two disagree
   across one line, the street. The city over the asphalt is lit by the RIGHT hand: a note lights its own windows, and pitch
   is height. The city hanging under it in the wet is lit by the LEFT: oom (green gaslight, the left side), pah (rose, the
   right side). The same windows, lit by two hands that never do it together, until the last strain, when they agree.
   The machines, the marbles, the train and the sign are simply reflected.
     · the CROSSING in front is a keyboard: both hands press its real keys
     · the elevated TRAIN passes at the head of a strain, one car a beat, its wheels on the floor tom's da-dum
     · the neon MAPLE LEAF is struck a tube at a time, one a strain; the last tube is the stem and the name
     · every machine owns a SHOP, dark until it first plays
     · in the quiet place the town clock rings the marble's tune, and six windows under it light, once
     · after the last chord the puddles join into one sheet: the next world is the sea
   ============================================================ */
const SHOPKEYS = ['dulcimer', 'bass', 'horns', 'marimba', 'strum', 'bells', 'kalimba', 'staircase', 'drums', 'belt'], OTHER = 23;

export default {
  key: 'nightstreet', label: 'Maple Leaf Street',
  build(scene, { envMap, renderer }){
    const group = new THREE.Group(), floor = STAGE.FLOOR; group.name = 'nightstreet';
    const U = makeU(), dot = radialTex(128, [[0, 1], [.12, .55], [.35, .16], [.7, .03], [1, 0]]); U.uAtlas.value = signAtlas(); U.uSil.value = peopleAtlas();
    const city = cityMaterial(U), panes = windowMaterial(U), size = new THREE.Vector2(1280, 720); let pr = 1; if (renderer?.getSize){ renderer.getSize(size); pr = renderer.getPixelRatio(); }
    const walls = makeFacades(floor, city, panes, SHOPKEYS), el = makeEl(floor, city), sign = makeSign(U, city), street = makeStreet(U, floor, size.x * pr, size.y * pr), keys = makeKeys(U, floor), sky = makeSky(U), rain = makeRain(U, floor), halos = makeHalos(U, walls.lamps, dot), clock = makeClock(U, floor, city, [75, 80, 79, 75, 77, 72]);
    const brass = new THREE.MeshStandardMaterial({ color: 0x9c7a42, metalness: .86, roughness: .36, envMap, envMapIntensity: 1.1, emissive: 0x2a1a0a, emissiveIntensity: .8 }), iron = new THREE.MeshStandardMaterial({ color: 0x3d5a50, metalness: .6, roughness: .5, envMap, emissive: 0x0b1512, emissiveIntensity: .8 });
    const spine = makeSpine({ envMap, floor, top: 172, brass, iron }); spine.group.position.set(0, 0, -64); spine.group.traverse(o => { if (o.userData.boxes) o.userData.boxes = [[-6, 6, floor, 172, -70, -58]]; });
    // the headset's street: no second drawing of the whole set for each eye
    const plain = new THREE.Mesh(street.mesh.geometry, new THREE.MeshStandardMaterial({ color: 0x15191b, metalness: .5, roughness: .32, envMap, envMapIntensity: .6 })); plain.rotation.copy(street.mesh.rotation); plain.position.copy(street.mesh.position); plain.visible = false; plain.userData.boxes = []; plain.name = 'nightstreet:plain';
    group.add(sky, walls.group, el.group, sign.group, clock.group, spine.group, street.mesh, plain, keys.mesh, halos.mesh, rain.mesh);
    // the marble's way in: a brass gutter down the tower, over the belt's head, to the port it falls out of (built where the song says its port is)
    const pipe = new THREE.Group(); pipe.name = 'nightstreet:gutter'; group.add(pipe); let pipeAt = '';
    function gutter(p){ const id = p ? p.join() : ''; if (id === pipeAt) return; pipeAt = id; for (const m of [...pipe.children]){ m.geometry.dispose(); pipe.remove(m); } if (!p) return; const [x, y, z] = p, top = y + 1.05, run = 18.2;      // (under the railway's girders, clear of the gantry)
      const V = (a, b, c) => new THREE.Vector3(a, b, c), path = new THREE.CurvePath(); path.add(new THREE.LineCurve3(V(x, top, z), V(x, run - 1.6, z))); path.add(new THREE.QuadraticBezierCurve3(V(x, run - 1.6, z), V(x, run, z), V(x, run, z - 1.6))); path.add(new THREE.LineCurve3(V(x, run, z - 1.6), V(0, run + .9, -59)));
      const add = g => { const m = new THREE.Mesh(g, brass); m.userData.boxes = []; m.name = 'nightstreet:gutter'; pipe.add(m); return m; }; add(new THREE.TubeGeometry(path, 90, .34, 14, false)); const ring = (a, b, c, r, up) => { const g = new THREE.TorusGeometry(r, .09, 8, 24); if (up) g.rotateX(Math.PI / 2); add(g).position.set(a, b, c); };
      add(new THREE.CylinderGeometry(.36, 1.22, .9, 28, 1, true)).position.set(x, top + .28, z); ring(x, top + .8, z, .44, 1); ring(x, run - 1.7, z, .44, 1); for (const k of [.02, .2, .4, .6, .8]) ring(x * (1 - k), run + .9 * k, z - 1.6 + (-59 - z + 1.6) * k, .44, 0); }
    const footing = streetStyle(U, street.own, MAX_PAD), two = [0, 0], col = new THREE.Color(), wash = new Float32Array(8), kbuf = new Float32Array(176); let G = null, seen = null, shops = [], pads = [];
    function score(cues){ if (G && cues === seen) return; seen = cues; G = solveStreet(cues); const p = cues?.world?.marble?.port; gutter(Array.isArray(p) && p.length > 2 && p.every(Number.isFinite) ? p.slice(0, 3) : null); street.restage(); }
    const dress = makeDress(scene, group, renderer, envMap), edge = [0, 0];

    return { group, ...STAGE, far: 1900, fog: new THREE.FogExp2(0x1b2a2c, .0036), background: new THREE.Color(0x0c161a),
      mood: { ambient: [0x6e5644, 1.15], hemi: [0x8a918c, 0xd88a44, .95] }, footing,
      place(anchors){
        const live = anchors.filter(a => a.cue?.length).slice(0, MAX_PAD); pads = live.map((a, i) => { col.set(a.color || '#ffd9a0'); const l = Math.max(col.r, col.g, col.b, .01), hung = a.kind === 'hung' || a.kind === 'belt'; street.own.uPad.value[i].set(a.x, a.z + (hung ? 4 : 0), Math.max(5, Math.max(a.w || 6, a.d || 6) * .8)); return { key: a.key, r: col.r / l, g: col.g / l, b: col.b / l, pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .42 }), first: a.cue.reduce((m, c) => Math.min(m, c.t), Infinity), P: a.P }; });
        street.own.uN.value = pads.length; street.restage(); dress.stale();
        shops = SHOPKEYS.map((k, i) => pads.find(p => p.key === k) || (pads.length ? pads[(i * 3) % pads.length] : null)); shops.forEach((p, i) => { if (p) U.uShopC.value[i].set(p.r, p.g, p.b); });
      },
      update(dt, songTime, camera, energy, cues){
        score(cues); const t = songTime, tau = t < 0 ? t : t % G.P, awake = G.awake(t), flood = G.flood(t), agree = G.agree(t), dim = G.dim(t), out = 1 - .92 * flood;
        U.uTime.value = t; U.uStep.value = Math.max(0, G.beatOf(t)); U.uAgree.value = agree; U.uAwake.value = awake; U.uFlood.value = flood; U.uCut.value = flood > 0 && tau >= G.lastT ? -9 + 74 * flood : -99; U.uLamp.value = (.92 + .08 * awake) * (1 - .72 * flood) * (.3 + .7 * dim); U.uDim.value = dim; U.uPane.value = G.pane(t); U.uAxle.value = G.axle(t); if (dress.light(dim)) street.restage(); U.uLevel.value = G.level(t);
        G.climb(t, two); U.uClimb.value.set(yOfHeight(two[0]), two[1] * out); G.band(t, two); U.uBand.value.set(yOfHeight(two[0]), two[1] * out);
        for (let i = 0; i < NR; i++) U.uR.value[i] = G.right(i, t) * out; for (let i = 0; i < NL; i++) U.uL.value[i] = G.left(i, t) * out;
        G.wash(t, wash); for (let i = 0; i < 4; i++) U.uWash.value[i].set(yOfHeight(wash[i * 2]), wash[i * 2 + 1] * out); const st = G.stride(t); U.uStride.value.set(st[0] * out, st[1] * out);
        let leaf = 0; for (let i = 0; i < SEGS; i++){ const v = sign.seg[i] = G.seg(i, t) * (.22 + .78 * dim); leaf += v; } U.uLeaf.value = leaf / SEGS; for (let i = 0; i < 3; i++) sign.seg[SEGS + i] = G.word(i, t) * (.22 + .78 * dim);
        for (let i = 0; i < 23; i++){ const p = shops[i]; let v = 0; if (p && tau >= p.first) v = (.34 * Math.min(1, (tau - p.first) / .2) + .66 * p.pulse.at(t)) * out; U.uShop.value[i] = v * dim; } U.uShop.value[OTHER] = .22 * awake * out * dim;
        const up = Math.max(0, Math.min(1, (awake - .16) / .3)); for (let i = 0; i < MAX_PAD; i++){ const v = street.own.uPadC.value[i], p = pads[i]; if (!p){ v.set(0, 0, 0); continue; } const e = (.05 + .16 * up + (.5 + .7 * up) * p.pulse.at(t) + .10 * p.pulse.next(t)) * (.12 + .88 * dim); v.set(p.r * e, p.g * e, p.b * e); }
        G.key(t, kbuf); for (let i = 0; i < 88; i++) keys.own.uKey.value[i].set(kbuf[i * 2], kbuf[i * 2 + 1]);
        el.update(G, t, U, halos); { const a = G.axle(t); halos.set(2, 0, 22.95, -47.3, 3.4 + 2 * a, .9 * a * a); } spine.update(G.beatOf(t));
        const r = G.rain(t), s = street.own; s.uRain.value = r; s.uWetT.value = .35 + .5 * r; s.uRing.value = t; s.uSheet.value = t >= G.P && tau < G.lastT ? flood : 0; G.front(t, edge); s.uFront.value.set(G.marks[1]?.[0] ?? 0, G.marks[1]?.[2] ?? -4, edge[0]); s.uEdge.value = edge[1];
        for (let i = 0; i < 2; i++){ const m = G.marks[i], a = G.mark(i, t); if (m) s.uMark.value[i].set(m[0], m[2], a, i ? 9 : 7); halos.set(3 + i, m ? m[0] : 0, m ? m[1] + (i ? .3 : -.5) : -999, m ? m[2] : 0, i ? 2.6 : 2.6, a < 1 ? (i ? .5 : .7) * Math.exp(-a * (i ? 5 : 6)) : 0); } rain.own.uRain.value = r * r * .9 + .08 * r; rain.own.uFall.value = G.fall(t); rain.own.uV.value = rain.rate(r);
        for (let i = 0; i < 6; i++) s.uDrip.value[i].set(i % 2 ? 11.5 : -11.5, r > .02 && t > 0 && t < G.lastT ? G.drip(i, t) : 1);      // (one drop a left-hand note)
        clock.own.uHour.value = G.hour(t); clock.own.uBell.value = G.clock(t); for (let i = 0; i < 6; i++) clock.own.uTune.value[i] = G.tune(i, t);
      },
      resize(w, h, p){ street.size(w * p, h * p); },
      xr(on){ street.mesh.visible = !on; plain.visible = on; },
      dispose(){ dress.dispose(); gutter(null); footing.dispose(); spine.dispose(); brass.dispose(); iron.dispose(); dot.dispose(); U.uAtlas.value.dispose(); U.uSil.value.dispose(); }, nightstreet: { U, el, walls, dress, get G(){ return G; } } };
  },
};
void NIGHT;
