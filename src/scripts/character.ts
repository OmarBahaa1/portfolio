// The guide: a small stylised figure of Omar, built from primitives so there is
// no model file to download. Loaded on demand by guide.ts, and only when motion
// is welcome and WebGL works. guide.ts owns where it stands and what it says.
import {
  BoxGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Group,
  HemisphereLight, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera,
  Scene, SphereGeometry, TorusGeometry, Vector2, WebGLRenderer, type BufferGeometry, type Material,
} from "three";

/** The largest the figure is ever drawn, in CSS pixels. Must cover the widest slot. */
const WIDTH = 476;
const HEIGHT = 612;

export type Pose = "rest" | "laptop" | "present" | "letter";

/** Per arm: shoulder x, shoulder z, elbow x, elbow z. Left and right as seen on screen. */
const POSES: Record<Pose, { left: number[]; right: number[] }> = {
  rest: { left: [0, -0.2, -0.15, 0.05], right: [0, 0.2, -0.15, -0.05] },
  laptop: { left: [-0.45, -0.12, -1.1, 0.35], right: [-0.45, 0.12, -1.1, -0.35] },
  present: { left: [-0.25, -1.15, -0.1, -0.35], right: [0, 0.2, -0.15, -0.05] },
  letter: { left: [0, -0.2, -0.15, 0.05], right: [-0.5, 0.75, -0.5, 1.25] },
};

export function createCharacter(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(WIDTH, HEIGHT);
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, WIDTH / HEIGHT, 1, 30);
  camera.position.set(0, 2, 9.2);
  camera.lookAt(0, 1.62, 0);
  scene.add(new HemisphereLight(0xfff8ee, 0xb7a896, 2.1));
  const key = new DirectionalLight(0xfff1de, 2.3);
  key.position.set(-3, 5, 6);
  const rim = new DirectionalLight(0xffffff, 1.6);
  rim.position.set(4, 4, -5);
  scene.add(key, rim);

  const mat = (color: number, roughness = 0.85) => new MeshStandardMaterial({ color, roughness });
  const skin = mat(0xe9bd9f, 0.75), hair = mat(0x30231c, 0.8), dark = mat(0x1d1613, 0.3);
  const blazer = mat(0x2f3f40), lining = mat(0x3d5152), trousers = mat(0x4a443e), shirt = mat(0xf4eee2), white = mat(0xffffff, 0.4);
  const accent = mat(0x2f4f4f, 0.6);
  const add = (parent: Group, geo: BufferGeometry, m: Material, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(geo, m);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  const figure = new Group(), body = new Group(), head = new Group();
  scene.add(figure);
  figure.add(body);

  // Legs and shoes
  for (const s of [-1, 1]) {
    add(figure, new CapsuleGeometry(0.17, 0.42, 6, 16), trousers, s * 0.21, 0.52);
    add(figure, new SphereGeometry(0.2, 20, 14), white, s * 0.22, 0.13, 0.07).scale.set(0.95, 0.62, 1.4);
    add(figure, new CylinderGeometry(0.2, 0.2, 0.05, 28), accent, s * 0.22, 0.03, 0.07).scale.set(0.96, 1, 1.42);
  }

  // Open blazer over a light shirt
  const cut = [[0, 0.74], [0.38, 0.76], [0.45, 0.86], [0.46, 1.1], [0.43, 1.36], [0.34, 1.56], [0.2, 1.68], [0, 1.71]];
  const profile = (grow: number) => cut.map(([r, y]) => new Vector2(r ? r + grow : 0, y));
  add(body, new LatheGeometry(profile(0), 40), blazer).scale.z = 0.78;
  add(body, new LatheGeometry(profile(0.006), 12, -0.2, 0.4), shirt).scale.z = 0.78;
  for (const s of [-1, 1]) {
    const lapel = add(body, new BoxGeometry(0.11, 0.42, 0.03), lining, s * 0.13, 1.42, 0.315);
    lapel.rotation.set(-0.3, s * 0.3, s * -0.2);
  }
  const collar = add(body, new TorusGeometry(0.2, 0.055, 10, 28), blazer, 0, 1.69, 0.01);
  collar.rotation.x = Math.PI / 2 - 0.18;
  add(body, new CylinderGeometry(0.15, 0.17, 0.26, 20), skin, 0, 1.77);
  add(body, new BoxGeometry(0.1, 0.045, 0.03), accent, 0.26, 1.36, 0.3).rotation.y = 0.6;

  // Head
  head.position.y = 1.84;
  body.add(head);
  const skull = new Group();
  skull.position.y = 0.55;
  head.add(skull);
  add(skull, new SphereGeometry(0.62, 40, 32), skin).scale.set(0.92, 1.02, 0.92);
  for (const s of [-1, 1]) add(skull, new SphereGeometry(0.12, 16, 12), skin, s * 0.57, -0.04, 0).scale.set(0.6, 1.1, 0.9);
  add(skull, new SphereGeometry(0.065, 16, 12), skin, 0, -0.08, 0.58).scale.set(0.9, 1.1, 1);
  const smile = add(skull, new TorusGeometry(0.13, 0.019, 8, 24, Math.PI * 0.8), dark, 0, -0.18, 0.525);
  smile.rotation.set(0.24, 0, Math.PI * 1.1);
  const eyes = new Group();
  skull.add(eyes);
  for (const s of [-1, 1]) {
    add(eyes, new SphereGeometry(0.082, 20, 16), dark, s * 0.21, 0.03, 0.51).scale.set(0.9, 1.2, 0.5);
    add(eyes, new SphereGeometry(0.02, 8, 8), white, s * 0.21 + 0.025, 0.075, 0.552);
    const brow = add(skull, new CapsuleGeometry(0.024, 0.15, 4, 8), hair, s * 0.22, 0.225, 0.505);
    brow.rotation.set(0, s * 0.35, Math.PI / 2 - s * 0.12);
  }

  // Wavy hair: a cap tipped back from the forehead, then wavy locks over its edge
  const cap = add(skull, new SphereGeometry(0.665, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.03, -0.045);
  cap.rotation.x = -0.52;
  /** Position, size, and how far the lock leans */
  const locks: [number, number, number, number, number, number, number][] = [
    // fringe, swept to the right
    [-0.4, 0.42, 0.32, 0.23, 0.13, 0.2, 0.75], [-0.18, 0.53, 0.4, 0.27, 0.14, 0.2, 0.35], [0.1, 0.55, 0.42, 0.29, 0.14, 0.2, -0.05], [0.34, 0.45, 0.35, 0.25, 0.13, 0.2, -0.65],
    // crown
    [-0.32, 0.6, 0.12, 0.3, 0.16, 0.3, 0.5], [0, 0.69, 0.14, 0.34, 0.15, 0.3, 0.08], [0.32, 0.6, 0.1, 0.3, 0.16, 0.3, -0.5], [0, 0.6, -0.22, 0.45, 0.2, 0.35, 0],
    // sides
    [-0.54, 0.24, 0.14, 0.11, 0.24, 0.2, -0.15], [0.54, 0.24, 0.14, 0.11, 0.24, 0.2, 0.15], [-0.56, 0.12, -0.12, 0.12, 0.28, 0.24, 0], [0.56, 0.12, -0.12, 0.12, 0.28, 0.24, 0],
  ];
  const lock = new SphereGeometry(1, 24, 18);
  for (const [px, py, pz, sx, sy, sz, lean] of locks) {
    const c = add(skull, lock, hair, px, py, pz);
    c.scale.set(sx, sy, sz);
    c.rotation.z = lean;
  }

  // Arms
  const arm = (s: number) => {
    const shoulder = new Group(), elbow = new Group();
    shoulder.position.set(s * 0.41, 1.47, 0);
    add(shoulder, new CapsuleGeometry(0.125, 0.26, 6, 14), blazer, 0, -0.17);
    elbow.position.y = -0.36;
    add(elbow, new CapsuleGeometry(0.115, 0.22, 6, 14), blazer, 0, -0.14);
    add(elbow, new CylinderGeometry(0.108, 0.108, 0.06, 20), shirt, 0, -0.325);
    add(elbow, new SphereGeometry(0.125, 18, 14), skin, 0, -0.4);
    shoulder.add(elbow);
    body.add(shoulder);
    return { shoulder, elbow, now: [...POSES.rest[s < 0 ? "left" : "right"]] };
  };
  const left = arm(-1), right = arm(1);

  // Props
  const laptop = new Group();
  add(laptop, new BoxGeometry(0.74, 0.035, 0.48), white);
  const lid = add(laptop, new BoxGeometry(0.74, 0.48, 0.03), white, 0, 0.23, 0.29);
  lid.rotation.x = 0.28;
  add(laptop, new CylinderGeometry(0.055, 0.055, 0.02, 20), accent, 0, 0.23, 0.308).rotation.x = Math.PI / 2 + 0.28;
  laptop.position.set(0, 1.12, 0.62);
  body.add(laptop);
  const letter = new Group();
  add(letter, new BoxGeometry(0.46, 0.3, 0.03), white);
  for (const s of [-1, 1]) add(letter, new BoxGeometry(0.27, 0.018, 0.012), accent, s * 0.115, 0.06, 0.02).rotation.z = s * 0.55;
  letter.position.set(0, -0.58, 0.04);
  letter.rotation.z = Math.PI - 0.35;
  right.elbow.add(letter);

  // Soft contact shadow
  const c2d = Object.assign(document.createElement("canvas"), { width: 128, height: 128 });
  const g = c2d.getContext("2d")!;
  const fade = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  fade.addColorStop(0, "rgba(40,30,20,.42)");
  fade.addColorStop(1, "rgba(40,30,20,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  const shadow = new Mesh(new CircleGeometry(0.95, 32), new MeshBasicMaterial({ map: new CanvasTexture(c2d), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.y = 0.6;
  scene.add(shadow);

  let pose: Pose = "rest", t = 0, wave = 0, hop = 0, blink = 2.5, yaw = 0, pitch = 0, toYaw = 0, toPitch = 0, turn = 0, toTurn = 0;
  const tint = new Color(0x2f4f4f), cloth = new Color(0x2f3f40);
  const prop = (o: Group, on: boolean, k: number) => {
    o.scale.setScalar(Math.max(0.001, o.scale.x + (Number(on) - o.scale.x) * k));
    o.visible = o.scale.x > 0.02;
  };
  laptop.scale.setScalar(0.001);
  letter.scale.setScalar(0.001);

  return {
    /** x and y from -1 to 1, relative to the figure. */
    look(x: number, y: number) { toYaw = x * 0.75; toPitch = y * 0.4; },
    pose(p: Pose, facing = 0) { pose = p; toTurn = facing; },
    wave() { wave = 2.2; },
    hop() { if (hop <= 0) hop = 0.6; },
    colors(accentColor: string, night: boolean) {
      tint.set(accentColor);
      cloth.set(night ? 0x56706d : 0x2f3f40);
    },
    /**
     * Draws the figure `w` pixels wide in the top left corner of the canvas. The
     * canvas itself never changes size, because reallocating it stalls a frame.
     */
    render(dt: number, w: number) {
      const h = (w * HEIGHT) / WIDTH;
      renderer.setViewport(0, HEIGHT - h, w, h);
      t += dt;
      const k = 1 - Math.exp(-dt * 7);
      yaw += (toYaw - yaw) * k;
      pitch += (toPitch - pitch) * k;
      turn += (toTurn - turn) * k;
      accent.color.lerp(tint, k * 0.6);
      blazer.color.lerp(cloth, k);
      lining.color.copy(blazer.color).multiplyScalar(1.45);

      figure.rotation.y = turn + yaw * 0.25;
      head.rotation.set(pitch + Math.sin(t * 1.1) * 0.015, yaw * 0.75, -yaw * 0.08 + Math.sin(t * 0.7) * 0.02);
      eyes.position.set(yaw * 0.05, -pitch * 0.06, 0);
      blink -= dt;
      if (blink < 0) blink = 2.4 + Math.random() * 3;
      eyes.scale.y = blink < 0.13 ? 0.12 : 1;
      eyes.position.y += (1 - eyes.scale.y) * 0.04;
      body.scale.y = 1 + Math.sin(t * 1.8) * 0.006;

      hop = Math.max(0, hop - dt);
      const air = Math.sin((hop / 0.6) * Math.PI);
      figure.position.y = air * 0.22;
      shadow.scale.set(1 - air * 0.2, 0.6 - air * 0.12, 1);

      wave = Math.max(0, wave - dt);
      const to = POSES[pose];
      const hail = [0, 0.95, 0, 1.75 + Math.sin(t * 11) * 0.32];
      for (const [a, target] of [[left, to.left], [right, wave > 0 && pose !== "laptop" ? hail : to.right]] as const) {
        a.now.forEach((v, i) => { a.now[i] = MathUtils.lerp(v, target[i], k); });
        a.shoulder.rotation.set(a.now[0], 0, a.now[1] + Math.sin(t * 1.8) * 0.015);
        a.elbow.rotation.set(a.now[2], 0, a.now[3]);
      }
      prop(laptop, pose === "laptop", k);
      prop(letter, pose === "letter" && wave <= 0, k);
      renderer.render(scene, camera);
    },
  };
}
