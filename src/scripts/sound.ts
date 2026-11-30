// Tactile interface sounds, synthesized with the Web Audio API. No audio files.
//
// Sound is off by default. The AudioContext is only created inside a click
// handler (a user gesture), so browsers' autoplay rules are never tripped.
// Sounds caused by scrolling pass { passive: true }: they only play once a
// click has already unlocked audio, and never try to start it themselves.
//
// Elements opt into a voice with data-sfx="tick | paper | toggle | page | relay | none".
// Links, buttons and <summary> without data-sfx play the default tick.

export type Voice = "tick" | "paper" | "toggle" | "spatial" | "detent" | "chord" | "page" | "radar" | "relay" | "decoded";
type Opts = { passive?: boolean; pan?: number; pitch?: number };

const KEY = "sound";
const root = document.documentElement;

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let noise: AudioBuffer | null = null;
const lastAt: Partial<Record<Voice, number>> = {};

export const isSoundOn = () => root.dataset.sound === "on";

export function setSound(on: boolean) {
  root.dataset.sound = on ? "on" : "off";
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch {}
  if (on) unlock();
}

function unlock(): AudioContext | null {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = 0.55;
    out.connect(ctx.destination);
    // A quarter second of white noise, reused as the raw material for clicks.
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

// Gain envelope: near silence, a fast attack, then an exponential decay.
function envelope(c: AudioContext, t: number, peak: number, attack: number, decay: number, dest: AudioNode = out!) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  g.connect(dest);
  return g;
}

type Burst = { type: BiquadFilterType; freq: number; q: number; peak: number; decay: number };
function burst(c: AudioContext, t: number, o: Burst, dest?: AudioNode) {
  const src = c.createBufferSource();
  src.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = o.type;
  f.frequency.value = o.freq;
  f.Q.value = o.q;
  src.connect(f).connect(envelope(c, t, o.peak, 0.002, o.decay, dest));
  src.start(t, Math.random() * 0.15, o.decay + 0.03);
}

type Tone = { type: OscillatorType; from: number; to: number; peak: number; attack: number; decay: number };
function tone(c: AudioContext, t: number, o: Tone, dest?: AudioNode) {
  const osc = c.createOscillator();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.from, t);
  osc.frequency.exponentialRampToValueAtTime(o.to, t + o.attack + o.decay);
  osc.connect(envelope(c, t, o.peak, o.attack, o.decay, dest));
  osc.start(t);
  osc.stop(t + o.attack + o.decay + 0.03);
}

// A stereo position, falling back to center where StereoPannerNode is missing.
function panner(c: AudioContext, pan: number): AudioNode {
  if (!("createStereoPanner" in c)) return out!;
  const p = c.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(out!);
  return p;
}

// Page turn: a band of noise whose filter sweeps upward as the sheet lifts and
// slides, then a short crisp tick as the edge settles.
function pageTurn(c: AudioContext, t: number) {
  const src = c.createBufferSource();
  src.buffer = noise;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(700, t);
  bp.frequency.exponentialRampToValueAtTime(3400, t + 0.2);
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 400;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.045, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.02, t + 0.14);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
  src.connect(bp).connect(hp).connect(g).connect(out!);
  src.start(t, Math.random() * 0.05, 0.3);
  burst(c, t + 0.21, { type: "highpass", freq: 3000, q: 0.8, peak: 0.03, decay: 0.025 });
}

const voices: Record<Voice, (c: AudioContext, t: number, o: Opts) => void> = {
  page(c, t) { pageTurn(c, t); },
  // Soft mechanical tick: a narrow band of noise with a tiny pitched body.
  tick(c, t) {
    burst(c, t, { type: "bandpass", freq: 3600, q: 2.4, peak: 0.05, decay: 0.018 });
    tone(c, t, { type: "sine", from: 2000, to: 1400, peak: 0.012, attack: 0.001, decay: 0.02 });
  },
  // Crisp paper click: a bright snap, then a fainter flutter just after it.
  paper(c, t) {
    burst(c, t, { type: "highpass", freq: 2200, q: 0.7, peak: 0.07, decay: 0.035 });
    burst(c, t + 0.026, { type: "bandpass", freq: 5200, q: 1.1, peak: 0.03, decay: 0.03 });
    tone(c, t, { type: "triangle", from: 900, to: 600, peak: 0.015, attack: 0.001, decay: 0.03 });
  },
  // Warm low toggle: falls into dark mode, rises back into light mode.
  toggle(c, t) {
    const dark = root.dataset.theme === "dark";
    const [a, b] = dark ? [262, 196] : [196, 262];
    tone(c, t, { type: "sine", from: a, to: b, peak: 0.08, attack: 0.012, decay: 0.22 });
    tone(c, t, { type: "triangle", from: a * 2, to: b * 2, peak: 0.01, attack: 0.012, decay: 0.12 });
  },
  // Spatial tick: a soft woody tap placed in the stereo field, with a quieter
  // echo on the opposite side so it reads as a position, not just a click.
  spatial(c, t, o) {
    const pan = o.pan ?? 0;
    const pitch = o.pitch ?? 1;
    const near = panner(c, pan);
    const far = panner(c, -pan * 0.6);
    tone(c, t, { type: "sine", from: 1180 * pitch, to: 820 * pitch, peak: 0.035, attack: 0.002, decay: 0.07 }, near);
    burst(c, t, { type: "bandpass", freq: 2600 * pitch, q: 3, peak: 0.025, decay: 0.02 }, near);
    tone(c, t + 0.07, { type: "sine", from: 1180 * pitch, to: 820 * pitch, peak: 0.01, attack: 0.002, decay: 0.08 }, far);
  },
  // Slider detent: a very short, dry notch whose pitch follows the value.
  detent(c, t, o) {
    const pitch = o.pitch ?? 1;
    burst(c, t, { type: "bandpass", freq: 4200 * pitch, q: 6, peak: 0.04, decay: 0.008 });
    tone(c, t, { type: "square", from: 1500 * pitch, to: 1300 * pitch, peak: 0.006, attack: 0.001, decay: 0.012 });
  },
  // Warm harmonic chord: a major triad plus octave, gently strummed upward.
  chord(c, t) {
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((f, i) => {
      const at = t + i * 0.035;
      tone(c, at, { type: "sine", from: f, to: f, peak: 0.045 - i * 0.007, attack: 0.012, decay: 0.9 });
      tone(c, at, { type: "triangle", from: f * 2, to: f * 2, peak: 0.006, attack: 0.012, decay: 0.35 });
    });
    tone(c, t, { type: "sine", from: 261.63, to: 261.63, peak: 0.03, attack: 0.02, decay: 0.7 }); // C4 body
  },
  // Radar tick: a short sine ping that drops a fifth, with a faint dry
  // return a beat later, as if off the far wall of the chamber.
  radar(c, t, o) {
    const near = panner(c, o.pan ?? 0);
    tone(c, t, { type: "sine", from: 1760, to: 1175, peak: 0.022, attack: 0.002, decay: 0.09 }, near);
    burst(c, t, { type: "bandpass", freq: 5200, q: 8, peak: 0.012, decay: 0.01 }, near);
    tone(c, t + 0.16, { type: "sine", from: 1760, to: 1175, peak: 0.006, attack: 0.002, decay: 0.08 }, near);
  },
  // Relay click: two hard contacts a few milliseconds apart (armature closing,
  // then the contact bouncing), with a low body thunk.
  relay(c, t) {
    burst(c, t, { type: "bandpass", freq: 2400, q: 4, peak: 0.06, decay: 0.008 });
    burst(c, t + 0.011, { type: "bandpass", freq: 3100, q: 5, peak: 0.025, decay: 0.006 });
    tone(c, t, { type: "square", from: 140, to: 90, peak: 0.01, attack: 0.001, decay: 0.025 });
  },
  // Decoded: a soft two-note rise (fifth to octave) over a warm sustained root.
  decoded(c, t) {
    tone(c, t, { type: "sine", from: 392, to: 392, peak: 0.04, attack: 0.02, decay: 0.5 });            // G4
    tone(c, t + 0.14, { type: "sine", from: 523.25, to: 523.25, peak: 0.045, attack: 0.02, decay: 1.1 }); // C5
    tone(c, t + 0.14, { type: "triangle", from: 1046.5, to: 1046.5, peak: 0.006, attack: 0.02, decay: 0.5 });
    tone(c, t, { type: "sine", from: 130.81, to: 130.81, peak: 0.035, attack: 0.05, decay: 1.4 });       // C3 body
  },
};

// Minimum gap per voice, so fast input never stacks into a buzz.
const gap: Record<Voice, number> = { tick: 40, paper: 40, toggle: 120, spatial: 90, detent: 28, chord: 400, page: 160, radar: 300, relay: 60, decoded: 2000 };

export function play(voice: Voice, o: Opts = {}) {
  if (!isSoundOn()) return;
  if (o.passive && (!ctx || ctx.state !== "running")) return;
  const c = unlock();
  if (!c || !out || !noise) return;
  const now = performance.now();
  if (now - (lastAt[voice] ?? 0) < gap[voice]) return;
  lastAt[voice] = now;
  voices[voice](c, c.currentTime + 0.005, o);
}

export function initSound() {
  // Bubble phase on document, so element handlers (like the theme switch) run first.
  document.addEventListener("click", (e) => {
    if (!isSoundOn() || !(e.target instanceof Element)) return;
    const el = e.target.closest<HTMLElement>("[data-sfx], a[href], button, summary");
    if (!el) return;
    const v = el.dataset.sfx ?? "tick";
    if (v === "tick" || v === "paper" || v === "toggle" || v === "page" || v === "relay") play(v);
  });
}
