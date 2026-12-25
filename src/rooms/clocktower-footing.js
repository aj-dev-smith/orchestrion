import { tintStyle } from './footing3d.js';
/* WHAT THE MACHINES STAND ON: clock plates. Blackened steel with a turned grain, brass-edged, on blued pillars. */
export const plateStyle = () => tintStyle({ key: 'clocktower', base: { color: 0x5d5a58, metalness: .55, roughness: .46, grain: true, envMapIntensity: .8 },
  steel: { color: 0x9b7440, metalness: .9, roughness: .36, envMapIntensity: .95 }, deck: { color: 0x262b36, metalness: .7, roughness: .42, envMapIntensity: .8 } });
