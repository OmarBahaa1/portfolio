// Tactile interface sounds, synthesized with the Web Audio API. No audio files.
//
// Sound is off by default. The AudioContext is only created inside a click
// handler (a user gesture), so browsers' autoplay rules are never tripped.
//
// Elements opt into a voice with data-sfx="tick | paper | toggle | none".
// Links, buttons and <summary> without data-sfx play the default tick.

export type Voice = "tick" | "paper" | "toggle";

const KEY = "sound";
const root = document.documentElement;

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let noise: AudioBuffer | null = null;
let lastAt = 0;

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
function envelope(c: AudioContext, t: number, peak: number, attack: number, decay: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  g.connect(out!);
  return g;
}

function burst(c: AudioContext, t: number, o: { type: BiquadFilterType; freq: number; q: number; peak: number; decay: number }) {
  const src = c.createBufferSource();
  src.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = o.type;
  f.frequency.value = o.freq;
  f.Q.value = o.q;
  src.connect(f).connect(envelope(c, t, o.peak, 0.002, o.decay));
  src.start(t, Math.random() * 0.15, o.decay + 0.03);
}

function tone(c: AudioContext, t: number, o: { type: OscillatorType; from: number; to: number; peak: number; attack: number; decay: number }) {
  const osc = c.createOscillator();
  osc.type = o.type;
  osc.frequency.setValueAtTime(o.from, t);
  osc.frequency.exponentialRampToValueAtTime(o.to, t + o.attack + o.decay);
  osc.connect(envelope(c, t, o.peak, o.attack, o.decay));
  osc.start(t);
  osc.stop(t + o.attack + o.decay + 0.03);
}

const voices: Record<Voice, (c: AudioContext, t: number) => void> = {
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
};

export function play(voice: Voice) {
  if (!isSoundOn()) return;
  const c = unlock();
  if (!c || !out || !noise) return;
  const now = performance.now();
  if (now - lastAt < 40) return; // never stack clicks into a buzz
  lastAt = now;
  voices[voice](c, c.currentTime + 0.005);
}

export function initSound() {
  // Bubble phase on document, so element handlers (like the theme switch) run first.
  document.addEventListener("click", (e) => {
    if (!isSoundOn() || !(e.target instanceof Element)) return;
    const el = e.target.closest<HTMLElement>("[data-sfx], a[href], button, summary");
    if (!el) return;
    const v = el.dataset.sfx ?? "tick";
    if (v === "tick" || v === "paper" || v === "toggle") play(v);
  });
}
