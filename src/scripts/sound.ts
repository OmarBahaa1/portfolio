// Tactile interface sounds, synthesized with the Web Audio API. No audio files.
//
// Sound is off by default. The AudioContext is only created inside a click
// handler (a user gesture), so browsers' autoplay rules are never tripped.
// Sounds caused by scrolling pass { passive: true }: they only play once a
// click has already unlocked audio, and never try to start it themselves.
//
// Signal chain: every voice → `out` → a gentle bus compressor → speakers, with
// a small procedural room (a convolver fed a generated, darkened noise tail)
// on a send, so sounds sit in a space instead of clicking in a vacuum.
//
// Elements opt into a voice with data-sfx="tick | toggle | relay | thrust | none".
// Links, buttons and <summary> without data-sfx play the default tick.

export type Voice = "tick" | "toggle" | "spatial" | "detent" | "chord" | "radar" | "sonar" | "relay" | "thrust" | "decoded";
type Opts = { passive?: boolean; pan?: number; pitch?: number; gain?: number };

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

// A short stereo room: exponentially decaying noise, darkened over its tail.
function roomImpulse(c: AudioContext, seconds: number) {
  const n = Math.floor(c.sampleRate * seconds);
  const ir = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const k = 0.35 + u * 0.6;                 // the tail loses its highs
      lp += (Math.random() * 2 - 1 - lp) * (1 - k);
      d[i] = lp * Math.pow(1 - u, 3.2);
    }
  }
  return ir;
}

function unlock(): AudioContext | null {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const bus = ctx.createDynamicsCompressor();
    bus.threshold.value = -18;
    bus.knee.value = 12;
    bus.ratio.value = 3;
    bus.attack.value = 0.004;
    bus.release.value = 0.2;
    bus.connect(ctx.destination);
    out = ctx.createGain();
    out.gain.value = 0.7;
    out.connect(bus);
    const room = ctx.createConvolver();
    room.buffer = roomImpulse(ctx, 1.4);
    const wet = ctx.createGain();
    wet.gain.value = 0.16;
    out.connect(room).connect(wet).connect(bus);
    // One second of white noise: the raw material for clicks, air and whooshes.
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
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
  src.start(t, Math.random() * 0.6, o.decay + 0.03);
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

// Thruster: a sub-bass swell (two detuned sines an octave apart, pitching up
// as the engine spools) under a band of noise whose filter opens and closes
// like air rushing past the hull. `dir` < 0 (reverse) sits a little lower;
// `gain` scales the whole burn (a light transit is ~0.5).
function thruster(c: AudioContext, t: number, dir: number, gain: number) {
  const base = dir < 0 ? 34 : 41;
  const dur = 1.5;
  const sub = c.createGain();
  sub.gain.setValueAtTime(0.0001, t);
  sub.gain.exponentialRampToValueAtTime(0.3 * gain, t + 0.32);
  sub.gain.exponentialRampToValueAtTime(0.12 * gain, t + 0.8);
  sub.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  sub.connect(out!);
  for (const [mul, detune, type] of [[1, 0, "sine"], [2, 7, "sine"], [3, -5, "triangle"]] as const) {
    const o = c.createOscillator();
    o.type = type;
    o.detune.value = detune;
    o.frequency.setValueAtTime(base * mul, t);
    o.frequency.exponentialRampToValueAtTime(base * mul * 1.45, t + 0.5);
    o.frequency.exponentialRampToValueAtTime(base * mul * 1.2, t + dur);
    const g = c.createGain();
    g.gain.value = mul === 1 ? 1 : mul === 2 ? 0.35 : 0.08;
    o.connect(g).connect(sub);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  // Whoosh: looped noise through a sweeping band-pass, then a low shelf of rumble.
  const src = c.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(160, t);
  bp.frequency.exponentialRampToValueAtTime(dir < 0 ? 900 : 1500, t + 0.42);
  bp.frequency.exponentialRampToValueAtTime(260, t + dur);
  const air = c.createGain();
  air.gain.setValueAtTime(0.0001, t);
  air.gain.exponentialRampToValueAtTime(0.11 * gain, t + 0.38);
  air.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.9);
  const rumble = c.createBiquadFilter();
  rumble.type = "lowpass";
  rumble.frequency.value = 120;
  const rg = c.createGain();
  rg.gain.setValueAtTime(0.0001, t);
  rg.gain.exponentialRampToValueAtTime(0.14 * gain, t + 0.25);
  rg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(air).connect(out!);
  src.connect(rumble).connect(rg).connect(out!);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
  // Ignition: a dry igniter click at the very start.
  burst(c, t, { type: "bandpass", freq: 1800, q: 3, peak: 0.05 * gain, decay: 0.012 });
}

// Sonar: a resonant ping (fundamental plus a slightly inharmonic overtone, so
// it rings like struck metal), a rising sweep harmonic for the LiDAR plane
// crossing the bay, and two quieter returns off the far wall.
function sonar(c: AudioContext, t: number, pan: number, gain: number) {
  const near = panner(c, pan);
  const ping = (at: number, g: number, dest: AudioNode) => {
    tone(c, at, { type: "sine", from: 1318, to: 1310, peak: 0.07 * g, attack: 0.003, decay: 1.1 }, dest);
    tone(c, at, { type: "sine", from: 2651, to: 2640, peak: 0.018 * g, attack: 0.002, decay: 0.45 }, dest);
    tone(c, at, { type: "sine", from: 659, to: 655, peak: 0.03 * g, attack: 0.004, decay: 0.7 }, dest);
  };
  burst(c, t, { type: "bandpass", freq: 4800, q: 9, peak: 0.05 * gain, decay: 0.01 }, near);
  ping(t, gain, near);
  // The sweep: a soft glide up two octaves, under the ring.
  tone(c, t + 0.02, { type: "triangle", from: 520, to: 2080, peak: 0.016 * gain, attack: 0.12, decay: 0.42 }, near);
  tone(c, t + 0.02, { type: "sine", from: 1040, to: 4160, peak: 0.006 * gain, attack: 0.12, decay: 0.32 }, near);
  ping(t + 0.24, gain * 0.32, panner(c, -pan * 0.7));
  ping(t + 0.5, gain * 0.12, panner(c, pan * 0.4));
}

// Relay: a hard armature transient, the contact closing and bouncing a few
// milliseconds later, and a low body thump from the relay's housing.
function relay(c: AudioContext, t: number, gain: number, pan: number) {
  const d = pan ? panner(c, pan) : out!;
  burst(c, t, { type: "highpass", freq: 5200, q: 0.8, peak: 0.07 * gain, decay: 0.004 }, d);
  burst(c, t + 0.001, { type: "bandpass", freq: 2300, q: 5, peak: 0.09 * gain, decay: 0.009 }, d);
  burst(c, t + 0.012, { type: "bandpass", freq: 3200, q: 6, peak: 0.035 * gain, decay: 0.006 }, d);
  burst(c, t + 0.019, { type: "bandpass", freq: 2900, q: 6, peak: 0.014 * gain, decay: 0.005 }, d);
  tone(c, t, { type: "sine", from: 150, to: 52, peak: 0.13 * gain, attack: 0.002, decay: 0.075 }, d);
  tone(c, t, { type: "triangle", from: 320, to: 180, peak: 0.03 * gain, attack: 0.001, decay: 0.03 }, d);
}

const voices: Record<Voice, (c: AudioContext, t: number, o: Opts) => void> = {
  // Soft mechanical tick: a narrow band of noise with a tiny pitched body.
  tick(c, t) {
    burst(c, t, { type: "bandpass", freq: 3600, q: 2.4, peak: 0.05, decay: 0.018 });
    tone(c, t, { type: "sine", from: 2000, to: 1400, peak: 0.012, attack: 0.001, decay: 0.02 });
    tone(c, t, { type: "sine", from: 180, to: 90, peak: 0.03, attack: 0.001, decay: 0.03 });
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
  // Radar tick: the LiDAR sweep starting. A short ping that drops a fifth over
  // a soft low knock, with a faint dry return a beat later.
  radar(c, t, o) {
    const near = panner(c, o.pan ?? 0);
    tone(c, t, { type: "sine", from: 1760, to: 1175, peak: 0.028, attack: 0.002, decay: 0.12 }, near);
    tone(c, t, { type: "sine", from: 220, to: 110, peak: 0.04, attack: 0.002, decay: 0.06 }, near);
    burst(c, t, { type: "bandpass", freq: 5200, q: 8, peak: 0.014, decay: 0.01 }, near);
    tone(c, t + 0.16, { type: "sine", from: 1760, to: 1175, peak: 0.008, attack: 0.002, decay: 0.1 }, near);
  },
  // Sonar ping + sweep harmonic: PULSE SCAN, SCAN STATION, station lock.
  sonar(c, t, o) { sonar(c, t, o.pan ?? 0, o.gain ?? 1); },
  // Multi-layer relay: HUD waypoints, project cards, packet injections.
  relay(c, t, o) { relay(c, t, o.gain ?? 1, o.pan ?? 0); },
  // Thruster swell: LAUNCH MISSION, HUD thrusters, transit between sectors.
  thrust(c, t, o) { thruster(c, t, o.pitch ?? 1, o.gain ?? 1); },
  // Decoded: a soft two-note rise (fifth to octave) over a warm sustained root.
  decoded(c, t) {
    tone(c, t, { type: "sine", from: 392, to: 392, peak: 0.04, attack: 0.02, decay: 0.5 });            // G4
    tone(c, t + 0.14, { type: "sine", from: 523.25, to: 523.25, peak: 0.045, attack: 0.02, decay: 1.1 }); // C5
    tone(c, t + 0.14, { type: "triangle", from: 1046.5, to: 1046.5, peak: 0.006, attack: 0.02, decay: 0.5 });
    tone(c, t, { type: "sine", from: 130.81, to: 130.81, peak: 0.035, attack: 0.05, decay: 1.4 });       // C3 body
    tone(c, t, { type: "sine", from: 65.41, to: 65.41, peak: 0.05, attack: 0.08, decay: 1.6 });          // C2 floor
  },
};

// Minimum gap per voice, so fast input never stacks into a buzz or a roar.
const gap: Record<Voice, number> = { tick: 40, toggle: 120, spatial: 90, detent: 28, chord: 400, radar: 300, sonar: 350, relay: 60, thrust: 650, decoded: 2000 };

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
    if (v === "tick" || v === "toggle" || v === "relay") play(v);
    else if (v === "thrust") play("thrust", { gain: 0.6 });
  });
}
