import { tintStyle } from './footing3d.js';
/* WHAT THE MACHINES STAND ON: the orrery's own metals. Midnight enamel plinths, brass legs and rails, blued steel decks. */
export const orreryStyle = () => tintStyle({ key: 'orrery',
  base: { color: 0x1b2c66, roughness: .30, metalness: .35, envMapIntensity: .8, emissive: 0x050a20, emissiveIntensity: .8 },
  steel: { color: 0xc8903e, roughness: .30, metalness: .92, envMapIntensity: 1.2, emissive: 0x2a1604, emissiveIntensity: .6 },
  deck: { color: 0x2c3a5e, roughness: .42, metalness: .75, envMapIntensity: .7 } });
