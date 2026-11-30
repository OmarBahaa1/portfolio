// Morph choreography for the page. As a folio arrives, its § header and
// content blocks emerge out of the incoming depth plane: scroll-linked
// interpolation of Z, rise, tilt and opacity (transform + opacity only), with
// the header's rule-line drawing across from its § mark. It runs on the same
// scroll as the camera flight (./mission maps scroll to Z), so a header
// settles as the world's morph core finishes reshaping into that sector.
//
// Elements are fully settled (no inline style at all) once their top is in
// the upper ~60% of the viewport, so copy being read is never transformed and
// 3D children (Lens Stack cards) are never flattened. No JS, or
// prefers-reduced-motion: nothing here runs and the page is static.

type Item = { el: HTMLElement; head: boolean; top: number; e: number };

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const html = document.documentElement;

const START = 1.0;    // begins as the element's top enters at the viewport bottom…
const END = 0.6;      // …and is settled by the time it reaches 60% down

export function startMorph() {
  const items: Item[] = [];
  const heads = [...document.querySelectorAll<HTMLElement>("[data-morph-head]")];
  heads.forEach((el) => items.push({ el, head: true, top: 0, e: -1 }));
  // Content blocks: the direct children of each folio's section, except the
  // header itself, anything that holds a header, and non-visual nodes.
  document.querySelectorAll<HTMLElement>(".folio-sheet:not(.is-open) > section > *").forEach((el) => {
    if (el.matches("[data-morph-head], dialog, template, script, style") || el.querySelector("[data-morph-head]")) return;
    items.push({ el, head: false, top: 0, e: -1 });
  });
  if (!items.length) return;

  let on = false;
  let queued = false;

  const clear = (it: Item) => {
    const s = it.el.style;
    s.transform = s.opacity = s.transition = s.willChange = "";
    s.removeProperty("--m");
    it.e = -1;
  };

  // Layout positions without our transforms (transforms would skew the rects).
  const measure = () => {
    for (const it of items) it.el.style.transform = "";
    const y = window.scrollY;
    for (const it of items) it.top = it.el.getBoundingClientRect().top + y;
    for (const it of items) it.e = -1;   // force a repaint of every item
  };

  const paint = () => {
    queued = false;
    if (!on) return;
    const vh = window.innerHeight;
    const y = window.scrollY;
    for (const it of items) {
      const top = it.top - y;
      const p = Math.min(1, Math.max(0, (vh * START - top) / (vh * (START - END))));
      const e = p * p * (3 - 2 * p);
      if (Math.abs(e - it.e) < 0.002 && it.e >= 0) continue;
      it.e = e;
      const s = it.el.style;
      if (e >= 0.999) {
        s.transform = s.opacity = s.willChange = s.transition = "";
        if (it.head) s.setProperty("--m", "1");
        it.el.classList.add("is-in");   // a settled .reveal stays visible
        continue;
      }
      const q = 1 - e;
      s.transition = "none";
      s.willChange = "transform, opacity";
      if (it.head) {
        s.setProperty("--m", e.toFixed(3));
        s.transform = `perspective(1200px) translate3d(0, ${(q * 44).toFixed(1)}px, ${(q * -360).toFixed(1)}px) rotateX(${(q * 9).toFixed(2)}deg)`;
        s.opacity = Math.min(1, e * 1.3).toFixed(3);
      } else {
        s.transform = `perspective(1400px) translate3d(0, ${(q * 60).toFixed(1)}px, ${(q * -240).toFixed(1)}px)`;
        s.opacity = e.toFixed(3);
      }
    }
  };
  const queue = () => { if (on && !queued) { queued = true; requestAnimationFrame(paint); } };

  const enable = () => {
    on = !reduce.matches;
    html.classList.toggle("morph-on", on);
    if (!on) { items.forEach(clear); return; }
    measure();
    paint();
  };

  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", () => { if (on) { measure(); paint(); } }, { passive: true });
  // Images, fonts and open <details> change the layout after load.
  if ("ResizeObserver" in window) {
    let pending = 0;
    new ResizeObserver(() => {
      if (!on) return;
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => { measure(); paint(); });
    }).observe(document.body);
  }
  reduce.addEventListener("change", enable);
  enable();
}
