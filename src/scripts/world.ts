// The Mission World: one Three.js scene the camera flies through as the page
// scrolls. Five chambers sit along -Z (see ./sectors); the camera holds near a
// chamber while its folios are read, then transits to the next one.
//
//   01 SCAN          LiDAR point cloud pinned to the hero, red sweep laser,
//                    cursor ray; publishes 2D boxes for Hero's overlay.
//   02 TRAJECTORY    orbital timeline path with milestone rings.
//   03 FIELD WORK    wireframe artifact grid (reacts to hovered cards) and a
//                    data conduit (packets surge on diagram interaction).
//   04 ARCHITECTURE  three-layer system lattice, packets between planes.
//   05 UPLINK        converging beacon rings; lock red once decoded.
//
// Plus: a morph core (one point swarm ahead of the craft that reshapes from
// each chamber's form into the next during transit), a survey-point depth
// field along the whole flight, a wireframe
// station gate at each checkpoint (radar lock, SCAN STATION sweep), and one
// clickable beacon per chamber in the margins.
//
// The craft: the camera flies on the page scroll (driven by the wheel, or by
// thrust from ./pilot), with inertia, a nose dip / lift under acceleration and
// a gentle bank with the cockpit look-around.
//
// Budget: the site's one WebGL context (./gl, shared with the 3D diagrams),
// DPR ≤ 1.5, ~35 draw calls, loop paused when the tab is hidden, still frames
// (no flight, no sweep, no pitch or bank) under prefers-reduced-motion.

import type { Group, LineBasicMaterial, LineLoop, Matrix4, Object3D, Vector3 } from "three";
import { SECTORS, SPACING, VIEW, chamberZ, dockZ, sectorOfFolio, stationAt } from "./sectors";
import { locate, measure, getState } from "./mission";
import { getGL, request, setMain } from "./gl";
import { sfx } from "./sfx";

type ScanBox = { x: number; y: number; w: number; h: number; state: "off" | "scan" | "lock"; conf: number };
type ScanFrame = { live: boolean; boxes: ScanBox[] };
type Chamber = { group: Object3D; z: number; update: (t: number, dt: number) => void };

export async function bootWorld(cv: HTMLCanvasElement) {
  const gl = await getGL();
  if (!gl) return; // No WebGL: the HUD and page still work; the desk is the fallback.
  const { THREE, renderer } = gl;

  const html = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const small = window.matchMedia("(max-width: 767px)");
  const wide = window.matchMedia("(min-width: 1024px)");
  const density = () => (small.matches ? 0.38 : (navigator.hardwareConcurrency || 8) <= 4 ? 0.6 : 1);

  const FOV = 38;
  const LOOK = THREE.MathUtils.degToRad(4);   // cockpit look-around
  const N = SECTORS.length;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xebe7dc, 60, 190);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  camera.rotation.order = "YXZ";

  // -------------------------------------------------------------------------
  // Colours from the CSS tokens. Shader uniforms hold these Color objects by
  // reference; line materials are re-tinted by role on theme change.
  // -------------------------------------------------------------------------
  const C = { ink: new THREE.Color(), faint: new THREE.Color(), accent: new THREE.Color(), desk: new THREE.Color() };
  type Role = keyof typeof C;
  const tinted: [LineBasicMaterial, Role][] = [];
  const readColors = () => {
    const s = getComputedStyle(html);
    C.ink.set(s.getPropertyValue("--ink").trim() || "#111111");
    C.faint.set(s.getPropertyValue("--faint").trim() || "#8a877f");
    C.accent.set(s.getPropertyValue("--accent").trim() || "#c8102e");
    C.desk.set(s.getPropertyValue("--desk").trim() || "#ebe7dc");
    (scene.fog as InstanceType<typeof THREE.Fog>).color.copy(C.desk);
    for (const [m, r] of tinted) if (!m.userData.hot) m.color.copy(C[r]);
  };
  const lineMat = (role: Role, opacity: number) => {
    const m = new THREE.LineBasicMaterial({ transparent: true, opacity, depthWrite: false });
    tinted.push([m, role]);
    return m;
  };

  // Deterministic randomness: the world is the same on every visit.
  let seed = 7;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const px = { value: 1 };   // shared DPR uniform

  // Ink points: size-attenuated discs that fade in near the camera and out in
  // the distance; a few (aSeed > 0.94) can be drawn as survey crosses.
  const inkPoints = (
    pos: Float32Array,
    o: { role?: Role; size?: number; alpha?: number; near?: number; far?: number; crosses?: boolean } = {},
  ) => {
    const n = pos.length / 3;
    const seeds = new Float32Array(n);
    for (let i = 0; i < n; i++) seeds[i] = rand();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uPx: px,
        uColor: { value: C[o.role ?? "ink"] },
        uSize: { value: o.size ?? 1 },
        uAlpha: { value: o.alpha ?? 0.5 },
        uNear: { value: o.near ?? 10 },
        uFar: { value: o.far ?? 150 },
        uCross: { value: o.crosses ? 1 : 0 },
      },
      vertexShader: /* glsl */ `
        uniform float uPx, uSize, uNear, uFar, uCross;
        attribute float aSeed;
        varying float vA;
        varying float vCross;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float d = -mv.z;
          vA = smoothstep(1.5, uNear, d) * (1.0 - smoothstep(uFar * 0.45, uFar, d));
          vCross = step(0.94, aSeed) * uCross;
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min(uPx * uSize * mix(1.0, 3.2, vCross) * (0.75 + aSeed * 0.5) * (34.0 / max(d, 0.1)), uPx * 12.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uAlpha;
        varying float vA;
        varying float vCross;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float disc = 1.0 - smoothstep(0.3, 0.5, length(c));
          float plus = max(step(abs(c.x), 0.07), step(abs(c.y), 0.07)) * step(length(c), 0.5);
          float a = mix(disc, plus, vCross) * vA * uAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(uColor, a);
        }
      `,
    });
    const p = new THREE.Points(geo, mat);
    p.frustumCulled = false;
    return p;
  };

  const circle = (r: number, seg = 48) => {
    const pts: Vector3[] = [];
    for (let i = 0; i < seg; i++) pts.push(new THREE.Vector3(Math.cos((i / seg) * Math.PI * 2) * r, Math.sin((i / seg) * Math.PI * 2) * r, 0));
    return new THREE.BufferGeometry().setFromPoints(pts);
  };

  // Where the desk margin sits, in world units, at distance d from the camera.
  let W = 1, H = 1;
  const halfH = (d: number) => d * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const marginX = (d: number) => {
    const sheet = Math.min(1152, W - 48);
    const ndc = Math.max(0.82, 1 - (W - sheet) / 2 / W);
    return ndc * halfH(d) * (W / H);
  };

  // =========================================================================
  // Depth field: survey points along the whole flight
  // =========================================================================
  const buildField = () => {
    const n = Math.round(3200 * density());
    const pos = new Float32Array(n * 3);
    const z1 = VIEW + 30, z0 = chamberZ(N - 1) - 120;
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (rand() * 2 - 1) * 60;
      pos[i * 3 + 1] = (rand() * 2 - 1) * 36;
      pos[i * 3 + 2] = z0 + rand() * (z1 - z0);
    }
    return pos;
  };
  let field = inkPoints(buildField(), { role: "faint", size: 1, alpha: 0.68, near: 16, far: 130, crosses: true });
  scene.add(field);

  // =========================================================================
  // Station gates: one wireframe gate per checkpoint, GATE_AHEAD in front of
  // the dock, sized so its brackets line the viewport edges while docked (the
  // folio covers the middle). Each is distinct: corner chamfer, tick count and
  // a glyph in the margin for the chamber's work. A radar lock tints the gate
  // red; SCAN STATION sends a red scan frame through it toward the craft;
  // scanned stations keep red rear brackets.
  // =========================================================================
  const GATE_AHEAD = 32;       // gate distance from the docked camera
  const GATE_DEPTH = 3.2;      // front-to-rear brackets
  type Gate = {
    g: Group; frame: Group; front: LineBasicMaterial; rear: LineBasicMaterial;
    glyph: Object3D; glyphMat: LineBasicMaterial;
    sweep: LineLoop; sweepMat: LineBasicMaterial; sweepAge: number; lock: number; side: number;
  };
  const edgesOf = (geo: ConstructorParameters<typeof THREE.EdgesGeometry>[0]) => new THREE.EdgesGeometry(geo, 20);
  const glyphGeos = [
    edgesOf(new THREE.IcosahedronGeometry(0.9, 0)),          // 01 scan: a sensed solid
    edgesOf(new THREE.TorusGeometry(0.8, 0.14, 4, 20)),      // 02 trajectory: an orbit
    edgesOf(new THREE.BoxGeometry(1.2, 1.2, 1.2)),           // 03 field work: an artifact
    edgesOf(new THREE.BoxGeometry(1.5, 0.1, 1.5)),           // 04 architecture: stacked planes
    edgesOf(new THREE.ConeGeometry(0.65, 1.6, 6, 1, true)),  // 05 uplink: an antenna
  ];
  const gates: Gate[] = SECTORS.map((_, i) => {
    const g = new THREE.Group();
    g.position.z = dockZ(i) - GATE_AHEAD;
    const frame = new THREE.Group();
    g.add(frame);
    const L = 0.2;                     // bracket arm, as a fraction of the half-size
    const c = [0, 0.05, 0.09, 0.03, 0.12][i] ?? 0.06;   // corner chamfer: each gate cut differently
    const ring = (z: number) => {
      const v: number[] = [];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        v.push(sx * (1 - L), sy, z, sx * (1 - c), sy, z);
        if (c > 0) v.push(sx * (1 - c), sy, z, sx, sy * (1 - c), z);
        v.push(sx, sy * (1 - c), z, sx, sy * (1 - L), z);
      }
      return v;
    };
    const fv = ring(0);
    for (let k = 0; k <= i; k++) {     // station ticks, left edge
      const y = 0.42 - k * 0.045;
      fv.push(-1, y, 0, -1 + 0.025, y, 0);
    }
    for (const sx of [-1, 1]) fv.push(sx, 0.06, 0, sx, -0.06, 0, sx, 0, 0, sx * 0.96, 0, 0);   // lock marks, mid edges
    const rv = ring(-GATE_DEPTH);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) rv.push(sx, sy * (1 - c), 0, sx, sy * (1 - c), -GATE_DEPTH);   // struts
    const seg = (v: number[], m: LineBasicMaterial) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
      const o = new THREE.LineSegments(geo, m);
      o.frustumCulled = false;
      frame.add(o);
    };
    const front = lineMat("ink", 0.78);
    const rear = lineMat("faint", 0.8);
    seg(fv, front);
    seg(rv, rear);
    const glyphMat = lineMat("ink", 0.95);
    let glyph: Object3D;
    if (i === 3) {
      glyph = new THREE.Group();
      for (const y of [-0.6, 0, 0.6]) {
        const p = new THREE.LineSegments(glyphGeos[3], glyphMat);
        p.position.y = y;
        glyph.add(p);
      }
    } else glyph = new THREE.LineSegments(glyphGeos[i], glyphMat);
    glyph.rotation.set(0.4, 0.5, 0);
    g.add(glyph);
    const sweepMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, color: C.accent });
    const sweep = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1, -1, 0), new THREE.Vector3(1, -1, 0), new THREE.Vector3(1, 1, 0), new THREE.Vector3(-1, 1, 0)]),
      sweepMat,
    );
    sweep.visible = false;
    sweep.frustumCulled = false;
    frame.add(sweep);
    scene.add(g);
    return { g, frame, front, rear, glyph, glyphMat, sweep, sweepMat, sweepAge: 9, lock: 0, side: i % 2 ? 1 : -1 };
  });

  // =========================================================================
  // 01 · SCAN — LiDAR point cloud pinned to the hero
  // =========================================================================
  const SPAN = 13.5;          // scene width in its own units
  const DIST = 26;            // rig distance from the camera
  const SCAN_EDGE = 11.5;     // the laser sweeps scan-space x over ±edge
  // Anchor fractions of [data-scan-anchor] and on-screen width (× anchor width / viewport).
  const ANCHOR = { lg: { x: 0.0, y: 0.58, w: 1.4, max: 640 }, sm: { x: 0.8, y: 0.55, w: 0.75, max: 360 } };
  const CONF = [0.97, 0.94, 0.91]; // illustrative detector confidences: cuboid, sphere, torus

  let hulls: Vector3[][] = [];
  const compose = (x: number, y: number, z: number, rx: number, ry: number, rz: number) =>
    new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));

  const buildScan = () => {
    seed = 20261130;
    const d = density();
    const pos: number[] = [], seeds: number[] = [], obj: number[] = [];
    const v = new THREE.Vector3();
    hulls = [[], [], []];
    const push = (i: number, m: Matrix4 | null, x: number, y: number, z: number) => {
      v.set(x, y, z);
      if (m) v.applyMatrix4(m);
      pos.push(v.x, v.y, v.z);
      if (i < 3 && rand() < 0.03) hulls[i].push(v.clone());
      seeds.push(rand());
      obj.push(i);
    };
    // Back-left cuboid, front-right sphere, a wide ring threading both; all on the floor.
    const mBox = compose(-2.6, -2.4, -7.5, 0, 0.62, 0);
    const hb = 1.6;
    for (let k = 0, n = Math.round(4200 * d); k < n; k++) {
      const face = Math.floor(rand() * 6);
      const s = face % 2 ? hb : -hb;
      let a = (rand() * 2 - 1) * hb, b = (rand() * 2 - 1) * hb;
      if (rand() < 0.3) { if (rand() < 0.5) a = Math.sign(a || 1) * hb; else b = Math.sign(b || 1) * hb; }
      const ax = face >> 1;
      if (ax === 0) push(0, mBox, s, a, b); else if (ax === 1) push(0, mBox, a, s, b); else push(0, mBox, a, b, s);
    }
    const mSph = compose(2.6, -1.9, 6.5, 0, 0, 0);
    const R = 2.1;
    for (let k = 0, n = Math.round(4400 * d); k < n; k++) {
      const y = 1 - ((k + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), th = k * 2.399963;
      push(1, mSph, Math.cos(th) * r * R, y * R, Math.sin(th) * r * R);
    }
    const mTor = compose(0, -1.6, -0.5, 1.45, 0, 0.1);
    const RT = 7.4, rt = 0.28;
    for (let k = 0, n = Math.round(3200 * d); k < n; k++) {
      const u = rand() * Math.PI * 2, w = rand() * Math.PI * 2;
      push(2, mTor, (RT + rt * Math.cos(w)) * Math.cos(u), (RT + rt * Math.cos(w)) * Math.sin(u), rt * Math.sin(w));
    }
    const step = 0.55 / Math.sqrt(d);
    for (let x = -11; x <= 11; x += step) for (let z = -11; z <= 11; z += step) if (x * x + z * z < 121) push(3, null, x, -4.0, z);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
    geo.setAttribute("aObj", new THREE.Float32BufferAttribute(obj, 1));
    return geo;
  };

  const su = {
    uTime: { value: 0 }, uPx: px, uDist: { value: DIST }, uScale: { value: 1 },
    uCenter: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3(1, 0, 0) },
    uScan: { value: -SCAN_EDGE }, uDecay: { value: 0 }, uFocus: { value: -1 },
    uPointer: { value: new THREE.Vector3(0, 0, -1e3) }, uPointerOn: { value: 0 },
    uInk: { value: C.ink }, uAccent: { value: C.accent },
  };
  const scanMat = new THREE.ShaderMaterial({
    uniforms: su,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime, uPx, uDist, uScale, uScan, uDecay, uFocus, uPointerOn;
      uniform vec3 uCenter, uRight, uPointer;
      attribute float aSeed;
      attribute float aObj;
      varying float vHot;
      varying float vAlpha;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float sx = dot(wp.xyz - uCenter, uRight) / uScale;            // scan-space x (screen-aligned)
        float live = 1.0 - uDecay;
        float res = (1.0 - smoothstep(uScan - 1.4, uScan + 0.15, sx)) * live;
        float bd = (sx - uScan) * 2.4;
        float band = exp(-bd * bd) * live;

        float t = uTime * 9.0;   // sensor jitter until resolved
        wp.xyz += vec3(sin(t * 0.71 + aSeed * 83.0), sin(t * 0.63 + aSeed * 157.0), sin(t * 0.87 + aSeed * 231.0))
                * (1.0 - res) * 0.14 * uScale;

        vec3 toP = wp.xyz - uPointer;                                    // cursor ray lift
        float lift = exp(-dot(toP, toP) / (uScale * uScale) * 0.32) * uPointerOn;
        wp.xyz += normalize(cameraPosition - wp.xyz) * lift * 0.9 * uScale;

        float isFloor = step(2.5, aObj);
        float focus = (1.0 - step(0.5, abs(aObj - uFocus))) * (1.0 - isFloor);
        float rim = mix(1.0, 1.0 - smoothstep(5.0, 11.0, length(position.xz)), isFloor);

        vec4 mv = viewMatrix * wp;
        gl_Position = projectionMatrix * mv;
        // Sized and inked to read as crisp architectural ink in the open launch bay.
        float size = mix(2.7, 1.8, isFloor) * (1.0 + band * 1.7 + lift * 0.7 + focus * 0.35);
        gl_PointSize = uPx * size * (uDist / max(-mv.z, 0.1));
        vHot = clamp(max(band, max(focus * 0.85, lift * 0.55)), 0.0, 1.0);
        vAlpha = rim * mix(0.62, 1.0, res) * mix(1.0, 0.72, isFloor) + band * 0.55;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk;
      uniform vec3 uAccent;
      varying float vHot;
      varying float vAlpha;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        float a = (1.0 - smoothstep(0.38, 0.5, r)) * min(vAlpha, 1.0);
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(uInk, uAccent, vHot), a);
      }
    `,
  });
  const rig = new THREE.Group();
  const cloud = new THREE.Points(buildScan(), scanMat);
  cloud.frustumCulled = false;
  rig.add(cloud);
  scene.add(rig);

  const tmp = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const anchorEl = () => document.querySelector<HTMLElement>(`[data-scan-anchor="${wide.matches ? "lg" : "sm"}"]`);

  // Pin the rig to the anchor's screen position. False when it is off-screen.
  const placeRig = () => {
    const el = anchorEl();
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (r.bottom < -H * 0.3 || r.top > H * 1.3) return false;
    const a = wide.matches ? ANCHOR.lg : ANCHOR.sm;
    const cx = r.left + r.width * a.x;
    const cy = r.top + r.height * a.y;
    const wpx = Math.min((wide.matches ? r.width : W) * a.w, a.max);
    camera.getWorldDirection(fwd);
    tmp.set((cx / W) * 2 - 1, -(cy / H) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
    rig.position.copy(camera.position).addScaledVector(tmp, DIST / tmp.dot(fwd));
    const s = (wpx * 2 * halfH(DIST)) / H / SPAN;
    rig.scale.setScalar(s);
    su.uScale.value = s;
    su.uCenter.value.copy(rig.position);
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    su.uRight.value.copy(right);
    return true;
  };

  const frame: ScanFrame = { live: false, boxes: CONF.map((): ScanBox => ({ x: 0, y: 0, w: 0, h: 0, state: "off", conf: 0 })) };
  let wasLive = false;
  const projectBoxes = () => {
    rig.updateMatrixWorld();
    const s = su.uScale.value, c = su.uCenter.value, scan = su.uScan.value;
    const decaying = su.uDecay.value > 0.35;
    hulls.forEach((pts, i) => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, s0 = Infinity, s1 = -Infinity;
      for (const p of pts) {
        tmp.copy(p).applyMatrix4(rig.matrixWorld);
        const sx = tmp.clone().sub(c).dot(right) / s;
        s0 = Math.min(s0, sx); s1 = Math.max(s1, sx);
        tmp.project(camera);
        const X = (tmp.x + 1) * 0.5 * W, Y = (1 - tmp.y) * 0.5 * H;
        x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
      }
      const b = frame.boxes[i];
      b.x = x0; b.y = y0; b.w = x1 - x0; b.h = y1 - y0;
      const p = Math.min(1, Math.max(0, (scan - s0) / (s1 - s0)));
      b.state = decaying || scan < s0 ? "off" : scan > s1 + 0.3 ? "lock" : "scan";
      b.conf = CONF[i] * (b.state === "lock" ? 1 : 0.35 + p * 0.6);
    });
  };
  const publishBoxes = () => {
    if (frame.live || wasLive) document.dispatchEvent(new CustomEvent("scan:frame", { detail: frame }));
    wasLive = frame.live;
  };

  const SWEEP = 4.6, HOLD = 4.2, DECAY = 1.2, GAP = 0.5;
  const CYCLE = SWEEP + HOLD + DECAY + GAP;
  let lastCycle = -1;
  let scanT0 = 0;            // PULSE SCAN restarts the sweep from here
  const scanAt = (time: number) => {
    const c = time % CYCLE;
    if (c < SWEEP) return { scan: -SCAN_EDGE + (c / SWEEP) * SCAN_EDGE * 2, decay: 0 };
    if (c < SWEEP + HOLD) return { scan: SCAN_EDGE, decay: 0 };
    if (c < SWEEP + HOLD + DECAY) return { scan: SCAN_EDGE, decay: (c - SWEEP - HOLD) / DECAY };
    return { scan: -SCAN_EDGE, decay: 0 };
  };

  // =========================================================================
  // Chambers 02–05
  // =========================================================================
  const chambers: Chamber[] = [];
  const pulse = { artifact: -1, artifactHeat: [0, 0, 0, 0, 0, 0], conduit: 0 };
  const conduitSpan = { zA: 0, zB: 0 };   // set by chamber 03

  // ---- 02 · TRAJECTORY: orbital timeline path ------------------------------
  {
    const z0 = chamberZ(1);
    const g = new THREE.Group();
    const ctrl: Vector3[] = [];
    for (let k = 0; k < 10; k++) {
      const a = k * 0.85 + 0.4, r = 12 + Math.sin(k * 1.3) * 2.5;
      ctrl.push(new THREE.Vector3(Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.7, z0 + 60 - k * 13));
    }
    const curve = new THREE.CatmullRomCurve3(ctrl);
    const path = curve.getSpacedPoints(900);
    const pp = new Float32Array(path.length * 3);
    path.forEach((p, i) => p.toArray(pp, i * 3));
    g.add(inkPoints(pp, { size: 1.3, alpha: 1, near: 6, far: 120 }));
    const ringGeo = circle(0.9, 32);
    for (let k = 1; k < 9; k++) {
      const ring = new THREE.LineLoop(ringGeo, lineMat("ink", 0.88));
      ring.position.copy(curve.getPointAt(k / 9));
      g.add(ring);
    }
    // The red marker rides the path with the visitor's progress through the sector.
    const TRAIL = 10;
    const mp = new Float32Array(TRAIL * 3);
    const marker = inkPoints(mp, { role: "accent", size: 2.4, alpha: 1, near: 4, far: 140 });
    g.add(marker);
    let u = 0;
    chambers.push({
      group: g, z: z0,
      update: (t, dt) => {
        const s = getState();
        const target = s.sector === 1 ? s.f : s.sector > 1 ? 1 : 0;
        u += (target - u) * (1 - Math.pow(0.02, dt));
        const attr = marker.geometry.getAttribute("position") as InstanceType<typeof THREE.BufferAttribute>;
        for (let k = 0; k < TRAIL; k++) curve.getPointAt(Math.max(0, Math.min(1, u - k * 0.004 + Math.sin(t * 2) * 0.0005)), tmp).toArray(attr.array as Float32Array, k * 3);
        attr.needsUpdate = true;
      },
    });
    scene.add(g);
  }

  // ---- 03 · FIELD WORK: artifact grid + data conduit ------------------------
  const artifacts: { obj: Object3D; mat: LineBasicMaterial; side: number; y: number }[] = [];
  {
    const z0 = chamberZ(2);
    const g = new THREE.Group();
    const geos = [
      new THREE.BoxGeometry(2.8, 2.8, 2.8), new THREE.OctahedronGeometry(2), new THREE.IcosahedronGeometry(1.9, 0),
      new THREE.CylinderGeometry(1.3, 1.3, 2.8, 10, 1), new THREE.TetrahedronGeometry(2.2), new THREE.TorusGeometry(1.5, 0.45, 5, 12),
    ];
    geos.forEach((geo, i) => {
      const mat = lineMat("ink", 0.88);
      const obj = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), mat);
      const side = i % 2 ? -1 : 1;
      const y = 6 - Math.floor(i / 2) * 6;
      obj.position.set(side * 20, y, z0 - 4 + (i % 3) * 3);
      obj.rotation.set(rand() * 3, rand() * 3, 0);
      g.add(obj);
      artifacts.push({ obj, mat, side, y });
    });
    // Conduit: four rails along the floor with red packets flowing down them.
    const rails: number[] = [];
    const zA = z0 + 70, zB = z0 - 90;
    conduitSpan.zA = zA; conduitSpan.zB = zB;
    for (const [x, y] of [[-1.4, -9.6], [1.4, -9.6], [-1.4, -12.4], [1.4, -12.4]]) rails.push(x, y, zA, x, y, zB);
    for (let z = zA; z > zB; z -= 6) rails.push(-1.4, -9.6, z, 1.4, -9.6, z);   // sleepers
    const railGeo = new THREE.BufferGeometry();
    railGeo.setAttribute("position", new THREE.Float32BufferAttribute(rails, 3));
    g.add(new THREE.LineSegments(railGeo, lineMat("ink", 0.62)));
    const PK = 18;
    const pk = new Float32Array(PK * 3);
    const packets = inkPoints(pk, { role: "accent", size: 2.2, alpha: 1, near: 4, far: 140 });
    g.add(packets);
    let flow = 0;
    chambers.push({
      group: g, z: z0,
      update: (t, dt) => {
        pulse.conduit = Math.max(0, pulse.conduit - dt * 0.6);
        flow += dt * (0.05 + pulse.conduit * 0.5);
        const attr = packets.geometry.getAttribute("position") as InstanceType<typeof THREE.BufferAttribute>;
        const a = attr.array as Float32Array;
        for (let k = 0; k < PK; k++) {
          const u = (flow + k / PK) % 1;
          a[k * 3] = (k % 2 ? -0.6 : 0.6);
          a[k * 3 + 1] = -11 + (k % 3) * 0.5;
          a[k * 3 + 2] = zA - u * (zA - zB);
        }
        attr.needsUpdate = true;
        artifacts.forEach((it, i) => {
          const target = pulse.artifact === i ? 1 : 0;
          const h = (pulse.artifactHeat[i] += (target - pulse.artifactHeat[i]) * (1 - Math.pow(0.004, dt)));
          it.mat.userData.hot = h > 0.01;
          it.mat.color.lerpColors(C.ink, C.accent, h);
          it.mat.opacity = 0.88 + h * 0.12;
          it.obj.scale.setScalar(1 + h * 0.25);
          it.obj.rotation.y += dt * (0.12 + h * 1.4);
          it.obj.rotation.x += dt * 0.05;
          it.obj.position.x = it.side * lateral;
          it.obj.position.y = it.y + Math.sin(t * 0.6 + i) * 0.3;
        });
      },
    });
    scene.add(g);
  }

  // ---- 04 · ARCHITECTURE: layered system lattice -----------------------------
  {
    const z0 = chamberZ(3);
    const g = new THREE.Group();
    const lattice = new THREE.Group();
    lattice.rotation.set(0.5, 0.6, 0);
    const NG = 7, SP = 3.8, half = ((NG - 1) * SP) / 2;
    const levels = [-8, 0, 8];
    const nodes: number[] = [];
    for (const y of levels) {
      for (let i = 0; i < NG; i++) for (let k = 0; k < NG; k++) nodes.push(i * SP - half, y, k * SP - half);
      const e = half + 1.4;
      const outline = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-e, y, -e), new THREE.Vector3(e, y, -e), new THREE.Vector3(e, y, e), new THREE.Vector3(-e, y, e)]),
        lineMat("ink", 0.78),
      );
      lattice.add(outline);
    }
    lattice.add(inkPoints(new Float32Array(nodes), { size: 1.3, alpha: 0.88, near: 6, far: 120 }));
    const links: [Vector3, Vector3][] = [];
    const lv: number[] = [];
    for (let k = 0; k < 14; k++) {
      const i = Math.floor(rand() * NG), j = Math.floor(rand() * NG), l = Math.floor(rand() * 2);
      const a = new THREE.Vector3(i * SP - half, levels[l], j * SP - half);
      const b = new THREE.Vector3(i * SP - half, levels[l + 1], j * SP - half);
      links.push([a, b]);
      lv.push(...a.toArray(), ...b.toArray());
    }
    const linkGeo = new THREE.BufferGeometry();
    linkGeo.setAttribute("position", new THREE.Float32BufferAttribute(lv, 3));
    lattice.add(new THREE.LineSegments(linkGeo, lineMat("faint", 0.95)));
    const pk = new Float32Array(links.length * 3);
    const packets = inkPoints(pk, { role: "accent", size: 2.2, alpha: 1, near: 4, far: 140 });
    lattice.add(packets);
    lattice.position.set(0, 0, z0);
    g.add(lattice);
    chambers.push({
      group: g, z: z0,
      update: (t) => {
        lattice.rotation.y = 0.6 + Math.sin(t * 0.08) * 0.25;
        const attr = packets.geometry.getAttribute("position") as InstanceType<typeof THREE.BufferAttribute>;
        links.forEach(([a, b], k) => {
          const u = (t * 0.32 + k * 0.137) % 1;
          tmp.lerpVectors(a, b, k % 2 ? u : 1 - u).toArray(attr.array as Float32Array, k * 3);
        });
        attr.needsUpdate = true;
      },
    });
    scene.add(g);
  }

  // ---- 05 · UPLINK: converging beacon --------------------------------------
  let decoded = getState().decoded;
  {
    const z0 = chamberZ(4);
    const g = new THREE.Group();
    const top = new THREE.Vector3(0, 3, z0);
    const mast = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -14, z0), top]);
    g.add(new THREE.Line(mast, lineMat("ink", 0.78)));
    const beams: number[] = [];
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      beams.push(Math.cos(a) * 30, 3 + Math.sin(a) * 18, z0 - 10, top.x, top.y, top.z);
    }
    const beamGeo = new THREE.BufferGeometry();
    beamGeo.setAttribute("position", new THREE.Float32BufferAttribute(beams, 3));
    g.add(new THREE.LineSegments(beamGeo, lineMat("faint", 0.62)));
    const RINGS = 7;
    const ringGeo = circle(1, 64);
    const rings = Array.from({ length: RINGS }, () => {
      const m = lineMat("ink", 0.78);
      const r = new THREE.LineLoop(ringGeo, m);
      r.position.copy(top);
      g.add(r);
      return { r, m };
    });
    const core = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1.2)), lineMat("ink", 1));
    core.position.copy(top);
    g.add(core);
    let lock = decoded ? 1 : 0;
    chambers.push({
      group: g, z: z0,
      update: (t, dt) => {
        lock += ((decoded ? 1 : 0) - lock) * (1 - Math.pow(0.05, dt));
        rings.forEach(({ r, m }, k) => {
          const u = (k / RINGS - t * 0.08 + 10) % 1;          // shrinks toward the core: converging
          r.scale.setScalar(0.8 + u * 16);
          m.opacity = Math.sin(u * Math.PI) * 0.88;
          m.userData.hot = lock > 0.01;
          m.color.lerpColors(C.ink, C.accent, lock);
        });
        core.rotation.y = t * (0.4 + lock * 1.2);
        core.rotation.x = t * 0.2;
        const cm = core.material as LineBasicMaterial;
        cm.userData.hot = lock > 0.01;
        cm.color.lerpColors(C.ink, C.accent, lock);
      },
    });
    scene.add(g);
  }

  // =========================================================================
  // Morph core: one persistent swarm of ink points that rides ahead of the
  // craft and reshapes itself sector by sector, in step with the flight:
  //   01 the LiDAR scene (cuboid, sphere, ring) → 02 an orbital path →
  //   03 the artifact grid's wireframes → 04 three stacked system planes →
  //   05 converging uplink rings on a mast.
  // Each point carries its position in all five forms; the vertex shader
  // blends between neighbours with a per-point stagger, so the swarm flows
  // (arcing out and swirling round the flight axis mid-morph) instead of
  // cross-fading. It holds a form while a chamber is read and morphs only in
  // transit. A few points run red while they are in flight (live data).
  // =========================================================================
  const MORPH_AHEAD = 78;
  const buildMorph = () => {
    seed = 424242;
    const M = Math.round(2600 * density());
    const forms = Array.from({ length: 5 }, () => new Float32Array(M * 3));
    const seeds = new Float32Array(M);
    const v = new THREE.Vector3();
    const put = (f: number, i: number, x: number, y: number, z: number, m?: Matrix4) => {
      v.set(x, y, z);
      if (m) v.applyMatrix4(m);
      v.toArray(forms[f], i * 3);
    };
    const mBox = compose(-6, -1.5, -3, 0.2, 0.62, 0);
    const mSph = compose(6, 0, 2, 0, 0, 0);
    const mTor = compose(0, -2.5, 0, 1.45, 0, 0.1);
    const cubes = [-10, 0, 10].flatMap((x, c) => [-4.6, 4.6].map((y, r) => compose(x, y, (c - 1) * 2, rand() * 3, 0.4 + r + c, 0)));
    const edge = (u: number, k: number, h: number): [number, number, number] => {
      // A point on one of a cube's 12 edges (k), at u along it.
      const a = (k & 1 ? h : -h), b = (k & 2 ? h : -h), s = (u * 2 - 1) * h;
      return k < 4 ? [s, a, b] : k < 8 ? [a, s, b] : [a, b, s];
    };
    for (let i = 0; i < M; i++) {
      seeds[i] = rand();
      const r = rand(), u = rand(), w = rand();
      // 01 · SCAN
      if (r < 0.34) {
        const face = Math.floor(rand() * 6), hb = 3, sgn = face % 2 ? hb : -hb;
        const a = (u * 2 - 1) * hb, b = (w * 2 - 1) * hb, ax = face >> 1;
        if (ax === 0) put(0, i, sgn, a, b, mBox); else if (ax === 1) put(0, i, a, sgn, b, mBox); else put(0, i, a, b, sgn, mBox);
      } else if (r < 0.68) {
        const y = u * 2 - 1, rr = Math.sqrt(1 - y * y), th = w * Math.PI * 2;
        put(0, i, Math.cos(th) * rr * 3.6, y * 3.6, Math.sin(th) * rr * 3.6, mSph);
      } else {
        const th = u * Math.PI * 2, ph = w * Math.PI * 2, R = 11 + 0.35 * Math.cos(ph);
        put(0, i, R * Math.cos(th), R * Math.sin(th), 0.35 * Math.sin(ph), mTor);
      }
      // 02 · TRAJECTORY: a two-turn elliptical orbit drawn out along the flight
      {
        const a = u * Math.PI * 4, j = (rand() - 0.5) * 0.35;
        put(1, i, Math.cos(a) * (15 + j), Math.sin(a) * (7 + j), (u - 0.5) * 26 + Math.sin(a * 0.5) * 2);
      }
      // 03 · FIELD WORK: six wireframe artifacts
      {
        const c = Math.floor(r * 6), [x, y, z] = edge(u, Math.floor(w * 12), 2.1);
        put(2, i, x, y, z, cubes[c]);
      }
      // 04 · ARCHITECTURE: three stacked grid planes, a few links between them
      {
        const lvl = [-6, 0, 6][Math.floor(r * 3)];
        const line = (Math.floor(w * 7) - 3) * 3.4, along = (u * 2 - 1) * 11;
        if (rand() < 0.1) put(3, i, line, -6 + u * 12, (Math.floor(r * 7) - 3) * 3.4);
        else if (rand() < 0.5) put(3, i, along, lvl, line);
        else put(3, i, line, lvl, along);
      }
      // 05 · UPLINK: converging rings stepping back along a mast
      {
        if (r < 0.14) put(4, i, 0, -13 + u * 16, 0);
        else {
          const k = Math.floor(w * 7), a = u * Math.PI * 2, rad = 1.6 + k * 2.1;
          put(4, i, Math.cos(a) * rad, 3 + Math.sin(a) * rad * 0.62, -k * 2.4);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(forms[0], 3));
    forms.slice(1).forEach((f, k) => geo.setAttribute(`aF${k + 1}`, new THREE.BufferAttribute(f, 3)));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    return geo;
  };
  const mu = {
    uPx: px, uMorph: { value: 0 }, uTime: { value: 0 }, uAlpha: { value: 0 },
    uInk: { value: C.ink }, uAccent: { value: C.accent },
  };
  const morphCore = new THREE.Points(buildMorph(), new THREE.ShaderMaterial({
    uniforms: mu,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uPx, uMorph, uTime;
      attribute vec3 aF1, aF2, aF3, aF4;
      attribute float aSeed;
      varying float vHot;
      varying float vA;
      vec3 form(float k) {
        if (k < 0.5) return position;
        if (k < 1.5) return aF1;
        if (k < 2.5) return aF2;
        if (k < 3.5) return aF3;
        return aF4;
      }
      void main() {
        float i = clamp(floor(uMorph), 0.0, 3.0);
        float f = clamp(uMorph - i, 0.0, 1.0);
        float s = smoothstep(0.0, 1.0, clamp(f * 1.6 - aSeed * 0.6, 0.0, 1.0));   // staggered flow
        vec3 p = mix(form(i), form(i + 1.0), s);
        float mid = sin(s * 3.14159265);
        float ang = mid * (aSeed - 0.5) * 2.2;                                     // swirl round the flight axis
        p.xy = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * p.xy;
        p += normalize(p + vec3(0.001)) * mid * (1.5 + aSeed * 4.5);                // arc outward in transit
        p.y += sin(uTime * 0.7 + aSeed * 40.0) * 0.06;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vHot = mid * step(0.92, aSeed);
        vA = 0.7 + aSeed * 0.3;
        gl_PointSize = min(uPx * (1.1 + vHot * 1.2) * (0.8 + aSeed * 0.4) * (60.0 / max(-mv.z, 0.1)), uPx * 6.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk;
      uniform vec3 uAccent;
      uniform float uAlpha;
      varying float vHot;
      varying float vA;
      void main() {
        float a = (1.0 - smoothstep(0.32, 0.5, length(gl_PointCoord - 0.5))) * vA * uAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(uInk, uAccent, vHot), a);
      }
    `,
  }));
  morphCore.frustumCulled = false;
  scene.add(morphCore);
  let morphScale = 1;
  // Hold a form while a chamber is read; morph only across the transit.
  const morphAt = (z: number) => {
    const raw = Math.max(0, (dockZ(0) - z) / SPACING);
    const i = Math.min(N - 1, Math.floor(raw));
    const f = raw - i;
    const k = i >= N - 1 ? 0 : Math.max(0, Math.min(1, (f - 0.15) / 0.85));
    return { m: i + k * k * (3 - 2 * k), raw, transit: Math.sin(k * Math.PI) };
  };

  // =========================================================================
  // Beacons: one per chamber, in the desk margin. Hover to arm, click to
  // fire a local scan pulse (marks the sector inspected).
  // =========================================================================
  let lateral = 20;
  const beaconGeo = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1.1));
  const beacons = SECTORS.map((_, i) => {
    const mat = lineMat("ink", 1);
    const b = new THREE.LineSegments(beaconGeo, mat);
    b.userData = { side: i % 2 ? -1 : 1, y: 4 - (i % 3) * 4, heat: 0 };
    b.position.z = chamberZ(i);
    scene.add(b);
    return { b, mat };
  });
  const pulseRings = Array.from({ length: 4 }, () => {
    const m = new THREE.LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, color: C.accent });
    const r = new THREE.LineLoop(circle(1, 48), m);
    r.visible = false;
    scene.add(r);
    return { r, m, age: 9 };
  });
  let ringNext = 0;
  const firePulse = (at: Vector3) => {
    const p = pulseRings[ringNext++ % pulseRings.length];
    p.r.position.copy(at);
    p.age = 0;
    p.r.visible = true;
  };

  const layout = () => {
    lateral = marginX(VIEW);
    beacons.forEach(({ b }) => { b.position.x = b.userData.side * lateral; b.position.y = b.userData.y; });
    const gh = halfH(GATE_AHEAD), gw = gh * (W / H);
    const gm = marginX(GATE_AHEAD);
    gates.forEach((gt) => {
      gt.frame.scale.set(gw * 0.95, gh * 0.9, 1);
      // Glyph in the desk margin, opposite the chamber's beacon.
      gt.glyph.position.set(gt.side * (gm + gw * 0.95) * 0.5, gh * 0.5, 0);
      gt.glyph.scale.setScalar(Math.max(0.6, Math.min(1.4, gw * 0.95 - gm)));
    });
    // The morph core reaches past the sheet into both desk margins.
    morphScale = Math.max(0.75, Math.min(2.4, (halfH(MORPH_AHEAD) * (W / H) * 0.72) / 16));
  };

  // =========================================================================
  // Input
  // =========================================================================
  const ndc = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();
  let tx = 0, ty = 0, mx = 0, my = 0;
  let pX = -1e4, pY = -1e4, hasPointer = false, onDesk = false;
  let pointerOn = 0, pointerTarget = 0;
  let hovered = -1;

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    tx = (e.clientX / W - 0.5) * 2;
    ty = (e.clientY / H - 0.5) * 2;
    ndc.set(tx, -ty);
    pX = e.clientX; pY = e.clientY;
    hasPointer = true;
    const el = e.target instanceof Element ? e.target : null;
    onDesk = !el?.closest(".folio-sheet, nav, [data-hud], a, button, input, label, summary");
    kick();
  }, { passive: true });
  document.addEventListener("pointerleave", () => { tx = ty = 0; pointerTarget = 0; onDesk = false; kick(); });

  window.addEventListener("click", () => {
    if (hovered < 0 || !onDesk) return;
    const { b } = beacons[hovered];
    firePulse(b.position);
    b.userData.heat = 1;
    sfx.radar(b.userData.side * 0.8);
    document.dispatchEvent(new CustomEvent("dossier:inspect", { detail: { sector: hovered } }));
    kick();
  });

  // Sector 03 reacts to the page: hovered cards light an artifact, diagram
  // interaction surges the conduit. Other parts can send `world:pulse` too.
  // Lens Stack cards (src/scripts/tilt.ts) announce themselves with explicit
  // `world:pulse` events (hover and keyboard focus), so they are skipped here.
  const LENS = '[data-tilt="lens"]';
  const workFigures = () => [...document.querySelectorAll<HTMLElement>('[data-folio="work"] figure, [data-folio="work"] [data-tilt]')];
  let lastFigure: Element | null = null;
  const conduitAt = new THREE.Vector3();
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
    if (sectorOfFolio(e.target.closest<HTMLElement>("[data-folio]")?.dataset.folio) !== 2) return;
    const fig = e.target.closest("figure, [data-tilt]");
    if (fig && fig !== lastFigure && !fig.closest(LENS)) {
      lastFigure = fig;
      const i = workFigures().indexOf(fig as HTMLElement);
      if (i >= 0) { pulse.artifact = i % artifacts.length; sfx.relay(); }
    }
    if (e.target.closest("svg")) pulse.conduit = 1;
  });
  document.addEventListener("pointerout", (e) => {
    const from = e.target instanceof Element ? e.target.closest("figure, [data-tilt]") : null;
    if (!from || from.closest(LENS)) return;   // only leaving a non-lens figure clears it
    if (!(e.relatedTarget instanceof Element) || !e.relatedTarget.closest("figure, [data-tilt]")) { lastFigure = null; pulse.artifact = -1; }
  });
  document.addEventListener("world:pulse", (e) => {
    const d = (e as CustomEvent<{ sector: string; index?: number; kind?: string }>).detail;
    if (d?.sector === "fieldwork") {
      if (d.kind === "conduit") {
        pulse.conduit = 1;
        // A diagram packet crossing a layer: a ring rides the conduit just ahead of the camera.
        if (camZ < conduitSpan.zA + 40 && camZ > conduitSpan.zB) {
          firePulse(conduitAt.set(0, -11, Math.min(conduitSpan.zA, Math.max(conduitSpan.zB, camZ - 36))));
        }
      } else if (typeof d.index === "number") pulse.artifact = d.index < 0 ? -1 : d.index % artifacts.length;
    }
    kick();
  });
  const gateAt = new THREE.Vector3();
  document.addEventListener("station:scan", (e) => {
    const gt = gates[(e as CustomEvent<{ sector: number }>).detail?.sector];
    if (!gt) return;
    gt.sweepAge = 0;
    gt.sweep.visible = !reduce.matches;
    firePulse(gt.glyph.getWorldPosition(gateAt));
    kick();
  });
  // PULSE SCAN (Hero): restart the sweep now and send a red ring across the bay.
  // The click already played its own ping, so the cycle tick is skipped.
  document.addEventListener("scan:pulse", () => {
    scanT0 = t;
    lastCycle = 0;
    if (rig.visible) {
      firePulse(rig.position);
      window.setTimeout(() => { firePulse(rig.position); kick(); }, 180);
    }
    kick();
  });
  document.addEventListener("scan:focus", (e) => { su.uFocus.value = (e as CustomEvent<{ index: number }>).detail.index; kick(); });
  document.addEventListener("dossier:decoded", () => { decoded = true; kick(); });

  // =========================================================================
  // Frame
  // =========================================================================
  const resize = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    px.value = renderer.getPixelRatio();   // ./gl sizes the shared renderer
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    measure();
    layout();
  };

  let camZ = locate().z;
  let t = 0;
  let last = performance.now();
  let sentZ = NaN, sentAt = 0;
  // Craft attitude: velocity along Z, nose pitch from acceleration, bank from the look-around.
  let prevZ = camZ, velZ = 0, pitch = 0, bank = 0, prevMx = 0;
  const clamp = (x: number, a: number) => Math.max(-a, Math.min(a, x));

  const step = () => {
    const still = reduce.matches;
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const k = still ? 1 : 1 - Math.pow(0.002, dt);
    const kz = still ? 1 : 1 - Math.pow(0.03, dt);    // the flight eases a little slower than the look

    const place = locate();
    const zTarget = still ? chamberZ(place.sector) + VIEW : place.z;
    camZ += (zTarget - camZ) * kz;
    mx += ((still ? 0 : tx) - mx) * k;
    my += ((still ? 0 : ty) - my) * k;
    if (!still) t += dt;

    // Accelerating deeper (toward −Z) dips the nose, braking lifts it; turning
    // the look-around banks the craft a touch. Inertia comes from the eased Z.
    const v0 = velZ;
    if (dt > 0) velZ += ((camZ - prevZ) / dt - velZ) * (1 - Math.pow(0.004, dt));
    const accZ = dt > 0 ? (velZ - v0) / dt : 0;
    const mxV = dt > 0 ? (mx - prevMx) / dt : 0;
    prevZ = camZ;
    prevMx = mx;
    const ka = still ? 1 : 1 - Math.pow(0.02, dt);
    pitch += ((still ? 0 : clamp(accZ * 0.0005, 0.05)) - pitch) * ka;
    bank += ((still ? 0 : clamp(-mxV * 0.05, 0.035)) - bank) * ka;
    const hum = still ? 0 : Math.sin(t * 5.3) * Math.min(Math.abs(velZ), 60) * 0.0012;
    camera.position.set(mx * 0.6, -my * 0.4 + hum, camZ);
    camera.rotation.set(-my * LOOK + pitch, -mx * LOOK, bank);
    camera.updateMatrixWorld();

    // Only what is near the camera is drawn.
    for (const c of chambers) c.group.visible = Math.abs(c.z - camZ) < 230;
    for (const c of chambers) if (c.group.visible) c.update(t, still ? 0 : dt);

    // Morph core: hidden in the launch bay (the real LiDAR rig is there), then
    // it takes the scan's form as the craft leaves and reshapes every transit.
    const mo = morphAt(camZ);
    mu.uMorph.value = still ? Math.round(mo.m) : mo.m;
    mu.uTime.value = still ? 0 : t;
    const show = Math.min(1, Math.max(0, (mo.raw - 0.12) / 0.3));
    mu.uAlpha.value = show * ((small.matches ? 0.2 : 0.32) + (still ? 0 : mo.transit * 0.42));
    morphCore.visible = mu.uAlpha.value > 0.005;
    morphCore.position.set(camera.position.x * 0.5, camera.position.y * 0.5, camZ - MORPH_AHEAD);
    morphCore.rotation.set(0.18 + my * 0.06, (still ? 0.3 : t * 0.035) + mx * 0.18 + mo.m * 0.6, 0);
    morphCore.scale.setScalar(morphScale);

    // 01 · scan rig
    const live = placeRig();
    rig.visible = live;
    frame.live = live;
    if (live) {
      const { scan, decay } = still ? { scan: 2.4, decay: 0 } : scanAt(t - scanT0);
      const cycle = Math.floor((t - scanT0) / CYCLE);
      if (!still && cycle !== lastCycle) { lastCycle = cycle; sfx.radar(0.35); }
      su.uScan.value = scan;
      su.uDecay.value = decay;
      su.uTime.value = still ? 0 : t;
      rig.rotation.set(0.95 + my * 0.08, (still ? 0 : Math.sin(t * 0.12) * 0.2) + mx * 0.28, 0);
      if (hasPointer && !still) {
        camera.getWorldDirection(fwd);
        plane.setFromNormalAndCoplanarPoint(fwd, rig.position);
        ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(plane, hit)) {
          su.uPointer.value.lerp(hit, k);
          pointerTarget = hit.distanceTo(rig.position) / su.uScale.value < 8 ? 1 : 0;
        }
      }
      pointerOn += ((still ? 0 : pointerTarget) - pointerOn) * k;
      su.uPointerOn.value = pointerOn;
      projectBoxes();
    }

    // Beacons: hover test in screen space, only from the desk.
    let hov = -1;
    beacons.forEach(({ b, mat }, i) => {
      const d = camZ - b.position.z;
      b.visible = d > 6 && d < 200;
      if (!b.visible) return;
      if (hasPointer && onDesk && d < 120) {
        tmp.copy(b.position).project(camera);
        const X = (tmp.x + 1) * 0.5 * W, Y = (1 - tmp.y) * 0.5 * H;
        if (Math.hypot(X - pX, Y - pY) < 30) hov = i;
      }
      // Armed while hovered; a click sets heat to 1 and it cools off afterwards.
      b.userData.heat += ((hov === i ? 1 : 0) - b.userData.heat) * (still ? 1 : 1 - Math.pow(0.05, dt));
      const h = b.userData.heat;
      mat.userData.hot = h > 0.01;
      mat.color.lerpColors(C.ink, C.accent, h);
      b.scale.setScalar(1 + h * 0.4);
      b.rotation.y += dt * (0.4 + h * 3);
      b.rotation.x = 0.3;
    });
    if (hov !== hovered) {
      hovered = hov;
      document.body.style.cursor = hov >= 0 ? "crosshair" : "";
      if (hov >= 0) sfx.relay();
    }
    // Station gates: radar lock while the camera holds in a station's zone.
    const locked = stationAt(camZ);
    const scanned = getState().inspected;
    gates.forEach((gt, i) => {
      const d = camZ - gt.g.position.z;
      gt.g.visible = d > 2 && d < 210;
      gt.lock += ((locked === i ? 1 : 0) - gt.lock) * (still ? 1 : 1 - Math.pow(0.02, dt));
      const hot = gt.lock > 0.01;
      gt.front.userData.hot = hot;
      gt.front.color.lerpColors(C.ink, C.accent, gt.lock * 0.85);
      gt.front.opacity = 0.78 + gt.lock * 0.22;
      gt.rear.userData.hot = scanned[i];
      gt.rear.color.copy(scanned[i] ? C.accent : C.faint);
      gt.glyphMat.userData.hot = hot;
      gt.glyphMat.color.lerpColors(C.ink, C.accent, gt.lock);
      if (!still) gt.glyph.rotation.y += dt * (0.25 + gt.lock * 0.9);
      if (gt.sweepAge < 1.3) {
        gt.sweepAge += dt;
        const u = Math.min(1, gt.sweepAge / 1.3);
        gt.sweep.position.z = -GATE_DEPTH + u * (GATE_AHEAD * 0.7 + GATE_DEPTH);   // rushes toward the craft
        gt.sweepMat.opacity = Math.sin(u * Math.PI) * 0.9;
        gt.sweepMat.color.copy(C.accent);
        if (u >= 1) gt.sweep.visible = false;
      }
    });

    for (const p of pulseRings) {
      if (p.age > 1.2) { p.r.visible = false; continue; }
      p.age += dt;
      const u = p.age / 1.2;
      p.r.scale.setScalar(0.6 + u * 7);
      p.m.opacity = (1 - u) * 0.9;
      p.m.color.copy(C.accent);
    }

    renderer.render(scene, camera);
    publishBoxes();

    if (Math.abs(camZ - sentZ) > 0.05 && now - sentAt > 80) {
      sentZ = camZ; sentAt = now;
      document.dispatchEvent(new CustomEvent("world:camera", { detail: { z: camZ } }));
    }

    // Keep drawing while anything is alive or still settling.
    return !still;
  };

  // The shared loop (./gl) runs this as its main job, after any diagram pass.
  let running = false;
  const job = () => (running = step());
  setMain(job);
  function kick() {
    if (!running) { last = performance.now(); running = true; }
    request(job);
  }

  window.addEventListener("resize", () => { resize(); kick(); }, { passive: true });
  window.addEventListener("scroll", kick, { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });
  reduce.addEventListener("change", kick);
  wide.addEventListener("change", kick);
  small.addEventListener("change", () => {
    cloud.geometry.dispose();
    cloud.geometry = buildScan();
    morphCore.geometry.dispose();
    morphCore.geometry = buildMorph();
    scene.remove(field);
    field.geometry.dispose();
    field = inkPoints(buildField(), { role: "faint", size: 1, alpha: 0.68, near: 16, far: 130, crosses: true });
    scene.add(field);
    resize();
    kick();
  });
  new MutationObserver(() => { readColors(); kick(); }).observe(html, { attributes: true, attributeFilter: ["data-theme"] });

  readColors();
  resize();
  camZ = reduce.matches ? chamberZ(locate().sector) + VIEW : locate().z;
  step();
  cv.classList.remove("opacity-0");
  kick();
}

