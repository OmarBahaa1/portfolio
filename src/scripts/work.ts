// Projects: the page takes on the mood of the one being looked at, and case
// studies open in a sheet. Links such as /#sarlock open one directly.

import { initSheet } from "./sheet";

const root = document.documentElement;

export function initWork() {
  const sheet = document.querySelector<HTMLDialogElement>("[data-sheet]");
  const cards = [...document.querySelectorAll<HTMLElement>("[data-project]")];
  if (!sheet || !cards.length) return;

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

  initSheet(sheet, { entries: "[data-case]", opener: "data-open", onShow: mood, onHide: () => mood("") });
}
