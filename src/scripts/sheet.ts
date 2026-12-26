// A dialog that slides in and shows one of several entries. Case studies and the
// detail drawer both use it. Each entry has its own link, such as /#sarlock.

export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const LEAVE = 400;
let dismiss: (() => void) | null = null; // closes whichever sheet is open, at once

type Options = { entries: string; opener: string; onShow?: (id: string) => void; onHide?: () => void };

export function initSheet(sheet: HTMLDialogElement, { entries, opener, onShow, onHide }: Options) {
  const items = [...sheet.querySelectorAll<HTMLElement>(entries)];
  const scroller = sheet.querySelector<HTMLElement>("[data-sheet-scroll]")!;
  const ids = items.map((el) => el.dataset.entry!);
  let current = "", leaving = 0;
  items.forEach((el) => { el.hidden = true; });

  const finish = () => {
    clearTimeout(leaving);
    leaving = 0;
    dismiss = null;
    sheet.classList.remove("is-open");
    sheet.close();
    onHide?.();
  };
  const close = () => {
    if (leaving || !sheet.open) return;
    sheet.classList.remove("is-open");
    history.replaceState(null, "", location.pathname + location.search);
    leaving = window.setTimeout(finish, calm ? 0 : LEAVE);
  };
  const show = (id: string) => {
    const next = items.find((el) => el.dataset.entry === id);
    if (!next) return false;
    if (dismiss !== finish) dismiss?.();
    clearTimeout(leaving);
    leaving = 0;
    const swap = sheet.open && id !== current;
    current = id;
    items.forEach((el) => { el.hidden = el !== next; });
    sheet.setAttribute("aria-labelledby", next.querySelector("h2")!.id);
    scroller.scrollTop = 0;
    onShow?.(id);
    history.replaceState(null, "", `#${id}`);
    if (swap && !calm) next.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    if (!sheet.open) { sheet.showModal(); void sheet.offsetWidth; }
    sheet.classList.add("is-open");
    dismiss = finish;
    return true;
  };
  const step = (by: number) => show(ids[(ids.indexOf(current) + by + ids.length) % ids.length]);

  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLElement>(`[${opener}]`);
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (show(a.getAttribute(opener)!)) e.preventDefault();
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
