// Lens Stack: a printed figure that lifts into layered depth when inspected.
//
//   <figure data-tilt="lens" data-tilt-sector="fieldwork" data-tilt-index="0">
//     <span class="lens-shadow"></span><span class="lens-sheet" data-depth="0"></span>
//     <div data-depth="24">…figure…</div>
//     <figcaption data-depth="40">…</figcaption>
//     <span data-depth="56">§2.1</span>
//   </figure>
//
// The controller only writes CSS custom properties (--rx, --ry, --lift, --nx,
// --ny); the stylesheet turns them into transforms, so every frame is
// transform/opacity only. Springs run in one shared rAF loop that stops as soon
// as every lens has settled.
//
// - Tilt + lift: precise pointers only (hover: hover + pointer: fine), and never
//   under prefers-reduced-motion.
// - Engagement (corner reticle, index tag, world pulse, mission inspect, relay
//   tick) works for every visitor, by hover or keyboard focus.
// - Without JS nothing changes: the figure is a flat, readable figure.
//
// Events: `world:pulse` { sector, index } on engage and { sector, index: -1 }
// on release; `dossier:inspect` { sector } on engage.

import { sfx } from "./sfx";

const MAX_TILT = 6;          // degrees
const STIFF = 190;           // spring stiffness
const DAMP = 22;             // spring damping (slightly under critical: a soft settle)
const EPS = 0.0005;

type Spring = { x: number; v: number; t: number };
type Lens = {
  el: HTMLElement;
  sector: string;
  index: number;
  rx: Spring; ry: Spring; lift: Spring;
  hover: boolean; focus: boolean; engaged: boolean;
  rect: DOMRect | null; rectY: number;
};

const spring = (): Spring => ({ x: 0, v: 0, t: 0 });
const step = (s: Spring, dt: number) => {
  s.v += (STIFF * (s.t - s.x) - DAMP * s.v) * dt;
  s.x += s.v * dt;
  return Math.abs(s.t - s.x) > EPS || Math.abs(s.v) > EPS;
};

const live = new Set<Lens>();
let raf = 0;
let last = 0;

const paint = (l: Lens) => {
  const st = l.el.style;
  st.setProperty("--rx", `${l.rx.x.toFixed(3)}deg`);
  st.setProperty("--ry", `${l.ry.x.toFixed(3)}deg`);
  st.setProperty("--lift", Math.max(0, l.lift.x).toFixed(4));
  // Normalised light direction (-1..1) for the sheen and the shadow shift.
  st.setProperty("--nx", (l.ry.x / MAX_TILT).toFixed(4));
  st.setProperty("--ny", (-l.rx.x / MAX_TILT).toFixed(4));
};

const frame = (now: number) => {
  const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
  last = now;
  for (const l of live) {
    const moving = [step(l.rx, dt), step(l.ry, dt), step(l.lift, dt)].some(Boolean);
    if (!moving) {
      l.rx.x = l.rx.t; l.ry.x = l.ry.t; l.lift.x = l.lift.t;
      l.rx.v = l.ry.v = l.lift.v = 0;
      live.delete(l);
    }
    paint(l);
  }
  raf = live.size && !document.hidden ? requestAnimationFrame(frame) : 0;
};

const kick = (l: Lens) => {
  live.add(l);
  if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
};

const emit = (name: string, detail: unknown) => document.dispatchEvent(new CustomEvent(name, { detail }));

let booted = false;

export function initTilt(root: ParentNode = document) {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motion = () => fine.matches && !reduce.matches;

  const all: Lens[] = [];
  const counters = new Map<string, number>();

  root.querySelectorAll<HTMLElement>('[data-tilt="lens"]').forEach((el) => {
    if (el.dataset.tiltBound) return;
    el.dataset.tiltBound = "";
    const sector = el.dataset.tiltSector ?? "fieldwork";
    const auto = counters.get(sector) ?? 0;
    counters.set(sector, auto + 1);
    const index = el.dataset.tiltIndex ? Number(el.dataset.tiltIndex) : auto;
    const l: Lens = {
      el, sector, index,
      rx: spring(), ry: spring(), lift: spring(),
      hover: false, focus: false, engaged: false,
      rect: null, rectY: 0,
    };
    all.push(l);

    const sync = () => {
      const on = l.hover || l.focus;
      // Lift for hover and focus alike; tilt only follows a hovering pointer.
      l.lift.t = on && motion() ? 1 : 0;
      if (!l.hover || !motion()) l.rx.t = l.ry.t = 0;
      kick(l);
      if (on === l.engaged) return;
      l.engaged = on;
      el.classList.toggle("is-engaged", on);
      if (on) {
        sfx.relay();
        emit("world:pulse", { sector, index });
        emit("dossier:inspect", { sector });
      } else {
        emit("world:pulse", { sector, index: -1 });
      }
    };

    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      l.hover = true;
      l.rect = el.getBoundingClientRect();
      l.rectY = window.scrollY;
      sync();
    });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || !l.hover || !l.rect || !motion()) return;
      // Over an orbitable 3D stage the sheet levels out, so dragging never fights the tilt.
      if (e.target instanceof Element && e.target.closest("[data-tilt-hold]")) {
        if (l.rx.t || l.ry.t) { l.rx.t = l.ry.t = 0; kick(l); }
        return;
      }
      // Rect cached on enter (the tilted box would feed back), corrected for scroll.
      const r = l.rect;
      const top = r.top - (window.scrollY - l.rectY);
      const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - top) / r.height) * 2 - 1));
      l.ry.t = nx * MAX_TILT;
      l.rx.t = -ny * MAX_TILT;
      kick(l);
    }, { passive: true });
    el.addEventListener("pointerleave", () => { l.hover = false; l.rect = null; sync(); });
    el.addEventListener("focusin", () => { l.focus = true; sync(); });
    el.addEventListener("focusout", (e) => {
      if (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) return;
      l.focus = false;
      sync();
    });
    el.classList.toggle("lens-live", motion());
  });

  // Media changes (a mouse plugged in, reduced motion toggled) re-evaluate every lens.
  const refresh = () => all.forEach((l) => {
    l.el.classList.toggle("lens-live", motion());
    if (!motion()) { l.rx.t = l.ry.t = l.lift.t = 0; kick(l); }
  });
  fine.addEventListener("change", refresh);
  reduce.addEventListener("change", refresh);

  if (!booted) {
    booted = true;
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && live.size && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
  }
}
