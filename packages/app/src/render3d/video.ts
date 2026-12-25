// Video recorrido: plan de tomas por la casa, música ambiental generada con reglas (síntesis
// WebAudio, sin muestras ni IA) y codificación a MP4 (H.264 + AAC) o WebM (VP9 + Opus) en el
// navegador con WebCodecs. Las imágenes las produce el estudio de renders, cuadro a cuadro.

import { MathUtils, Vector3 } from "three";
import { ArrayBufferTarget as Mp4Target, Muxer as Mp4Muxer } from "mp4-muxer";
import { ArrayBufferTarget as WebmTarget, Muxer as WebmMuxer } from "webm-muxer";
import type { HouseInfo } from "./build";

export interface CamPose {
  eye: Vector3;
  look: Vector3;
  /** Lente equivalente en 35 mm. */
  focal: number;
}
export interface TourShot {
  readonly caption: string;
  readonly seconds: number;
  pose(t: number): CamPose;
}

const smooth = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * MathUtils.clamp(t, 0, 1));
const lerpV = (a: Vector3, b: Vector3, t: number) => a.clone().lerp(b, t);

/** Nombres de los espacios para los rótulos del video, sin las abreviaturas de los planos. */
export function captionOf(num: string, name: string): string {
  const full = name
    .replace(/^Cto\.\s*/i, "Cuarto ")
    .replace(/^Alc\.\s*/i, "Alcoba de ")
    .replace(/^B\.\s*/i, "Baño de ")
    .replace(/^Hall serv\./i, "Hall de servicio")
    .replace(/^WC\b/, "Baño")
    .replace(/\bútil\b/i, "útil");
  return num ? `${full}` : full;
}

/**
 * Recorrido: llegada aérea hacia la fachada de acceso, aproximación a la puerta principal, cada espacio
 * con un desplazamiento lento y un paneo (interiores y luego exteriores), y una salida por la pérgola o
 * la fachada posterior con la cámara subiendo.
 */
export function planTour(info: HouseInfo, perRoom: number): TourShot[] {
  const b = info.box;
  const c = b.getCenter(new Vector3());
  const size = b.getSize(new Vector3());
  const ground = b.min.y + 0.15;
  const rad = Math.hypot(size.x, size.z) / 2;
  const f = info.frontDir.clone().setY(0).normalize();
  const up = new Vector3(0, 1, 0);
  const around = (deg: number) => f.clone().applyAxisAngle(up, MathUtils.degToRad(deg));
  const shots: TourShot[] = [];

  // 1. Llegada: órbita aérea que baja hacia la fachada de acceso.
  shots.push({
    caption: "",
    seconds: 9,
    pose: (t) => {
      const u = smooth(t);
      const dir = around(-75 + 55 * u);
      const r = rad * (2.6 - 0.9 * u);
      return { eye: c.clone().addScaledVector(dir, r).setY(ground + rad * (1.1 - 0.85 * u) + 1.6), look: new Vector3(c.x, ground + size.y * 0.32, c.z), focal: 28 };
    },
  });
  // 2. Aproximación a la puerta principal.
  const door = (info.door ?? info.front).clone();
  shots.push({
    caption: "Acceso principal",
    seconds: 6,
    pose: (t) => {
      const u = smooth(t);
      const eye = door.clone().addScaledVector(f, 13 - 8.5 * u).setY(ground + 1.62);
      return { eye, look: door.clone().setY(ground + 1.45 + 0.2 * (1 - u)), focal: 26 - 4 * u };
    },
  });
  // 3. Espacios: interiores por número y después los exteriores.
  // Los espacios pequeños o de servicio no se recorren: en cámara se ven estrechos y no aportan.
  const small = (r: (typeof info.rooms)[number]) => !r.exterior && (r.area < 5 || /[úu]til|t[ée]cnico|servicio|alacena|ropas|cto\.|b\. serv|alc\. serv/i.test(r.name));
  const rooms = [...info.rooms].filter((r) => !small(r)).sort((a, z) => Number(a.exterior) - Number(z.exterior) || a.num.localeCompare(z.num, "es", { numeric: true }));
  for (const r of rooms) {
    const s0 = r.shots[0]!, s3 = r.shots[3]!, s2 = r.shots[2]!;
    const mid = lerpV(s0.eye, s2.eye, 0.5);
    const eye1 = lerpV(s0.eye, mid, r.area < 6 ? 0.18 : 0.32);
    const look1 = lerpV(s0.look, s3.eye.clone().setY(s0.look.y), 0.45);
    const k = r.area < 5 ? 0.6 : r.area < 12 ? 0.85 : r.area > 30 ? 1.3 : 1;
    shots.push({
      caption: captionOf(r.num, r.name),
      seconds: Math.max(2.5, perRoom * k),
      pose: (t) => {
        const u = smooth(t);
        return { eye: lerpV(s0.eye, eye1, u), look: lerpV(s0.look, look1, u), focal: r.exterior ? 22 : r.area < 6 ? 16 : 18 };
      },
    });
  }
  // 4. Salida: desde la fachada con pérgola (norte) o la posterior, alejándose y subiendo.
  const back = info.facades.find((x) => x.key === "N") ?? info.facades[0];
  if (back) {
    shots.push({
      caption: "",
      seconds: 10,
      pose: (t) => {
        const u = smooth(t);
        const d = back.width * (0.85 + 0.75 * u) + 4;
        const dir = back.normal.clone().applyAxisAngle(up, MathUtils.degToRad(-18 + 36 * u));
        return { eye: back.center.clone().addScaledVector(dir, d).setY(ground + 1.7 + rad * 0.75 * u), look: new Vector3(c.x, ground + size.y * 0.3, c.z), focal: 24 };
      },
    });
  }
  return shots;
}

// ─── Música ambiental ────────────────────────────────────────────

function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/**
 * Pieza ambiental tranquila (piano eléctrico suave, colchón de cuerdas sintéticas y bajo), en re mayor
 * con acordes de novena: Dmaj9 · Bm11 · Gmaj9(#11) · A6sus, ocho segundos por acorde. Las notas del
 * arpegio salen de un generador pseudoaleatorio con semilla, así la música es la misma en cada video.
 */
export async function ambientMusic(seconds: number, sampleRate = 48000): Promise<AudioBuffer> {
  const len = Math.ceil(seconds * sampleRate);
  const ctx = new OfflineAudioContext(2, len, sampleRate);
  const rnd = prng(20261225);
  const master = ctx.createGain();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 3;
  master.connect(comp).connect(ctx.destination);
  master.gain.setValueAtTime(0, 0);
  master.gain.linearRampToValueAtTime(0.9, 4);
  master.gain.setValueAtTime(0.9, Math.max(4, seconds - 5));
  master.gain.linearRampToValueAtTime(0, seconds);
  // Reverberación: respuesta al impulso de ruido con caída exponencial (sala grande).
  const rev = ctx.createConvolver();
  const irLen = Math.floor(4.5 * sampleRate);
  const ir = ctx.createBuffer(2, irLen, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < irLen; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / irLen, 3.2);
  }
  rev.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.42;
  rev.connect(wet).connect(master);
  // Eco rítmico para el arpegio.
  const delay = ctx.createDelay(2);
  delay.delayTime.value = 0.75;
  const fb = ctx.createGain();
  fb.gain.value = 0.32;
  const dlp = ctx.createBiquadFilter();
  dlp.type = "lowpass";
  dlp.frequency.value = 2400;
  delay.connect(dlp).connect(fb).connect(delay);
  const dOut = ctx.createGain();
  dOut.gain.value = 0.35;
  dlp.connect(dOut).connect(master);
  dOut.connect(rev);

  const chords = [
    [50, 57, 61, 64, 66],
    [47, 54, 57, 62, 64],
    [43, 50, 54, 57, 61],
    [45, 52, 59, 62, 66],
  ];
  const bar = 8;
  for (let t0 = 0, n = 0; t0 < seconds; t0 += bar, n++) {
    const ch = chords[n % chords.length]!;
    const end = Math.min(seconds, t0 + bar + 2.5);
    // Colchón: dos sierras desafinadas por nota, filtradas, con ataque y caída lentos.
    const padF = ctx.createBiquadFilter();
    padF.type = "lowpass";
    padF.frequency.setValueAtTime(650, t0);
    padF.frequency.linearRampToValueAtTime(1100, t0 + bar / 2);
    padF.frequency.linearRampToValueAtTime(700, end);
    const padG = ctx.createGain();
    padG.gain.setValueAtTime(0, t0);
    padG.gain.linearRampToValueAtTime(0.03, t0 + 2.5);
    padG.gain.setValueAtTime(0.03, t0 + bar);
    padG.gain.linearRampToValueAtTime(0, end);
    padF.connect(padG);
    padG.connect(master);
    padG.connect(rev);
    for (const m of ch.slice(1)) {
      for (const det of [-7, 6]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = hz(m);
        o.detune.value = det;
        o.connect(padF);
        o.start(t0);
        o.stop(end);
      }
    }
    // Bajo: seno en la fundamental, una octava abajo.
    const bo = ctx.createOscillator();
    bo.type = "sine";
    bo.frequency.value = hz(ch[0]! - 12);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0, t0);
    bg.gain.linearRampToValueAtTime(0.16, t0 + 1.2);
    bg.gain.setValueAtTime(0.16, t0 + bar - 0.5);
    bg.gain.linearRampToValueAtTime(0, Math.min(seconds, t0 + bar + 0.4));
    bo.connect(bg).connect(master);
    bo.start(t0);
    bo.stop(Math.min(seconds, t0 + bar + 0.5));
    // Arpegio de piano eléctrico: medio tiempo a 80 pulsos por minuto, notas del acorde arriba.
    if (t0 < 4) continue;
    const tones = [...ch.slice(1).map((m) => m + 12), ch[1]! + 24, ch[3]! + 24];
    for (let s = t0; s < Math.min(seconds - 3, t0 + bar); s += 0.375) {
      if (rnd() > 0.5) continue;
      const m = tones[Math.floor(rnd() * tones.length)]!;
      const g = ctx.createGain();
      const peak = 0.04 + rnd() * 0.03;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(peak, s + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, s + 2.4);
      const o1 = ctx.createOscillator();
      o1.type = "sine";
      o1.frequency.value = hz(m);
      const o2 = ctx.createOscillator();
      o2.type = "triangle";
      o2.frequency.value = hz(m) * 2.001;
      const g2 = ctx.createGain();
      g2.gain.value = 0.18;
      o1.connect(g);
      o2.connect(g2).connect(g);
      const pan = ctx.createStereoPanner();
      pan.pan.value = rnd() * 1.2 - 0.6;
      g.connect(pan);
      pan.connect(master);
      pan.connect(delay);
      pan.connect(rev);
      for (const o of [o1, o2]) {
        o.start(s);
        o.stop(s + 2.5);
      }
    }
  }
  return ctx.startRendering();
}

// ─── Codificación ────────────────────────────────────────────────

export interface VideoSink {
  readonly ext: "mp4" | "webm";
  readonly mime: string;
  readonly codec: string;
  addFrame(canvas: HTMLCanvasElement | OffscreenCanvas, index: number): Promise<void>;
  finish(): Promise<Blob>;
}

async function firstSupported<T extends VideoEncoderConfig | AudioEncoderConfig>(kind: "video" | "audio", list: T[]): Promise<T | undefined> {
  for (const cfg of list) {
    try {
      const r = kind === "video" ? await VideoEncoder.isConfigSupported(cfg as VideoEncoderConfig) : await AudioEncoder.isConfigSupported(cfg as AudioEncoderConfig);
      if (r.supported) return cfg;
    } catch {
      /* siguiente */
    }
  }
  return undefined;
}

/** Elige MP4 (H.264 + AAC) si el navegador lo codifica; si no, WebM (VP9 + Opus). */
export async function createVideoSink(w: number, h: number, fps: number, audio?: AudioBuffer): Promise<VideoSink> {
  if (typeof VideoEncoder === "undefined") throw new Error("este navegador no tiene WebCodecs; use Chrome o Edge actualizados");
  const bitrate = Math.round(w * h * fps * 0.22);
  const base = { width: w, height: h, bitrate, framerate: fps, latencyMode: "quality" as const };
  const avc = await firstSupported("video", [
    { ...base, codec: "avc1.640033", avc: { format: "avc" } },
    { ...base, codec: "avc1.640028", avc: { format: "avc" } },
    { ...base, codec: "avc1.4d0028", avc: { format: "avc" } },
  ] as VideoEncoderConfig[]);
  const sr = audio?.sampleRate ?? 48000;
  const aBase = { sampleRate: sr, numberOfChannels: 2, bitrate: 192000 };
  let useMp4 = !!avc;
  let aCfg: AudioEncoderConfig | undefined;
  if (audio && typeof AudioEncoder !== "undefined") {
    aCfg = useMp4 ? await firstSupported("audio", [{ ...aBase, codec: "mp4a.40.2" }, { ...aBase, codec: "opus" }]) : await firstSupported("audio", [{ ...aBase, codec: "opus" }]);
  }
  const vCfg = avc ?? (await firstSupported("video", [{ ...base, codec: "vp09.00.41.08" }, { ...base, codec: "vp8" }]));
  if (!vCfg) throw new Error("el navegador no puede codificar video en este tamaño");
  useMp4 = vCfg.codec.startsWith("avc1");
  const aName = aCfg ? (aCfg.codec === "opus" ? "opus" : "aac") : undefined;

  type AnyMuxer = { addVideoChunk(c: EncodedVideoChunk, m?: EncodedVideoChunkMetadata): void; addAudioChunk(c: EncodedAudioChunk, m?: EncodedAudioChunkMetadata): void; finalize(): void };
  let muxer: AnyMuxer;
  let target: Mp4Target | WebmTarget;
  if (useMp4) {
    const t = new Mp4Target();
    target = t;
    muxer = new Mp4Muxer({ target: t, video: { codec: "avc", width: w, height: h, frameRate: fps }, ...(aName ? { audio: { codec: aName as "aac" | "opus", numberOfChannels: 2, sampleRate: sr } } : {}), fastStart: "in-memory", firstTimestampBehavior: "offset" }) as unknown as AnyMuxer;
  } else {
    const t = new WebmTarget();
    target = t;
    muxer = new WebmMuxer({ target: t, video: { codec: vCfg.codec.startsWith("vp09") ? "V_VP9" : "V_VP8", width: w, height: h, frameRate: fps }, ...(aName ? { audio: { codec: "A_OPUS", numberOfChannels: 2, sampleRate: sr } } : {}), firstTimestampBehavior: "offset" }) as unknown as AnyMuxer;
  }

  // Audio: se codifica entero al inicio y se intercala con el video por marca de tiempo.
  const aChunks: { c: EncodedAudioChunk; m?: EncodedAudioChunkMetadata }[] = [];
  if (audio && aCfg) {
    const enc = new AudioEncoder({ output: (c, m) => aChunks.push(m ? { c, m } : { c }), error: (e) => console.error(e) });
    enc.configure(aCfg);
    const L = audio.getChannelData(0), R = audio.getChannelData(1);
    const block = 4800;
    for (let i = 0; i < L.length; i += block) {
      const n = Math.min(block, L.length - i);
      const data = new Float32Array(n * 2);
      data.set(L.subarray(i, i + n), 0);
      data.set(R.subarray(i, i + n), n);
      const ad = new AudioData({ format: "f32-planar", sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / sr) * 1e6), data });
      enc.encode(ad);
      ad.close();
    }
    await enc.flush();
    enc.close();
  }
  let ai = 0;
  const pushAudio = (until: number) => {
    while (ai < aChunks.length && aChunks[ai]!.c.timestamp <= until) {
      const a = aChunks[ai++]!;
      muxer.addAudioChunk(a.c, a.m);
    }
  };
  let err: unknown;
  const venc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => (err = e) });
  venc.configure(vCfg);
  const dur = 1e6 / fps;
  return {
    ext: useMp4 ? "mp4" : "webm",
    mime: useMp4 ? "video/mp4" : "video/webm",
    codec: `${vCfg.codec}${aName ? ` + ${aName}` : ""}`,
    async addFrame(canvas, i) {
      if (err) throw err;
      const ts = Math.round(i * dur);
      pushAudio(ts);
      const frame = new VideoFrame(canvas, { timestamp: ts, duration: Math.round(dur) });
      venc.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      frame.close();
      while (venc.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 5));
    },
    async finish() {
      await venc.flush();
      venc.close();
      if (err) throw err;
      pushAudio(Infinity);
      muxer.finalize();
      return new Blob([target.buffer!], { type: useMp4 ? "video/mp4" : "video/webm" });
    },
  };
}
