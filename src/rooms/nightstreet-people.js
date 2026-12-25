import { canvasTex } from './common.js';
/* THE PAPER PEOPLE: 8 × 3 cells, black on clear. A window is two thirds as wide as it is high, so every cell is drawn in a space
   170 × 256 and stretched: on the wall they have their own proportions again.
     row 0 (top)  one couple, evening dress of 1899, in the eight poses of a cakewalk: a pose every half beat, the kick on the off-beat
     row 1        neighbours: a pianist's back, a reader, a woman with a fan, a cornet player, a cat and a plant, a man shaving, a child, a dressmaker
     row 2        who rides the last train */
export const PEOPLE = { COLS: 8, ROWS: 3, KICK: [1, 5] };
const W = 170, H = 256, FLOOR = 250;
/* angles in degrees from straight down, + forward (to the right) */
const go = (x, y, a, l) => { const r = a * Math.PI / 180; return [x + Math.sin(r) * l, y + Math.cos(r) * l]; };
/* thighs and shins of both, near and far leg; arm: where the hands are (offsets from the shoulder) */
const POSES = [
  { m: { x: 52, lean: -9, legs: [[74, -18], [-6, -12]], out: [-34, -34] }, f: { x: 112, lean: -7, sway: -8, foot: 14, up: 0 }, hold: 'arm' },                                   // promenade: his knee high, both leaning back
  { m: { x: 52, lean: -19, legs: [[84, 66], [-10, -14]], out: [-30, -52], hat: 1 }, f: { x: 112, lean: -17, sway: -20, foot: 40, up: 34 }, hold: 'arm' },                       // THE KICK: hat in the air
  { m: { x: 52, lean: 3, legs: [[26, 16], [-22, -34]], out: [-32, 6] }, f: { x: 112, lean: 4, sway: 10, foot: 6, up: 0 }, hold: 'arm' },                                         // and down
  { m: { x: 44, lean: 6, legs: [[12, 4], [-14, -18]], out: null }, f: { x: 122, lean: -6, sway: 14, foot: -8, up: 0, back: 1 }, hold: 'both' },                                  // face to face, both hands
  { m: { x: 46, lean: 4, legs: [[8, 2], [-16, -12]], out: [-22, 24] }, f: { x: 114, lean: 0, sway: 0, foot: 0, up: 0, flare: 1 }, hold: 'twirl' },                                 // she turns under his hand
  { m: { x: 46, lean: -12, legs: [[-12, -20], [78, 60]], out: [-32, -40] }, f: { x: 116, lean: 12, sway: 22, foot: -44, up: 30, back: 1 }, hold: 'high' },                       // the other leg, face to face
  { m: { x: 62, lean: 20, legs: [[34, 4], [-26, -40]], out: null }, f: { x: 108, lean: 46, sway: -26, foot: 30, up: 8 }, hold: 'dip' },                                          // the dip
  { m: { x: 44, lean: 40, legs: [[4, 0], [-4, -8]], out: [-26, 34], hat: 2 }, f: { x: 124, lean: -4, sway: 4, foot: 0, up: 0, low: 14, back: 1 }, hold: 'none' },                 // and thank you: the bow
];
export function peopleAtlas(){
  const S = 384; return canvasTex(S * 8, S * 3, x => {
    x.strokeStyle = x.fillStyle = '#000'; x.lineCap = x.lineJoin = 'round'; x.shadowColor = '#000'; x.shadowBlur = 3;
    const line = (w, ...p) => { x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
    const blob = (cx, cy, rx, ry = rx, a = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, 7); x.fill(); };
    const shape = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) x.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); x.closePath(); x.fill(); };
    const poly = (...p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.fill(); };
    /* a limb that tapers: a knee is thinner than a thigh, a wrist than an elbow */
    const limb = (a, wa, b, wb) => { const d = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, c = Math.cos(d), s = Math.sin(d); poly(a[0] + c * wa, a[1] + s * wa, b[0] + c * wb, b[1] + s * wb, b[0] - c * wb, b[1] - s * wb, a[0] - c * wa, a[1] - s * wa); blob(a[0], a[1], wa); blob(b[0], b[1], wb); };
    const cell = (i, r, f) => { x.save(); x.beginPath(); x.rect(i * S, r * S, S, S); x.clip(); x.translate(i * S, r * S); x.scale(S / W, S / H); f(i); x.restore(); };
    const bend = (a, b, k) => [(a[0] + b[0]) / 2 + (b[1] - a[1]) * k, (a[1] + b[1]) / 2 - (b[0] - a[0]) * k];                         // an elbow
    const arm = (sh, hand, k, sleeve = 6) => { const e = bend(sh, hand, k); limb(sh, sleeve, e, 4.4); limb(e, 4.4, hand, 2.8); blob(hand[0], hand[1], 3.6, 4.2); };
    const topHat = (hx, hy, a) => { x.save(); x.translate(hx, hy); x.rotate(a); x.fillRect(-13.5, -2, 27, 3.4); shape(-8.6, 0, -8, -10, -9.6, -21, 0, -23.5, 9.6, -21, 8, -10, 8.6, 0); x.restore(); };
    // ---- HE: tail coat, trousers, pumps, a top hat
    const man = q => { const L = 45, foot = l => { const k = go(0, 0, l[0], L), f = go(k[0], k[1], l[1], L); return [k, f]; }, legs = q.legs.map(foot), hy = FLOOR - 4 - Math.max(...legs.map(l => l[1][1])), hip = [q.x, hy], sh = go(hip[0], hip[1], 180 + q.lean * -1, 58), a = q.lean * Math.PI / 180, R = (u, v) => [sh[0] + u * Math.cos(a) - v * Math.sin(a), sh[1] + u * Math.sin(a) + v * Math.cos(a)];
      q.legs.forEach((l, i) => { const [k, f] = legs[i], K = [hip[0] + k[0], hy + k[1]], F = [hip[0] + f[0], hy + f[1]], up = l[1] > 40 ? -1.15 : l[1] < -26 ? .75 : 0; limb([hip[0] + (i ? -3 : 3), hy], 9.5, K, 7); limb(K, 7, F, 5.2); x.save(); x.translate(F[0], F[1]); x.rotate(up); shape(-5, -3, -7, 4, -5, 5, 8, 5.6, 17, 4.6, 13, -1, 4, -4); x.restore(); });
      // the coat: chest, a nipped waist, two tails that swing out behind him
      const wa = [hip[0], hy - 12], P = [...R(-17, 0), ...R(-19, 12), ...R(-14, 26), wa[0] - 11, wa[1], hip[0] - 13, hy + 6, hip[0] - 16 - q.lean * .5, hy + 26, hip[0] - 24 - q.lean * .9, hy + 47, hip[0] - 17 - q.lean * .7, hy + 48, hip[0] - 12 - q.lean * .6, hy + 45, hip[0] - 4, hy + 22, hip[0] + 6, hy + 5, wa[0] + 12, wa[1], ...R(17, 22), ...R(21, 9), ...R(15, 0), ...R(7, -6), ...R(0, -6), ...R(-8, -6), ...R(-17, 0)]; shape(...P);
      const nk = R(1, -6), hd = R(3, -20); limb(R(0, 0), 7, nk, 5); blob(hd[0], hd[1], 9.4, 11.6, a); shape(hd[0] + 8, hd[1] - 2, hd[0] + 13, hd[1] + 2, hd[0] + 8, hd[1] + 5, hd[0] + 4, hd[1] + 1, hd[0] + 8, hd[1] - 2); x.fillRect(hd[0] + 5, hd[1] + 3, 7, 2.4);     // (a nose, a moustache)
      if (!q.hat) topHat(hd[0] - 1, hd[1] - 8.5, a - .10); return { sh: R(0, 5), back: R(-13, 6), chest: R(13, 6), hd, a, hip, hy }; };
    // ---- SHE: leg-of-mutton sleeves, a sash, a bell of a skirt over a small bustle, a wide hat with a plume. back: she faces him
    const lady = q => { const s = q.back ? -1 : 1, hy = 150 + (q.low || 0), hip = [q.x, hy], sh = go(hip[0], hip[1], 180 - q.lean, 44), a = q.lean * Math.PI / 180, R = (u, v) => [sh[0] + s * u * Math.cos(a) - v * Math.sin(a), sh[1] + s * u * Math.sin(a) + v * Math.cos(a)], w = q.flare ? 47 : 37, hem = FLOOR - 1, S0 = q.sway;
      if (q.foot) { const F = [hip[0] + q.foot * 1.0, hem - q.up], K = [hip[0] + q.foot * .60, hem - q.up * .8 - 34], T = [hip[0] + q.foot * .1, hy + 34]; limb(T, 10, K, 7); limb(K, 7, F, 4.4); x.save(); x.translate(F[0], F[1]); x.scale(Math.sign(q.foot), 1); x.rotate(q.up > 20 ? -.95 : 0); shape(-4, -8, -6, 2, -4, 3, 8, 3.6, 15, 2, 8, -2, 4, -8); x.restore(); }
      const lift = q.up * .55, d = Math.sign(q.foot || 1), hl = hem - (d < 0 ? lift : 0), hr = hem - (d > 0 ? lift : 0);
      shape(hip[0] - 9, hy - 8, hip[0] - 13 - (s > 0 ? 9 : 0), hy + 4, hip[0] - 19 - (s > 0 ? 5 : 0) + S0 * .2, hy + 24, hip[0] - w * .74 + S0 * .5, hy + 62, hip[0] - w + S0, hl - 3, hip[0] - w * .5 + S0, hem + 5, hip[0] + S0, hem + 1, hip[0] + w * .5 + S0, hem + 5, hip[0] + w + S0, hr - 3, hip[0] + w * .74 + S0 * .5, hy + 62, hip[0] + 19 + (s < 0 ? 5 : 0) + S0 * .2, hy + 24, hip[0] + 13 + (s < 0 ? 9 : 0), hy + 4, hip[0] + 9, hy - 8);
      shape(...R(-10, 0), ...R(-13, 10), ...R(-10, 22), hip[0] - 8, hy - 16, hip[0] - 8.5, hy - 4, hip[0], hy, hip[0] + 8.5, hy - 4, hip[0] + 8, hy - 16, ...R(14, 18), ...R(15, 9), ...R(9, 0), ...R(0, -5), ...R(-10, 0));
      const hd = R(3, -17); limb(R(0, 0), 5, R(1.5, -8), 4); blob(hd[0], hd[1], 8.4, 10.4, a); const bun = R(-7, -22); blob(bun[0], bun[1], 6.6, 6); const nose = R(12, -15); blob(nose[0], nose[1], 2, 1.7);
      const top = R(1, -27); x.save(); x.translate(top[0], top[1]); x.rotate(a); x.scale(s, 1); x.rotate(-.13); shape(-22, 2, -10, -4, 2, -3.5, 16, -4, 23, 3, 12, 4.4, 0, 3.4, -12, 5, -22, 2); shape(-10, 0, -11, -9, -3, -11, 8, -12, 10, 0); shape(-6, -7, -10, -24, -24, -27, -38, -27, -39, -14, -31, -21, -22, -17, -13, -12, -6, -7); x.restore();     // (brim, crown, an ostrich plume)
      return { sh: R(2, 5), back: R(-8, 6), front: R(10, 6), hd, s, hip }; };
    const puff = p => blob(p[0], p[1] + 3, 9.6, 8.6);                                                       // (the sleeve's balloon)
    for (let i = 0; i < 8; i++) cell(i, 0, () => { x.translate(85, FLOOR); x.scale(.90, .90); x.translate(-83, -FLOOR); const p = POSES[i], m = man(p.m), f = lady(p.f); puff(f.back); puff(f.front);
      if (p.hold === 'arm'){ const h = [(m.chest[0] + f.back[0]) / 2 + 2, Math.max(m.chest[1], f.back[1]) + 16]; arm(m.chest, h, .34, 7); arm(f.back, [h[0] - 2, h[1] + 1], -.40); const g = [f.front[0] + 24, f.front[1] + (i === 1 ? -26 : i === 2 ? 20 : -6)]; arm(f.front, g, i === 1 ? .22 : .32); if (i !== 1) shape(g[0], g[1], g[0] + 2, g[1] - 14, g[0] + 13, g[1] - 13, g[0] + 18, g[1] - 4, g[0], g[1]); }       // (a fan)
      if (p.hold === 'both'){ const h = [(m.sh[0] + f.sh[0]) / 2, m.sh[1] + 2]; arm(m.chest, [h[0], h[1] - 9], .16, 7); arm(f.front, [h[0] + 1, h[1] - 9], -.16); arm(m.sh, [h[0], h[1] + 22], .10, 7); arm(f.sh, [h[0] + 1, h[1] + 22], -.10); }
      if (p.hold === 'twirl'){ const h = [f.hd[0] - 3, f.hd[1] - 50]; arm(m.chest, h, -.10, 7); arm(f.back, [h[0] + 1, h[1] + 2], .10); arm(f.front, [f.front[0] + 22, f.front[1] + 24], .28); }
      if (p.hold === 'high'){ const h = [(m.sh[0] + f.sh[0]) / 2, Math.min(m.sh[1], f.sh[1]) - 34]; arm(m.chest, h, -.12, 7); arm(f.front, [h[0] + 1, h[1] + 2], .12); arm(f.back, [f.back[0] + 26, f.back[1] - 14], .2); }
      if (p.hold === 'dip'){ arm(m.chest, [f.back[0] - 3, f.back[1] + 14], .26, 7); arm(m.sh, [f.hip[0] - 4, f.hip[1] - 12], .30, 7); arm(f.front, [f.front[0] + 26, f.front[1] + 26], .2); }
      if (p.hold === 'none'){ arm(f.front, [f.hip[0] - 30, f.hip[1] + 22], .2); arm(f.back, [f.hip[0] + 32, f.hip[1] + 20], -.2); }
      if (p.m.out){ const h = [m.back[0] + p.m.out[0], m.back[1] + p.m.out[1]]; arm(m.back, h, p.m.out[1] < 0 ? -.30 : .24, 7); if (p.m.hat) topHat(h[0] - 2, h[1] + (p.m.hat === 1 ? -3 : 8), p.m.hat === 1 ? -.5 : 2.6); else { line(2.4, h[0] + 5, h[1] - 25, h[0] - 6, h[1] + 52); blob(h[0] + 5, h[1] - 26, 3.4); } }       // (his hat in his hand, or the cane)
      // the shirt front: a sliver of light between the lapels
      x.save(); x.globalCompositeOperation = 'destination-out'; x.shadowBlur = 0; const c = Math.cos(m.a), s = Math.sin(m.a), Q = (u, v) => [m.sh[0] + u * c - v * s, m.sh[1] + u * s + v * c]; poly(...Q(4, -8), ...Q(10, -7), ...Q(8.5, 13)); x.restore(); });
    // ---- the neighbours
    const neck = (cx, y) => limb([cx, y], 5, [cx, y + 22], 7);
    cell(0, 1, () => { neck(102, 118); poly(0, 120, 46, 116, 46, 256, 0, 256); x.fillRect(38, 158, 34, 7); poly(4, 118, 6, 96, 40, 92, 44, 116); shape(72, 214, 68, 176, 82, 150, 92, 132, 108, 132, 128, 140, 130, 176, 130, 200, 124, 214); blob(102, 112, 12.5, 15); shape(90, 104, 96, 92, 106, 95, 118, 98, 114, 116, 122, 128, 112, 126); limb([92, 146], 8, [70, 170], 5); limb([70, 170], 5, [58, 156], 3.4); x.fillRect(74, 212, 56, 7); line(5, 82, 218, 78, 256); line(5, 122, 218, 126, 256); line(2.4, 24, 92, 24, 66); poly(12, 66, 36, 66, 31, 48, 17, 48); });
    cell(1, 1, () => { neck(82, 118); shape(32, 256, 26, 170, 46, 146, 58, 132, 80, 132, 104, 132, 114, 148, 134, 172, 130, 256); blob(82, 112, 13, 16); shape(68, 104, 74, 92, 86, 94, 98, 98, 95, 108); poly(56, 168, 86, 160, 116, 168, 118, 200, 86, 192, 56, 200); shape(112, 256, 140, 180, 128, 90, 150, 80, 158, 120, 160, 200, 158, 256); });
    cell(2, 1, () => { neck(81, 112); shape(46, 256, 44, 190, 58, 164, 50, 136, 68, 128, 84, 122, 100, 130, 108, 144, 98, 164, 116, 196, 116, 256); blob(82, 108, 11, 14); blob(80, 96, 14, 10); blob(80, 84, 8, 7); limb([62, 138], 8, [38, 158], 5); limb([38, 158], 5, [44, 128], 3); x.beginPath(); x.moveTo(44, 132); x.arc(44, 132, 32, -2.8, -.7); x.closePath(); x.fill(); });
    cell(3, 1, () => { neck(81, 114); shape(52, 256, 50, 180, 60, 150, 70, 132, 88, 132, 108, 134, 112, 160, 118, 200, 114, 256); blob(80, 108, 12, 15); limb([66, 144], 8, [44, 150], 5); limb([44, 150], 5, [44, 118], 3.4); limb([102, 142], 8, [66, 152], 5); limb([66, 152], 5, [52, 122], 3.4); line(5, 68, 116, 22, 120); shape(26, 120, 14, 118, 6, 100, 6, 120, 6, 140, 14, 124, 26, 122); x.lineWidth = 4.5; x.beginPath(); x.ellipse(46, 126, 12, 7, 0, 0, 7); x.stroke(); });
    cell(4, 1, () => { x.fillRect(0, 238, 170, 18); shape(38, 240, 28, 196, 52, 178, 74, 170, 82, 198, 88, 226, 82, 240); blob(50, 164, 14, 13); shape(38, 158, 36, 142, 41, 142, 48, 148, 50, 153); shape(53, 152, 58, 142, 62, 142, 65, 152, 64, 162); line(6, 80, 234, 108, 232, 112, 212, 102, 198); poly(116, 238, 112, 206, 146, 206, 142, 238); for (const [a, b, c, d] of [[128, 150, 128, 104], [118, 160, 100, 128], [138, 160, 158, 126], [122, 150, 112, 106], [134, 150, 148, 108]]) shape(129, 206, (129 + c) / 2 - 8, b, c, d, (129 + c) / 2 + 9, b + 4, 129, 206), void a; });
    cell(5, 1, () => { neck(81, 118); shape(50, 256, 48, 176, 62, 146, 72, 134, 88, 134, 106, 136, 112, 160, 120, 196, 114, 256); blob(82, 112, 12.5, 15.5); limb([102, 144], 8, [122, 156], 5); limb([122, 156], 5, [97, 122], 3.4); line(3.4, 98, 122, 90, 114); limb([64, 146], 8, [46, 176], 5); x.lineWidth = 5; x.beginPath(); x.ellipse(28, 116, 13, 20, 0, 0, 7); x.stroke(); line(4, 28, 138, 28, 256); });
    cell(6, 1, () => { neck(83, 166); x.fillRect(0, 232, 170, 24); shape(62, 236, 60, 200, 72, 186, 82, 178, 94, 186, 104, 200, 102, 236); blob(83, 162, 15, 16); shape(66, 160, 64, 142, 82, 142, 102, 142, 100, 162, 92, 152, 66, 160); limb([68, 196], 6, [54, 178], 4); limb([54, 178], 4, [56, 150], 3); limb([98, 196], 6, [114, 214], 4); });
    cell(7, 1, () => { neck(108, 120); line(4, 42, 256, 42, 204); shape(20, 214, 30, 170, 28, 150, 22, 124, 42, 120, 62, 124, 56, 150, 54, 170, 64, 214); blob(42, 112, 4, 5); shape(88, 256, 86, 190, 100, 162, 92, 138, 108, 132, 124, 134, 124, 160, 140, 196, 136, 256); blob(108, 114, 11, 14); blob(114, 102, 11, 9); limb([98, 142], 7, [78, 158], 4.6); limb([78, 158], 4.6, [60, 144], 3); });
    // ---- the last train: waist up behind the sill (some asleep, some standing at a strap)
    const seat = (cx, f = 1, h = 0) => { shape(cx - 27, 256, cx - 30, 196 - h, cx - 14, 186 - h, cx, 178 - h, cx + 14, 186 - h, cx + 30, 196 - h, cx + 27, 256); limb([cx, 188 - h], 7, [cx + 2 * f, 170 - h], 6); blob(cx + 3 * f, 156 - h, 13, 16); };
    const bowler = (cx, y) => { x.fillRect(cx - 18, y - 2, 36, 4.5); shape(cx - 12, y, cx - 13, y - 17, cx, y - 18, cx + 13, y - 17, cx + 12, y); };
    cell(0, 2, () => { seat(58); bowler(60, 146); seat(122, -1, 8); blob(118, 134, 17, 9); shape(98, 138, 118, 128, 142, 136, 120, 146, 98, 138); blob(128, 122, 8, 6); });
    cell(1, 2, () => { seat(74); bowler(76, 146); poly(30, 178, 74, 170, 122, 178, 122, 226, 74, 218, 30, 226); });
    cell(2, 2, () => { neck(85, 106); shape(50, 256, 48, 170, 66, 130, 84, 118, 102, 128, 118, 170, 116, 256); blob(85, 102, 12.5, 15.5); topHat(84, 92, -.06); limb([68, 134], 8, [54, 104], 5); limb([54, 104], 5, [60, 62], 3.4); line(3, 60, 60, 60, 0); });
    cell(3, 2, () => { seat(48, 1, 4); shape(26, 150, 44, 132, 74, 142, 60, 152, 26, 150); shape(40, 140, 34, 118, 20, 112, 40, 110, 50, 136); });
    cell(4, 2, () => { poly(20, 256, 20, 200, 60, 196, 64, 256); seat(112, -1, 2); bowler(108, 142); });
    cell(5, 2, () => { seat(56, 1, 2); blob(56, 140, 16, 12); seat(118, 1, -30); blob(121, 178, 15, 9); });                  // (a mother, a child)
    cell(6, 2, () => { seat(100, -1, 0); x.save(); x.translate(97, 146); x.rotate(-.5); x.fillRect(-18, -2, 36, 4.5); shape(-12, 0, -13, -17, 0, -18, 13, -17, 12, 0); x.restore(); limb([84, 200], 7, [70, 172], 4.6); });      // (asleep on his hand)
    cell(7, 2, () => { neck(94, 120); shape(66, 256, 62, 180, 78, 142, 94, 132, 110, 142, 126, 180, 122, 256); blob(94, 116, 12, 15); shape(68, 110, 94, 94, 122, 108, 96, 118, 68, 110); blob(100, 100, 10, 7); limb([110, 146], 7, [128, 110], 4.6); limb([128, 110], 4.6, [124, 62], 3); line(3, 124, 60, 124, 0); });
  }, { mips: true });
}
