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
  const group = new THREE.Group(); group.name = 'home'; group.visible = false;
  const crown = makeCrown(U, envMap, walls.mats), petals = makePetals(walls), light = makeLight(U, air.group), worlds = makeWorlds(U, envMap, walls.mats, crown); group.add(light.group, crown.group, worlds.group);
  let S = null; const hand = [0, 0];
  return { group, get on(){ return !!S; }, get S(){ return S; },
    score(cues, G){ S = solveHome(cues, G); group.visible = !!S; if (S) worlds.score(S); else { petals.set(0, hand); light.off(); } },
    hour: (t, h) => S ? S.hour(t) : h,
    sun(t, out){ if (S) S.sun(t, out); return out; },
    light(t){ if (S) light.set(S, t); },
    haze: (t, d) => S ? d * (1 - .72 * S.noon(t)) : d,                                             // (the fog's density: noon is clear)
    update(t, minA, hourA){ if (!S) return; hand[0] = minA; hand[1] = hourA; petals.set(HINGE.OPEN * S.open(t), hand); crown.update(S, t); worlds.update(S, t); },
    px(v){ light.px(v); worlds.px(v); }, dispose(){ worlds.dispose(); } };
}
export { NW };
