import * as THREE from 'three';
import { solveHome, NW, HINGE } from './clocktower-home-score.js';
import { makeCrown, makePetals } from './clocktower-home-crown.js';
import { makeLight } from './clocktower-home-light.js';
import { makeWorlds } from './clocktower-home-worlds.js';
/* ============================================================
   HOME (track 10) in track 1's clock. Everything of the finale is in clocktower-home*.js and is on only while the
   song's world has a `home` (clocktower-home-score.js): for any other song this group is hidden and nothing it could
   touch is touched. The room (clocktower.js) calls:
     score(cues, G)      the song (once per set of cues) → on or off
     hour(t, h)          the hands · sun(t, out), light(t): after the room has set its own
     update(t, hands)    last
   ============================================================ */
export function makeHome(U, envMap, walls, air){
  const group = new THREE.Group(); group.name = 'home'; group.visible = false; const hand = [0, 0]; let S = null, M = null, px = 720;
  /* built when the first song with a `home` is cued, and never for any other: track 1 pays nothing for it */
  const make = () => { const crown = makeCrown(U, envMap, walls.mats), petals = makePetals(walls), light = makeLight(U, air.group), worlds = makeWorlds(U, envMap); group.add(light.group, crown.group, worlds.group); M = { crown, petals, light, worlds }; light.px(px); worlds.px(px); };
  return { group, get on(){ return !!S; }, get S(){ return S; },
    score(cues, G){ S = solveHome(cues, G); group.visible = !!S; if (S){ if (!M) make(); M.worlds.score(S); } else if (M){ M.petals.set(0, hand); M.light.off(); } },
    hour: (t, h) => S ? S.hour(t) : h,
    sun(t, out){ if (S) S.sun(t, out); return out; },
    light(t){ if (S) M.light.set(S, t); },
    fog(t, fog, own){ if (S) fog.density = own.density * (1 - .72 * S.noon(t)); },                 // (noon is clear)
    update(t, minA, hourA){ if (!S) return; hand[0] = minA; hand[1] = hourA; M.petals.set(HINGE.OPEN * S.open(t), hand); M.crown.update(S, t); M.worlds.update(S, t); },
    px(v){ px = v; if (M){ M.light.px(v); M.worlds.px(v); } }, dispose(){ M?.worlds.dispose(); } };
}
export { NW };
