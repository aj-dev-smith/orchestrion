/* ============================================================
   album-tower.html?leg=N — the outside of the machine: one ride (src/album/tower/leg-N.js, see README.md here).
     ?leg=0..10   ?mask=a|b  the same frames as a matte: white where that world's film shows
     ?sub=N       moments per picture (motion blur) in a film, 8 if unsaid      ?t=5&still  stand at t
   Every picture is a pure function of t. window.__dev is the album's shooting API (scripts/album-shoot.mjs).
   ============================================================ */
import * as THREE from 'three';
import { frameSize, renderFilm } from '../../film/render.js';
import { AIR, makeDome, makeNoise, setAir } from './sky.js';
import { climateAt } from './climates.js';
import { makePost } from './post.js';
import { makeMetals, haloTex } from './kit.js';
import { makeTower } from './tower.js';
import { makeMarble } from './marble.js';
import { makeWeather } from './weather.js';
import { BEAT, RM, clamp, smooth, sub, dot } from './path.js';
import { renderSound } from './sound.js';

const Q = new URLSearchParams(location.search), n = +(Q.get('leg') ?? 0), MASK = Q.get('mask'), LEGS = import.meta.glob('./leg-*.js'), veil = document.getElementById('veil');
const load = import.meta.env.DEV ? () => import(/* @vite-ignore */ '/src/album/tower/leg-' + n + '.js') : LEGS[`./leg-${n}.js`];   // (a dev server's glob is stale for a leg written after it started)
 if (!load){ veil.textContent = `NO LEG ${n}`; throw new Error(`no leg ${n}`); }
const LEG = (await load()).default, S = LEG.solve();
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = !MASK; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; document.body.appendChild(renderer.domElement);
const size = (w, h) => { renderer.setPixelRatio(1); renderer.setSize(w, h, false); }; size(innerWidth, innerHeight);
makeNoise(renderer);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .25, 9000), { dome, mirror } = makeDome(), sky = new THREE.Scene(); scene.add(dome); sky.add(mirror);
const key = new THREE.DirectionalLight(0xffffff, 1); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -.0004; key.shadow.normalBias = .06; key.shadow.radius = 2.5; scene.add(key, key.target);
const metals = makeMetals(), tex = haloTex(), tower = LEG.tower ? makeTower({ metals, ...LEG.tower }) : null; if (tower) scene.add(tower.group);
const marble = makeMarble({ metals, tex, path: S.path }); scene.add(marble.group, marble.streak);
const K = { THREE, scene, metals, tex, tower, marble, S, camera, AIR }, set = LEG.build?.(K) || {}; if (set.group) scene.add(set.group);
const weather = makeWeather(), over = new THREE.Scene(); over.add(weather.group);
const pm = new THREE.PMREMGenerator(renderer); let env = null;

/* the matte: everything black, that world's door white */
if (MASK){ const B = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide, fog: false }), Wh = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false }), door = MASK === 'a' ? S.doorA : S.doorB, disc = door ? tower.drums[door.world][door.which].disc : null;
  const off = o => Object.defineProperty(o, 'visible', { get: () => false, set(){}, configurable: true });     // (hidden for good: a leg that switches its flames on again does not bring them into the matte)
  scene.traverse(o => { if (o.userData.dark){ o.material = o.userData.dark; return; } if (o.isSprite || o.userData.matte === 'hide'){ off(o); return; } if (!o.isMesh) { if (o.isLine || o.isPoints) off(o); return; } if (o === disc) o.material = Wh; else if (o.material.transparent || o.material.blending === THREE.AdditiveBlending) off(o); else o.material = B; }); }

const off_ = (d, t) => dot(sub(S.path.at(t).p, d.c), d.n) > RM; let OUT_AT = 0, IN_AT = S.P + 1; if (S.doorA) while (!off_(S.doorA, OUT_AT)) OUT_AT += 1 / 240; if (S.doorB){ IN_AT = S.P; while (!off_(S.doorB, IN_AT)) IN_AT -= 1 / 240; }      // until and from when the marble stands in a door's barrel
let T = 0, pin = null, rate = Q.has('still') || MASK ? 0 : 1; if (Q.has('t')) T = +Q.get('t');
const camAt = t => pin || S.cam(t), _c = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
function place(t){ const c = camAt(t); camera.position.set(...c.eye); camera.up.set(0, 1, 0); camera.lookAt(...c.aim); if (c.roll) camera.rotateZ(c.roll); if (Math.abs(camera.fov - c.fov) > 1e-6){ camera.fov = c.fov; } camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); return c; }
function world(t){                                         // everything that moves, at t
  const c = place(t), look = S.look?.(t) || {}, beats = S.beats ? S.beats(t) : (LEG.n * 97 + t / BEAT); tower?.update(beats);
  for (const [d, k] of [[S.doorA, 0], [S.doorB, 1]]) if (d && tower){ const J = tower.drums[d.world][d.which], o = S.petals?.[k]; J.open(o ? o(t) : 1); J.ball(S.path.at(t).p); }
  marble.behind(t < OUT_AT ? S.doorA : t > IN_AT ? S.doorB : null);
  marble.group.visible = !(look.marble === false) && t >= S.path.pieces[0].t0; marble.streak.visible = marble.group.visible && !MASK; marble.update(t, camera, look); set.update?.(t, camera); weather.update(t, camera, C, S.path); return { c, look };
}
let C = climateAt(S.climate, 0);
function draw(t, W, H, N, shutter){
  C = climateAt(S.climate, t); if (S.deck || S.heap || S.lowSea) C = { ...C, heap: S.heap || 0, lowSea: S.lowSea, deckY: typeof S.deck === 'function' ? S.deck(t) : S.deck }; setAir(C, t + (S.clock || 0), key); if (renderer.domElement.width !== W || renderer.domElement.height !== H) size(W, H); camera.aspect = W / H; const { c, look } = world(t);
  if (!MASK){ mirror.visible = true; const e = pm.fromScene(sky, 0, .1, 100); scene.environment = e.texture; env?.dispose(); env = e; scene.environmentIntensity = C.env;
    // one shadow map round what the camera cares about, held to its own texels
    const s = look.shadow ?? 46, f = look.focus || S.path.at(t).p; key.shadow.camera.left = key.shadow.camera.bottom = -s; key.shadow.camera.right = key.shadow.camera.top = s; key.shadow.camera.near = 1; key.shadow.camera.far = 900; key.shadow.camera.updateProjectionMatrix(); const D = AIR.uSun.value; _z.copy(D); if (_z.y < .06) _z.y = .06; _z.normalize(); _x.set(0, 1, 0).cross(_z).normalize(); _y.crossVectors(_z, _x); const px = 2 * s / 4096; _c.set(...f); const a = Math.round(_c.dot(_x) / px) * px, b = Math.round(_c.dot(_y) / px) * px, d = _c.dot(_z); _c.copy(_x).multiplyScalar(a).addScaledVector(_y, b).addScaledVector(_z, d); key.target.position.copy(_c); key.position.copy(_c).addScaledVector(_z, 420); key.target.updateMatrixWorld(); key.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; }
  makeFrame({ t, W, H, N, shutter, look }); return c;
}
const post = makePost(renderer), makeFrame = ({ t, W, H, N, shutter, look }) => post.draw({ W, H, N, scene, camera, over: weather.on() ? over : null, matte: !!MASK, moment: u => { AIR.uTime.value = t + (S.clock || 0) + u * shutter; world(clamp(t + u * shutter, 0, S.P)); }, look: { expo: C.expo * (look.expo ?? 1), fade: look.fade ?? 1, bloom: look.bloom ?? .06, shafts: look.shafts ?? .22, seed: Math.round(t * 600) } });
const shape = () => { const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1); return [2 * Math.round(w * d / 2), 2 * Math.round(h * d / 2)]; };
let busy = false, last = performance.now(), drawn = null;
function loop(now){ requestAnimationFrame(loop); const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; if (busy) return; if (rate){ T = (T + dt * rate) % S.P; } const [W, H] = shape(), k = `${T}|${W}|${H}|${pin && JSON.stringify(pin)}`; if (k === drawn) return; drawn = k; draw(T, W, H, 1, 0); }

window.__dev = {
  P: S.P, beat: BEAT, leg: n, S, scene, camera, renderer, tower, set, THREE, draws: () => renderer.info.render,
  get t(){ return T; }, set t(v){ T = clamp(v, 0, S.P); }, get rate(){ return rate; }, set rate(v){ rate = v; },
  transport: () => ({ ready: true, playing: !!rate }), cam(){ pin = null; drawn = null; }, pin(eye, aim, fov = 45){ pin = { eye, aim, fov }; drawn = null; },
  /** one finished picture → a JPEG data URL */
  async grab(t, w = 960, N = 4, q = .9){ busy = true; const h = 2 * Math.round(w * 9 / 32); draw(clamp(t, 0, S.P), 2 * Math.round(w / 2), h, N, 1 / 60); const u = renderer.domElement.toDataURL('image/jpeg', q); busy = false; drawn = null; return u; },
  async film({ shape: s = 'wide', short = 1080, fps = 30, from = 0, secs = null, progress = () => {}, signal } = {}){
    busy = true; const [W, H] = frameSize(s, short), a = Math.max(0, from), len = Math.min(S.P - a, secs ?? 1e9), frames = Math.round(len * fps), N = +(Q.get('sub') || (short < 200 ? 1 : S.sub || 8)); size(W, H);
    try { const r = await renderFilm({ canvas: renderer.domElement, fps, frames, frame: i => draw(a + i / fps, W, H, N, .5 / fps), sound: async () => MASK ? null : renderSound(S, { from: a, secs: frames / fps }), progress, signal }); return { ...r, name: `leg${n}${MASK ? '-' + MASK : ''}.mp4` }; }
    finally { busy = false; drawn = null; size(...shape()); } },
  sound: o => renderSound(S, o), smooth,
};
veil.remove(); requestAnimationFrame(loop);
addEventListener('keydown', e => { if (e.key === ' ') rate = rate ? 0 : 1; });
