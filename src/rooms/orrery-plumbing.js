import * as THREE from 'three';
import { TAIL, PW, litMat, weld, far, f1 } from './orrery-light.js';
/* ============================================================
   THE PLUMBING: how the album's marble gets here and away. The brass port it falls from is the mouth of a pipe that
   comes out of the axle (the album's spine), over the belt's roof; the drain it leaves by is the mouth of another, and
   you can look down it: the marble's own light going away between the rings, until the song is over.
   song.world says where they are: { port: [x, y, z], drain: [x, y, z, the beat it is gone] }. A song without them has neither.
   ============================================================ */
export function makePlumbing(U, zS){
  const group = new THREE.Group(); group.name = 'plumbing'; group.visible = false; let pipe = null, key = '';
  const brass = litMat(U, { color: 0xc48a38, rough: .26, grain: .2, glow: 'uAlb * vec3(1., .72, .42) * .035' });
  const uGo = f1(-1), uLit = f1(0), well = new THREE.Mesh(new THREE.CircleGeometry(1.02, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uGo, uLit }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 vQ; varying vec3 vP; void main(){ vQ = position.xz / 1.02; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    /* the real thing: the eye's ray goes in at the mouth and meets the pipe's wall at some depth (in radii); the marble is a lamp at depth uGo */
    fragmentShader: `${PW} uniform float uGo, uLit; varying vec2 vQ; varying vec3 vP; void main(){ vec3 v = normalize(vP - cameraPosition); vec2 o = vQ, d = v.xz; float A = max(dot(d, d), 1e-5), B = dot(o, d), C = dot(o, o) - 1., s = (-B + sqrt(max(0., B * B - A * C))) / A, z = -v.y * s; vec2 h = o + d * s; float ang = atan(h.y, h.x), px = fwidth(z) + .001;
      float rib = pw(.5 + .5 * cos(z * 3.4), 14.), flute = .78 + .22 * cos(ang * 12.); rib = mix(rib, .22, smoothstep(.5, 1.6, px)); float w = z - uGo, near = exp(-abs(w) * (w > 0. ? .28 : .5)) / (1. + .004 * uGo * uGo);
      vec3 c = vec3(.030, .018, .009) * exp(-z * .15) + vec3(1., .56, .17) * (.16 + .95 * rib) * flute * (uGo < 0. ? uLit * exp(-z * .55) * .9 : near * 1.5 + uLit * exp(-z * .10) * .34);
      if (uGo >= 0.){ vec3 m = vec3(-o.x, -uGo, -o.y); float b = dot(m, v), q = length(m - v * b), R1 = .42, ax = uGo * .012; c += vec3(1., .80, .44) * (smoothstep(R1 + ax, R1 - .08, q) * 1.5 + exp(-q * q * 3.) * .5) * step(uGo, z + .8) * smoothstep(60., 30., uGo); }
      gl_FragColor = vec4(c, smoothstep(1., .96, length(vQ)));${TAIL}
    }` })); well.renderOrder = 1; well.name = 'well';
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.24, .10, 10, 72).rotateX(Math.PI / 2), litMat(U, { color: 0xd9a24a, rough: .22, grain: 0, uniforms: { uLit }, head: 'uniform float uLit;', glow: 'vec3(1., .62, .20) * uLit * .9 * pw(max(0., dot(N, normalize(vec3(uAlb.x * 0., .7, 0.) + normalize(cameraPosition - vP)))), 2.)' })); rim.name = 'collar';
  group.add(well, rim); let drain = null, portOn = false;
  return { group,
    place(anchor){ if (anchor) group.position.set(anchor.x, 0, anchor.z + 13.8); },
    score(S, W){ const p = Array.isArray(W?.port) && W.port.every(Number.isFinite) ? W.port : null, d = Array.isArray(W?.drain) && W.drain.length > 3 && W.drain.every(Number.isFinite) ? W.drain : null, k = JSON.stringify([p, d]); if (k === key) return; key = k;
      if (pipe){ group.remove(pipe); pipe.geometry.dispose(); pipe = null; } drain = d; portOn = !!p; group.visible = !!(p || d); well.visible = rim.visible = !!d;
      if (d){ well.position.set(d[0], d[1] + .075, d[2]); rim.position.set(d[0], d[1] + .09, d[2]); }
      if (p){ const [x, y, z] = p, V = (a, b, c) => new THREE.Vector3(a, b, c), path = new THREE.CatmullRomCurve3([V(x, y + 1.6, z), V(x, y + 3.6, z), V(x + .1, y + 5.5, z - .6), V(x + 1.2, y + 6.5, z - 3.2), V(x + 6.2, y + 6.8, z - 9.5), V(x + 8.6, y + 7, z - 16), V(x + 8.6, y + 7, z - 24), V(x + 6.4, y + 7, zS + 1), V(2.4, y + 7, zS)], false, 'catmullrom', .35);
        const G = [new THREE.TubeGeometry(path, 140, .56, 20), new THREE.CylinderGeometry(.62, 1.28, 1.1, 40, 1, true).translate(x, y + 1.62, z), new THREE.TorusGeometry(1.24, .12, 10, 48).rotateX(Math.PI / 2).translate(x, y + 1.08, z), new THREE.CylinderGeometry(1.5, 1.5, .6, 32).rotateZ(Math.PI / 2).translate(3.6, y + 7, zS)];
        const T = new THREE.Vector3(), q = new THREE.Quaternion(), up = V(0, 0, 1); for (let i = 0; i <= 11; i++){ const u = .03 + .94 * i / 11; path.getPointAt(u, T); q.setFromUnitVectors(up, path.getTangentAt(u)); G.push(new THREE.TorusGeometry(.62, .13, 10, 32).applyQuaternion(q).translate(T.x, T.y, T.z)); }
        for (const u of [.30, .40]){ path.getPointAt(u, T); G.push(new THREE.CylinderGeometry(.13, .13, T.y - 16, 10).translate(T.x, (T.y + 16) / 2, T.z), new THREE.CylinderGeometry(.42, .5, .22, 20).translate(T.x, 16.1, T.z)); }      // (it rests on the belt's roof)
        pipe = far(new THREE.Mesh(weld(G), brass)); pipe.name = 'pipe'; group.add(pipe); } },
    update(S, t){ if (!drain) return; const x = S.tau(t) - S.at(drain[3]), first = t >= 0; uGo.value = first && x > -.02 ? x < 0 ? 0 : (21 * x + 7.2 * x * x) / 1.02 : -1; uLit.value = !first ? 0 : x > 0 ? Math.exp(-x / .75) : Math.max(0, 1 + x / .55) ** 2; },
    dispose(){ brass.dispose(); } };
}
