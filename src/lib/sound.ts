// Sound effects (Web Audio). Match moments use real recordings from public/sounds/ when the file exists
// (see public/sounds/CREDITS.md); everything else, and any missing file, is synthesized.
export type SoundName =
  | "pick" | "place" | "coin" | "suspense" | "reveal" | "fanfare" | "error"
  | "goal" | "miss" | "sub" | "whistle" | "halftime" | "fulltime" | "offside" | "save" | "post" | "card" | "redcard" | "net";

const KEY = "qb_muted";
let ctx: AudioContext | null = null;

export function isMuted(): boolean {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}
export function setMuted(muted: boolean): void {
  try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch {}
  if (muted && draftBus && ctx) draftBus.gain.setTargetAtTime(0, ctx.currentTime, .01);
  if (crowdGain) {
    crowdGain.gain.cancelScheduledValues(0);
    crowdGain.gain.value = muted ? 0 : CROWD_VOLUME;
  }
}

/** Recordings and the most seconds of each that are played (long ones fade out). */
const FILES: Partial<Record<SoundName, number>> = {
  goal: 6, post: 2.5, whistle: 2, halftime: 3, fulltime: 4, offside: 1.5, card: 2.5, redcard: 3, sub: 3, net: 1.2,
};
/** Recordings whose file is not named after the sound. */
const FILE_NAME: Partial<Record<SoundName, string>> = { sub: "applause" };
const buffers = new Map<SoundName, AudioBuffer>();
let loading = false;

/** Fetches the recordings once. A missing or broken file simply leaves the synthesized effect in place. */
function loadFiles(context: AudioContext): void {
  if (loading) return;
  loading = true;
  for (const name of Object.keys(FILES) as SoundName[]) {
    void fetch(`/sounds/${FILE_NAME[name] ?? name}.mp3`)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error("no file"))))
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => void buffers.set(name, buffer))
      .catch(() => {});
  }
}

const RECORDING_VOLUME = 0.3;
/** Sounds that sit under another one. */
const QUIET: Partial<Record<SoundName, number>> = { net: 0.15, sub: 0.1 };

function playBuffer(context: AudioContext, buffer: AudioBuffer, seconds: number, volume = RECORDING_VOLUME): void {
  const source = context.createBufferSource();
  const gain = context.createGain();
  const length = Math.min(buffer.duration, seconds);
  const t = context.currentTime;
  source.buffer = buffer;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.setValueAtTime(volume, t + Math.max(0, length - 0.6));
  gain.gain.linearRampToValueAtTime(0, t + length);
  source.connect(gain).connect(context.destination);
  source.start(t);
  source.stop(t + length);
}

/** Call from a click before any await: browsers only start audio after a user action. */
export function unlockSound(): void {
  if (typeof window === "undefined" || !window.AudioContext) return;
  ctx ??= new AudioContext();
  loadFiles(ctx);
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
  sub: { wave: "sine", notes: [] }, // recording only (applause.mp3)
  miss: { wave: "sine", notes: [[260, 0, 0.18], [196, 0.14, 0.4]] },
  save: { wave: "triangle", notes: [[200, 0, 0.08], [150, 0.06, 0.12]] },
  post: { wave: "sine", notes: [] }, // recording only (post.mp3)
  net: { wave: "sine", notes: [] }, // recording only, played together with "goal"
  card: { wave: "square", notes: [[330, 0, 0.07], [220, 0.07, 0.14]] },
  redcard: { wave: "sawtooth", notes: [[200, 0, 0.12], [150, 0.1, 0.12], [110, 0.2, 0.35]] },
};

/** Substitutions closer together than this share one applause. */
const APPLAUSE_GAP_MS = 8000;
let lastSubAt = -Infinity;

export function playSound(name: SoundName): void {
  if (isMuted()) return;
  if (name === "sub") {
    // Every substitution restarts the wait, so a whole run of them is applauded once.
    const now = performance.now();
    const inRun = now - lastSubAt < APPLAUSE_GAP_MS;
    lastSubAt = now;
    if (inRun) return;
  }
  unlockSound();
  if (!ctx) return;
  // Shots off target and saves happen often: the murmur just rises instead of repeating a clip.
  if ((name === "miss" || name === "save") && swellCrowd(ctx)) return;
  const recording = buffers.get(name);
  if (recording) return playBuffer(ctx, recording, FILES[name] ?? recording.duration, QUIET[name]);
  // No file yet: the recorded stadium murmur rises instead of a made-up effect.
  if (name === "sub" || name === "post") return void swellCrowd(ctx);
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

const CROWD_VOLUME = 0.15;
let crowdGain: GainNode | null = null;

/** Loops a quiet stadium murmur (public/sounds/crowd.mp3) until the returned function is called. */
export function startCrowd(): () => void {
  unlockSound();
  const context = ctx;
  if (!context) return () => {};
  let stopped = false;
  let source: AudioBufferSourceNode | null = null;
  void fetch("/sounds/crowd.mp3")
    .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error("no file"))))
    .then((data) => context.decodeAudioData(data))
    .then((buffer) => {
      if (stopped) return;
      source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      crowdGain = context.createGain();
      crowdGain.gain.value = isMuted() ? 0 : CROWD_VOLUME;
      source.connect(crowdGain).connect(context.destination);
      source.start();
    })
    .catch(() => {});
  return () => {
    stopped = true;
    crowdGain = null;
    source?.stop();
  };
}

/** Raises the murmur for a moment. False when the recording is not playing. */
function swellCrowd(context: AudioContext): boolean {
  if (!crowdGain) return false;
  const t = context.currentTime;
  const level = crowdGain.gain;
  level.cancelScheduledValues(t);
  level.setValueAtTime(CROWD_VOLUME, t);
  level.linearRampToValueAtTime(CROWD_VOLUME * 2.8, t + 0.35);
  level.linearRampToValueAtTime(CROWD_VOLUME, t + 2);
  return true;
}

// One short foil sweep for the entire offer. Rarity changes weight, not pitch or note count.
let draftBus: GainNode | undefined;
export function playDraftSweep(best: number): void {
  if (isMuted()) return;
  unlockSound();
  const ac = ctx;
  if (!ac || ac.state !== "running") return;
  const now = ac.currentTime;
  const weight = best >= 88 ? 1 : best >= 84 ? 0.5 : 0;
  const length = .36 + .12 * weight;
  draftBus?.gain.setTargetAtTime(0, now, .015);
  const bus = ac.createGain();
  draftBus = bus;
  bus.connect(ac.destination);
  const noise = ac.createBuffer(1, Math.ceil(ac.sampleRate * length), ac.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const paper = ac.createBufferSource();
  paper.buffer = noise;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = .85;
  filter.frequency.setValueAtTime(420, now);
  filter.frequency.exponentialRampToValueAtTime(1450, now + .12);
  filter.frequency.exponentialRampToValueAtTime(280, now + length);
  const sweep = ac.createGain();
  sweep.gain.setValueAtTime(0, now);
  sweep.gain.linearRampToValueAtTime(.095, now + .105);
  sweep.gain.exponentialRampToValueAtTime(.0001, now + length);
  paper.connect(filter).connect(sweep).connect(bus);
  paper.start(now);
  const body = ac.createOscillator();
  const impact = ac.createGain();
  const hit = now + .115;
  body.type = "sine";
  body.frequency.setValueAtTime(184, hit);
  body.frequency.exponentialRampToValueAtTime(82, hit + .115);
  impact.gain.setValueAtTime(0, hit);
  impact.gain.linearRampToValueAtTime(.032 + .028 * weight, hit + .012);
  impact.gain.exponentialRampToValueAtTime(.0001, now + length);
  body.connect(impact).connect(bus);
  body.onended = () => {
    bus.disconnect();
    if (draftBus === bus) draftBus = undefined;
  };
  body.start(hit);
  body.stop(now + length);
}
