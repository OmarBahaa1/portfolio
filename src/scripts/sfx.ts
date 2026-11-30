// Mission telemetry sounds. A thin layer over the procedural Web Audio engine
// in ./sound (no audio files): the same SFX switch, the same unlock-on-click
// rule. Anything not caused by a click is `passive`, so it only plays once the
// visitor has turned SFX on with a click, never starting audio on its own.

import { play, isSoundOn, setSound } from "./sound";

export { isSoundOn, setSound };

export const sfx = {
  /** Soft radar tick: the LiDAR sweep starting, or a beacon pulse. pan: -1..1 */
  radar: (pan = 0) => play("radar", { passive: true, pan }),
  /** Tactile relay click: HUD waypoints, card hover. */
  relay: (passive = true) => play("relay", { passive }),
  /** Warm confirmation: 100% dossier decoded. */
  decoded: () => play("decoded", { passive: true }),
};
