// Event photos: drag the strip with the mouse, click a print to see it large.

export function initPhotos() {
  let dragged = false;
  document.querySelectorAll<HTMLElement>("[data-drag]").forEach((strip) => {
    let from = 0, left = 0, down = false;
    strip.addEventListener("pointerdown", (e) => {
      dragged = false;
      if (e.pointerType !== "mouse" || e.button) return;
      down = true; from = e.clientX; left = strip.scrollLeft;
    });
    addEventListener("pointermove", (e) => {
      if (!down) return;
      if (Math.abs(e.clientX - from) > 5) { dragged = true; strip.classList.add("is-dragging"); }
      if (dragged) strip.scrollLeft = left - (e.clientX - from);
    });
    addEventListener("pointerup", () => { down = false; strip.classList.remove("is-dragging"); });
    strip.addEventListener("dragstart", (e) => e.preventDefault());
    strip.addEventListener("click", (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
  });

  const box = document.querySelector<HTMLDialogElement>("[data-lightbox]");
  if (!box) return;
  const img = box.querySelector("img")!;
  const caption = box.querySelector<HTMLElement>("[data-lb-caption]")!;
  const count = box.querySelector<HTMLElement>("[data-lb-count]")!;
  let set: HTMLAnchorElement[] = [], at = 0;
  const show = (i: number) => {
    at = (i + set.length) % set.length;
    const { caption: text, album } = set[at].dataset;
    img.src = set[at].href;
    img.alt = caption.textContent = text || album || "";
    count.textContent = `${album}, ${at + 1} of ${set.length}`;
  };
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>("[data-photo]");
    if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    set = [...(a.closest("[data-photo-set]") ?? document).querySelectorAll<HTMLAnchorElement>("[data-photo]")];
    show(set.indexOf(a));
    box.showModal();
  });
  box.addEventListener("click", (e) => {
    const act = (e.target as Element).closest<HTMLElement>("[data-lb]")?.dataset.lb;
    if (e.target === box || act === "close") box.close();
    else if (act) show(at + Number(act));
  });
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(at + 1);
    if (e.key === "ArrowLeft") show(at - 1);
  });
}
