import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DIAL } from './clocktower-score.js';
import { DRAWING, FACE, OPEN, numeral, litMat, GLSL, NOISE } from './clocktower-light.js';
/* ============================================================
   THE WALLS: four dials, each 104 u across, in four walls of dark bronze; the corners between them are open sky.
   The iron is modelled from the same drawing that throws the shadow (clocktower-light.js DRAWING). The opal glass
   takes its colour from the sky behind it and is lit pane by pane by the tune.
   Local frame of a wall: z = 0 the dial's plane, +z into the room, y = 0 the dial's centre.
   ============================================================ */
const TAU = Math.PI * 2;
export const HALL = { Z0: 4, W: 100, BOTTOM: -118, TOP: 112, PIER: 91 };     // the hall's centre z, half-width; the walls' foot and head
export const flat = g => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv', 'aGlow'].includes(k)) o.deleteAttribute(k); return o; };
export const merge = l => { const f = l.map(flat), o = mergeGeometries(f); l.forEach(g => g.dispose()); f.forEach(g => g.dispose()); return o; };
export const quadShape = q => { const s = new THREE.Shape(); q.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
export const ext = (s, depth, bevel = .1, z = 0, seg = 24) => new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: seg }).translate(0, 0, z - depth / 2 + bevel);
export const annulus = (r0, r1) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, TAU); if (r0 > 0){ const h = new THREE.Path(); h.absarc(0, 0, r0, 0, TAU, true); s.holes.push(h); } return s; };
const rect = (w, r0, r1) => quadShape([[-w / 2, r0], [w / 2, r0], [w / 2, r1], [-w / 2, r1]]);

function ironGeometry(){
  const L = [];
  for (const [r0, r1] of DRAWING.rings) if (r1 < FACE.EXT) L.push(ext(annulus(r0, r1), r1 - r0 > 1.5 ? 2.2 : 1.6, .14, 0, 72));
  L.push(new THREE.SphereGeometry(3.1, 40, 20, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, .55).translate(0, 0, 1));
  for (const [a, r0, r1, w] of DRAWING.bars) L.push(ext(rect(w, r0, r1), 1.3, .09).rotateZ(-a));
  for (const [a, r, R, w] of DRAWING.loops) L.push(new THREE.TorusGeometry(R, w / 2, 8, 40).translate(0, r, 0).rotateZ(-a));
  for (let h = 0; h < 12; h++) for (const q of numeral(h)) L.push(ext(quadShape(q), 1.1, .07, .3).rotateZ(-h / 12 * TAU));
  return merge(L);
}
/* the roundels of the walls: a crown of five over the dial, two at its feet: [x, y, r] */
const ROSES = [[0, 69, 8.2], [-30.5, 59.5, 6.6], [30.5, 59.5, 6.6], [-52, 41, 5], [52, 41, 5], [-57.5, -47, 8], [57.5, -47, 8]];
export const ARCH = 14;                                                      // the wall's head is an arch, sprung this high over the dial's centre
function wallGeometry(){
  const bot = HALL.BOTTOM - DIAL.Y, s = new THREE.Shape(); s.moveTo(-OPEN, bot); s.lineTo(OPEN, bot); s.lineTo(OPEN, ARCH); s.absarc(0, ARCH, OPEN, 0, Math.PI, false); s.closePath();
  const hole = (x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, TAU, true); s.holes.push(p); }; hole(0, 0, 46.6); for (const q of ROSES) hole(...q);
  const L = [ext(s, 7, .3, -4.2, 96)], arc = (r0, r1, d, z) => { const a = new THREE.Shape(); a.absarc(0, 0, r1, 0, Math.PI, false); a.absarc(0, 0, r0, Math.PI, 0, true); a.closePath(); return ext(a, d, .24, z, 96).translate(0, ARCH, 0); };
  L.push(arc(69, 72.2, 9.5, -3.2), arc(66.4, 67.6, 1.6, -.2));
  for (const x of [-67, 67]) L.push(ext(rect(6, bot, ARCH), 3.4, .3).translate(x, 0, -.2), ext(rect(2.4, bot, ARCH - 4), 1.2, .25).translate(x, 0, 1.9), ext(rect(8, ARCH - 1.4, ARCH + 1.4), 5, .3).translate(x, 0, 0));
  for (const [y, h, d] of [[-57.6, 2.6, 4.6], [-60.4, 1.2, 3], [-95, 3, 4.6]]) L.push(ext(rect(2 * OPEN + 1.6, y - h / 2, y + h / 2), d, .22).translate(0, 0, d / 2 - 1.4));
  for (let i = 0; i <= 44; i++){ const a = i / 44 * Math.PI; L.push(new THREE.BoxGeometry(1.7, 1.2, 1.8).rotateZ(a).translate(Math.cos(a) * 68.2, ARCH + Math.sin(a) * 68.2, .4)); }
  for (let i = 0; i < 15; i++){ const a = (i + .5) / 15 * Math.PI, c = new THREE.ConeGeometry(.9, 6, 8).translate(0, 75, 0), k = new THREE.SphereGeometry(.7, 12, 8).translate(0, 78.6, 0); for (const g of [c, k]) L.push(g.rotateZ(a - Math.PI / 2).translate(0, ARCH, -3.4)); }
  return merge(L);
}
function trimGeometry(){                                                     // the brass: the rings round the dial, their studs, the roundels
  const L = [ext(annulus(45.5, 47.6), 3.4, .5, .6, 120), new THREE.TorusGeometry(50.2, .8, 14, 160).translate(0, 0, -.1), new THREE.TorusGeometry(52.3, .34, 10, 160).translate(0, 0, -.4)];
  for (let i = 0; i < 60; i++){ const a = (i + .5) / 60 * TAU; L.push(new THREE.SphereGeometry(i % 5 === 2 ? .5 : .34, 10, 8).scale(1, 1, .7).translate(Math.sin(a) * 48.8, Math.cos(a) * 48.8, .1)); }
  for (const [x, y, r] of ROSES){ const k = r / 8; L.push(new THREE.TorusGeometry(r, .62 * k, 12, 64).translate(x, y, -.2)); for (let i = 0; i < 6; i++){ const a = i / 6 * TAU + TAU / 12; L.push(new THREE.TorusGeometry(2.6 * k, .26, 8, 28).translate(x + Math.cos(a) * 4.9 * k, y + Math.sin(a) * 4.9 * k, -1)); } L.push(new THREE.TorusGeometry(2.1 * k, .26, 8, 28).translate(x, y, -1)); }
  return merge(L);
}
/** a blued-steel spade: the outline ctHand draws */
function handGeometry(len, w, z){
  const s = new THREE.Shape(), k = len * .8; s.moveTo(-w * .5, -len * .24); s.lineTo(w * .5, -len * .24); s.lineTo(w, 0); s.lineTo(w * .5, k); s.lineTo(w * 1.7, k + .2); s.quadraticCurveTo(w * 1.5, len * .9, 0, len); s.quadraticCurveTo(-w * 1.5, len * .9, -w * 1.7, k + .2); s.lineTo(-w * .5, k); s.lineTo(-w, 0); s.closePath();
  return merge([ext(s, .9, .3, z), new THREE.CylinderGeometry(w * 2.5, w * 2.6, .9, 48).rotateX(Math.PI / 2).translate(0, 0, z), new THREE.TorusGeometry(w * 1.55, .26, 10, 40).translate(0, -len * .24, z)]);
}

export function makeWalls(U, envMap){
  const group = new THREE.Group(); group.name = 'clock-walls';
  const bronze = litMat(U, { color: 0x434854, metalness: .55, roughness: .6, envMap, envMapIntensity: .5 }, { cap: 2.4, detail: `
      { vec2 q = vLP.xy; float row = floor(q.y / 5.2), jx = abs(fract((q.x + mod(row, 2.) * 6.) / 12.) - .5) * 12., jy = abs(fract(q.y / 5.2) - .5) * 5.2; float j = smoothstep(.16, .04, min(6. - jx, 2.6 - jy)); float n = n2(q * .13) * .6 + n2(q * .7 + 9.) * .4;
        diffuseColor.rgb *= (.70 + .55 * n) * (1. - .55 * j); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .20, .19), smoothstep(.60, .86, n2(vec2(q.x * .5, q.y * .06)) * .7 + .3 * n) * .5); roughnessFactor = clamp(roughnessFactor + .3 * (n - .5) + .2 * j, .2, 1.); }` });
  const iron = litMat(U, { color: 0x23262e, metalness: .8, roughness: .42, envMap, envMapIntensity: .6 });
  const brass = litMat(U, { color: 0xb98540, metalness: .95, roughness: .34, envMap, envMapIntensity: .9 }, { detail: `{ float n = n2(vGW.xy * .4 + vGW.z) * .6 + .4 * n2(vGW.yz * 1.7); diffuseColor.rgb *= .62 + .55 * n; roughnessFactor = clamp(.22 + .4 * n, .1, 1.); }` });
  const blue = litMat(U, { color: 0x0c1224, metalness: .85, roughness: .32, envMap, envMapIntensity: .6 });
  const at = [[0, DIAL.Z, 0], [0, HALL.Z0 + HALL.W, Math.PI], [-HALL.W, HALL.Z0, Math.PI / 2], [HALL.W, HALL.Z0, -Math.PI / 2]].map(([x, z, r]) => new THREE.Matrix4().makeRotationY(r).setPosition(x, DIAL.Y, z));
  const inst = (geo, mat, name) => { const m = new THREE.InstancedMesh(geo, mat, 4); at.forEach((q, i) => m.setMatrixAt(i, q)); m.name = name; m.userData.boxes = []; m.frustumCulled = false; group.add(m); return m; };
  inst(wallGeometry(), bronze, 'walls'); inst(ironGeometry(), iron, 'dial iron'); inst(trimGeometry(), brass, 'dial brass');
  const hands = [inst(handGeometry(DIAL.MIN, .85, 3.6), blue, 'minute hands'), inst(handGeometry(DIAL.HOUR, 1.35, 2.2), blue, 'hour hands')];

  /* the opal glass */
  const glassU = { ...U, uHero: { value: 1 } };
  const glass = new THREE.ShaderMaterial({ uniforms: glassU, transparent: true, side: THREE.DoubleSide, depthWrite: true, fog: false,
    vertexShader: `varying vec2 vQ; varying vec3 vW, vN; void main(){ vQ = position.xy; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * vec3(0., 0., 1.)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 vQ; varying vec3 vW, vN; ${NOISE} ${GLSL}
      void main(){ float r = length(vQ), a = atan(vQ.x, vQ.y) / 6.2831853; vec3 V = normalize(vW - cameraPosition); float rose5 = step(${(FACE.RIM + 1.6).toFixed(1)}, r), minuteT = step(${FACE.OUT1.toFixed(1)}, r) * (1. - rose5);
        float hr = mod(floor(a * 12. + .5) + 12., 12.), mn = mod(floor(a * 60.) + 60., 60.), id = mix(hr, 20. + mn, minuteT); float hs = h1(vec2(id, 3.7)), rose = 1. - .45 * rose5;
        float n = n2(vQ * .55) * .55 + n2(vQ * 1.9 + 7.) * .3 + n2(vQ * 6.) * .15;                          // the pour of the glass
        vec3 back = normalize(vec3(V.x, abs(V.y) * .5 + .05, V.z)); vec3 sky = ctSky(back) * .55 + (uHor * .6 + uMid * .4) * .45;
        float fw = max(dot(V, uSun), 0.); vec3 c = sky * (.30 + .34 * n) * (.80 + .40 * hs) * vec3(.94, 1., .97) * rose;
        float hours = (1. - minuteT) * (1. - rose5); c *= 1. - .50 * uDisc * hours; c += uSunC * uDisc * (1. - .78 * rose5) * (.010 + .030 * pow(fw, 6.) + .075 * pow(fw, 60.)) * (.6 + .6 * n) * (.8 + .4 * hs) * (1. - .58 * hours);  // sunlight held in the opal
        vec3 inSun = uSunC * ctLight(vW + vN * .4) * max(0., dot(vN, uSun)); c += inSun * .20 * vec3(1., .97, .92) * (1. - .5 * hours);                                             // another dial's shadow on this one
        float rimL = 0., edge = 1.; { float ah = abs(fract(a * 12. + .5) - .5) * 2.; edge = 1. - .35 * smoothstep(.72, 1., ah) * (1. - minuteT); rimL = max(smoothstep(.80, .90, ah), max(smoothstep(33.2, 32.7, r), smoothstep(41.1, 41.6, r))); }
        float lit = 0.; if (minuteT + rose5 < .5) lit = uPane[int(hr + .5)] * edge * (.72 + .5 * n) * (.75 + .35 * smoothstep(33., 38., r)); { vec3 am = mix(vec3(1.10, .44, .09), vec3(1.42, .66, .17), min(1., lit)) * 1.12; c = mix(c + lit * am, am * mix(1.45, 1.9, min(1., lit)) * (.78 + .30 * n) + vec3(.9, .55, .2) * rimL, uDisc * smoothstep(.04, .42, lit)); }   // by day a lit hour is amber glass, not a brighter white
        if (minuteT > .5) c += vec3(1., .70, .34) * .22 * step(mn + .5, uMinute) * (1. - .7 * uDisc);         // the minutes this hour has had
        gl_FragColor = vec4(min(c, vec3(2.2)), .93); }` });
  const pane = new THREE.RingGeometry(FACE.IN0, FACE.RIM + 1.4, 128, 1), rp = [pane, ...ROSES.map(([x, y, q]) => new THREE.CircleGeometry(q, 40).translate(x, y, -1.2))];
  const gg = merge(rp);
  at.forEach((q, i) => { const m = new THREE.Mesh(gg, glass); m.applyMatrix4(q); m.translateZ(-.15); m.renderOrder = 1; m.name = 'opal'; m.userData.boxes = []; group.add(m); void i; });

  // the piers in the open corners, and the ribs of the vault
  const pier = []; { const y0 = HALL.BOTTOM, y1 = 108, h = y1 - y0; pier.push(new THREE.CylinderGeometry(3.4, 3.6, h, 32).translate(0, (y0 + y1) / 2, 0));
    for (let i = 0; i < 8; i++){ const a = (i + .5) / 8 * TAU; pier.push(new THREE.CylinderGeometry(.85, .85, h, 14).translate(Math.cos(a) * 3.9, (y0 + y1) / 2, Math.sin(a) * 3.9)); }
    for (let y = -7.5; y < y1; y += 23){ pier.push(new THREE.CylinderGeometry(5.3, 5.3, .9, 40).translate(0, y, 0), new THREE.TorusGeometry(5.3, .3, 8, 40).rotateX(Math.PI / 2).translate(0, y + .6, 0), new THREE.TorusGeometry(5.3, .3, 8, 40).rotateX(Math.PI / 2).translate(0, y - .6, 0)); }
    pier.push(new THREE.CylinderGeometry(7.4, 4.4, 5, 8).translate(0, y1 - 1, 0), new THREE.CylinderGeometry(7.8, 7.8, 1.2, 8).translate(0, y1 + 2, 0)); }
  const px = HALL.PIER, pm = new THREE.InstancedMesh(merge(pier), bronze, 4); [[-px, HALL.Z0 - px], [px, HALL.Z0 - px], [-px, HALL.Z0 + px], [px, HALL.Z0 + px]].forEach(([x, z], i) => pm.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, z))); pm.userData.boxes = []; pm.name = 'piers'; pm.frustumCulled = false; group.add(pm);
  const ribs = [], OC = 27, foot = [], P = (k, u) => { const [x, z, y] = foot[k], r = Math.hypot(x, z), rr = r + (OC - r) * u, yy = y + (174 - y) * Math.sin(u * Math.PI / 2) ** .92; return new THREE.Vector3(x / r * rr, yy, HALL.Z0 + z / r * rr); };
  for (let i = 0; i < 16; i++){ const a = i / 16 * TAU, c = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), corner = i % 4 === 2, r = corner ? px * Math.SQRT2 : (HALL.W - 3) / c; foot.push([Math.cos(a) * r, Math.sin(a) * r, corner ? 109 : 64 + Math.sqrt(Math.max(0, 70 ** 2 - (r * Math.min(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))) ** 2))]); }
  const N = 14; for (let k = 0; k < 16; k++){ const pts = Array.from({ length: N + 1 }, (_, i) => P(k, i / N)), w = k % 4 === 2 ? 1.5 : k % 2 ? .6 : 1.0; ribs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, w, 8)); }
  const bar = (a, b, r) => { const d = new THREE.Vector3().subVectors(b, a), l = d.length(); return new THREE.CylinderGeometry(r, r, l, 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
  for (const u of [.2, .4, .6, .8]) for (let k = 0; k < 16; k++) ribs.push(bar(P(k, u), P((k + 1) % 16, u), .38));
  for (let k = 0; k < 16; k++) for (const [u, v] of [[.4, .6], [.6, .8]]) ribs.push(bar(P(k, u), P((k + 1) % 16, v), .16), bar(P((k + 1) % 16, u), P(k, v), .16));
  ribs.push(new THREE.TorusGeometry(OC, 2.1, 14, 72).rotateX(Math.PI / 2).translate(0, 174, HALL.Z0), new THREE.TorusGeometry(OC - 4, .8, 10, 72).rotateX(Math.PI / 2).translate(0, 171.5, HALL.Z0));
  const rm = new THREE.Mesh(merge(ribs), iron); rm.userData.boxes = []; rm.name = 'vault'; group.add(rm);

  const q = new THREE.Matrix4(), rz = new THREE.Matrix4();
  return { group, mats: { bronze, iron, brass, blue },
    update(minA, hourA){ [minA, hourA].forEach((a, k) => { rz.makeRotationZ(-a); at.forEach((m, i) => hands[k].setMatrixAt(i, q.multiplyMatrices(m, rz))); hands[k].instanceMatrix.needsUpdate = true; }); } };
}
