/* THE MOON of the moon pool: one sphere with seas, rays and craters, and the glow round it. There are two of each: the
   moon itself, and its GHOST, which only the lake's own picture is drawn with (moonpool-water.js): what is under the water
   at −h is seen in a mirror as a thing at +h, upside down, so that in the water it is the right way up. */
import * as THREE from 'three';
import { STAGE } from './common.js';
import { MOON } from './moonpool-score.js';
import { NOISE } from './moonpool-glsl.js';
const VERT = /* glsl */`varying vec3 vP, vW; uniform float uFlip; void main(){ vP = position * vec3(1., uFlip, 1.); vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`;
const FRAG = /* glsl */`
  precision highp float; varying vec3 vP, vW; uniform float uLight, uUp, uFlip; uniform vec3 uC; ${NOISE}
  /* one size of crater: a dark floor, a bright rim */
  vec2 pits(vec3 p, float f){ vec3 q = p * f, i = floor(q); float rim = 0., fl = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++){ vec3 c = i + vec3(x, y, z), o = c + .5 + .42 * (vec3(h1(c), h1(c + 7.3), h1(c + 13.7)) * 2. - 1.); float r = .16 + .26 * h1(c + 3.1), d = length(q - o) / r; if (d < 1.6){ fl = max(fl, 1. - smoothstep(.55, .95, d)); rim = max(rim, smoothstep(.72, 1., d) * (1. - smoothstep(1., 1.5, d))); } } return vec2(rim, fl); }
  float rays(vec3 p, vec3 c, float R){ float d = acos(clamp(dot(p, c), -1., 1.)); vec3 u = normalize(cross(c, vec3(.2, 1., .1))), v = cross(c, u); float a = atan(dot(p, u), dot(p, v)), s = pow(vn(vec3(cos(a), sin(a), 0.) * 9. + c * 9.), 3.) * 3.2 * smoothstep(.34, .62, fbm(p * 9. + c * 4.)); return exp(-d / R) * s * smoothstep(.08, .2, d) + exp(-pow(d / (R * .16), 2.)) * .5; }
  void main(){
    vec3 p = normalize(vP), n = normalize(vW - uC); float mu = max(0., dot(n, normalize(cameraPosition - vW)));
    float sea = fbm(p * 1.55 + vec3(4.1, 1.7, 9.2)) + .28 * fbm(p * 4.3); sea = smoothstep(.50, .70, sea + .12 * dot(p, normalize(vec3(-.45, .45, .75))));
    vec2 a = pits(p, 5.), b = pits(p + 3., 11.), c = pits(p - 5., 23.); float g = fbm(p * 14.);
    float alb = mix(.86, .27, sea) + .16 * (g - .5) + (1. - .55 * sea) * (.09 * a.x - .10 * a.y + .08 * b.x - .08 * b.y + .06 * c.x - .06 * c.y);
    alb += .055 * rays(p, normalize(vec3(.30, -.86, .42)), .24) + .045 * rays(p, normalize(vec3(-.70, .10, .70)), .2) + .035 * rays(p, normalize(vec3(.74, .44, .50)), .16);
    vec3 tint = mix(vec3(.80, .93, 1.02), vec3(1.05, .985, .87), .25 + .75 * uUp);
    vec3 col = tint * clamp(alb, .2, 1.0) * mix(.34, 1., pow(mu, .5)) * mix(1.06, .92, uUp) * mix(.06, 1., uLight);
    gl_FragColor = vec4(clamp(col, 0., 4.), cameraPosition.y < ${STAGE.FLOOR.toFixed(2)} ? 0. : 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const GLOW_V = /* glsl */`uniform vec3 uC; uniform float uS; varying vec2 vU; void main(){ vU = position.xy * 2.; vec4 c = viewMatrix * vec4(uC, 1.); c.xy += position.xy * 2. * uS; gl_Position = projectionMatrix * c; }`;
const GLOW_F = /* glsl */`varying vec2 vU; uniform float uLight, uUp; void main(){ float r = length(vU); if (r > 1.) discard; float a = (1. - r) * (1. - r) * exp(-r * 1.6) ; gl_FragColor = vec4(mix(vec3(.34, .48, .56), vec3(.46, .44, .38), uUp) * a * uLight * .46, 0.); }`;
export function makeMoon(U){
  const g = new THREE.SphereGeometry(MOON.R, 96, 64).rotateY(.1), q = new THREE.PlaneGeometry(1, 1), F = STAGE.FLOOR;
  const one = flip => { const uC = { value: new THREE.Vector3() }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uC, uLight: U.uLight, uUp: U.uUp, uFlip: { value: flip } }, vertexShader: VERT, fragmentShader: FRAG }));
    const h = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: { uC, uS: { value: MOON.R * 2.5 }, uLight: U.uLight, uUp: U.uUp }, vertexShader: GLOW_V, fragmentShader: GLOW_F, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
    h.frustumCulled = m.frustumCulled = false; h.renderOrder = 1; return { m, h, uC }; };
  const real = one(1), ghost = one(-1); ghost.m.visible = ghost.h.visible = false; real.m.name = 'moonpool:moon'; ghost.m.name = 'moonpool:moon-ghost';
  return { meshes: [real.m, real.h, ghost.m, ghost.h], ghost: [ghost.m, ghost.h],
    /** y: its height over the water. The one you see stands there; the lake's is as far over the water as it is under */
    set(y){ real.m.position.set(MOON.x, F + y, MOON.z); real.uC.value.copy(real.m.position); ghost.m.position.set(MOON.x, F - y, MOON.z); ghost.uC.value.copy(ghost.m.position);
      real.m.visible = y > -MOON.R; real.h.visible = y > -MOON.R; ghost.m.userData.on = ghost.h.userData.on = y < MOON.R; } };
}
