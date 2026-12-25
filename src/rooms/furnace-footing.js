/* WHAT THE MACHINES STAND ON: ingot moulds. Cast iron, ribbed, with lifting lugs; a raised one is a stack of them,
   and in the seam under the top one there is still metal (it is the machine's light, and flares on its strikes). */
import * as THREE from 'three';
import { deckDepth } from './footing3d.js';
import { canvasTex, rng } from './common.js';
import { FOOT } from './footing.js';
import { HEAT, OUT } from './furnace-light.js';
/* the seam's light is the metal's: straw to deep orange while the forge is hot, silver when it is cold */
const seamMat = U => new THREE.ShaderMaterial({ uniforms: { uPulse: { value: new Float32Array(FOOT.MAX_PULSE) }, uHeat: U.uHeat, uCold: U.uCold }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec3 aColor; attribute float aPulse; uniform float uPulse[${FOOT.MAX_PULSE}]; varying vec3 vC; varying float vK; void main(){ vC = aColor; vK = uPulse[int(aPulse + .5)]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `varying vec3 vC; varying float vK; uniform float uHeat, uCold; ${HEAT} void main(){ float h = smoothstep(.02, .12, uHeat), low = smoothstep(.05, .5, uHeat); vec3 c = mix(vec3(.52, .60, .74) * uCold * (.08 + .5 * vK), heat(.34 + .10 * low + .12 * uHeat + (.16 + .18 * low) * vK) * (.30 + .12 * low + (.35 + .45 * low) * vK), h);   // (one fire under every machine: its own colour stays on the machine)
    c *= 1. + .0 * vC.x; gl_FragColor = vec4(c, 1.); ${OUT} }` });
const castTex = check => canvasTex(256, 256, (x, w, h) => { const R = rng(check ? 5 : 9); x.fillStyle = '#8a8684'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++){ const g = 90 + 90 * R() | 0; x.fillStyle = `rgba(${g},${g * (R() < .3 ? .78 : .96) | 0},${g * (R() < .3 ? .6 : .94) | 0},.16)`; x.beginPath(); x.arc(R() * w, R() * h, 2 + 16 * R(), 0, 7); x.fill(); }
  if (check) for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++){ x.save(); x.translate(i * 32 + 16, j * 32 + 16); x.rotate((i + j) % 2 ? .78 : -.78); x.fillStyle = 'rgba(20,18,20,.55)'; x.fillRect(-10, -2.2, 21, 6); x.fillStyle = 'rgba(214,210,206,.9)'; x.fillRect(-10, -3, 20, 5); x.restore(); } }, { repeat: [1, 1] });
export function ingotStyle(U){
  let made = null;
  const raised = (p, k) => { if (p.open || p.loft) return null; const fl = k.floor, T = p.top, H = T - fl, n = Math.max(1, Math.round(H / 2.6)), D = Math.max(.42, deckDepth(p)), hw = p.hw, hd = p.hd;
    for (let i = 0; i < n; i++){ const y0 = fl - .04 + (H - D) * i / n, y1 = fl + (H - D) * (i + 1) / n - .12, m = .28 + .10 * ((n - 1 - i) % 2);
      k.box('base', -hw + m, hw - m, y0, y1, -hd + m, hd - m); k.box('steel', -hw + .1, hw - .1, y1 - .34, y1, -hd + .1, hd - .1); k.box('steel', -hw + .1, hw - .1, y0, y0 + .3, -hd + .1, hd - .1);
      const rib = (u, v, a) => a ? k.box('base', u - .16, u + .16, y0 + .3, y1 - .34, v - .14, v + .14) : k.box('base', u - .14, u + .14, y0 + .3, y1 - .34, v - .16, v + .16);
      for (let u = -hw + 1; u <= hw - .9; u += 1.45) for (const s of [-1, 1]) rib(u, s * (hd - m), 1); for (let v = -hd + 1; v <= hd - .9; v += 1.45) for (const s of [-1, 1]) rib(s * (hw - m), v, 0); }
    k.box('deck', -hw, hw, T - D + .1, T, -hd, hd); const y = T - D - .10, e = .16;
    k.edge(-hw + e, hw - e, y, y + .17, hd - e - .02, hd - e, p.color, p.pulse); k.edge(-hw + e, hw - e, y, y + .17, -hd + e, -hd + e + .02, p.color, p.pulse); k.edge(hw - e - .02, hw - e, y, y + .17, -hd + e, hd - e, p.color, p.pulse); k.edge(-hw + e, -hw + e + .02, y, y + .17, -hd + e, hd - e, p.color, p.pulse); return true; };
  return { key: 'ingots', mats(kit, ctx = {}){ if (made) return made; const M = (color, map, o) => new THREE.MeshStandardMaterial({ color, map, envMap: ctx.envMap ?? null, envMapIntensity: .55, ...o });
      made = { base: M(0x746a64, castTex(0), { roughness: .8, metalness: .25 }), steel: M(0x8a817c, castTex(0), { roughness: .6, metalness: .55 }), deck: M(0x77706c, castTex(1), { roughness: .74, metalness: .3 }), edge: seamMat(U) }; return made; },
    low: raised, mid: raised, high: raised, dispose(){ if (made) for (const m of Object.values(made)){ m.map?.dispose(); m.dispose(); } made = null; } };
}
