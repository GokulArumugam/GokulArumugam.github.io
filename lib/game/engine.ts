import * as THREE from "three";
import { atlas, blockGeometry, clamp, fit, font, instances, lacquer, mix, place, prints, random, range, smooth, studio } from "./kit";
import { Dark, Engine, type Foot, Grid, type Level, type Point, Queue, Source, Start, type Svgs, Warehouse } from "./levels";
import { block, put, Table } from "./parts";
import { type Body, Spring, World } from "./physics";
import { Robot } from "./robot";
import { type LevelName, levels as spans, strip } from "./timeline";

const H = 11;
/** Looking slightly down and from the left, so blocks have sides. No perspective: it is a game. */
const EYE = new THREE.Vector3(-3, 5.4, 40);
const paint: Record<LevelName | "tools" | "end", string> = { start: "#2742d1", mariadb: "#17456b", kafka: "#24262f", spark: "#ffdcb5", airflow: "#bfe6f5", nomap: "#131735", warehouse: "#ffb81a", tools: "#2742d1", end: "#ffb81a" };
const milky = new Set(["start", "mariadb", "kafka", "nomap", "tools"]);

export type Hooks = { place(index: number): void; tone(tone: "milk" | "ink"): void; broken(total: number): void };
type Logo = { name: string; image: HTMLImageElement };
type Set2 = { key: string; element: HTMLElement; pin: HTMLElement };
type Stage = { name: LevelName; level: Level; x: number; zoom: number; left: number; right: number };
/** One place to stand on the whole route, in scroll progress. */
type Step = { from: number; to: number; hop: number; at: (f: number) => THREE.Vector3; size: number; stage: number; foot: number; falls: boolean; stone?: Stone };
type Stone = { mesh: THREE.Mesh; x: number; y: number; dip: Spring };

/** Scrolling runs the level. The robot is wherever the scroll says it is, so going back works too. */
export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 90);
  private sun = new THREE.DirectionalLight("#fff7ea", 2.6);
  private sky = new THREE.HemisphereLight("#dfe6ff", "#8088b0", 0.35);
  private torch = new THREE.SpotLight("#ffe0a3", 0, 60, 0.5, 0.85, 1.05);
  private cone: THREE.Mesh<THREE.ConeGeometry, THREE.ShaderMaterial>;
  private robot = new Robot();
  private world = new THREE.Group();
  private stages: Stage[] = [];
  private steps: Step[] = [];
  private stones: Stone[] = [];
  private sets: Set2[];
  private copy: { element: HTMLElement; name: LevelName; from: number; to: number }[];
  private W = 17;
  private portrait = false;
  private unit = 1;
  private extra = { tools: 0, end: 0 };
  private bin!: World;
  private binned: Body[] = [];
  private binMesh!: THREE.InstancedMesh;
  private binFace!: THREE.InstancedMesh;
  private binZ = 0;
  private hello!: Table;
  private p = new Spring(0, 36, 1);
  private cam = { x: 0, y: 0, zoom: 1 };
  private pointer = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, inside: false };
  private raw = { x: 0, y: 0 };
  private dragging: Stage | null = null;
  private held = false;
  private standing = -1;
  private broken = 0;
  private time = 0;
  private last = 0;
  private frame = 0;
  private mark = -1;
  private tone = "";
  private quality = 1;
  private slow = 0;
  private count = 0;
  private drawn = "";
  private seed = random(17);
  private cleanup: (() => void)[] = [];
  private still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private canvas: HTMLCanvasElement;
  private root: HTMLElement;
  private logos: Logo[];
  private svgs: Svgs;
  private hooks: Hooks;

  constructor(canvas: HTMLCanvasElement, root: HTMLElement, logos: Logo[], svgs: Svgs, hooks: Hooks) {
    this.canvas = canvas;
    this.root = root;
    this.logos = logos;
    this.svgs = svgs;
    this.hooks = hooks;
    const renderer = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }));
    renderer.toneMapping = THREE.LinearToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(studio(), 0.02).texture;
    pmrem.dispose();
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow, { bias: -0.0006, normalBias: 0.03, radius: 4 });
    this.cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 48, 1, true).translate(0, -0.5, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { power: { value: 0 } },
      vertexShader: "varying float v; varying vec3 n; void main(){ v = uv.y; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: "uniform float power; varying float v; varying vec3 n; void main(){ gl_FragColor = vec4(1., .86, .58, pow(v, 1.7) * pow(abs(normalize(n).z), 1.6) * power); }",
    }));
    this.scene.add(this.sun, this.sun.target, this.sky, this.torch, this.torch.target, this.cone, this.robot.group, this.world);

    this.sets = [...root.querySelectorAll<HTMLElement>("[data-set]")].map((element) => ({ key: element.dataset.set!, element, pin: element.firstElementChild as HTMLElement }));
    this.copy = [...this.sets[0].element.querySelectorAll<HTMLElement>("[data-level]")].map((element) => {
      const [from, to] = (element.dataset.part ?? "0,1").split(",").map(Number);
      return { element, name: element.dataset.level as LevelName, from, to };
    });
    this.measure();
    this.listen();
    this.p.set(this.progress(this.sets[0]));
    this.step(0);
    this.renderer.compile(this.scene, this.camera);
    this.frame = requestAnimationFrame(this.tick);
  }

  /* Layout */

  private measure() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    this.unit = H / height;
    const W = width * this.unit;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, W < 9 ? 2 : 1.75) * this.quality);
    this.renderer.setSize(width, height, false);
    if (this.stages.length && Math.abs(W - this.W) / this.W < 0.02) return;
    this.W = W;
    this.portrait = W < 10;
    this.build();
  }

  private build() {
    this.world.traverse((child) => {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      for (const material of [mesh.material].flat()) if (material) {
        (material as THREE.MeshStandardMaterial).map?.dispose();
        material.dispose();
      }
    });
    this.world.clear();
    Object.assign(this, { stages: [], steps: [], stones: [], binned: [], standing: -1 });
    const { portrait, svgs, W } = this;
    const make: Record<LevelName, () => Level> = {
      start: () => new Start(portrait, svgs), mariadb: () => new Source(portrait, svgs), kafka: () => new Queue(portrait, svgs), spark: () => new Engine(portrait, svgs),
      airflow: () => new Grid(portrait, svgs), nomap: () => new Dark(portrait), warehouse: () => new Warehouse(portrait, svgs),
    };
    let x = 0;
    let edge = -W * 2;
    const gap = 3;
    spans.forEach(({ name }, i) => {
      const map = name === "warehouse";
      const zoom = portrait ? (map ? 2.02 : 1.62) : map ? 1.5 : 1.12;
      const wide = W * zoom;
      if (i) x += wide / 2;
      const level = make[name]();
      if (portrait) {
        // Words on top; the level gets whatever is left under them.
        const [low, high] = level.span;
        const px = this.unit * zoom;
        const tall = this.canvas.clientHeight;
        const under = Math.max(...this.copy.filter((copy) => copy.name === name).map(({ element }) => element.offsetTop + element.offsetHeight), 0) + 14;
        const [ceiling, ground] = [(tall / 2 - under) * px, (60 - tall / 2) * px];
        const scale = clamp(Math.min((wide - 0.35) / 11.1, (ceiling - ground) / (high - low)), 0.3, 1.25);
        level.group.scale.setScalar(scale);
        level.group.position.set(x, mix(ground - low * scale, ceiling - high * scale, 0.45), 0);
      } else {
        // Words on the left; the level gets the rest.
        const part = map ? 0.615 : 0.57;
        level.group.scale.setScalar(Math.min(1, (wide * part) / (map ? 16.4 : 11.9)));
        level.group.position.set(x + wide * (0.49 - part / 2), map ? 0.35 : 0.1, 0);
      }
      const right = x + wide / 2 + gap / 2;
      this.floor(edge, right, paint[name]);
      this.stages.push({ name, level, x, zoom, left: edge, right });
      this.world.add(level.group);
      edge = right;
      x += wide / 2 + gap;
      if (level instanceof Grid) level.onBreak = () => this.hooks.broken(++this.broken);
    });
    this.extra = { tools: x + W * 1.5, end: x + W * 3.6 };
    this.floor(edge, this.extra.tools - W * 0.6, paint.warehouse);
    this.floor(this.extra.tools - W * 0.6, this.extra.end - W * 0.9, paint.tools);
    this.floor(this.extra.end - W * 0.9, this.extra.end + W * 2, paint.end);
    this.route();
    this.tip();
    this.hello = new Table({ name: "visitors", accent: "#0b6e4f", rowH: 0.5, cols: [["who", 1.5], ["when", 1.5], ["said", 1.9]], rows: [["you", "just now", "..."]] });
    this.hello.group.scale.setScalar(portrait ? Math.min(1.1, (W - 0.5) / 5) : 1.35);
    put(this.hello.group, this.extra.end + (portrait ? 0 : W * 0.21), portrait ? -3.4 : -2.9);
    this.world.add(this.hello.group);
  }

  private floor(from: number, to: number, tint: string) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(to - from, 70), new THREE.MeshStandardMaterial({ color: tint, roughness: 0.95 }));
    wall.position.set((from + to) / 2, 0, -2.6);
    wall.receiveShadow = true;
    this.world.add(wall);
  }

  /** Every level's footholds in one list, with stepping stones between the levels. */
  private route() {
    const at = (stage: Stage, foot: Foot) => (f: number) => {
      const { x, y, z = 0 }: Point = foot.at(f);
      const { position, scale } = stage.level.group;
      return new THREE.Vector3(position.x + x * scale.x, position.y + y * scale.y, z);
    };
    this.stages.forEach((stage, i) => {
      const { from, to } = spans[i];
      const long = to - from;
      stage.level.feet.forEach((foot, n) => this.steps.push({ from: from + long * foot.from, to: from + long * foot.to, hop: foot.hop ?? 1.6, at: at(stage, foot), size: stage.level.size * stage.level.group.scale.x, stage: i, foot: n, falls: !!foot.falls }));
      const next = spans[i + 1];
      const last = stage.level.feet[stage.level.feet.length - 1];
      if (!next || last.falls) return;
      const [a, b] = [this.stages[i], this.stages[i + 1]];
      const start = at(a, last)(1);
      const land = at(b, b.level.feet[0])(0);
      // One in the gap between the walls and, where there is room, one low down under the words.
      const low = this.portrait ? Math.min(start.y, land.y) - 0.6 : -3.9;
      for (const [x, y] of this.portrait ? [[a.right, low]] : [[a.right, low + 0.7], [mix(a.right, land.x, 0.52), low]]) {
        const k = (x - start.x) / (land.x - start.x);
        const stone: Stone = { x, y, dip: new Spring(0, 130, 0.3), mesh: put(block(1.7, 0.62, 1.4, "#ffffff", 0.2), x, y) };
        this.world.add(stone.mesh);
        this.stones.push(stone);
        const p = mix(to, next.from, k);
        const rest = (next.from - to) * 0.045;
        this.steps.push({ from: p - rest, to: p + rest, hop: 1.9, at: () => new THREE.Vector3(x, stone.mesh.position.y + 0.33, 0.1), size: mix(a.level.size, b.level.size, k) * a.level.group.scale.x, stage: i, foot: -1, falls: false, stone });
      }
    });
    this.steps.sort((a, b) => a.from - b.from);
  }

  /** Tools: the blocks collected on the way, tipped out. */
  private tip() {
    const { W, portrait } = this;
    const t = this.extra.tools;
    const ground = portrait ? -4.6 : -4.5;
    this.world.add(put(block(W * 1.18, 0.5, 3.4, "#17278a", 0.1), t, ground - 0.25, this.binZ));
    this.bin = new World();
    this.bin.box(t, ground - 0.5, W, 0.5, 0, "static").friction = 0.7;
    for (const side of [-1, 1]) this.bin.box(t + side * (W / 2 + 0.5), 20, 0.5, 40, 0, "static").friction = 0.05;
    const s = portrait ? 0.78 : Math.min(1.2, W / 14);
    this.logos.forEach((_, i) => {
      const body = this.bin.box(t + (this.seed() - 0.5) * (W - 2.4), 8 + i * 1.5, s / 2, s / 2, (this.seed() - 0.5) * 0.9, "dynamic", 0.6);
      body.friction = 0.45;
      body.bounce = 0.16;
      this.binned.push(body);
    });
    this.binMesh = instances(blockGeometry(s, s, s, 0.14), lacquer("#ffffff"), this.logos.length, ["#ffffff", "#f1f3fb"]);
    this.binFace = prints(atlas(this.logos.length, [256, 256], (c, i, w) => {
      const { image, name } = this.logos[i];
      const box = w * 0.5;
      const k = Math.min(box / (image.naturalWidth || 1), box / (image.naturalHeight || 1));
      if (image.naturalWidth) c.drawImage(image, (w - image.naturalWidth * k) / 2, w * 0.41 - (image.naturalHeight * k) / 2, image.naturalWidth * k, image.naturalHeight * k);
      c.fillStyle = "#14172b";
      c.font = font(30, 700);
      c.textAlign = "center";
      c.textBaseline = "middle";
      fit(c, name, w / 2, w * 0.83, w * 0.82);
    }), this.logos.map((_, i) => i), [s * 0.94, s * 0.94]);
    // Out of sight until they are dropped.
    this.logos.forEach((_, i) => [this.binMesh, this.binFace].forEach((mesh) => place(mesh, i, t, 60, 0)));
    this.world.add(this.binMesh, this.binFace);
    if (this.still) for (let i = 0; i < 600; i++) this.bin.step(1 / 60);
  }

  /* Input */

  private aim() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    // Follow the line of sight down to the plane everything stands on.
    const { x, y, zoom } = this.cam;
    const right = (this.raw.x - w / 2) * this.unit * zoom;
    const up = (h / 2 - this.raw.y) * this.unit * zoom;
    const from = new THREE.Vector3(right, up, 0).applyQuaternion(this.camera.quaternion).add(new THREE.Vector3(x, y, 0)).add(EYE);
    const k = (from.z - 0.2) / EYE.z;
    this.pointer.x = from.x - EYE.x * k;
    this.pointer.y = from.y - EYE.y * k;
  }
  private here() {
    return this.stages.find(({ left, right }) => this.pointer.x >= left && this.pointer.x < right);
  }
  private inside({ level }: Stage): Point {
    const { position, scale } = level.group;
    return { x: (this.pointer.x - position.x) / scale.x, y: (this.pointer.y - position.y) / scale.y };
  }

  private listen() {
    const on = <K extends keyof WindowEventMap>(name: K, handler: (event: WindowEventMap[K]) => void, options?: AddEventListenerOptions) => {
      window.addEventListener(name, handler, options);
      this.cleanup.push(() => window.removeEventListener(name, handler, options));
    };
    const move = (event: PointerEvent) => {
      this.raw = { x: event.clientX, y: event.clientY };
      if (!this.pointer.inside) {
        this.aim();
        this.pointer.px = this.pointer.x;
        this.pointer.py = this.pointer.y;
      }
      this.pointer.inside = true;
    };
    on("pointermove", move, { passive: true });
    on("pointerdown", (event) => {
      move(event);
      this.aim();
      const key = this.showing();
      if (event.button !== 0 || !key || (event.target as Element).closest?.("a,button,input,textarea,summary,video,[data-solid]")) return;
      const mouse = event.pointerType === "mouse";
      if (key === "tools") {
        const body = this.bin.at(this.pointer.x, this.pointer.y);
        if (body && mouse) {
          this.bin.hold(body, this.pointer.x, this.pointer.y);
          this.held = true;
        } else if (body) this.bin.push(this.pointer.x, this.pointer.y, 0, 14, 1.2, 1);
      } else if (key === "story") {
        const stage = this.here();
        if (stage?.level.press(this.inside(stage))) {
          if (mouse) this.dragging = stage;
          else if (stage.level instanceof Warehouse) stage.level.tap();
        }
      }
      if (this.held || this.dragging) {
        this.root.dataset.holding = "";
        event.preventDefault();
      }
    });
    on("selectstart" as keyof WindowEventMap, (event) => { if (this.held || this.dragging) event.preventDefault(); });
    const up = () => {
      this.bin.release();
      this.dragging?.level.release();
      this.dragging = null;
      this.held = false;
      delete this.root.dataset.holding;
    };
    on("pointerup", (event) => { up(); if (event.pointerType !== "mouse") this.pointer.inside = false; });
    on("pointercancel", () => { up(); this.pointer.inside = false; });
    on("blur", up);
    const leave = () => { this.pointer.inside = false; };
    document.documentElement.addEventListener("mouseleave", leave);
    this.cleanup.push(() => document.documentElement.removeEventListener("mouseleave", leave));

    // The game runs sideways, so sideways gestures drive it too.
    on("wheel", (event) => {
      if (this.showing() !== "story" || Math.abs(event.deltaX) <= Math.abs(event.deltaY) || event.ctrlKey) return;
      event.preventDefault();
      window.scrollBy({ top: event.deltaX, behavior: "instant" });
    }, { passive: false });
    let touch: { x: number; y: number; side: boolean | null; v: number; t: number } | null = null;
    let glide = 0;
    on("touchstart", (event) => {
      cancelAnimationFrame(glide);
      touch = { x: event.touches[0].clientX, y: event.touches[0].clientY, side: null, v: 0, t: performance.now() };
    }, { passive: true });
    on("touchmove", (event) => {
      if (!touch || this.showing() !== "story") return;
      const { clientX: x, clientY: y } = event.touches[0];
      if (touch.side === null && Math.hypot(x - touch.x, y - touch.y) > 8) touch.side = Math.abs(x - touch.x) > Math.abs(y - touch.y);
      if (!touch.side) return;
      event.preventDefault();
      const now = performance.now();
      const by = (touch.x - x) * 2;
      touch.v = by / Math.max(8, now - touch.t);
      touch.x = x;
      touch.t = now;
      window.scrollBy({ top: by, behavior: "instant" });
    }, { passive: false });
    on("touchend", () => {
      let v = touch?.side ? touch.v : 0;
      touch = null;
      const coast = () => {
        v *= 0.95;
        if (Math.abs(v) < 0.03) return;
        window.scrollBy({ top: v * 16, behavior: "instant" });
        glide = requestAnimationFrame(coast);
      };
      if (v) coast();
    });
    on("keydown", (event) => {
      if (this.showing() !== "story" || (event.target as Element).closest?.("input,textarea")) return;
      const way = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!way) return;
      event.preventDefault();
      window.scrollBy({ top: way * innerHeight * 0.6, behavior: this.still ? "instant" : "smooth" });
    });

    let waiting = 0;
    const sizes = new ResizeObserver(() => {
      clearTimeout(waiting);
      waiting = window.setTimeout(() => { this.measure(); this.drawn = ""; }, 120);
    });
    sizes.observe(this.canvas);
    this.cleanup.push(() => { sizes.disconnect(); clearTimeout(waiting); });
  }

  act(name: string) {
    if (name === "start") this.robot.jolt(0.8);
    if (name === "shake") for (const body of this.binned) {
      body.vy += 8 + this.seed() * 7;
      body.vx += (this.seed() - 0.5) * 12;
      body.w += (this.seed() - 0.5) * 8;
      body.wake();
    }
    for (const { level } of this.stages) level.act(name);
  }

  /* Frame */

  private progress(set: Set2) {
    const outer = set.element.getBoundingClientRect();
    const travel = outer.height - set.pin.clientHeight;
    return travel > 1 ? clamp(-outer.top / travel) : 0;
  }
  private showing() {
    let best = "";
    let most = 4;
    for (const { key, element } of this.sets) {
      const { top, bottom } = element.getBoundingClientRect();
      const seen = Math.min(bottom, this.canvas.clientHeight) - Math.max(top, 0);
      if (seen > most) { most = seen; best = key; }
    }
    return best;
  }

  step(dt: number) {
    this.time += dt;
    const key = this.showing();
    this.canvas.style.visibility = key ? "visible" : "hidden";
    const want = this.progress(this.sets[0]);
    if (this.still || Math.abs(want - this.p.value) > 0.2) this.p.set(want);
    const p = this.p.to(want, dt);
    if (!key) return false;
    const story = key === "story";
    const { portrait, W } = this;

    /* Camera */
    let i = spans.length - 1;
    while (i > 0 && p < spans[i].from) i--;
    const travel = i < spans.length - 1 ? smooth(range(p, spans[i].to, spans[i + 1].from)) : 0;
    const [a, b] = [this.stages[i], this.stages[Math.min(i + 1, spans.length - 1)]];
    const k = (p - spans[i].from) / (spans[i].to - spans[i].from);
    let x = mix(a.x, b.x, travel);
    let zoom = mix(a.zoom, b.zoom, travel);
    const y = 0;
    if (!story) [x, zoom] = [key === "tools" ? this.extra.tools : this.extra.end, 1];
    Object.assign(this.cam, { x, y, zoom });
    const half = (H * zoom) / 2;
    const wide = (W * zoom) / 2;
    Object.assign(this.camera, { left: -wide, right: wide, top: half, bottom: -half });
    this.camera.updateProjectionMatrix();
    this.camera.position.set(x, y, 0).add(EYE);
    this.camera.lookAt(x, y, 0);
    this.camera.updateMatrixWorld();

    /* Pointer */
    const { pointer } = this;
    if (pointer.inside) this.aim();
    if (dt > 0) {
      pointer.vx = clamp(pointer.vx * 0.4 + ((pointer.x - pointer.px) / dt) * 0.6, -40, 40);
      pointer.vy = clamp(pointer.vy * 0.4 + ((pointer.y - pointer.py) / dt) * 0.6, -40, 40);
    }
    if (this.dragging) this.dragging.level.drag(this.inside(this.dragging));

    /* Levels */
    const quiet = this.still ? 0 : dt;
    this.stages.forEach((stage, n) => {
      const seen = story && stage.right > x - wide - 2 && stage.left < x + wide + 2;
      stage.level.group.visible = seen;
      if (seen) stage.level.update(this.still ? 1 / 30 : quiet, this.still ? 1 : this.time, (p - spans[n].from) / (spans[n].to - spans[n].from));
    });
    for (const stone of this.stones) stone.mesh.position.y = stone.y + stone.dip.to(0, dt) * 0.5;
    if (key === "tools") {
      this.bin.drag(pointer.x, pointer.y);
      if (pointer.inside && !this.held && Math.hypot(pointer.vx, pointer.vy) > 1.4) this.bin.push(pointer.x, pointer.y, pointer.vx, pointer.vy, 0.75, 0.32);
      if (quiet > 0) this.bin.step(quiet);
      this.binned.forEach((body, n) => {
        place(this.binMesh, n, body.x, body.y, this.binZ, body.a);
        place(this.binFace, n, body.x, body.y, this.binZ + body.hw + 0.012, body.a);
      });
      this.binMesh.instanceMatrix.needsUpdate = this.binFace.instanceMatrix.needsUpdate = true;
    }

    /* Words slide past with the wall behind them */
    for (const { element, name, from, to } of this.copy) {
      const n = spans.findIndex((span) => span.name === name);
      const at = (p - spans[n].from) / (spans[n].to - spans[n].from);
      const shift = (this.stages[n].x - x) / (this.unit * zoom);
      const first = from <= 0;
      const last = to >= 1;
      const on = story && (first || at >= from) && (last || at < to) && Math.abs(shift) < this.canvas.clientWidth * (portrait ? 0.45 : 0.42) && (n === i || n === i + 1);
      element.toggleAttribute("data-on", on);
      element.style.setProperty("--x", `${this.still ? 0 : shift.toFixed(1)}px`);
    }
    const near = travel > 0.5 ? b.name : a.name;
    const tone = milky.has(story ? near : key) ? "milk" : "ink";
    if (tone !== this.tone) {
      this.tone = tone;
      this.hooks.tone(tone);
    }
    const mark = strip.reduce((best, { from }, n) => (p >= from ? n : best), 0);
    if (mark !== this.mark) {
      this.mark = mark;
      this.hooks.place(mark);
    }
    this.root.style.setProperty("--p", p.toFixed(4));
    this.root.toggleAttribute("data-travelling", story);

    this.play(dt, p, key, k, i);

    /* Light: the level without a map is the one without lights */
    const dark = !story ? 0 : (a.name === "nomap" ? 1 - range(travel, 0.45, 0.85) : 0) + (b.name === "nomap" ? range(travel, 0.2, 0.8) : 0);
    this.scene.environmentIntensity = mix(0.82, 0.22, dark);
    this.sun.intensity = mix(2.6, 0.34, dark);
    this.sky.intensity = mix(0.35, 0.4, dark);
    this.sun.position.set(x - 9, y + 14, 15);
    this.sun.target.position.set(x, y, 0);
    const box = this.sun.shadow.camera;
    const reach = Math.max(wide, half) + 3;
    if (Math.abs(box.right - reach) > 0.5) {
      Object.assign(box, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 60 });
      box.updateProjectionMatrix();
    }
    this.shine(dark);
    pointer.px = pointer.x;
    pointer.py = pointer.y;
    return true;
  }

  private look = { x: 0, y: 0 };
  private play(dt: number, p: number, key: string, k: number, index: number) {
    const { robot, steps, pointer } = this;
    robot.group.visible = key !== "tools";
    if (key === "end") {
      const { x, y } = this.hello.top;
      robot.mood = "happy";
      this.hello.group.position.y = (this.portrait ? -3.4 : -2.9) + this.hello.dip.to(0, dt) * 0.5;
      this.look = { x: x - 4, y: y + 3 };
      robot.update(this.still ? 0 : dt, this.time, { x, y, z: 0.1 }, this.look, { wave: true, rest: true, scale: this.portrait ? 0.95 : 1.1 });
      this.standing = -1;
      return;
    }
    let n = 0;
    while (n < steps.length - 1 && p >= steps[n + 1].from) n++;
    const step = steps[n];
    const next = steps[n + 1];
    let spot: THREE.Vector3;
    let size = step.size;
    if (p <= step.to || !next) spot = step.at(clamp((p - step.from) / Math.max(1e-6, step.to - step.from)));
    else {
      const f = range(p, step.to, next.from);
      const [from, to] = [step.at(1), next.at(0)];
      if (step.falls) {
        // Out through the bottom of one level, in through the top of the next.
        spot = f < 0.5 ? from : to.clone().setY(mix(to.y, to.y + 16, (1 - (f - 0.5) * 2) ** 3));
        if (f > 0.5) size = next.size;
      } else {
        const go = mix(f, smooth(f), 0.4);
        spot = from.clone().lerp(to, go);
        spot.y += Math.sin(Math.PI * go) * next.hop;
        size = mix(step.size, next.size, go);
      }
    }
    // Landing, whichever way the reader is going.
    if (n !== this.standing) {
      if (this.standing >= 0 && dt > 0 && Math.abs(n - this.standing) < 3) {
        if (step.stone) step.stone.dip.velocity -= 5;
        else this.stages[step.stage].level.landed(step.foot);
      }
      this.standing = n;
    }
    const level = this.stages[index].level;
    robot.mood = this.time < 0.8 && !this.still && p < 0.01 ? "off" : k <= 1 ? level.mood(k) : "calm";
    const ahead = { x: spot.x + 5, y: spot.y + 2.4 + Math.sin(this.time * 0.9) * 1.3 };
    const goal = pointer.inside ? pointer : ahead;
    const ease = this.still ? 1 : Math.min(1, dt * 9);
    this.look.x += (goal.x - this.look.x) * ease;
    this.look.y += (goal.y - this.look.y) * ease;
    if (Math.abs(this.look.x - spot.x) > 30) this.look = { ...ahead };
    const dark = this.stages[index].name === "nomap";
    robot.update(this.still ? 0 : dt, this.time, spot, this.look, { wave: false, rest: !dark, scale: size });
  }

  private shine(dark: number) {
    const { torch, cone, robot, look } = this;
    const flicker = this.still ? 1 : 0.97 + Math.sin(this.time * 31) * 0.015 + (Math.sin(this.time * 2.3) > 0.985 ? -0.3 : 0);
    const power = dark * flicker;
    torch.intensity = 85 * power;
    cone.visible = power > 0.02;
    if (!cone.visible) return;
    torch.position.set(robot.tip.x, robot.tip.y, robot.tip.z + 3.6);
    const gx = clamp(look.x - robot.tip.x, -10, 10);
    const gy = clamp(look.y - robot.tip.y, -7, 7);
    torch.target.position.set(robot.tip.x + gx, robot.tip.y + gy, 0);
    const length = clamp(Math.hypot(gx, gy) * 1.05, 2, 10);
    cone.material.uniforms.power.value = 0.6 * power;
    cone.position.copy(robot.tip).setZ(robot.tip.z - 1.2);
    cone.scale.set(length * 0.34, length, length * 0.34);
    cone.rotation.set(0, 0, Math.atan2(gy, gx) + Math.PI / 2);
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    if (document.hidden) { this.last = 0; return; }
    if (this.still) {
      const view = `${scrollY} ${this.W} ${document.documentElement.scrollHeight}`;
      if (view === this.drawn) return;
      this.drawn = view;
      // Springs need a moment to get where they are going.
      for (let i = 0; i < 40; i++) this.step(0);
    }
    const elapsed = this.last ? (now - this.last) / 1000 : 1 / 60;
    this.last = now;
    if (!this.step(this.still ? 0 : clamp(elapsed, 1 / 240, 1 / 32))) return;
    this.render();
    if (elapsed > 0.5) return;
    this.slow += elapsed;
    if (++this.count < 45) return;
    const average = this.slow / this.count;
    this.slow = this.count = 0;
    if (average < 0.024 || this.quality < 0.56) return;
    this.quality *= 0.8;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75) * this.quality);
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false);
    // Resizing wipes the canvas, and an empty one would flash.
    this.render();
  };

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    for (const undo of this.cleanup) undo();
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}

