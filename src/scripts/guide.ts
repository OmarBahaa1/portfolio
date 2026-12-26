// Where the guide (Omar's portrait) stands and what it says. It fills the hero
// slot, shrinks into the corner as that slot leaves the screen, and grows back in
// the contact slot. It leans toward the cursor, or with the scroll on touch, and
// reacts when clicked. The loop sleeps when nothing moves. With reduced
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
  const lean = { x: 0, y: 0, toX: 0, toY: 0 };
  let live = false, off = false, section = "top", project = "", hush = 0, near = 1, moved = true, last = 0, raf = 0;
  try { off = localStorage.getItem("guide") === "off"; } catch {}

  // --- Words ---------------------------------------------------------------
  const say = (text: string | undefined, ms = 6000) => {
    clearTimeout(hush);
    if (!text || (off && section !== "top")) { bubble.classList.remove("is-on"); return; }
    bubble.textContent = text;
    bubble.classList.add("is-on");
    moved = true;
    ask();
    // In the hero there is always something to say, so a reply gives way to the greeting.
    if (ms) hush = window.setTimeout(() => (section === "top" ? speak() : bubble.classList.remove("is-on")), ms);
  };
  const speak = () => say(project ? lines.projects[project] : lines.sections[section], section === "top" ? 0 : innerWidth < 768 ? 3500 : 5000);
  const enter = (id: string) => {
    if (id === section) return;
    section = id;
    speak();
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
    if (moved) moved = place(dt);
    const k = 1 - Math.exp(-dt * 9);
    lean.x += (lean.toX - lean.x) * k;
    lean.y += (lean.toY - lean.y) * k;
    const leaning = Math.abs(lean.toX - lean.x) + Math.abs(lean.toY - lean.y) > 0.004;
    if (!leaning) { lean.x = lean.toX; lean.y = lean.toY; }
    stage.style.setProperty("--tx", lean.x.toFixed(4));
    stage.style.setProperty("--ty", lean.y.toFixed(4));
    if (moved || leaning) ask();
    else last = 0;
  };
  const ask = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
  const replace = () => { moved = true; ask(); };
  addEventListener("scroll", replace, { passive: true });
  addEventListener("resize", replace, { passive: true });
  document.addEventListener("visibilitychange", () => { last = 0; replace(); });

  // --- Life ----------------------------------------------------------------
  const body = $("[data-guide-hop]")!;
  const rings = [...stage.querySelectorAll<HTMLElement>("[data-guide-ring]")];
  const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  const EASE_IN_OUT = "cubic-bezier(0.45, 0, 0.3, 1)";
  const act = (frames: Keyframe[], duration: number) => {
    if (calm) return;
    body.getAnimations().forEach((a) => a instanceof CSSTransition || a.cancel());
    body.animate(frames, { duration, easing: EASE_IN_OUT });
  };
  const hop = () => act([
    { transform: "none" },
    { transform: "scale(1.04, 0.95)", offset: 0.14 },
    { transform: "translateY(-34px) scale(0.98, 1.04)", offset: 0.42 },
    { transform: "scale(1.04, 0.96)", offset: 0.7 },
    { transform: "scale(0.99, 1.01)", offset: 0.86 },
    { transform: "none" },
  ], 760);
  const reactions = [
    hop,
    // Squish
    () => act([{ transform: "none" }, { transform: "scale(1.09, 0.88)", offset: 0.22 }, { transform: "scale(0.95, 1.06)", offset: 0.48 }, { transform: "scale(1.02, 0.98)", offset: 0.74 }, { transform: "none" }], 720),
    // Wobble
    () => act([{ transform: "none" }, { transform: "rotate(-5deg)", offset: 0.18 }, { transform: "rotate(4deg)", offset: 0.4 }, { transform: "rotate(-2.4deg)", offset: 0.62 }, { transform: "rotate(1deg)", offset: 0.82 }, { transform: "none" }], 900),
    // Look both ways
    () => act([{ transform: "perspective(900px)" }, { transform: "perspective(900px) rotateY(-26deg) translateX(-10px)", offset: 0.3 }, { transform: "perspective(900px) rotateY(24deg) translateX(10px)", offset: 0.66 }, { transform: "perspective(900px)" }], 1000),
    // Lean in for a closer look
    () => act([{ transform: "none" }, { transform: "scale(1.1) rotate(2deg)", offset: 0.4 }, { transform: "scale(1.1) rotate(2deg)", offset: 0.62 }, { transform: "none" }], 900),
  ];
  const pulse = () => {
    if (calm) return;
    rings.forEach((r, i) => r.animate([{ opacity: 0, transform: "scale(0.55)" }, { opacity: 0.55, transform: "scale(0.75)", offset: 0.25 }, { opacity: 0, transform: "scale(1.25)" }], { duration: 1100, delay: i * 160, easing: EASE }));
  };
  /** Hands out a list in random order and never repeats itself straight away. */
  const shuffle = <T>(list: T[]) => {
    let bag: T[] = [], before: T | undefined;
    return () => {
      if (!bag.length) bag = [...list].sort(() => Math.random() - 0.5);
      if (bag.length > 1 && bag.at(-1) === before) bag.reverse();
      return (before = bag.pop()!);
    };
  };
  const nextReaction = shuffle(reactions), nextLine = shuffle(lines.pokes);

  if (!calm) {
    const face = (x: number, y: number) => {
      lean.toX = clamp((x - middle[0]) / (innerWidth * 0.5), -1, 1);
      lean.toY = clamp((y - middle[1]) / (innerHeight * 0.6), -1, 1);
      ask();
    };
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      addEventListener("pointermove", (e) => face(e.clientX, e.clientY), { passive: true });
      document.documentElement.addEventListener("pointerleave", () => { lean.toX = lean.toY = 0; ask(); });
    } else {
      // Touch: lean with the scroll, look at a tap, then settle.
      let was = scrollY, rest = 0;
      const settle = () => { clearTimeout(rest); rest = window.setTimeout(() => { lean.toX = lean.toY = 0; ask(); }, 260); };
      addEventListener("scroll", () => { const by = scrollY - was; was = scrollY; lean.toY = clamp(by / 40, -0.9, 0.9); lean.toX = clamp(-by / 60, -0.7, 0.7); settle(); }, { passive: true });
      addEventListener("pointerdown", (e) => { face(e.clientX, e.clientY); settle(); }, { passive: true });
    }
  }

  // --- Controls ------------------------------------------------------------
  const label = () => { toggle.setAttribute("aria-label", off ? lines.show : lines.hide); toggle.title = off ? lines.show : lines.hide; };
  toggle.addEventListener("click", () => {
    off = !off;
    try { localStorage.setItem("guide", off ? "off" : "on"); } catch {}
    label();
    speak();
    if (!off) hop();
    replace();
  });
  $("[data-guide-poke]")?.addEventListener("click", () => {
    nextReaction()();
    pulse();
    say(nextLine(), 3800);
    if (!calm) bubble.animate([{ scale: 0.9 }, { scale: 1.03, offset: 0.5 }, { scale: 1 }], { duration: 420, easing: EASE });
  });
  // Other scripts talk to the guide through one event.
  document.addEventListener("guide", (e) => {
    const { project: id, cheer } = (e as CustomEvent<{ project?: string; cheer?: boolean }>).detail;
    if (id !== undefined && id !== project) { project = id; speak(); }
    if (cheer) { hop(); pulse(); }
  });

  label();
  speak();
  ask();
  if (calm) return;
  // Take over from the still pictures only when the moving one is ready to paint.
  const pictures = [...stage.querySelectorAll("img")];
  pictures.forEach((img) => { img.loading = "eager"; });
  const opened = document.documentElement.classList.contains("opening") ? new Promise((r) => document.addEventListener("opened", r, { once: true })) : null;
  Promise.all([opened, ...pictures.map((img) => img.decode())]).then(() => {
    live = true;
    place(0);
    // Rehearse once, too faint to see, while the still picture holds the place. The
    // first tilt and pulse make the graphics card pause, so that happens here.
    stage.style.opacity = "0.004";
    lean.x = 1; lean.y = -1;
    reactions[3]();
    pulse();
    ask();
    setTimeout(() => {
      stage.style.opacity = "";
      document.documentElement.classList.add("guide-live");
    }, 900);
  }, () => {});
}
