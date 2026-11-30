// Craft piloting. The page scroll *is* the craft's position along the flight
// (mission.ts maps it to camera Z), so thrust drives the scroll with inertia
// and the world, HUD and folios can never drift apart. The mouse wheel, the
// scrollbar and touch keep working untouched; any of them takes over at once.
//
// - Hold W / S, or ArrowDown / ArrowUp, or a HUD thruster: accelerate deeper /
//   back. Release: coast to a stop. Arrows keep their page direction (down is
//   deeper), so nothing surprises a visitor who just wants to scroll.
// - Tap a HUD thruster: autopilot glides to the next / previous station dock.
// - prefers-reduced-motion: no inertia; W / S and thrusters jump station to
//   station, and the arrow keys are left to the browser.
//
// Events: `pilot:thrust` { dir: -1 | 0 | 1 } whenever thrust input changes.

import { SECTORS } from "./sectors";
import { dockY, locate } from "./mission";

const ACCEL = 2600;      // px/s² under thrust
const VMAX = 2200;       // px/s
const COAST = 3.0;       // 1/s drag once thrust is released
const SPRING = 22;       // autopilot stiffness (critically damped)

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const N = SECTORS.length;

let y = 0;               // the craft's float position (scrollY has whole pixels)
let v = 0;
let wrote = -1;          // scrollY right after our last write
let target = NaN;        // autopilot destination
let raf = 0;
let last = 0;
const keys = new Set<string>();
const holds = new Map<number, number>();   // pointerId → dir
let sent = 0;

const thrust = () => {
  let d = 0;
  for (const k of keys) d += k === "fwd" ? 1 : -1;
  for (const h of holds.values()) d += h;
  return Math.sign(d);
};
const announce = () => {
  const d = thrust();
  if (d === sent) return;
  sent = d;
  document.dispatchEvent(new CustomEvent("pilot:thrust", { detail: { dir: d } }));
};

const maxY = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
const write = (to: number) => {
  window.scrollTo({ top: to, behavior: "instant" as ScrollBehavior });
  wrote = window.scrollY;
};

const frame = (now: number) => {
  raf = 0;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // Wheel, scrollbar, touch or an anchor jump since our last write: they win.
  if (wrote >= 0 && Math.abs(window.scrollY - wrote) > 2) {
    y = window.scrollY;
    target = NaN;
    if (!thrust()) v = 0;
  }
  const d = thrust();
  if (d) {
    target = NaN;
    v = Math.max(-VMAX, Math.min(VMAX, v + d * ACCEL * dt));
  } else if (!Number.isNaN(target)) {
    v += (SPRING * (target - y) - 2 * Math.sqrt(SPRING) * v) * dt;
    v = Math.max(-VMAX * 1.6, Math.min(VMAX * 1.6, v));
    if (Math.abs(target - y) < 1 && Math.abs(v) < 12) { y = target; v = 0; target = NaN; }
  } else {
    v *= Math.exp(-COAST * dt);
  }
  y += v * dt;
  const top = maxY();
  if (y <= 0 || y >= top) { y = Math.max(0, Math.min(top, y)); v = 0; if (!d) target = NaN; }
  write(y);
  if (d || !Number.isNaN(target) || Math.abs(v) > 6) raf = requestAnimationFrame(frame);
  else { v = 0; wrote = -1; }
};

const run = () => {
  if (raf) return;
  if (wrote < 0) y = window.scrollY;
  last = performance.now();
  raf = requestAnimationFrame(frame);
};

/** Station the craft would step to from here in direction dir. */
const stepTarget = (dir: number) => {
  const { sector } = locate();
  const here = dockY(sector);
  const sy = Number.isNaN(target) ? window.scrollY : target;
  if (dir > 0) return sy < here - 4 ? sector : Math.min(N - 1, sector + 1);
  return sy > here + 4 ? sector : Math.max(0, sector - 1);
};

/** Glide (or, under reduced motion, jump) to the next / previous station. */
export function step(dir: number) {
  const to = dockY(stepTarget(dir));
  if (reduce.matches) { write(to); wrote = -1; return; }
  target = Math.min(maxY(), to);
  run();
}

const thrustKey = (e: KeyboardEvent): "fwd" | "rev" | null => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === "w" || k === "ArrowDown") return "fwd";
  if (k === "s" || k === "ArrowUp") return "rev";
  return null;
};
const ignored = (e: KeyboardEvent) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return true;
  const t = e.target instanceof Element ? e.target : null;
  return !!t?.closest("input, textarea, select, [contenteditable]:not([contenteditable='false']), [data-orbit], [role='dialog'], [role='menu'], [role='listbox']");
};

let started = false;
export function startPilot() {
  if (started) return;
  started = true;

  window.addEventListener("keydown", (e) => {
    const dir = thrustKey(e);
    if (!dir || ignored(e)) return;
    if (reduce.matches) {
      if (e.key.startsWith("Arrow")) return;      // native scrolling
      e.preventDefault();
      if (!e.repeat) step(dir === "fwd" ? 1 : -1);
      return;
    }
    e.preventDefault();
    if (keys.has(dir)) return;
    keys.add(dir);
    announce();
    run();
  });
  const up = (e: KeyboardEvent) => {
    const dir = thrustKey(e);
    if (dir && keys.delete(dir)) announce();
  };
  window.addEventListener("keyup", up);
  window.addEventListener("blur", () => { keys.clear(); holds.clear(); announce(); });

  // HUD thrusters: [data-thrust="1" | "-1"]. Hold = thrust, tap = station step.
  document.querySelectorAll<HTMLButtonElement>("[data-thrust]").forEach((b) => {
    const dir = Number(b.dataset.thrust) > 0 ? 1 : -1;
    let downAt = 0;
    b.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      downAt = performance.now();
      b.setPointerCapture(e.pointerId);
      if (reduce.matches) return;
      holds.set(e.pointerId, dir);
      announce();
      run();
    });
    const end = (e: PointerEvent) => {
      if (!downAt) return;
      const tap = performance.now() - downAt < 220;
      downAt = 0;
      holds.delete(e.pointerId);
      announce();
      if (tap || reduce.matches) step(dir);
    };
    b.addEventListener("pointerup", end);
    b.addEventListener("pointercancel", (e) => { downAt = 0; holds.delete(e.pointerId); announce(); });
    // Keyboard activation (Enter / Space) steps one station.
    b.addEventListener("click", (e) => { if (e.detail === 0) step(dir); });
  });
}
