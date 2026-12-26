// The hero's star pattern: an eight fold Islamic tessellation, computed, not drawn.
//
// Method (Hankin, "polygons in contact"): lay a grid of octagons and squares,
// then from the middle of every edge send two lines into the polygon at one
// angle. Where neighbouring lines meet, stars appear. The grid is drawn as faint
// construction lines on a lower sheet, and the pattern floats above it.
//
// The cursor changes that angle, so the stars open and close as it crosses the
// page. The pattern is also a small map of the work: the construction grid stands
// for full stack, the open stars for AI, and the ring around the centre for IEEE.
// focus(name) lights one of them. Plain 2D canvas with a small perspective projection: no 3D library.

type Seg = [x1: number, y1: number, x2: number, y2: number];
const PITCH = 1, REACH = 2.75;
const EDGE = PITCH / (1 + Math.SQRT2);
const DEG = Math.PI / 180;

type Poly = { x: number; y: number; n: number; apothem: number; turn: number };
const polys: Poly[] = [];
for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
  // Whole polygons only, so every star at the rim is closed.
  if (Math.hypot(i, j) < 2.3) polys.push({ x: i * PITCH, y: j * PITCH, n: 8, apothem: PITCH / 2, turn: 0 });
  if (Math.hypot(i + 0.5, j + 0.5) < 2.2) polys.push({ x: (i + 0.5) * PITCH, y: (j + 0.5) * PITCH, n: 4, apothem: EDGE / 2, turn: Math.PI / 4 });
}

/** Outline of every polygon: the construction grid. */
const grid: Seg[] = polys.flatMap(({ x, y, n, apothem, turn }) => {
  const r = apothem / Math.cos(Math.PI / n);
  return Array.from({ length: n }, (_, k): Seg => {
    const a = turn + ((k - 0.5) * 2 * Math.PI) / n, b = a + (2 * Math.PI) / n;
    return [x + r * Math.cos(a), y + r * Math.sin(a), x + r * Math.cos(b), y + r * Math.sin(b)];
  });
});

/** The star lines for one contact angle. */
function stars(theta: number): Seg[] {
  const out: Seg[] = [];
  for (const { x, y, n, apothem, turn } of polys) {
    const half = Math.PI / n, t = Math.tan(half);
    const s = (apothem * t) / (Math.cos(theta) + Math.sin(theta) * t);
    const tip = (apothem - s * Math.sin(theta)) / Math.cos(half);
    for (let k = 0; k < n; k++) {
      const a = turn + k * 2 * half;
      const px = x + tip * Math.cos(a + half), py = y + tip * Math.sin(a + half);
      const b = a + 2 * half;
      out.push([x + apothem * Math.cos(a), y + apothem * Math.sin(a), px, py]);
      out.push([px, py, x + apothem * Math.cos(b), y + apothem * Math.sin(b)]);
    }
  }
  return out;
}

export function mountGirih(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let ink = "", accent = "", w = 0, h = 0;
  let t = 0, last = 0, raf = 0, visible = true;
  let px = 0, py = 0, pxTo = 0, pyTo = 0;
  const lit = { fullstack: 0, ai: 0, ieee: 0 };
  let focused = "";

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!reduced.matches) t += dt;
    const k = reduced.matches ? 1 : 1 - Math.exp(-dt * 4);
    for (const n of ["fullstack", "ai", "ieee"] as const) lit[n] += (Number(focused === n) - lit[n]) * k;
    const rest = 1 - 0.65 * Math.max(lit.fullstack, lit.ai, lit.ieee);
    px += (pxTo - px) * k;
    py += (pyTo - py) * k;

    const yaw = 0.4 + t * 0.035 + px * 0.12;
    const pitch = 0.82 + py * 0.09;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    // The near rim projects further than the far one, so the centre sits high (0.34 h).
    const scale = Math.min(w, h * 1.25) * 0.95, cam = 6.2;

    // Project a point of the sheet, `lift` above the ground, onto the canvas.
    const at = (x: number, y: number, lift: number): [number, number] => {
      const rx = x * cy - y * sy, ry = x * sy + y * cy;
      const z = lift + 0.09 * Math.sin(Math.hypot(x, y) * 1.7 - t * 0.5);
      const p = scale / (cam + ry * sp - z * cp);
      return [w / 2 + rx * p, h * 0.34 - (ry * cp + z * sp) * p];
    };
    // Segments fade toward the rim. Four alpha steps keep it to a few strokes.
    const stroke = (segs: Seg[], lift: number, color: string, width: number, alpha: number, from = 0, to = REACH) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      for (let b = 0; b < 4; b++) {
        ctx.globalAlpha = alpha * (1 - b * 0.25);
        ctx.beginPath();
        for (const s of segs) {
          const r = Math.hypot((s[0] + s[2]) / 2, (s[1] + s[3]) / 2);
          if (r < from || r >= to || Math.min(3, Math.max(0, Math.floor((r - 1.2) / ((REACH - 1.2) / 3)) )) !== b) continue;
          ctx.moveTo(...at(s[0], s[1], lift));
          ctx.lineTo(...at(s[2], s[3], lift));
        }
        ctx.stroke();
      }
    };

    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = ctx.lineCap = "round";
    const pattern = stars((64 + 5 * Math.sin(t * 0.22) + px * 9 - 10 * lit.ai) * DEG);
    const rise = -0.3 + 0.35 * lit.fullstack; // the grid comes up to meet the pattern
    stroke(grid, rise, ink, 1, 0.2);
    stroke(pattern, 0.1, ink, 1.35, 0.8 * rest, PITCH / 2);
    if (lit.fullstack > 0.01) stroke(grid, rise, accent, 1.8, lit.fullstack);
    if (lit.ai > 0.01) stroke(pattern, 0.1, accent, 1.8, lit.ai);
    if (lit.ieee > 0.01) stroke(pattern, 0.1, accent, 2.2, lit.ieee, PITCH / 2, 1.5);
    stroke(pattern, 0.1, accent, 2.2, 1, 0, PITCH / 2); // the star at the centre

    if (!reduced.matches) draw();
  };
  const draw = () => {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };

  const readColors = () => {
    const css = getComputedStyle(document.documentElement);
    ink = css.getPropertyValue("--ink").trim();
    accent = css.getPropertyValue("--accent").trim();
    draw();
  };
  new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }).observe(canvas);
  new MutationObserver(readColors).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; draw(); }).observe(canvas);
  document.addEventListener("visibilitychange", draw);
  if (matchMedia("(hover: hover) and (pointer: fine)").matches && !reduced.matches) {
    addEventListener("pointermove", (e) => {
      pxTo = (e.clientX / innerWidth) * 2 - 1;
      pyTo = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
  }
  readColors();
  return (name = "") => { focused = name; draw(); };
}
