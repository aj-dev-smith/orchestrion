/* A flock: white birds with two-part wings, each on its own closed-form way; it opens where the marble goes through. */
import * as THREE from 'three';
import { metal } from './kit.js';
import { rng } from './tower.js';
/** where(i, t, r) → { p: [x, y, z], v: [x, y, z] } (r: the bird's own four random numbers) */
export function makeBirds(n, where, { color = 0xf4f0e6, size = 1, seed = 5 } = {}){
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute([0, .05, .55, .09, 0, 0, 0, .07, -.1, 0, .05, .55, 0, .07, -.1, -.09, 0, 0, .09, 0, 0, 0, .02, -.62, 0, .07, -.1, 0, .07, -.1, 0, .02, -.62, -.09, 0, 0, 0, .05, .55, 0, -.07, 0, .09, 0, 0, 0, .05, .55, -.09, 0, 0, 0, -.07, 0, .09, 0, 0, 0, -.07, 0, 0, .02, -.62, -.09, 0, 0, 0, .02, -.62, 0, -.07, 0, 0, .02, -.45, .16, .01, -.85, -.16, .01, -.85], 3)); body.computeVertexNormals();
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .18, .62, .10, .24, 0, 0, -.20, .62, .10, .24, .60, .09, -.12, 0, 0, -.20, .62, .10, .24, 1.45, -.02, -.16, .60, .09, -.12], 3)); wing.computeVertexNormals();
  const m = metal({ color, metalness: 0, roughness: .7, grime: 0, back: .6, side: THREE.DoubleSide }), B = new THREE.InstancedMesh(body, m, n), W = new THREE.InstancedMesh(wing, m, n * 2), G = new THREE.Group(), R = rng(seed), r = Array.from({ length: n }, () => [R(), R(), R(), R()]); B.frustumCulled = W.frustumCulled = false; G.add(B, W);
  const M = new THREE.Matrix4(), w = new THREE.Matrix4(), z = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), s = new THREE.Matrix4();
  return { group: G, update(t){ for (let i = 0; i < n; i++){ const q = where(i, t, r[i]); z.set(...q.v).normalize(); x.set(0, 1, 0).cross(z).normalize(); y.crossVectors(z, x); const k = size * (.8 + .4 * r[i][3]); M.makeBasis(x, y, z).scale(new THREE.Vector3(k, k, k)).setPosition(...q.p); B.setMatrixAt(i, M); const f = Math.sin(t * (9 + 3 * r[i][0]) + r[i][1] * 6.28), gl = .5 + .5 * Math.sin(t * 1.1 + r[i][2] * 6.28), a = .15 + f * .75 * (.3 + .7 * gl); w.makeRotationZ(a); W.setMatrixAt(i * 2, s.multiplyMatrices(M, w)); w.makeScale(-1, 1, 1).multiply(new THREE.Matrix4().makeRotationZ(a)); W.setMatrixAt(i * 2 + 1, s.multiplyMatrices(M, w)); } B.instanceMatrix.needsUpdate = W.instanceMatrix.needsUpdate = true; } };
}
