import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Spring } from "./physics";

export const color = {
  marigold: "#ffb81a",
  green: "#0b6e4f",
  cobalt: "#2742d1",
  sky: "#bfe3f5",
  ink: "#0e1116",
  mint: "#d3f2df",
  pink: "#ff2f6d",
  red: "#e4392b",
  milk: "#fff8ea",
  wood: "#c98b4b",
  white: "#ffffff",
};

/** Turned wood under lacquer: a soft body with a hard shine on top. */
export function lacquer(tint: string, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  return new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.16, ...extra });
}

/** A coin with rounded edges and a turned groove, facing the reader. Radius 1. */
export function discGeometry(depth = 0.42, segments = 40) {
  const h = depth / 2;
  const points = [[0, h * 0.86], [0.74, h * 0.86], [0.78, h * 0.7], [0.82, h * 0.86], [0.9, h], [0.97, h * 0.72], [1, h * 0.3], [1, -h * 0.3], [0.97, -h * 0.72], [0.9, -h], [0, -h]];
  const geometry = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)).reverse(), segments);
  geometry.rotateX(Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

export const blockGeometry = (w: number, h: number, d: number, radius = 0.09) => new RoundedBoxGeometry(w, h, d, 3, radius);

export function lathe(points: [number, number][], segments = 48) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);
}

export type Atlas = { texture: THREE.CanvasTexture; cols: number; rows: number };

/** Many small prints on one texture, so hundreds of labelled things cost one draw call. */
export function atlas(count: number, cell: [number, number], draw: (context: CanvasRenderingContext2D, index: number, w: number, h: number) => void): Atlas {
  const cols = Math.max(1, Math.floor(2048 / cell[0]));
  const rows = Math.ceil(count / cols);
  const canvas = document.createElement("canvas");
  canvas.width = cols * cell[0];
  canvas.height = rows * cell[1];
  const context = canvas.getContext("2d")!;
  for (let i = 0; i < count; i++) {
    context.save();
    context.translate((i % cols) * cell[0], Math.floor(i / cols) * cell[1]);
    context.beginPath();
    context.rect(0, 0, cell[0], cell[1]);
    context.clip();
    draw(context, i, cell[0], cell[1]);
    context.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, cols, rows };
}

/** One quad per instance, each showing its own atlas cell. */
export function prints(sheet: Atlas, cells: number[], size: [number, number]) {
  const geometry = new THREE.PlaneGeometry(size[0], size[1]);
  const offsets = new Float32Array(cells.length * 2);
  cells.forEach((cell, i) => {
    offsets[i * 2] = (cell % sheet.cols) / sheet.cols;
    offsets[i * 2 + 1] = 1 - (Math.floor(cell / sheet.cols) + 1) / sheet.rows;
  });
  geometry.setAttribute("cell", new THREE.InstancedBufferAttribute(offsets, 2));
  const material = new THREE.MeshStandardMaterial({ map: sheet.texture, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 cell;")
      .replace("#include <uv_vertex>", `#include <uv_vertex>\nvMapUv = uv * vec2(${(1 / sheet.cols).toFixed(6)}, ${(1 / sheet.rows).toFixed(6)}) + cell;`);
  };
  material.customProgramCacheKey = () => `prints-${sheet.cols}-${sheet.rows}`;
  const mesh = new THREE.InstancedMesh(geometry, material, cells.length);
  mesh.frustumCulled = false;
  return mesh;
}

export function instances(geometry: THREE.BufferGeometry, material: THREE.Material, count: number, tints?: string[]) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  if (tints) {
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) mesh.setColorAt(i, tint.set(tints[i % tints.length]));
  }
  return mesh;
}

const dummy = new THREE.Object3D();
export function place(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, angle = 0, scale = 1, tiltX = 0, tiltY = 0) {
  dummy.position.set(x, y, z);
  dummy.rotation.set(tiltX, tiltY, angle);
  dummy.scale.setScalar(scale);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
}

/** Text on canvases uses the fonts the page already loaded. */
export function font(size: number, weight = 800, mono = false) {
  const css = getComputedStyle(document.documentElement);
  return `${weight} ${size}px ${css.getPropertyValue(mono ? "--font-mono" : "--font-sans") || (mono ? "monospace" : "sans-serif")}`;
}

export function fit(context: CanvasRenderingContext2D, text: string, x: number, y: number, max: number) {
  const width = context.measureText(text).width;
  if (width <= max) context.fillText(text, x, y);
  else {
    context.save();
    context.translate(x, y);
    context.scale(max / width, 1);
    context.fillText(text, 0, 0);
    context.restore();
  }
}

export function sign(w: number, h: number, pixels: number, draw: (context: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = Math.round((pixels * h) / w);
  const context = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const paint = (next = draw) => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    next(context, canvas.width, canvas.height);
    texture.needsUpdate = true;
  };
  paint();
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  return { mesh, paint };
}

/** The payment. Small, pink, easily lost. */
export class Row {
  group = new THREE.Group();
  private body = new THREE.Group();
  private eyes: THREE.Mesh[] = [];
  private x = new Spring(0, 130, 0.72);
  private y = new Spring(0, 130, 0.72);
  private z = new Spring(0, 60, 0.9);
  private squash = new Spring(0, 210, 0.3);
  private size = new Spring(1, 90, 0.5);
  private spin = 0;
  private blink = 1.4;
  private fresh = true;
  radius: number;

  constructor(radius: number) {
    this.radius = radius;
    const disc = new THREE.Mesh(discGeometry(0.56, 56), lacquer(color.pink));
    disc.castShadow = true;
    const face = sign(1.5, 1.5, 256, (context, w) => {
      context.fillStyle = "#fff";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = font(98);
      context.fillText("₹20", w / 2, w * 0.64);
    });
    face.mesh.position.z = 0.245;
    this.body.add(disc, face.mesh);
    const white = new THREE.MeshStandardMaterial({ color: "#1a0610", roughness: 0.2 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 14), white);
      eye.position.set(side * 0.21, 0.27, 0.24);
      eye.scale.z = 0.5;
      this.body.add(eye);
      this.eyes.push(eye);
    }
    this.body.scale.setScalar(radius);
    this.group.add(this.body);
  }

  bump(amount = 1) {
    this.squash.velocity -= 7 * amount;
  }

  get at() {
    return { x: this.x.value, y: this.y.value, vx: this.x.velocity, vy: this.y.velocity };
  }

  jump(x: number, y: number) {
    this.x.set(x);
    this.y.set(y);
    this.fresh = false;
  }

  update(target: { x: number; y: number; z?: number; roll?: boolean; scale?: number }, look: { x: number; y: number }, dt: number, still: boolean) {
    if (this.fresh || still) this.jump(target.x, target.y);
    const before = this.x.value;
    const x = this.x.to(target.x, dt);
    const y = this.y.to(target.y, dt);
    const z = still ? (target.z ?? 0) : this.z.to(target.z ?? 0, dt);
    if (target.roll) this.spin -= (x - before) / this.radius;
    else this.spin += Math.atan2(Math.sin(-this.spin), Math.cos(-this.spin)) * Math.min(1, dt * 7);
    const pull = this.squash.to(0, dt);
    const speed = Math.min(0.22, Math.abs(this.y.velocity) * 0.012);
    const scale = still ? (target.scale ?? 1) : this.size.to(target.scale ?? 1, dt);
    this.group.position.set(x, y, z);
    this.group.scale.set((1 - speed * 0.6 - pull * 0.5) * scale, (1 + speed + pull) * scale, scale);
    this.body.rotation.z = this.spin;
    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 1.6 + Math.random() * 3.4;
    const open = this.blink < 0 ? 0.12 : 1;
    const dx = Math.max(-1, Math.min(1, (look.x - x) / 4)) * 0.05;
    const dy = Math.max(-1, Math.min(1, (look.y - y) / 4)) * 0.05;
    this.eyes.forEach((eye, i) => {
      eye.scale.y += (open - eye.scale.y) * Math.min(1, dt * 34);
      eye.position.x = (i ? 0.21 : -0.21) + dx;
      eye.position.y = 0.27 + dy;
    });
  }
}

/** The agent: a turned wooden robot with one torch and a lot of confidence. */
export class Agent {
  group = new THREE.Group();
  private head = new THREE.Group();
  private eyes: THREE.Mesh[] = [];
  private lean = new Spring(0, 90, 0.35);
  private squash = new Spring(0, 200, 0.3);
  private blink = 2;
  private from = { x: 0, y: 0, z: 0 };
  private to = { x: 0, y: 0, z: 0 };
  private hop = 1;
  private arc = 1;
  private pace = 0.55;

  constructor() {
    const red = lacquer(color.red);
    const milk = lacquer(color.milk);
    const body = new THREE.Mesh(lathe([[0, 0], [0.3, 0.02], [0.42, 0.12], [0.46, 0.3], [0.42, 0.52], [0.3, 0.68], [0.16, 0.74], [0, 0.75]]), red);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.452, 0.045, 12, 48), lacquer(color.marigold));
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.33;
    const skull = new THREE.Mesh(blockGeometry(0.92, 0.66, 0.66, 0.24), milk);
    const visor = new THREE.Mesh(blockGeometry(0.74, 0.42, 0.1, 0.05), lacquer("#15181f", { roughness: 0.2 }));
    visor.position.set(0, 0, 0.31);
    const glow = new THREE.MeshBasicMaterial({ color: "#8ff5ff" });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.09, 6, 14), glow);
      eye.position.set(side * 0.16, 0, 0.375);
      this.head.add(eye);
      this.eyes.push(eye);
    }
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 10), lacquer("#15181f"));
    stalk.position.y = 0.42;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), lacquer(color.marigold));
    bead.position.y = 0.57;
    this.head.add(skull, visor, stalk, bead);
    this.head.position.y = 1.04;
    this.group.add(body, belt, this.head);
    this.group.traverse((child) => { child.castShadow = true; });
  }

  get busy() {
    return this.hop < 1;
  }

  get at() {
    return this.group.position;
  }

  set(x: number, y: number, z: number) {
    this.from = this.to = { x, y, z };
    this.hop = 1;
    this.group.position.set(x, y, z);
  }

  go(x: number, y: number, z: number, arc = 0.9, pace = 0.55) {
    this.from = { ...this.group.position };
    this.to = { x, y, z };
    this.hop = 0;
    this.arc = arc;
    this.pace = pace;
    this.squash.velocity -= 5;
    this.lean.velocity -= (x - this.from.x) * 1.6;
  }

  /** Keeps the feet on something that moves. */
  ride(x: number, y: number, z: number) {
    this.to = { x, y, z };
    if (this.hop >= 1) this.group.position.set(x, y, z);
  }

  update(dt: number, look: { x: number; y: number }) {
    if (this.hop < 1) {
      this.hop = Math.min(1, this.hop + dt / this.pace);
      const k = this.hop;
      this.group.position.set(
        this.from.x + (this.to.x - this.from.x) * k,
        this.from.y + (this.to.y - this.from.y) * k + this.arc * 4 * k * (1 - k),
        this.from.z + (this.to.z - this.from.z) * k,
      );
      if (this.hop === 1) this.squash.velocity -= 8;
    }
    const pull = this.squash.to(0, dt);
    this.group.scale.set(1 - pull * 0.45, 1 + pull, 1 - pull * 0.45);
    this.group.rotation.z = this.lean.to(0, dt);
    const dx = Math.max(-1, Math.min(1, (look.x - this.group.position.x) / 5));
    const dy = Math.max(-1, Math.min(1, (look.y - this.group.position.y - 1) / 5));
    const k = Math.min(1, dt * 6);
    this.head.rotation.y += (dx * 0.6 - this.head.rotation.y) * k;
    this.head.rotation.x += (-dy * 0.35 - this.head.rotation.x) * k;
    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 2 + Math.random() * 3;
    for (const eye of this.eyes) eye.scale.y += ((this.blink < 0 ? 0.1 : 1) - eye.scale.y) * Math.min(1, dt * 34);
  }
}

export function random(seed: number) {
  let value = seed;
  return () => (value = (value * 16807) % 2147483647) / 2147483647;
}

export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
export const range = (value: number, from: number, to: number) => clamp((value - from) / (to - from));
export const smooth = (value: number) => value * value * (3 - 2 * value);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** A point part of the way along a line of waypoints, by distance. */
export function along(points: [number, number][], k: number) {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = clamp(k) * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] || i === lengths.length - 1) {
      const t = lengths[i] ? left / lengths[i] : 0;
      return { x: mix(points[i][0], points[i + 1][0], t), y: mix(points[i][1], points[i + 1][1], t) };
    }
    left -= lengths[i];
  }
  return { x: points[0][0], y: points[0][1] };
}

/** What the lacquer reflects: a dim room with a big window and two strip lights, so shine has a shape. */
export function studio() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0.34, 0.34, 0.36);
  const light = (x: number, y: number, z: number, w: number, h: number, power: number) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    scene.add(panel);
  };
  light(-7, 7, 6, 5, 5, 9);
  light(8, 3, 5, 1.1, 8, 7);
  light(0, 9, -3, 9, 1.6, 6);
  light(-9, -1, 1, 1, 7, 3);
  return scene;
}
