// The background's answer to the cursor: the warm light leans a little, and the
// points of a drafting grid show around the pointer and make room for it. The
// drifting itself is CSS. Only one small canvas is drawn, and only while moving.

const GAP = 32, SIZE = 480, REACH = 210;

export function initAmbient() {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-grid]");
  const pen = canvas?.getContext("2d");
  if (!canvas || !pen || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const glows = [...document.querySelectorAll<HTMLElement>("[data-glow]")].map((el) => ({ el, by: Number(el.dataset.glow) * 34 }));
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = canvas.height = SIZE * dpr;
  const at = { x: innerWidth / 2, y: innerHeight / 2 }, to = { ...at };
  let shown = 0, show = 0, last = 0, raf = 0, rest = 0;

  const draw = () => {
    // The canvas moves in whole grid steps, so the points stay where they are.
    const left = Math.round((at.x - SIZE / 2) / GAP) * GAP, top = Math.round((at.y - SIZE / 2) / GAP) * GAP;
    canvas.style.transform = `translate(${left}px, ${top}px)`;
    canvas.style.opacity = shown.toFixed(3);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, SIZE, SIZE);
    pen.fillStyle = getComputedStyle(canvas).color;
    for (let x = GAP / 2; x < SIZE; x += GAP) for (let y = GAP / 2; y < SIZE; y += GAP) {
      const dx = left + x - at.x, dy = top + y - at.y, far = Math.hypot(dx, dy);
      const near = 1 - far / REACH;
      if (near <= 0) continue;
      const push = (near * near * 7) / (far || 1);
      pen.globalAlpha = near * near * 0.42;
      pen.beginPath();
      pen.arc(x + dx * push, y + dy * push, 1 + near * 0.6, 0, 7);
      pen.fill();
    }
  };
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const k = 1 - Math.exp(-dt * 6);
    at.x += (to.x - at.x) * k;
    at.y += (to.y - at.y) * k;
    shown += (show - shown) * (1 - Math.exp(-dt * 3));
    draw();
    const x = at.x / innerWidth - 0.5, y = at.y / innerHeight - 0.5;
    glows.forEach(({ el, by }) => { el.style.transform = `translate(${(x * by).toFixed(2)}px, ${(y * by).toFixed(2)}px)`; });
    const busy = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.3 || Math.abs(show - shown) > 0.01;
    raf = busy ? requestAnimationFrame(frame) : 0;
    if (!busy) last = 0;
  };
  const ask = () => { raf ||= requestAnimationFrame(frame); };
  addEventListener("pointermove", (e) => {
    if (!shown && !show) { at.x = e.clientX; at.y = e.clientY; }
    to.x = e.clientX; to.y = e.clientY; show = 1;
    clearTimeout(rest);
    rest = window.setTimeout(() => { show = 0; ask(); }, 1600); // fades while you read
    ask();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { show = 0; ask(); });
}
