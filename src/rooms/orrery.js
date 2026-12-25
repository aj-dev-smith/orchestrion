import * as THREE from 'three';
import { STAGE } from './common.js';
import { makePulse } from './pulse.js';
import { solveOrrery } from './orrery-score.js';
import { makeUniforms } from './orrery-light.js';
import { makeJupiter } from './orrery-jupiter.js';
import { makeSky } from './orrery-sky.js';
import { makePlanets } from './orrery-planets.js';
import { makeDial, MAX_PAD } from './orrery-dial.js';
import { orreryStyle } from './orrery-footing.js';
import { makePlumbing } from './orrery-plumbing.js';
import { ORR } from './orrery-light.js';
/* ============================================================
   THE ORRERY: the orchestra stands on the hub plate of a brass orrery as big as the sky. The album's spine is its axle.

   There is a great round hole in the stars, standing in a brass ring. Nobody mentions it. When the hymn begins the lamp
   behind it is lit, a hair of light runs round the edge, and the hole turns out to be the night side of a world: Jupiter,
   a machine of thirteen enamelled drums, one for each pitch of the hymn, which the hymn then plays.

   Everything is played (orrery-score.js, pure): the ostinato's four wheels are the four toothed rings round the dial, the
   horn tune is engraved in stars and moves the planets, every arm is solved backward so that all of them stand before
   Jupiter on the great downbeat, the scale runs are comets, the dance is a waltz of planets, and the light of the whole
   place is the sun's own angle on its hoop. song.world directs it; any other song gets the same day in its own length.
   ============================================================ */
export default {
  key: 'orrery', label: 'The Orrery',
  build(scene, { envMap }){
    const group = new THREE.Group(); group.name = 'orrery'; const floor = STAGE.FLOOR, U = makeUniforms();
    const sky = makeSky(U), jup = makeJupiter(U, floor), planets = makePlanets(U, envMap, floor), dial = makeDial(U, floor), footing = orreryStyle(), pipes = makePlumbing(U, ORR.zS);
    group.add(sky.group, jup.group, planets.group, dial.group, pipes.group);
    let S = null, seen = null, lit = []; const col = new THREE.Color(), d1 = new THREE.Vector3(), d2 = new THREE.Vector3();
    function score(cues){ if (S && cues === seen) return; seen = cues; S = solveOrrery(cues); jup.score(S); sky.score(S); pipes.score(S, cues?.world); }
    // the two global fills take the hour (the host sets both back on the way out: rooms/index.js applyMood)
    /* The one hemisphere light can lean: once Jupiter is lit its bright pole goes round behind the stage (an amber edge on every
       machine) and its other pole is the dial's bounce on our side of them. It stands straight again whenever this room is put away. */
    let shown = group.visible; const upright = () => fills?.h?.position.set(0, 1, 0);
    Object.defineProperty(group, 'visible', { configurable: true, enumerable: true, get: () => shown, set: v => { shown = v; if (!v) upright(); } });
    let fills = null; const findFills = () => fills ||= { a: scene.children.find(o => o.isAmbientLight), h: scene.children.find(o => o.isHemisphereLight) };
    const fog = new THREE.FogExp2(0x0c1430, .0012);

    return { group, ...STAGE, far: 2000, fog, background: new THREE.Color(0x04060f), footing,
      mood: { ambient: [0x30386a, 1.0], hemi: [0x8a9ede, 0x4a3420, .8] },
      place(anchors){
        pipes.place(anchors.find(a => a.key === 'belt'));
        const live = anchors.filter(a => a.cue?.length), map = {}, u = dial.u;
        for (const a of live) if (sky.KEYS.includes(a.key)) map[a.key] = { first: a.cue.reduce((m, c) => Math.min(m, c.t), Infinity), pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .5 }) };
        sky.place(map);
        lit = live.slice(0, MAX_PAD).map(a => { col.set(a.color || '#ffd9a0'); const l = Math.max(col.r, col.g, col.b, .01); return { pulse: makePulse(a.cue, { P: a.P, start: a.start, decay: .5 }), r: col.r / l, g: col.g / l, b: col.b / l, k: a.kind === 'hung' ? .25 : 1 }; });
        live.slice(0, MAX_PAD).forEach((a, i) => { u.uPad.value[i].set(a.x, a.z, (a.w || 6) / 2, (a.d || 6) / 2); u.uPadR.value[i] = a.yaw || 0; }); u.uN.value = lit.length;
      },
      update(dt, songTime, camera, energy, cues){
        score(cues); const t = songTime, L = S.light(t), on = S.sunOn(t); U.uT.value = t;
        U.uZen.value.set(...L.zen); U.uMid.value.set(...L.mid); U.uHor.value.set(...L.hor); U.uNad.value.set(...L.nad);
        const lamp = L.lamp * S.lampOut(.06, t) * (.35 + .65 * S.out(t)); U.uLampC.value.set(2.0 * lamp, 1.36 * lamp, .72 * lamp).multiplyScalar(S.hold(t));
        { const q = on * (1 - .20 * Math.max(0, Math.min(1, (S.sunTheta(t) - .8) / 1.1))); const f = S.full(t), k = q * (.80 + .20 * f + .08 * S.greatHit(t)); U.uSunJ.value.set(1.42 * k, (.98 + .22 * f) * k, (.60 + .36 * f) * k); }                 // (a crescent wants more light than a full globe)
        sky.update(S, t, L, on);                                                          // (it moves the sun)
        // how much of Jupiter's day is turned to us, and whether the sun itself has cleared its edge
        const j = S.jupiter(t); d1.set(Math.sin(j.az) * 1000, j.y, -38 - Math.cos(j.az) * 1000); d2.copy(U.uSunP.value).sub(d1).normalize(); d1.negate().normalize(); const phase = (1 + d1.dot(d2)) / 2, th = S.sunTheta(t), clear = Math.max(0, Math.min(1, (th - .375) / .09));
        const s = on * clear * (.55 + .45 * Math.min(1, th / 1.6)); L.day = on * Math.min(1, phase * 1.15) * clear * S.full(t);
        U.uSunS.value.set(1.25 * s, .96 * s, .62 * s); U.uShine.value.set(.92 * phase * on, .66 * phase * on, .40 * phase * on);
        jup.update(S, t, L, on); planets.update(S, t, L, on); dial.update(S, t, L, on); pipes.update(S, t); const hold = S.hold(t), dk = .26 * dial.u.uDark.value;
        for (let i = 0; i < MAX_PAD; i++){ const v = dial.u.uPadC.value[i], A = lit[i]; if (!A){ v.set(0, 0, 0); continue; } const e = A.k * hold * (.06 + (.95 + 1.1 * S.dance(t)) * A.pulse.at(t) + .15 * A.pulse.next(t)); v.set(A.r * e + dk * A.k, A.g * e + dk * .56 * A.k, A.b * e + dk * .26 * A.k); }                          // (in the dark every machine keeps a stand lamp)
        const f = findFills(), k = S.tilt(t); if (f.a){ f.a.color.setRGB(...L.fill); f.a.intensity = 1.5 * hold; } if (f.h){ f.h.color.setRGB(...L.sky); f.h.groundColor.setRGB(...L.gnd); f.h.intensity = 1.5 * hold; f.h.position.set(.14 * k, 1 - .52 * k, -.86 * k); }
        fog.color.setRGB(L.mid[0] * .6 + L.hor[0] * .2, L.mid[1] * .6 + L.hor[1] * .2, L.mid[2] * .6 + L.hor[2] * .2); if (scene.fog) scene.fog.color.copy(fog.color);
      },
      dispose(){ footing.dispose(); planets.dispose(); pipes.dispose(); } };
  },
};
