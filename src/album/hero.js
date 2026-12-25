/* ============================================================
   THE MARBLE — the one ball that goes through the whole album. In every world it is a ball of the
   belt's own plan (the ball that strikes the lead's LAST note), lit gold. What this file adds is how it
   gets in and out, both solved, both a pure function of songTime:
     IN    it falls out of a brass port over the stage, lands on a sprung pad, and is thrown up so that
           the top of its arc IS its magnet on the gantry (it arrives there at rest)
     OUT   after its last note its magnet carries it home; the magnet lets go, and it drops through a
           round brass drain in the floor
   heroPlan is pure (test/album.test.js); makeHero draws it, in the belt's own frame.
   A loop reads: in, the song, out, in, … (a film shows one).
   ============================================================ */
import * as THREE from 'three';
import { ballAt } from '../juggle.js';
import { G } from '../engine.js';

const g = -G.y;
export const HERO = { UP: 1.12, FALL: 1.2, HOLD: .22, R_PORT: 1.05, GOLD: 0xffc04a, CORE: 0xffe2a0 };
const arc = (p, v, t) => ({ x: p.x + v.x * t, y: p.y + v.y * t - g * t * t / 2, z: p.z + v.z * t, vx: v.x, vy: v.y - g * t, vz: v.z });

/** V: the lead's plan · jt(t): the belt's own clock · floor: the floor's y in the belt's frame */
export function heroPlan(V, jt, P, floor){
  const last = V.segs.filter(s => s.a >= 0 || s.b >= 0).reduce((m, s) => (s.b >= 0 ? s.t1 : s.t0) >= m.t ? { t: s.b >= 0 ? s.t1 : s.t0, ball: s.ball } : m, { t: -1, ball: 0 });
  const b = last.ball, at = t => ballAt(V, b, jt(t));
  // IN: the last moment it is still at rest on its parked magnet, well before it is first needed
  let td = -.3;
  for (let t = -.3; t <= 1.5; t += .02){ const q = at(t); if (q.mode !== 'held' || Math.abs(q.vx) + Math.abs(q.vy) > .6) break; td = t; }
  const D = at(td), tb = td - HERO.UP, pad = { x: D.x * .93, y: D.y - g * HERO.UP ** 2 / 2, z: D.z + 1.6 };
  const v1 = { x: (D.x - pad.x) / HERO.UP, y: g * HERO.UP, z: (D.z - pad.z) / HERO.UP };
  const t0 = tb - HERO.FALL, port = { x: pad.x, y: pad.y + g * HERO.FALL ** 2 / 2, z: pad.z + 1.4 }, v0 = { x: 0, y: 0, z: -1.4 / HERO.FALL };
  // OUT: its last dock, a breath on the magnet, then the drop
  const docks = V.segs.filter(s => s.ball === b && s.kind === 'rise').map(s => s.t1), dock = Math.max(...docks, last.t), H = ballAt(V, b, dock + .001);
  const tr = dock + HERO.HOLD, T = Math.sqrt(2 * (H.y - floor) / g), drain = { x: H.x, y: floor, z: H.z + 2.6 }, v2 = { x: 0, y: 0, z: 2.6 / T };
  return { ball: b, P, t0, tb, td, last: last.t, dock, tr, te: tr + T, port, pad, drain, D, H, v0, v1, v2 };
}
/** the marble at songTime t → { x, y, z, vx, vy, vz } | null (the plan's own ball) | { gone: true } */
export function heroAt(h, t){
  let lap = t < h.t0 + h.P ? 0 : Math.floor((t - h.t0) / h.P);                                  // (each lap has its own clock, from t0 on)
  if (lap > 0 && t - (lap - 1) * h.P < h.te) lap--;                                            // …but the way out is finished first
  const u = t - lap * h.P;
  if (u < h.t0) return { gone: true };
  if (u < h.tb) return arc(h.port, h.v0, u - h.t0);
  if (u < h.td) return arc(h.pad, h.v1, u - h.tb);
  if (u < h.dock) return null;
  if (u < h.tr) return { ...h.H, vx: 0, vy: 0, vz: 0 };
  if (u < h.te) return arc(h.H, h.v2, u - h.tr);
  return { gone: true };
}

export function makeHero(V, vi, jt, P, floor, { envMap, glowTex }){
  const h = heroPlan(V, jt, P, floor), group = new THREE.Group(); group.name = 'album:hero';
  const brass = new THREE.MeshStandardMaterial({ color: 0xd9a24a, metalness: .95, roughness: .28, envMap, envMapIntensity: 1.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15110d, metalness: .6, roughness: .6, envMap });
  const lit = new THREE.MeshBasicMaterial({ color: HERO.GOLD, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false });
  const core = new THREE.MeshStandardMaterial({ color: HERO.CORE, emissive: HERO.GOLD, emissiveIntensity: 2.1, metalness: .4, roughness: .15, envMap });
  const halo = new THREE.SpriteMaterial({ map: glowTex, color: HERO.GOLD, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .34 });
  const geos = [], M = (geo, mat, p) => { geos.push(geo); const m = new THREE.Mesh(geo, mat); m.position.set(p.x, p.y, p.z); group.add(m); return m; };
  const r = V.r, flat = new THREE.Vector3();
  // the PORT (a ring it falls out of), the PAD (a sprung brass cup on a post), the DRAIN (a ring in the floor)
  M(new THREE.TorusGeometry(HERO.R_PORT, .13, 14, 48).rotateX(Math.PI / 2), brass, { x: h.port.x, y: h.port.y - .5, z: h.port.z });
  M(new THREE.CylinderGeometry(HERO.R_PORT * 1.12, HERO.R_PORT * .98, 1.5, 40, 1, true), brass, { x: h.port.x, y: h.port.y + .35, z: h.port.z }).material.side = THREE.DoubleSide;
  const portGlow = M(new THREE.CircleGeometry(HERO.R_PORT * .96, 40).rotateX(Math.PI / 2), lit, { x: h.port.x, y: h.port.y + .9, z: h.port.z });
  const padY = h.pad.y - r, cup = M(new THREE.CylinderGeometry(.62, .5, .16, 40), brass, { x: h.pad.x, y: padY - .08, z: h.pad.z });
  const postH = Math.max(.2, padY - .5 - floor); M(new THREE.CylinderGeometry(.1, .16, postH, 20), dark, { x: h.pad.x, y: floor + postH / 2, z: h.pad.z });
  const spring = M(new THREE.CylinderGeometry(.24, .24, .36, 24), brass, { x: h.pad.x, y: padY - .34, z: h.pad.z });
  M(new THREE.TorusGeometry(HERO.R_PORT, .14, 14, 56).rotateX(Math.PI / 2), brass, { x: h.drain.x, y: floor + .06, z: h.drain.z });
  M(new THREE.CircleGeometry(HERO.R_PORT, 48).rotateX(-Math.PI / 2), dark, { x: h.drain.x, y: floor + .045, z: h.drain.z });
  const glowMat = lit.clone(); const drainGlow = M(new THREE.RingGeometry(HERO.R_PORT * .55, HERO.R_PORT * .98, 48).rotateX(-Math.PI / 2), glowMat, { x: h.drain.x, y: floor + .055, z: h.drain.z });
  group.traverse(o => { if (o.isMesh){ o.castShadow = false; } });
  void portGlow; void drainGlow; void flat;
  let was = null;
  return { group, plan: h, vi, ball: h.ball, core, halo,
    at: t => heroAt(h, t),
    update(t, skip, onPad){
      const lap = t < h.t0 + P ? 0 : Math.floor((t - h.t0) / P), u = t - lap * P, since = u - h.tb;
      const press = since < 0 ? 0 : .3 * Math.exp(-9 * since) * Math.cos(26 * since);
      cup.position.y = padY - .08 - Math.max(-.05, press) * (since < 0 ? 0 : Math.min(1, since * 30)); spring.scale.y = 1 + (cup.position.y - padY + .08) / .36;
      lit.opacity = .12 + .75 * Math.exp(-Math.abs(u - h.t0) * 2.2);
      glowMat.opacity = .05 + (u > h.last ? .8 * Math.min(1, (u - h.last) / .8) : 0);
      if (was !== null && !skip && was < h.tb + lap * P && t >= h.tb + lap * P) onPad?.(h.pad);
      was = t;
    },
    dispose(){ for (const x of geos) x.dispose(); for (const m of [brass, dark, lit, glowMat, core, halo]) m.dispose(); } };
}
