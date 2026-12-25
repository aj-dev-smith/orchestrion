/* ============================================================
   YOUR CAMERAS — the film's shot list, placed by hand on the song.
   Pure: no THREE, no DOM. A film is a list sorted by beat; an entry
   is one of
     { beat, move: 'cut' | 'glide', eye: [x,y,z], aim: [x,y,z], fov }
         a CAMERA: 'cut' = the picture switches to it on its beat;
         'glide' = the camera travels to it from the camera before it
         and arrives exactly on its beat
     { beat, shot }
         a HAND-OVER: from this beat the rig's own shot plays ('auto' =
         the automatic director, 'ride', 'stage', a belt role, a station)
   Each entry holds until the next. Before the first one the director
   plays. Time is the only state: filmAt() is a pure function of the beat,
   so a scrub, a loop and a frame-by-frame render all see the same picture.
   Beats are the song's own (0 = the first note; negative = the roll-in),
   so a film survives a tempo change.
   Persisted per song (localStorage) and carried in share links as
   song.film (compact: encodeFilm; sanitized on the way in — untrusted).
   ============================================================ */
export const FOV = { MIN: 15, MAX: 100, BASE: 55 };
export const MAX_CAMS = 400;
const BOUND = 1000, EPS = 1e-6, SAME = 1e-3;
const KEY_RE = /^[a-z][a-z0-9_-]{0,31}$/i;
const r3 = v => Math.round(v * 1000) / 1000 + 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const vec = (a, i = 0) => [0, 1, 2].map(k => r3(clamp(a[i + k], -BOUND, BOUND)));

/** one entry, object or compact → clean, or null */
function clean(e){
  if (!e || typeof e !== 'object') return null;
  let o = e;
  if (Array.isArray(e)) o = e.length === 2 ? { beat: e[0], shot: e[1] }
    : { beat: e[0], move: e[1] === 'g' ? 'glide' : 'cut', eye: e.slice(2, 5), aim: e.slice(5, 8), fov: e[8] };
  if (!Number.isFinite(o.beat) || Math.abs(o.beat) > 1e5) return null;
  const beat = r3(o.beat);
  if (o.shot !== undefined) return typeof o.shot === 'string' && KEY_RE.test(o.shot) ? { beat, shot: o.shot } : null;
  const ok = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
  if (!ok(o.eye) || !ok(o.aim)) return null;
  const eye = vec(o.eye), aim = vec(o.aim);
  if (Math.hypot(eye[0] - aim[0], eye[1] - aim[1], eye[2] - aim[2]) < .01) return null;   // (looks nowhere)
  return { beat, move: o.move === 'glide' ? 'glide' : 'cut', eye, aim, fov: r3(clamp(Number.isFinite(o.fov) ? o.fov : FOV.BASE, FOV.MIN, FOV.MAX)) };
}
/** untrusted → a clean film: sorted, one entry per beat (the later one wins) */
export function sanitizeFilm(list){
  if (!Array.isArray(list)) return [];
  let out = [];
  for (const e of list.slice(0, MAX_CAMS)){ const c = clean(e); if (c) out = put(out, c); }
  return out;
}
const put = (cams, c) => [...cams.filter(o => Math.abs(o.beat - c.beat) > SAME), c].sort((a, b) => a.beat - b.beat);
export const encodeFilm = cams => sanitizeFilm(cams).map(c => c.shot ? [c.beat, c.shot]
  : [c.beat, c.move === 'glide' ? 'g' : 'c', ...c.eye, ...c.aim, c.fov]);

/** add (or replace what stands on that beat) → { cams, i } */
export function addCam(cams, entry){
  const c = clean(entry);
  if (!c || (cams.length >= MAX_CAMS && !cams.some(o => Math.abs(o.beat - c.beat) <= SAME))) return { cams, i: -1 };
  const out = put(cams, c);
  return { cams: out, i: out.indexOf(c) };
}
/** retime entry i; a beat another entry holds is refused (nothing is ever eaten by a drag) */
export function moveCam(cams, i, beat){
  const b = r3(beat);
  if (!cams[i] || !Number.isFinite(b) || cams.some((o, k) => k !== i && Math.abs(o.beat - b) <= SAME)) return { cams, i };
  const c = { ...cams[i], beat: b }, out = [...cams.filter((_, k) => k !== i), c].sort((x, y) => x.beat - y.beat);
  return { cams: out, i: out.indexOf(c) };
}
export const patchCam = (cams, i, patch) => { const c = cams[i] && clean({ ...cams[i], ...patch, beat: cams[i].beat }); return c ? cams.map((o, k) => k === i ? c : o) : cams; };
export const removeCam = (cams, i) => cams.filter((_, k) => k !== i);

/** the beat a drop lands on: the nearest whole beat, or the loop's very start b0 (rounded DOWN, so the
    opening frame is already covered); never past the loop's end b1 */
export function snapBeat(b, b0, b1, free = false){
  const lo = Math.floor(b0 * 1000) / 1000, r = free ? r3(b) : Math.round(b);
  if (r <= b0 || b - b0 < (free ? 0 : .5)) return lo;
  return r >= b1 ? Math.max(lo, Math.ceil(b1 - 1)) : r;
}

const flat = c => [...c.eye, ...c.aim, c.fov];
/** does the camera travel into entry i (a glide needs a camera, not a hand-over, before it) */
export const glidesInto = (cams, i) => i > 0 && !!cams[i] && !cams[i].shot && cams[i].move === 'glide' && !cams[i - 1].shot;
/* the travel's velocity as it passes entry i: 0 where a move starts or ends (it eases), and through a chain
   of glides a monotone one (harmonic mean of the two slopes): no stop at each camera, no overshoot past it */
function tangent(cams, i, k, carry){
  const from = glidesInto(cams, i), to = glidesInto(cams, i + 1);
  if (carry && from !== to && i > 0 && i < cams.length - 1){   // CARRY: a move that starts or ends on a cut is already under way there
    const j = to ? i : i - 1; return .75 * (flat(cams[j + 1])[k] - flat(cams[j])[k]) / (cams[j + 1].beat - cams[j].beat); }
  if (!from || !to) return 0;
  const h0 = cams[i].beat - cams[i - 1].beat, h1 = cams[i + 1].beat - cams[i].beat;
  const p = flat(cams[i])[k], d0 = (p - flat(cams[i - 1])[k]) / h0, d1 = (flat(cams[i + 1])[k] - p) / h1;
  if (d0 * d1 <= 0) return 0;
  const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0;
  return (w0 + w1) / (w0 / d0 + w1 / d1);
}
/** THE FILM at `beat`: { i, shot } | { i, eye, aim, fov } | null (before the first entry: the director) */
export function filmAt(cams, beat, carry = false){
  let i = -1;
  while (i + 1 < cams.length && cams[i + 1].beat <= beat + EPS) i++;
  if (i < 0) return null;
  const a = cams[i];
  if (a.shot) return { i, shot: a.shot };
  if (!glidesInto(cams, i + 1)) return { i, eye: a.eye, aim: a.aim, fov: a.fov };
  const b = cams[i + 1], h = b.beat - a.beat, s = clamp((beat - a.beat) / h, 0, 1), s2 = s * s, s3 = s2 * s;
  const A = flat(a), B = flat(b);
  const v = A.map((p, k) => (2 * s3 - 3 * s2 + 1) * p + (s3 - 2 * s2 + s) * h * tangent(cams, i, k, carry)
    + (3 * s2 - 2 * s3) * B[k] + (s3 - s2) * h * tangent(cams, i + 1, k, carry));
  return { i, eye: v.slice(0, 3), aim: v.slice(3, 6), fov: v[6] };
}

/* ---- persistence (storage injected, like placement.js) ---- */
export const filmKey = id => `cascade:film:${id}`;
/** the user's film for a song, or null when they never touched it (an emptied film is [], and outranks
    the one a share link brought) */
export function loadFilm(storage, id){
  try { const raw = storage?.getItem(filmKey(id)); return raw ? sanitizeFilm(JSON.parse(raw)) : null; }
  catch (e){ return null; }
}
export function saveFilm(storage, id, cams){
  try { storage?.setItem(filmKey(id), JSON.stringify(encodeFilm(cams))); return true; } catch (e){ return false; }
}
