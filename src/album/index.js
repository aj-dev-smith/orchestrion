/* ============================================================
   THE ALBUM: one enormous machine, one marble, a world per song.
   ORDER is the running order; a track is src/album/tracks/<key>.js (a song like any other + `album`),
   its world is src/rooms/<room>.js. docs/ALBUM.md is the plan. Tracks not written yet are skipped.
   ============================================================ */
export const ORDER = ['wind-the-key', 'arabesque', 'bumblebee', 'little-fugue', 'maple-leaf',
                      'aquarium', 'furnace', 'clair-de-lune', 'jupiter', 'home'];
export const ALBUM_TITLE = 'One Marble';
const mods = import.meta.glob('./tracks/*.js', { eager: true });
const byKey = Object.fromEntries(Object.entries(mods).map(([p, m]) => [p.replace(/^.*\/|\.js$/g, ''), m.default]).filter(([, s]) => s));
export const ALBUM = Object.fromEntries(ORDER.filter(k => byKey[k]).map(k => [k, byKey[k]]));
