// Connects tools and projects. Pointing previews, clicking a tool keeps it.

export function initTools() {
  const root = document.querySelector<HTMLElement>("[data-tools]");
  if (!root) return;
  const status = root.querySelector<HTMLElement>("[data-tools-status]")!;
  const pills = [...root.querySelectorAll<HTMLElement>("[data-tool]")];
  const users = [...root.querySelectorAll<HTMLElement>("[data-user]")];
  const uses = (pill: HTMLElement, user: HTMLElement) => pill.dataset.in!.split(" ").includes(user.dataset.user!);
  const list = (names: string[]) => names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
  let kept: HTMLElement | null = null;

  const light = (el: HTMLElement | null) => {
    const isTool = !!el?.dataset.tool;
    const lit = !el ? [] : isTool ? users.filter((u) => uses(el, u)) : pills.filter((p) => uses(p, el));
    [...pills, ...users].forEach((x) => x.classList.toggle("is-lit", x === el || lit.includes(x)));
    root.classList.toggle("has-pick", !!el);
    if (!el) status.textContent = root.dataset.hint!;
    else if (isTool) status.textContent = `${el.dataset.tool} is in ${lit.length === users.length ? root.dataset.all : list(lit.map((u) => u.dataset.name!))}.`;
    else status.textContent = `${el.dataset.name![0].toUpperCase()}${el.dataset.name!.slice(1)} uses ${list(lit.map((p) => p.dataset.tool!))}.`;
  };
  const keep = (pill: HTMLElement | null) => {
    kept = pill;
    pills.forEach((p) => p.setAttribute("aria-pressed", String(p === kept)));
    light(kept);
  };

  for (const el of [...pills, ...users]) {
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") light(el); });
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") light(kept); });
    el.addEventListener("focus", () => { if (el.matches(":focus-visible")) light(el); });
    el.addEventListener("blur", () => light(kept));
  }
  pills.forEach((p) => p.addEventListener("click", () => keep(kept === p ? null : p)));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && kept && !document.querySelector("dialog[open]")) keep(null); });
}
