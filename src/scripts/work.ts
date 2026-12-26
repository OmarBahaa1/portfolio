// Projects: the page takes on the mood of the one being looked at, and case
// studies open in a sheet. Links such as /#sarlock open one directly.

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;

export function initWork() {
  const sheet = document.querySelector<HTMLDialogElement>("[data-sheet]");
  const cards = [...document.querySelectorAll<HTMLElement>("[data-project]")];
  if (!sheet || !cards.length) return;
  const cases = [...sheet.querySelectorAll<HTMLElement>("[data-case]")];
  const scroller = sheet.querySelector<HTMLElement>("[data-sheet-scroll]")!;
  const ids = cases.map((c) => c.dataset.case!);
  let current = "";

  const mood = (id: string) => {
    if (id) root.dataset.mood = id;
    else delete root.dataset.mood;
    document.dispatchEvent(new CustomEvent("guide", { detail: { project: id } }));
  };

  if (matchMedia("(hover: hover)").matches) {
    let leaving = 0;
    for (const card of cards) {
      card.addEventListener("pointerenter", () => { clearTimeout(leaving); mood(card.dataset.project!); });
      card.addEventListener("pointerleave", () => { leaving = window.setTimeout(() => { if (!sheet.open) mood(""); }, 120); });
    }
  } else {
    // Touch: the project crossing the middle of the screen sets the mood.
    const io = new IntersectionObserver((es) => {
      if (sheet.open) return;
      const on = es.find((e) => e.isIntersecting);
      if (on) mood((on.target as HTMLElement).dataset.project!);
      else if (es.some((e) => (e.target as HTMLElement).dataset.project === root.dataset.mood)) mood("");
    }, { rootMargin: "-45% 0px -54% 0px" });
    cards.forEach((c) => io.observe(c));
  }
  for (const card of cards) {
    card.addEventListener("focusin", () => mood(card.dataset.project!));
    card.addEventListener("focusout", () => { if (!sheet.open) mood(""); });
  }

  const show = (id: string) => {
    const next = cases.find((c) => c.dataset.case === id);
    if (!next) return false;
    const swap = sheet.open && id !== current;
    current = id;
    cases.forEach((c) => { c.hidden = c !== next; });
    sheet.setAttribute("aria-labelledby", `case-${id}`);
    scroller.scrollTop = 0;
    mood(id);
    history.replaceState(null, "", `#${id}`);
    if (swap && !calm) next.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    if (!sheet.open) {
      sheet.showModal();
      void sheet.offsetWidth;
      sheet.classList.add("is-open");
    }
    return true;
  };
  const close = () => {
    if (!sheet.classList.contains("is-open")) return;
    sheet.classList.remove("is-open");
    history.replaceState(null, "", location.pathname + location.search);
    setTimeout(() => { sheet.close(); mood(""); }, calm ? 0 : 400);
  };
  const step = (by: number) => show(ids[(ids.indexOf(current) + by + ids.length) % ids.length]);

  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLElement>("[data-open]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (show(a.dataset.open!)) e.preventDefault();
  });
  sheet.addEventListener("click", (e) => {
    const act = (e.target as Element).closest<HTMLElement>("[data-sheet-act]")?.dataset.sheetAct;
    if (e.target === sheet || act === "close") close();
    else if (act) step(Number(act));
  });
  sheet.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  sheet.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });
  if (location.hash) show(location.hash.slice(1));
}
