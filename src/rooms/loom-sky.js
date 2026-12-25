import * as THREE from 'three';
import { COMMON } from './loom-light.js';
/* ============================================================
   THE DAY OUTSIDE: we are high up, just under the afternoon's cloud. A sun behind the loom, a gold ceiling
   breaking up, hills in layers a long way down. One sphere, one shader; the floor's polish reads the same sky.
   ============================================================ */
export const SKY = /* glsl */`
vec3 skyBase(vec3 d){
  float sd = max(dot(d, uSun), 0.), y = d.y, az = clamp(dot(normalize(d.xz + 1e-5), normalize(uSun.xz)) * .5 + .5, 0., 1.);
  vec3 hor = mix(vec3(.19, .20, .27), vec3(.95, .50, .17), pow(az, 2.2)), zen = mix(vec3(.012, .062, .135), vec3(.020, .115, .20), az);
  vec3 c = mix(hor, zen, 1. - exp(-max(y, 0.) * 3.2)); c += vec3(1., .62, .26) * (.17 * pow(sd, 7.) + .5 * pow(sd, 60.)) ;
  vec3 dk = mix(vec3(.16, .10, .20), vec3(.018, .026, .075), clamp(y * 1.6 + .1, 0., 1.)); dk += vec3(.62, .20, .07) * exp(-abs(y) * 7.) * pow(az, 2.);
  c = mix(c, vec3(dot(c, vec3(.4))) * vec3(.42, .48, .62), uCloud * uCloud * .95); return mix(c, dk, uDusk);
}`;
export function makeSky(light){
  const mat = new THREE.ShaderMaterial({ uniforms: light.u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; ${COMMON} ${SKY}
      float ridge(float a, float f, float s){ return lf(vec2(a * f + s, s * 3.1)); }
      void main(){ vec3 d = normalize(vD); vec3 c = skyBase(d); float sd = max(dot(d, uSun), 0.), y = d.y, day = 1. - uDusk;
        // the cloud: a ceiling seen from just under it, so it runs away to the horizon
        if (y > .0){ vec2 q = d.xz / (y + .16) * 1.55 + vec2(uTime * .006, uTime * .010); float n = lf(q + .7 * lf(q * .5 + 3.)), n2 = lf(q * 2.7 + 9.), cov = mix(.62, .36, uCloud);
          float k = smoothstep(cov - .02, cov + .12, n + .16 * (n2 - .5)), thick = smoothstep(cov + .02, cov + .24, n + .2 * (n2 - .5)); k *= smoothstep(.0, .12, y);
          vec3 lit = mix(vec3(.58, .37, .27), vec3(1.6, .95, .38), pow(sd, 3.)) * (1. - .45 * uCloud), sh = mix(vec3(.10, .10, .17), vec3(.26, .17, .17), pow(sd, 3.));
          vec3 cl = mix(lit, sh, thick) + vec3(1.2, .8, .4) * pow(sd, 24.) * (1. - thick) * (1. - uCloud * .8); cl = mix(cl, mix(vec3(.10, .07, .13), vec3(.75, .24, .10), pow(max(1. - y * 1.7, 0.), 3.) * (.3 + .7 * pow(sd, 1.5))), uDusk); c = mix(c, cl, k * .9); }
        c += vec3(1., .80, .48) * (smoothstep(.9990, .9999, sd) * 3.5 * uRays * (1. - .75 * min(uAll, 1.)) + .8 * (1. - .5 * min(uAll, 1.)) * pow(sd, 420.)) * day * (1. - .85 * uCloud);
        // the country below: five ridges, each nearer and darker, sunk in gold haze
        if (y < .09){ float a = atan(d.x, -d.z), az2 = clamp(dot(normalize(d.xz + 1e-5), normalize(uSun.xz)) * .5 + .5, 0., 1.); vec3 hz = skyBase(normalize(vec3(d.x, .015, d.z)));
          for (int i = 0; i < 5; i++){ float f = float(i), h = .052 - .040 * f * (1. + .12 * f) + (.040 + .016 * f) * (ridge(a, 5. + 2.5 * f, 13. * f + 2.) - .45);
            float m = smoothstep(h + .0018, h - .0018, y); vec3 g = mix(vec3(.17, .20, .25), vec3(.050, .085, .060), f / 4.) * (.65 + .7 * lf(vec2(a * 42., y * 130.) * (1. + .3 * f)) * (f / 4.) + .2) * mix(vec3(1.), vec3(1.7, 1.2, .7), .4 * day); g = mix(g, vec3(.02, .025, .05), uDusk * .8);
            float fogk = exp(-(h - y) * (14. - 2. * f)) ; c = mix(c, mix(g, hz * .92, clamp(.80 - .17 * f + .18 * (1. - fogk), 0., .95)), m); }
          // a sea of cloud lies in the valleys; the near ridges stand out of it like islands
          if (y < .012){ vec2 e = d.xz / (.055 - y) * .62 + vec2(uTime * .008, 0.), w = e + .8 * lf(e * .45 + 2.); float n = lf(w), sl = lf(w - normalize(uSun.xz) * .34) - n, k = smoothstep(.012, -.020, y) * smoothstep(.40 - .22 * smoothstep(-.12, -.6, y), .52, n + .10 * smoothstep(-.02, -.2, y));
            float g = clamp(.50 - 2.6 * sl + .9 * (n - .5), 0., 1.); vec3 lt = mix(vec3(.80, .66, .56), vec3(1.25, .86, .46), pow(az2, 2.)) * (1. - .5 * uCloud), sd2 = mix(vec3(.17, .21, .33), vec3(.36, .27, .30), az2); vec3 cl = mix(sd2, lt, g * g); cl = mix(cl, mix(vec3(.030, .032, .075), vec3(.16, .075, .12), g), uDusk); cl = mix(cl, hz, .75 * exp(y * 16.)); c = mix(c, cl, k * (1. - .45 * uDusk)); }
          // …and as the light goes, the lamps of a city in the valley
          vec2 q = vec2(a * 90., y * 260.), i = floor(q), fr = fract(q) - .5; float on = step(.80, lh(i + 3.)) * step(y, -.02) * smoothstep(-.30, -.03, y); c += vec3(1., .62, .26) * on * smoothstep(.32, .0, length(fr)) * smoothstep(.45, 1., uDusk) * 1.6 * smoothstep(.38, .62, lf(vec2(a * 6., 4.))); }
        c += vec3(1., .78, .42) * .16 * (uRays - 1.) * pow(sd, 26.) * day * (1. - .8 * uCloud); gl_FragColor = vec4(hourly(c), 1.); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); m.frustumCulled = false; m.renderOrder = -20; m.name = 'sky'; m.userData.boxes = []; m.scale.setScalar(100); return m;
}
