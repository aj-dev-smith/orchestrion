import * as THREE from 'three';
import { rng, trs, instanced, canvasTex } from './common.js';
import { sprayGeometry, foliageMat } from './snowglobe-tree.js';
/* ============================================================
   THE GLASS, and the ROOM IT STANDS IN: a carved walnut base with a brass plate and a winding key,
   a table by the fire, somebody's Christmas tree a long way out of focus. All of it is scenery beyond
   the glass: it is only ever seen through it, or on the way in and out.
   ============================================================ */
const TAU = Math.PI * 2;
export function makeOutside(C, Rg, floor, envMap){
  const group = new THREE.Group(); group.name = 'outside';
  const R = rng(77), baseTop = floor - 1.5, tableY = floor - 47, ringR = Math.sqrt(Rg * Rg - (C.y - baseTop) ** 2);
  const far = o => { o.traverse?.(m => { if (m.isMesh || m.isInstancedMesh) m.userData.boxes = []; }); return o; };

  // the night painted on the inside of the glass: deep blue, stars, a moon, and an aurora when the music earns it
  const nu = { uIn: { value: 1 }, uAur: { value: 0 }, uT: { value: 0 }, uStorm: { value: .3 }, uWarm: { value: 0 } };
  const night = new THREE.Mesh(new THREE.SphereGeometry(Rg - .6, 72, 48), new THREE.ShaderMaterial({ uniforms: nu, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    vertexShader: `varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uIn, uAur, uT, uStorm, uWarm; varying vec3 v;
      float h1(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i.xyx), h1((i + vec2(1., 0.)).xyx), f.x), mix(h1((i + vec2(0., 1.)).xyx), h1((i + 1.).xyx), f.x), f.y); }
      void main(){ vec3 d = normalize(v); float y = d.y;
        vec3 c = mix(vec3(.022, .045, .125), vec3(.003, .008, .034), smoothstep(-.25, .6, y)); c += vec3(.055, .08, .15) * exp(-max(0., y + .28) * 6.) * (.5 + 1.1 * uStorm);
        vec3 g = floor(d * 95.), l = fract(d * 95.) - .5; float s = h1(g), st = step(.991, s) * smoothstep(.34, 0., length(l)); c += vec3(.85, .92, 1.) * st * (.6 + .4 * sin(uT * (1. + 3. * h1(g + 3.)) + s * 900.)) * smoothstep(-.1, .3, y) * (1. - .75 * uStorm) * 1.3;
        float az = atan(d.x, -d.z);
        vec3 au = vec3(0.); for (int i = 0; i < 3; i++){ float f = float(i), base = .20 + .13 * f + .09 * sin(az * (2. + f) + uT * (.10 + .05 * f) + f * 2.) + .05 * sin(az * 7. - uT * .2 + f);
          float e = y - base, fold = .45 + .55 * n2(vec2(az * (15. + 6. * f) + uT * .35, f * 9. + uT * .1)); float cur = smoothstep(-.012, .02, e) * exp(-max(e, 0.) * (6.5 - f)) * fold;
          au += cur * mix(vec3(.10, 1., .52), vec3(.62, .22, 1.), clamp(e * 3.4 + .22 * f, 0., 1.)); }
        c += au * uAur * .55 * smoothstep(3.1, 1.6, abs(az));
        c += vec3(.35, .13, .04) * uWarm * exp(-max(0., y + .3) * 3.);
        gl_FragColor = vec4(c, mix(.66, .93, uIn) );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  night.position.copy(C); night.renderOrder = -9; group.add(far(night));

  // the glass itself, seen from outside: a bright rim, the window's reflection, the fire's
  const gu = { uA: { value: 0 }, uT: { value: 0 }, uStorm: { value: 0 }, uSw: { value: 0 }, uFl: { value: 0 } };
  const glass = new THREE.Mesh(new THREE.SphereGeometry(Rg, 96, 64), new THREE.ShaderMaterial({ uniforms: gu, side: THREE.FrontSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN, vV, vP; void main(){ vP = normalize(position); vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uA, uT, uStorm, uSw, uFl; varying vec3 vN, vV, vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float nz(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float x0 = mod(i.x, per), x1 = mod(i.x + 1., per); return mix(mix(h(vec2(x0, i.y)), h(vec2(x1, i.y)), f.x), mix(h(vec2(x0, i.y + 1.)), h(vec2(x1, i.y + 1.)), f.x), f.y); }
      float sq(vec2 p, vec2 b){ vec2 d = abs(p) - b; return smoothstep(.02, -.01, max(d.x, d.y)); }
      void main(){ vec3 n = normalize(vN), w = normalize(vV); float f = pow(1. - clamp(abs(dot(n, w)), 0., 1.), 3.2); vec3 r = reflect(-w, n);
        vec3 c = vec3(.55, .72, 1.) * f * .55; c += vec3(1., .5, .18) * f * smoothstep(-.1, .8, r.x) * 1.0;
        vec2 q = vec2(r.x + .52, r.y - .55) * mat2(.96, -.28, .28, .96); float pane = sq(q - vec2(.09, .11), vec2(.075, .09)) + sq(q - vec2(-.09, .11), vec2(.075, .09)) + sq(q - vec2(.09, -.11), vec2(.075, .09)) + sq(q - vec2(-.09, -.11), vec2(.075, .09));
        c += vec3(.75, .87, 1.) * pane * .16 * step(0., r.z + .8);
        c += vec3(1., .55, .2) * exp(-28. * dot(r - normalize(vec3(.85, -.1, .5)), r - normalize(vec3(.85, -.1, .5)))) * (.36 + .05 * sin(uT * 6.) * sin(uT * 3.7));
        c += vec3(.8, .9, 1.) * smoothstep(-.18, -.34, vP.y) * .10;
        float st = uStorm * uStorm; if (st > .02){ float az = atan(vP.z, vP.x) / 6.2831853, tw = az - uSw * .16 + vP.y * .22;      // the blizzard, seen through the glass: torn cloud going round
          float cl = .55 * nz(vec2(tw * 14., vP.y * 5. - uT * .5), 14.) + .3 * nz(vec2(tw * 34., vP.y * 13. - uT), 34.) + .15 * nz(vec2(tw * 80., vP.y * 30.), 80.);
          c += vec3(.42, .56, .9) * smoothstep(.34, .82, cl) * st * (.30 + 1.1 * uFl) * smoothstep(-.62, -.2, vP.y) * (1. - .5 * f); }
        gl_FragColor = vec4(c * uA, 1.); }` }));
  glass.position.copy(C); glass.renderOrder = 9; group.add(far(glass));

  // the base: turned walnut, brass rings, an engraved plate
  const wood = canvasTex(1024, 256, (x, w, h) => { x.fillStyle = '#5a2f1a'; x.fillRect(0, 0, w, h); const q = rng(5);
    for (let i = 0; i < 420; i++){ const y = q() * h, a = .05 + .16 * q(); x.strokeStyle = q() < .6 ? `rgba(24,9,4,${a})` : `rgba(168,98,52,${a * .8})`; x.lineWidth = .6 + 2.4 * q(); x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 16; k++) x.lineTo(k * w / 16, y + 5 * Math.sin(k * .8 + i * .1) + 3 * Math.sin(k * 2.1 + i)); x.stroke(); } }, { repeat: [6, 1] });
  const r0 = ringR, prof = [[r0 - 14, .1], [r0 + 1.5, 1], [r0 + 3, -.5], [r0 + 3, -3], [r0 - 1, -5], [r0 - 2.5, -9], [r0 + .5, -13], [r0 + 3, -17], [r0 + 4, -30], [r0 + 8, -33], [r0 + 13, -35], [r0 + 14, -38], [r0 + 14, -44], [r0 + 11, -45.5]].reverse().map(([r, y]) => new THREE.Vector2(r, y));
  const walnut = new THREE.MeshStandardMaterial({ map: wood, color: 0xffffff, roughness: .3, metalness: .1, envMap, envMapIntensity: .9, emissive: 0x2a1006, emissiveIntensity: .55 });
  const base = new THREE.Mesh(new THREE.LatheGeometry(prof, 128), walnut); base.position.set(C.x, baseTop, C.z); group.add(far(base));
  const brass = new THREE.MeshStandardMaterial({ color: 0xe0a94e, metalness: 1, roughness: .22, envMap, envMapIntensity: 1.5, emissive: 0x4a2806, emissiveIntensity: .5 });
  for (const [r, y, k] of [[r0 + 1.6, .7, .8], [r0 - .4, -5.6, .5], [r0 + 13.4, -35.6, 1]]){ const m = new THREE.Mesh(new THREE.TorusGeometry(r, k, 10, 128), brass); m.rotation.x = Math.PI / 2; m.position.set(C.x, baseTop + y, C.z); group.add(far(m)); }
  const plate = canvasTex(2048, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f4d08a'); g.addColorStop(.5, '#c8913e'); g.addColorStop(1, '#8a5a1e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#4a2c0c'; x.lineWidth = 8; x.strokeRect(34, 34, w - 68, h - 68); x.lineWidth = 3; x.strokeRect(54, 54, w - 108, h - 108); x.fillStyle = '#3a2008'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '600 178px Georgia, serif'; x.fillText('ORCHESTRION', w / 2, h * .43); x.font = 'italic 84px Georgia, serif'; x.fillText('Carol of the Bells', w / 2, h * .73); });
  const pw = .56, pg = new THREE.CylinderGeometry(r0 + 4.4, r0 + 4.4, 12, 48, 1, true, -pw / 2, pw);
  const pm = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: plate, metalness: .55, roughness: .3, envMap, envMapIntensity: 1, emissive: 0xffffff, emissiveMap: plate, emissiveIntensity: .22 })); pm.position.set(C.x, baseTop - 23.4, C.z); group.add(far(pm));

  // the winding key, out of the side of the base
  const key = new THREE.Group(), ka = .92, kr = r0 + 3; key.position.set(C.x + Math.sin(ka) * kr, baseTop - 23, C.z + Math.cos(ka) * kr); key.rotation.y = ka;
  const spin = new THREE.Group(); key.add(spin);
  { const add = (g, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Mesh(g, brass); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); spin.add(m); return m; };
    add(new THREE.CylinderGeometry(1.5, 1.5, 18, 20), 0, 0, 7, Math.PI / 2); add(new THREE.CylinderGeometry(3.2, 3.2, 2.4, 28), 0, 0, 1.6, Math.PI / 2); add(new THREE.CylinderGeometry(2.4, 2.4, 5, 24), 0, 0, 15, Math.PI / 2);
    for (const s of [-1, 1]){ const t = add(new THREE.TorusGeometry(5.6, 1.45, 14, 40), s * 7.2, 0, 16.5); t.scale.set(1, .82, 1); } }
  group.add(far(key));

  // the table
  const tw = canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = '#3a1c0e'; x.fillRect(0, 0, w, h); const q = rng(9); for (let i = 0; i < 700; i++){ const y = q() * h; x.strokeStyle = q() < .5 ? `rgba(12,4,2,${.08 + .2 * q()})` : `rgba(140,78,38,${.04 + .12 * q()})`; x.lineWidth = .5 + 3 * q(); x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 12; k++) x.lineTo(k * w / 12, y + 9 * Math.sin(k * .52 + i * .03)); x.stroke(); } for (let i = 1; i < 4; i++){ x.fillStyle = 'rgba(0,0,0,.65)'; x.fillRect(0, i * 256, w, 4); } }, { repeat: [3, 5] });
  const tu = { uT: { value: 0 } };
  const table = new THREE.Mesh(new THREE.CircleGeometry(560, 64), new THREE.ShaderMaterial({ uniforms: { uMap: { value: tw }, uC: { value: new THREE.Vector2(C.x, C.z) }, uT: tu.uT, uR: { value: r0 + 14 } },
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec2 uC; uniform float uT, uR; varying vec2 vUv; varying vec3 vW;
      void main(){ vec3 a = texture2D(uMap, vUv * vec2(3., 5.)).rgb; vec2 d = vW.xz - uC; float r = length(d), ao = smoothstep(uR - 8., uR + 70., r); vec3 v = normalize(vW - cameraPosition), rf = reflect(v, vec3(0., 1., 0.));
        float fr = pow(1. - max(0., -v.y), 3.), fire = exp(-3. * (1. - dot(normalize(vec2(1., .15)), normalize(rf.xz)))) * exp(-9. * abs(rf.y - .12)), tr = exp(-8. * (1. - dot(normalize(vec2(-.75, -.62)), normalize(rf.xz)))) * exp(-3. * rf.y);
        vec3 c = a * (vec3(.62, .36, .20) * exp(-r / 330.) * (.25 + .75 * ao) * 1.5) + fr * (vec3(1., .42, .12) * fire * (.8 + .06 * sin(uT * 7.) * sin(uT * 4.3)) + vec3(1., .62, .25) * tr * .5) * ao;
        c += vec3(.16, .26, .50) * exp(-(r - uR) / 26.) * step(uR, r) * .35;
        gl_FragColor = vec4(c * smoothstep(560., 300., r), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  table.rotation.x = -Math.PI / 2; table.position.set(C.x, tableY, C.z); group.add(far(table));

  // greenery and big glass balls round its foot
  { const M = [], q = rng(31); for (let i = 0; i < 420; i++){ const a = q() * TAU, front = Math.cos(a - Math.PI / 2) ; if (front > .86) continue; const r = r0 + 24 + 22 * q() ** 1.4, L = 20 + 14 * q(); M.push(trs(C.x + Math.cos(a) * r, tableY + 2 + 9 * q(), C.z + Math.sin(a) * r, .5 * (q() - .5), -a + 2.6 * (q() - .5) + 1.3, .28 + .4 * q(), L, L, L)); }
    const fm = foliageMat(); fm.userData.u.uGlow.value.setRGB(.42, .24, .11); group.add(far(instanced(sprayGeometry(.12, 13, 8), fm, M)));
    const bm = new THREE.MeshStandardMaterial({ metalness: .9, roughness: .12, envMap, envMapIntensity: 1.6, emissive: 0x401008, emissiveIntensity: .45 }), BM = [], hue = [0xc41a28, 0xe3a63c, 0xb01524, 0xd9dfe8, 0xe3a63c, 0xc41a28];
    [[.35, 34, 13], [.62, 40, 9], [2.55, 32, 12], [2.85, 40, 8], [2.3, 44, 7], [.12, 42, 10]].forEach(([a, r, s]) => BM.push(trs(C.x + Math.cos(a) * (r0 + r), tableY + s, C.z + Math.sin(a) * (r0 + r), 0, 0, 0, s, s, s)));
    const b = instanced(new THREE.SphereGeometry(1, 40, 28), bm, BM); const c = new THREE.Color(); hue.forEach((h, i) => b.setColorAt(i, c.setHex(h))); group.add(far(b)); }

  // the room beyond: a warm dark, a fire, and lights far out of focus
  const back = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: tu.uT },
    vertexShader: `varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uT; varying vec3 v; void main(){ vec3 d = normalize(v); vec3 c = mix(vec3(.060, .026, .014), vec3(.012, .007, .010), smoothstep(-.3, .6, d.y));
        float f = max(0., dot(d, normalize(vec3(1., -.02, .1)))); c += vec3(1., .34, .07) * (pow(f, 14.) * .55 + pow(f, 60.) * .7) * (.92 + .08 * sin(uT * 5.) * sin(uT * 3.1)); float t = max(0., dot(d, normalize(vec3(-.72, .08, -.70)))); c += vec3(.75, .42, .14) * pow(t, 9.) * .16;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  back.position.copy(C); back.renderOrder = -12; group.add(far(back));
  const bk = [], q = rng(404), pal = [[1, .55, .18], [1, .7, .32], [1, .22, .12], [.25, .9, .35], [1, .8, .5], [.3, .5, 1]];
  const put = (d, s, c, a, ph) => bk.push({ d, s, c, a, ph });
  for (let i = 0; i < 120; i++){ const u = Math.sqrt(q()), w = u * .46, a = (q() - .5) * 2 * w; put([-.72 + a * .70, .62 - u * .95, -.70 - a * .72], 20 + 22 * q(), pal[Math.floor(q() * 6)], .13 + .2 * q(), q()); }   // (the tree)
  for (let i = 0; i < 80; i++){ const a = q() * TAU, y = -.12 + .5 * q(); put([Math.cos(a), y, Math.sin(a)], 20 + 34 * q(), pal[q() < .75 ? Math.floor(q() * 2) : Math.floor(q() * 6)], .10 + .2 * q(), q()); }
  for (let i = 0; i < 26; i++){ const a = .1 + (q() - .5) * .5; put([Math.cos(a), -.1 + .14 * q(), Math.sin(a)], 36 + 40 * q(), pal[q() < .5 ? 0 : 2], .22 + .25 * q(), q()); }                         // (the fire)
  const bp = [], bc = [], bu = []; const dir = new THREE.Vector3(), rt = new THREE.Vector3(), upv = new THREE.Vector3();
  for (const b of bk){ dir.set(...b.d).normalize(); rt.set(-dir.z, 0, dir.x).normalize(); upv.crossVectors(rt, dir).normalize(); if (upv.y < 0) upv.negate(); const o = dir.clone().multiplyScalar(700).add(C);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]){ bp.push(o.x + (rt.x * x + upv.x * y) * b.s, o.y + (rt.y * x + upv.y * y) * b.s, o.z + (rt.z * x + upv.z * y) * b.s); bc.push(b.c[0] * b.a, b.c[1] * b.a, b.c[2] * b.a); bu.push(x, y, b.ph); } }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('aC', new THREE.Float32BufferAttribute(bc, 3)); bg.setAttribute('aU', new THREE.Float32BufferAttribute(bu, 3));
  const bokeh = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: { uT: tu.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aC, aU; uniform float uT; varying vec3 vC; varying vec2 v; void main(){ v = aU.xy; vC = aC * (.72 + .28 * sin(uT * (.5 + 1.6 * aU.z) + aU.z * 50.)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 vC; varying vec2 v; void main(){ float r = length(v); float a = smoothstep(1., .93, r) * (.62 + .38 * smoothstep(.55, .95, r)); gl_FragColor = vec4(vC * a, 1.); }` }));
  bokeh.renderOrder = -11; bokeh.frustumCulled = false; group.add(far(bokeh));

  return { group, ringR: r0, tableY,
    update(t, camera, G, storm, warm, flash = 0){
      const d = camera ? Math.hypot(camera.position.x - C.x, camera.position.y - C.y, camera.position.z - C.z) : 0, k = Math.max(0, Math.min(1, (d - Rg + 6) / 14)), out = k * k * (3 - 2 * k);
      const w = Math.max(0, Math.min(1, (d - Rg + 14) / 30)); nu.uIn.value = 1 - w * w * (3 - 2 * w); nu.uAur.value = G ? G.aurora(t) : 0; nu.uT.value = t; nu.uStorm.value = storm; nu.uWarm.value = warm; gu.uA.value = out; gu.uT.value = t; gu.uStorm.value = storm; gu.uSw.value = G ? G.swirl(t) : 0; gu.uFl.value = flash; tu.uT.value = t; spin.rotation.z = -(G ? G.key(t) : 0);
      const j = Math.max(0, Math.min(1, (d - Rg + 40) / 90)); return j * j * (3 - 2 * j); } };   // (the snow comes to the glass and goes from it slowly: seen from the table every flake is drawn larger)
}
