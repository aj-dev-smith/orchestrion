import * as THREE from 'three';
import { FOOT } from './footing.js';
import { footMaterial } from './nightstreet-shade.js';
/* WHAT THE MACHINES STAND ON: the street's own things, in the street's own light (nightstreet-shade.js footMaterial). On the ground a
   granite kerbstone slab, its top wet setts; a little higher a brownstone stoop (the kit's dais and steps); higher still the landing
   of a fire escape: black riveted iron with rails and a ladder, and wet planks to stand on. The edge is a gas pipe: almost out at rest,
   and it flares when the machine strikes. */
export function streetStyle(U, own, nPad){
  let made = null; return { key: 'nightstreet',
    mats(){ return made ||= { base: footMaterial(U, own, 0, nPad), steel: footMaterial(U, own, 1, nPad), deck: footMaterial(U, own, 2, nPad), edge: gasPipe(U) }; },
    // the belt's kerb stops short of the marble's drain, which is sunk in the street just in front of it
    flush(spec, kit){ if (spec.kind !== 'belt') return null; kit.forms.flush({ ...spec, hd: spec.hd - .5 }); return true; },
    dispose(){ if (made) for (const m of Object.values(made)) m.dispose(); made = null; } };
}
function gasPipe(U){
  return new THREE.ShaderMaterial({ uniforms: { uPulse: { value: new Float32Array(FOOT.MAX_PULSE) }, uDim: U.uDim }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aColor; attribute float aPulse; uniform float uPulse[${FOOT.MAX_PULSE}], uDim; varying vec3 vC; void main(){ float p = uPulse[int(aPulse + .5)]; vC = mix(vec3(1., .52, .17) * dot(aColor, vec3(.4)), aColor, .22) * (.035 + .62 * p * p) * uDim; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
