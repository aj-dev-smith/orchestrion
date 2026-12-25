/* ============================================================
   FILM RENDER — one loop of the song to an MP4, a frame at a time.
   Every frame is a pure function of songTime, so nothing has to keep
   up: main steps the world by exactly 1/fps (in SUB small steps, so a
   strike lands within a few ms of its beat), this module encodes the
   frame, and only then is the next one made. The strikes the picture
   made are logged with their times and rendered afterwards through the
   same sound graph, offline (audio.js renderTake).
   The encoder (mediabunny over WebCodecs) loads only when a film starts.
   ============================================================ */
export const SHAPES = { wide: [16, 9], tall: [9, 16], square: [1, 1] };
export const SUB_HZ = 180;                    // strikes are timed to 1 / SUB_HZ s whatever the frame rate

/** shape + the short side in px → [w, h] (even: H.264 needs it) */
export function frameSize(shape, short){
  const [a, b] = SHAPES[shape] || SHAPES.wide, k = short / Math.min(a, b);
  return [a, b].map(v => 2 * Math.round(v * k / 2));
}
/** bits per second: .13 bit a pixel, a little under proportional at 60 fps and above 1080 */
export const bitrateFor = (w, h, fps) => Math.round(Math.min(60e6, 16e6 * Math.pow(w * h / 2073600, .75) * Math.pow(fps / 60, .6)));
export const planFilm = ({ P, fps }) => ({ frames: Math.round(P * fps), sub: Math.max(1, Math.round(SUB_HZ / fps)) });
/** fade the end of the sound (the loop's own tail would be cut mid-ring) */
export function fadeTail(channels, sr, secs = .5){
  for (const d of channels){ const n = Math.min(d.length, Math.round(sr * secs));
    for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; }
}

export const filmSupported = () => typeof VideoEncoder === 'function' && typeof OfflineAudioContext === 'function';
const VIDEO = ['avc', 'hevc', 'vp9', 'av1'], AUDIO = ['aac', 'opus'];

/** canvas: already sized to the frame · frame(i): draw frame i onto it, synchronously ·
    sound(): → Promise<AudioBuffer | null> once every frame is drawn · progress(0..1, label) ·
    signal: AbortSignal. → { blob, codec, audioCodec } */
export async function renderFilm({ canvas, fps, frames, frame, sound, progress, signal }){
  const mb = await import('./encoder.js');
  const width = canvas.width, height = canvas.height, bitrate = bitrateFor(width, height, fps);
  const codec = await mb.getFirstEncodableVideoCodec(VIDEO, { width, height, bitrate });
  if (!codec) throw new Error(`this browser can't encode ${width}×${height} video`);
  const audioCodec = await mb.getFirstEncodableAudioCodec(AUDIO, { numberOfChannels: 2, sampleRate: 48000, bitrate: 256e3 });
  const target = new mb.BufferTarget();
  const out = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const video = new mb.CanvasSource(canvas, { codec, bitrate, keyFrameInterval: 2, latencyMode: 'quality' });
  out.addVideoTrack(video, { frameRate: fps });
  const audio = audioCodec ? new mb.AudioBufferSource({ codec: audioCodec, bitrate: 256e3 }) : null;
  if (audio) out.addAudioTrack(audio);
  const stop = () => { if (signal?.aborted) throw new DOMException('cancelled', 'AbortError'); };
  try {
    await out.start();
    let breath = performance.now();
    for (let i = 0; i < frames; i++){
      stop();
      frame(i);
      await video.add(i / fps, 1 / fps);                 // (waits for the encoder: nothing is ever dropped)
      if (performance.now() - breath > 80){              // let the page paint its progress and hear CANCEL
        progress(i / frames, 'picture');
        await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
        breath = performance.now();
      }
    }
    video.close(); stop();
    progress(1, 'sound');
    const buf = await sound();
    stop();
    if (audio){ await audio.add(buf || new AudioBuffer({ numberOfChannels: 2, sampleRate: 48000, length: Math.round(48000 * frames / fps) })); audio.close(); }
    await out.finalize();
  } catch (e){ try { await out.cancel(); } catch (_){} throw e; }
  return { blob: new Blob([target.buffer], { type: 'video/mp4' }), codec, audioCodec };
}
