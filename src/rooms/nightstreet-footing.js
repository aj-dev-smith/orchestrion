import * as THREE from 'three';
/* WHAT THE MACHINES STAND ON: the street's own things. On the ground a granite kerbstone slab with an iron edge; a little
   higher a brownstone stoop (the kit's dais and steps, in brownstone); higher still the landing of a fire escape: black
   riveted iron with rails and a ladder. */
export function streetStyle(){
  let made = null; return { key: 'nightstreet',
    mats(kit, ctx = {}){ if (made) return made; const M = (slot, o) => new THREE.MeshStandardMaterial({ map: kit?.mats?.[slot]?.map ?? null, envMap: ctx.envMap ?? null, envMapIntensity: .55, ...o });
      made = { base: M('base', { color: 0xb78468, roughness: .62, metalness: .05, emissive: 0x2a1408, emissiveIntensity: .45 }), steel: M('steel', { map: null, color: 0x2c3a3a, roughness: .36, metalness: .72, envMapIntensity: .9, emissive: 0x0a1012, emissiveIntensity: .6 }), deck: M('deck', { color: 0x6e6a60, roughness: .48, metalness: .25, emissive: 0x120d08, emissiveIntensity: .5 }) }; return made; },
    // the belt's kerb stops short of the marble's drain, which is sunk in the street just in front of it
    flush(spec, kit){ if (spec.kind !== 'belt') return null; kit.forms.flush({ ...spec, hd: spec.hd - .5 }); return true; },
    dispose(){ if (made) for (const m of Object.values(made)) m.dispose(); made = null; } };
}
