/* ============================================================
   THE LENS. One picture = N moments of the open shutter, drawn in light (half float, 4× multisampled) and added up;
   then, from the middle moment's depth: the shade in corners, the cloud volume, shafts of light past the tower, bloom,
   grade. Nothing is remembered from one frame to the next.
   ============================================================ */
import * as THREE from 'three';
import { AIR, CLOUD_FRAG } from './sky.js';
import { OVER } from './weather.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function makePost(renderer){
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
  const mat = (fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...o });
  const pass = (m, rt, clear = false) => { quad.material = m; renderer.setRenderTarget(rt); renderer.autoClear = clear; renderer.render(qs, qc); renderer.autoClear = true; };
  const HF = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }; let R = null, w = 0, h = 0;
  const rt = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { ...HF, ...o });
  function size(W, H){ if (R && W === w && H === h) return; if (R) for (const k in R) (Array.isArray(R[k]) ? R[k] : [R[k]]).forEach(x => x.dispose()); w = W; h = H;
    const A = rt(W, H, { depthBuffer: true, samples: 4 }); A.depthTexture = new THREE.DepthTexture(W, H, THREE.FloatType); A.depthTexture.minFilter = A.depthTexture.magFilter = THREE.NearestFilter;
    R = { A, acc: rt(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), ao: rt(W / 2, H / 2), ao2: rt(W / 2, H / 2), cl: rt(W / 2, H / 2), cl2: rt(W / 2, H / 2), sh: rt(W / 2, H / 2), hdr: rt(W, H), dn: [], up: [] };
    for (let i = 0, a = W / 2, b = H / 2; i < 7 && b > 6; i++, a /= 2, b /= 2){ R.dn.push(rt(a, b)); R.up.push(rt(a, b)); } }
  const U = { t: { value: null }, d: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 }, inv: { value: new THREE.Matrix4() }, proj: { value: new THREE.Matrix4() }, view: { value: new THREE.Matrix4() } };
  const add = mat('varying vec2 vUv; uniform sampler2D t; uniform float k; void main(){ gl_FragColor = min(texture2D(t, vUv), vec4(400.)) * k; }', { t: U.t, k: U.k }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
  const ao = mat(/* glsl */`varying vec2 vUv; uniform sampler2D d; uniform vec2 px; uniform mat4 inv, proj; uniform vec2 rad;
    vec3 P(vec2 u){ vec4 h = inv * vec4(u * 2. - 1., texture2D(d, u).r * 2. - 1., 1.); return h.xyz / h.w; }
    void main(){ float z = texture2D(d, vUv).r; if (z > .99999){ gl_FragColor = vec4(1.); return; } vec3 p = P(vUv);
      vec3 a = P(vUv + vec2(px.x, 0.)) - p, b = p - P(vUv - vec2(px.x, 0.)), c = P(vUv + vec2(0., px.y)) - p, e = p - P(vUv - vec2(0., px.y)); vec3 dx = abs(a.z) < abs(b.z) ? a : b, dy = abs(c.z) < abs(e.z) ? c : e, n = normalize(cross(dx, dy));
      float D = -p.z, o = 0., j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832;
      for (int s = 0; s < 2; s++){ float r = (s == 0 ? rad.x : rad.y), q = r * proj[1][1] / D * .5; q = min(q, .16); float oc = 0.;
        for (int i = 0; i < 10; i++){ float f = (float(i) + .5) / 10., an = float(i) * 2.39996 + j; vec2 u = vUv + vec2(cos(an) * px.y / px.x * 0. + cos(an) * proj[0][0] / proj[1][1], sin(an)) * q * sqrt(f); vec3 v = P(u) - p; float L = length(v); oc += max(dot(n, v) / (L + 1e-4) - .10, 0.) * smoothstep(r * 1.6, r * .4, L); }
        o += oc / 10. * (s == 0 ? 1. : 1.1); }
      gl_FragColor = vec4(vec3(mix(clamp(1. - o * 1.15, 0., 1.), 1., smoothstep(160., 420., D))), 1.); }`, { d: U.d, px: U.px, inv: U.inv, proj: U.proj, rad: { value: new THREE.Vector2(1.1, 5) } });
  const blur = mat('varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec4 s = vec4(0.); for (int i = -2; i < 2; i++) for (int j = -2; j < 2; j++) s += texture2D(t, vUv + (vec2(i, j) + .5) * px); gl_FragColor = s / 16.; }', { t: U.t, px: U.px });
  const cloud = mat(CLOUD_FRAG, { ...AIR, tDepth: U.d, uInvPV: U.inv, uEye: { value: new THREE.Vector3() }, uSeed: { value: 0 } });
  const shafts = mat(/* glsl */`varying vec2 vUv; uniform sampler2D d, t; uniform vec3 sun; uniform vec2 asp; void main(){ vec2 u = vUv, st = (sun.xy - vUv) / 56.; float a = 0., w = 1., j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); u += st * j;
      for (int i = 0; i < 56; i++){ vec2 q = clamp(u, 0.001, .999); float o = step(.99999, texture2D(d, q).r) * texture2D(t, q).a, r = length((q - sun.xy) * asp); a += o * w * exp(-r * r * 9.); w *= .972; u += st; }
      gl_FragColor = vec4(vec3(a / 56.) * sun.z, 1.); }`, { d: U.d, t: U.t, sun: { value: new THREE.Vector3() }, asp: { value: new THREE.Vector2(1, 1) } });
  const comp = mat(/* glsl */`varying vec2 vUv; uniform sampler2D t, tAO, tCl, d; uniform vec2 px; uniform float under;
    void main(){ vec4 c = texture2D(t, vUv); float z = texture2D(d, vUv).r; float ao = z > .99999 ? 1. : mix(texture2D(tAO, vUv).r, 1., clamp(-c.a, 0., 1.)); c.rgb *= mix(vec3(ao * .93 + .07, ao, ao * .96 + .04), vec3(1.), smoothstep(1., 4., max(c.r, max(c.g, c.b))));
      vec4 k = texture2D(tCl, vUv); gl_FragColor = vec4(c.rgb * k.a + k.rgb, 1.); }`, { t: U.t, d: U.d, px: U.px, tAO: { value: null }, tCl: { value: null }, under: { value: 0 } });
  const down = mat('varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float k; vec3 f(vec2 o){ vec3 c = texture2D(t, vUv + o * px).rgb; return c / (1. + k * max(c.r, max(c.g, c.b))); } void main(){ vec3 s = f(vec2(0.)) * .25 + (f(vec2(1., 1.)) + f(vec2(-1., 1.)) + f(vec2(1., -1.)) + f(vec2(-1., -1.))) * .125 + (f(vec2(2., 0.)) + f(vec2(-2., 0.)) + f(vec2(0., 2.)) + f(vec2(0., -2.))) * .0625; gl_FragColor = vec4(s, 1.); }', { t: U.t, px: U.px, k: U.k });
  const up = mat('varying vec2 vUv; uniform sampler2D t, b; uniform vec2 px; uniform float k; void main(){ vec3 s = vec3(0.); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture2D(b, vUv + vec2(i, j) * px).rgb * (i == 0 ? 2. : 1.) * (j == 0 ? 2. : 1.); gl_FragColor = vec4(texture2D(t, vUv).rgb + s / 16. * k, 1.); }', { t: U.t, b: { value: null }, px: U.px, k: U.k });
  const last = mat(/* glsl */`varying vec2 vUv; uniform sampler2D t, tB, tS; uniform float expo, fade, seed, bloom; uniform vec3 shaft; uniform vec2 asp;
    vec3 aces(vec3 c){ c *= 1. / .6; c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .4329510) + .238081; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * (a / b), 0., 1.); }
    void main(){ vec3 c = texture2D(t, vUv).rgb, b = texture2D(tB, vUv).rgb / 5.; c = mix(c, b, bloom) + b * bloom * .3; c += texture2D(tS, vUv).rgb * shaft;
      vec2 q = (vUv - .5) * asp; c *= mix(1., .62, smoothstep(.25, 1.15, dot(q, q) * 1.35)); c = aces(c * expo * fade);
      float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.06); c = mix(pow(max(c, 0.), vec3(1. / 2.4)) * 1.055 - .055, c * 12.92, vec3(lessThanEqual(c, vec3(.0031308))));
      float n = fract(sin(dot(gl_FragCoord.xy + seed, vec2(12.9898, 78.233))) * 43758.5453) + fract(sin(dot(gl_FragCoord.xy + seed, vec2(39.346, 11.135))) * 24634.6345) - 1.; gl_FragColor = vec4(c + n * .0045, 1.); }`,
    { t: U.t, tB: { value: null }, tS: { value: null }, expo: { value: 1 }, fade: { value: 1 }, seed: { value: 0 }, bloom: { value: .1 }, shaft: { value: new THREE.Vector3() }, asp: { value: new THREE.Vector2(1, 1) } });
  const raw = mat('varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = vec4(vec3(clamp(texture2D(t, vUv).r, 0., 1.)), 1.); }', { t: U.t });
  const _v = new THREE.Vector3(), _pv = new THREE.Matrix4(), black = new THREE.Color(0);
  return {
    /** moment(u) puts the world at shutter position u (−.5 … .5; the middle one, 0, is drawn last). look = { expo, fade, bloom, shafts }. */
    draw({ W, H, N = 1, scene, camera, over = null, moment, look = {}, matte = false }){
      size(W, H); renderer.setRenderTarget(R.acc); renderer.setClearColor(black, 0); renderer.clear();
      const order = Array.from({ length: N }, (_, i) => (i + .5) / N - .5).sort((a, b) => Math.abs(b) - Math.abs(a));
      order.forEach((u, i) => { moment(u); if (N > 1){ const a = ((i * .7549) % 1) - .5, b = ((i * .5698) % 1) - .5; camera.setViewOffset(W, H, a, b, W, H); } renderer.setRenderTarget(R.A); renderer.setClearColor(black, 1); renderer.render(scene, camera); U.t.value = R.A.texture; U.k.value = 1 / N; pass(add, R.acc); });
      if (matte){ U.t.value = R.acc.texture; pass(raw, null); return; }
      U.d.value = R.A.depthTexture; U.px.value.set(1 / W, 1 / H); U.inv.value.copy(camera.projectionMatrixInverse); U.proj.value.copy(camera.projectionMatrix); pass(ao, R.ao); U.t.value = R.ao.texture; U.px.value.set(2 / W, 2 / H); pass(blur, R.ao2);
      U.inv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse); cloud.uniforms.uEye.value.setFromMatrixPosition(camera.matrixWorld); cloud.uniforms.uSeed.value = look.seed || 0; pass(cloud, R.cl); U.t.value = R.cl.texture; pass(blur, R.cl2);
      const S = AIR.uSun.value; _v.setFromMatrixPosition(camera.matrixWorld).addScaledVector(S, 1000).project(camera); const front = S.dot(camera.getWorldDirection(new THREE.Vector3())), on = front > 0 && look.shafts !== 0 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(_v.x), Math.abs(_v.y)) - 1) / 1.2) : 0;
      shafts.uniforms.sun.value.set(_v.x * .5 + .5, _v.y * .5 + .5, on); shafts.uniforms.asp.value.set(W / H, 1); U.t.value = R.cl2.texture; if (on > 0) pass(shafts, R.sh); else { renderer.setRenderTarget(R.sh); renderer.clear(); }
      U.t.value = R.acc.texture; comp.uniforms.tAO.value = R.ao2.texture; comp.uniforms.tCl.value = R.cl2.texture; pass(comp, R.hdr);
      if (over){ OVER.tDepth.value = R.A.depthTexture; OVER.uRes.value.set(W, H); renderer.setRenderTarget(R.hdr); renderer.autoClear = false; renderer.render(over, camera); renderer.autoClear = true; }
      const n = R.dn.length; for (let i = 0; i < n; i++){ const s = i ? R.dn[i - 1] : R.hdr; U.t.value = s.texture; U.px.value.set(1 / s.width, 1 / s.height); U.k.value = i ? 0 : .06; pass(down, R.dn[i]); }
      for (let i = n - 1; i >= 0; i--){ if (i === n - 1){ U.t.value = R.dn[i].texture; U.k.value = 0; up.uniforms.b.value = R.dn[i].texture; } else { U.t.value = R.dn[i].texture; up.uniforms.b.value = R.up[i + 1].texture; U.k.value = .92; U.px.value.set(1 / R.up[i + 1].width, 1 / R.up[i + 1].height); } pass(up, R.up[i]); }
      const L = last.uniforms; U.t.value = R.hdr.texture; L.tB.value = R.up[0].texture; L.tS.value = R.sh.texture; L.expo.value = look.expo ?? 1; L.fade.value = look.fade ?? 1; L.seed.value = (look.seed || 0) % 97; L.bloom.value = look.bloom ?? .10; L.asp.value.set(W / H, 1); const g = AIR.uGlow.value, s = look.shafts ?? .5; L.shaft.value.set(g.x * s, g.y * s, g.z * s); pass(last, null);
    },
  };
}
