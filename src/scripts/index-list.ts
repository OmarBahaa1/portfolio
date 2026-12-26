// The index: filter pills, the preview that follows the cursor, and the drawer.

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const $ = <T extends HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
const $$ = <T extends HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

export function initIndex() {
  const section = $("#index");
  const drawer = $<HTMLDialogElement>("[data-drawer]");
  if (!section || !drawer) return;
  const rows = $$("[data-entry]", section);
  const pills = $$<HTMLButtonElement>("[data-filter]", section);
  const note = $("[data-filter-note]", section);

  // --- Filter: rows that stay glide to their new place (FLIP) -------------
  const after = $$("[data-after-index]");
  const groups = $$("[data-group]", section);
  const titles = $$("[data-group-title]", section);
  const seen = (el: HTMLElement) => el.offsetParent !== null;
  const setFilter = (id: string, glide = true) => {
    const pill = pills.find((p) => p.dataset.filter === id);
    if (!pill || pill.getAttribute("aria-pressed") === "true") return;
    const moving = [...titles, ...rows, ...after];
    const was = new Map(moving.filter(seen).map((r) => [r, r.getBoundingClientRect().top]));
    pills.forEach((p) => p.setAttribute("aria-pressed", String(p === pill)));
    if (note) note.textContent = pill.dataset.note ?? "";
    rows.forEach((r) => { r.hidden = id !== "all" && !r.dataset.entry!.split(" ").includes(id); });
    groups.forEach((g) => { g.hidden = !$$("[data-entry]", g).some((r) => !r.hidden); });
    if (!glide) return;
    if (section.getBoundingClientRect().top < 0) section.scrollIntoView({ behavior: "instant" });
    if (calm) return;
    let fresh = 0;
    for (const r of moving) {
      if (!seen(r)) continue;
      const from = was.get(r), dy = from === undefined ? 0 : from - r.getBoundingClientRect().top;
      if (from === undefined) {
        r.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: fresh++ * 40, easing: EASE, fill: "backwards" });
      } else if (dy) {
        r.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 600, easing: EASE });
      }
    }
  };
  pills.forEach((p) => p.addEventListener("click", () => setFilter(p.dataset.filter!)));
  // The live words in the cover sentence
  $$("[data-set-filter]").forEach((b) => b.addEventListener("click", () => {
    setFilter(b.dataset.setFilter!);
    section.scrollIntoView();
  }));

  // Header links must always find their section, whatever the filter hides.
  $$("[data-show-all]").forEach((a) => a.addEventListener("click", () => setFilter("all", false)));

  // --- Preview: a print carried by the cursor -----------------------------
  const preview = $("[data-preview]");
  if (preview && mouse) {
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false;
    const step = () => {
      const k = calm ? 1 : 0.14, dx = tx - x;
      x += dx * k;
      y += (ty - y) * k;
      const lean = calm ? 0 : Math.max(-7, Math.min(7, dx * 0.05));
      preview.style.transform = `translate3d(${x}px, ${y}px, 0) perspective(900px) rotateY(${lean}deg) rotateZ(${lean * 0.4}deg)`;
      raf = on || Math.abs(dx) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(step) : 0;
    };
    const aim = (e: PointerEvent) => {
      const w = preview.offsetWidth, h = preview.offsetHeight;
      tx = Math.min(innerWidth - w - 24, e.clientX + 32);
      ty = Math.max(72, Math.min(innerHeight - h - 24, e.clientY - h / 2));
    };
    const hide = () => { on = false; preview.classList.remove("is-on"); };
    rows.forEach((row) => {
      const img = $(`[data-preview-for="${row.dataset.id}"]`, preview);
      row.addEventListener("pointerenter", (e) => {
        if (!img) return hide();
        preview.hidden = false;
        aim(e);
        if (!on) { x = tx; y = ty; }
        on = true;
        $$("[data-preview-for]", preview).forEach((i) => i.classList.toggle("is-on", i === img));
        requestAnimationFrame(() => preview.classList.toggle("is-on", on));
        raf ||= requestAnimationFrame(step);
      });
      row.addEventListener("pointermove", aim);
    });
    $("[data-list]", section)?.addEventListener("pointerleave", hide);
    addEventListener("scroll", hide, { passive: true });
  }

  // --- Drawer -------------------------------------------------------------
  const cases = $$("[data-case]", drawer);
  const scroller = $("[data-drawer-scroll]", drawer)!;
  let current = "";
  const show = (id: string) => {
    const next = cases.find((c) => c.dataset.case === id);
    if (!next) return false;
    const swap = drawer.open && current !== id;
    current = id;
    cases.forEach((c) => { c.hidden = c !== next; });
    drawer.setAttribute("aria-labelledby", `case-${id}`);
    scroller.scrollTop = 0;
    history.replaceState(null, "", `#${id}`);
    if (swap && !calm) next.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: EASE });
    if (!drawer.open) {
      drawer.showModal();
      void drawer.offsetWidth;
      drawer.classList.add("is-open");
    }
    return true;
  };
  const close = () => {
    if (!drawer.classList.contains("is-open")) return;
    drawer.classList.remove("is-open");
    history.replaceState(null, "", location.pathname + location.search);
    setTimeout(() => drawer.close(), calm ? 0 : 380);
  };
  // Previous and next stay inside the current filter.
  const step = (by: number) => {
    const ids = rows.filter((r) => !r.hidden).map((r) => r.dataset.id!);
    const at = ids.indexOf(current);
    show(ids[(at + by + ids.length) % ids.length] ?? current);
  };
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLElement>("[data-open]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    if (show(a.dataset.open!)) e.preventDefault();
  });
  drawer.addEventListener("click", (e) => {
    const act = (e.target as Element).closest<HTMLElement>("[data-drawer-act]")?.dataset.drawerAct;
    if (e.target === drawer || act === "close") close();
    else if (act) step(Number(act));
  });
  drawer.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  drawer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });
  // Shared links such as /#sarlock open the story directly.
  if (location.hash) show(location.hash.slice(1));
}
