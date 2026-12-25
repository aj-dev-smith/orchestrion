import * as THREE from 'three';
import { STAGE } from './common.js';
import { makePulse } from './pulse.js';
import { solveLoom, CLOTH } from './loom-score.js';
import { makeLight, FILL, fillAt, pathAt, sunlit, PATH, S_MAX, FLOOR_Y } from './loom-light.js';
import { makeSky } from './loom-sky.js';
import { makeCloth, RAILS } from './loom-cloth.js';
import { makeFrame, merge, rbox } from './loom-frame.js';
import { makeNave, NAVE, pierZ } from './loom-nave.js';
import { makeAir } from './loom-air.js';
import { benchStyle } from './loom-footing.js';
import { makeSpine } from '../album/spine.js';
import { trs } from './common.js';
/* ============================================================
   THE LOOM (album, track 4): a mill the size of a cathedral, whose vault was never built. The fugue weaves it.

   Behind the stage stands one colossal loom. Its cloth IS the score (loom-score.js): pitch across, time along,
   a colour a voice, the subject edged in gold. The warp below the fell is already dyed with the next fourteen
   seconds; a note rises through it, meets its shuttle at the fell exactly as it sounds, and goes on up as cloth
   at the speed of the belt's own chains: up the wall, over the shoulder, down the nave on two brass rails. On
   the last chord its rod locks home on the last rib. The building has a roof.
   The low sun is behind it, so the same score lies in coloured light on the floor among the machines
   (loom-light.js: one sun, one score texture, everything asks the same function).
   Four bobbins, one a voice, are wound with exactly the thread the voice needs. When a new entry begins, every
   earlier statement of the subject still hanging in the cloth lights again, note for note.
   ============================================================ */
/* who sings what (the furniture is painted before the song's own word arrives: rooms/index.js places first) */
const VOICE = { harpcolumn: '#ff3355', kalimba: '#ff3355', staircase: '#ff3355', bowwheel: '#ff3355', dulcimer: '#38e0a0', tonguedrum: '#38e0a0', glassharp: '#38e0a0', marimba: '#ff9a2e', horns: '#ff9a2e', organ: '#3f7bff', pogo: '#3f7bff', bells: '#ffe2a0', handbells: '#ffe2a0' };
const DYES = ['#3f7bff', '#ff9a2e', '#38e0a0', '#ff3355'], SPINE_AT = [-15, -70];
/* a dye as light: the same colour, pulled apart from its neighbours and evened out in brightness */
function dyeVec(hex, out, c){ c.set(hex || '#ffffff'); const l = .2126 * c.r + .7152 * c.g + .0722 * c.b, k = Math.min(Math.min(2.2, .36 / Math.max(.05, l)) ** .55, .84 / Math.max(c.r, c.g, c.b)), m = .008; return out.set((c.r + m) * k, (c.g + m) * k, (c.b + m) * k); }

export default {
  key: 'loom', label: 'The Loom',
  build(scene, { envMap, renderer }){
    const group = new THREE.Group(); group.name = 'loom room'; const light = makeLight(), style = benchStyle(light, VOICE);
    const cloth = makeCloth(light, { envMap }), frame = makeFrame(light, { envMap }), nave = makeNave(light, { envMap }), air = makeAir(light);
    const std = o => new THREE.MeshStandardMaterial({ envMap, ...o }), brassS = sunlit(std({ color: 0xd09a4c, metalness: .85, roughness: .32, envMapIntensity: 1.1, emissive: 0x2a1704 }), light, { detail: 'metal' }), ironS = sunlit(std({ color: 0x3a322a, metalness: .75, roughness: .5 }), light, { detail: 'metal' });
    const spine = makeSpine({ envMap, floor: STAGE.FLOOR, top: 170, brass: brassS, iron: ironS }); spine.group.position.set(SPINE_AT[0], 0, SPINE_AT[1]); spine.group.traverse(o => { if (o.isMesh) o.userData.boxes = []; });
    group.add(makeSky(light), nave.group, frame.group, spine.group, cloth.group, air.group);

    /* the rod the cloth hangs from, on its two carriages: what it is all pulled by */
    const rod = new THREE.Group(); rod.name = 'the rod'; { const W = CLOTH.HALF + 2.1, b = [[new THREE.CylinderGeometry(.55, .55, 2 * W, 24).rotateZ(Math.PI / 2), null]], i = [], w = []; for (const s of [-1, 1]){ b.push([new THREE.SphereGeometry(.95, 24, 16), trs(s * (W + .9), 0, 0)]); i.push([rbox(1.1, 3.4, 1.9, .2), trs(s * W, 0, .1)]); for (const y of [-1.1, 1.1]) w.push([new THREE.CylinderGeometry(.62, .62, .5, 24).rotateZ(Math.PI / 2), trs(s * (W + .75), y, .1)]); }
      for (const [g, m] of [[merge(b), brassS], [merge(i), ironS], [merge(w), brassS]]){ const o = new THREE.Mesh(g, m); o.userData.boxes = []; rod.add(o); } } group.add(rod);

    /* the catches on the last rib, two at each end of it: an iron jaw before the rod and one behind, hung over its road. They close a notch a beat */
    const ZC = pierZ(NAVE.BAYS), jaws = []; { const X = CLOTH.HALF + 1.05, Y = PATH.YC + PATH.RC, arm = merge([[rbox(.8, 3.7, .9, .16), trs(0, -1.6, 0)], [rbox(.8, .8, 2.1, .16), trs(0, -3.45, -.75)], [rbox(.8, 1.2, 1.5, .16), trs(0, .1, .35)]]), pin = merge([[new THREE.CylinderGeometry(.42, .42, 1.25, 20).rotateZ(Math.PI / 2), null], [rbox(.86, .28, 1.5, .06), trs(0, -3.06, -.75)]]), bars = [];
      for (const s of [-1, 1]){ bars.push([rbox(.5, .9, 6.2, .14), trs(s * X, Y + 2.75, ZC)], [rbox(.6, 3.4, 1.5, .14), trs(s * X, Y + 4.1, ZC)]); for (const k of [-1, 1]){ const g = new THREE.Group(); g.position.set(s * X, Y + 2.7, ZC + k * 2.35); g.rotation.y = k > 0 ? 0 : Math.PI; const h = new THREE.Group(); for (const [ge, ma] of [[arm, brassS], [pin, ironS]]){ const o = new THREE.Mesh(ge, ma); o.userData.boxes = []; h.add(o); } g.add(h); group.add(g); jaws.push(h); } }
      const o = new THREE.Mesh(merge(bars), ironS); o.name = 'the catches'; o.userData.boxes = []; group.add(o); }

    let L = null, seen = null, voiceOfKey = {}, ends = []; const dye = light.u.uDye.value, col = new THREE.Color(), q = [0, 0, 0], own = [0, 0, 0, 0], fogCol = new THREE.Color(), gold = light.u.uGold.value;
    const T = cloth.threads, SX = cloth.warp.uSx.value, SA = cloth.warp.uSa.value, sx = [0, 0, 0, 0];
    const NB = 4, slot = i => NB + 1 + i;                   // threads 0–3: the bobbins' · 4: the marble's · 5…: the machines'
    function bind(){                                        // which voice each machine's thread belongs to
      if (!L) return; voiceOfKey = {}; L.voices.forEach((v, i) => v.machines.forEach(k => { voiceOfKey[k] = i; })); L.gold.machines.forEach(k => { voiceOfKey[k] = 4; });
      for (let i = 0; i < cloth.MAX - NB - 1; i++){ const e = ends[i], v = e ? voiceOfKey[e.key] : undefined; T.uK.value[slot(i)].set(0, 0, v === undefined ? 0 : .05, 0); if (v !== undefined){ T.uA.value[slot(i)].copy(e.at); T.uC.value[slot(i)].copy(v === 4 ? gold : dye[v]); } }
    }
    function score(cues){ if (L && cues === seen) return; seen = cues; L = solveLoom(cues); light.score(L); for (let i = 0; i < 4; i++) dyeVec(L.voices[i]?.color || DYES[i], dye[i], col); bind(); }

    const px = v => { cloth.px.value = v; air.px.value = v; }, resize = (w, h, pr) => px(h * pr);
    if (renderer?.getSize){ const v = renderer.getSize(new THREE.Vector2()); resize(v.x, v.y, renderer.getPixelRatio()); }
    /* the two fills of the house (the room's `mood`) go with the day: the host sets them back when another room comes in */
    const AMB = .62 * FILL, HEMI = .85 * FILL, fills = scene.children.filter(o => o.isAmbientLight || o.isHemisphereLight), NOON = new THREE.Color(0xffd6a4), SLATE = new THREE.Color(0x9db0d6);
    const fog = new THREE.FogExp2(0xc9a27c, .0013);

    return { group, ...STAGE, HW: NAVE.X - 6, BACK: PATH.ZW - 2, FRONT: NAVE.FRONT - 6, CEIL: 60, far: 900, fog, background: new THREE.Color(0x8a7f86),
      mood: { ambient: [0x8a90b8, AMB], hemi: [0xffd6a4, 0x8a6240, HEMI] }, footing: style,
      place(anchors){
        const U = nave.floor, solid = { belt: .5, drums: .34, bells: .42, organ: .8 }; let n = 0;
        for (const a of anchors){ if (n >= nave.MAX_BOX || !Array.isArray(a.box)) continue; const b = a.box, c = Math.abs(Math.cos(a.yaw || 0)), s = Math.abs(Math.sin(a.yaw || 0)), hw = Math.min((b[1] - b[0]) / 2, (a.w * c + a.d * s) / 2 * .92), hd = Math.min((b[5] - b[4]) / 2, (a.w * s + a.d * c) / 2 * .85), cx = (b[0] + b[1]) / 2, cz = (b[4] + b[5]) / 2;
          U.uBox0.value[n].set(cx - hw, FLOOR_Y + .01, cz - hd, solid[a.key] ?? .62); U.uBox1.value[n].set(cx + hw, b[3], cz + hd, a.kind === 'hung' ? 0 : 1);
          U.uRug.value[n].set(a.x, a.z, Math.cos(a.yaw || 0), Math.sin(a.yaw || 0)); U.uRugD.value[n].set(VOICE[a.key] && a.kind !== 'hung' ? a.w / 2 + 1.7 : 0, a.d / 2 + 1.5, 0, 0); n++; }
        U.uNB.value = n;
        ends = anchors.filter(a => a.kind !== 'belt' && a.kind !== 'kit').slice(0, cloth.MAX - NB - 1).map(a => ({ key: a.key, i: anchors.indexOf(a), at: new THREE.Vector3(a.x - Math.sin(a.yaw || 0) * a.d * .3, (Array.isArray(a.box) ? a.box[3] : a.y + 4) + .1, a.z - Math.cos(a.yaw || 0) * a.d * .3), pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .5 }) }));
        const belt = anchors.find(a => a.key === 'belt'); T.uA.value[NB].set(belt?.x ?? 0, belt?.box?.[3] ?? 16, belt?.z ?? 0);
        bind();
      },
      update(dt, songTime, camera, energy, cues){
        score(cues); const t = songTime; light.update(L, t); const sun = light.u.uSunC.value, dusk = light.u.uDusk.value;
        frame.update(L, t, dye); spine.update(L.beatsAt(t));
        { const d = fillAt(light.u.uCloud.value, dusk), w = Math.max(0, -light.u.uWarm.value); for (const l of fills){ l.intensity = (l.isAmbientLight ? AMB : HEMI) * d; if (l.isHemisphereLight) l.color.copy(NOON).lerp(SLATE, w * .8); } }
        // the shuttles, the warp they pluck, and the thread each draws from its bobbin
        for (let v = 0; v < 4; v++){ const has = v < L.voices.length, S = cloth.shuttles[3 - v]; S.g.visible = has; const s = has ? L.sound(v, t) : 0, e = has ? L.entered(v, t) : 0; nave.dye.value.setComponent(v, e); if (!has){ SA.setComponent(v, 0); SX.setComponent(v, 0); T.uK.value[v].z = 0; continue; }
          const x = sx[v] = L.shuttle(v, t), R = RAILS[3 - v], d = dye[v]; S.g.position.set(x, R[0], R[1]); const h = .12 + .5 * e + 1.5 * s; S.cm.emissive.setRGB(d.x * h, d.y * h, d.z * h); SX.setComponent(v, x); SA.setComponent(v, s * (Math.abs(x) < 31 ? 1 : 0));
          const B = frame.bobbins[v], K = T.uK.value[v], ta = L.taut(v, t); T.uA.value[v].copy(B.top); T.uB.value[v].set(x, R[0] + .3, R[1]); { const lw = light.u.uLead.value.getComponent(v); T.uC.value[v].copy(d); K.set(.10 * s, 7 - 6 * ta, .085 * (lw > 1 ? 1 + (lw - 1) * 1.3 : 1), (.1 + .3 * e + .8 * s) * lw); } }
        // the marble's gold thread: from the belt to whoever has the subject
        L.owner(t, own); { const K = T.uK.value[NB], on = own[3], a = sx[own[0]] ?? 0, b = sx[own[1]] ?? 0, ra = RAILS[3 - own[0]], rb = RAILS[3 - own[1]], u = own[2]; T.uB.value[NB].set(a + (b - a) * u, ra[0] + (rb[0] - ra[0]) * u + .4, ra[1] + (rb[1] - ra[1]) * u); T.uC.value[NB].copy(gold).multiplyScalar(1.5); K.set(.05 * on, 2.5 - 2 * on, on > .01 ? .10 * on : 0, .3 + .6 * on); }
        for (let i = 0; i < ends.length; i++){ const v = voiceOfKey[ends[i].key]; if (v === undefined) continue; const K = T.uK.value[slot(i)], p = ends[i].pulse.at(t), near = ends[i].pulse.next(t), w = .055 + .075 * Math.min(1, p * 1.5 + .4 * near); if (v === 4){ T.uB.value[slot(i)].set((i % 2 ? 1 : -1) * CLOTH.SELV, PATH.YF, PATH.ZW + .6); K.set(.12 * p, 3.5 - 3 * Math.max(p, near), .14 * Math.min(1, p * 4 + near), .3 + 1.2 * p); continue; }
          const R = RAILS[3 - v]; T.uB.value[slot(i)].set(sx[v], R[0] + .3, R[1]); const lw = light.u.uLead.value.getComponent(v); K.set(.16 * p, 3.2 - 2.8 * Math.max(p, near), w * (lw > 1 ? 1 + (lw - 1) * 1.2 : 1), -.16 + (1.35 * p + .16 * (lw > 1 ? 1 : 0)) * lw); }
        // the machines' colour on the stone round them
        for (let i = 0; i < nave.floor.uTint.value.length; i++) nave.floor.uTint.value[i].set(0, 0, 0); for (const e of ends){ const v = voiceOfKey[e.key]; if (v === undefined || e.i >= nave.MAX_BOX) continue; const p = e.pulse.at(t), on = v === 4 ? Math.min(1, p * 3) : L.entered(v, t); nave.floor.uRugC.value[e.i].copy(v === 4 ? gold : dye[v]).multiplyScalar(.45 + .55 * on); nave.floor.uTint.value[e.i].copy(v === 4 ? gold : dye[v]).multiplyScalar(.10 + .14 * on + 1.0 * p); }
        // the rod
        const h = L.head(t); rod.visible = h < S_MAX + 1; pathAt(Math.min(h, S_MAX), q); rod.position.set(0, q[1] + L.ring(t), q[0]); rod.rotation.x = q[2] + .12 * L.ring(t);          // (it locks home with a shudder)
        { const a = Math.abs(q[0] - ZC) < 12 || L.L > S_MAX - 14 ? L.latch(t) : 1; for (const j of jaws) j.rotation.x = -1.35 * a; }
        const cw = Math.max(0, -light.u.uWarm.value), gw = Math.max(0, light.u.uWarm.value); fogCol.setRGB((.16 + .22 * sun.x) * (1 - dusk * .6), (.14 + .15 * sun.y) * (1 - dusk * .6), (.15 + .08 * sun.z) * (1 - dusk * .4));
        { const l = .3 * fogCol.r + .5 * fogCol.g + .2 * fogCol.b, w = cw * .9; fogCol.setRGB((fogCol.r + (l * .5 - fogCol.r) * w) * (1 + .2 * gw), fogCol.g + (l * .76 - fogCol.g) * w, (fogCol.b + (l * 1.25 - fogCol.b) * w) * (1 - .4 * gw)); } if (scene.fog){ scene.fog.color.copy(fogCol); scene.fog.density = .0013; }
      },
      resize, dispose(){ style.dispose(); light.dispose(); } };
  },
};
