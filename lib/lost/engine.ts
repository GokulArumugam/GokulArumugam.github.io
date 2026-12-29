import * as THREE from "three";
import { along, atlas, blockGeometry, clamp, color, fit, font, instances, lacquer, lathe, mix, place, prints, random, range, sign, smooth, studio } from "../story/kit";
import { type Body, Spring, World } from "../story/physics";
import { Boxes, cardboard, cellOf, label, labels, names, sag, Tape } from "./boxes";
import { Robot } from "./robot";

const H = 11;
const BELT = 2.7;

export type Hooks = { place(index: number): void; lit(on: boolean): void; fallen(total: number): void };
type Logo = { name: string; image: HTMLImageElement };
type Set = { key: string; element: HTMLElement; pin: HTMLElement };
type Knot = { label: string; x: number; y: number; z: number; big: boolean };

/** Where everything is, left to right, in spans. The camera stops at each. */
const stops = { hero: 0, agent: 0.88, delivery: 1.86, labels: 2.88, jobs: 3.9, map: 5.12, tools: 7.4, end: 8.8 };

/** Scroll progress to position. Between equal values the camera waits. */
const route: [p: number, stop: number][] = [
  [0, stops.hero], [0.025, stops.hero], [0.095, stops.agent], [0.15, stops.agent], [0.235, stops.delivery], [0.32, stops.delivery],
  [0.405, stops.labels], [0.51, stops.labels], [0.59, stops.jobs], [0.675, stops.jobs], [0.755, stops.map], [1, stops.map],
];
const LIGHTS = 0.775;
const WALK = [0.845, 0.945] as const;
export const marks = [0, 0.12, 0.275, 0.455, 0.63, 0.82, 0.985];

const knots: Knot[] = [
  { label: "customer", x: -0.4, y: 2.5, z: 0, big: true },
  { label: "payment", x: 3.5, y: 5.1, z: 0, big: true },
  { label: "merchant", x: 7.3, y: 3.9, z: 0, big: true },
  { label: "category", x: 11.1, y: 6.6, z: 0, big: true },
  { label: "settlement", x: 3.4, y: 1.5, z: -1.6, big: true },
  { label: "refund", x: 7.6, y: 0.9, z: -1.5, big: true },
  { label: "bank", x: 0.6, y: 7.1, z: -1.8, big: true },
  { label: "city", x: 7.2, y: 8.7, z: -1.7, big: true },
  { label: "cust_dim", x: -1.3, y: 5, z: -2, big: false },
  { label: "txn_fct", x: 3.7, y: 8.9, z: -2, big: false },
  { label: "mrch_mstr", x: 11, y: 2.4, z: -1.8, big: false },
  { label: "city_map", x: 11, y: 9.9, z: -2, big: false },
];
const links: [number, number][] = [[0, 1], [1, 2], [2, 3], [1, 4], [5, 1], [5, 2], [0, 6], [2, 7], [0, 8], [1, 9], [2, 10], [7, 11], [6, 1]];

type Domino = { x: number; z: number; row: number; i: number; a: number; w: number; state: "up" | "falling" | "down" | "rising"; t: number };

/**
 * One long warehouse. Scrolling down the page moves the camera to the right through it, and the robot goes along.
 */
export class Lost {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(24, 1, 1, 140);
  private sky = new THREE.HemisphereLight("#7f93ea", "#141a38", 0.5);
  private sun = new THREE.DirectionalLight("#fff7ea", 0);
  private torch = new THREE.SpotLight("#ffe0a3", 0, 60, 0.5, 0.85, 1.05);
  private cone: THREE.Mesh<THREE.ConeGeometry, THREE.ShaderMaterial>;
  private robot = new Robot();
  private stage = new THREE.Group();
  private sets: Set[];
  private words: { element: HTMLElement; from: number; to: number; stop: number }[];
  private W = 17;
  private S = 22;
  private portrait = false;
  private unit = 1;
  private ground = -4.2;
  private p = new Spring(0, 34, 1);
  private lights = new Spring(0, 26, 0.9);
  private switched = false;
  private lit = false;
  private cam = { x: 0, y: 0, zoom: 1 };
  private pointer = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, inside: false };
  private raw = { x: 0, y: 0 };
  private back!: World;
  private front!: World;
  private bin!: World;
  private held: World | null = null;
  private boxes: Boxes[] = [];
  private stream: Body[] = [];
  private binned: { body: Body }[] = [];
  private binMesh!: THREE.InstancedMesh;
  private binFace!: THREE.InstancedMesh;
  private dominoes: Domino[] = [];
  private dominoMesh!: THREE.InstancedMesh;
  private dominoFace!: THREE.InstancedMesh;
  private fallen = 0;
  private toppleAt = -1;
  private self!: Body;
  private wrong!: Body;
  private guess = { stage: 0, t: 0, done: false };
  private nodes: { group: THREE.Group; x: Spring; y: Spring; z: Spring; pull: { x: number; y: number } | null }[] = [];
  private tapes: Tape[] = [];
  private ramp!: Tape;
  private tug = -1;
  private parcel = new THREE.Group();
  private cord: { x: number; y: number; px: number; py: number }[] = [];
  private cordMesh!: THREE.InstancedMesh;
  private handle!: THREE.Mesh;
  private pulling = false;
  private lamps: { group: THREE.Group; swing: Spring; bulb: THREE.MeshBasicMaterial }[] = [];
  private ridges!: { mesh: THREE.InstancedMesh; x: number; w: number }[];
  private wall!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private seed = random(31);
  private time = 0;
  private last = 0;
  private frame = 0;
  private mark = -1;
  private quality = 1;
  private slow = 0;
  private count = 0;
  private drawn = "";
  private cleanup: (() => void)[] = [];
  private still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private canvas: HTMLCanvasElement;
  private root: HTMLElement;
  private logos: Logo[];
  private hooks: Hooks;

  constructor(canvas: HTMLCanvasElement, root: HTMLElement, logos: Logo[], hooks: Hooks) {
    this.canvas = canvas;
    this.root = root;
    this.logos = logos;
    this.hooks = hooks;
    const renderer = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }));
    renderer.toneMapping = THREE.LinearToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(studio(), 0.02).texture;
    pmrem.dispose();
    this.scene.background = new THREE.Color();
    for (const light of [this.sun, this.torch]) {
      light.castShadow = true;
      light.shadow.mapSize.set(2048, 2048);
      light.shadow.bias = -0.0006;
      light.shadow.normalBias = 0.03;
      light.shadow.radius = 5;
    }
    this.torch.shadow.mapSize.set(1024, 1024);
    // The visible part of the beam: bright at the lens, gone by the time it lands.
    this.cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 48, 1, true).translate(0, -0.5, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { power: { value: 0 } },
      vertexShader: "varying float v; varying vec3 n; varying vec3 e; void main(){ v = uv.y; n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position,1.); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }",
      fragmentShader: "uniform float power; varying float v; varying vec3 n; varying vec3 e; void main(){ float soft = pow(abs(dot(normalize(n), normalize(e))), 1.6); gl_FragColor = vec4(1., .86, .58, pow(v, 1.7) * soft * power); }",
    }));
    this.cone.renderOrder = 5;
    this.scene.add(this.sky, this.sun, this.sun.target, this.torch, this.torch.target, this.glow, this.cone, this.robot.group, this.stage);

    this.sets = [...root.querySelectorAll<HTMLElement>("[data-set]")].map((element) => ({ key: element.dataset.set!, element, pin: element.firstElementChild as HTMLElement }));
    this.words = [...root.querySelectorAll<HTMLElement>("[data-beat]")].map((element) => {
      const [from, to] = element.dataset.beat!.split(",").map(Number);
      return { element, from, to, stop: stops[element.dataset.stop as keyof typeof stops] };
    });
    this.measure();
    this.listen();
    this.p.set(this.progress(this.sets[0]));
    this.step(0);
    this.renderer.compile(this.scene, this.camera);
    this.frame = requestAnimationFrame(this.tick);
  }

  /* Layout */

  private at(stop: number) {
    return stop * this.S;
  }
  /** The part of the view that isn't words. */
  private focus(stop: number) {
    return this.at(stop) + (this.portrait ? 0 : this.W * 0.21);
  }

  private measure() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    this.unit = H / height;
    const W = width * this.unit;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, W < 9 ? 2 : 1.75) * this.quality);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    if (this.stage.children.length && Math.abs(W - this.W) / this.W < 0.02) return;
    this.W = W;
    this.portrait = W < 10;
    this.S = this.portrait ? 9.5 : Math.max(W * 1.18, 17);
    this.ground = this.portrait ? -4.6 : -4.15;
    this.build();
  }

  private build() {
    this.stage.traverse((child) => {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      for (const material of [mesh.material].flat()) if (material) {
        (material as THREE.MeshStandardMaterial).map?.dispose();
        material.dispose();
      }
    });
    this.stage.clear();
    Object.assign(this, { boxes: [], stream: [], binned: [], dominoes: [], nodes: [], tapes: [], cord: [], lamps: [], ridges: [] });
    const { stage, ground, W, S, portrait } = this;
    const board = cardboard();
    const sheet = labels();
    const from = -W;
    const to = this.at(stops.end) + W * 1.4;
    const long = to - from;
    const middle = (from + to) / 2;

    /* The building */
    const floor = new THREE.Mesh(new THREE.BoxGeometry(long, 9, 12), new THREE.MeshStandardMaterial({ color: "#b9c0da", roughness: 0.62 }));
    floor.position.set(middle, ground - 4.5, 0.5);
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(long, 40), new THREE.MeshStandardMaterial({ color: "#dfe4f6", roughness: 0.95 }));
    this.wall.position.set(middle, 10, -5.4);
    floor.receiveShadow = this.wall.receiveShadow = true;
    stage.add(floor, this.wall);
    const dash = instances(new THREE.BoxGeometry(1.3, 0.02, 0.16), new THREE.MeshStandardMaterial({ color: "#ffd447", roughness: 0.6 }), Math.floor(long / 2.6));
    for (let i = 0; i < dash.count; i++) place(dash, i, from + i * 2.6, ground + 0.01, 2.6);
    dash.castShadow = false;
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(long, 0.5, 0.2), new THREE.MeshStandardMaterial({ color: "#8792bd", roughness: 0.8 }));
    skirt.position.set(middle, ground + 0.25, -5.3);
    stage.add(dash, skirt);

    /* Racking along the back, full of things nobody has opened */
    const steel = new THREE.MeshStandardMaterial({ color: "#4a63c9", roughness: 0.45, metalness: 0.3 });
    const bay = 4.6;
    const bays = Math.floor(long / bay);
    const posts = instances(new THREE.BoxGeometry(0.16, portrait ? 4.3 : 9.6, 0.16), steel, (bays + 1) * 2);
    const levels = portrait ? [2.35] : [2.35, 5, 7.65];
    const racked = Array.from({ length: bays }, (_, i) => !this.bare(from + i * bay, from + (i + 1) * bay));
    const tallest = levels[levels.length - 1] + 1.95;
    for (let i = 0; i <= bays; i++) for (const k of [0, 1]) place(posts, i * 2 + k, from + i * bay, racked[i] || racked[i - 1] ? ground + tallest / 2 : -99, -4.7 + k * 1.5);
    const shelves = instances(new THREE.BoxGeometry(bay, 0.16, 1.62), steel, bays * levels.length);
    levels.forEach((y, n) => racked.forEach((yes, i) => place(shelves, n * bays + i, from + (i + 0.5) * bay, yes ? ground + y : -99, -3.95)));
    stage.add(posts, shelves);
    const stored: { x: number; y: number; w: number; h: number }[] = [];
    for (const y of [0, ...levels]) for (let i = 0; i < bays; i++) {
      if (!racked[i]) continue;
      let x = from + i * bay + 0.25;
      while (x < from + (i + 1) * bay - 1.1) {
        const w = 0.95 + this.seed() * 0.95;
        if (x + w > from + (i + 1) * bay - 0.15) break;
        if (this.seed() > 0.2) stored.push({ x: x + w / 2, y, w, h: 0.75 + this.seed() * 1.05 });
        x += w + 0.08;
      }
    }
    const shelved = instances(blockGeometry(1, 1, 1, 0.02), new THREE.MeshStandardMaterial({ map: board, roughness: 0.92 }), stored.length, ["#c9955a", "#b98549", "#d7a76d", "#a97a44", "#d0a06a"]);
    const strip = instances(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "#ecd6a4", roughness: 0.35 }), stored.length);
    const dummy = new THREE.Object3D();
    stored.forEach(({ x, y, w, h }, i) => {
      dummy.position.set(x, ground + y + (y ? 0.08 : 0) + h / 2, -3.95);
      dummy.scale.set(w, h, 1.2);
      dummy.updateMatrix();
      shelved.setMatrixAt(i, dummy.matrix);
      dummy.scale.set(0.2, h + 0.012, 1.212);
      dummy.updateMatrix();
      strip.setMatrixAt(i, dummy.matrix);
    });
    strip.castShadow = false;
    const stickers = prints(sheet, stored.map(() => Math.floor(this.seed() * names.length)), [0.78, 0.455]);
    stored.forEach(({ x, y, h }, i) => place(stickers, i, x, ground + y + 0.08 + h * 0.52, -3.33));
    stage.add(shelved, strip, stickers);

    /* Lamps, dead until somebody finds the switch */
    for (let x = from + 4; x < to; x += 7.4) {
      if (portrait || this.bare(x - 1.2, x + 1.2)) continue;
      const group = new THREE.Group();
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 6, 8).translate(0, -3, 0), new THREE.MeshStandardMaterial({ color: "#2a3158" }));
      const shade = new THREE.Mesh(lathe([[0.12, 0.1], [0.2, 0], [0.32, -0.14], [0.86, -0.5], [0.9, -0.56], [0.84, -0.55], [0.3, -0.2], [0, -0.18]], 40), lacquer("#2f49d8", { side: THREE.DoubleSide }));
      const material = new THREE.MeshBasicMaterial({ color: "#2a3158", toneMapped: false });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 16), material);
      shade.position.y = -6;
      bulb.position.y = -6.36;
      group.add(rod, shade, bulb);
      group.position.set(x, 11.4, -0.8);
      shade.castShadow = true;
      stage.add(group);
      this.lamps.push({ group, swing: new Spring(0, 9, 0.06), bulb: material });
    }

    /* Two lanes of loose boxes: a back one for the piles and a front one the robot has to get through */
    this.back = new World();
    this.front = new World();
    for (const world of [this.back, this.front]) world.box(middle, ground - 0.5, long / 2, 0.5, 0, "static").friction = 0.7;
    const mid = portrait ? { size: [1.3, 0.9, 1.05] as [number, number, number], s: 0.76 } : { size: [1.72, 1.16, 1.3] as [number, number, number], s: 1 };
    const [bw, bh] = mid.size;
    const items: { body: Body; z: number; cell: number }[] = [];
    const add = (world: World, x: number, y: number, z: number, cell: number, angle = 0) => {
      const body = world.box(x, y, bw / 2, bh / 2, angle, "dynamic", 0.7);
      body.friction = 0.6;
      body.bounce = 0.05;
      items.push({ body, z, cell });
      return body;
    };

    // Delivery: a belt out of the ceiling, and another that takes the overflow away.
    const d = this.at(stops.delivery);
    const [b0, b1] = portrait ? [d - 3.4, d + 0.5] : [d + W * 0.09, d + W * 0.36];
    const high = ground + (portrait ? 4.5 : 5.1);
    this.stripes([[b0, b1, high], [portrait ? d - 0.4 : d + W * 0.31, d + (portrait ? 7 : W * 0.95), ground + 0.62]]);
    for (let i = 0; i < (portrait ? 12 : 20); i++) {
      const body = add(this.back, b0 + 0.6, 30 + i * 9, -1.1, i % 6 === 5 ? cellOf("new_col") : Math.floor(this.seed() * 30));
      body.enabled = false;
      this.stream.push(body);
    }

    // Labels: tidy stacks, four versions of everything.
    const l = this.at(stops.labels);
    const wall = ["payments", "payments_v2", "payments_final", "final_final", "txn_fct", "txn_fct_old", "copy_of_copy", "do_not_use", "cust_dim", "cust_dim_2", "ask_ravi", "tmp_tmp", "tmp_final_v2", "daily_agg", "daily_agg_new", "test_123", "events_raw", "events_raw2", "offers", "offers_tmp"];
    const columns = 4;
    const tall = portrait ? 4 : 5;
    for (let c = 0; c < columns; c++) for (let r = 0; r < tall; r++) {
      const x = (portrait ? l - 1.95 : l + W * 0.12 + bw / 2) + c * (bw + 0.09) + (this.seed() - 0.5) * 0.08;
      add(this.back, x, ground + bh / 2 + r * (bh + 0.004), -1.1, cellOf(wall[(c * tall + r) % wall.length]));
    }
    // Strays on the floor, between stops, so there is something to bump into.
    for (const stop of [0.5, 1.36, 1.43, 2.42, 3.42, 3.48, 4.5]) add(this.front, this.at(stop) + (portrait ? 0 : W * 0.2), ground + bh / 2 + 0.02, 1.15, Math.floor(this.seed() * 30), (this.seed() - 0.5) * 0.06);
    this.wrong = add(this.front, 0, -50, 1.15, cellOf("refunds_old_bkp"));
    this.wrong.enabled = false;
    this.boxes.push(new Boxes(stage, mid.size, items, sheet, board));
    this.self = this.front.box(0, ground + 1.4, 0.72 * mid.s, 1.3 * mid.s, 0, "kinematic");
    this.self.friction = 0.2;
    for (let i = 0; i < 50; i++) { this.back.step(1 / 60); this.front.step(1 / 60); }

    /* Jobs: dominoes that pick themselves up */
    const j = this.at(stops.jobs);
    const rows = 3;
    const per = portrait ? 9 : 17;
    for (let row = 0; row < rows; row++) for (let i = 0; i < per; i++) {
      this.dominoes.push({ x: (portrait ? j - 2.1 : j + W * 0.12) + i * 0.98 * mid.s + row * 0.2, z: -0.2 - row * 1.25, row, i, a: 0, w: 0, state: "up", t: 0 });
    }
    const jobNames = Array.from({ length: 51 }, (_, i) => `job_${String((i * 37) % 200).padStart(3, "0")}`);
    this.dominoMesh = instances(blockGeometry(0.44 * mid.s, 2.1 * mid.s, 1.02 * mid.s, 0.05).translate(0, 1.05 * mid.s, 0), lacquer("#fff"), this.dominoes.length, [color.red, color.marigold, color.green, "#f7a8c4", "#8fb0ff"]);
    this.dominoFace = prints(atlas(51, [96, 448], (c, i, w, h) => {
      c.translate(w / 2, h / 2);
      c.rotate(-Math.PI / 2);
      c.fillStyle = "#1b1206";
      c.font = font(66, 500, true);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(jobNames[i], 0, 4);
    }), this.dominoes.map((_, i) => i % 51), [0.4 * mid.s, 1.87 * mid.s]);
    this.dominoFace.geometry.translate(0, 1.05 * mid.s, 0.516 * mid.s);
    stage.add(this.dominoMesh, this.dominoFace);

    /* The map: the same boxes, off the floor and taped together */
    const k = portrait ? 0.86 : 1;
    const words = atlas(knots.length, [384, 224], (c, i, w, h) => label(c, knots[i].label, w, h, random(i + 3), knots[i].big));
    knots.forEach((knot, i) => {
      const [w, h, dd] = knot.big ? [(i === 3 ? 3.3 : 2.5) * k, 1.2 * k, 1.35] : [1.75 * k, 0.86 * k, 1];
      const group = new THREE.Group();
      const box = new THREE.Mesh(blockGeometry(w, h, dd, 0.04), new THREE.MeshStandardMaterial({ map: board, color: ["#d9a566", "#e2b47a", "#cf9857"][i % 3], roughness: 0.9 }));
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.34, h + 0.014, dd + 0.014), new THREE.MeshStandardMaterial({ color: "#f0dcae", roughness: 0.3 }));
      const face = prints(words, [i], [h * 1.5, h * 1.5 * (224 / 384)]);
      place(face, 0, 0, 0, dd / 2 + 0.014);
      box.castShadow = box.receiveShadow = true;
      group.add(box, band, face);
      stage.add(group);
      const seat = this.seat(i);
      this.nodes.push({ group, x: new Spring(seat.x + (this.seed() - 0.5) * 3, 26 + (i % 5) * 4, 0.5), y: new Spring(ground - 2, 26 + (i % 4) * 4, 0.46), z: new Spring(seat.z, 30, 0.7), pull: null });
    });
    links.forEach((_, i) => {
      const tape = new Tape(i < 3 ? "#ff4d5e" : "#fff3d0", i < 3 ? 0.62 : 0.3);
      this.tapes.push(tape);
      stage.add(tape.mesh);
    });
    this.ramp = new Tape("#ff4d5e", 0.62);
    stage.add(this.ramp.mesh);

    // The box it was looking for, already open, with the chai still warm.
    this.parcel.clear();
    const flap = new THREE.MeshStandardMaterial({ map: board, color: "#e2b47a", roughness: 0.9, side: THREE.DoubleSide });
    for (const [x, z, ry] of [[0, 0.42, 0], [0, -0.42, 0], [0.5, 0, Math.PI / 2], [-0.5, 0, Math.PI / 2]]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(ry ? 0.84 : 1, 0.56, 0.04), flap);
      side.position.set(x, 0.28, z);
      side.rotation.y = ry;
      side.castShadow = true;
      this.parcel.add(side);
    }
    const tea = new THREE.Mesh(lathe([[0, 0], [0.2, 0], [0.29, 0.8], [0, 0.8]], 36), new THREE.MeshPhysicalMaterial({ color: "#a4521a", roughness: 0.3, clearcoat: 1 }));
    const glass = new THREE.Mesh(lathe([[0.22, -0.03], [0.34, 1], [0.32, 1]], 36), new THREE.MeshPhysicalMaterial({ color: "#fff", transparent: true, opacity: 0.32, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide }));
    tea.position.y = glass.position.y = 0.16;
    const tag = sign(0.92, 0.4, 384, (c, w, h) => {
      c.fillStyle = "#ff4d5e";
      c.beginPath();
      c.roundRect(0, 0, w, h, 26);
      c.fill();
      c.fillStyle = "#fff";
      c.font = font(88);
      c.textAlign = "center";
      c.textBaseline = "middle";
      fit(c, "chai ₹140", w / 2, h * 0.55, w * 0.86);
    });
    tag.mesh.position.set(0, 0.28, 0.45);
    this.parcel.scale.setScalar(portrait ? 1.05 : 1.22);
    this.parcel.add(tea, glass, tag.mesh);
    stage.add(this.parcel);

    /* The switch */
    const cx = this.at(stops.map) + (portrait ? 3.1 : -1.2);
    const links2 = 15;
    for (let i = 0; i < links2; i++) this.cord.push({ x: cx, y: 13.6 - i * 0.62, px: cx, py: 13.6 - i * 0.62 });
    this.cordMesh = instances(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), new THREE.MeshStandardMaterial({ color: "#fff3d0", roughness: 0.6 }), links2 - 1);
    this.handle = new THREE.Mesh(lathe([[0, 0.34], [0.1, 0.32], [0.13, 0.2], [0.3, -0.16], [0.32, -0.3], [0.22, -0.42], [0, -0.44]], 32), lacquer("#ff4d5e", { emissive: "#ff2038", emissiveIntensity: 0.28 }));
    this.handle.castShadow = true;
    stage.add(this.cordMesh, this.handle);

    /* Tools, as parcels */
    const t = this.at(stops.tools);
    this.bin = new World();
    this.bin.box(t, ground - 0.5, W, 0.5, 0, "static").friction = 0.7;
    for (const side of [-1, 1]) this.bin.box(t + side * (W / 2 + 0.55), 20, 0.5, 40, 0, "static").friction = 0.05;
    const s = portrait ? 0.76 : Math.min(1.16, W / 14.6);
    this.logos.forEach((_, i) => {
      const body = this.bin.box(t + (this.seed() - 0.5) * (W - 2.4), 8 + i * 1.5, s / 2, s / 2, (this.seed() - 0.5) * 0.9, "dynamic", 0.6);
      body.friction = 0.5;
      body.bounce = 0.12;
      this.binned.push({ body });
    });
    this.binMesh = instances(blockGeometry(s, s, s, 0.05), new THREE.MeshStandardMaterial({ map: board, roughness: 0.9 }), this.logos.length, ["#d9a566", "#e2b47a", "#cf9857"]);
    this.binFace = prints(atlas(this.logos.length, [256, 256], (c, i, w) => {
      c.fillStyle = "#fffdf6";
      c.beginPath();
      c.roundRect(w * 0.08, w * 0.08, w * 0.84, w * 0.84, 18);
      c.fill();
      const { image, name } = this.logos[i];
      const box = w * 0.46;
      const z = Math.min(box / (image.naturalWidth || 1), box / (image.naturalHeight || 1));
      if (image.naturalWidth) c.drawImage(image, (w - image.naturalWidth * z) / 2, w * 0.4 - (image.naturalHeight * z) / 2, image.naturalWidth * z, image.naturalHeight * z);
      c.fillStyle = "#1d1a2b";
      c.font = font(29, 700);
      c.textAlign = "center";
      c.textBaseline = "middle";
      fit(c, name, w / 2, w * 0.79, w * 0.74);
    }), this.logos.map((_, i) => i), [s * 0.9, s * 0.9]);
    stage.add(this.binMesh, this.binFace);
    if (this.still) for (let i = 0; i < 600; i++) this.bin.step(1 / 60);
    if (this.still) this.feed(9);
    void S;
  }

  /** Stretches of wall kept clear, because words are painted there or the map needs the room. */
  private bare(x0: number, x1: number) {
    const { W, portrait } = this;
    const spans: [number, number, number][] = portrait
      ? [[stops.map, -0.9, 1.3], [stops.tools, -0.5, 0.5]]
      : [[stops.hero, -1, -0.06], [stops.agent, -0.52, -0.08], [stops.delivery, -0.52, -0.08], [stops.labels, -0.52, 0.62], [stops.jobs, -0.52, -0.08], [stops.map, -0.74, 0.96], [stops.tools, -0.6, 0.6], [stops.end, -0.52, -0.02]];
    return spans.some(([stop, a, b]) => x1 > this.at(stop) + a * W && x0 < this.at(stop) + b * W);
  }

  private stripes(belts: [number, number, number][]) {
    for (const [x0, x1, y] of belts) {
      const w = x1 - x0;
      const slab = new THREE.Mesh(blockGeometry(w, 0.34, 1.7, 0.15), new THREE.MeshStandardMaterial({ color: "#232a4d", roughness: 0.6 }));
      slab.position.set((x0 + x1) / 2, y, -1.1);
      slab.castShadow = slab.receiveShadow = true;
      const ridges = instances(new THREE.BoxGeometry(0.08, 0.04, 1.6), new THREE.MeshStandardMaterial({ color: "#ffd447", roughness: 0.5 }), Math.floor(w / 0.7));
      ridges.castShadow = false;
      const legs = instances(new THREE.BoxGeometry(0.14, y - this.ground, 0.14), new THREE.MeshStandardMaterial({ color: "#4a63c9", roughness: 0.5 }), 4);
      [0.08, 0.92].forEach((k, i) => [-0.65, 0.65].forEach((z, n) => place(legs, i * 2 + n, x0 + w * k, (y + this.ground) / 2 - 0.1, -1.1 + z)));
      this.stage.add(slab, ridges, legs);
      this.ridges.push({ mesh: ridges, x: x0, w });
      ridges.position.set(0, y + 0.18, -1.1);
      const body = this.back.box((x0 + x1) / 2, y, w / 2, 0.17, 0, "static");
      body.friction = 1.4;
      body.belt = BELT;
    }
  }

  /** Where a box of the map hangs. On a phone the whole thing folds up narrower. */
  private seat(i: number) {
    const knot = knots[i];
    const x = this.at(stops.map);
    return this.portrait
      ? { x: x + (knot.x - 5.6) * 0.55, y: this.ground + knot.y * 0.98, z: knot.z }
      : { x: x + (knot.x - 0.6) * Math.min(1.04, this.W / 17.4), y: this.ground + knot.y, z: knot.z };
  }

  /* Input */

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
      if (event.button !== 0 || !this.showing() || (event.target as Element).closest?.("a,button,input,textarea,summary,video,[data-solid]")) return;
      const { x, y } = this.pointer;
      const mouse = event.pointerType === "mouse";
      if (Math.hypot(this.handle.position.x - x, this.handle.position.y - y) < 1.2) {
        if (mouse) this.pulling = true;
        else this.act("lights");
      } else if (!this.catchKnot(x, y, mouse)) {
        for (const world of [this.front, this.back, this.bin]) {
          const body = world.at(x, y);
          if (!body) continue;
          if (mouse) {
            world.hold(body, x, y);
            this.held = world;
          } else world.push(x, y, 0, 14, 1.2, 1);
          break;
        }
        const near = this.dominoes.find((domino) => domino.state === "up" && Math.abs(domino.x - x) < 0.5 && y > this.ground && y < this.ground + 2.6);
        if (near) this.topple(near);
      }
      if (this.held || this.pulling || this.tug >= 0) {
        this.root.dataset.holding = "";
        event.preventDefault();
      }
    });
    on("selectstart" as keyof WindowEventMap, (event) => { if (this.held || this.pulling || this.tug >= 0) event.preventDefault(); });
    const up = () => {
      this.held?.release();
      this.held = null;
      this.pulling = false;
      if (this.tug >= 0) this.nodes[this.tug].pull = null;
      this.tug = -1;
      delete this.root.dataset.holding;
    };
    on("pointerup", (event) => { up(); if (event.pointerType !== "mouse") this.pointer.inside = false; });
    on("pointercancel", () => { up(); this.pointer.inside = false; });
    on("blur", up);
    const leave = () => { this.pointer.inside = false; };
    document.documentElement.addEventListener("mouseleave", leave);
    this.cleanup.push(() => document.documentElement.removeEventListener("mouseleave", leave));

    // The journey is sideways, so sideways gestures drive it too.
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
      window.scrollBy({ top: way * innerHeight * 0.7, behavior: this.still ? "instant" : "smooth" });
    });

    let waiting = 0;
    const sizes = new ResizeObserver(() => {
      clearTimeout(waiting);
      waiting = window.setTimeout(() => { this.measure(); this.drawn = ""; }, 120);
    });
    sizes.observe(this.canvas);
    this.cleanup.push(() => { sizes.disconnect(); clearTimeout(waiting); });
  }

  private aim() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.pointer.x = this.cam.x + (this.raw.x - w / 2) * this.unit * this.cam.zoom;
    this.pointer.y = this.cam.y + (h / 2 - this.raw.y) * this.unit * this.cam.zoom;
  }

  private catchKnot(x: number, y: number, hold: boolean) {
    if (this.lights.value < 0.5) return false;
    let best = 1.5;
    let found = -1;
    this.nodes.forEach((node, i) => {
      const d = Math.hypot((node.x.value - x) * 0.72, node.y.value - y);
      if (d < best) { best = d; found = i; }
    });
    if (found < 0) return false;
    if (hold) {
      this.tug = found;
      this.nodes[found].pull = { x, y };
    } else this.nodes[found].y.velocity += 9;
    return true;
  }

  act(name: string) {
    if (name === "guess") Object.assign(this.guess, { stage: 1, t: 0 });
    if (name === "topple") this.topple(this.dominoes.find((domino) => domino.i === 0 && domino.state === "up"));
    if (name === "lights") {
      this.switched = !this.lit;
      const end = this.cord[this.cord.length - 1];
      end.py += 0.7;
    }
    if (name === "shake") for (const { body } of this.binned) {
      body.vy += 8 + this.seed() * 7;
      body.vx += (this.seed() - 0.5) * 12;
      body.w += (this.seed() - 0.5) * 8;
      body.wake();
    }
    if (name === "send") this.robot.jolt(0.8);
  }

  private topple(first?: Domino) {
    if (!first) return;
    for (const domino of this.dominoes) if (domino.i === first.i && domino.state === "up") Object.assign(domino, { state: "falling", w: 1.5 + domino.row * 0.25 });
  }

  /* Frame */

  private progress(set: Set) {
    const outer = set.element.getBoundingClientRect();
    const travel = outer.height - set.pin.clientHeight;
    return travel > 1 ? clamp(-outer.top / travel) : 0;
  }

  /** Which of the three windows onto the warehouse is on screen. */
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
    if (this.still || Math.abs(want - this.p.value) > 0.22) this.p.set(want);
    const p = this.p.to(want, dt);
    if (!key) return false;
    const story = key === "story";

    /* Lights */
    const on = !story || this.switched || p > LIGHTS;
    if (on !== this.lit) {
      this.lit = on;
      this.hooks.lit(on);
      if (dt > 0) for (const lamp of this.lamps) lamp.swing.velocity += (this.seed() - 0.5) * 1.6;
      if (on && dt > 0) this.robot.jolt(0.9);
    }
    if (p < LIGHTS - 0.12) this.switched = false;
    if (this.still || !story) this.lights.set(on ? 1 : 0);
    const light = clamp(this.lights.to(on ? 1 : 0, dt));

    /* Camera */
    const { W, ground, portrait } = this;
    let stop = route[route.length - 1][1];
    for (let i = 1; i < route.length; i++) if (p <= route[i][0]) {
      const [[a, from], [b, to]] = [route[i - 1], route[i]];
      stop = mix(from, to, smooth(range(p, a, b)));
      break;
    }
    const wide = portrait ? 1.72 : 1.42;
    const open = smooth(range(p, 0.71, 0.775));
    const close = smooth(range(p, 0.935, 0.975));
    const floorZoom = mix(1, wide, open);
    const goal = this.seat(3);
    let camX = this.at(stop) + (portrait ? 0 : open * W * 0.09);
    let zoom = floorZoom;
    // Closer while it is only the two of you.
    if (!portrait) zoom *= mix(0.84, 1, smooth(range(p, 0.02, 0.2)));
    let camY = ground + (H * zoom) / 2 + (-H / 2 - ground) * zoom;
    if (close > 0) {
      const nearZoom = portrait ? 0.86 : 0.84;
      camX = mix(camX, goal.x + (portrait ? 0.1 : -W * 0.2 * nearZoom), close);
      zoom = mix(zoom, nearZoom, close);
      camY = mix(camY, goal.y + (portrait ? 3.1 : 1.35), close);
    }
    if (!story) {
      camX = this.at(key === "tools" ? stops.tools : stops.end);
      zoom = key === "end" && !portrait ? 0.84 : 1;
      camY = ground + (H * zoom) / 2 + (-H / 2 - ground) * zoom;
    }
    const view = this.canvas.clientHeight * this.unit * zoom;
    const depth = view / 2 / Math.tan((this.camera.fov * Math.PI) / 360);
    Object.assign(this.cam, { x: camX, y: camY, zoom });
    this.camera.position.set(camX, camY, depth);
    this.camera.near = Math.max(0.5, depth - 14);
    this.camera.far = depth + 14;
    this.camera.updateProjectionMatrix();

    /* Pointer, now that the camera has moved */
    const { pointer } = this;
    if (pointer.inside) this.aim();
    if (dt > 0) {
      // Only the hand counts, not the camera sliding under it.
      pointer.vx = clamp(pointer.vx * 0.4 + ((pointer.x - pointer.px) / dt) * 0.6, -40, 40);
      pointer.vy = clamp(pointer.vy * 0.4 + ((pointer.y - pointer.py) / dt) * 0.6, -40, 40);
    }

    /* Words ride along with the wall behind them */
    for (const word of this.words) {
      const shift = this.still ? 0 : ((this.at(word.stop) - this.at(stop)) / this.unit / floorZoom);
      // They fade in once the robot has gone by.
      const active = story && p >= word.from && p < word.to && Math.abs(shift) < this.canvas.clientWidth * (portrait ? 0.45 : 0.3);
      word.element.toggleAttribute("data-on", active);
      word.element.style.setProperty("--x", `${shift.toFixed(1)}px`);
    }
    const mark = key === "story" ? marks.reduce((best, value, i) => (p >= value - 0.045 ? i : best), 0) : marks.length - 1;
    if (mark !== this.mark) {
      this.mark = mark;
      this.hooks.place(mark);
    }
    this.root.style.setProperty("--p", p.toFixed(4));
    this.root.toggleAttribute("data-travelling", story);

    const feet = this.walk(dt, p, key, stop);
    this.simulate(dt, p, feet, story, camX, view);
    this.shine(light, camX, camY, zoom, feet, dt);
    pointer.px = pointer.x;
    pointer.py = pointer.y;
    return true;
  }

  /** Where the robot is and how it feels about it. */
  private walk(dt: number, p: number, key: string, stop: number) {
    const { ground, portrait, robot, W } = this;
    const small = portrait ? 0.74 : 1;
    const seats = [0, 1, 2, 3].map((i) => {
      const { x, y } = this.nodes[i];
      return { x: x.value, top: y.value + 0.6 * (portrait ? 0.86 : 1), z: this.nodes[i].z.value };
    });
    const foot = { x: seats[0].x - (portrait ? 1.5 : 3.6), y: ground };
    const half = 1.25 * (portrait ? 0.86 : 1);
    // It stands aside where it would block the view.
    const aside = smooth(range(stop, stops.agent + 0.35, stops.delivery - 0.1)) * (1 - smooth(range(stop, stops.jobs + 0.3, stops.map - 0.1)));
    const place = portrait ? (stop < 0.1 ? 0.6 : -aside * 0.9) : W * (0.21 - aside * 0.2);
    let at = { x: this.at(stop) + place, y: ground, z: 1.15 };
    let scale = small;
    const drive = smooth(range(p, 0.755, 0.83));
    if (key === "story" && drive > 0) {
      const small2 = portrait ? 0.62 : 0.72;
      at = { x: mix(at.x - (portrait ? 0 : W * 0.21), foot.x, drive), y: ground, z: mix(1.15, 0.1, drive) };
      if (!portrait) at.x = mix(this.at(stops.map) + W * 0.21, foot.x, drive);
      scale = mix(small, small2, drive);
      const k = range(p, WALK[0], WALK[1]);
      if (k > 0) {
        const line: [number, number][] = [[foot.x, foot.y]];
        seats.forEach((seat, i) => {
          line.push([seat.x - half * (i === 3 ? 1.24 : 0.92), seat.top]);
          if (i < 3) line.push([seat.x + half * 0.92, seat.top]);
          else line.push([seat.x - half * 0.62, seat.top]);
        });
        const spot = along(line, k);
        at.x = spot.x;
        at.y = spot.y;
        // Between boxes it is a tightrope walk, and the tape gives.
        for (let i = 0; i < line.length - 1; i += 2) {
          const [[x0], [x1]] = [line[i], line[i + 1]];
          if (at.x > x0 && at.x < x1) at.y -= sag((at.x - x0) / (x1 - x0), (at.x - x0) / (x1 - x0), 0.36);
        }
      }
    }
    if (key === "end") at = { x: this.at(stops.end) + (portrait ? 0 : W * 0.17), y: ground, z: 1.15 };
    robot.group.visible = key !== "tools";

    const { guess } = this;
    const reading = key === "story" && p > 0.4 && p < 0.55;
    if (reading && !guess.done && p > 0.445) Object.assign(guess, { done: true, stage: 1, t: 0 });
    if (p < 0.36) guess.done = false;
    if (guess.stage) {
      guess.t += dt;
      if (guess.stage === 1) { guess.stage = 2; robot.jolt(0.6); this.wrong.enabled = false; }
      if (guess.stage === 2 && guess.t > 2.1) { guess.stage = 3; robot.jolt(1); }
      if (guess.stage === 3 && guess.t > 2.9) {
        guess.stage = 4;
        Object.assign(this.wrong, { enabled: true, x: at.x - 0.5 * scale, y: robot.lift + 0.2, a: 0.1, vx: -3.4, vy: 3, w: 2.6 });
        this.wrong.wake();
      }
      if (guess.stage === 4 && guess.t > 4.4) guess.stage = 0;
      if (!reading) guess.stage = 0;
    }
    const falling = this.dominoes.some((domino) => domino.state === "falling");
    robot.mood = key === "end" ? "happy"
      : this.time < 0.8 && !this.still && p < 0.02 ? "off"
        : guess.stage === 2 ? "sure" : guess.stage >= 3 ? "shocked"
          : p > 0.945 ? "happy" : p > LIGHTS || this.lit ? "calm"
            : reading ? "lost" : falling && p > 0.56 ? "shocked" : p > 0.2 ? "worried" : "calm";

    const { pointer } = this;
    const ahead = { x: at.x + (portrait ? 2.2 : 5.5) + Math.sin(this.time * 0.6) * (portrait ? 0.6 : 1.8), y: ground + 2.8 + Math.sin(this.time * 0.9) * 1.4 };
    // With no hand to follow, it watches whatever is moving.
    const moving = p > 0.2 && p < 0.35 ? this.stream.filter((body) => body.enabled && body.x > at.x - 5 && body.x < at.x + 9 && body.y < 6).sort((a, b) => b.y - a.y)[0]
      : falling ? this.dominoes.filter((domino) => domino.state === "falling").sort((a, b) => b.x - a.x)[0] : undefined;
    if (moving) {
      this.eye.x += (moving.x - this.eye.x) * Math.min(1, dt * 5);
      this.eye.y += (("y" in moving ? moving.y : ground + 1.4) - this.eye.y) * Math.min(1, dt * 5);
      Object.assign(ahead, { x: Math.max(at.x + (portrait ? 1 : 2.4), this.eye.x), y: this.eye.y });
    } else this.eye = { ...ahead };
    const look = key === "end" ? { x: at.x - 3, y: ground + 4 } : p > 0.95 && key === "story" ? { x: at.x + 2, y: at.y + 1 } : pointer.inside && key === "story" ? pointer : ahead;
    robot.update(this.still ? 0 : dt, this.time, at, look, { carry: guess.stage === 2 || guess.stage === 3, wave: key === "end", rest: this.lit, scale });
    if (guess.stage === 2 || guess.stage === 3) {
      Object.assign(this.wrong, { enabled: true, x: at.x - 0.36 * scale, y: robot.lift + this.wrong.hh, a: Math.sin(this.time * 5) * 0.04, vx: 0, vy: 0, w: 0 });
    }
    return { ...at, scale, look };
  }

  private eye = { x: 0, y: 0 };

  private feed(seconds: number) {
    for (let t = 0; t < seconds; t += 1 / 60) {
      this.pour(1 / 60);
      this.back.step(1 / 60);
    }
  }

  private clock = 0;
  private pour(dt: number) {
    this.clock -= dt;
    const { portrait, W } = this;
    const d = this.at(stops.delivery);
    if (this.clock <= 0) {
      this.clock = portrait ? 1.05 : 0.78;
      const next = this.stream.find((body) => !body.enabled);
      if (next) {
        Object.assign(next, { enabled: true, x: (portrait ? d - 2.7 : d + W * 0.125) + this.seed() * 0.4, y: 8.4, a: (this.seed() - 0.5) * 0.7, vx: 0.6, vy: -2, w: (this.seed() - 0.5) * 2 });
        next.wake();
      }
    }
    for (const body of this.stream) if (body.enabled && (body.x > d + (portrait ? 6.6 : W * 0.93) || body.y < this.ground - 2)) body.enabled = false;
  }

  private simulate(dt: number, p: number, feet: { x: number; y: number }, story: boolean, camX: number, view: number) {
    const { pointer, back, front, bin, ground, portrait } = this;
    const reach = view * 1.2;
    const seen = (stop: number, wide = 1) => Math.abs(this.at(stop) - camX) < reach * wide + this.W;

    /* Boxes */
    const near = this.guess.stage === 2 || this.guess.stage === 3;
    Object.assign(this.self, { x: feet.x, y: feet.y + this.self.hh + 0.06, vx: clamp((feet.x - this.self.x) / (dt || 1), -14, 14), enabled: story && p < 0.74 });
    if (pointer.inside && !this.held && !this.pulling && this.tug < 0 && Math.hypot(pointer.vx, pointer.vy) > 1.4) {
      for (const world of story ? [back, front] : [bin]) world.push(pointer.x, pointer.y, pointer.vx, pointer.vy, 0.75, 0.32);
    }
    this.held?.drag(pointer.x, pointer.y);
    if (dt > 0) {
      if (story) {
        if (near) this.wrong.enabled = false;
        if (seen(stops.delivery)) this.pour(dt);
        back.step(dt);
        front.step(dt);
        if (near) this.wrong.enabled = true;
      } else if (Math.abs(this.at(stops.tools) - camX) < 1) bin.step(dt);
    }
    for (const boxes of this.boxes) boxes.draw();
    for (const belt of this.ridges) {
      const { count } = belt.mesh;
      for (let i = 0; i < count; i++) place(belt.mesh, i, belt.x + ((i * 0.7 + this.time * BELT) % (count * 0.7)) + 0.05, 0, 0);
      belt.mesh.instanceMatrix.needsUpdate = true;
    }
    this.binned.forEach(({ body }, i) => {
      place(this.binMesh, i, body.x, body.y, -0.4, body.a);
      place(this.binFace, i, body.x, body.y, -0.4 + body.hw + 0.012, body.a);
    });
    this.binMesh.instanceMatrix.needsUpdate = this.binFace.instanceMatrix.needsUpdate = true;

    /* Dominoes */
    const size = portrait ? 0.76 : 1;
    const here = story && p > 0.565 && p < 0.7;
    if (!here) this.toppleAt = -1;
    else if (this.dominoes.every((domino) => domino.state === "up")) {
      if (this.toppleAt < 0) this.toppleAt = this.time + 0.9;
      else if (this.time > this.toppleAt) { this.topple(this.dominoes[0]); this.toppleAt = -1; }
    }
    const before = this.fallen;
    const per = this.dominoes.filter((domino) => domino.row === 0).length;
    this.dominoes.forEach((domino, n) => {
      if (dt > 0) {
        if (domino.state === "falling") {
          domino.w += (15 * Math.sin(domino.a) + 1.2) * dt;
          domino.a += domino.w * dt;
          const next = domino.i < per - 1 ? this.dominoes[n + 1] : undefined;
          if (next && next.state === "up" && Math.sin(domino.a) * 2.1 * size > 0.55 * size) Object.assign(next, { state: "falling", w: domino.w * 0.62 });
          const lean = next ? 1.08 : Math.PI / 2;
          if (domino.a >= lean) {
            domino.a = lean;
            domino.w *= -0.22;
            if (Math.abs(domino.w) < 0.4) { Object.assign(domino, { state: "down", t: 0.9 + (per - domino.i) * 0.055, w: 0 }); this.fallen++; }
          }
        } else if (domino.state === "down") {
          if (this.dominoes[domino.row * per + per - 1].state !== "falling") domino.t -= dt;
          if (domino.t <= 0) Object.assign(domino, { state: "rising", w: -7 });
        } else {
          domino.w += (-domino.a * 90 - domino.w * 8) * dt;
          domino.a = Math.max(-0.16, domino.a + domino.w * dt);
          if (domino.state === "rising" && Math.abs(domino.a) < 0.02 && Math.abs(domino.w) < 0.2) domino.state = "up";
          if (domino.state === "up" && pointer.inside && Math.abs(pointer.vx) > 5 && Math.abs(pointer.x - domino.x) < 0.45 && pointer.y > ground && pointer.y < ground + 2.4 * size) Object.assign(domino, { state: "falling", w: 2 });
        }
      }
      // It turns over its bottom right edge.
      const [c, s] = [Math.cos(-domino.a), Math.sin(-domino.a)];
      const half = 0.22 * size * (domino.a < 0 ? -1 : 1);
      const [x, y] = [domino.x + half - c * half, ground - s * half];
      place(this.dominoMesh, n, x, y, domino.z, -domino.a);
      place(this.dominoFace, n, x, y, domino.z, -domino.a);
    });
    this.dominoMesh.instanceMatrix.needsUpdate = this.dominoFace.instanceMatrix.needsUpdate = true;
    if (this.fallen !== before) this.hooks.fallen(this.fallen);

    /* Map */
    const rise = this.lights.value;
    this.nodes.forEach((node, i) => {
      const seat = this.seat(i);
      const up = this.lit && story && (this.still || rise > 0.12 + i * 0.045);
      let [tx, ty, tz] = [seat.x, up ? seat.y + (this.still ? 0 : Math.sin(this.time * 0.9 + i * 1.7) * 0.07) : ground - 1.6, seat.z];
      // For the last shot, whatever isn't the answer steps back.
      if (i > 3) ty += smooth(range(p, 0.925, 0.965)) * (knots[i].y > 4 ? 9 : -9);
      if (node.pull) {
        node.pull = { x: pointer.x, y: pointer.y };
        [tx, ty, tz] = [pointer.x, pointer.y, 1];
      } else if (up) for (const [a, b] of links) {
        const other = a === i ? b : b === i ? a : -1;
        if (other < 0) continue;
        const s = this.seat(other);
        tx += clamp(this.nodes[other].x.value - s.x, -4, 4) * 0.17;
        ty += clamp(this.nodes[other].y.value - s.y, -4, 4) * 0.13;
      }
      if (this.still) { node.x.set(tx); node.y.set(ty); node.z.set(tz); }
      else { node.x.to(tx, dt); node.y.to(ty, dt); node.z.to(tz, dt); }
      node.group.visible = node.y.value > ground - 1.4 && (i < 4 || p < 0.955);
      node.group.position.set(node.x.value, node.y.value, node.z.value);
      node.group.rotation.set(0, clamp(node.x.velocity * 0.03, -0.4, 0.4), clamp(-node.x.velocity * 0.025, -0.3, 0.3));
    });
    const k = portrait ? 0.86 : 1;
    const stuck = this.still ? 1 : clamp((rise - 0.5) * 2.2);
    links.forEach(([a, b], i) => {
      const [from, to] = [this.nodes[a], this.nodes[b]];
      const main = i < 3;
      const top = (n: number) => (knots[n].big ? 0.6 : 0.43) * k;
      const A = { x: from.x.value + (main ? 1.15 * k : 0), y: from.y.value + (main ? top(a) + 0.012 : 0), z: from.z.value };
      const B = { x: to.x.value - (main ? (b === 3 ? 1.55 : 1.15) * k : 0), y: to.y.value + (main ? top(b) + 0.012 : 0), z: to.z.value };
      const load = main && feet.x > A.x && feet.x < B.x && p > WALK[0] ? (feet.x - A.x) / (B.x - A.x) : -1;
      this.tapes[i].hang(A, B, from.group.visible && to.group.visible ? smooth(clamp(stuck * 1.5 - i * 0.04)) * (main ? 1 : 1 - range(p, 0.915, 0.935)) : 0, load, 0.36);
    });
    const first = this.nodes[0];
    const foot = { x: first.x.value - (portrait ? 1.5 : 3.6), y: ground + 0.015, z: 0 };
    const door = { x: first.x.value - 1.15 * k, y: first.y.value + 0.612 * k, z: 0 };
    const load = p > WALK[0] && feet.x > foot.x && feet.x < door.x ? (feet.x - foot.x) / (door.x - foot.x) : -1;
    this.ramp.hang(foot, door, first.group.visible ? smooth(stuck) : 0, load, 0.36);
    const last = this.nodes[3];
    this.parcel.visible = last.group.visible;
    this.parcel.position.set(last.x.value + 0.86 * k, last.y.value + 0.6 * k, last.z.value + 0.05);
    this.parcel.rotation.z = last.group.rotation.z;

    /* The cord */
    const { cord } = this;
    if (dt > 0) {
      const end = cord[cord.length - 1];
      cord.forEach((bead, i) => {
        if (!i) return;
        const [vx, vy] = [(bead.x - bead.px) * 0.985, (bead.y - bead.py) * 0.985];
        bead.px = bead.x;
        bead.py = bead.y;
        bead.x += vx + (pointer.inside && Math.hypot(pointer.x - bead.x, pointer.y - bead.y) < 0.8 ? pointer.vx * 0.0012 : 0);
        bead.y += vy - 26 * dt * dt;
      });
      if (this.pulling) {
        end.x += clamp(pointer.x - end.x, -1, 1) * 0.5;
        end.y += clamp(pointer.y - end.y, -0.9, 0.9) * 0.5;
        if (pointer.y < 13.6 - (cord.length - 1) * 0.62 - 0.9) {
          this.pulling = false;
          delete this.root.dataset.holding;
          this.act("lights");
        }
      }
      for (let n = 0; n < 16; n++) for (let i = 0; i < cord.length - 1; i++) {
        const [a, b] = [cord[i], cord[i + 1]];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const far = Math.hypot(dx, dy) || 1;
        const move = (far - 0.62) / far / (i ? 2 : 1);
        if (i) { a.x += dx * move; a.y += dy * move; }
        b.x -= dx * move;
        b.y -= dy * move;
      }
    }
    cord.forEach((bead, i) => {
      const next = cord[i + 1];
      if (next) place(this.cordMesh, i, (bead.x + next.x) / 2, (bead.y + next.y) / 2, 1.9, Math.atan2(next.y - bead.y, next.x - bead.x) + Math.PI / 2, 1);
    });
    this.cordMesh.instanceMatrix.needsUpdate = true;
    const [tail, end] = cord.slice(-2);
    // Out of the way once it has done its job.
    const away = smooth(range(p, 0.925, 0.96)) * 13;
    this.cordMesh.position.y = away;
    this.handle.position.set(end.x, end.y - 0.2 + away, 1.9);
    this.handle.rotation.z = Math.atan2(end.y - tail.y, end.x - tail.x) + Math.PI / 2;
  }

  private glow = new THREE.PointLight("#9fb4ff", 0, 9, 1.6);
  private night = new THREE.Color("#070a1c");
  private dusk = new THREE.Color("#5d6aa6");
  private day = new THREE.Color("#dfe4f6");

  private shine(light: number, x: number, y: number, zoom: number, feet: { look: { x: number; y: number } }, dt: number) {
    const { torch, cone, robot, sun, W } = this;
    (this.scene.background as THREE.Color).copy(this.night).lerp(this.day, light);
    this.scene.environmentIntensity = mix(0.045, 0.8, light);
    this.wall.material.color.copy(this.dusk).lerp(this.day, light);
    this.sky.intensity = mix(0.3, 0.35, light);
    sun.intensity = 2.5 * light;
    sun.position.set(x - 7, y + 12, 16);
    sun.target.position.set(x, y, 0);
    const box = sun.shadow.camera;
    const reach = Math.max(W, H) * 0.62 * zoom + 2;
    if (Math.abs(box.right - reach) > 0.4) {
      Object.assign(box, { left: -reach, right: reach, top: reach * 0.9, bottom: -reach * 0.9, near: 1, far: 46 });
      box.updateProjectionMatrix();
    }
    const alive = robot.mood === "off" ? 0 : 1;
    const flicker = this.still ? 1 : 0.97 + Math.sin(this.time * 31) * 0.015 + (Math.sin(this.time * 2.3) > 0.985 ? -0.3 : 0);
    const power = alive * flicker * (1 - light);
    torch.intensity = 74 * power;
    this.glow.position.set(robot.group.position.x - 2.4, robot.group.position.y + 4.2, 5.4);
    this.glow.intensity = 26 * (1 - light);
    // Held a little in front of the shelves, so it lands on them at a slant.
    torch.position.set(robot.tip.x, robot.tip.y, robot.tip.z + 3.4);
    const gx = clamp(feet.look.x - robot.tip.x, -11, 11);
    const gy = clamp(feet.look.y - robot.tip.y, -7, this.portrait ? 2.2 : 7);
    torch.target.position.set(robot.tip.x + gx, robot.tip.y + gy, -1.4);
    const far = Math.hypot(gx, gy);
    const length = clamp(far * 1.05, 2.4, 11);
    cone.visible = power > 0.02;
    cone.material.uniforms.power.value = 0.62 * power;
    // Behind the robot, so the beam never hides its face.
    cone.position.copy(robot.tip).setZ(robot.tip.z - 1.5);
    cone.scale.set(length * 0.34, length, length * 0.34);
    cone.rotation.set(0, 0, Math.atan2(gy, gx) + Math.PI / 2);

    for (const lamp of this.lamps) {
      lamp.group.rotation.z = lamp.swing.to(0, dt) * 0.4;
      lamp.bulb.color.set("#2a3158").lerp(new THREE.Color("#fff6d8"), light);
    }
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    if (document.hidden) { this.last = 0; return; }
    if (this.still) {
      const view = `${scrollY} ${this.W} ${document.documentElement.scrollHeight} ${this.switched}`;
      if (view === this.drawn) return;
      this.drawn = view;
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
