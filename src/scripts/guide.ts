// Where the guide (Omar's portrait) stands and what it says. It fills the hero
// slot, shrinks into the corner as that slot leaves the screen, and grows back in
// the contact slot. Floating and tilting are CSS; this file only sets the place,
// two tilt variables and the words, and sleeps when nothing moves. With reduced
// motion the slots keep their still pictures and only the corner one appears.

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const smooth = (n: number) => { const x = clamp(n); return x * x * (3 - 2 * x); };
const W = 520, H = 569; // the stage in Guide.astro

export function initGuide() {
  const root = $("[data-guide]");
  const hero = $("[data-guide-slot='hero']");
  const contact = $("[data-guide-slot='contact']");
  if (!root || !hero || !contact) return;
  const stage = $("[data-guide-stage]")!;
  const bubble = $("[data-guide-bubble]")!, toggle = $<HTMLButtonElement>("[data-guide-toggle]")!;
  const lines = JSON.parse(root.dataset.guide!) as { sections: Record<string, string>; projects: Record<string, string>; pokes: string[]; hide: string; show: string };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let middle = [0, 0];
  let live = false, off = false, section = "top", project = "", poked = 0, hush = 0, near = 1, last = 0, raf = 0;
  try { off = localStorage.getItem("guide") === "off"; } catch {}

  // --- Words ---------------------------------------------------------------
  const say = (text: string | undefined, ms = 6000) => {
    clearTimeout(hush);
    if (!text || (off && section !== "top")) { bubble.classList.remove("is-on"); return; }
    bubble.textContent = text;
    bubble.classList.add("is-on");
    if (ms) hush = window.setTimeout(() => bubble.classList.remove("is-on"), ms);
  };
  const speak = () => say(project ? lines.projects[project] : lines.sections[section], section === "top" ? 0 : innerWidth < 768 ? 3500 : 5000);
  const enter = (id: string) => {
    if (id === section) return;
    section = id;
    speak();
    ask();
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) enter(e.target.id); }), { rootMargin: "-50% 0px -49% 0px" });
  document.querySelectorAll("[data-guide-section]").forEach((s) => io.observe(s));

  // --- Place ---------------------------------------------------------------
  const place = (dt: number) => {
    const small = innerWidth < 768;
    const dockH = small ? 104 : 156, dockW = (dockH * W) / H;
    const dock = { x: root.clientWidth - dockW - (small ? 4 : 16), y: innerHeight - dockH, w: dockW };
    const a = hero.getBoundingClientRect(), b = contact.getBoundingClientRect();
    const inHero = smooth((a.top + a.height * 0.6 - 56) / (a.height * 0.6));
    const inContact = smooth((innerHeight - b.top - b.height * 0.15) / (b.height * 0.55));
    const slot = inContact > 0 ? b : a;
    const want = Math.max(inHero, inContact);
    near = live && dt ? near + (want - near) * (1 - Math.exp(-dt * 14)) : want;
    if (Math.abs(want - near) < 0.002) near = want;
    if (!live) near = Math.round(near);
    const docked = near < 0.4;
    const x = dock.x + (slot.left - dock.x) * near, y = dock.y + (slot.top - dock.y) * near;
    const w = dock.w + (slot.width - dock.w) * near, h = (w * H) / W;
    stage.style.transform = `translate(${x}px, ${y}px) scale(${w / W})`;
    root.classList.toggle("is-docked", docked);
    root.classList.toggle("is-off", off);
    // Without motion the contact picture stays put, so the corner one makes way for it.
    root.classList.toggle("is-doubled", !live && b.top < innerHeight);
    // The bubble sits beside the head, with its corner toward the figure.
    const bx = Math.max(bubble.offsetWidth + 12, x + w * 0.24), by = Math.max(72 + bubble.offsetHeight, y + h * (docked ? 0.28 : 0.2));
    bubble.style.transform = `translate(${bx}px, ${by}px) translate(-100%, -100%)`;
    bubble.classList.toggle("is-away", section === "contact" || inContact > 0.1);
    middle = [x + w / 2, y + h * 0.3];
    return near !== want;
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (place(dt)) ask();
    else last = 0;
  };
  const ask = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask, { passive: true });
  document.addEventListener("visibilitychange", () => { last = 0; ask(); });

  // --- Life ----------------------------------------------------------------
  const body = $("[data-guide-hop]")!;
  const hop = () => {
    if (calm) return;
    body.animate([{ transform: "none" }, { transform: "translateY(-18px) scale(0.99, 1.02)", offset: 0.35 }, { transform: "translateY(0) scale(1.015, 0.985)", offset: 0.7 }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  };
  if (!calm && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let queued = false;
    addEventListener("pointermove", (e) => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        stage.style.setProperty("--tx", clamp((e.clientX - middle[0]) / (innerWidth * 0.5), -1, 1).toFixed(3));
        stage.style.setProperty("--ty", clamp((e.clientY - middle[1]) / (innerHeight * 0.6), -1, 1).toFixed(3));
      });
    }, { passive: true });
  }

  // --- Controls ------------------------------------------------------------
  const label = () => { toggle.setAttribute("aria-label", off ? lines.show : lines.hide); toggle.title = off ? lines.show : lines.hide; };
  toggle.addEventListener("click", () => {
    off = !off;
    try { localStorage.setItem("guide", off ? "off" : "on"); } catch {}
    label();
    speak();
    if (!off) hop();
    ask();
  });
  $("[data-guide-poke]")?.addEventListener("click", () => {
    hop();
    say(lines.pokes[poked++ % lines.pokes.length], 3500);
  });
  // Other scripts talk to the guide through one event.
  document.addEventListener("guide", (e) => {
    const { project: id, cheer } = (e as CustomEvent<{ project?: string; cheer?: boolean }>).detail;
    if (id !== undefined && id !== project) { project = id; speak(); }
    if (cheer) hop();
    ask();
  });

  label();
  speak();
  ask();
  if (calm) return;
  // Take over from the still pictures only when the moving one is ready to paint.
  const pictures = [...stage.querySelectorAll("img")];
  pictures.forEach((img) => { img.loading = "eager"; });
  Promise.all(pictures.map((img) => img.decode())).then(() => {
    live = true;
    place(0);
    document.documentElement.classList.add("guide-live");
  }, () => {});
}
