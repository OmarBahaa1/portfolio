// Page wide motion: reveals, scroll progress, parallax, word by word reading,
// magnetic controls and tilting prints. Everything writes CSS variables, and the
// easing lives in CSS. Scroll work runs once per frame at most.

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
const all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];

function reveals() {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  all("[data-reveal]").forEach((el) => io.observe(el));
}

function onScroll() {
  const progress = document.querySelector<HTMLElement>("[data-progress]");
  const drift = calm ? [] : all("[data-parallax]");
  let words = calm ? [] : all("[data-word]");
  let queued = false;
  const update = () => {
    queued = false;
    const y = scrollY, room = document.documentElement.scrollHeight - innerHeight;
    progress?.style.setProperty("--p", String(room > 0 ? Math.min(1, y / room) : 0));
    if (y < innerHeight * 1.5) for (const el of drift) el.style.translate = `0 ${y * Number(el.dataset.parallax)}px`;
    // Words turn from pencil to ink as they pass a line 78% down the screen.
    const line = innerHeight * 0.78;
    const tops = words.map((w) => { const r = w.getBoundingClientRect(); return r.top + r.left * 0.12; });
    words = words.filter((w, i) => tops[i] > line || (w.classList.add("is-read"), false));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask, { passive: true });
  update();
}

/** Calls back with the cursor's place in the element, from -1 to 1. */
function follow(el: HTMLElement, move: (x: number, y: number, r: DOMRect) => void, leave: () => void) {
  let raf = 0;
  el.addEventListener("pointermove", (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = el.getBoundingClientRect();
      move(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1, r);
    });
  });
  el.addEventListener("pointerleave", () => { cancelAnimationFrame(raf); raf = 0; leave(); });
}

export function initMotion() {
  reveals();
  onScroll();
  if (calm || !mouse) return;
  const clear = (el: HTMLElement, ...names: string[]) => () => names.forEach((n) => el.style.removeProperty(n));
  all("[data-magnetic]").forEach((el) => follow(el, (x, y) => {
    el.style.setProperty("--mx", `${x * 6}px`);
    el.style.setProperty("--my", `${y * 5}px`);
  }, clear(el, "--mx", "--my")));
  all("[data-tilt]").forEach((el) => follow(el, (x, y) => {
    el.style.setProperty("--ry", `${x * 5}deg`);
    el.style.setProperty("--rx", `${y * -5}deg`);
  }, clear(el, "--rx", "--ry")));
}
