import { litMat } from './clocktower-light.js';
/* WHAT THE MACHINES STAND ON: plinths of dressed slate in bronze frames, riveted, with turned plates on top. The forms are the footing
   kit's own; the panels are drawn in the material, in world units, so a block of any size has whole panels, a bevel round each and a row of
   rivets under its lip. They take the sun, the dial's shadow and the glow of the glass like the floor does. */
const FRAME = `vec3 fn = normalize(cross(dFdx(vGW), dFdy(vGW))); if (dot(fn, cameraPosition - vGW) < 0.) fn = -fn; float flatUp = step(.75, abs(fn.y)); float px = length(fwidth(vGW)) * .8 + .004;
  vec2 q = flatUp > .5 ? vGW.xz : vec2(dot(vGW.xz, normalize(vec2(-fn.z, fn.x) + 1e-5)), vGW.y + 5.5);`;
const SLATE = `{ ${FRAME} float n = n2(q * .55) * .55 + n2(q * vec2(3.1, 4.3)) * .3 + n2(q * 17.) * .15;
  float w = 3.4, x = abs(fract(q.x / w) - .5) * w, joint = w * .5 - x, foot = flatUp > .5 ? 9. : q.y; float bev = smoothstep(.10 + px, .02, joint), frame = max(smoothstep(.26 + px, .26 - px, joint), smoothstep(.24 + px, .24 - px, foot));
  vec3 slate = vec3(.150, .172, .215) * (.62 + .75 * n), bronze = vec3(.36, .235, .105) * (.7 + .5 * n); vec2 rv = vec2(joint - .13, fract(q.y / .62) * .62 - .31); float riv = smoothstep(.070 + px, .045, length(rv)) * (1. - flatUp);
  diffuseColor.rgb = mix(slate, bronze, frame) * (1. - .55 * bev) * (1. + 1.1 * riv); metalnessFactor = mix(.08, .8, frame); roughnessFactor = clamp(mix(.62, .38, frame) + .3 * (n - .5), .15, 1.); }`;
/* the top plates: planks of bronze-edged slate with an engine-turned ring engraved in each, so that a wide one is worth looking at */
const PLATE = `{ ${FRAME} if (flatUp > .5){ vec2 c = (fract(q / 3.6) - .5) * 3.6; float r = length(c), n = n2(q * .8) * .6 + n2(q * 5.) * .4, e = max(abs(c.x), abs(c.y)), seam = smoothstep(1.74 - px, 1.79, e), lip = smoothstep(1.56 - px, 1.60, e) * (1. - seam);
    float ring = smoothstep(.055 + px, .015, abs(r - 1.28)) + smoothstep(.04 + px, .01, abs(r - 1.12)) + smoothstep(.04 + px, .01, abs(r - .34)), ray = smoothstep(.03 + px, .006, abs(mod(atan(c.y, c.x) * 24. / 6.2831853 + .5, 1.) - .5) * r * .26) * step(.40, r) * step(r, 1.06), grain = .5 + .5 * sin(r * 34.) * smoothstep(.12, .02, px);
    vec3 slate = vec3(.105, .122, .155) * (.65 + .6 * n) * (.90 + .16 * grain), brass = vec3(.56, .37, .16) * (.7 + .5 * n); diffuseColor.rgb = mix(slate, brass, clamp(max(lip, ring * .85 + ray * .55), 0., 1.)) * (1. - .75 * seam); metalnessFactor = mix(.25, .85, clamp(lip + ring, 0., 1.)); roughnessFactor = clamp(.44 + .3 * (n - .5), .2, 1.); }
  else { float n = n2(q * vec2(.9, 3.)); diffuseColor.rgb = vec3(.50, .33, .145) * (.65 + .6 * n); roughnessFactor = .36 + .2 * n; } }`;
export function plateStyle(U, envMap){
  let made = null;
  return { key: 'clocktower',
    mats(){ return made ||= {
      base: litMat(U, { color: 0xffffff, metalness: .2, roughness: .6, envMap, envMapIntensity: .5 }, { detail: SLATE, lamp: 1.1, cap: 3 }),
      steel: litMat(U, { color: 0xffffff, metalness: .8, roughness: .4, envMap, envMapIntensity: .8 }, { detail: PLATE, lamp: 1.1, cap: 3 }),
      deck: litMat(U, { color: 0xffffff, metalness: .3, roughness: .5, envMap, envMapIntensity: .6 }, { detail: SLATE + ' ', lamp: 1.1, cap: 3 }) }; },
    dispose(){ if (made) for (const m of Object.values(made)) m.dispose(); made = null; } };
}
