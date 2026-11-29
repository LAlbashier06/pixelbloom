let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

export const setMuted = (m: boolean) => (muted = m);
export const isMuted = () => muted;

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    const comp = ctx.createDynamicsCompressor();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return { ctx, out: master! };
}

// Major pentatonic, two octaves up from C5: every pairing sounds sweet.
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
// Music-box tines ring with slightly inharmonic overtones.
const PARTIALS: [ratio: number, gain: number, decay: number][] = [
  [1, 1, 1.8],
  [2.01, 0.28, 0.7],
  [4.17, 0.09, 0.3],
];

/** Plays a synthesized music-box note. `index` picks a step on the pentatonic scale. */
export function chime(index: number, when = 0) {
  const a = audio();
  if (!a || muted) return;
  const { ctx, out } = a;
  const t0 = ctx.currentTime + when;
  const base = 523.25 * Math.pow(2, SCALE[((index % SCALE.length) + SCALE.length) % SCALE.length] / 12);
  for (const [ratio, gain, decay] of PARTIALS) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = base * ratio;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    osc.connect(g).connect(out);
    osc.start(t0);
    osc.stop(t0 + decay + 0.05);
  }
}

export function arpeggio(start = 0, notes = 5) {
  for (let i = 0; i < notes; i++) chime(start + i * 2, i * 0.11);
}
