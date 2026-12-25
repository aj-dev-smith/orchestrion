import * as THREE from 'three';
import { DIAL } from './clocktower-score.js';
import { litMat, GLSL, NOISE, FACE } from './clocktower-light.js';
import { merge, ext, annulus, quadShape, HALL } from './clocktower-dial.js';
import { instanced, trs, canvasTex, rng } from './common.js';
/* ============================================================
   THE FLOOR: a round terrace of polished slate inlaid with brass, hung in the middle of the hall; its rim is a ring
   gear that goes round one tooth a beat. Past it there is air, the feet of the dials, and cloud.
   The slate is wet-dark and holds the dial upside down: the reflection is not a mirror pass but the same dial and the
   same sky, read along the reflected ray. Sun, wheel shadows and all come from ctLight.
   ============================================================ */
const TAU = Math.PI * 2;
export const TERRACE = { x: 0, z: 4, R: 58, TEETH: 176 };
export const MAX_PAD = 20;

function inlay(){                                                            // red: brass. green: joints of the slate. blue: a slab's own shade
  const S = 2048, k = S / (2 * TERRACE.R + 2), Q = rng(31);
  return canvasTex(S, S, (x, w) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); x.scale(k, k); x.globalCompositeOperation = 'lighter';
    const RR = [0, 7.5, 15, 24, 34, 44.4]; for (let r = 0; r < 5; r++){ const n = [6, 12, 24, 24, 36][r]; for (let i = 0; i < n; i++){ const a = i / n * TAU + r * .11, b = (i + 1) / n * TAU + r * .11, v = Math.floor(70 + 150 * Q()); x.fillStyle = `rgb(0,0,${v})`; x.beginPath(); x.arc(0, 0, RR[r + 1], a, b); x.arc(0, 0, RR[r], b, a, true); x.fill(); x.strokeStyle = 'rgb(0,220,0)'; x.lineWidth = .09; x.beginPath(); x.moveTo(Math.cos(a) * RR[r], Math.sin(a) * RR[r]); x.lineTo(Math.cos(a) * RR[r + 1], Math.sin(a) * RR[r + 1]); x.stroke(); } }
    for (let i = 0; i < 60; i++){ const a = i / 60 * TAU, v = Math.floor(80 + 120 * Q()); x.fillStyle = `rgb(0,0,${v})`; x.beginPath(); x.arc(0, 0, 58, a, a + TAU / 60); x.arc(0, 0, 44.4, a + TAU / 60, a, true); x.fill(); }
    x.fillStyle = x.strokeStyle = '#f00'; const ring = (r, l) => { x.lineWidth = l; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
    for (const [r, l] of [[7.5, .14], [15, .10], [24, .30], [24.7, .08], [34, .12], [44.4, .34], [45.2, .09], [50.4, .09], [51.1, .26], [55.8, .5]]) ring(r, l);
    for (let i = 0; i < 60; i++){ x.save(); x.rotate(i / 60 * TAU); x.fillRect(-(i % 5 ? .09 : .30), 45.2, i % 5 ? .18 : .60, 5.2); x.restore(); }          // a minute track, for the shadow of the hand to be read on
    for (let i = 0; i < 12; i++){ x.save(); x.rotate(i / 12 * TAU); x.beginPath(); x.moveTo(-.55, 24.7); x.lineTo(0, 43); x.lineTo(.55, 24.7); x.closePath(); x.fill(); x.lineWidth = .08; x.beginPath(); x.arc(0, 19.6, 3.4, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, 19.6, 2.7, 0, TAU); x.stroke();
      for (let j = 0; j < 3; j++){ x.beginPath(); x.arc(4.9, 29 + 5 * j, 2.1 - .35 * j, -.4, 4.2); x.stroke(); x.beginPath(); x.arc(-4.9, 29 + 5 * j, 2.1 - .35 * j, Math.PI - 4.2, Math.PI + .4); x.stroke(); } x.restore(); } }, { srgb: false });
}
function floorMat(U, envMap){
  const u = { ...U, uInlay: { value: inlay() }, uPad: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector4(0, 0, 1, 1)) }, uPadR: { value: new Float32Array(MAX_PAD) }, uPadH: { value: new Float32Array(MAX_PAD) }, uPadC: { value: Array.from({ length: MAX_PAD }, () => new THREE.Vector3()) }, uN: { value: 0 }, uRing: { value: new Float32Array(8) }, uSink: { value: 0 }, uDrop: { value: new THREE.Vector3(0, 0, 0) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW; ${NOISE} ${GLSL} uniform sampler2D uInlay; uniform vec4 uPad[${MAX_PAD}]; uniform float uPadR[${MAX_PAD}], uPadH[${MAX_PAD}]; uniform vec3 uPadC[${MAX_PAD}]; uniform int uN; uniform float uRing[8], uSink; uniform vec3 uDrop;
      float g2(vec2 q){ return n2(q * 3.1) * .5 + n2(q * 9.7) * .3 + n2(q * 23.) * .2; }
      void main(){ vec2 q = vW.xz - vec2(${TERRACE.x.toFixed(1)}, ${TERRACE.z.toFixed(1)}); vec3 I = texture2D(uInlay, q / ${(2 * TERRACE.R + 2).toFixed(1)} * vec2(1., -1.) + .5).rgb;
        vec3 V = normalize(vW - cameraPosition); float dist = length(vW - cameraPosition), br = smoothstep(.25, .75, I.r), jt = I.g * (1. - br), n = n2(q * .22) * .6 + n2(q * 1.3) * .4, walk = n2(q * .07 + 5.);
        // the machines: a soft shade under each, a longer one down-sun, and the light of their strikes
        float ao = 1., sh = 1.; vec3 glow = vec3(0.); vec2 away = -normalize(uSun.xz); float len = 1. / max(.12, uSun.y);
        for (int i = 0; i < ${MAX_PAD}; i++){ if (i >= uN) break; vec2 d = q + vec2(${TERRACE.x.toFixed(1)}, ${TERRACE.z.toFixed(1)}) - uPad[i].xy; float c = cos(uPadR[i]), s = sin(uPadR[i]); vec2 l = vec2(c * d.x - s * d.y, s * d.x + c * d.y), h = uPad[i].zw, o = max(abs(l) - h, 0.); float e = length(o);
          ao *= 1. - .62 * exp(-e * .55); float along = dot(d, away), acr = abs(d.x * away.y - d.y * away.x), w = (h.x + h.y) * .42; sh *= 1. - .42 * smoothstep(w + 1. + along * .16, w - 1. - along * .1, acr) * smoothstep(-1., 2., along) * smoothstep(min(uPadH[i] * len, 26.) + 4., 0., along);
          glow += uPadC[i] * exp(-e * .30); }
        float rq = length(q), close = smoothstep(34., 5., dist), tooth = (n2(vec2(q.x * 9., q.y * 2.2) + I.b * 31.) - .5) * .5 + (n2(q * 26.) - .5) * .7 + (n2(q * 61.) - .5) * .5;      // the mason's chisel, and the grain: only near
        float inl = br * mix(1., .13, uDisc * smoothstep(47., 42., rq));                                       // (by day the shadow is the drawing: the inlay under it steps back)
        vec3 base = mix(vec3(.030, .036, .047) * (.55 + .9 * I.b) * (.75 + .5 * n) * (1. + .62 * close * tooth), vec3(.50, .31, .11) * (.55 + .5 * n), inl) * (1. - .7 * jt);
        float sun = ctLight(vW + vec3(0., .02, 0.)) * sh; vec3 L = uAmb * 3.0 * ao + ctLamp(vW, vec3(0., 1., 0.)) * (.35 + .65 * ao) * 11. + uSunC * sun * 1.75 + glow * .9; L *= mix(1., .62, uDisc * (1. - sun));
        vec3 c = base * L + uSunC * sun * .011;
        // the big hits go out through the inlay; and when the harmony gives way the floor goes out, ring by ring from the middle
        float fr0 = 0., tro = 0.; for (int i = 0; i < 4; i++){ if (uRing[2 * i] > 9.) break; float x = (rq - uRing[2 * i] * 46.) / 3.4, a = exp(-uRing[2 * i] * 1.1) * uRing[2 * i + 1]; fr0 += a * (x > 0. ? exp(-x * x * 5.) : exp(x * mix(.55, 1.5, uDisc))); tro += a * exp(-(x + 1.5) * (x + 1.5) * 1.6); }
        c *= 1. - .55 * uDisc * min(1., tro);                                                                 // (on bright stone a line of light needs a dark one behind it)
        vec3 hits = (vec3(1.6, .86, .32) + uSunC * uDisc * .22) * fr0 * (br * 1.7 * (1. + 1.8 * uDisc) + .10 + .05 * n) * (.45 + .55 * ao);
        float ri = rq < 7.5 ? 0. : rq < 15. ? 7.5 : rq < 24. ? 15. : rq < 34. ? 24. : rq < 44.4 ? 34. : 44.4, go = smoothstep(ri, ri + 7., uSink), lipS = go * exp(-max(0., (ri < 1. ? 7.5 : ri < 8. ? 15. : ri < 16. ? 24. : ri < 25. ? 34. : ri < 35. ? 44.4 : 58.) - rq) * .55);
        { vec2 below = q - V.xz / min(-.12, V.y) * 26.; float cl = n2(below * .060 + vec2(uT * .10, 0.)) * .62 + n2(below * .19 + 9.) * .38; vec3 deep = (uMid * .62 + uHor * .10) * (.10 + .75 * cl * cl) * (1.10 - .35 * smoothstep(0., 50., rq)) + vec3(1., .62, .24) * br * .030;      // through it: the cloud, far down, blue, slowly going by
          c = mix(c, deep, go * .95); c += vec3(1.7, .62, .16) * (br * 2.1 + .05) * exp(-pow((uSink - ri - 2.5) / 3.6, 2.)) * step(.01, uSink); c += vec3(1.5, .60, .17) * pow(lipS, 5.) * .34; c *= 1. - .35 * lipS * (1. - pow(lipS, 5.)); } c += hits * (1. + .8 * go * br);
        // the reflection: the ripple of old polish, stretched as it goes away
        vec2 rp = vec2(g2(q * .5) - .5, g2(q * .5 + 40.) - .5) * mix(.008, .030, walk) * (1. - br * .3); vec3 R = normalize(vec3(V.x + rp.x, -V.y + rp.y * .8, V.z + rp.y)); float fr = mix(.045, 1., pow(1. - clamp(-V.y, 0., 1.), 4.2)) * mix(.9, .55, walk) * (1. - .8 * jt); fr *= mix(1., .38, uDisc); fr = mix(fr, max(fr, .42), inl);
        vec3 sky = ctSky(R), seen = sky; if (R.z < -.02){ float t = (vW.z - (${DIAL.Z.toFixed(1)})) / -R.z; vec3 h = vW + R * t; vec2 p = h.xy - vec2(0., ${DIAL.Y.toFixed(1)}); float r = length(p), wall = step(length(vec2(h.x, max(0., h.y - 64.))), 70.), lod = .3 + t * .006 + 1.6 * walk;
          vec3 wl = uAmb * .10; if (r < ${FACE.EXT.toFixed(1)}){ vec2 x = textureLod(uDialT, p / ${(2 * FACE.EXT).toFixed(1)} + .5, log2(max(1., lod * 9.8))).rg; float hd = max(ctHand(p, uHand.x, ${DIAL.MIN.toFixed(1)}, .85, .3), ctHand(p, uHand.y, ${DIAL.HOUR.toFixed(1)}, 1.35, .3)), hr = mod(floor(atan(p.x, p.y) / 6.2831853 * 12. + .5) + 12., 12.);
            vec3 gl = (uHor * .5 + uMid * .35) * .6 + uSunC * uDisc * .08 + uPane[int(hr + .5)] * step(r, ${FACE.OUT0.toFixed(1)}) * vec3(1.5, .74, .24); vec3 op = mix(sky, gl, min(1., x.g)); wl = mix(op, uAmb * .06, max(x.r, hd)); }
          float dy = h.y; seen = mix(sky, wl, wall * step(-75., dy)); }
        float seenA = mix(1., .25, clamp(1. - ao, 0., 1.)); c += min(seen, vec3(2.6)) * fr * mix(vec3(1.), vec3(1., .72, .38), br) * seenA * (1. - .88 * go);
        // the sun's own glitter on the slate, where it gets through
        vec3 H = normalize(uSun - V); float sp = pow(max(H.y + (rp.x + rp.y) * .5, 0.), 90.) * 1.1; c += uSunC * sun * sp * mix(vec3(.07), vec3(.8, .55, .25), br);
        c += vec3(1.5, .66, .17) * uDrop.z * (.55 * exp(-max(0., distance(vW.xz, uDrop.xy) - 1.) * 1.3));                       // the marble's last light, out of the throat of the drain
        c = mix(c, uHor * .5 + uMid * .3, (1. - exp(-dist * dist * .0000085)) * .6);
        gl_FragColor = vec4(min(c, vec3(2.6)), 1.); }` });
  void envMap; return { m, u };
}

export function makeFloor(U, envMap, floor, mats){
  const group = new THREE.Group(); group.name = 'terrace'; const { x: cx, z: cz, R, TEETH } = TERRACE, { brass, iron, bronze } = mats, none = o => { o.userData.boxes = []; return o; };
  const F = floorMat(U, envMap), top = none(new THREE.Mesh(new THREE.CircleGeometry(R, 160).rotateX(-Math.PI / 2), F.m)); top.position.set(cx, floor - .02, cz); top.name = 'slate'; group.add(top);
  // the rim: a brass moulding, the gear under it, brackets, the drum it hangs from
  const lathe = (pts, seg = 160) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg);
  const rim = [lathe([[R - 1.1, .0], [R - .9, .12], [R + .3, .12], [R + .7, -.1], [R + .7, -.7], [R + .2, -1.1], [R + .2, -1.5]])]; for (let i = 0; i < 120; i++){ const a = i / 120 * TAU; rim.push(new THREE.SphereGeometry(.17, 8, 6).translate(Math.cos(a) * (R + .72), -.4, Math.sin(a) * (R + .72))); }
  const rm = none(new THREE.Mesh(merge(rim), brass)); rm.position.set(cx, floor, cz); rm.name = 'rim'; group.add(rm);
  const s = new THREE.Shape(), a = TAU / TEETH; for (let i = 0; i < TEETH; i++) for (const [u, r] of [[0, R + 1.1], [.2, R + 1.1], [.3, R + 2.9], [.6, R + 2.9], [.7, R + 1.1]]){ const X = Math.cos((i + u) * a) * r, Y = Math.sin((i + u) * a) * r; i || u ? s.lineTo(X, Y) : s.moveTo(X, Y); } { const h = new THREE.Path(); h.absarc(0, 0, R - 3, 0, TAU, true); s.holes.push(h); }
  const gear = none(new THREE.Mesh(ext(s, 1.8, .14, 0, 96).rotateX(-Math.PI / 2), brass)); gear.position.set(cx, floor - 2.5, cz); gear.name = 'ring gear'; group.add(gear);
  const under = [lathe([[R - 1, -1.5], [R - 1, -3.8], [R - 6, -5.6], [30, -9], [14, -20], [9, -46], [9, -80]], 72)]; for (let i = 0; i < 24; i++){ const b = i / 24 * TAU; under.push(ext(quadShape([[12, -30], [R - 2, -3.6], [R - 2, -5.2], [32, -13], [13, -46]]), .8, .1).rotateY(-b)); }
  const um = none(new THREE.Mesh(merge(under), bronze)); um.position.set(cx, floor, cz); um.name = 'under the terrace'; group.add(um);

  // four bridges, out to the piers, and a rail all round with four gaps
  const inner = R + .4, outer = HALL.PIER * Math.SQRT2 - 5, len = outer - inner, br = [], rails = [], posts = [];
  for (let i = 0; i < 4; i++){ const b = Math.PI / 4 + i * Math.PI / 2, put = g => g.rotateY(-b); br.push(put(new THREE.BoxGeometry(len, .5, 4.4).translate(inner + len / 2, -.32, 0))); for (const w of [-2.2, 2.2]){ br.push(put(new THREE.BoxGeometry(len, 1.1, .3).translate(inner + len / 2, -.5, w)));
      const N = 9; for (let j = 0; j < N; j++){ const x0 = inner + len * j / N, x1 = inner + len * (j + 1) / N, d = -4.6 * (1 - Math.abs((j + .5) / N * 2 - 1) ** 2) - 1.2; br.push(put(new THREE.BoxGeometry(.3, -d, .24).translate(x0, d / 2 - .6, w)), put(new THREE.CylinderGeometry(.13, .13, Math.hypot(x1 - x0, d), 6).rotateZ(Math.atan2(x1 - x0, d) + Math.PI).translate((x0 + x1) / 2, d / 2 - .6, w))); }
      for (const h of [.8, 1.5]) rails.push(put(new THREE.CylinderGeometry(.055, .055, len, 8).rotateZ(Math.PI / 2).translate(inner + len / 2, h, w))); for (let j = 0; j <= 16; j++){ const x = inner + len * j / 16; posts.push(trs(cx + Math.cos(b) * x - Math.sin(b) * w, floor + .75, cz + Math.sin(b) * x + Math.cos(b) * w)); } } }
  const gap = .045; for (let i = 0; i < 4; i++){ const a0 = Math.PI / 4 + i * Math.PI / 2 + gap, a1 = a0 + Math.PI / 2 - 2 * gap; for (const h of [.8, 1.5]) rails.push(new THREE.TorusGeometry(R - .5, .06, 8, 120, a1 - a0).rotateX(Math.PI / 2).rotateY(-a0).translate(0, h, 0)); for (let j = 0; j <= 38; j++){ const q = a0 + (a1 - a0) * j / 38; posts.push(trs(cx + Math.cos(q) * (R - .5), floor + .75, cz + Math.sin(q) * (R - .5))); } }
  const bm = none(new THREE.Mesh(merge(br), iron)), ra = none(new THREE.Mesh(merge(rails), brass)), ps = none(instanced(merge([new THREE.CylinderGeometry(.06, .08, 1.5, 8), new THREE.SphereGeometry(.13, 10, 8).translate(0, .82, 0)]), brass, posts)); bm.position.set(cx, floor, cz); ra.position.set(cx, floor, cz); bm.name = 'bridges'; ra.name = 'rails'; ps.name = 'rail posts'; group.add(bm, ra, ps);
  const throat = none(new THREE.Mesh(new THREE.CircleGeometry(1.0, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: F.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `varying vec2 vQ; void main(){ vQ = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vQ; uniform vec3 uDrop; void main(){ float r = length(vQ), a = uDrop.z; float deep = exp(-r * r * mix(9., 2.2, a)), wall = smoothstep(.35, .98, r) * .55; gl_FragColor = vec4((vec3(2.6, 1.55, .55) * deep + vec3(1.5, .62, .15) * wall) * a, 1.); }` }))); throat.name = 'throat'; throat.renderOrder = 3; group.add(throat);
  return { group, u: F.u, drop(x, z, a){ F.u.uDrop.value.set(x, z, a); throat.position.set(x, floor + .075, z); throat.visible = a > .002; }, update(turns){ gear.rotation.y = -(turns % TEETH) / TEETH * TAU; } };
}
