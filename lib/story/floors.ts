import * as THREE from "three";
import { Agent, along, atlas, blockGeometry, clamp, color, discGeometry, fit, font, instances, lacquer, lathe, mix, place, prints, random, range, sign, smooth } from "./kit";
import { type Body, Spring, World } from "./physics";

export const H = 11;

export type Stage = {
  /** Visible width in world units, at a height of 11. */
  W: number;
  portrait: boolean;
  still: boolean;
  small: boolean;
  logos: { name: string; image: HTMLImageElement }[];
};

/** `px` and `py` are where it was a frame ago, so a quick flick touches everything on its way. */
export type Pointer = { x: number; y: number; px: number; py: number; vx: number; vy: number; inside: boolean };

function nearest(pointer: Pointer, x: number, y: number) {
  const dx = pointer.x - pointer.px;
  const dy = pointer.y - pointer.py;
  const long = dx * dx + dy * dy;
  const k = long ? clamp(((x - pointer.px) * dx + (y - pointer.py) * dy) / long) : 1;
  return Math.hypot(pointer.px + dx * k - x, pointer.py + dy * k - y);
}

/** Pushes along the whole path since the last frame. */
function sweep(world: World, pointer: Pointer, radius: number) {
  const steps = Math.min(6, 1 + Math.floor(Math.hypot(pointer.x - pointer.px, pointer.y - pointer.py) / radius));
  for (let i = 1; i <= steps; i++) world.push(mix(pointer.px, pointer.x, i / steps), mix(pointer.py, pointer.y, i / steps), pointer.vx, pointer.vy, radius, 0.5);
}
export type Spot = { x: number; y: number; z?: number; roll?: boolean; scale?: number; hidden?: boolean };

export abstract class Floor {
  group = new THREE.Group();
  world?: World;
  /** 0 in daylight, 1 when only the torch is left. */
  dark = 0;
  torch?: { x: number; y: number };
  /** Cuts off whatever is still above this floor's ceiling. Follows the floor as the page scrolls. */
  ceiling = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  protected s: Stage;
  constructor(stage: Stage) {
    this.s = stage;
  }
  /** Where the payment is on this floor, given how far the reader has scrolled through it. */
  abstract row(p: number): Spot;
  abstract update(dt: number, time: number, p: number, pointer: Pointer, row: { x: number; y: number; vx: number; vy: number }): void;
  grab?(x: number, y: number): boolean;
  drag?(x: number, y: number): void;
  release?(): void;
  act?(name: string): void;

  /** The floorboards, with a gap for the payment to fall through. */
  protected boards(tint: string, hole: number | null, gap = 1.6, slope = 0) {
    const { W } = this.s;
    // Matt, so it doesn't mirror the room.
    const material = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.85, envMapIntensity: 0.6 });
    const left = -W / 2 - 3;
    const right = W / 2 + 3;
    const spans = hole === null ? [[left, right]] : [[left, hole - gap / 2], [hole + gap / 2, right]];
    spans.forEach(([from, to], i) => {
      const w = to - from;
      const mesh = new THREE.Mesh(blockGeometry(w, 0.42, 4.6, 0.12), material);
      mesh.position.set((from + to) / 2, -H / 2 + 0.05 + (Math.abs(slope) * w) / 2, 0);
      mesh.rotation.z = spans.length > 1 ? (i ? slope : -slope) : 0;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.world?.box(mesh.position.x, mesh.position.y, w / 2, 0.21, mesh.rotation.z, "static");
    });
  }

  protected clip(...meshes: THREE.Mesh[]) {
    for (const mesh of meshes) Object.assign(mesh.material, { clippingPlanes: [this.ceiling], clipShadows: true });
  }

  protected walls(height = 40) {
    const { W } = this.s;
    for (const side of [-1, 1]) this.world!.box(side * (W / 2 + 0.6), height / 2 - H / 2, 0.6, height / 2, 0, "static").friction = 0.05;
  }
}

const top = -H / 2 + 0.26;

/* Street: a glass of chai, a payment speaker, bulbs on a wire. */

function chai() {
  const group = new THREE.Group();
  const h = 4.3;
  const segments = 120;
  const profile: [number, number][] = [];
  for (let i = 0; i <= 44; i++) {
    const t = i / 44;
    profile.push([1.02 + 0.5 * t + 0.05 * Math.sin(t * Math.PI), t * h]);
  }
  const shape = lathe(profile, segments);
  const position = shape.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const t = y / h;
    const rib = smooth(range(t, 0.05, 0.12)) * (1 - smooth(range(t, 0.6, 0.68)));
    const k = 1 - rib * 0.085 * (1 - Math.abs(Math.cos(Math.atan2(z, x) * 7)));
    position.setXYZ(i, x * k, y, z * k);
  }
  shape.computeVertexNormals();
  const skinGlass = new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 1, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5, depthWrite: false });
  // Glass is clear face-on and bright at the edges and wherever something shines in it.
  skinGlass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
      float shine = clamp((max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) - 0.95) * 0.9, 0.0, 1.0);
      diffuseColor.a = clamp(0.05 + edge * 0.7 + shine, 0.0, 0.92);
      #include <opaque_fragment>`);
  };
  const glass = new THREE.Mesh(shape, skinGlass);
  glass.renderOrder = 3;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.045, 14, 90), new THREE.MeshPhysicalMaterial({ color: "#fff", transparent: true, opacity: 0.62, roughness: 0.05, clearcoat: 1, envMapIntensity: 2 }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = h;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.98, 0.26, 60), new THREE.MeshPhysicalMaterial({ color: "#ffe9c9", transparent: true, opacity: 0.72, roughness: 0.05, clearcoat: 1, envMapIntensity: 2 }));
  base.position.y = 0.13;

  const level = 3.36;
  const tea = new THREE.Mesh(
    lathe([[0, 0.27], [0.93, 0.27], [0.97, 0.34], [1.02 + 0.5 * (level / h) - 0.04, level]], 72),
    new THREE.MeshPhysicalMaterial({ color: "#a4521a", roughness: 0.35, clearcoat: 0.5, emissive: "#8a3c0a", emissiveIntensity: 0.3 }),
  );
  tea.castShadow = true;
  const surface = new THREE.Group();
  surface.position.y = level;
  const radius = 1.02 + 0.5 * (level / h) - 0.03;
  const skin = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.06, 72), new THREE.MeshPhysicalMaterial({ color: "#b96a28", roughness: 0.3, clearcoat: 0.8 }));
  const froth = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.07, 0.075, 12, 72), new THREE.MeshStandardMaterial({ color: "#e9bd86", roughness: 0.8 }));
  froth.rotation.x = Math.PI / 2;
  froth.position.y = 0.04;
  surface.add(skin, froth);
  const seed = random(7);
  for (let i = 0; i < 16; i++) {
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.03 + seed() * 0.05, 10, 8), froth.material);
    const angle = seed() * 6.28;
    const r = (0.55 + seed() * 0.35) * radius;
    bubble.position.set(Math.cos(angle) * r, 0.05, Math.sin(angle) * r);
    bubble.scale.y = 0.5;
    surface.add(bubble);
  }
  group.add(tea, surface, base, glass, rim);
  return { group, surface, h };
}

export class Street extends Floor {
  private glass = chai();
  private tiltX = new Spring(0, 60, 0.16);
  private slosh = new Spring(0, 85, 0.1);
  private box = new THREE.Group();
  private boxHop = new Spring(0, 170, 0.22);
  private screen: ReturnType<typeof sign>;
  private steam: { sprite: THREE.Sprite; phase: number; drift: number }[] = [];
  private wire: { x: number; y: number; px: number; py: number }[] = [];
  private cord: THREE.InstancedMesh;
  private bulbs: THREE.InstancedMesh;
  private caps: THREE.InstancedMesh;
  private glassX: number;
  private table: number;
  private scale: number;
  private spot: { x: number; y: number };
  private paid = 0;
  private last: boolean;

  /** The same shop opens and closes the page. The last one keeps its payment on the counter. */
  constructor(stage: Stage, last: boolean, radius: number) {
    super(stage);
    this.last = last;
    const { W, portrait } = stage;
    this.table = portrait ? -3.75 : -2.75;
    this.scale = portrait ? 0.68 : 1;
    const from = portrait ? -W / 2 - 2 : W * 0.02;
    const to = W / 2 + 3;
    const slab = new THREE.Mesh(blockGeometry(to - from, 0.5, 4.4, 0.16), lacquer(color.red));
    slab.position.set((from + to) / 2, this.table - 0.25, 0);
    const front = new THREE.Mesh(blockGeometry(to - from - 0.5, 3.4, 3.4, 0.1), lacquer("#b32318"));
    front.position.set((from + to) / 2, this.table - 2.15, -0.2);
    slab.castShadow = slab.receiveShadow = front.receiveShadow = true;
    this.group.add(slab, front);

    this.glassX = portrait ? -W * 0.17 : W * 0.16;
    this.glass.group.scale.setScalar(this.scale);
    this.glass.group.position.set(this.glassX, this.table, 0.1);
    this.group.add(this.glass.group);

    // The speaker every shop has, the one that announces what you paid.
    const shell = new THREE.Mesh(blockGeometry(2.1, 1.7, 1.2, 0.3), lacquer(color.cobalt));
    const holes = instances(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#0b1550" }), 27);
    for (let i = 0; i < 27; i++) place(holes, i, -0.64 + (i % 9) * 0.16, -0.62 + Math.floor(i / 9) * 0.15, 0.6);
    this.screen = sign(1.62, 0.78, 512, (context, w, h) => this.display(context, w, h));
    this.screen.mesh.position.set(0, 0.3, 0.605);
    this.box.add(shell, holes, this.screen.mesh);
    this.box.traverse((child) => { child.castShadow = true; });
    const boxX = portrait ? W * 0.24 : W * 0.37;
    this.box.scale.setScalar(portrait ? 0.66 : 1);
    this.box.position.set(boxX, this.table + (portrait ? 0.56 : 0.85), -0.5);
    this.box.rotation.y = -0.22;
    this.group.add(this.box);
    this.spot = { x: portrait ? W * 0.07 : W * 0.265, y: this.table + radius };

    // Biscuits, because it's chai.
    const biscuits = instances(blockGeometry(1.05, 0.17, 0.72, 0.05), lacquer("#d9a05b", { clearcoat: 0.2, roughness: 0.75 }), 3);
    const bx = portrait ? -W * 0.42 : W * 0.055;
    [[0, 0.1, 0.06], [0.08, 0.28, -0.05], [-0.05, 0.46, 0.1]].forEach(([x, y, a], i) => place(biscuits, i, bx + x, this.table + y, 0.9, 0, portrait ? 0.7 : 1, 0, a * 4));
    this.group.add(biscuits);

    // Steam is the only soft thing here.
    const puff = document.createElement("canvas");
    puff.width = puff.height = 128;
    const context = puff.getContext("2d")!;
    const gradient = context.createRadialGradient(64, 64, 4, 64, 64, 62);
    gradient.addColorStop(0, "rgba(255,255,255,.9)");
    gradient.addColorStop(0.5, "rgba(255,255,255,.32)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    const map = new THREE.CanvasTexture(puff);
    for (let i = 0; i < 16; i++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
      sprite.renderOrder = 4;
      this.group.add(sprite);
      this.steam.push({ sprite, phase: i / 16, drift: 0 });
    }

    const n = portrait ? 13 : 19;
    const [x0, x1] = portrait ? [-W / 2 - 0.6, W / 2 + 0.6] : [W * 0.005, W / 2 + 0.8];
    for (let i = 0; i < n; i++) {
      const x = mix(x0, x1, i / (n - 1));
      const y = portrait ? 0.35 : mix(6.1, 4.5, i / (n - 1));
      this.wire.push({ x, y, px: x, py: y });
    }
    this.cord = instances(new THREE.CylinderGeometry(0.022, 0.022, 1, 6), new THREE.MeshStandardMaterial({ color: "#3b2408" }), n - 1);
    this.cord.receiveShadow = false;
    const lit = [color.red, color.green, color.milk, color.cobalt];
    const bulbs = Math.floor(n / 2);
    this.bulbs = instances(new THREE.SphereGeometry(0.17, 20, 16).scale(1, 1.25, 1), lacquer("#fff", { emissive: "#ffffff", emissiveIntensity: 0.08 }), bulbs, lit);
    this.caps = instances(new THREE.CylinderGeometry(0.075, 0.095, 0.16, 14), lacquer("#3b2408"), bulbs);
    // On a phone the opening words need this space.
    if (!portrait || last) this.group.add(this.cord, this.bulbs, this.caps);
    for (let i = 0; i < 240; i++) this.swing(1 / 60, null);
    // Somebody has only just put the glass down.
    this.slosh.velocity = 2.6;
    this.tiltX.velocity = 0.7;
  }

  private display(context: CanvasRenderingContext2D, w: number, h: number) {
    context.fillStyle = "#c9f5d2";
    context.beginPath();
    context.roundRect(0, 0, w, h, 34);
    context.fill();
    context.fillStyle = "#0c2a16";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = font(this.paid ? 104 : 80);
    context.fillText(this.paid ? "₹20" : "Chai ₹20", w / 2, h * (this.paid ? 0.4 : 0.5));
    if (this.paid) {
      context.font = font(46, 650);
      context.fillText("received", w / 2, h * 0.76);
    }
  }

  act(name: string) {
    if (name !== "pay") return;
    this.paid++;
    this.screen.paint((context, w, h) => this.display(context, w, h));
    this.boxHop.velocity += 9;
    this.tiltX.velocity += 1.1;
    this.slosh.velocity += 2.4;
  }

  get exit() {
    return this.spot.x;
  }

  row(p: number): Spot {
    if (this.last) return { ...this.spot, z: 0.9 };
    // One hop to the edge of the counter, then over it.
    const hop = range(p, 0.2, 0.6);
    const fall = range(p, 0.6, 1);
    return { x: this.spot.x, y: this.spot.y + Math.sin(hop * Math.PI) * 1.5 - fall * fall * (this.spot.y + 4.9), z: mix(0.9, 2.9, hop) };
  }

  private swing(dt: number, pointer: Pointer | null) {
    const points = this.wire;
    const last = points.length - 1;
    const rest = (Math.hypot(points[last].x - points[0].x, points[last].y - points[0].y) / last) * 1.018;
    points.forEach((point, i) => {
      if (i === 0 || i === last) return;
      let vx = (point.x - point.px) * 0.992;
      let vy = (point.y - point.py) * 0.992;
      if (pointer?.inside) {
        const d = Math.hypot(point.x - pointer.x, point.y - pointer.y);
        if (d < 1.3) {
          vx += pointer.vx * 0.0024 * (1.3 - d);
          vy += pointer.vy * 0.0024 * (1.3 - d);
        }
      }
      point.px = point.x;
      point.py = point.y;
      point.x += vx;
      point.y += vy - 14 * dt * dt;
    });
    for (let k = 0; k < 14; k++) for (let i = 0; i < last; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const move = (d - rest) / d / (i === 0 || i + 1 === last ? 1 : 2);
      if (i > 0) { a.x += dx * move; a.y += dy * move; }
      if (i + 1 < last) { b.x -= dx * move; b.y -= dy * move; }
    }
  }

  update(dt: number, time: number, p: number, pointer: Pointer) {
    const reach = 1.6 * this.scale + 0.5;
    const near = pointer.inside && Math.abs(pointer.x - this.glassX) < reach && pointer.y > this.table && pointer.y < this.table + 4.6 * this.scale;
    if (near) {
      this.tiltX.velocity -= pointer.vx * dt * 0.32;
      this.slosh.velocity += pointer.vx * dt * 0.8;
    }
    const lean = clamp(this.tiltX.to(0, dt), -0.2, 0.2);
    this.glass.group.rotation.z = lean;
    this.glass.group.position.x = this.glassX + Math.sin(-lean) * 0.2;
    this.glass.surface.rotation.z = clamp(this.slosh.to(-lean * 1.4, dt), -0.24, 0.24) - lean;
    this.glass.surface.rotation.x = Math.sin(time * 1.3) * 0.006;

    const hop = this.boxHop.to(0, dt);
    this.box.position.y = this.table + (this.s.portrait ? 0.56 : 0.85) + Math.max(0, hop) * 0.5;
    this.box.rotation.z = hop * 0.12;

    for (const puff of this.steam) {
      const t = (puff.phase + time * 0.085) % 1;
      const y = this.table + 3.5 * this.scale + t * 3.6 * this.scale;
      if (pointer.inside && Math.hypot(pointer.x - this.glassX - puff.drift, pointer.y - y) < 1.4) puff.drift += pointer.vx * dt * 0.25;
      puff.drift *= 1 - dt * 0.7;
      puff.sprite.position.set(this.glassX + (Math.sin(t * 5.5 + time * 0.5 + (puff.phase * 48 % 2 < 1 ? 0 : 2.4)) * 0.5 * (0.2 + t) + (puff.phase * 48 % 2 < 1 ? -0.4 : 0.35)) * this.scale + puff.drift, y, 0.2);
      puff.sprite.scale.set((0.5 + t * 0.9) * this.scale, (0.9 + t * 1.7) * this.scale, 1);
      puff.sprite.material.opacity = Math.sin(t * Math.PI) * 0.26;
      puff.sprite.material.rotation = puff.phase * 6 + t;
    }

    if (dt > 0) this.swing(Math.min(dt, 1 / 50), pointer);
    let bulb = 0;
    this.wire.forEach((point, i) => {
      const next = this.wire[i + 1];
      if (next) {
        const angle = Math.atan2(next.y - point.y, next.x - point.x);
        place(this.cord, i, (point.x + next.x) / 2, (point.y + next.y) / 2, -0.8, angle + Math.PI / 2, Math.hypot(next.x - point.x, next.y - point.y));
      }
      if (i % 2 && bulb < this.bulbs.count) {
        const lag = clamp((point.x - point.px) * 5, -0.5, 0.5);
        place(this.caps, bulb, point.x, point.y - 0.09, -0.8, lag);
        place(this.bulbs, bulb, point.x - Math.sin(-lag) * 0.32, point.y - 0.36, -0.8, lag);
        bulb++;
      }
    });
    for (const mesh of [this.cord, this.bulbs, this.caps]) mesh.instanceMatrix.needsUpdate = true;
  }
}

/* Everyone: the size of a disc follows the amount on it. */

const payments: [label: string, amount: number][] = [
  ["auto", 85], ["recharge", 239], ["vada pav", 15], ["rent", 18000], ["petrol", 500], ["dosa", 60], ["tomatoes", 40], ["cricket bat", 900],
  ["goa trip, my share", 3420], ["biryani", 280], ["coconut", 50], ["school fees", 12500], ["haircut", 120], ["flowers", 30], ["gas", 1100], ["ticket", 210],
  ["onions", 35], ["medicine", 164], ["dad", 5000], ["samosa", 20], ["parking", 40], ["internet", 799], ["mangoes", 350], ["chai", 10],
];

abstract class Discs extends Floor {
  protected bodies: Body[] = [];
  protected mesh!: THREE.InstancedMesh;
  protected face!: THREE.InstancedMesh;
  protected finger = true;
  protected depth: number[] = [];
  /** How far the print sits in front of the middle, for a disc of radius 1. */
  protected front = 0.186;

  protected draw() {
    this.bodies.forEach((body, i) => {
      place(this.mesh, i, body.x, body.enabled ? body.y : 99, this.depth[i] ?? 0, body.a, body.r);
      place(this.face, i, body.x, body.enabled ? body.y : 99, (this.depth[i] ?? 0) + body.r * this.front, body.a, body.r);
    });
    this.mesh.instanceMatrix.needsUpdate = this.face.instanceMatrix.needsUpdate = true;
  }

  grab(x: number, y: number) {
    const body = this.world!.at(x, y);
    if (!body) return false;
    this.world!.hold(body, x, y);
    return true;
  }
  drag(x: number, y: number) {
    this.world!.drag(x, y);
  }
  release() {
    this.world!.release();
  }

  protected touch(pointer: Pointer, radius = 0.9) {
    if (pointer.inside && !this.world!.holding && Math.hypot(pointer.vx, pointer.vy) > 0.6) sweep(this.world!, pointer, radius);
  }
}

export class Everyone extends Discs {
  private hole: number;
  private entry: number;
  private self: Body;
  private seed = random(41);

  constructor(stage: Stage, entry: number, hole: number, radius: number) {
    super(stage);
    this.entry = entry;
    this.hole = hole;
    this.world = new World();
    this.boards("#074a35", hole, stage.portrait ? 1.9 : 3, stage.portrait ? 0.12 : 0.1);
    this.walls();
    const count = stage.portrait ? 26 : stage.small ? 34 : 46;
    const cells: number[] = [];
    const scale = stage.portrait ? 0.7 : 1;
    for (let i = 0; i < count; i++) {
      const kind = i % payments.length;
      const r = clamp(0.3 + Math.pow(payments[kind][1], 0.3) * 0.058, 0.36, 0.98) * scale;
      const body = this.world.circle(this.shower(), 6 + i * 0.55, r);
      body.bounce = 0.28;
      body.friction = 0.16;
      body.w = (this.seed() - 0.5) * 4;
      this.bodies.push(body);
      this.depth.push((this.seed() - 0.5) * 0.2);
      cells.push(kind);
    }
    const tints = [color.marigold, color.milk, color.red, "#7fd6ff", "#ffd977", "#f7a8c4", color.cobalt];
    this.mesh = instances(discGeometry(), lacquer("#ffffff"), count, bodyTints(cells, tints));
    const sheet = atlas(payments.length, [256, 256], (context, i, w) => {
      const [label, amount] = payments[i];
      context.fillStyle = [color.red, color.cobalt].includes(tints[(i * 5) % tints.length]) ? "#fff" : "#1b1206";
      context.textAlign = "center";
      context.textBaseline = "middle";
      const text = `₹${amount.toLocaleString("en-IN")}`;
      context.font = font(72);
      fit(context, text, w / 2, w * 0.44, w * 0.72);
      context.font = font(33, 600);
      fit(context, label, w / 2, w * 0.66, w * 0.66);
    });
    this.face = prints(sheet, cells, [2, 2]);
    this.clip(this.mesh, this.face);
    this.group.add(this.mesh, this.face);
    this.self = this.world.circle(entry, 9, radius, "kinematic");
    if (stage.still) for (let i = 0; i < 420; i++) this.world.step(1 / 60);
  }

  /** Falls on the right, clear of the words. The pile spreads by itself. */
  private shower() {
    const { W, portrait } = this.s;
    return portrait ? (this.seed() - 0.5) * (W - 1.4) : mix(-W * 0.06, W / 2 - 1.2, this.seed());
  }

  row(p: number): Spot {
    const { portrait } = this.s;
    const mid = portrait ? 0.4 : mix(this.entry, this.hole, 0.35);
    const spot = along([[this.entry, 5.2], [this.entry, 1.6], [mid, -0.6], [this.hole + 0.5, -2.6], [this.hole, -5]], smooth(p));
    return { ...spot, z: 0.55, roll: true };
  }

  update(dt: number, _time: number, _p: number, pointer: Pointer, row: { x: number; y: number; vx: number; vy: number }) {
    Object.assign(this.self, { x: row.x, y: row.y, vx: clamp(row.vx, -9, 9), vy: clamp(row.vy, -9, 9) });
    this.touch(pointer);
    if (dt > 0) this.world!.step(dt);
    for (const body of this.bodies) if (body.y < -H / 2 - 1.6 && body !== this.world!.holding) {
      body.x = this.shower();
      body.y = H / 2 + 1.4 + this.seed() * 5;
      body.vx = body.vy = 0;
      body.wake();
    }
    this.draw();
  }
}

const bodyTints = (cells: number[], tints: string[]) => cells.map((cell) => tints[(cell * 5) % tints.length]);

/* Pipeline: a marble run with four conveyor belts. */

const BELT = 3.2;
const RIDGE = 0.62;

export class Pipeline extends Discs {
  private ramps: { mesh: THREE.Group; body: Body; y: number; a: number; w: number; ridges: THREE.InstancedMesh; sag: Spring }[] = [];
  private path: [number, number][] = [];
  private seed = random(99);
  private columns: Body[] = [];
  private columnMesh: THREE.InstancedMesh;
  private columnFace: THREE.InstancedMesh;
  private left: number;
  private clock = 0;

  constructor(stage: Stage, entry: number, exit: number, radius: number) {
    super(stage);
    const { W, portrait } = stage;
    this.world = new World();
    this.world.gravity = -20;
    this.world.sleeps = false;
    const left = (this.left = portrait ? -W / 2 + 0.25 : entry - 1);
    const right = W / 2 - (portrait ? 0.25 : 0.9);
    this.boards("#17278a", exit, 1.7);
    this.world.box(left - 0.4, 0, 0.4, 14, 0, "static").friction = 0;
    this.world.box(right + 0.4, 0, 0.4, 14, 0, "static").friction = 0;
    const names = ["Debezium", "Kafka", "Spark", "Hive"];
    const tints = [color.marigold, color.red, color.green, color.milk];
    const ceiling = portrait ? 0.42 : 3.05;
    const step = portrait ? 1.38 : 2.02;
    const mouth = portrait ? 1.25 : 2;
    const tilt = portrait ? 0.14 : 0.11;
    names.forEach((name, i) => {
      const down = i % 2 ? -1 : 1;
      const from = down > 0 ? left : left + mouth;
      const to = down > 0 ? right - mouth : right;
      const w = to - from;
      const y = ceiling - i * step;
      const a = -down * tilt;
      const mesh = new THREE.Group();
      const plank = new THREE.Mesh(blockGeometry(w, 0.36, 1.5, 0.14), lacquer(tints[i]));
      plank.castShadow = plank.receiveShadow = true;
      const text = sign(2.6, 0.32, 512, (context, tw, th) => {
        context.fillStyle = i === 1 || i === 2 ? "#fff" : "#1b1206";
        context.font = font(50, 750);
        context.textBaseline = "middle";
        context.textAlign = down > 0 ? "left" : "right";
        context.fillText(name, down > 0 ? 8 : tw - 8, th * 0.54);
      });
      text.mesh.position.set(down > 0 ? -w / 2 + 1.6 : w / 2 - 1.6, 0, 0.756);
      mesh.add(plank, text.mesh);
      mesh.position.set((from + to) / 2, y, 0);
      mesh.rotation.z = a;
      this.group.add(mesh);
      const body = this.world!.box(mesh.position.x, y, w / 2, 0.18, a, "static");
      body.friction = 2;
      body.belt = down * BELT;
      const ridges = instances(blockGeometry(0.09, 0.05, 1.42, 0.02), lacquer(["#d99400", "#b3261b", "#07523a", "#d8cdb6"][i]), Math.floor((w - 0.3) / RIDGE));
      mesh.add(ridges);
      this.ramps.push({ mesh, body, y, a, w, ridges, sag: new Spring(0, 150, 0.16) });
      const lift = 0.18 + radius + 0.02;
      const half = (w / 2) * Math.sin(tilt);
      this.path.push([down > 0 ? from + radius : to - radius, y + half + lift], [down > 0 ? to : from, y - half + lift]);
      if (i < 3) this.path.push([down > 0 ? right - mouth / 2 + 0.1 : left + mouth / 2 - 0.1, y - half - 0.35]);
    });
    this.path.unshift([entry, 5.4]);
    this.path.push([exit, -3.9], [exit, -5]);

    // One peg for every database this really reads from.
    const pegs = instances(new THREE.SphereGeometry(portrait ? 0.045 : 0.075, 12, 10), lacquer(color.milk), 150);
    const across = portrait ? 25 : 30;
    const pitch = (right - left - 0.6) / (across - 1);
    for (let i = 0; i < 150; i++) place(pegs, i, left + 0.3 + (i % across) * pitch, (portrait ? 2.5 : 4.15) + Math.floor(i / across) * (portrait ? 0.17 : 0.25), -1.1, 0);
    if (!portrait) this.group.add(pegs);

    const count = portrait ? 17 : 30;
    const r = portrait ? 0.19 : 0.25;
    for (let i = 0; i < count; i++) {
      const body = this.world.circle(left + 1 + this.seed() * 1.5, 7 + i * 1.7, r);
      // Slippery against each other, or touching discs lock like gears. The belts have the grip.
      body.friction = 0.05;
      body.bounce = 0.2;
      this.bodies.push(body);
      this.depth.push((this.seed() - 0.5) * 0.7);
    }
    this.front = 0.31;
    const kinds = ["C", "U", "U", "D"];
    const cells = this.bodies.map((_, i) => i % 4);
    this.mesh = instances(discGeometry(0.7, 26), lacquer("#fff"), count, cells.map((cell) => [color.mint, color.milk, "#ffe08a", "#f7a8c4"][cell]));
    this.face = prints(atlas(4, [128, 128], (context, i, w) => {
      context.fillStyle = "#1b1206";
      context.font = font(78);
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(kinds[i], w / 2, w * 0.54);
    }), cells, [2, 2]);
    this.clip(this.mesh, this.face);
    this.group.add(this.mesh, this.face);

    const extra = 7;
    const size = portrait ? 0.22 : 0.3;
    for (let i = 0; i < extra; i++) {
      const body = this.world.box(-99, 60 + i * 3, size * 1.5, size * 0.72, 0, "dynamic", 0.8);
      body.friction = 0.1;
      body.enabled = false;
      this.columns.push(body);
    }
    this.columnMesh = instances(blockGeometry(size * 3, size * 1.44, 0.7, 0.09), lacquer("#ffffff"), extra, [color.marigold]);
    this.columnFace = prints(atlas(1, [512, 256], (context, _i, w, h) => {
      context.fillStyle = "#1b1206";
      context.font = font(92, 500, true);
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText("new_col", w / 2, h / 2);
    }), Array(extra).fill(0), [size * 2.6, size * 1.3]);
    this.clip(this.columnMesh, this.columnFace);
    this.group.add(this.columnMesh, this.columnFace);
    for (let i = 0; i < (stage.still ? 900 : 400); i++) this.advance(1 / 60);
  }

  act(name: string) {
    if (name !== "alter") return;
    this.columns.forEach((body, i) => {
      Object.assign(body, { x: this.left + 1.2 + (i % 2) * 0.8, y: 6 + i * 0.9, vx: 1, vy: 0, w: 1 - this.seed() * 2, a: this.seed(), enabled: true });
      body.wake();
    });
    this.ramps.forEach((ramp, i) => setTimeout(() => { ramp.sag.velocity -= 3.4; }, 550 + i * 650));
  }

  row(p: number): Spot {
    return { ...along(this.path, p), z: 1.05, roll: true };
  }

  private advance(dt: number) {
    this.world!.step(dt);
    this.clock += dt;
    for (const body of this.bodies) if (body.y < -H / 2 - 0.8 && body !== this.world!.holding) {
      Object.assign(body, { x: this.left + 0.7 + this.seed() * 1.6, y: H / 2 + 0.6 + this.seed() * 9, vx: 0, vy: 0 });
      body.wake();
    }
    for (const body of this.columns) if (body.enabled && body.y < -H / 2 - 0.8) body.enabled = false;
    // Anything wedged gets a knuckle on the side of the box.
    for (const body of [...this.bodies, ...this.columns]) if (body.enabled && body.still > 1) {
      body.vy += 4 + this.seed() * 3;
      body.vx += (this.seed() - 0.5) * 6;
      body.still = 0;
    }
  }

  // The payment rides in front of the others here. As an obstacle it would dam the whole run.
  update(dt: number, _time: number, _p: number, pointer: Pointer) {
    this.touch(pointer, 0.7);
    if (dt > 0) this.advance(dt);
    for (const ramp of this.ramps) {
      const sag = ramp.sag.to(0, dt);
      ramp.mesh.position.y = ramp.body.y = ramp.y + sag * 0.5;
      ramp.mesh.rotation.z = ramp.body.a = ramp.a * (1 - sag * 1.2);
      const { count } = ramp.ridges;
      for (let i = 0; i < count; i++) {
        const x = ((((i * RIDGE + this.clock * ramp.body.belt) % (count * RIDGE)) + count * RIDGE) % (count * RIDGE)) - (count * RIDGE) / 2;
        place(ramp.ridges, i, x, 0.19, 0, 0);
      }
      ramp.ridges.instanceMatrix.needsUpdate = true;
    }
    this.draw();
    this.columns.forEach((body, i) => {
      place(this.columnMesh, i, body.x, body.enabled ? body.y : 99, 0.1, body.a);
      place(this.columnFace, i, body.x, body.enabled ? body.y : 99, 0.46, body.a);
    });
    this.columnMesh.instanceMatrix.needsUpdate = this.columnFace.instanceMatrix.needsUpdate = true;
  }
}

/* Jobs: two hundred dolls that can't stay down. */

type Doll = { x: number; y: number; z: number; size: number; lean: number; nod: number; vl: number; vn: number; down: number };

export class Jobs extends Floor {
  private dolls: Doll[] = [];
  private parts: { mesh: THREE.InstancedMesh; tints: string[] }[] = [];
  private lamps: THREE.InstancedMesh;
  private entry: number;
  private exit: number;
  private front: number;
  fallen = 0;
  onFall?: (total: number) => void;

  constructor(stage: Stage, entry: number, exit: number, radius: number) {
    super(stage);
    this.entry = entry;
    this.exit = exit;
    const { W, portrait } = stage;
    this.boards("#7db9d8", exit, 1.7);
    const count = portrait ? 96 : 200;
    const perRow = portrait ? 12 : 25;
    const rows = count / perRow;
    const size = portrait ? 0.36 : 0.62;
    const rise = portrait ? 0.5 : 0.66;
    const base = portrait ? top + 1.35 : top + 1.5;
    this.front = top + radius;
    for (let r = 0; r < rows; r++) {
      const y = base + r * rise;
      const z = 0.5 - r * 0.5;
      const bench = new THREE.Mesh(blockGeometry(W + 4, rise + 0.06, 0.62, 0.06), lacquer(r % 2 ? "#d9ebf4" : "#c6deea"));
      bench.position.set(0, y - rise / 2 - 0.02, z);
      bench.receiveShadow = true;
      this.group.add(bench);
      for (let c = 0; c < perRow; c++) {
        const pitch = (W - (portrait ? 0.3 : 1)) / perRow;
        this.dolls.push({ x: (c - (perRow - 1) / 2) * pitch + (r % 2 ? pitch / 2 - pitch / 4 : -pitch / 4), y, z, size, lean: 0, nod: 0, vl: 0, vn: 0, down: 0 });
      }
    }
    const body = lathe([[0, 0], [0.3, 0.02], [0.5, 0.16], [0.56, 0.36], [0.5, 0.6], [0.34, 0.78], [0.27, 0.86]], 28);
    const band = lathe([[0.553, 0.3], [0.585, 0.33], [0.585, 0.43], [0.548, 0.47]], 28);
    const head = new THREE.SphereGeometry(0.33, 24, 18).translate(0, 1.08, 0);
    const cap = new THREE.SphereGeometry(0.345, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.42).translate(0, 1.09, 0);
    const eyes = mergeEyes();
    const coats = [color.red, color.cobalt, color.green, color.marigold, "#f36f9b"];
    const caps = [color.marigold, color.red, color.milk, color.green, color.cobalt];
    for (const [geometry, tints, material] of [
      [body, coats, lacquer("#fff")], [band, caps, lacquer("#fff")], [head, [color.wood, "#e0ab6c", "#a86c36"], lacquer("#fff")], [cap, caps, lacquer("#fff")], [eyes, ["#1b1206"], new THREE.MeshStandardMaterial({ color: "#1b1206" })],
    ] as [THREE.BufferGeometry, string[], THREE.Material][]) {
      const mesh = instances(geometry, material, count, geometry === eyes ? undefined : this.dolls.map((_, i) => tints[(i * 7 + Math.floor(i / 5)) % tints.length]));
      this.parts.push({ mesh, tints });
      this.group.add(mesh);
    }
    this.lamps = instances(new THREE.SphereGeometry(0.07, 12, 10).translate(0, 1.47, 0), new THREE.MeshBasicMaterial(), count, ["#27a35a"]);
    this.lamps.castShadow = false;
    this.group.add(this.lamps);
  }

  /** Knocks a doll; hard enough and it goes down and takes a neighbour with it. */
  private hit(i: number, dx: number, dz: number) {
    const doll = this.dolls[i];
    if (doll.down > 0) return;
    doll.vl += dx;
    doll.vn += dz;
  }

  act(name: string) {
    if (name !== "topple") return;
    const middle = Math.floor(this.dolls.length / 2);
    for (let i = 0; i < 9; i++) this.hit((middle + i * 23) % this.dolls.length, i % 2 ? 13 : -13, 3);
  }

  grab(x: number, y: number) {
    this.dolls.forEach((doll, i) => {
      const d = Math.hypot(doll.x - x, doll.y + doll.size * 0.6 - y);
      if (d < 1.1) this.hit(i, Math.sign(doll.x - x || 1) * 15 * (1.2 - d), 4);
    });
    return false;
  }

  row(p: number): Spot {
    const spot = along([[this.entry, 5.2], [this.entry, this.front], [this.exit, this.front], [this.exit, -5]], smooth(p));
    return { ...spot, z: 1.75, roll: true };
  }

  update(dt: number, _time: number, _p: number, pointer: Pointer) {
    const { dolls } = this;
    if (pointer.inside && dt > 0) {
      const speed = Math.hypot(pointer.vx, pointer.vy);
      const force = Math.max(dt * 16, Math.min(1, Math.hypot(pointer.x - pointer.px, pointer.y - pointer.py) / 2));
      if (speed > 1.2) dolls.forEach((doll, i) => {
        const d = nearest(pointer, doll.x, doll.y + doll.size * 0.7);
        if (d < 0.75) this.hit(i, clamp(pointer.vx, -16, 16) * force * (0.9 - d), -pointer.vy * dt * 3);
      });
    }
    const tint = new THREE.Color();
    let changed = false;
    dolls.forEach((doll, i) => {
      if (dt > 0) {
        if (doll.down > 0) {
          // Flat on its back until the next poll.
          doll.down -= dt;
          const side = Math.sign(doll.lean) || 1;
          doll.vl += ((side * 1.42 - doll.lean) * 90 - doll.vl * 12) * dt;
          if (doll.down <= 0) {
            doll.vl = -side * 9;
            this.lamps.setColorAt(i, tint.set("#27a35a"));
            changed = true;
          }
        } else {
          doll.vl += (-doll.lean * 62 - doll.vl * 2.6) * dt;
          doll.vn += (-doll.nod * 62 - doll.vn * 2.6) * dt;
          if (Math.abs(doll.lean) > 1.02) {
            doll.down = 1.5 + (i % 7) * 0.12;
            this.fallen++;
            this.lamps.setColorAt(i, tint.set("#e4392b"));
            changed = true;
            const next = i + Math.sign(doll.lean);
            if (dolls[next] && dolls[next].y === doll.y) this.hit(next, Math.sign(doll.lean) * 5.5, 0);
          }
        }
        doll.lean = clamp(doll.lean + doll.vl * dt, -1.5, 1.5);
        doll.nod = clamp(doll.nod + doll.vn * dt, -0.5, 0.5);
      }
      const roll = -doll.lean * 0.3 * doll.size;
      for (const { mesh } of this.parts) place(mesh, i, doll.x - roll, doll.y, doll.z, -doll.lean, doll.size, doll.nod);
      place(this.lamps, i, doll.x - roll, doll.y, doll.z, -doll.lean, doll.size, doll.nod);
    });
    for (const { mesh } of this.parts) mesh.instanceMatrix.needsUpdate = true;
    this.lamps.instanceMatrix.needsUpdate = true;
    if (changed) {
      if (this.lamps.instanceColor) this.lamps.instanceColor.needsUpdate = true;
      this.onFall?.(this.fallen);
    }
  }
}

function mergeEyes() {
  const parts = [-1, 1].map((side) => new THREE.SphereGeometry(0.045, 10, 8).translate(side * 0.12, 1.05, 0.305));
  const merged = new THREE.BufferGeometry();
  for (const name of ["position", "normal"]) {
    const arrays = parts.map((part) => part.attributes[name].array as Float32Array);
    const all = new Float32Array(arrays[0].length * 2);
    all.set(arrays[0]);
    all.set(arrays[1], arrays[0].length);
    merged.setAttribute(name, new THREE.BufferAttribute(all, 3));
  }
  const index = Array.from(parts[0].index!.array);
  merged.setIndex([...index, ...index.map((i) => i + parts[0].attributes.position.count)]);
  return merged;
}

/* Warehouse: a heap of tables in the dark. */

const tableNames = [
  "payments", "payments_v2", "payments_final", "tmp_final_v2", "txn_fct", "txn_fct_old", "mrch_mstr", "rfnd_log_new", "refunds_old_bkp", "cust_dim", "cust_dim_2", "do_not_use",
  "test_123", "stlmt_btch", "daily_agg", "daily_agg_new", "events_raw", "events_raw2", "ask_ravi", "kyc_status", "offers", "offers_tmp", "wallet_ldgr", "bank_codes",
  "city_map", "audit_log", "copy_of_copy", "monthly_rpt", "device_info", "app_version", "upi_handle", "fraud_flag", "tickets", "sms_log", "tmp_tmp", "final_final",
];

function namesAtlas() {
  return atlas(tableNames.length, [512, 160], (context, i, w, h) => {
    context.fillStyle = "#1b1206";
    context.font = font(74, 500, true);
    context.textAlign = "center";
    context.textBaseline = "middle";
    fit(context, tableNames[i], w / 2, h * 0.54, w * 0.86);
  });
}

const blockTints = [color.marigold, "#ff8d6b", "#8fd3b6", color.milk, "#8fb0ff", "#f7a8c4", "#ffd977"];

export class Warehouse extends Floor {
  private lanes: { world: World; z: number; bodies: Body[]; blocks: THREE.InstancedMesh; faces: THREE.InstancedMesh }[] = [];
  private agent = new Agent();
  private wrong: { group: THREE.Group; lift: Spring };
  private entry: number;
  private exit: number;
  private wait = 0.6;
  private seen = false;
  private held: World | null = null;
  private beam = { x: 0, y: 0 };

  constructor(stage: Stage, entry: number, exit: number) {
    super(stage);
    this.entry = entry;
    this.exit = exit;
    this.dark = 1;
    const { W, portrait, small } = stage;
    this.boards("#20242e", null);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(W + 8, H), new THREE.MeshStandardMaterial({ color: "#2a3140", roughness: 0.95 }));
    wall.position.z = -2.4;
    wall.receiveShadow = true;
    this.group.add(wall);
    const sheet = namesAtlas();
    const seed = random(1234);
    const [w, h, d] = portrait ? [1.35, 0.46, 0.66] : [2.0, 0.6, 0.92];
    const geometry = blockGeometry(w, h, d, 0.1);
    const each = portrait ? 26 : small ? 44 : 58;
    [-1.05, 0, 1.05].forEach((z, lane) => {
      const world = new World();
      world.box(0, -H / 2 + 0.05, W, 0.21, 0, "static");
      for (const side of [-1, 1]) world.box(side * (W / 2 + 0.9), 10, 0.6, 20, 0, "static").friction = 0.05;
      const bodies: Body[] = [];
      const cells: number[] = [];
      for (let i = 0; i < each; i++) {
        const body = world.box((seed() - 0.5) * (W - 2), 1 + i * 0.62, w / 2, h / 2, (seed() - 0.5) * 2.4);
        body.friction = 0.55;
        bodies.push(body);
        cells.push(Math.floor(seed() * tableNames.length));
      }
      const blocks = instances(geometry, lacquer("#fff"), each, cells.map((cell, i) => blockTints[(cell + i + lane) % blockTints.length]));
      const faces = prints(sheet, cells, [w * 0.94, w * 0.94 * (160 / 512)]);
      this.group.add(blocks, faces);
      this.lanes.push({ world, z: z * (portrait ? 0.7 : 1), bodies, blocks, faces });
      // A warehouse is never found empty, so most of the heap is already down.
      for (let k = 0; k < (stage.still ? 900 : 330); k++) world.step(1 / 60);
    });
    this.agent.group.visible = false;
    this.group.add(this.agent.group);
    const wrong = new THREE.Group();
    const block = new THREE.Mesh(geometry, lacquer("#ff8d6b"));
    block.castShadow = true;
    const text = sign(w * 0.94, w * 0.94 * (160 / 512), 512, (context, tw, th) => {
      context.fillStyle = "#1b1206";
      context.font = font(74, 500, true);
      context.textAlign = "center";
      context.textBaseline = "middle";
      fit(context, "refunds_old_bkp", tw / 2, th * 0.54, tw * 0.88);
    });
    text.mesh.position.z = d / 2 + 0.005;
    wrong.add(block, text.mesh);
    wrong.visible = false;
    this.group.add(wrong);
    this.wrong = { group: wrong, lift: new Spring(0, 70, 0.4) };
    this.torch = { x: W * 0.18, y: -2 };
  }

  /** The top of the front of the heap at some x. */
  private surface(x: number, lane = 2) {
    let y = top;
    for (const body of this.lanes[lane].bodies) {
      const c = Math.abs(Math.cos(body.a));
      const s = Math.abs(Math.sin(body.a));
      const half = body.hw * c + body.hh * s;
      if (Math.abs(body.x - x) < half * 0.8) y = Math.max(y, body.y + body.hw * s * 0.6 + body.hh * c);
    }
    return y;
  }

  grab(x: number, y: number) {
    for (const lane of [...this.lanes].reverse()) {
      const body = lane.world.at(x, y);
      if (body) {
        lane.world.hold(body, x, y);
        this.held = lane.world;
        return true;
      }
    }
    return false;
  }
  drag(x: number, y: number) {
    this.held?.drag(x, y);
  }
  release() {
    this.held?.release();
    this.held = null;
  }

  row(p: number): Spot {
    const { portrait } = this.s;
    const deep = portrait ? -4.2 : -3.9;
    const middle = portrait ? 0 : mix(this.entry, this.exit, 0.4);
    const spot = p < 0.5
      ? along([[this.entry, 5.2], [this.entry, -1.6], [middle, deep]], smooth(range(p, 0, 0.26)))
      : along([[middle, deep], [this.exit, deep], [this.exit, -5.4]], range(p, 0.9, 1));
    // In front while it falls, then lost behind everything else.
    return { ...spot, z: p < 0.1 ? 1.4 : p > 0.92 ? 2.9 : -0.55, roll: true, scale: p > 0.16 && p < 0.92 ? 0.8 : 1 };
  }

  update(dt: number, time: number, p: number, pointer: Pointer) {
    const { W, portrait } = this.s;
    this.lanes.forEach((lane) => {
      if (pointer.inside && !this.held && Math.hypot(pointer.vx, pointer.vy) > 0.8) sweep(lane.world, pointer, 1);
      if (dt > 0) lane.world.step(dt);
      lane.bodies.forEach((body, k) => {
        place(lane.blocks, k, body.x, body.y, lane.z, body.a);
        place(lane.faces, k, body.x, body.y, lane.z + (portrait ? 0.334 : 0.465), body.a);
      });
      lane.blocks.instanceMatrix.needsUpdate = lane.faces.instanceMatrix.needsUpdate = true;
    });

    const out = p > 0.4;
    if (out && !this.seen) {
      const x = portrait ? 0.6 : W * 0.2;
      this.agent.set(x, 7, 1.7);
      this.agent.go(x, this.surface(x), 1.7, 0.1, 0.7);
    }
    this.seen = out;
    this.agent.group.visible = out;
    this.wrong.group.visible = out && p > 0.5;
    if (out) {
      this.wait -= dt;
      if (this.wait < 0 && !this.agent.busy && !this.held) {
        const next = clamp(this.agent.at.x + (Math.random() - 0.5) * 4.4, portrait ? -W / 2 + 1.2 : W * 0.02, portrait ? W / 2 - 1.2 : W / 2 - 2.8);
        this.agent.go(next, this.surface(next), 1.7);
        this.wait = 1.4 + Math.random() * 1.4;
      }
      if (!this.agent.busy) this.agent.ride(this.agent.at.x, mix(this.agent.at.y, this.surface(this.agent.at.x), Math.min(1, dt * 12)), 1.7);
      this.agent.update(dt, pointer.inside ? pointer : { x: 0, y: 6 });
      if (portrait) this.agent.group.scale.multiplyScalar(0.74);
      const lift = this.wrong.lift.to(p > 0.5 ? 1 : 0, dt);
      this.wrong.group.position.set(this.agent.at.x, this.agent.at.y + (portrait ? 1.75 : 2.25) * lift, 1.7);
      this.wrong.group.rotation.z = Math.sin(time * 3) * 0.05 + this.agent.group.rotation.z;
    }
    const tx = pointer.inside ? pointer.x : out ? this.agent.at.x : (portrait ? 0 : W * 0.14) + Math.sin(time * 0.5) * W * 0.22;
    const ty = pointer.inside ? pointer.y : out ? this.agent.at.y + 0.9 : -2.6 + Math.sin(time * 0.8) * 0.9;
    const k = Math.min(1, dt * 7) || 1;
    this.beam.x += (tx - this.beam.x) * k;
    this.beam.y += (ty - this.beam.y) * k;
    this.torch = this.beam;
  }
}

/* Map: the same tables, on strings. */

type Knot = { label: string; tone: string; x: number; y: number; z: number; big?: boolean };

const knots: Knot[] = [
  { label: "customer", tone: color.marigold, x: -0.86, y: 0.52, z: 0.2, big: true },
  { label: "payment", tone: color.cobalt, x: -0.3, y: 0.12, z: 0.75, big: true },
  { label: "merchant", tone: color.red, x: 0.36, y: 0.5, z: 0.35, big: true },
  { label: "category", tone: color.green, x: 0.88, y: 0.1, z: 0.1, big: true },
  { label: "settlement", tone: "#8fb0ff", x: -0.62, y: -0.52, z: -0.2, big: true },
  { label: "refund", tone: "#ff8d6b", x: 0.1, y: -0.44, z: -0.1, big: true },
  { label: "bank", tone: "#8fd3b6", x: -0.24, y: 0.78, z: -0.3, big: true },
  { label: "city", tone: "#ffd977", x: 0.9, y: 0.74, z: -0.2, big: true },
  { label: "cust_dim", tone: color.milk, x: -1.0, y: 0.08, z: -0.6 },
  { label: "txn_fct", tone: color.milk, x: -0.12, y: 0.4, z: 0.1 },
  { label: "mrch_mstr", tone: color.milk, x: 0.42, y: 0.08, z: 0.1 },
  { label: "stlmt_btch", tone: color.milk, x: -0.98, y: -0.3, z: 0.4 },
  { label: "rfnd_log_new", tone: color.milk, x: 0.02, y: -0.82, z: 0.5 },
  { label: "bank_codes", tone: color.milk, x: -0.66, y: 1.0, z: 0.1 },
  { label: "city_map", tone: color.milk, x: 0.36, y: 1.0, z: -0.3 },
  { label: "kyc_status", tone: color.milk, x: -1.02, y: 0.8, z: -0.2 },
];
const strings: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [1, 4], [5, 1], [4, 6], [6, 0], [2, 7], [0, 8], [1, 9], [2, 10], [4, 11], [5, 12], [6, 13], [7, 14], [0, 15], [5, 2], [3, 7],
];
const walk = [0, 1, 2, 3];

export class Map3D extends Floor {
  private points: { x: Spring; y: Spring; z: Spring; pull: { x: number; y: number } | null }[] = [];
  private nodes: THREE.Group[] = [];
  private cords: THREE.InstancedMesh;
  private lit: THREE.InstancedMesh;
  private agent = new Agent();
  private stop = -1;
  private held = -1;
  private centre: { x: number; y: number; w: number; h: number };
  private entry: number;
  private radius: number;

  constructor(stage: Stage, entry: number, radius: number) {
    super(stage);
    this.entry = entry;
    this.radius = radius;
    const { W, portrait } = stage;
    this.boards("#7fc9a0", null);
    this.centre = portrait ? { x: 0, y: -1.7, w: W * 0.36, h: 2.6 } : { x: W * 0.2, y: -0.1, w: W * 0.235, h: 3.9 };
    knots.forEach((knot, i) => {
      const k = portrait ? 0.62 : 1;
      const w = (knot.big ? 2.05 : 1.75) * k;
      const h = (knot.big ? 0.78 : 0.52) * k;
      const group = new THREE.Group();
      const block = new THREE.Mesh(blockGeometry(w, h, 0.62 * k, 0.12 * k), lacquer(knot.tone));
      block.castShadow = block.receiveShadow = true;
      const text = sign(w * 0.94, h * 0.9, 512, (context, tw, th) => {
        context.fillStyle = [color.cobalt, color.red, color.green].includes(knot.tone) ? "#fff" : "#1b1206";
        context.font = knot.big ? font(104, 760) : font(70, 500, true);
        context.textAlign = "center";
        context.textBaseline = "middle";
        fit(context, knot.label, tw / 2, th * 0.53, tw * 0.88);
      });
      text.mesh.position.z = 0.31 * k + 0.005;
      group.add(block, text.mesh);
      this.group.add(group);
      this.nodes.push(group);
      const seed = random(i + 11);
      this.points.push({
        x: new Spring(this.centre.x + (seed() - 0.5) * W * 0.5, 30 + (i % 5) * 4, 0.5),
        y: new Spring(-H / 2 - 1 - seed() * 2, 30 + (i % 4) * 5, 0.5),
        z: new Spring(0, 30, 0.7),
        pull: null,
      });
    });
    const cord = new THREE.CylinderGeometry(1, 1, 1, 8).rotateX(Math.PI / 2);
    this.cords = instances(cord, new THREE.MeshStandardMaterial({ color: "#5c8f74" }), strings.length);
    this.lit = instances(cord, lacquer(color.pink), walk.length);
    this.group.add(this.cords, this.lit, this.agent.group);
    this.agent.group.visible = false;
  }

  private seat(i: number, time: number) {
    const knot = knots[i];
    const angle = this.s.still ? 0 : Math.sin(time * 0.28) * 0.3;
    const x = knot.x * Math.cos(angle) + knot.z * 0.42 * Math.sin(angle);
    const z = -knot.x * Math.sin(angle) + knot.z * 0.42 * Math.cos(angle);
    return { x: this.centre.x + x * this.centre.w, y: this.centre.y + knot.y * this.centre.h, z: z * 2.6 };
  }

  /** The row waits next to "category", which is where chai was all along. */
  private home() {
    const seat = this.points[3];
    const k = this.s.portrait ? 0.62 : 1;
    return { x: seat.x.value + 0.15 * k, y: seat.y.value - (0.39 * k + this.radius + 0.62 * k), z: seat.z.value };
  }

  grab(x: number, y: number) {
    let best = 1.25;
    this.points.forEach((point, i) => {
      const d = Math.hypot((point.x.value - x) * 0.7, point.y.value - y);
      if (d < best) {
        best = d;
        this.held = i;
      }
    });
    if (this.held >= 0) this.points[this.held].pull = { x, y };
    return this.held >= 0;
  }
  drag(x: number, y: number) {
    if (this.held >= 0) this.points[this.held].pull = { x, y };
  }
  release() {
    if (this.held >= 0) this.points[this.held].pull = null;
    this.held = -1;
  }

  row(p: number): Spot {
    const home = this.home();
    const k = smooth(range(p, 0.02, 0.2));
    const found = range(p, 0.8, 0.86);
    return { x: mix(this.entry, home.x, k), y: mix(5.2, home.y, k), z: mix(1.6, home.z + 0.3, k), scale: 1 + smooth(found) * (this.s.portrait ? 0.35 : 0.6) };
  }

  update(dt: number, time: number, p: number, pointer: Pointer) {
    const { still, portrait } = this.s;
    this.points.forEach((point, i) => {
      const seat = this.seat(i, time);
      const up = still ? 1 : range(p, 0.02 + i * 0.007, 0.08 + i * 0.007) > 0 ? 1 : 0;
      let tx = seat.x;
      let ty = up ? seat.y : -H / 2 - 1.6;
      let tz = seat.z;
      if (point.pull) {
        tx = point.pull.x;
        ty = point.pull.y;
        tz = 1.6;
      } else {
        // Tugged by whoever is on the other end of the string.
        for (const [a, b] of strings) {
          const other = a === i ? b : b === i ? a : -1;
          if (other < 0) continue;
          const o = this.points[other];
          const seatO = this.seat(other, time);
          if (up) {
            tx += (o.x.value - seatO.x) * 0.2;
            ty += clamp(o.y.value - seatO.y, -4, 4) * 0.16;
          }
        }
        if (pointer.inside && this.held < 0) {
          const dx = point.x.value - pointer.x;
          const dy = point.y.value - pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < 1.7) {
            tx += (dx / (d || 1)) * (1.7 - d) * 0.5;
            ty += (dy / (d || 1)) * (1.7 - d) * 0.5;
          }
        }
      }
      if (still) {
        point.x.set(tx);
        point.y.set(ty);
        point.z.set(tz);
      } else {
        point.x.to(tx, dt);
        point.y.to(ty, dt);
        point.z.to(tz, dt);
      }
      const node = this.nodes[i];
      node.position.set(point.x.value, point.y.value, point.z.value);
      node.rotation.set(clamp(point.y.velocity * 0.03, -0.4, 0.4), clamp(-point.x.velocity * 0.04, -0.5, 0.5), clamp(-point.x.velocity * 0.03, -0.35, 0.35));
    });

    const span = (mesh: THREE.InstancedMesh, i: number, a: THREE.Vector3Like, b: THREE.Vector3Like, thick: number, amount = 1) => {
      const helper = this.helper;
      const end = { x: mix(a.x, b.x, amount), y: mix(a.y, b.y, amount), z: mix(a.z, b.z, amount) };
      helper.position.set((a.x + end.x) / 2, (a.y + end.y) / 2, (a.z + end.z) / 2);
      helper.lookAt(end.x, end.y, end.z);
      helper.scale.set(thick, thick, Math.max(0.0001, Math.hypot(end.x - a.x, end.y - a.y, end.z - a.z)));
      helper.updateMatrix();
      mesh.setMatrixAt(i, helper.matrix);
    };
    strings.forEach(([a, b], i) => span(this.cords, i, this.nodes[a].position, this.nodes[b].position, portrait ? 0.022 : 0.035, smooth(range(p, 0.1 + i * 0.006, 0.18 + i * 0.006))));
    const steps = range(p, 0.42, 0.8) * walk.length;
    const home = this.home();
    walk.forEach((node, i) => {
      const to = i + 1 < walk.length ? this.nodes[walk[i + 1]].position : home;
      span(this.lit, i, this.nodes[node].position, to, portrait ? 0.05 : 0.075, clamp(steps - i));
    });
    this.cords.instanceMatrix.needsUpdate = this.lit.instanceMatrix.needsUpdate = true;

    const stop = p < 0.36 ? -1 : Math.min(walk.length, Math.floor(steps + 0.02));
    const small = portrait ? 0.62 : 1;
    const seatOf = (index: number) => {
      if (index >= walk.length) return { x: home.x - (portrait ? 0.95 : 1.55), y: home.y - this.radius * 1.4, z: home.z + 0.4 };
      const { x, y, z } = this.nodes[walk[index]].position;
      return { x, y: y + 0.39 * small, z: z + 0.1 };
    };
    if (stop !== this.stop) {
      if (stop >= 0) {
        const seat = seatOf(stop);
        if (this.stop < 0 || still) this.agent.set(seat.x, seat.y + (still ? 0 : 5), seat.z);
        this.agent.go(seat.x, seat.y, seat.z, this.stop < 0 ? 0 : 1.1, 0.6);
      }
      this.stop = stop;
    }
    this.agent.group.visible = stop >= 0;
    if (stop >= 0) {
      const seat = seatOf(stop);
      this.agent.ride(seat.x, seat.y, seat.z);
      this.agent.update(still ? 1 : dt, stop >= walk.length ? home : pointer.inside ? pointer : home);
      this.agent.group.scale.multiplyScalar(portrait ? 0.6 : 0.86);
    }
  }
  private helper = new THREE.Object3D();
}

/* Tools: everything in the toolbox, tipped out on the floor. */

export class Tools extends Discs {
  constructor(stage: Stage) {
    super(stage);
    this.world = new World();
    this.boards("#17278a", null);
    this.walls(60);
    const { W, portrait, logos } = stage;
    const seed = random(5);
    const r = portrait ? 0.5 : Math.min(0.75, W / 22);
    logos.forEach((_, i) => {
      const body = this.world!.circle((seed() - 0.5) * (W - 2.6), 7 + i * 1.1, r * (0.92 + seed() * 0.16));
      body.bounce = 0.36;
      body.friction = 0.35;
      body.a = (seed() - 0.5) * 1.2;
      this.bodies.push(body);
      this.depth.push((seed() - 0.5) * 0.3);
    });
    this.mesh = instances(discGeometry(0.4, 56), lacquer("#ffffff"), logos.length, ["#efebe2", "#f3ead8"]);
    this.face = prints(atlas(logos.length, [256, 256], (context, i, w) => {
      const { image, name } = logos[i];
      const box = w * 0.42;
      const k = Math.min(box / (image.naturalWidth || 1), box / (image.naturalHeight || 1));
      const [iw, ih] = [image.naturalWidth * k, image.naturalHeight * k];
      if (image.naturalWidth) context.drawImage(image, (w - iw) / 2, w * 0.4 - ih / 2, iw, ih);
      context.fillStyle = "#1b1206";
      context.font = font(27, 700);
      context.textAlign = "center";
      context.textBaseline = "middle";
      fit(context, name, w / 2, w * 0.735, w * 0.56);
    }), logos.map((_, i) => i), [2, 2]);
    this.group.add(this.mesh, this.face);
    if (stage.still) for (let i = 0; i < 700; i++) this.world.step(1 / 60);
  }

  act(name: string) {
    if (name !== "shake") return;
    for (const body of this.bodies) {
      body.vy += 9 + Math.random() * 7;
      body.vx += (Math.random() - 0.5) * 14;
      body.w += (Math.random() - 0.5) * 10;
      body.wake();
    }
  }

  row(): Spot {
    return { x: 0, y: 20, hidden: true };
  }

  update(dt: number, _time: number, _p: number, pointer: Pointer) {
    this.touch(pointer, 0.8);
    if (dt > 0) this.world!.step(dt);
    this.draw();
  }
}
