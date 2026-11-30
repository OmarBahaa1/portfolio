// Mission state: where the visitor is (sector + progress through it, mapped to
// a camera Z), and what they have explored. Pure DOM, no Three.js, so the HUD
// works even when WebGL is unavailable.
//
// EXPLORED = visited sectors + inspected sectors, 10% each. A sector is
// "inspected" by a deliberate interaction in it: a click, hovering a figure
// or card, a hero detection, a 3D beacon (all arrive as `dossier:inspect`).

import { SECTORS, SPACING, VIEW, chamberZ, sectorOfFolio, type SectorKey } from "./sectors";
import { sfx } from "./sfx";

export type Place = { sector: number; f: number; z: number };
export type MissionState = Place & { visited: boolean[]; inspected: boolean[]; explored: number; decoded: boolean };

const KEY = "mission";
const N = SECTORS.length;
const visited = new Array<boolean>(N).fill(false);
const inspected = new Array<boolean>(N).fill(false);
let decoded = false;

try {
  const s = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { v: boolean[]; i: boolean[]; d: boolean } | null;
  if (s) {
    s.v.forEach((b, k) => (visited[k] = !!b));
    s.i.forEach((b, k) => (inspected[k] = !!b));
    decoded = !!s.d;
  }
} catch {}

const save = () => {
  try { sessionStorage.setItem(KEY, JSON.stringify({ v: visited, i: inspected, d: decoded })); } catch {}
};

// ---------------------------------------------------------------------------
// Layout → place
// ---------------------------------------------------------------------------
let starts: number[] = [];
let end = 1;

export function measure() {
  const y = window.scrollY;
  starts = SECTORS.map((s) => {
    const el = document.querySelector<HTMLElement>(`[data-folio="${s.folios[0]}"]`);
    return el ? el.getBoundingClientRect().top + y : NaN;
  });
  // A missing folio inherits the previous start, so the sector is simply skipped.
  for (let i = 0; i < N; i++) if (!Number.isFinite(starts[i])) starts[i] = i ? starts[i - 1] : 0;
  end = document.documentElement.scrollHeight;
}

/** Scroll position that docks the craft at station i: the sector's first folio
 *  near the top of the viewport, its chamber in the hold zone. */
export function dockY(i: number) {
  if (!starts.length) measure();
  const k = Math.max(0, Math.min(N - 1, i));
  return k === 0 ? 0 : Math.max(0, Math.round(starts[k] - window.innerHeight * 0.2));
}

const ease = (x: number) => x * x * (3 - 2 * x);

// Hold near a chamber for most of its sector, then fly to the next one.
export function cameraZ(i: number, f: number) {
  const last = i === N - 1;
  const g = last ? f * 0.2 : f < 0.6 ? (f / 0.6) * 0.15 : 0.15 + ease((f - 0.6) / 0.4) * 0.85;
  return chamberZ(i) + VIEW - g * SPACING;
}

export function locate(scrollY = window.scrollY): Place {
  if (!starts.length) measure();
  const y = scrollY + window.innerHeight * 0.5;   // the eye line
  let i = 0;
  for (let k = 0; k < N; k++) if (starts[k] <= y) i = k;
  const a = starts[i];
  const b = i + 1 < N ? starts[i + 1] : end;
  const f = b > a ? Math.min(1, Math.max(0, (y - a) / (b - a))) : 0;
  return { sector: i, f, z: cameraZ(i, f) };
}

// ---------------------------------------------------------------------------
// Exploration
// ---------------------------------------------------------------------------
const explored = () =>
  Math.round(((visited.filter(Boolean).length + inspected.filter(Boolean).length) / (N * 2)) * 100);

let place: Place = { sector: 0, f: 0, z: cameraZ(0, 0) };
const listeners = new Set<(s: MissionState) => void>();

export const getState = (): MissionState => ({
  ...place, visited: [...visited], inspected: [...inspected], explored: explored(), decoded,
});

const notify = () => { const s = getState(); listeners.forEach((fn) => fn(s)); };

export function onMission(fn: (s: MissionState) => void) {
  listeners.add(fn);
  fn(getState());
  return () => listeners.delete(fn);
}

const checkDecoded = () => {
  if (decoded || explored() < 100) return;
  decoded = true;
  save();
  sfx.decoded();
  document.dispatchEvent(new CustomEvent("dossier:decoded"));
};

export function inspect(sector: number | SectorKey) {
  const i = typeof sector === "number" ? sector : SECTORS.findIndex((s) => s.key === sector);
  if (i < 0 || inspected[i]) return;
  inspected[i] = true;
  save();
  checkDecoded();
  notify();
}

let started = false;
export function startMission() {
  if (started) return;
  started = true;

  let queued = false;
  const update = () => {
    queued = false;
    const next = locate();
    const changed = next.sector !== place.sector || Math.abs(next.z - place.z) > 0.05;
    place = next;
    const fresh = !visited[place.sector];
    if (fresh) { visited[place.sector] = true; save(); checkDecoded(); }
    if (changed || fresh) notify();
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", () => { measure(); queue(); }, { passive: true });
  // Images and fonts settle the layout after load; re-measure when the page grows.
  if ("ResizeObserver" in window) new ResizeObserver(() => { measure(); queue(); }).observe(document.body);

  document.addEventListener("dossier:inspect", (e) => {
    const d = (e as CustomEvent<{ sector: number | SectorKey }>).detail;
    if (d) inspect(d.sector);
  });

  // Deliberate interactions inside a sector's folios count as inspecting it.
  const sectorOf = (el: Element | null) => sectorOfFolio(el?.closest<HTMLElement>("[data-folio]")?.dataset.folio);
  document.addEventListener("click", (e) => {
    if (!(e.target instanceof Element)) return;
    if (!e.target.closest("a, button, summary, input, label, [data-tilt]")) return;
    const i = sectorOf(e.target);
    if (i >= 0) inspect(i);
  });
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
    if (!e.target.closest("figure, [data-tilt], svg")) return;
    const i = sectorOf(e.target);
    if (i >= 0) inspect(i);
  });

  measure();
  update();
  notify();
}
