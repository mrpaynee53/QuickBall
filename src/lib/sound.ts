// Short synthesized effects (Web Audio): no sound files, nothing to license.
export type SoundName =
  | "pick" | "place" | "coin" | "suspense" | "reveal" | "fanfare" | "error"
  | "goal" | "whistle" | "halftime" | "fulltime" | "offside" | "save" | "post" | "card" | "redcard";

const KEY = "qb_muted";
let ctx: AudioContext | null = null;

export function isMuted(): boolean {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}
export function setMuted(muted: boolean): void {
  try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch {}
}

/** Call from a click before any await: browsers only start audio after a user action. */
export function unlockSound(): void {
  if (typeof window === "undefined" || !window.AudioContext) return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
}

// [frequency Hz, start s, length s]
const NOTES: Record<SoundName, { wave: OscillatorType; notes: [number, number, number][] }> = {
  pick: { wave: "triangle", notes: [[520, 0, 0.07]] },
  place: { wave: "triangle", notes: [[330, 0, 0.08], [495, 0.06, 0.1]] },
  coin: { wave: "square", notes: [[988, 0, 0.08], [1319, 0.08, 0.25]] },
  suspense: { wave: "sine", notes: [[110, 0, 0.5], [165, 0.15, 0.5]] },
  reveal: { wave: "triangle", notes: [[523, 0, 0.15], [659, 0.1, 0.15], [784, 0.2, 0.35]] },
  fanfare: { wave: "sawtooth", notes: [[392, 0, 0.18], [523, 0.16, 0.18], [659, 0.32, 0.18], [784, 0.48, 0.7], [523, 0.48, 0.7], [1047, 0.64, 0.6]] },
  error: { wave: "square", notes: [[180, 0, 0.12], [140, 0.12, 0.18]] },
  // Match broadcast
  goal: { wave: "triangle", notes: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.7], [784, 0.3, 0.7], [1319, 0.5, 0.6]] },
  whistle: { wave: "sine", notes: [[2800, 0, 0.18], [2400, 0.18, 0.28]] },
  halftime: { wave: "sine", notes: [[2800, 0, 0.15], [2800, 0.25, 0.15], [2800, 0.5, 0.5]] },
  fulltime: { wave: "sine", notes: [[2800, 0, 0.2], [2800, 0.3, 0.2], [2800, 0.6, 0.8]] },
  offside: { wave: "square", notes: [[1500, 0, 0.06], [1500, 0.12, 0.06], [1100, 0.24, 0.16]] },
  save: { wave: "triangle", notes: [[200, 0, 0.08], [150, 0.06, 0.12]] },
  post: { wave: "triangle", notes: [[1760, 0, 0.12], [1320, 0.03, 0.35]] },
  card: { wave: "square", notes: [[330, 0, 0.07], [220, 0.07, 0.14]] },
  redcard: { wave: "sawtooth", notes: [[200, 0, 0.12], [150, 0.1, 0.12], [110, 0.2, 0.35]] },
};

export function playSound(name: SoundName): void {
  if (isMuted()) return;
  unlockSound();
  if (!ctx) return;
  const { wave, notes } = NOTES[name];
  for (const [freq, start, length] of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + start;
    osc.type = wave;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length);
  }
}
