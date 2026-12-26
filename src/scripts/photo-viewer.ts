// The lightbox. Click a print to see it large, click again to zoom into that
// spot, then move the mouse or drag a finger to look around.

export function initPhotos() {
  const box = document.querySelector<HTMLDialogElement>("[data-lightbox]");
  if (!box) return;
  const frame = box.querySelector<HTMLElement>("[data-lb-frame]")!;
  const img = frame.querySelector("img")!;
  const caption = box.querySelector<HTMLElement>("[data-lb-caption]")!;
  const count = box.querySelector<HTMLElement>("[data-lb-count]")!;
  const zoomer = box.querySelector<HTMLElement>("[data-lb='zoom']")!;
  const steps = box.querySelectorAll<HTMLElement>("[data-lb='1'], [data-lb='-1']");
  let set: HTMLAnchorElement[] = [], at = 0, x = 50, y = 50;

  const look = () => { img.style.transformOrigin = `${x}% ${y}%`; };
  const zoom = (on: boolean) => { frame.classList.toggle("is-zoomed", on); zoomer.setAttribute("aria-pressed", String(on)); };
  const zoomed = () => frame.classList.contains("is-zoomed");
  const show = (i: number) => {
    at = (i + set.length) % set.length;
    const { caption: text, album } = set[at].dataset;
    zoom(false);
    img.src = set[at].href;
    img.alt = caption.textContent = text || album || "";
    count.textContent = set.length > 1 ? `${album}, ${at + 1} of ${set.length}` : album ?? "";
    steps.forEach((b) => { b.hidden = set.length < 2; });
  };

  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>("[data-photo]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    set = [...a.closest("[data-photo-set]")!.querySelectorAll<HTMLAnchorElement>("[data-photo]")];
    show(set.indexOf(a));
    box.showModal();
  });

  let from: [number, number] | null = null, moved = false;
  frame.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; moved = false; });
  frame.addEventListener("pointermove", (e) => {
    if (!zoomed()) return;
    const r = frame.getBoundingClientRect();
    if (e.pointerType === "mouse") { x = ((e.clientX - r.left) / r.width) * 100; y = ((e.clientY - r.top) / r.height) * 100; }
    else if (from) {
      x = Math.min(100, Math.max(0, x - ((e.clientX - from[0]) / r.width) * 70));
      y = Math.min(100, Math.max(0, y - ((e.clientY - from[1]) / r.height) * 70));
      if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 1) moved = true;
      from = [e.clientX, e.clientY];
    }
    look();
  });
  addEventListener("pointerup", () => { from = null; });
  frame.addEventListener("click", (e) => {
    if (moved) { moved = false; return; }
    const r = frame.getBoundingClientRect();
    if (!zoomed()) { x = ((e.clientX - r.left) / r.width) * 100; y = ((e.clientY - r.top) / r.height) * 100; look(); }
    zoom(!zoomed());
  });

  box.addEventListener("click", (e) => {
    const act = (e.target as Element).closest<HTMLElement>("[data-lb]")?.dataset.lb;
    if (e.target === box || act === "close") box.close();
    else if (act === "zoom") { x = y = 50; look(); zoom(!zoomed()); }
    else if (act) show(at + Number(act));
  });
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(at + 1);
    if (e.key === "ArrowLeft") show(at - 1);
  });
}
