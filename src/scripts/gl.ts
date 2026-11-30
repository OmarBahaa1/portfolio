// The site's one WebGL context, and the one frame loop that drives it.
//
// The Mission World (./world) is the *main* job: it draws to the fixed
// background canvas ([data-field]). The 3D diagrams (./exploded) are *passes*:
// each borrows the same renderer, draws its scene into the bottom-left corner
// of that canvas, copies those pixels onto its own 2D canvas, and the world
// frame is drawn over the corner in the same task. The composited background
// never shows a pass, and no second WebGL context is ever created.
//
// Jobs return true while they want another frame. The loop stops when no job
// does, and pauses while the tab is hidden.

import type { Camera, Object3D, WebGLRenderer } from "three";

export type Three = typeof import("three");
export type GL = { THREE: Three; renderer: WebGLRenderer };
export type Job = (now: number) => boolean;

let boot: Promise<GL | null> | null = null;
let renderer: WebGLRenderer | null = null;

export const getGL = () =>
  (boot ??= (async () => {
    const THREE = await import("three");
    const canvas = document.querySelector<HTMLCanvasElement>("[data-field]") ?? undefined;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      return null; // No WebGL: the world stays the desk colour, diagrams stay printed.
    }
    renderer.setClearColor(0x000000, 0);
    const small = window.matchMedia("(max-width: 767px)");
    const fit = () => {
      renderer!.setPixelRatio(Math.min(small.matches ? 1.25 : 1.5, window.devicePixelRatio || 1));
      renderer!.setSize(window.innerWidth, window.innerHeight, false);
    };
    fit();
    // Registered before any job's own resize handler, so they read the new size.
    window.addEventListener("resize", fit, { passive: true });
    return { THREE, renderer };
  })());

// ---------------------------------------------------------------------------
// Frame loop
// ---------------------------------------------------------------------------
const want = new Set<Job>();
let main: Job | null = null;
let raf = 0;

const run = (now: number) => {
  raf = 0;
  const jobs = [...want];
  want.clear();
  let passed = false;
  for (const j of jobs) {
    if (j === main) continue;
    if (j(now)) want.add(j);
    passed = true;
  }
  // The world redraws over any pass, or the canvas is cleared if it is not up yet.
  if (main && (passed || jobs.includes(main))) {
    if (main(now)) want.add(main);
  } else if (passed && renderer) {
    renderer.clear();
  }
  if (want.size && !document.hidden) raf = requestAnimationFrame(run);
};

export function request(job: Job) {
  want.add(job);
  if (!raf && !document.hidden) raf = requestAnimationFrame(run);
}

export function setMain(job: Job) {
  main = job;
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
  else if (want.size && !raf) raf = requestAnimationFrame(run);
});

// ---------------------------------------------------------------------------
// Passes
// ---------------------------------------------------------------------------
/** Render `scene` through the shared renderer and copy it onto `target`
 *  (a 2D canvas sized to cssW × cssH at the renderer's pixel ratio). */
export function drawPass(gl: GL, scene: Object3D, camera: Camera, target: CanvasRenderingContext2D, cssW: number, cssH: number) {
  const r = gl.renderer;
  const src = r.domElement;
  const dpr = r.getPixelRatio();
  const cw = src.width / dpr, ch = src.height / dpr;
  // A pass larger than the viewport renders smaller and is scaled up on copy.
  const s = Math.min(1, cw / cssW, ch / cssH);
  const vw = Math.max(1, Math.floor(cssW * s)), vh = Math.max(1, Math.floor(cssH * s));
  r.setScissorTest(true);
  r.setViewport(0, 0, vw, vh);
  r.setScissor(0, 0, vw, vh);
  r.render(scene, camera);
  const c = target.canvas;
  target.clearRect(0, 0, c.width, c.height);
  target.drawImage(src, 0, src.height - vh * dpr, vw * dpr, vh * dpr, 0, 0, c.width, c.height);
  r.setScissorTest(false);
  r.setViewport(0, 0, cw, ch);
}
