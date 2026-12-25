import { describe, expect, it } from 'vitest';
import { CROWD, CUES, planOf, buildRoom } from './helpers/room-contract.js';
import * as THREE from 'three';
import room from '../src/rooms/clocktower.js';
describe('x', () => { it('radii', () => { const r = buildRoom(room); const G = r.b.group; const W = []; G.traverse(o => { if (/^home:world \d/.test(o.name)) W.push(o); });
  for (const w of W){ w.position.set(0,0,0); w.rotation.set(0,0,0); w.updateMatrixWorld(true); const v = new THREE.Vector3(); w.traverse(o => { const P = o.geometry?.attributes.position; if (!P || o.name.startsWith('home:sky')) return; let m = 0; for (let i = 0; i < P.count; i++) m = Math.max(m, v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).length()); if (m > 8) console.log(w.name, o.name, m.toFixed(2)); }); } }); });
