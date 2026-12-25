import * as THREE from 'three';
/* THE MACHINES IN THE STREET'S LIGHT. They come with a studio's light on them: a blue sky to mirror, a blue key, cold white trim, and in
   an amber street they looked pasted in. While this room is the one on show (and only then: everything is put back when it is hidden) they
   mirror THIS street, the page's own two lamps stand at the kerb, and their trim burns like gas. Nothing is added: no lamp, no program (the
   same material with other values). It is set dressing only: what an instrument animates (an emissive's intensity) stays its own.
   dim: when the band stops and the town goes dark, the stage goes dark with it. */
const AMBER = new THREE.Color(1, .50, .17), _c = new THREE.Color();
/* what a polished thing sees here: a rain sky, the lit fronts on both sides, the lamps over the kerbs, the wet street */
function streetEnv(renderer){
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#12262c'); g.addColorStop(.34, '#1a2a2c'); g.addColorStop(.47, '#6a4222'); g.addColorStop(.53, '#3a2412'); g.addColorStop(.62, '#1a1410'); g.addColorStop(1, '#0d1112'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  // the lit fronts: rows of windows, denser on the two sides (u = .25 and .75) than up and down the avenue
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < 7; r++) for (let i = 0; i < 64; i++){ const u = i / 64, side = Math.abs(Math.sin(u * Math.PI * 2)); if (R() > .25 + .55 * side) continue; const k = .35 + .65 * R(); x.fillStyle = `rgba(${255 * k | 0},${168 * k | 0},${86 * k | 0},.85)`; x.fillRect(i * 8 + 1, 120 - r * (5 + 5 * side), 4, 4 + 3 * side); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const S = new THREE.Scene(), own = [t], add = (geo, mat, p) => { own.push(geo, mat); const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); S.add(m); return m; };
  add(new THREE.SphereGeometry(50, 48, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide }));
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.75, .70) }), ball = new THREE.SphereGeometry(1.5, 16, 12); own.push(lamp, ball);
  for (const sx of [-1, 1]) for (const z of [-26, -9, 9, 26]) add(ball, lamp, [sx * 27, 5, z]);
  add(new THREE.PlaneGeometry(26, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(.42, .60, .66), side: THREE.DoubleSide }), [0, 30, 4]).lookAt(0, 0, 0);       // the cloud's one bright seam: the cold rim on a chrome ball
  const rt = new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), was = renderer.getRenderTarget(); new THREE.CubeCamera(.1, 100, rt).update(renderer, S); renderer.setRenderTarget(was); for (const o of own) o.dispose(); return rt;
}
export const stats = { turns: 0 };                    // (how often the stage has been dressed on this page: once, and again when a machine is swapped)
export function makeDress(scene, room, renderer, blueEnv){
  let env = null, on = false, stale = true, list = [], glow = [], keys = [], fills = [];
  /* who is on stage: the belt's machine is swapped for another when its plan comes in from the workers, and nobody tells the room */
  let cast = 0; const roll = () => { let h = 0; for (const a of scene.children) if (a !== room){ h = (h * 31 + a.id) | 0; for (const b of a.children) h = (h * 31 + b.id) | 0; } return h; };
  const inRoom = o => { for (let q = o; q; q = q.parent) if (q === room) return true; return false; };
  function strip(){ for (const [m, e, c, k] of list){ m.envMap = e; m.color.copy(c); m.envMapIntensity = k; } for (const g of glow){ if (g.m[g.k].equals(g.now)) g.m[g.k].copy(g.was); } for (const [l, c, i, p] of keys){ l.color.copy(c); l.intensity = i; if (p) l.position.copy(p); } for (const [l, i] of fills) l.intensity = i; list = []; glow = []; keys = []; fills = []; }
  function dress(){
    strip(); stale = false; cast = roll(); stats.turns++; if (!env && renderer?.isWebGLRenderer) env = streetEnv(renderer); const seen = new Set(), dirs = [];
    scene.traverse?.(o => { if (o.isDirectionalLight) dirs.push(o); else if (o.isAmbientLight || o.isHemisphereLight) fills.push([o, o.intensity]);
      if (!o.material || inRoom(o)) return;
      for (const m of [].concat(o.material)){ if (seen.has(m)) continue; seen.add(m);
        if (m.isMeshStandardMaterial){ list.push([m, m.envMap, m.color.clone(), m.envMapIntensity]); if (env && m.envMap === blueEnv){ m.envMap = env.texture; m.envMapIntensity *= 1.5; }
          // navy lacquer and blue steel lose their blue; what has a colour of its own keeps it
          const c = m.color, hi = Math.max(c.r, c.g, c.b, 1e-4), sat = (hi - Math.min(c.r, c.g, c.b)) / hi; if (c.b >= c.r && (sat < .62 || hi < .09)){ const l = .3 * c.r + .5 * c.g + .2 * c.b; c.setRGB(l * 1.16, l * .97, l * .78); if (hi < .06) c.multiplyScalar(1.7); }        // (black lacquer, not a hole)
          // trim: a dark body that glows by itself, steadily. White, mint and pearl trim becomes gas light
          const e = m.emissive, eh = Math.max(e.r, e.g, e.b); if (eh > .3 && hi < .12 && m.emissiveIntensity >= .4){ const s = (eh - Math.min(e.r, e.g, e.b)) / eh; _c.copy(AMBER).lerp(e, s > .75 && e.r >= e.b ? .8 : .22).multiplyScalar(.42); glow.push({ m, k: 'emissive', was: e.clone(), base: _c.clone(), now: e.clone() }); } }
        else if (m.isMeshBasicMaterial && m.vertexColors && !m.transparent && !m.map && m.color.r > .8 && m.color.b > .8) glow.push({ m, k: 'color', was: m.color.clone(), base: new THREE.Color(.44, .27, .13), now: m.color.clone() }); } });
    // the two lamps the page already has: the kerb's gas light from the right, the leaf's side of the sky from behind the audience
    dirs.slice(0, 2).forEach((l, i) => { keys.push([l, l.color.clone(), l.intensity, i ? null : l.position.clone()]); if (i){ l.color.setRGB(1, .62, .34); } else { l.color.setRGB(1, .60, .28); l.position.set(9, 8, 7); } });
  }
  const dress_ = { get on(){ return on; }, get size(){ return [list.length, glow.length]; },
    stale(){ stale = true; },
    show(v){ if (v === on) return; on = v; if (!v) strip(); else stale = true; },
    /** every frame while the room is on show: k 1 = the street as it is, 0 = the band has stopped → true when the stage was dressed anew */
    light(k){ if (!on) return false; const news = stale || roll() !== cast; if (news) dress(); const q = .16 + .84 * k; for (const g of glow){ if (!g.m[g.k].equals(g.now) && !g.m[g.k].equals(g.was)) continue; g.now.copy(g.base).multiplyScalar(q); g.m[g.k].copy(g.now); }
      if (keys[0]) keys[0][0].intensity = 2.5 * q; if (keys[1]) keys[1][0].intensity = .8 * q; for (const [l, i] of fills) l.intensity = i * q; return news; },
    dispose(){ strip(); on = false; env?.dispose(); env = null; } };
  /* the host shows and hides a room by its group's `visible`: that is the moment to dress and to undress */
  let vis = room.visible; Object.defineProperty(room, 'visible', { configurable: true, enumerable: true, get: () => vis, set(v){ vis = v; dress_.show(!!v); } });
  return dress_;
}
