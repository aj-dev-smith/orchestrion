/* ============================================================
   FILM — place your own cameras on the song (the UI over cameras.js).
   A strip along the bottom: the director's own cuts underneath, your
   cameras on top, the playhead over both. Fly anywhere, press C, and the
   view is pinned to that beat. Data only: the rig plays it back
   (camera.js 'film' mode) and nothing here touches a solve.

   host:
     time() → { beat, b0, b1, bar }   the playhead + the loop in beats (b0 < 0: the roll-in)
     seek(beat)  playing()  setPlaying(on)  ready()   (ready: the belt's plan is in — a seek may pass 0)
     pose() → { eye, aim, fov }       the live camera
     fly(pose)                        hand the free camera to the user, standing there
     mode(m?)                         get / set the rig's mode
     lens(fov | null)                 the free camera's lens
     shots() → [{ key, label }]       what a hand-over may name
     cuts() → [{ beat, key, color }]  the director's edit
     changed()                        the film changed (buttons, share link)
     enter()                          close the other tools
     canvas                           the picture (grabbing it flies)
   ============================================================ */
import { sanitizeFilm, encodeFilm, addCam, moveCam, patchCam, removeCam, snapBeat, filmAt, glidesInto, loadFilm, saveFilm, FOV } from './cameras.js';

const store = (() => { try { return window.localStorage; } catch (e){ return null; } })();
const el = (tag, cls, txt, title) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; if (title) e.title = title; return e; };

export function makeFilm({ host }){
  let cams = [], id = null, sel = -1, on = false, undo = [], drawn = '', lastDirty = null;

  /* ---- the pill + the strip ---- */
  injectStyles();
  const pill = el('button', 'ed-pill', 'FILM', 'place your own cameras on the song');
  (document.querySelector('.ed-row') || document.getElementById('hud')).appendChild(pill);
  const bar = el('div', 'fm-bar'); bar.hidden = true;
  const tools = el('div', 'fm-tools'), strip = el('div', 'fm-strip'), under = el('div', 'fm-under'), over = el('div', 'fm-over'), head = el('div', 'fm-head');
  const btn = (txt, title, fn, cls = '') => { const b = el('button', cls, txt, title); b.addEventListener('click', () => { fn(); b.blur(); }); return b; };   // (blur: Space stays STOP / START)
  const addB = btn('+ CAMERA', 'pin this view to this beat (C)', drop, 'main');
  const handSel = el('select', '', '', 'from this beat, let the director or a machine’s own shot take over'); handSel.setAttribute('aria-label', 'hand over to');
  const moveB = btn('CUT', 'how this camera arrives: a cut on its beat, or a glide from the camera before it', () => edit(patchCam(cams, sel, { move: cams[sel].move === 'glide' ? 'cut' : 'glide' }), sel));
  const lensL = el('label', 'fm-lens', 'LENS'), lens = el('input'); Object.assign(lens, { type: 'range', min: 20, max: 90, step: 1 }); lensL.append(lens);
  const setB = btn('UPDATE', 'save the view you flew to into this camera', () => { edit(patchCam(cams, sel, host.pose()), sel); host.fly(cams[sel]); }, 'main');
  const delB = btn('DELETE', 'remove it (⌫)', del);
  const undoB = btn('↶', 'undo (⌘Z)', undoOne);
  const watchB = btn('WATCH', 'see your film; press again to fly', () => watch(host.mode() !== 'film'));
  const doneB = btn('DONE', 'close', () => toggle(false), 'main');
  const info = el('span', 'fm-info');
  tools.append(addB, handSel, info, moveB, lensL, setB, delB, undoB, watchB, doneB);
  strip.append(under, over, head); bar.append(tools, strip); document.body.appendChild(bar);
  pill.addEventListener('click', () => toggle());

  const frac = b => { const t = host.time(); return Math.max(0, Math.min(1, (b - t.b0) / (t.b1 - t.b0))); };
  const pct = b => `${(frac(b) * 100).toFixed(3)}%`;
  const beatAt = x => { const r = strip.getBoundingClientRect(), t = host.time(); return t.b0 + Math.max(0, Math.min(1, (x - r.left) / r.width)) * (t.b1 - t.b0); };
  const nameOf = k => k === 'auto' ? 'DIRECTOR' : k.toUpperCase();
  const at = b => { const { bar: n } = host.time(); return b < 0 ? 'intro' : `bar ${Math.floor(b / n) + 1}, beat ${+((b % n) + 1).toFixed(2)}`; };

  /* ---- edits (each one an undo step, saved at once) ---- */
  function edit(next, i = -1, step = true){
    if (next === cams) return;
    if (step){ undo.push(cams); if (undo.length > 60) undo.shift(); }
    cams = next; sel = i; saveFilm(store, id, cams); host.changed(); render();
  }
  function undoOne(){
    if (!undo.length) return;
    cams = undo.pop(); sel = -1; saveFilm(store, id, cams); host.changed(); render();
  }
  const here = () => { const t = host.time(); return snapBeat(t.beat, t.b0, t.b1); };
  function drop(){ const r = addCam(cams, { beat: here(), move: 'cut', ...host.pose() }); if (r.i < 0) return; edit(r.cams, r.i); if (host.mode() === 'free') host.fly(cams[sel]); }   // (fly: the view stops coasting — what you see is what was pinned)
  function del(){ if (sel >= 0) edit(removeCam(cams, sel)); }
  function select(i){
    sel = i; const c = cams[i];
    host.setPlaying(false); host.seek(c.beat);
    if (c.shot) host.mode('film'); else host.fly(c);
    render();
  }
  function watch(v){ if (v){ host.lens(null); sel = -1; host.mode('film'); } else host.fly(host.pose()); render(); }

  handSel.addEventListener('change', () => { const shot = handSel.value; handSel.value = ''; handSel.blur(); if (!shot) return;
    const r = addCam(cams, { beat: here(), shot }); if (r.i >= 0) edit(r.cams, r.i); });
  lens.addEventListener('input', () => { if (host.mode() !== 'free') host.fly(host.pose()); host.lens(+lens.value); });
  lens.addEventListener('change', () => lens.blur());

  /* ---- the strip: drag a camera to retime it, drag anywhere else to scrub ---- */
  let drag = null;
  strip.addEventListener('pointerdown', e => {
    if (e.button) return;
    e.preventDefault(); strip.setPointerCapture(e.pointerId);
    const m = e.target.closest('.fm-cam');
    drag = m ? { i: +m.dataset.i, x: e.clientX, from: cams, moved: false } : { scrub: true };
    if (drag.scrub) host.seek(beatAt(e.clientX));
  });
  strip.addEventListener('pointermove', e => {
    if (!drag) return;
    if (drag.scrub){ host.seek(beatAt(e.clientX)); return; }
    if (!drag.moved && Math.abs(e.clientX - drag.x) < 5) return;
    drag.moved = true;
    const t = host.time(), r = moveCam(cams, drag.i, snapBeat(beatAt(e.clientX), t.b0, t.b1, e.shiftKey));
    if (r.cams !== cams){ cams = r.cams; drag.i = sel = r.i; render(); }
  });
  const drop1 = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.scrub) return;
    if (!d.moved) return select(d.i);
    if (cams !== d.from){ const next = cams; cams = d.from; edit(next, d.i); }
  };
  strip.addEventListener('pointerup', drop1); strip.addEventListener('pointercancel', drop1);

  addEventListener('keydown', e => {
    if (!on || /^(input|textarea|select)$/i.test(e.target?.tagName || '')) return;
    const k = e.key.toLowerCase(), cmd = e.metaKey || e.ctrlKey;
    if (cmd && k === 'z' && !e.shiftKey) undoOne();
    else if (cmd || e.altKey) return;
    else if (k === 'c' && !e.repeat) drop();
    else if ((k === 'backspace' || k === 'delete') && sel >= 0) del();
    else if (k === 'escape') toggle(false);
    else return;
    e.preventDefault();
  });

  /* grab the picture (a drag, a scroll, a fly key) and it is yours: from whatever was playing to the free
     camera, standing in the same place (capture: before the orbit controls see the press) */
  const grab = () => { if (on && host.mode() !== 'free'){ host.fly(host.pose()); render(); } };
  for (const ev of ['pointerdown', 'wheel']) addEventListener(ev, e => { if (e.target === host.canvas) grab(); }, { capture: true, passive: true });
  addEventListener('keydown', e => { if (/^([wasdqe]|arrow(up|down|left|right))$/i.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey
    && !/^(input|textarea|select)$/i.test(e.target?.tagName || '')) grab(); }, { capture: true });

  /* ---- drawing ---- */
  function render(){
    pill.classList.toggle('on', on); pill.classList.toggle('custom', cams.length > 0);
    if (!on) return;
    const t = host.time(), c = cams[sel];
    under.replaceChildren(...host.cuts().map((k, i, a) => {
      const d = el('i', '', nameOf(k.key), `the director: ${nameOf(k.key)}`), end = a[i + 1]?.beat ?? t.b1;
      d.style.left = pct(k.beat); d.style.width = `${(frac(end) - frac(k.beat)) * 100}%`; d.style.setProperty('--c', k.color || '#5a6178'); return d; }));
    over.replaceChildren(...cams.map((k, i) => {
      const end = cams[i + 1]?.beat ?? t.b1, d = el('div', 'fm-span' + (k.shot ? ' hand' : '') + (glidesInto(cams, i + 1) ? ' glide' : '') + (i === sel ? ' sel' : ''));
      d.style.left = pct(k.beat); d.style.width = `${(frac(end) - frac(k.beat)) * 100}%`;
      const m = el('button', 'fm-cam', k.shot ? nameOf(k.shot) : String(i + 1), `${k.shot ? nameOf(k.shot) : `camera ${i + 1}`} · ${at(k.beat)} · drag to retime`);
      m.dataset.i = i; m.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); e.stopPropagation(); select(i); } });
      d.appendChild(m); return d; }));
    handSel.replaceChildren(new Option('HAND OVER TO…', ''), ...host.shots().map(s => new Option(s.label, s.key)));
    const pose = !!c && !c.shot;
    moveB.hidden = setB.hidden = !pose; delB.hidden = !c; undoB.disabled = !undo.length;
    if (pose){ const g = c.move === 'glide', can = glidesInto(cams, sel); moveB.textContent = g ? 'GLIDE' : 'CUT'; moveB.classList.toggle('on', g);
      moveB.disabled = !g && !glidesInto(patchCam(cams, sel, { move: 'glide' }), sel); if (g && !can) moveB.textContent = 'CUT'; }
    info.textContent = c ? `${c.shot ? nameOf(c.shot) : `camera ${sel + 1}`} · ${at(c.beat)}`
      : cams.length ? 'click a camera to change it' : 'fly to a view (drag, WASD, Q/E), then press C';
    drawn = `${t.b0}|${t.b1}`; lastDirty = null;
  }
  /* once a frame: the playhead, WATCH, the lens and whether the selected camera's view was changed */
  function update(){
    if (!on) return;
    const t = host.time();
    if (`${t.b0}|${t.b1}` !== drawn) render();
    head.style.left = pct(t.beat);
    const m = host.mode(), p = host.pose();
    watchB.classList.toggle('on', m === 'film'); watchB.textContent = m === 'film' ? 'WATCHING' : 'WATCH';
    if (document.activeElement !== lens) lens.value = Math.round(p.fov);
    const c = cams[sel]; if (!c || c.shot) return;
    const dir = q => { const v = q.aim.map((a, i) => a - q.eye[i]), L = Math.hypot(...v) || 1; return v.map(a => a / L); }, a = dir(c), b = dir(p);
    const dirty = m === 'free' && (Math.hypot(...c.eye.map((v, i) => v - p.eye[i])) > .03 || Math.hypot(...a.map((v, i) => v - b[i])) > .003 || Math.abs(c.fov - p.fov) > .3);
    if (dirty !== lastDirty){ lastDirty = dirty; setB.disabled = !dirty; }
  }
  function toggle(v = !on){
    if (v === on) return;
    on = v; bar.hidden = !on; document.body.classList.toggle('film-editing', on);
    if (on){ host.enter(); if (cams.length) host.mode('film'); else host.fly(host.pose()); }
    else { host.lens(null); sel = -1; host.mode(cams.length ? 'film' : 'auto'); }
    render();
  }

  return {
    /** a song was built: its film (the user's own, else the one it came with). → is it a new song */
    load(songId, shipped){
      const fresh = songId !== id;
      if (fresh){ id = songId; undo = []; sel = -1; cams = loadFilm(store, id) ?? sanitizeFilm(shipped); }
      return fresh;
    },
    at: beat => filmAt(cams, beat),
    /** put the film in the song a share link carries */
    shareable(S){ const { film, ...rest } = S; return cams.length ? { ...rest, film: encodeFilm(cams) } : rest; },
    get count(){ return cams.length; }, get on(){ return on; }, get cams(){ return cams; },
    /** was it placed or changed here (a share link's own film is not) */
    get custom(){ return !!id && !!loadFilm(store, id)?.length; },
    render, update, toggle,
  };
}

function injectStyles(){
  const css = el('style'); css.textContent = `
  .fm-bar[hidden],.fm-bar [hidden]{display:none!important}
  .fm-bar{position:fixed;left:50%;bottom:44px;transform:translateX(-50%);z-index:11;width:min(1100px,calc(100vw - 32px));background:rgba(7,6,14,.86);
    border:1px solid rgba(255,183,100,.4);border-radius:12px;padding:9px 12px 11px;color:var(--dim);font-size:10px;letter-spacing:.08em}
  .fm-tools{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px}
  .fm-tools button,.fm-tools select{background:rgba(7,6,14,.6);border:1px solid rgba(90,97,120,.45);color:var(--dim);font:inherit;letter-spacing:.14em;padding:5px 11px;border-radius:999px;cursor:pointer}
  .fm-tools select{max-width:150px}
  .fm-tools button:hover:not(:disabled),.fm-tools select:hover{color:var(--ink)}
  .fm-tools button:focus-visible,.fm-tools select:focus-visible{outline:none;border-color:var(--ink)}
  .fm-tools button.main,.fm-tools button.on{color:var(--amber);border-color:rgba(255,183,100,.55)}
  .fm-tools button:disabled{opacity:.35;cursor:default}
  .fm-info{flex:1 1 180px;color:var(--ink);opacity:.85;padding:0 6px}
  .fm-lens{display:inline-flex;align-items:center;gap:6px;letter-spacing:.14em}
  .fm-lens input{width:90px;accent-color:var(--amber)}
  .fm-strip{position:relative;height:52px;border-radius:7px;background:rgba(90,97,120,.12);overflow:hidden;touch-action:none;cursor:ew-resize;user-select:none;-webkit-user-select:none}
  .fm-under{position:absolute;left:0;right:0;bottom:0;height:16px}
  .fm-under i{position:absolute;top:0;bottom:0;overflow:hidden;white-space:nowrap;font-style:normal;font-size:8.5px;line-height:16px;padding-left:4px;letter-spacing:.06em;
    color:var(--c);opacity:.6;border-left:1px solid rgba(7,6,14,.9);background:color-mix(in srgb,var(--c) 16%,transparent)}
  .fm-over{position:absolute;left:0;right:0;top:0;height:34px}
  .fm-span{position:absolute;top:3px;bottom:3px;background:rgba(255,183,100,.2);border-radius:5px;pointer-events:none}
  .fm-span.glide{background:linear-gradient(90deg,rgba(255,183,100,.14),rgba(255,183,100,.55))}
  .fm-span.hand{background:rgba(127,227,200,.13)}
  .fm-cam{position:absolute;left:0;top:0;bottom:0;min-width:24px;padding:0 6px;border:none;border-radius:5px;background:var(--amber);color:#07060e;font:inherit;font-weight:600;
    letter-spacing:.04em;cursor:grab;pointer-events:auto;touch-action:none}
  .fm-span.hand .fm-cam{background:#7fe3c8}
  .fm-span.sel{z-index:2} .fm-span.sel .fm-cam{box-shadow:0 0 0 2px #fff inset}
  .fm-cam:focus-visible{outline:2px solid #fff;outline-offset:-2px}
  .fm-head{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:#fff;pointer-events:none;z-index:3;box-shadow:0 0 8px rgba(255,255,255,.7)}
  body.film-editing #cams{opacity:0;pointer-events:none}
  @media (max-width:560px){ .fm-info{flex-basis:100%;order:-1} .fm-tools button,.fm-tools select{padding:5px 9px;letter-spacing:.08em} }`;
  document.head.appendChild(css);
}
