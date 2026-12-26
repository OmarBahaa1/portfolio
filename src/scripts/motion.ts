// Page wide motion: reveals, the progress line, word by word reading, the
// current nav link, magnetic buttons and tilting pictures. Scripts write CSS
// variables and the easing lives in CSS. Scroll work runs once a frame at most.

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
const all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];

function reveals() {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  all("[data-reveal]").forEach((el) => io.observe(el));
}

function currentLink() {
  const links = all("[data-nav]");
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => (a.dataset.nav === e.target.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  }), { rootMargin: "-50% 0px -49% 0px" });
  all("[data-guide-section]").forEach((s) => io.observe(s));
}

function onScroll() {
  const progress = document.querySelector<HTMLElement>("[data-progress]");
  let words = calm ? [] : all("[data-word]");
  let queued = false;
  const update = () => {
    queued = false;
    const room = document.documentElement.scrollHeight - innerHeight;
    progress?.style.setProperty("--p", String(room > 0 ? Math.min(1, scrollY / room) : 0));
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

/** Writes the cursor's place in the element, from -1 to 1, into two variables. */
function follow(el: HTMLElement, a: string, b: string, write: (x: number, y: number) => [string, string]) {
  let raf = 0;
  el.addEventListener("pointermove", (e) => {
    raf ||= requestAnimationFrame(() => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const [u, v] = write(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
      el.style.setProperty(a, u);
      el.style.setProperty(b, v);
    });
  });
  el.addEventListener("pointerleave", () => { cancelAnimationFrame(raf); raf = 0; el.style.removeProperty(a); el.style.removeProperty(b); });
}

export function initMotion() {
  reveals();
  currentLink();
  onScroll();
  if (calm || !mouse) return;
  all("[data-magnetic]").forEach((el) => follow(el, "--mx", "--my", (x, y) => [`${x * 5}px`, `${y * 4}px`]));
  all("[data-tilt]").forEach((el) => follow(el, "--ry", "--rx", (x, y) => [`${x * 4}deg`, `${y * -4}deg`]));
}
