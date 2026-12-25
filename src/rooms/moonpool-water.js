/* ============================================================
   THE LAKE: a true mirror (three's Reflector: the hall and every machine drawn again from under the water), dead flat;
   all that moves is its normal, and only the music's rings move that (moonpool-glsl.js pool), plus a slow swell
   that is as high as the music is loud. In a rest it is glass.
     · THE LIE: while the moon is under the water, the lake's own picture is drawn with a moon in it (the ghost: the
       moon seen through the surface is the same ray as a moon reflected from above it), and the hall is drawn
       without one. It is not up there. Coming up, the two are one moon cut by the water line
     · a ring bends a far thing (the moon, the vault) a lot and a near one (a machine) a little: the mirror picture's
       alpha says which is which
   In a headset (no second pass per eye) the lake paints its own moon and a plain vault.
   ============================================================ */
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { STAGE } from './common.js';
import { HALL } from './moonpool-stone.js';
import { RINGS_GLSL } from './moonpool-glsl.js';
const SCALE = .62;
const VERT = /* glsl */`
  uniform mat4 textureMatrix; varying vec3 vW;
  void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const FRAG = mirror => /* glsl */`
  precision highp float;
  varying vec3 vW; uniform vec4 uMoon; uniform float uT, uLight, uUp, uLoud; uniform vec3 uNight; uniform float uVeil[6]; uniform vec4 uEmber; uniform float uDawn; uniform vec3 color;
  ${mirror ? 'uniform sampler2D tDiffuse; uniform mat4 textureMatrix; uniform mat4 uToLocal;' : ''} ${RINGS_GLSL}
  float dith(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  ${mirror ? `vec4 look(vec3 R, float D){ vec4 u = textureMatrix * uToLocal * vec4(vW + R * D, 1.); return texture2D(tDiffuse, clamp(u.xy / u.w, .002, .998)); }`
    : `vec4 look(vec3 R, float D){ vec3 c = vec3(uMoon.x, vW.y + max(abs(uMoon.y), 20.), uMoon.z) - vW; float b = dot(c, R), d2 = dot(c, c) - b * b; float m = smoothstep(uMoon.w * uMoon.w, uMoon.w * uMoon.w * .93, d2) * step(0., b), h = exp(-max(0., sqrt(d2) - uMoon.w) / 40.);
         return vec4(mix(vec3(.06, .085, .10), vec3(.02, .03, .04), R.y) + uLight * (vec3(.85, .92, 1.) * m + vec3(.10, .14, .17) * h), 0.); }`}
  void main(){
    vec3 V = vW - cameraPosition; float dist = length(V); V /= dist; vec2 q = vW.xz;
    float foot = max(length(dFdx(q)), length(dFdy(q)));
    vec4 w = pool(q, foot); vec2 s = w.xy;
    // the swell: three long trains, as high as the music is loud
    float sw = uLoud * uLoud * .020; s += sw * (vec2(.9, .43) * sin(dot(q, vec2(.9, .43)) * .31 - uT * 2.1) + vec2(-.5, .86) * sin(dot(q, vec2(-.5, .86)) * .47 - uT * 2.6) * .7 + vec2(.24, -.97) * sin(dot(q, vec2(.24, -.97)) * .83 - uT * 3.4) * .5) * (1. - smoothstep(1., 5., foot));
    vec3 n = normalize(vec3(-s.x, 1., -s.y)), R = reflect(V, n), R0 = vec3(V.x, -V.y, V.z); R.y = max(R.y, .012); R = normalize(R);
    // the mirror. near things (alpha 1) are taken from a short throw, far ones from a long one, drawn out a little up and down where the waves are too fine to see
    float j = dith(gl_FragCoord.xy), rough = (.0016 + .010 * uLoud * smoothstep(20., 160., dist)) ; vec3 up = vec3(0., 1., 0.);
    vec4 N = look(R, 7.), A = vec4(0.);
    for (int i = 0; i < 4; i++){ float o = (float(i) + j) / 4. - .5; A += look(normalize(R + up * o * rough * 6.), 150.); } A *= .25;
    vec3 refl = mix(A.a > .55 && N.a < .5 ? mix(A.rgb, N.rgb, .7) : A.rgb, N.rgb, smoothstep(.2, .9, N.a));
    // (seen from above, water shows what is under it: nothing. Only what shines is still in it)
    float steep = smoothstep(.45, .92, -V.y), fres = mix(.80, .97, pow(1. - max(0., -V.y), 3.)) * mix(1., mix(.16, 1., smoothstep(.16, .5, max(refl.r, refl.g))), steep);
    // what the marble's ring has uncovered, and what its last one has put out
    float shut = smoothstep(uVeil[5] - 1., uVeil[5] + 5., distance(q, vec2(uVeil[3], uVeil[4])) + step(uVeil[5], .001) * 99.), lit = smoothstep(uVeil[2] + 1., uVeil[2] - 5., distance(q, vec2(uVeil[0], uVeil[1]))) * shut;
    vec3 col = refl * fres * vec3(.90, .97, 1.02) * mix(mix(.05, .24 + .30 * uDawn, max(shut, smoothstep(.8, 1.7, refl.r))), 1., lit) + vec3(.004, .010, .018) * steep;
    vec3 em = uEmber.xyz - vW; col += vec3(1., .60, .24) * uDawn * uEmber.w * (.9 / (30. + dot(em, em)));                       // (the marble's own light, going down)
    // under the surface: the lake holds a little of the moon's light, most over the moon itself
    vec3 c = vec3(uMoon.x, vW.y - abs(uMoon.y), uMoon.z) - vW; vec3 T = V; float b = dot(c, T), r2 = sqrt(max(0., dot(c, c) - b * b)); col += vec3(.030, .062, .070) * exp(-max(0., r2 - uMoon.w * .8) / 60.) * uLight * lit * (1. - .5 * uUp);
    // a wave's face turned to the moon shows it: the hair of silver on every ring
    float night = nightAt(uNight, distance(q, uMoon.xz)); vec2 toM = normalize(vec2(uMoon.x, uMoon.z) - q); float face = dot(s, -toM), crest = max(0., w.z);
    col += vec3(.74, .87, 1.) * uLight * (1. + .6 * uUp * (1. - night)) * (1.5 * max(0., face) + 2.0 * crest * crest * 6. + .45 * crest) * (.45 + .55 * exp(-dist / 90.)) * mix(.4, 1., lit);
    col += vec3(1., .66, .24) * max(0., w.w) * 4.4 * (.5 + .5 * exp(-dist / 80.));
    float hz = smoothstep(120., 330., dist) * .55; col = mix(col, mix(vec3(.010, .015, .022), vec3(.032, .054, .072) + vec3(.05, .075, .086) * pow(max(0., dot(normalize(vec2(uMoon.x, uMoon.z) - cameraPosition.xz), normalize(V.xz))), 7.), uLight) * (1. - .7 * night), hz);
    gl_FragColor = vec4(clamp(col, 0., 4.), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
export function makeWater(U, renderer, ghost, only){
  const pr = renderer ? renderer.getPixelRatio() : 1, size = (w, h, p) => [Math.max(256, Math.round(w * p * SCALE)), Math.max(256, Math.round(h * p * SCALE))], [tw, th] = size(innerWidth, innerHeight, pr);
  const geo = () => new THREE.PlaneGeometry(2.3 * HALL.RX, 2.3 * HALL.RZ), shared = () => ({ uRA: U.uRA, uRB: U.uRB, uMoon: U.uMoon, uT: U.uT, uLight: U.uLight, uUp: U.uUp, uLoud: U.uLoud, uNight: U.uNight, uVeil: U.uVeil, uEmber: U.uEmber, uDawn: U.uDawn });
  const lake = new Reflector(geo(), { shader: { name: 'MoonpoolLake', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: VERT, fragmentShader: FRAG(true) }, textureWidth: tw, textureHeight: th, multisample: 0, clipBias: 0 });
  const place = m => { m.rotation.x = -Math.PI / 2; m.position.set(0, STAGE.FLOOR, HALL.z); m.updateMatrixWorld(true); m.frustumCulled = false; return m; };
  place(lake); lake.name = 'moonpool:lake'; Object.assign(lake.material.uniforms, shared(), { uToLocal: { value: lake.matrixWorld.clone().invert() } });
  // the lake's own picture: with the moon that is under it, without what only the hall may see
  const draw = lake.onBeforeRender; lake.onBeforeRender = function (...a){ const g = ghost.map(o => o.visible), h = only.map(o => o.visible); ghost.forEach(o => { o.visible = o.userData.on !== false; }); only.forEach(o => { o.visible = false; });
    draw.apply(lake, a); ghost.forEach((o, i) => { o.visible = g[i]; }); only.forEach((o, i) => { o.visible = h[i]; }); };
  const plain = place(new THREE.Mesh(geo(), new THREE.ShaderMaterial({ uniforms: { ...shared(), color: { value: new THREE.Color() } }, vertexShader: VERT.replace('uniform mat4 textureMatrix; ', ''), fragmentShader: FRAG(false) }))); plain.visible = false; plain.name = 'moonpool:lake-xr';
  return { meshes: [lake, plain], lake, xr(on){ lake.visible = !on; plain.visible = on; }, resize(w, h, p){ lake.getRenderTarget().setSize(...size(w, h, p)); } };
}
