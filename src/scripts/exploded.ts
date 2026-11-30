// 3D exploded diagrams (src/components/ExplodedStack.astro).
//
// Each stage of a pipeline is a physical plate in a Three.js scene: nodes are
// ink-edged slabs standing on their plate, edges are drawn on the plate they
// leave, and square conduits drop from an edge's arrow tip to the plate it
// enters. Labels are DOM (CSS2DRenderer, Geist Mono), so every name stays
// sharp at any angle.
//
// - Drag to orbit 360°. Wheel zooms only once the figure is engaged (a click or
//   touch inside it), so the page always scrolls past it normally.
// - INJECT PACKET, or a layer chip: a red sphere runs the diagram's routes,
//   ticking a relay (SFX), surging the Sector 03 conduit (`world:pulse`) and
//   flashing each plate it reaches. RESET CAMERA flies back to the default view.
// - Any interaction marks Sector 03 inspected (`dossier:inspect`).
// - One WebGL context: scenes render through the shared renderer (./gl) and are
//   copied to the figure's own 2D canvas, only while visible and changing.
// - Without JS or WebGL the printed flat SVG stays; under reduced motion there
//   is no damping or camera flight, and packets rest at their destinations.

import type * as T from "three";
import { drawPass, getGL, request, type GL } from "./gl";
import { sfx } from "./sfx";

// ---- Model (built in each diagram's frontmatter) ---------------------------
export type Line = { t: string; k: "kicker" | "title" | "sub" | "hot"; dy: number };
export type Node = {
  x: number; y: number; w: number; h: number; layer: number;
  shape: "box" | "pill";
  final?: boolean; dashed?: boolean; hot?: boolean;
  tx?: number;          // left text inset (viewBox units); centred when omitted
  lines: Line[];
};
export type Edge = { layer: number; pts: [number, number][]; arrow?: boolean; dashed?: boolean };
export type Note = { layer: number; x: number; y: number; t: string; k: "kicker" | "sub" | "tag"; anchor?: "start" | "middle" | "end" };
export type Rule = { layer: number; x1: number; y1: number; x2: number; y2: number };
export type Connector = { x: number; y: number; from: number; to: number; dashed?: boolean };
export type Point = [x: number, y: number, layer: number];
export type Model = {
  w: number; h: number;
  layers: string[];
  nodes: Node[]; edges: Edge[]; notes: Note[]; rules?: Rule[];
  connectors: Connector[];
  routes: Point[][];
};

const S = 0.01;          // viewBox unit → world unit
const GAP = 1.25;        // plate separation
const SLAB = 0.12;       // node thickness
const LIFT = 0.19;       // packets ride this far above a plate (clear of the node slabs)
const SPEED = 1.8;       // packet speed, world units / s
const DWELL = 0.14;      // s a packet pauses at a port before dropping
const POLAR = 1.0;       // default view: ~33° above the plates…
const AZIM = -0.36;      // …turned a little to show the stack's depth
const FILL = 0.86;       // default view fills this much of the frame
const FIELDWORK = 2;     // sector index of 03 FIELD WORK

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

type Role = "ink" | "muted" | "faint" | "accent" | "surface";
type Tinted = { m: T.Material & { color: T.Color }; role: Role; base: number; layer: number };
type Plan = { pts: T.Vector3[]; ts: number[]; layers: number[]; dur: number; delay: number; t0: number; head: T.Mesh; trail: T.Mesh[] };

async function mount(root: HTMLElement, gl: GL) {
  const { THREE, renderer } = gl;
  const [{ OrbitControls }, { CSS2DRenderer, CSS2DObject }] = await Promise.all([
    import("three/addons/controls/OrbitControls.js"),
    import("three/addons/renderers/CSS2DRenderer.js"),
  ]);

  const model: Model = JSON.parse(root.dataset.model ?? "null");
  const stage = root.querySelector<HTMLElement>("[data-orbit]");
  const canvas = stage?.querySelector<HTMLCanvasElement>("canvas");
  const ctx = canvas?.getContext("2d");
  const controlsBar = root.querySelector<HTMLElement>("[data-controls]");
  const inject = root.querySelector<HTMLButtonElement>("[data-inject]");
  const reset = root.querySelector<HTMLButtonElement>("[data-reset]");
  const toggle = root.querySelector<HTMLButtonElement>("[data-mode-toggle]");
  const chips = [...root.querySelectorAll<HTMLButtonElement>("[data-layer]")];
  if (!model || !stage || !canvas || !ctx || !controlsBar || !inject || !reset || !toggle) return;

  const n = model.layers.length;
  const X = (x: number) => (x - model.w / 2) * S;
  const Z = (y: number) => (y - model.h / 2) * S;
  const Y = (l: number) => ((n - 1) / 2 - l) * GAP;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);

  // ---- Colour: CSS tokens, re-read on theme change ------------------------
  const col: Record<Role, T.Color> = {
    ink: new THREE.Color(), muted: new THREE.Color(), faint: new THREE.Color(),
    accent: new THREE.Color(), surface: new THREE.Color(),
  };
  const tinted: Tinted[] = [];
  const readColors = () => {
    const s = getComputedStyle(document.documentElement);
    const v = (name: string, f: string) => s.getPropertyValue(name).trim() || f;
    col.ink.set(v("--ink", "#111111"));
    col.muted.set(v("--muted", "#55534d"));
    col.faint.set(v("--faint", "#8a877f"));
    col.accent.set(v("--accent", "#c8102e"));
    col.surface.set(v("--surface", "#fcfbf8"));
    for (const t of tinted) t.m.color.copy(col[t.role]);
  };
  const tint = <M extends T.Material & { color: T.Color }>(m: M, role: Role, base: number, layer: number) => {
    m.transparent = true;
    m.opacity = base;
    tinted.push({ m, role, base, layer });
    return m;
  };
  const ink = (role: Role, base: number, layer: number, dashed = false) =>
    tint(dashed
      ? new THREE.LineDashedMaterial({ dashSize: 0.045, gapSize: 0.035, depthWrite: false })
      : new THREE.LineBasicMaterial({ depthWrite: false }), role, base, layer);

  // ---- Labels (DOM) -------------------------------------------------------
  const css = new CSS2DRenderer();
  css.domElement.className = "xp-labels";
  css.domElement.setAttribute("aria-hidden", "true");
  stage.appendChild(css.domElement);
  const labels: { el: HTMLElement; layer: number }[] = [];
  const label = (rows: { t: string; cls: string }[], cls: string, layer: number, x: number, y: number, z: number) => {
    const el = document.createElement("div");
    el.className = `xp-lbl ${cls}`;
    const inner = document.createElement("span");
    for (const r of rows) {
      const s = document.createElement("span");
      s.className = r.cls;
      s.textContent = r.t;
      inner.appendChild(s);
    }
    el.appendChild(inner);
    const o = new CSS2DObject(el);
    o.position.set(x, y, z);
    scene.add(o);
    labels.push({ el, layer });
  };

  // ---- Plates -------------------------------------------------------------
  const pw = model.w * S + 0.3, pd = model.h * S + 0.3;
  const plateLines: T.LineBasicMaterial[] = [];
  const heat = new Array<number>(n).fill(0);
  model.layers.forEach((name, l) => {
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, pd).rotateX(-Math.PI / 2),
      tint(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthWrite: false }), "surface", 0.55, l),
    );
    fill.position.y = Y(l);
    fill.renderOrder = -1;
    scene.add(fill);
    const h = pw / 2, d = pd / 2, c = 0.16;
    const v = [
      -h, 0, -d, h, 0, -d, h, 0, -d, h, 0, d, h, 0, d, -h, 0, d, -h, 0, d, -h, 0, -d,
      // registration ticks just outside each corner
      -h - c, 0, -d, -h - 0.04, 0, -d, h + 0.04, 0, -d, h + c, 0, -d,
      -h - c, 0, d, -h - 0.04, 0, d, h + 0.04, 0, d, h + c, 0, d,
    ];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    const m = ink("faint", 0.95, l);
    plateLines.push(m);
    const outline = new THREE.LineSegments(geo, m);
    outline.position.y = Y(l);
    scene.add(outline);
    label([{ t: `L${l + 1}`, cls: "xp-l-id" }, { t: ` · ${name}`, cls: "" }], "xp-plate a-start", l, -h, Y(l), d + 0.08);
  });

  // ---- Nodes --------------------------------------------------------------
  const rounded = (w: number, d: number, r: number) => {
    const s = new THREE.Shape();
    const x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x + w, y + d - r);
    s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false);
    s.lineTo(x + r, y + d);
    s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(x, y + r);
    s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  };
  for (const nd of model.nodes) {
    const w = nd.w * S, d = nd.h * S;
    const g = new THREE.Group();
    g.position.set(X(nd.x + nd.w / 2), Y(nd.layer), Z(nd.y + nd.h / 2));
    const geo = nd.shape === "pill"
      ? new THREE.ExtrudeGeometry(rounded(w, d, d / 2), { depth: SLAB, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2)
      : new THREE.BoxGeometry(w, SLAB, d).translate(0, SLAB / 2, 0);
    g.add(new THREE.Mesh(geo, tint(new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), "surface", 1, nd.layer)));
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), ink(nd.hot ? "accent" : "ink", 1, nd.layer, nd.dashed));
    if (nd.dashed) edges.computeLineDistances();
    g.add(edges);
    if (nd.final) {
      // Final states carry a second, inset border on their top face.
      const inner = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(rounded(w - 0.08, d - 0.08, (d - 0.08) / 2).getPoints(10).map((p) => new THREE.Vector3(p.x, SLAB + 0.002, -p.y))),
        ink("ink", 0.8, nd.layer),
      );
      g.add(inner);
    }
    scene.add(g);
    label(
      nd.lines.map((ln) => ({ t: ln.t, cls: `xp-${ln.k}` })),
      nd.tx === undefined ? "xp-node" : "xp-node a-left",
      nd.layer, g.position.x, g.position.y + SLAB, g.position.z,
    );
  }

  // ---- Edges on their plates, arrowheads as flat ink triangles -------------
  const AL = 0.09, AW = 0.038;
  for (const e of model.edges) {
    const pts = e.pts.map(([x, y]) => new THREE.Vector3(X(x), Y(e.layer) + 0.004, Z(y)));
    if (e.arrow && pts.length > 1) {
      const tip = pts[pts.length - 1].clone();
      const dir = tip.clone().sub(pts[pts.length - 2]).normalize();
      const base = tip.clone().addScaledVector(dir, -AL);
      pts[pts.length - 1] = base.clone().addScaledVector(dir, 0.01);
      const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(AW);
      const tri = new THREE.BufferGeometry().setFromPoints([tip, base.clone().add(side), base.clone().sub(side)]);
      scene.add(new THREE.Mesh(tri, tint(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthWrite: false }), "ink", 1, e.layer)));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ink("ink", 0.95, e.layer, e.dashed));
    if (e.dashed) line.computeLineDistances();
    scene.add(line);
  }
  for (const r of model.rules ?? []) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(X(r.x1), Y(r.layer) + 0.003, Z(r.y1)), new THREE.Vector3(X(r.x2), Y(r.layer) + 0.003, Z(r.y2))]),
      ink("faint", 0.9, r.layer, true),
    );
    line.computeLineDistances();
    scene.add(line);
  }

  // ---- Conduits: square ducts between plates, with ports at both ends ------
  const q = 0.02;
  for (const c of model.connectors) {
    const x = X(c.x), z = Z(c.y), y0 = Y(c.from), y1 = Y(c.to);
    const v: number[] = [];
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) v.push(x + sx * q, y0, z + sz * q, x + sx * q, y1, z + sz * q);
    for (const y of [y0, y1]) {
      const p = q * 2.4;
      v.push(x - p, y, z - p, x + p, y, z - p, x + p, y, z - p, x + p, y, z + p, x + p, y, z + p, x - p, y, z + p, x - p, y, z + p, x - p, y, z - p);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    const duct = new THREE.LineSegments(geo, ink("ink", 0.7, -1, c.dashed));
    if (c.dashed) duct.computeLineDistances();
    scene.add(duct);
  }

  // ---- Notes and edge tags ------------------------------------------------
  for (const nt of model.notes) {
    const y = Y(nt.layer) + 0.01;
    if (nt.k === "tag") label([{ t: nt.t, cls: "" }], "xp-tagdot", nt.layer, X(nt.x), y, Z(nt.y));
    else label([{ t: nt.t, cls: `xp-${nt.k}` }], `a-${nt.anchor ?? "start"}`, nt.layer, X(nt.x), y, Z(nt.y - 4));
  }

  // ---- Packets ------------------------------------------------------------
  const sphere = new THREE.SphereGeometry(0.05, 18, 12);
  const packetMat = (o: number) => tint(new THREE.MeshBasicMaterial({ depthWrite: false }), "accent", o, -1);
  const plans: Plan[] = model.routes.map((route) => {
    const pts: T.Vector3[] = [], ts: number[] = [], layers: number[] = [];
    route.forEach(([x, y, l], k) => {
      const p = new THREE.Vector3(X(x), Y(l) + LIFT, Z(y));
      if (k > 0) {
        const prev = pts[pts.length - 1];
        const t0 = ts[ts.length - 1];
        if (l !== route[k - 1][2]) {      // pause at the port, then drop
          pts.push(prev.clone()); ts.push(t0 + DWELL); layers.push(route[k - 1][2]);
        }
        ts.push(ts[ts.length - 1] + prev.distanceTo(p) / SPEED);
      } else ts.push(0);
      pts.push(p);
      layers.push(l);
    });
    if (pts.length === 1) { pts.push(pts[0].clone()); ts.push(0.4); layers.push(layers[0]); }
    const head = new THREE.Mesh(sphere, packetMat(1));
    const trail = [0.55, 0.32, 0.16].map((o, k) => {
      const m = new THREE.Mesh(sphere, packetMat(o));
      m.scale.setScalar(0.72 - k * 0.16);
      return m;
    });
    for (const m of [head, ...trail]) { m.visible = false; m.renderOrder = 2; scene.add(m); }
    return { pts, ts, layers, dur: ts[ts.length - 1], delay: Infinity, t0: 0, head, trail };
  });
  const at = (p: Plan, t: number, out: T.Vector3) => {
    if (t <= 0) return out.copy(p.pts[0]);
    for (let k = 1; k < p.ts.length; k++) {
      if (t <= p.ts[k]) {
        const span = p.ts[k] - p.ts[k - 1];
        return out.lerpVectors(p.pts[k - 1], p.pts[k], span > 0 ? (t - p.ts[k - 1]) / span : 1);
      }
    }
    return out.copy(p.pts[p.pts.length - 1]);
  };

  // ---- Camera + controls --------------------------------------------------
  const controls = new OrbitControls(camera, stage);
  stage.style.touchAction = "pan-y";   // a vertical swipe still scrolls the page
  controls.enablePan = false;
  controls.enableZoom = false;         // until engaged
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.8;
  controls.dampingFactor = 0.08;

  const center = new THREE.Vector3();
  const home = new THREE.Vector3();
  const box = new THREE.Box3();
  const corners = Array.from({ length: 8 }, () => new THREE.Vector3());
  const tmp = new THREE.Vector3();
  let fitDist = 10;
  const fitHome = () => {
    box.makeEmpty();
    scene.updateMatrixWorld(true);
    scene.traverse((o) => { if (o.visible && ((o as T.Mesh).isMesh || (o as T.Line).isLine)) box.expandByObject(o); });
    box.getCenter(center);
    const dir = new THREE.Vector3().setFromSphericalCoords(1, POLAR, AZIM);
    let d = box.getSize(tmp).length();
    for (let k = 0; k < 4; k++) {
      camera.position.copy(center).addScaledVector(dir, d);
      camera.lookAt(center);
      camera.updateMatrixWorld();
      let m = 0;
      corners.forEach((c, i) => {
        c.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
        m = Math.max(m, Math.abs(c.x), Math.abs(c.y));
      });
      d *= m / FILL;
    }
    fitDist = d;
    home.copy(center).addScaledVector(dir, d);
    controls.minDistance = d * 0.35;
    controls.maxDistance = d * 2.2;
  };

  // ---- State --------------------------------------------------------------
  let cssW = 1, cssH = 1;
  let visible = false;
  let pristine = true;
  let inspected = false;
  let active = -1;
  let release = 0;
  let flight: { t: number; total: number; hops: { t: number; l: number }[]; next: number; still: boolean } | null = null;
  let tween: { t: number; p0: T.Vector3; c0: T.Vector3 } | null = null;

  const inspect = () => {
    if (inspected) return;
    inspected = true;
    document.dispatchEvent(new CustomEvent("dossier:inspect", { detail: { sector: FIELDWORK } }));
  };
  const surge = () =>
    document.dispatchEvent(new CustomEvent("world:pulse", { detail: { sector: "fieldwork", kind: "conduit" } }));

  const dim = () => {
    for (const t of tinted) t.m.opacity = t.base * (active < 0 || t.layer < 0 || t.layer === active ? 1 : 0.28);
    for (const lb of labels) lb.el.style.opacity = active < 0 || lb.layer === active ? "" : "0.3";
  };
  const setActive = (i: number) => {
    window.clearTimeout(release);
    if (i === active) return;
    active = i;
    chips.forEach((c, k) => c.classList.toggle("is-active", k === i));
    dim();
    kick();
  };

  // ---- Frame --------------------------------------------------------------
  let last = 0;
  const ease = (x: number) => 1 - Math.pow(1 - x, 3);
  const tick = (dt: number) => {
    let alive = false;
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / 0.75);
      const e = reduce.matches ? 1 : ease(tween.t);
      camera.position.lerpVectors(tween.p0, home, e);
      controls.target.lerpVectors(tween.c0, center, e);
      if (tween.t >= 1 || reduce.matches) { tween = null; pristine = true; }
      alive = true;
    }
    if (flight) {
      const f = flight;
      if (!f.still) f.t += dt;
      while (f.next < f.hops.length && f.hops[f.next].t <= f.t) {
        const l = f.hops[f.next++].l;
        setActive(l);
        heat[l] = 1;
        sfx.packet(true);
        surge();
      }
      for (const p of plans) {
        const local = f.still ? p.dur : f.t - p.delay;
        const on = p.delay !== Infinity && local >= p.t0 && local <= p.dur + 0.05;
        p.head.visible = on;
        if (on) at(p, local, p.head.position);
        p.trail.forEach((m, k) => {
          m.visible = on && !f.still && local - (k + 1) * 0.045 > p.t0;
          if (m.visible) at(p, local - (k + 1) * 0.045, m.position);
        });
      }
      if (f.t >= f.total + (f.still ? 0 : 0.3)) {
        if (f.still) { f.t += dt; if (f.t < f.total + 1.4) return true; }
        stop();
      }
      alive = true;
    }
    for (let l = 0; l < n; l++) {
      if (heat[l] > 0) { heat[l] = reduce.matches ? 0 : Math.max(0, heat[l] - dt * 1.4); alive ||= heat[l] > 0; }
      plateLines[l].color.lerpColors(col.faint, col.accent, flight?.still && l === active ? 1 : heat[l]);
    }
    return alive;
  };

  const job = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (!visible || root.dataset.mode !== "3d") { last = 0; return false; }
    let alive = tick(dt);
    controls.enableDamping = !reduce.matches;
    if (controls.update()) alive = true;
    // Labels keep their printed size at the default view and scale gently with zoom.
    const ppu = cssH / 2 / (camera.position.distanceTo(controls.target) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    css.domElement.style.setProperty("--ls", Math.min(1.2, Math.max(0.62, ppu * S)).toFixed(3));
    drawPass(gl, scene, camera, ctx, cssW, cssH);
    css.render(scene, camera);
    if (!alive) last = 0;
    return alive;
  };
  const kick = () => request(job);

  // ---- Packets: fly --------------------------------------------------------
  function stop() {
    flight = null;
    for (const p of plans) for (const m of [p.head, ...p.trail]) m.visible = false;
    delete root.dataset.flow;
    setActive(-1);
    kick();
  }
  function fly(from: number) {
    inspect();
    // Each route joins at the first point on or below `from`; all arrive together.
    const legs = plans.map((p) => {
      const k = p.layers.findIndex((l) => l >= from);
      return k < 0 ? null : { p, t0: p.ts[k] };
    });
    const live = legs.filter((x): x is { p: Plan; t0: number } => !!x);
    if (!live.length) return;
    const total = Math.max(...live.map(({ p, t0 }) => p.dur - t0));
    const hops: { t: number; l: number }[] = [];
    for (const p of plans) p.delay = Infinity;
    for (const { p, t0 } of live) {
      p.delay = total - p.dur;   // shorter routes leave later, so every packet arrives together
      p.t0 = t0;
      for (let k = 1; k < p.pts.length; k++) {
        if (p.ts[k] > t0 && p.layers[k] !== p.layers[k - 1]) hops.push({ t: p.delay + p.ts[k], l: p.layers[k] });
      }
    }
    hops.sort((a, b) => a.t - b.t);
    const still = reduce.matches;
    flight = { t: still ? total : 0, total, hops: still ? [] : hops, next: 0, still };
    root.dataset.flow = "";
    sfx.packet();
    surge();
    const lead = live.reduce((a, b) => (b.p.dur - b.t0 > a.p.dur - a.t0 ? b : a));
    if (still) {
      const lastL = lead.p.layers[lead.p.layers.length - 1];
      setActive(lastL);
    } else {
      // Start on the plate the lead packet leaves from.
      setActive(lead.p.layers[lead.p.ts.findIndex((t) => t >= lead.t0)] ?? from);
    }
    kick();
  }

  // ---- Wiring -------------------------------------------------------------
  const engage = (on: boolean) => {
    controls.enableZoom = on;
    stage.toggleAttribute("data-engaged", on);
  };
  stage.addEventListener("pointerdown", () => { engage(true); inspect(); }, { capture: true });
  stage.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") engage(false); });
  controls.addEventListener("start", () => {
    pristine = false;
    tween = null;
    sfx.relay();
    kick();
  });
  controls.addEventListener("change", kick);

  chips.forEach((c, i) => {
    const hover = () => {
      if (flight) return;
      window.clearTimeout(release);
      if (i === active) return;
      setActive(i);
      sfx.relay();
      surge();
      inspect();
    };
    const leave = () => {
      if (flight) return;
      window.clearTimeout(release);
      release = window.setTimeout(() => setActive(-1), 160);
    };
    c.addEventListener("pointerenter", hover);
    c.addEventListener("pointerleave", leave);
    c.addEventListener("focus", hover);
    c.addEventListener("blur", leave);
    c.addEventListener("click", () => fly(i));
  });
  inject.addEventListener("click", () => fly(0));
  reset.addEventListener("click", () => {
    sfx.relay(false);
    inspect();
    tween = { t: 0, p0: camera.position.clone(), c0: controls.target.clone() };
    kick();
  });
  toggle.addEventListener("click", () => {
    const to3d = root.dataset.mode !== "3d";
    root.dataset.mode = to3d ? "3d" : "flat";
    toggle.setAttribute("aria-pressed", String(to3d));
    if (!to3d && flight) stop();
    sfx.relay(false);
    surge();
    inspect();
    kick();
  });

  const resize = () => {
    cssW = Math.max(1, stage.clientWidth);
    cssH = Math.max(1, stage.clientHeight);
    const dpr = renderer.getPixelRatio();
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    camera.aspect = cssW / cssH;
    camera.updateProjectionMatrix();
    css.setSize(cssW, cssH);
    fitHome();
    if (pristine && !tween) {
      camera.position.copy(home);
      controls.target.copy(center);
    } else {
      // Keep the visitor's angle; just keep the zoom inside the new limits.
      const d = camera.position.distanceTo(controls.target);
      if (d > controls.maxDistance || d < controls.minDistance) {
        tmp.copy(camera.position).sub(controls.target).setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, d)));
        camera.position.copy(controls.target).add(tmp);
      }
    }
    controls.update();
    kick();
  };
  new ResizeObserver(resize).observe(stage);
  window.addEventListener("resize", kick, { passive: true });   // the shared renderer's DPR may change
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }).observe(stage);
  new MutationObserver(() => { readColors(); kick(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  readColors();
  dim();
  root.dataset.mode = "3d";
  toggle.setAttribute("aria-pressed", "true");
  controlsBar.hidden = false;
  resize();
}

export function initExploded() {
  const roots = [...document.querySelectorAll<HTMLElement>("[data-exploded]")];
  if (!roots.length) return;
  // Three.js loads only when a diagram comes near the viewport.
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const root = e.target as HTMLElement;
      void getGL().then((gl) => (gl ? mount(root, gl) : undefined)).catch(() => {});
    }
  }, { rootMargin: "800px 0px" });
  roots.forEach((r) => io.observe(r));
}
