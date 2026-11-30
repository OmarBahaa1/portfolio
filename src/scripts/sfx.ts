// Mission telemetry sounds. A thin layer over the procedural Web Audio engine
// in ./sound (no audio files): the same SFX switch, the same unlock-on-click
// rule. Anything not caused by a click is `passive`, so it only plays once the
// visitor has turned SFX on with a click, never starting audio on its own.

import { play, isSoundOn, setSound } from "./sound";

export { isSoundOn, setSound };

export const sfx = {
  /** Soft radar tick: the LiDAR sweep starting, or a beacon pulse. pan: -1..1 */
  radar: (pan = 0) => play("radar", { passive: true, pan }),
  /** Mechanical relay: HUD waypoints, card hover (passive), or a click. */
  relay: (passive = true) => play("relay", { passive, gain: passive ? 0.75 : 1 }),
  /** Diagram data packet: a full relay plus a light ping when injected (a
   *  click), then a light relay each time it drops through a layer. */
  packet: (hop = false) =>
    hop
      ? play("relay", { passive: true, gain: 0.55 })
      : (play("relay", { passive: false, gain: 1.1 }), play("sonar", { passive: false, gain: 0.35 })),
  /** Sonar ping + sweep harmonic: PULSE SCAN and SCAN STATION clicks. */
  scan: () => play("sonar", { passive: false, pan: 0 }),
  /** Station lock: a quieter sonar ping as the craft enters a hold zone. */
  lock: () => play("sonar", { passive: true, gain: 0.45 }),
  /** Thruster swell + whoosh. dir: 1 forward, -1 reverse. From a click or key. */
  thrust: (dir = 1, passive = false) => play("thrust", { passive, pitch: dir, gain: 1 }),
  /** A lighter burn as the craft crosses into a new sector (scroll-driven). */
  transit: (dir = 1) => play("thrust", { passive: true, pitch: dir, gain: 0.45 }),
  /** Warm confirmation: 100% dossier decoded. */
  decoded: () => play("decoded", { passive: true }),
};
