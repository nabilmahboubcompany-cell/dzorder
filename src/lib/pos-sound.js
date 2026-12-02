// Short confirmation tones for the barcode scanner (no audio files, no network).
let context = null;

const audioContext = () => {
  if (typeof window === "undefined") return null;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context ??= new AudioCtor();
  return context;
};

function tone(ctx, { frequency, start, duration, gainValue }) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, ctx.currentTime + start);
  gain.gain.linearRampToValueAtTime(gainValue, ctx.currentTime + start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(ctx.currentTime + start);
  oscillator.stop(ctx.currentTime + start + duration + 0.02);
}

/** ok = two rising beeps, fail = one low buzz. */
export function playScanTone(kind = "ok") {
  const ctx = audioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume().catch(() => null);
  if (kind === "ok") {
    tone(ctx, { frequency: 1046, start: 0, duration: 0.09, gainValue: 0.14 });
    tone(ctx, { frequency: 1568, start: 0.1, duration: 0.12, gainValue: 0.12 });
  } else {
    tone(ctx, { frequency: 220, start: 0, duration: 0.22, gainValue: 0.16 });
  }
}