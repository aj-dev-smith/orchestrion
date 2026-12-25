import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { eventTimes, makeEdge, smooth } from '../clock.js';
import { bucketId, planLadder, bucketIds, allBucketIds } from '../sustain.js';
import { fitPart, makeHarp, laneAt, pairsOf, singEnv, bowlR, WALL, LO, HI, HOLD_MAX, PART_LIMITS } from './solve.js';
import { glassVoice } from './voice.js';

/* ============================================================
   GLASS HARP — a table of stemmed wine glasses, tuned by the water in them. Each has an arm that
   turns round it, carrying a glass barrel ringed with coils. The coils throw a steel marble so that
   it meets the rim at the very top of its flight, already moving along it; it rubs round for as long
   as the note lasts, drops off along the tangent, and the arm is there to catch it. Under each glass
   a magnet turns with the marble: its stir bar spins in the water. The math is solve.js.
   ============================================================ */
const COLOR = '#8fe9ff', AMBER = 0xffa040;
const TABLE = 1.15, PUCK = .1, TIER = .7, AIR = .06;
const TRAIL = 14, TRAIL_DT = .016;
const native = () => HOLD_MAX;

/** the furthest the arm's barrel ever gets from its glass's axis */
export const reachOf = Q => Q.rho + (Q.Ls + Q.rb) * Q.out + Q.rb + .05;
/** where the glasses stand: low → high, zigzag over two rows, every arm's whole sweep clear of the others */
export function layout(Qs){
  // rows just far enough apart that neighbours in one row set the pitch (a triangular packing: the narrowest table)
  const two = Qs.length > 5, s = [], row = (2 * Math.max(...Qs.map(reachOf)) + AIR) * Math.sqrt(3) / 4;
  Qs.forEach((Q, i) => {
    const reach = reachOf(Q), back = two && i % 2 === 0, z = two ? (back ? -row : row) : 0;
    let x = i ? s[i - 1].x + .3 : 0;
    for (const p of s){ const need = reach + p.reach + AIR, dz = z - p.z; if (Math.abs(dz) < need) x = Math.max(x, p.x + Math.sqrt(need * need - dz * dz)); }
    s.push({ x, z, back, reach });
  });
  const lo = Math.min(...s.map(p => p.x - p.reach)), hi = Math.max(...s.map(p => p.x + p.reach)), mid = (lo + hi) / 2;
  for (const p of s) p.x -= mid;
  return { spots: s, w: hi - lo, row: two ? row : 0 };
}

const hue = n => { const u = (n - LO) / (HI - LO); return new THREE.Color().setHSL(.64 - .24 * u, .95 - .1 * u, .56 + .08 * u); };
/* several geometries → one mesh */
const fuse = (geos, mat) => { const m = new THREE.Mesh(mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g)), mat); geos.forEach(g => g.dispose()); return m; };
const moving = m => { m.userData.noMerge = true; return m; };

/* thin clear glass: seen edge-on it is bright, face-on it is nearly nothing; the lip lights as it sings */
function glassMat(envMap, color, U){
  const m = new THREE.MeshStandardMaterial({ color: 0x1c2a33, metalness: .1, roughness: .05, envMap, envMapIntensity: 1.2, emissive: color, emissiveIntensity: 1,
    transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying float vHt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHt = position.y;');
    sh.fragmentShader = 'uniform float uSing, uY0, uY1; varying float vHt;\n' + sh.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float ndv = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), fr = ndv * ndv * ndv;
        float up = clamp((vHt - uY0) / (uY1 - uY0), 0.0, 1.0);
        float stem = 1.0 - smoothstep(uY0 - .06, uY0 + .02, vHt);
        diffuseColor.a = .04 + .5 * fr + .2 * stem * (1.0 - .6 * ndv);
        totalEmissiveRadiance *= (.03 + .12 * stem + .5 * fr + .32 * uSing * up * up * up * (.3 + fr));`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.a = clamp(gl_FragColor.a + .45 * dot(outgoingLight, vec3(.33)), 0.0, 1.0);`);
  };
  return m;
}
/* the water's skin. A singing glass shakes its water at four places round the wall (the mode's
   antinodes), which travel with the marble: fine rings stand there and die away toward the middle */
function skinMat(envMap, color, U){
  const m = new THREE.MeshStandardMaterial({ color: color.clone().multiplyScalar(.3), metalness: .2, roughness: .06, envMap, envMapIntensity: 1.5, emissive: color, emissiveIntensity: .3,
    transparent: true, opacity: .72, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform float uAmp, uPhi, uTime, uR, uDrop, uSince; varying float vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float q = length(position.xz) / uR, a = atan(-position.z, position.x) - uPhi;
      float lobe = .5 - .5 * cos(4.0 * a);
      float w = uAmp * (.2 + .8 * lobe) * q * q * sin(26.0 * q) * cos(uTime * 19.0);
      float rf = q - (1.0 - uSince * 1.5), ring = uDrop * exp(-70.0 * rf * rf - 2.5 * uSince) * cos(34.0 * rf);
      transformed.y += uR * (.075 * w + .08 * ring) * (1.0 - smoothstep(.93, 1.0, q)); vW = abs(w) + .8 * abs(ring);`);
    sh.fragmentShader = 'varying float vW;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance *= 1.0 + 5.0 * vW; diffuseColor.a = min(1.0, diffuseColor.a + .5 * vW);`);
  };
  return m;
}
/* the wet track: a bright streak on the lip behind the marble, as long as the way it has rubbed */
function trackMesh(R, tube, color){
  const U = { uPhi: { value: 0 }, uLen: { value: 0 }, uOp: { value: 0 }, uCol: { value: color.clone().lerp(new THREE.Color(0xffffff), .35) } };
  const m = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 8, 96).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uPhi, uLen, uOp; uniform vec3 uCol; varying vec2 vP;
      void main(){ float b = mod(uPhi - atan(-vP.y, vP.x), 6.2831853), k = exp(-.55 * b) * (1.0 - smoothstep(uLen - .25, uLen, b)); gl_FragColor = vec4(uCol * (1.8 * k * uOp), 1.0); }` }));
  return moving(m);
}

export default {
  key: 'glassharp',
  label: 'Glass Harp',
  wet: true,
  lookHeight: 1.9,
  camera: { dist: 11, up: 4.2 },
  color: COLOR,
  stage: { w: 14, d: 5 },
  PART_LIMITS,

  voice: id => glassVoice(id),
  voiceIds(part, ctx){
    const { events } = fitPart(part);
    if (!(ctx?.beat > 0 && ctx.P > 0)) return allBucketIds([...new Set(events.map(e => e[1]))], native);
    const pairs = pairsOf(makeHarp(eventTimes(events, { rollT: ctx.rollT ?? 2.6, beat: ctx.beat }), ctx.P));
    return bucketIds(pairs, native, planLadder(pairs, native));
  },

  make({ envMap, glowTex }){
    let lanes = [], start = -Infinity, ladder = [], pts = null;

    function build(part, { rollT, beat, P, start: s0 = -Infinity }){
      const group = new THREE.Group();
      lanes = []; pts = null; start = s0;
      const { events, warnings } = fitPart(part);
      const harp = makeHarp(eventTimes(events, { rollT, beat }), P), pairs = pairsOf(harp);
      ladder = planLadder(pairs, native);
      if (harp.thinned) warnings.push(`thinned ${harp.thinned} repeat${harp.thinned > 1 ? 's' : ''} too fast for one glass`);
      for (const w of warnings) console.warn(`[glassharp] ${w}`);
      if (!harp.lanes.length) return group;

      const std = o => new THREE.MeshStandardMaterial({ envMap, ...o });
      const lacquer = std({ color: 0x14121c, metalness: .35, roughness: .16, envMapIntensity: .8 });
      const brass = std({ color: 0xc99a55, metalness: 1, roughness: .22 });
      const chrome = std({ color: 0xd8dde8, metalness: 1, roughness: .14, envMapIntensity: 1.2 });
      const dark = std({ color: 0x232733, metalness: .7, roughness: .4 });
      const pill = std({ color: 0xf4f7fb, metalness: 0, roughness: .3, emissive: 0xffffff, emissiveIntensity: .25 });
      const add = (geo, mat, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

      // ---- the table: black lacquer with a brass line, a raised step for the back row, turned legs ----
      const { spots, w, row } = layout(harp.lanes.map(l => l.Q));
      const deep = Math.max(...spots.map(p => p.reach)) + row + .12, W = w / 2 + .15;
      const slab = (x0, x1, z0, z1, y0, y1, r) => { const s = new THREE.Shape();
        s.moveTo(x0 + r, z0); s.lineTo(x1 - r, z0); s.absarc(x1 - r, z0 + r, r, -Math.PI / 2, 0); s.lineTo(x1, z1 - r); s.absarc(x1 - r, z1 - r, r, 0, Math.PI / 2);
        s.lineTo(x0 + r, z1); s.absarc(x0 + r, z1 - r, r, Math.PI / 2, Math.PI); s.lineTo(x0, z0 + r); s.absarc(x0 + r, z0 + r, r, Math.PI, 1.5 * Math.PI);
        return new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 14 }).rotateX(Math.PI / 2).translate(0, y1, 0); };
      add(slab(-W, W, -deep, deep, TABLE - .16, TABLE, .5), lacquer, 0, 0, 0);
      add(slab(-W - .025, W + .025, -deep - .025, deep + .025, TABLE - .1, TABLE - .06, .52), brass, 0, 0, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]){
        const x = sx * (W - .55), z = sz * (deep - .55);
        add(new THREE.LatheGeometry([[.001, 0], [.07, 0], [.055, .12], [.09, .7], [.13, .78], [.08, .84], [.12, .9], [.12, TABLE - .16]].map(p => new THREE.Vector2(...p)), 20), lacquer, x, 0, z);
        add(new THREE.CylinderGeometry(.075, .06, .1, 18), brass, x, .05, z);
      }

      pts = { pos: new Float32Array(harp.lanes.length * TRAIL * 3), col: new Float32Array(harp.lanes.length * TRAIL * 3) };
      harp.lanes.forEach(({ note, Q, lane }, i) => {
        const p = spots[i], { R, rb } = Q, color = hue(Q.n), top = TABLE + (p.back ? TIER : 0);
        if (p.back){                                     // its own drum-shaped step: the arms in front turn clear of it
          add(new THREE.CylinderGeometry(Q.rho * .92, Q.rho * .98, TIER, 48), lacquer, p.x, TABLE + TIER / 2, p.z);
          add(new THREE.TorusGeometry(Q.rho * .92, .016, 8, 60).rotateX(Math.PI / 2), brass, p.x, TABLE + TIER, p.z);
        }
        const g = new THREE.Group(); g.position.set(p.x, top + PUCK, p.z); group.add(g);
        // the plate under the foot: its ring lights as the magnet inside turns; the arm's rail round it
        const e0 = 1.7 * rb, rodR = Q.rho - e0 - .03;
        add(new THREE.CylinderGeometry(R * .92, R * .98, PUCK, 40), dark, 0, -PUCK / 2, 0, g);
        const plateM = std({ color: 0x08131a, emissive: color, emissiveIntensity: .1 });
        add(new THREE.TorusGeometry(R * .92, .014, 8, 56).rotateX(Math.PI / 2), plateM, 0, -.004, 0, g);
        add(new THREE.TorusGeometry(rodR, .022, 8, 64).rotateX(Math.PI / 2), brass, 0, -PUCK + .022, 0, g);

        // the glass: foot, stem, bowl and rounded lip turned in one piece
        const inner = q => Math.max(.001, R * (bowlR(q) - WALL)), prof = [];
        for (const [a, b] of [[.8, .004], [.81, .02], [.78, .035], [.4, .07], [.12, .16], [.055, .35], [.045, .8], [.055, 1.2], [.13, 1.36], [.24, 1.405]]) prof.push([a * R, b * R]);
        for (let q = .03; q < .97; q += .035) prof.push([R * bowlR(q), Q.yBowl + q * Q.H]);
        for (let k = 0; k <= 6; k++){ const a = Math.PI * k / 6; prof.push([R + Q.lip * Math.cos(a), Q.yLip + Q.lip * Math.sin(a)]); }
        for (let q = .95; q > .05; q -= .05) prof.push([inner(q), Q.yBowl + q * Q.H]);
        prof.push([.001, Q.yBowl + .05 * Q.H]);
        const U = { uSing: { value: 0 }, uY0: { value: Q.yBowl }, uY1: { value: Q.yLip } };
        const glass = add(new THREE.LatheGeometry(prof.map(a => new THREE.Vector2(...a)), 56), glassMat(envMap, color, U), 0, 0, 0, g); glass.renderOrder = 4;
        const lipM = std({ color: 0xeaf8ff, metalness: .3, roughness: .08, emissive: color, emissiveIntensity: .1 });
        add(new THREE.TorusGeometry(R, Q.lip * .8, 8, 72).rotateX(Math.PI / 2), lipM, 0, Q.yLip, 0, g);

        // the water, at the level the pitch needs, and the stir bar in it
        const yW = Q.yBowl + Q.level * Q.H, body = [[.001, Q.yBowl + .055 * Q.H]];
        for (let k = 0; k <= 14; k++){ const q = .055 + (Q.level - .055) * k / 14; body.push([inner(q) * .995, Q.yBowl + q * Q.H]); }
        const bodyM = std({ color: color.clone().multiplyScalar(.35), metalness: .1, roughness: .12, envMapIntensity: .35, emissive: color, emissiveIntensity: .16, transparent: true, opacity: .5, depthWrite: false });
        add(new THREE.LatheGeometry(body.map(a => new THREE.Vector2(...a)), 48), bodyM, 0, 0, 0, g).renderOrder = 1;
        const rW = inner(Q.level) * .99, WU = { uAmp: { value: 0 }, uPhi: { value: 0 }, uTime: { value: 0 }, uR: { value: rW }, uDrop: { value: 0 }, uSince: { value: 9 } };
        add(new THREE.RingGeometry(0, rW, 60, 18).rotateX(-Math.PI / 2), skinMat(envMap, color, WU), 0, yW, 0, g).renderOrder = 2;
        const bar = moving(add(new THREE.CapsuleGeometry(.05 * R, .52 * R, 6, 14).rotateZ(Math.PI / 2), pill, 0, Q.yBowl + .17 * Q.H, 0, g));

        // the arm: a truck on the rail, a post, and the barrel hung in a hinge at its mouth
        const arm = new THREE.Group(); g.add(arm);
        arm.add(moving(fuse([new THREE.BoxGeometry(.09, .07, .16).translate(rodR, -PUCK + .07, 0),
          new THREE.CylinderGeometry(.016, .02, Q.yM + PUCK - .08, 10).translate(rodR, (Q.yM - PUCK + .08) / 2, 0),
          new THREE.SphereGeometry(.03, 14, 10).translate(rodR, Q.yM, 0), new THREE.CylinderGeometry(.013, .013, .05, 8).rotateZ(Math.PI / 2).translate(rodR + .03, Q.yM, 0)], chrome)));
        const hinge = new THREE.Group(); hinge.position.set(Q.rho, Q.yM, 0); arm.add(hinge);
        const gun = new THREE.Group(); gun.rotation.z = Math.asin(Q.out); hinge.add(gun);
        const tube = rb + .016, len = Q.Ls + rb + .02;
        const c = Math.cos(gun.rotation.z), s = Math.sin(gun.rotation.z), bx = -(tube + .01) * c, by = -(tube + .01) * s, dx = bx + e0, L = Math.hypot(dx, by);
        hinge.add(moving(fuse([new THREE.CylinderGeometry(.012, .012, L, 8).rotateZ(Math.PI / 2 + Math.atan2(by, dx)).translate((bx - e0) / 2, by / 2, 0)], chrome)));
        gun.add(moving(fuse([new THREE.TorusGeometry(tube + .008, .012, 8, 28).rotateX(Math.PI / 2), new THREE.CylinderGeometry(tube, tube * .7, .05, 24).translate(0, -len - .02, 0),
          ...[0, 1, 2].map(k => new THREE.CylinderGeometry(.007, .007, len, 6).translate((tube + .008) * Math.cos(k * 2.0944 + .5), -len / 2, (tube + .008) * Math.sin(k * 2.0944 + .5)))], chrome)));
        const coilM = std({ color: 0x3a1a08, metalness: .4, roughness: .4, emissive: AMBER, emissiveIntensity: .1 });
        gun.add(moving(fuse([.3, .55, .8].map(q => new THREE.TorusGeometry(tube + .012, .017, 8, 28).rotateX(Math.PI / 2).translate(0, -len * q, 0)), coilM)));

        const ballM = std({ color: 0xe8f2f8, metalness: 1, roughness: .07, envMapIntensity: 1.4, emissive: color, emissiveIntensity: .1 });
        const ball = moving(add(new THREE.SphereGeometry(rb, 26, 18), ballM, 0, 0, 0, g));
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        halo.scale.setScalar(rb * 7); g.add(halo);
        const track = trackMesh(R, Q.lip * 1.5, color); track.position.y = Q.yLip; track.renderOrder = 5; g.add(track);
        lanes.push({ note, Q, lane, g, color, hex: color.getHex(), arm, hinge, bar, ball, ballM, halo, coilM, plateM, lipM, bodyM, U, WU, track, edge: makeEdge(.25) });
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pts.pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(pts.col, 3));
      pts.mesh = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex, size: .34, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      pts.mesh.frustumCulled = false; group.add(pts.mesh);
      return group;
    }

    function update(songTime, P, dt, { started, skipStrikes, onStrike }){
      if (!lanes.length) return;
      const t = started ? songTime : start;
      lanes.forEach((ln, i) => {
        const { Q, lane, g } = ln, o = laneAt(lane, t, start), n = o.note, v = n ? n.v : 0;
        const sing = n ? singEnv(o.since, n.d) * (.35 + .65 * v) : 0, touch = n ? v * Math.exp(-o.since * 7) : 0, on = o.phase === 'orbit';
        ln.arm.rotation.y = o.arm; ln.hinge.rotation.x = o.tilt; ln.bar.rotation.y = o.bar;
        ln.ball.position.set(o.x, o.y, o.z); ln.halo.position.copy(ln.ball.position);
        ln.ballM.emissiveIntensity = .08 + (on ? .35 : 0) + .9 * touch;
        ln.halo.material.opacity = (o.depth ? .08 : .3) + (on ? .2 * v : 0) + .25 * touch;
        ln.coilM.emissiveIntensity = .12 + 2.6 * o.coil; ln.plateM.emissiveIntensity = .1 + 1.3 * o.spin;
        ln.lipM.emissiveIntensity = .08 + .5 * sing + .5 * touch; ln.bodyM.emissiveIntensity = .16 + .4 * sing;
        ln.U.uSing.value = sing + touch;
        ln.WU.uAmp.value = sing; ln.WU.uPhi.value = o.phi; ln.WU.uTime.value = t; ln.WU.uDrop.value = v; ln.WU.uSince.value = Math.min(9, o.since);
        const T = ln.track.material.uniforms, fade = n ? smooth(n.d + .45, n.d, o.since) : 0;
        ln.track.visible = fade > .001; T.uPhi.value = n ? Q.phiOn + Q.omega * (n.rel + Math.min(o.since, n.d)) : 0; T.uLen.value = Math.min(6.28, o.turned); T.uOp.value = fade * (.5 + .5 * v);
        for (let j = 0; j < TRAIL; j++){                  // the marble's own past, while it is out of the barrel
          const k = 3 * (i * TRAIL + j), tj = t - (j + 1) * TRAIL_DT, b = started && tj > start && o.phase !== 'rest' ? laneAt(lane, tj, start) : null;
          const f = b && !b.depth ? .42 * (1 - (j + 1) / (TRAIL + 1)) ** 1.5 : 0;
          if (f){ pts.pos[k] = g.position.x + b.x; pts.pos[k + 1] = g.position.y + b.y; pts.pos[k + 2] = g.position.z + b.z; }
          pts.col[k] = ln.color.r * f; pts.col[k + 1] = ln.color.g * f; pts.col[k + 2] = ln.color.b * f;
        }
        if (started && n && ln.edge.check(o.abs, o.since, skipStrikes)){
          const a = Q.phiOn + Q.omega * n.rel;
          onStrike?.({ note: bucketId(ln.note, n.d, HOLD_MAX, ladder), vel: v, pos: new THREE.Vector3(g.position.x + Q.R * Math.cos(a), g.position.y + Q.yLip, g.position.z - Q.R * Math.sin(a)),
            color: ln.hex, dur: n.d, shake: 0, sparks: Math.round(1 + 2 * v), light: .45 + .4 * v });
        }
      });
      pts.mesh.geometry.attributes.position.needsUpdate = true; pts.mesh.geometry.attributes.color.needsUpdate = true;
    }
    return { build, update };
  },

  // Franz Gruber, "Stille Nacht" (1818, public domain): the first line and the last. One beat = an eighth
  demo: {
    bpm: 138, beats: 48,
    part: [
      [0, 'G4', .85, 1.4], [1.5, 'A4', .7, .7], [2, 'G4', .75, .9], [3, 'E4', .8, 2.8], [0, 'C4', .55, 5.6], [3, 'C5', .4, 2.6],
      [6, 'G4', .85, 1.4], [7.5, 'A4', .7, .7], [8, 'G4', .75, .9], [9, 'E4', .8, 2.8], [6, 'C4', .5, 5.4], [6, 'G3', .5, 5.4],
      [12, 'D5', .95, 1.5], [14, 'D5', .75, .9], [15, 'B4', .85, 2.7], [12, 'F4', .5, 5.4], [12, 'G3', .55, 5.6],
      [18, 'C5', .9, 1.5], [20, 'C5', .7, .9], [21, 'G4', .85, 2.7], [18, 'E4', .5, 5.2], [18, 'C4', .55, 5.6],
      [24, 'D5', .9, 1.5], [26, 'D5', .8, .9], [27, 'F5', 1, 1.4], [28.5, 'D5', .8, .7], [29, 'B4', .75, .9], [24, 'G3', .6, 5.6], [24, 'G4', .45, 5.2],
      [30, 'C5', .9, 2.8], [33, 'E5', .95, 2.8], [30, 'C4', .55, 5.4], [30, 'E4', .45, 5.4],
      [36, 'C5', .8, 1.4], [37.5, 'G4', .7, .7], [38, 'E4', .7, .9], [39, 'G4', .8, 1.4], [40.5, 'F4', .7, .7], [41, 'D4', .7, .9], [36, 'G3', .55, 5.4],
      [42, 'C4', .85, 6], [42, 'E4', .5, 5.8], [42.5, 'G4', .5, 5.4], [43, 'C5', .55, 5], [43.5, 'E5', .5, 4.4],
    ],
  },
};
