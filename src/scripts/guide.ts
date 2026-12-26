// Where the guide stands and what it says. It fills the hero slot, shrinks into
// the corner as that slot leaves the screen, and grows back in the contact slot.
// With reduced motion, no WebGL or data saver, still pictures take its place.
import type { Pose } from "./character";

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const smooth = (n: number) => { const x = clamp(n); return x * x * (3 - 2 * x); };
const POSE: Record<string, [Pose, number]> = { top: ["rest", 0], work: ["laptop", -0.25], experience: ["present", -0.3], about: ["rest", -0.3], contact: ["letter", 0.2] };
const W = 420, H = 540;

export function initGuide() {
  const root = $("[data-guide]");
  const hero = $("[data-guide-slot='hero']");
  const contact = $("[data-guide-slot='contact']");
  if (!root || !hero || !contact) return;
  const stage = $("[data-guide-stage]")!, canvas = $<HTMLCanvasElement>("[data-guide-canvas]")!;
  const bubble = $("[data-guide-bubble]")!, toggle = $<HTMLButtonElement>("[data-guide-toggle]")!;
  const lines = JSON.parse(root.dataset.guide!) as { sections: Record<string, string>; projects: Record<string, string>; pokes: string[]; hide: string; show: string };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

  let figure: ReturnType<typeof import("./character").createCharacter> | null = null;
  let off = false, section = "top", project = "", poked = 0, hush = 0, near = 1, last = 0, raf = 0;
  let mx = innerWidth * 0.3, my = innerHeight * 0.5;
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
    figure?.pose(...POSE[id]);
    if (id === "top" || id === "contact") figure?.wave();
    speak();
    ask();
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) enter(e.target.id); }), { rootMargin: "-50% 0px -49% 0px" });
  document.querySelectorAll("[data-guide-section]").forEach((s) => io.observe(s));

  // --- Place ---------------------------------------------------------------
  const place = (dt: number) => {
    const small = innerWidth < 768;
    const dockH = small ? 112 : 176, dockW = (dockH * W) / H;
    const dock = { x: root.clientWidth - dockW - (small ? 4 : 16), y: innerHeight - dockH - 8, w: dockW };
    const a = hero.getBoundingClientRect(), b = contact.getBoundingClientRect();
    const inHero = smooth((a.top + a.height * 0.6 - 56) / (a.height * 0.6));
    const inContact = smooth((innerHeight - b.top - b.height * 0.15) / (b.height * 0.55));
    const slot = inContact > 0 ? b : a;
    const want = Math.max(inHero, inContact);
    near = figure && dt ? near + (want - near) * (1 - Math.exp(-dt * 14)) : want;
    if (!figure) near = Math.round(near);
    const docked = near < 0.4;
    const x = dock.x + (slot.left - dock.x) * near, y = dock.y + (slot.top - dock.y) * near;
    const w = dock.w + (slot.width - dock.w) * near, h = (w * H) / W;
    stage.style.transform = `translate(${x}px, ${y}px) scale(${w / W})`;
    canvas.style.transform = `translate(${x}px, ${y}px)`;
    root.classList.toggle("is-docked", docked);
    root.classList.toggle("is-off", off);
    // The bubble sits beside the head, with its corner toward the figure.
    const bx = Math.max(bubble.offsetWidth + 12, x + w * 0.24), by = Math.max(72 + bubble.offsetHeight, y + h * (docked ? 0.28 : 0.2));
    bubble.style.transform = `translate(${bx}px, ${by}px) translate(-100%, -100%)`;
    bubble.classList.toggle("is-away", section === "contact" || inContact > 0.1);
    return { x, y, w, h, docked, shown: !(off && docked) && y + h > 0 && y < innerHeight };
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const p = place(dt);
    if (!figure) return;
    if (p.shown && !document.querySelector("dialog[open]")) {
      figure.look(clamp((mx - (p.x + p.w / 2)) / (innerWidth * 0.5), -1, 1), clamp((my - (p.y + p.h * 0.32)) / (innerHeight * 0.6), -1, 1));
      figure.render(dt, p.w);
    }
    ask();
  };
  const ask = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask, { passive: true });
  document.addEventListener("visibilitychange", () => { last = 0; ask(); });

  // --- Controls ------------------------------------------------------------
  const label = () => { toggle.setAttribute("aria-label", off ? lines.show : lines.hide); toggle.title = off ? lines.show : lines.hide; };
  toggle.addEventListener("click", () => {
    off = !off;
    try { localStorage.setItem("guide", off ? "off" : "on"); } catch {}
    label();
    speak();
    if (!off) figure?.hop();
    ask();
  });
  $("[data-guide-poke]")?.addEventListener("click", () => {
    figure?.hop();
    if (section === "contact") figure?.wave();
    say(lines.pokes[poked++ % lines.pokes.length], 3500);
  });
  // Other scripts talk to the guide through one event.
  document.addEventListener("guide", (e) => {
    const { project: id, cheer } = (e as CustomEvent<{ project?: string; cheer?: boolean }>).detail;
    if (id !== undefined && id !== project) { project = id; speak(); }
    if (cheer) { figure?.hop(); figure?.wave(); }
    ask();
  });

  label();
  speak();
  ask();
  const webgl = () => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } };
  if (calm || saver || !webgl()) return;

  // --- 3D, once the page itself has settled --------------------------------
  const start = async () => {
    try {
      const { createCharacter } = await import("./character");
      figure = createCharacter(canvas);
    } catch { return; } // no WebGL: the still pictures stay
    const colors = () => {
      const css = getComputedStyle(document.documentElement);
      figure!.colors(css.getPropertyValue("--mood").trim(), document.documentElement.dataset.theme === "dark");
    };
    colors();
    new MutationObserver(colors).observe(document.documentElement, { attributeFilter: ["data-theme", "data-mood"] });
    canvas.addEventListener("webglcontextlost", () => { figure = null; document.documentElement.classList.remove("guide-live"); ask(); });
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
    figure.pose(...POSE[section]);
    if (section === "top") figure.wave();
    figure.render(0, place(0).w);
    document.documentElement.classList.add("guide-live");
    ask();
  };
  if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 1500 });
  else setTimeout(start, 300);
}
