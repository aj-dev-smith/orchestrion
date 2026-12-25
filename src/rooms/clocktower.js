import * as THREE from 'three';
import { STAGE } from './common.js';
import { makePulse } from './pulse.js';
import { solveClock, TRAIN } from './clocktower-score.js';
import { makeUniforms, setSky } from './clocktower-light.js';
import { makeWalls } from './clocktower-dial.js';
import { makeSky } from './clocktower-sky.js';
import { makeTrain } from './clocktower-train.js';
import { makeFloor, MAX_PAD } from './clocktower-floor.js';
import { makeAir } from './clocktower-air.js';
import { plateStyle } from './clocktower-footing.js';
/* ============================================================
   THE CLOCKTOWER: the top of the tower at first light. We are inside the clock. The great dial stands behind the
   machines with the dawn coming up through it, and it is the only lamp: when the sun clears the cloud the dial throws
   itself across the floor, hands, numerals, wheels and all.

   Everything is played (clocktower-score.js, pure):
     · the TUNE lights the hours: twelve hours, twelve pitches (C at XII, so A is IX and F sharp is VI)
     · the TICK drives the train; each wheel is a machine's and slides into mesh as that machine first plays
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
    const sky = makeSky(U), walls = makeWalls(U, envMap), train = makeTrain(U, envMap, floor, walls), ground = makeFloor(U, envMap, floor, walls.mats), air = makeAir(U), footing = plateStyle();
    group.add(sky.group, walls.group, train.group, ground.group, air.group);

    let G = null, seen = null, lit = [], firsts = [];
    const wakes = new Float64Array(TRAIN.length), sun = [0, 0, -1], col = new THREE.Color(), fog = new THREE.FogExp2(0x1a2740, .0024), bg = new THREE.Color(0x0a1224);
    const score = cues => { if (G && cues === seen) return; seen = cues; G = solveClock(cues); wake(); };
    /* a wheel a machine, in the order they first play; the first is the tick's own. Wheels left over run from the start */
    function wake(){ if (!G) return; const t0 = G.at(0); for (let k = 0; k < wakes.length; k++) wakes[k] = k && firsts[k - 1] ? Math.max(t0, firsts[k - 1].t) : t0; }
    const resize = (w, h, pr) => air.px(h * pr); if (renderer?.getSize){ const v = renderer.getSize(new THREE.Vector2()); resize(v.x, v.y, renderer.getPixelRatio()); }

    // the two global fills take the hour (the host sets both back on the way out: rooms/index.js applyMood)
    let fills = null; const findFills = () => fills ||= { a: scene.children.find(o => o.isAmbientLight), h: scene.children.find(o => o.isHemisphereLight) };

    return { group, ...STAGE, far: 2000, fog, background: bg, footing,
      mood: { ambient: [0x2a3a62, 1.0], hemi: [0x7fa0dc, 0x3a3440, .6] },
      place(anchors){
        const live = anchors.filter(a => a.cue?.length); lit = live.slice(0, MAX_PAD).map(a => { col.set(a.color || '#ffd9a0'); const l = Math.max(col.r, col.g, col.b, .01); return { pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .5 }), r: col.r / l, g: col.g / l, b: col.b / l, up: a.kind === 'hung' }; });
        const u = ground.u; anchors.slice(0, MAX_PAD).forEach(() => {}); live.slice(0, MAX_PAD).forEach((a, i) => { u.uPad.value[i].set(a.x, a.z, (a.w || 6) / 2, (a.d || 6) / 2); u.uPadR.value[i] = a.yaw || 0; u.uPadH.value[i] = a.kind === 'belt' ? 5 : Math.max(2, ((a.box?.[3] ?? 4) - floor) * .8); }); u.uN.value = Math.min(MAX_PAD, live.length);
        const by = live.map(a => ({ t: a.cue.reduce((m, c) => Math.min(m, c.t), Infinity), pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .35 }) })).sort((a, b) => a.t - b.t), n = TRAIN.length - 1;
        firsts = by.length > n ? by.filter((_, i) => Math.floor(i * n / by.length) !== Math.floor((i - 1) * n / by.length)) : by; wake();
      },
      update(dt, songTime, camera, energy, cues){
        score(cues); const t = songTime, d = G.day(t); setSky(U, d); G.sun(t, sun); U.uSun.value.set(...sun);
        const e = G.elev(d); U.uDisc.value = Math.max(0, Math.min(1, (e - 2.6) / .8)); U.uT.value = t;
        const h = G.hour(t), hA = (h / 12) * Math.PI * 2, mA = (h % 1) * Math.PI * 2; U.uHand.value.set(mA, hA); U.uMinute.value = (h % 1) * 60 || 60; walls.update(mA, hA);
        G.panes(t, U.uPane.value); G.waves(t, U.uWave.value);
        for (let k = 0; k < TRAIN.length; k++) U.uGlow.value[k] = k ? firsts[k - 1] ? 1.5 * firsts[k - 1].pulse.at(t) : 0 : 1.1 * Math.exp(-Math.abs(1 - Math.abs(G.tick(t))) * 9) * (t >= G.at(0) ? .5 : 0);
        train.update(G, t, wakes); ground.update(G.turn(t));
        for (let i = 0; i < MAX_PAD; i++){ const v = ground.u.uPadC.value[i], L = lit[i]; if (!L){ v.set(0, 0, 0); continue; } const s = (L.up ? .4 : 1) * (.05 + .55 * L.pulse.at(t) + .10 * L.pulse.next(t)); v.set(L.r * s, L.g * s, L.b * s); }
        air.update();
        const A = U.uAmb.value, H = U.uHor.value, Mi = U.uMid.value; fog.color.setRGB(H.x * .42 + Mi.x * .30, H.y * .42 + Mi.y * .30, H.z * .42 + Mi.z * .30); if (scene.fog) scene.fog.color.copy(fog.color);
        const f = findFills(); if (f.a){ f.a.color.setRGB(A.x * 2.4, A.y * 2.4, A.z * 2.4); f.a.intensity = 1; } if (f.h){ f.h.color.setRGB(Mi.x * 1.6 + H.x * .5, Mi.y * 1.6 + H.y * .5, Mi.z * 1.6 + H.z * .5); f.h.groundColor.setRGB(A.x + U.uSunC.value.x * .06 * U.uDisc.value, A.y + U.uSunC.value.y * .06 * U.uDisc.value, A.z + U.uSunC.value.z * .06 * U.uDisc.value); f.h.intensity = 1; }
      },
      xr(on){ air.xr(on); }, resize, dispose(){ footing.dispose(); train.dispose(); U.uDialT.value.dispose(); ground.u.uInlay.value.dispose(); } };
  },
};
