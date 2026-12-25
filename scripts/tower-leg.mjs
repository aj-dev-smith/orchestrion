#!/usr/bin/env node
/* One ride of the tower in numbers, without a browser:  node scripts/tower-leg.mjs <leg> [step=.5]
   Its pieces (kind, from, to; a rail's length, brake, how fast it would arrive unbraked, how fast it does arrive), then the
   marble (place, speed), the eye, how far it is from the marble, the lens. */
const n = process.argv[2], step = +(process.argv[3] || .5), S = (await import(`../src/album/tower/leg-${n}.js`)).default.solve(), f = a => a.map(x => x.toFixed(1)).join(' ');
console.log('P', S.P); for (const q of S.path.pieces) console.log(q.kind, q.t0.toFixed(2), q.t1.toFixed(2), q.kind === 'rail' ? `L ${q.L.toFixed(1)} brake ${q.c?.toFixed(2)} unbraked ${q.free?.toFixed(2)} s, leaves at ${q.v1?.toFixed(1)}` : '');
for (let t = 0; t <= S.P + 1e-6; t += step){ const a = S.path.at(t), c = S.cam(t); console.log(t.toFixed(2), f(a.p), 'v', Math.hypot(...a.v).toFixed(1), a.kind, ' eye', f(c.eye), 'far', Math.hypot(...a.p.map((x, i) => x - c.eye[i])).toFixed(1), 'fov', c.fov.toFixed(0)); }
