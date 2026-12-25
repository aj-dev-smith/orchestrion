import { FOOT } from './footing.js';
import { tintStyle } from './footing3d.js';
/* WHAT THE MACHINES STAND ON: the orrery's own metals. Midnight enamel plinths, brass legs and rails, blued steel decks.
   A plinth's top is enamel let into a brass rim (the kit's own cap is brass all over: under the belt that is a tan slab as big as a room). */
const RIM = .16;
const inlaid = form => (p, kit) => { if (p.open) return null; kit.forms[form](p); const T = p.fixed ? kit.floor + FOOT.KERB : p.top; kit.box('deck', -p.hw + RIM, p.hw - RIM, T - .02, T + .010, -p.hd + RIM, p.hd - RIM); return true; };
export const orreryStyle = () => ({ ...tintStyle({ key: 'orrery',
  base: { color: 0x1b2c66, roughness: .42, metalness: .1, envMapIntensity: .4, emissive: 0x050a20, emissiveIntensity: .8 },
  steel: { color: 0xc8903e, roughness: .30, metalness: .92, envMapIntensity: 1.2, emissive: 0x2a1604, emissiveIntensity: .6 },
  deck: { color: 0x1c2a5c, roughness: .55, metalness: .1, envMapIntensity: .3, emissive: 0x040716, emissiveIntensity: .8 } }),
  flush: inlaid('flush'), low: inlaid('low') });
