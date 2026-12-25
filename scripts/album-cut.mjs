#!/usr/bin/env node
/* THE ALBUM's cutter: the worlds and the rides between them, joined through their doors into one unbroken film.
     node scripts/album-cut.mjs --films films --out album.mp4 [--from 1 --to 10] [--prologue 1] [--return 1]
          [--size 1920x1080] [--fps 30] [--crf 16] [--lufs -15] [--head 2.2] [--tail 1.2] [--trim clair-de-lune:-2.5,…] [--keep 1] [--dry 1]
   It reads   <films>/<key>.mp4      a world's film, from songTime −2.2 s to its end (keys: TRACKS below)
              <films>/leg<i>.mp4     the ride from world i to i + 1 (leg0: the prologue, leg10: the return)
              <films>/leg<i>-a.mp4   its matte: white where world i shows through the door it leaves by   (?mask=a)
              <films>/leg<i>-b.mp4   … where world i + 1 shows through the door it enters                  (?mask=b)
   A JOIN: the last `tail` seconds of world i play behind the ride's first door (then the picture sinks into the door's own
   light), and the first `head` seconds of world i + 1 play behind its last door, rising out of that light; the world's songTime 0 is the ride's
   last frame. Counted in FRAMES, so nothing slips. Each part is encoded once with the same settings and the parts are
   laid end to end without touching them again. The sound is one mix: every part at one loudness, the ride rising while
   the world rings out and sinking while the next begins, then the whole at --lufs under a −1.5 dB ceiling. */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';

export const TRACKS = [null, 'wind-the-key', 'arabesque', 'bumblebee', 'little-fugue', 'maple-leaf', 'aquarium', 'furnace', 'clair-de-lune', 'jupiter', 'home'];

/** what is laid after what. frames: { 'leg1': n, 'arabesque': n, … } → [{ kind, name, frames, start (frame in the film), … }] PURE */
export function planCut({ from = 1, to = 10, prologue = false, ret = false, frames, fps = 30, head = 2.2, tail = 1.2 }){
  const H = Math.round(head * fps), L = Math.round(tail * fps), out = []; let at = 0; const put = o => { out.push({ ...o, start: at }); at += o.frames; };
  const need = k => { if (!(frames[k] > 0)) throw new Error(`no film for ${k}`); return frames[k]; };
  const ride = (i, a, b) => { const n = need('leg' + i); if (n < H + L) throw new Error(`leg${i} is shorter than its two joins`); put({ kind: 'ride', name: 'leg' + i, leg: i, frames: n, a, b }); };
  if (prologue) ride(0, null, from);
  for (let i = from; i <= to; i++){
    const k = TRACKS[i], n = need(k), a = prologue || i > from ? H : 0, b = i < to || ret ? L : 0; if (n <= a + b + 1) throw new Error(`${k} is too short for its joins`);
    put({ kind: 'world', name: k, world: i, first: a, frames: n - a - b }); if (i < to) ride(i, i, i + 1); else if (ret) ride(i, i, null); }
  return { parts: out, frames: at, head: H, tail: L, fps };
}
/** where each part's sound starts (s) and how it comes and goes. PURE */
export function planSound(cut){ const { parts, fps, head, tail } = cut; return parts.map((q, i) => { const prev = parts[i - 1], next = parts[i + 1];
  return q.kind === 'world' ? { name: q.name, at: (q.start - q.first) / fps, dur: (q.first + q.frames + (next ? tail : 0)) / fps, in: prev ? .5 : 0, out: next ? Math.min(.8, tail / fps) : 0 } : { name: q.name, at: q.start / fps, dur: q.frames / fps, in: prev ? tail / fps * .8 : 0, out: next ? head / fps * .8 : 0 }; }); }

const run = (cmd, a) => { const r = spawnSync(cmd, cmd === 'ffmpeg' ? ['-nostdin', ...a] : a, { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error(`${cmd} failed: ${(r.stderr || '').split('\n').slice(-12).join('\n')}`); return r; };
function main(){
  const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1]; const yes = k => A[k] !== undefined && A[k] !== '0';
  const dir = A.films || 'films', out = A.out || 'album.mp4', from = +(A.from || 1), to = +(A.to || 10), f = k => path.join(dir, k + '.mp4');
  const probe = p => { if (!fs.existsSync(p)) throw new Error(`missing: ${p}`); const j = JSON.parse(run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,avg_frame_rate,duration:format=duration', '-of', 'json', p]).stdout), v = j.streams.find(s => s.codec_type === 'video'), [x, y] = v.avg_frame_rate.split('/').map(Number); return { w: v.width, h: v.height, fps: x / y, secs: +(v.duration || j.format.duration), sound: j.streams.some(s => s.codec_type === 'audio') }; };
  const names = []; if (yes('prologue')) names.push('leg0'); for (let i = from; i <= to; i++){ names.push(TRACKS[i]); if (i < to || yes('return')) names.push('leg' + i); }
  const info = Object.fromEntries(names.map(k => [k, probe(f(k))])), one = info[TRACKS[from]], fps = +(A.fps || Math.round(one.fps)), [W, H] = (A.size || `${one.w}x${one.h}`).split('x').map(Number);
  const cut = planCut({ from, to, prologue: yes('prologue'), ret: yes('return'), fps, head: +(A.head ?? 2.2), tail: +(A.tail ?? 1.2), frames: Object.fromEntries(names.map(k => [k, Math.round(info[k].secs * fps)])) }), snd = planSound(cut);
  for (const [i, q] of cut.parts.entries()) console.log(`${(q.start / fps).toFixed(2).padStart(8)} s  ${q.name.padEnd(14)} ${(q.frames / fps).toFixed(2)} s   sound from ${snd[i].at.toFixed(2)}`); console.log(`${(cut.frames / fps).toFixed(2).padStart(8)} s  end   (${W}x${H}, ${fps} fps)`); if (yes('dry')) return;
  const tmp = fs.mkdtempSync(path.join(A.tmp || os.tmpdir(), 'album-cut-')), fit = `fps=${fps},scale=${W}:${H}:flags=lanczos:force_original_aspect_ratio=decrease,pad=${W}:${H}:-1:-1:black,setsar=1`;
  const enc = ['-an', '-c:v', 'libx264', '-preset', A.preset || 'medium', '-crf', String(A.crf || 16), '-pix_fmt', 'yuv420p', '-g', String(fps * 2), '-video_track_timescale', '90000', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
  const T = n => (n / fps).toFixed(6);
  try {
    // the pictures
    const list = []; cut.parts.forEach((q, i) => { const o = path.join(tmp, `v${String(i).padStart(2, '0')}.mp4`), n = q.frames; list.push(o);
      if (q.kind === 'world') run('ffmpeg', ['-y', '-v', 'error', '-i', f(q.name), '-vf', `${fit},tpad=stop_mode=clone:stop=4,trim=start_frame=${q.first}:end_frame=${q.first + n},setpts=PTS-STARTPTS`, '-frames:v', String(n), ...enc, o]);
      else { const ins = ['-i', f(q.name)], g = [`[0:v]${fit},tpad=stop_mode=clone:stop=4,format=gbrp[r0]`]; let k = 1, last = 'r0';
        const lay = (world, m, under, ramp) => { ins.push('-i', f(TRACKS[world]), '-i', f(`${q.name}-${m}`)); probe(f(`${q.name}-${m}`)); g.push(`[${k}:v]${fit},${under},format=gbrp[w${k}]`, `[${k + 1}:v]${fit},tpad=stop_mode=clone:stop=4,format=gbrp,lutrgb=r='clip((val-8)*255/239\\,0\\,255)':g='clip((val-8)*255/239\\,0\\,255)':b='clip((val-8)*255/239\\,0\\,255)',${ramp}[m${k}]`, `[${last}][w${k}][m${k}]maskedmerge[r${k}]`); last = 'r' + k; k += 2; };
        if (q.a) lay(q.a, 'a', `tpad=stop_mode=clone:stop=4,trim=start_frame=${Math.round(info[TRACKS[q.a]].secs * fps) - cut.tail}:end_frame=${Math.round(info[TRACKS[q.a]].secs * fps)},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop=${n}`, `fade=t=out:st=${T(cut.tail - .1 * fps)}:d=0.7`);
        if (q.b) lay(q.b, 'b', `trim=end_frame=${cut.head},setpts=PTS-STARTPTS,tpad=start_mode=clone:start=${n - cut.head}`, `fade=t=in:st=${T(n - cut.head - .45 * fps)}:d=0.9`);
        run('ffmpeg', ['-y', '-v', 'error', ...ins, '-filter_complex', g.join(';') + `;[${last}]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[o]`, '-map', '[o]', '-frames:v', String(n), ...enc, o]); }
      const got = +run('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', o]).stdout.trim().replace(/,$/, ''); if (got !== n) throw new Error(`${q.name}: ${got} frames made, ${n} planned`); console.log(`  ${q.name}: ${n} frames`); });
    fs.writeFileSync(path.join(tmp, 'list.txt'), list.map(p => `file '${p}'`).join('\n')); const vid = path.join(tmp, 'v.mp4'); run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-c', 'copy', vid]);
    // the sound: each part measured, evened, faded, laid where it belongs
    const loud = (p, extra = []) => { const e = run('ffmpeg', ['-hide_banner', '-nostats', ...extra, '-i', p, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr, s = e.slice(e.lastIndexOf('Summary:')); return { i: +/I:\s*(-?[\d.]+|-inf)/.exec(s)[1], peak: +(/Peak:\s*(-?[\d.]+)/.exec(s) || [0, 0])[1] }; };
    const trim = Object.fromEntries((A.trim || '').split(',').filter(Boolean).map(x => x.split(':')).map(([k, v]) => [k, +v]));   // (a quiet song stays quieter than its neighbours)
    const target = +(A.lufs ?? -15), secs = cut.frames / fps, ins = [], g = [], mixed = []; for (const q of snd){ if (!info[q.name].sound){ console.log(`  ${q.name}: no sound`); continue; } const l = loud(f(q.name)), up = Number.isFinite(l.i) ? Math.max(-24, Math.min(24, target - l.i + (trim[q.name] || 0))) : 0, k = mixed.length; ins.push('-i', f(q.name)); console.log(`  ${q.name}: ${l.i} LUFS, ${up >= 0 ? '+' : ''}${up.toFixed(1)} dB${Math.abs(up) === 24 ? '  (as far as it goes: is this film silent?)' : ''}`);
      let at = Math.max(0, q.at), skip = Math.max(0, -q.at); g.push(`[${k}:a]aresample=48000,aformat=channel_layouts=stereo:sample_fmts=fltp,atrim=start=${skip.toFixed(6)}:end=${q.dur.toFixed(6)},asetpts=PTS-STARTPTS,volume=${up.toFixed(2)}dB${q.in ? `,afade=t=in:d=${q.in.toFixed(3)}:curve=qsin` : ''}${q.out ? `,afade=t=out:st=${(q.dur - q.out).toFixed(6)}:d=${q.out.toFixed(3)}:curve=qsin` : ''},adelay=${Math.round(at * 48000)}S:all=1[a${k}]`); mixed.push(`[a${k}]`); }
    const wav = path.join(tmp, 'a.wav'), wav2 = path.join(tmp, 'b.wav'); if (!mixed.length) run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-t', String(secs), '-i', 'anullsrc=r=48000:cl=stereo', wav2]);
    else { run('ffmpeg', ['-y', '-v', 'error', ...ins, '-filter_complex', g.join(';') + `;${mixed.join('')}amix=inputs=${mixed.length}:normalize=0:duration=longest,apad=whole_dur=${secs.toFixed(6)},atrim=end=${secs.toFixed(6)}[o]`, '-map', '[o]', '-c:a', 'pcm_f32le', wav]);
    }
    const level = ceil => { let gain = target - loud(wav).i; if (!Number.isFinite(gain)){ fs.copyFileSync(wav, wav2); return; } for (let i = 0; i < 3; i++){ run('ffmpeg', ['-y', '-v', 'error', '-i', wav, '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=${10 ** (ceil / 20)}:attack=4:release=90:level=0:latency=1`, '-c:a', 'pcm_f32le', wav2]); const d = target - loud(wav2).i; if (Math.abs(d) < .15) break; gain += d; } };
    // the ceiling holds in the finished file: AAC and the peaks between samples add a little, so the limiter makes room for them
    let l, ceil = -1.5; for (let i = 0; i < 4; i++){ if (mixed.length) level(ceil); run('ffmpeg', ['-y', '-v', 'error', '-i', vid, '-i', wav2, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', secs.toFixed(6), '-movflags', '+faststart', out]); l = loud(out); if (!(l.peak > -1.4)) break; ceil -= l.peak + 1.5; }
    console.log(`${out}: ${secs.toFixed(2)} s, ${cut.frames} frames, ${l.i} LUFS, peak ${l.peak} dB, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
  } finally { if (yes('keep')) console.log('kept', tmp); else fs.rmSync(tmp, { recursive: true, force: true }); }
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) try { main(); } catch (e){ console.error(e.message); process.exit(1); }
