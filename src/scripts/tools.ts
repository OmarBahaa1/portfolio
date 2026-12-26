// Connects projects and tools. Pointing previews, clicking keeps, Escape lets go.

const MOODS = /\bmood-\S+/g;

export function initTools() {
  const root = document.querySelector<HTMLElement>("[data-tools]");
  if (!root) return;
  const status = root.querySelector<HTMLElement>("[data-tools-status]")!;
  const pills = [...root.querySelectorAll<HTMLElement>("[data-tool]")];
  const users = [...root.querySelectorAll<HTMLElement>("[data-user]")];
  const all = [...pills, ...users];
  const uses = (pill: HTMLElement, user: HTMLElement) => pill.dataset.in!.split(" ").includes(user.dataset.user!);
  const list = (names: string[]) => names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
  let kept: HTMLElement | null = null, rest = 0;

  const light = (el: HTMLElement | null) => {
    clearTimeout(rest);
    const isTool = !!el?.dataset.tool;
    const lit = !el ? [] : isTool ? users.filter((u) => uses(el, u)) : pills.filter((p) => uses(p, el));
    all.forEach((x) => { x.classList.toggle("is-lit", x === el || lit.includes(x)); x.classList.toggle("is-on", isTool && x === el); });
    root.classList.toggle("has-pick", !!el);
    // The tools of a project take on its colour.
    const mood = !isTool && el?.className.match(MOODS)?.[0];
    root.className = root.className.replace(MOODS, "").trim() + (mood ? ` ${mood}` : "");
    if (!el) { status.textContent = root.dataset.hint!; return; }
    const name = isTool ? el.dataset.tool! : el.dataset.name![0].toUpperCase() + el.dataset.name!.slice(1);
    status.textContent = isTool
      ? `${name} is in ${lit.length === users.length ? root.dataset.all : list(lit.map((u) => u.dataset.name!))}.`
      : `${name} uses ${list(lit.map((p) => p.dataset.tool!))}.`;
  };
  // A short wait, so crossing the gap between two pills doesn't flash.
  const settle = () => { clearTimeout(rest); rest = window.setTimeout(() => light(kept), 140); };
  const keep = (el: HTMLElement | null) => {
    kept = el;
    all.forEach((x) => (x.dataset.tool ? x : x.querySelector("[data-pick]"))!.setAttribute("aria-pressed", String(x === kept)));
    light(kept);
  };

  for (const el of all) {
    const button = el.dataset.tool ? el : el.querySelector<HTMLElement>("[data-pick]")!;
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") light(el); });
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") settle(); });
    button.addEventListener("focus", () => { if (button.matches(":focus-visible")) light(el); });
    button.addEventListener("blur", settle);
    button.addEventListener("click", () => keep(kept === el ? null : el));
  }
  addEventListener("keydown", (e) => { if (e.key === "Escape" && kept && !document.querySelector("dialog[open]")) keep(null); });
}
