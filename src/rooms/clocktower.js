import * as THREE from 'three';
import { STAGE } from './common.js';
import { makePulse } from './pulse.js';
import { solveClock, wheelsOf, TRAIN } from './clocktower-score.js';
import { makeUniforms, setSky } from './clocktower-light.js';
import { makeWalls } from './clocktower-dial.js';
import { makeSky } from './clocktower-sky.js';
import { makeTrain } from './clocktower-train.js';
import { makeFloor, MAX_PAD } from './clocktower-floor.js';
import { makeAir } from './clocktower-air.js';
import { plateStyle } from './clocktower-footing.js';
import { makeHome } from './clocktower-home.js';                               // HOME (track 10): on only for a song whose world has a `home`
/* ============================================================
   THE CLOCKTOWER: the top of the tower at first light. We are inside the clock. The great dial stands behind the
   machines with the dawn coming up through it, and it is the only lamp: when the sun clears the cloud the dial throws
   itself across the floor, hands, numerals, wheels and all.

   Everything is played (clocktower-score.js, pure):
     · the TUNE lights the hours: twelve hours, twelve pitches (C at XII, so A is IX and F sharp is VI)
     · the TICK drives the train; every machine has a wheel (some share), which slides into mesh as it first plays, and whose
       rim answers its notes. The train really turns faster as the music fills (`world.rate`)
     · the ESCAPEMENT goes half a tooth a swing, tick and tock, whatever the train does
     · a CRASH, or a stroke of the hour, goes out through the inlay of the floor and over the cloud; a step of the bass drops the weights a notch
     · the HANDS go a minute a bar and stand at six on the sixth stroke of the hour
     · the great PENDULUM is as long as this world's gravity says a sixteen-second swing must be
     · the KEY is wound before the first tick and unwinds until the last
     · the SUN is solved so that, when the marble falls, the point of the hour hand's shadow lies on the drain
   song.world directs it (track 1 and track 10); any other song gets a sunrise of its own.
   ============================================================ */
export default {
  key: 'clocktower', label: 'The Clocktower',
  build(scene, { envMap, renderer }){
    const group = new THREE.Group(); group.name = 'clocktower';
    const floor = STAGE.FLOOR, U = makeUniforms();
    const sky = makeSky(U), walls = makeWalls(U, envMap), train = makeTrain(U, envMap, floor, walls), ground = makeFloor(U, envMap, floor, walls.mats), air = makeAir(U), footing = plateStyle(U, envMap);
    group.add(sky.group, walls.group, train.group, ground.group, air.group);
    const home = makeHome(U, envMap, walls, air); group.add(home.group);            // [home]

    let G = null, seen = null, lit = [], live = [], wheels = [];
    const wakes = new Float64Array(TRAIN.length), sun = [0, 0, -1], col = new THREE.Color(), fog = new THREE.FogExp2(0x1a2740, .0024), bg = new THREE.Color(0x0a1224);
    const score = cues => { if (G && cues === seen) return; seen = cues; G = solveClock(cues); wake(); home.score(cues, G); };   // [home]
    /* the wheels and their machines: wheel k + 1 wakes on group k's beat and answers all of its machines. Wheels left over run from the start */
    function wake(){ if (!G) return; const t0 = G.at(0); wheels = wheelsOf(live.map(a => ({ key: a.key, b: (a.cue.reduce((m, c) => Math.min(m, c.t), Infinity) - t0) / G.beat })), seen?.world)
      .map(g => ({ t: G.at(g.b), pulses: live.filter(a => g.keys.includes(a.key)).map(a => makePulse(a.cue, { P: a.P, start: a.start, decay: .35 })) }));
      for (let k = 0; k < wakes.length; k++) wakes[k] = k && wheels[k - 1] ? Math.max(t0, wheels[k - 1].t) : t0; }
    const glowOf = (k, t) => { const g = wheels[k - 1]; let v = 0; if (g) for (const p of g.pulses) v = Math.max(v, p.at(t)); return (1 - G.slip(k, t, wakes[k])) * (.16 + 1.35 * v + 1.6 * G.flash(k, t, wakes[k])); };
    const resize = (w, h, pr) => { air.px(h * pr); home.px(h * pr); };   // [home]
    if (renderer?.getSize){ const v = renderer.getSize(new THREE.Vector2()); resize(v.x, v.y, renderer.getPixelRatio()); }

    // the two global fills take the hour (the host sets both back on the way out: rooms/index.js applyMood)
    let fills = null; const findFills = () => fills ||= { a: scene.children.find(o => o.isAmbientLight), h: scene.children.find(o => o.isHemisphereLight) };

    return { group, ...STAGE, far: 2000, fog, background: bg, footing,
      mood: { ambient: [0x2a3a62, 1.0], hemi: [0x7fa0dc, 0x3a3440, .6] },
      place(anchors){
        live = anchors.filter(a => a.cue?.length); lit = live.slice(0, MAX_PAD).map(a => { col.set(a.color || '#ffd9a0'); const l = Math.max(col.r, col.g, col.b, .01); return { pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .5 }), r: col.r / l, g: col.g / l, b: col.b / l, up: a.kind === 'hung' }; });
        const u = ground.u; live.slice(0, MAX_PAD).forEach((a, i) => { u.uPad.value[i].set(a.x, a.z, (a.w || 6) / 2, (a.d || 6) / 2); u.uPadR.value[i] = a.yaw || 0; u.uPadH.value[i] = a.kind === 'belt' ? 2 : Math.max(2, ((a.box?.[3] ?? 4) - floor) * .8); }); u.uN.value = Math.min(MAX_PAD, live.length);
        wake();
      },
      update(dt, songTime, camera, energy, cues){
        score(cues); const t = songTime, d = G.day(t); setSky(U, d); home.sun(t, G.sun(t, sun)); U.uSun.value.set(...sun);
        U.uDisc.value = G.disc(t); home.light(t);   // [home]
        U.uT.value = t; const boost = 1 + 1.3 * (1 - U.uDisc.value); U.uKeep.value = 1 / boost;
        const h = home.hour(t, G.hour(t)), hA = (h / 12) * Math.PI * 2, mA = (h % 1) * Math.PI * 2; U.uHand.value.set(mA, hA); U.uMinute.value = (h % 1) * 60 || 60; walls.update(mA, hA);
        { const p = G.panes(t, U.uPane.value); let w = 0; for (let h = 0; h < 12; h++) w += p[h]; U.uWarm.value = w; } G.waves(t, U.uWave.value); G.rings(t, ground.u.uRing.value); ground.u.uSink.value = G.sink(t); { const D = Array.isArray(cues?.world?.drain) && cues.world.drain.length > 1 ? cues.world.drain : null; ground.drop(D ? D[0] : 0, D ? D[1] : 0, D ? G.drop(t) : 0); }
        U.uHaze.value = .4 + .6 * Math.max(0, Math.min(1, (d - .505) / .03));                    // (the light lands first; then the air fills)
        for (let k = 0; k < TRAIN.length; k++) U.uGlow.value[k] = k ? glowOf(k, t) : (t >= G.at(0) ? .20 : 0) + .7 * G.free(t) + 1.1 * Math.exp(-Math.abs(1 - Math.abs(G.tick(t))) * 9) * (t >= G.at(0) ? .4 : 0) * (1 - G.free(t));
        train.update(G, t, wakes); ground.update(G.train(t));
        for (let i = 0; i < MAX_PAD; i++){ const v = ground.u.uPadC.value[i], L = lit[i]; if (!L){ v.set(0, 0, 0); continue; } const s = (L.up ? .4 : 1) * (.05 + .55 * L.pulse.at(t) + .10 * L.pulse.next(t)); v.set(L.r * s, L.g * s, L.b * s); }
        air.update(); home.update(t, mA, hA);   // [home]
        const A = U.uAmb.value, H = U.uHor.value, Mi = U.uMid.value; fog.color.setRGB(H.x * .42 + Mi.x * .30, H.y * .42 + Mi.y * .30, H.z * .42 + Mi.z * .30); if (scene.fog){ scene.fog.color.copy(fog.color); if (scene.fog.isFogExp2) scene.fog.density = .0024 * (1 - .55 * U.uDisc.value); home.fog(t, scene.fog, fog); }      // (against the sun the iron stays black)
        const f = findFills(); if (f.a){ f.a.color.setRGB(A.x * 2.4, A.y * 2.4, A.z * 2.4); f.a.intensity = boost; } if (f.h){ f.h.color.setRGB(Mi.x * 1.6 + H.x * .5, Mi.y * 1.6 + H.y * .5, Mi.z * 1.6 + H.z * .5); f.h.groundColor.setRGB(A.x + U.uSunC.value.x * .06 * U.uDisc.value, A.y + U.uSunC.value.y * .06 * U.uDisc.value, A.z + U.uSunC.value.z * .06 * U.uDisc.value); f.h.intensity = boost; }
      },
      xr(on){ air.xr(on); }, resize, dispose(){ footing.dispose(); home.dispose(); train.dispose(); U.uDialT.value.dispose(); ground.u.uInlay.value.dispose(); } };
  },
};
