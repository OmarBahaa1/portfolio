// The site's one WebGL scene: two real NISAR radar passes as a relief.
//
// Texture channels: R = brightness on 5 Jan, G = brightness on 17 Jan,
// B = the change zone SARlock's pipeline measured. A red scan line moves across
// and turns the first pass into the second. All of it happens in one shader on
// one mesh. Frames are drawn only while something moves, so it idles at 0 fps.

import { Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, TextureLoader, Vector3, WebGLRenderer } from "three";

const vertexShader = /* glsl */ `
  uniform sampler2D map;
  uniform float sweep;
  varying vec2 vUv;
  varying float vBright;
  void main() {
    vUv = uv;
    vec3 t = texture2D(map, uv).rgb;
    float passed = 1.0 - smoothstep(-0.03, 0.03, uv.x - mix(-0.03, 1.03, sweep));
    vBright = mix(t.r, t.g, passed);
    // Edges settle to the ground, so the sheet ends cleanly.
    vec2 e = smoothstep(0.0, 0.05, uv) * smoothstep(0.0, 0.05, 1.0 - uv);
    vec3 p = position;
    p.z += vBright * 0.17 * e.x * e.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D map;
  uniform float sweep;
  uniform float rows;
  uniform vec3 paper, ink, accent;
  varying vec2 vUv;
  varying float vBright;
  void main() {
    float r = vUv.y * rows;
    float w = max(fwidth(r), 1e-4);
    float line = 1.0 - smoothstep(0.55, 1.45, abs(fract(r) - 0.5) / w);
    float changed = smoothstep(0.35, 0.65, texture2D(map, vUv).b) * step(vUv.x, sweep);
    vec3 stroke = mix(mix(paper, ink, 0.3 + 0.7 * vBright), accent, changed);
    vec3 color = mix(paper, stroke, line);
    // The scan line itself, hidden at both ends of its travel.
    float live = step(0.002, sweep) * step(sweep, 0.998);
    float beam = 1.0 - smoothstep(0.8, 1.8, abs(vUv.x - sweep) / max(fwidth(vUv.x), 1e-5));
    gl_FragColor = vec4(mix(color, accent, beam * live), 1.0);
  }
`;

export async function mountRelief(root: HTMLElement) {
  const canvas = root.querySelector("canvas")!;
  const slider = root.querySelector<HTMLInputElement>("input[type=range]")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  const map = await new TextureLoader().loadAsync(root.dataset.map!);

  const uniforms = {
    map: { value: map },
    sweep: { value: 0 },
    rows: { value: 84 },
    paper: { value: new Vector3() },
    ink: { value: new Vector3() },
    accent: { value: new Vector3() },
  };
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 10);
  const small = matchMedia("(max-width: 767px)").matches;
  const seg = small ? 128 : 191;
  const mesh = new Mesh(new PlaneGeometry(1, 1, seg, seg), new ShaderMaterial({ uniforms, vertexShader, fragmentShader }));
  mesh.rotation.order = "YXZ";
  mesh.rotation.x = -Math.PI / 2;
  scene.add(mesh);
  camera.position.set(0, 1.75, 2.15);
  camera.lookAt(0, 0.02, 0);

  // Colours come from the CSS tokens, so both themes work.
  const probe = document.createElement("canvas").getContext("2d")!;
  const readColors = () => {
    const css = getComputedStyle(document.documentElement);
    for (const k of ["paper", "ink", "accent"] as const) {
      // Minified CSS may shorten #111111 to #111; a 2D context always expands it.
      probe.fillStyle = css.getPropertyValue(`--${k}`).trim();
      const n = parseInt(String(probe.fillStyle).slice(1), 16);
      uniforms[k].value.set((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
    }
  };

  // --- State: current values ease toward their targets -------------------
  let yaw = -0.62, yawTo = -0.62;
  let sweep = 0, sweepTo = 0;
  let intro = !reduced.matches;
  let introAt = 0;
  let raf = 0, last = 0, visible = true;

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (intro) {
      introAt += dt;
      const u = Math.min(1, Math.max(0, introAt - 0.5) / 4.2);
      sweep = sweepTo = u * u * (3 - 2 * u);
      slider.value = String(Math.round(sweep * 100));
      if (u === 1) intro = false;
    }
    const k = reduced.matches ? 1 : 1 - Math.exp(-dt * 10);
    yaw += (yawTo - yaw) * k;
    sweep += (sweepTo - sweep) * k;
    if (Math.abs(yawTo - yaw) < 5e-4) yaw = yawTo;
    if (Math.abs(sweepTo - sweep) < 5e-4) sweep = sweepTo;
    mesh.rotation.y = yaw;
    uniforms.sweep.value = sweep;
    renderer.render(scene, camera);
    if (intro || yaw !== yawTo || sweep !== sweepTo) draw();
  };
  const draw = () => {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  };

  // --- Input -------------------------------------------------------------
  slider.addEventListener("input", () => {
    intro = false;
    sweepTo = Number(slider.value) / 100;
    draw();
  });
  let grab: { id: number; x: number; yaw: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    grab = { id: e.pointerId, x: e.clientX, yaw: yawTo };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (grab?.id !== e.pointerId) return;
    yawTo = grab.yaw + ((e.clientX - grab.x) / canvas.clientWidth) * 2.6;
    draw();
  });
  const release = () => { grab = null; };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  // --- Environment -------------------------------------------------------
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Hold the horizontal field, so the turned sheet always fits its width.
    camera.fov = (2 * Math.atan(Math.tan((15.5 * Math.PI) / 180) / camera.aspect) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    draw();
  };
  new ResizeObserver(fit).observe(canvas);
  new MutationObserver(() => { readColors(); draw(); }).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; draw(); }).observe(canvas);
  document.addEventListener("visibilitychange", draw);

  if (!intro) { sweep = sweepTo = 1; slider.value = "100"; }
  readColors();
  fit();
  root.classList.add("is-live");
}
