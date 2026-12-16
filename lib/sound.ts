import { useSlate } from "./store";

/**
 * Subtle WebAudio UI sounds. The AudioContext is created lazily on the first
 * user gesture (see Providers), so nothing plays before a tap.
 */
let ctx: AudioContext | null = null;

export type SfxName = "tick" | "whoosh" | "freeze" | "success";

export function ensureAudio(): void {
  if (typeof window === "undefined") return;
  const AC: typeof AudioContext | undefined =
    window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") void ctx.resume();
}

function tone(
  type: OscillatorType,
  from: number,
  to: number,
  start: number,
  dur: number,
  peak: number
): void {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function whoosh(): void {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.22);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.4;
  filter.frequency.setValueAtTime(280, t0);
  filter.frequency.exponentialRampToValueAtTime(1500, t0 + 0.2);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(0.1, t0 + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export function playSfx(name: SfxName): void {
  if (typeof window === "undefined") return;
  if (!useSlate.getState().settings.sound) return;
  ensureAudio();
  if (!ctx) return;
  switch (name) {
    case "tick":
      tone("square", 1700, 1350, 0, 0.04, 0.045);
      break;
    case "whoosh":
      whoosh();
      break;
    case "freeze":
      tone("triangle", 1318, 1318, 0, 0.14, 0.06);
      tone("triangle", 1975, 1975, 0.1, 0.18, 0.055);
      tone("sine", 2637, 2637, 0.2, 0.16, 0.03);
      break;
    case "success":
      tone("sine", 523, 523, 0, 0.15, 0.07);
      tone("sine", 659, 659, 0.08, 0.15, 0.07);
      tone("sine", 784, 784, 0.16, 0.2, 0.07);
      break;
  }
}
