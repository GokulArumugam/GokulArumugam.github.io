import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { blockGeometry, clamp, fit, font, lacquer } from "./kit";
import { Spring } from "./physics";

export const RED = "#ff4d5e";
export const INK = "#14172b";
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

/** Colours for logos whose files use gradients or no fill at all. */
const fallback: Record<string, string[]> = { kafka: ["#231f20"], mariadb: ["#1f305f"], debezium: ["#8fd14f", "#6cc98f", "#4fbfd9"], hive: ["#fdee21"] };

/** The real logo, cut out of its own SVG and given some thickness. */
export function logo(svg: string, name: string, size: number, depth = 0.26, tint?: string) {
  const inner = new THREE.Group();
  const box = new THREE.Box3();
  const parts: { shape: THREE.Shape; fill: string; order: number }[] = [];
  const { paths } = new SVGLoader().parse(svg);
  paths.forEach((path, order) => {
    const fill = (path.userData?.style as { fill?: string } | undefined)?.fill;
    if (fill === "none") return;
    const spare = fallback[name] ?? ["#888888"];
    for (const shape of path.toShapes()) parts.push({ shape, order, fill: tint ?? (fill && !fill.includes("url") ? fill : spare[order % spare.length]) });
  });
  for (const { shape } of parts) {
    const flat = new THREE.ShapeGeometry(shape, 4);
    flat.computeBoundingBox();
    box.union(flat.boundingBox!);
    flat.dispose();
  }
  const wide = box.getSize(new THREE.Vector3());
  const k = size / Math.max(wide.x, wide.y);
  const paint = new Map<string, THREE.Material>();
  for (const { shape, fill, order } of parts) {
    if (!paint.has(fill)) paint.set(fill, lacquer(fill, { roughness: 0.4, side: THREE.DoubleSide }));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: (depth * (0.62 + (0.38 * order) / paths.length)) / k, bevelEnabled: true, bevelSize: (0.008 * size) / k, bevelThickness: (0.014 * size) / k, bevelSegments: 1, curveSegments: 8 });
    const mesh = new THREE.Mesh(geometry, paint.get(fill)!);
    mesh.castShadow = true;
    inner.add(mesh);
  }
  const middle = box.getCenter(new THREE.Vector3());
  inner.position.set(-middle.x * k, middle.y * k, 0);
  inner.scale.set(k, -k, k);
  const group = new THREE.Group();
  group.add(inner);
  return group;
}

/** Something printed on a surface. `redraw` paints it again. */
export class Print {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private canvas = document.createElement("canvas");
  private texture: THREE.CanvasTexture;
  private w: number;
  private h: number;
  private px: number;

  constructor(w: number, h: number, draw: Draw, px = 130) {
    [this.w, this.h, this.px] = [w, h, px];
    this.canvas.width = Math.round(w * px);
    this.canvas.height = Math.round(h * px);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: this.texture, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.mesh.receiveShadow = true;
    this.redraw(draw);
  }

  redraw(draw: Draw) {
    const c = this.canvas.getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.scale(this.px, this.px);
    draw(c, this.w, this.h);
    this.texture.needsUpdate = true;
  }
}

export function words(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, { fill = INK, weight = 800, mono = false, align = "left" as CanvasTextAlign, max = 99 } = {}) {
  c.save();
  c.translate(x, y);
  // Fonts misbehave below a pixel, so they are set large and scaled down.
  c.scale(0.01, 0.01);
  c.font = font(size * 100, weight, mono);
  c.fillStyle = fill;
  c.textAlign = align;
  c.textBaseline = "middle";
  fit(c, text, 0, 0, max * 100);
  c.restore();
}

export function block(w: number, h: number, d: number, tint: string, radius = 0.08, extra = {}) {
  const mesh = new THREE.Mesh(blockGeometry(w, h, d, Math.min(radius, w / 2.1, h / 2.1, d / 2.1)), lacquer(tint, extra));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
export function put<T extends THREE.Object3D>(object: T, x: number, y: number, z = 0) {
  object.position.set(x, y, z);
  return object;
}

export type TableSpec = { name: string; cols: [string, number][]; rows: string[][]; accent: string; note?: string; pop?: number[]; hit?: [col: number, row: number]; rowH?: number };
const pale = ["#ffb81a", "#ffd447", "#fdee21", "#ffffff"];
const HEAD = 0.52;
const SUB = 0.36;

/** A table you could pick up: name, column headings, rows, and any key column standing proud. */
export class Table {
  group = new THREE.Group();
  w: number;
  h: number;
  /** Gives a little when something lands on it. */
  dip = new Spring(0, 130, 0.3);
  private xs: number[] = [];
  private y0: number;
  private rowH: number;
  private sheet: Print;
  private spec: TableSpec;
  hit?: THREE.Group;

  constructor(spec: TableSpec) {
    this.spec = spec;
    const { cols, rows, accent, name, note, pop = [], hit, rowH = 0.36 } = spec;
    this.rowH = rowH;
    const w = (this.w = cols.reduce((sum, [, width]) => sum + width, 0));
    const h = (this.h = HEAD + SUB + rows.length * rowH + 0.08);
    const on = pale.includes(accent) ? INK : "#fff";
    let x = -w / 2;
    for (const [, width] of cols) {
      this.xs.push(x + width / 2);
      x += width;
    }
    this.y0 = h / 2 - HEAD - SUB;
    const bar = put(block(w + 0.12, HEAD, 0.34, accent, 0.09), 0, h / 2 - HEAD / 2 + 0.03);
    const title = new Print(w, HEAD, (c) => {
      words(c, name, 0.16, HEAD / 2 + 0.01, 0.28, { fill: on, mono: true, weight: 500, max: w - (note ? 1.4 : 0.3) });
      if (note) words(c, note, w - 0.14, HEAD / 2 + 0.01, 0.2, { fill: on, weight: 600, align: "right" });
    });
    put(title.mesh, 0, bar.position.y, 0.178);
    this.sheet = new Print(w, h - HEAD, (c) => this.draw(c, rows));
    put(this.sheet.mesh, 0, -HEAD / 2, 0.116);
    this.group.add(block(w + 0.12, h + 0.06, 0.22, "#ffffff", 0.09), bar, title.mesh, this.sheet.mesh);
    for (const i of pop) {
      const width = cols[i][1];
      const cap = put(block(width - 0.03, SUB, 0.52, RED, 0.05), this.xs[i], this.y0 + SUB / 2, 0.06);
      const print = new Print(width, SUB, (c) => words(c, cols[i][0], width / 2, SUB / 2 + 0.01, 0.175, { fill: "#fff", mono: true, weight: 500, align: "center", max: width - 0.12 }));
      put(print.mesh, this.xs[i], cap.position.y, 0.328);
      this.group.add(cap, print.mesh);
      rows.forEach((row, j) => {
        const cell = put(block(width - 0.05, rowH - 0.04, 0.46, "#ffffff", 0.05), this.xs[i], this.y0 - (j + 0.5) * rowH, 0.05);
        const value = new Print(width, rowH, (c) => words(c, row[i], width / 2, rowH / 2 + 0.01, 0.195, { mono: true, weight: 500, align: "center", max: width - 0.14 }));
        put(value.mesh, this.xs[i], cell.position.y, 0.288);
        this.group.add(cell, value.mesh);
      });
    }
    if (hit) {
      const [i, j] = hit;
      const width = cols[i][1] + 0.12;
      const print = new Print(width, rowH + 0.12, (c, a, b) => words(c, rows[j][i], a / 2, b / 2 + 0.01, 0.27, { fill: "#fff", align: "center", max: a - 0.12 }));
      print.mesh.position.z = 0.366;
      this.hit = put(new THREE.Group(), this.xs[i], this.y0 - (j + 0.5) * rowH, 0.1);
      this.hit.add(block(width, rowH + 0.12, 0.72, RED, 0.08), print.mesh);
      this.group.add(this.hit);
    }
  }

  private draw(c: CanvasRenderingContext2D, rows: string[][], lit = -1) {
    const { cols } = this.spec;
    const { w, rowH } = this;
    c.fillStyle = "#e9ecf6";
    c.fillRect(0, 0, w, SUB);
    rows.forEach((_, j) => {
      c.fillStyle = j === lit ? "#ffd9de" : j % 2 ? "#f6f7fc" : "#ffffff";
      c.fillRect(0, SUB + j * rowH, w, rowH);
      c.fillStyle = "#e2e6f1";
      c.fillRect(0, SUB + j * rowH, w, 0.012);
    });
    let x = 0;
    cols.forEach(([name, width], i) => {
      words(c, name, x + 0.1, SUB / 2 + 0.01, 0.175, { fill: "#4d5470", mono: true, weight: 500, max: width - 0.14 });
      rows.forEach((row, j) => words(c, row[i] ?? "", x + 0.1, SUB + (j + 0.5) * rowH + 0.01, 0.195, { mono: true, weight: 500, max: width - 0.16 }));
      x += width;
      if (i < cols.length - 1) {
        c.fillStyle = "#d9deec";
        c.fillRect(x - 0.006, 0, 0.012, this.h);
      }
    });
  }

  paint(rows: string[][], lit = -1) {
    this.sheet.redraw((c) => this.draw(c, rows, lit));
  }

  /** A cell's middle, in the table's own space. Row -1 is the heading. */
  cell(col: number, row: number) {
    return { x: this.xs[col], y: row < 0 ? this.y0 + SUB / 2 : this.y0 - (row + 0.5) * this.rowH };
  }

  get top() {
    const { x, y } = this.group.position;
    return { x, y: y + (this.h / 2 + 0.04) * this.group.scale.y };
  }
}

/** A square-cornered pipe between two points, the way joins are drawn in a schema. Cheap enough to move every frame. */
export class Pipe {
  group = new THREE.Group();
  private rods: THREE.Mesh[] = [];
  private joints: THREE.Mesh[] = [];
  private radius: number;

  constructor(tint: string, radius: number, ends = true) {
    this.radius = radius;
    const paint = lacquer(tint, { roughness: 0.35 });
    const rod = new THREE.CylinderGeometry(1, 1, 1, 14);
    const ball = new THREE.SphereGeometry(1, 18, 14);
    const cap = lacquer("#ffffff");
    for (let i = 0; i < 3; i++) this.rods.push(new THREE.Mesh(rod, paint));
    for (let i = 0; i < 4; i++) this.joints.push(new THREE.Mesh(ball, ends && (i === 0 || i === 3) ? cap : paint));
    for (const mesh of [...this.rods, ...this.joints]) {
      mesh.castShadow = true;
      this.group.add(mesh);
    }
  }

  /** `bend` is where the middle run sits: a height for vertical ends, an x for sideways ones. */
  lay(a: THREE.Vector3Like, b: THREE.Vector3Like, bend: number, sideways: boolean, amount: number) {
    const points = sideways
      ? [a, { x: bend, y: a.y, z: a.z }, { x: bend, y: b.y, z: b.z }, b]
      : [a, { x: a.x, y: bend, z: a.z }, { x: b.x, y: bend, z: b.z }, b];
    const long = points.slice(1).map((q, i) => Math.hypot(q.x - points[i].x, q.y - points[i].y, q.z - points[i].z));
    let left = clamp(amount) * long.reduce((s, v) => s + v, 0);
    this.group.visible = amount > 0.002;
    this.joints[0].position.copy(a as THREE.Vector3);
    this.joints[0].scale.setScalar(this.radius * 1.75);
    this.rods.forEach((rod, i) => {
      const run = Math.min(left, long[i]);
      left -= run;
      const k = long[i] ? run / long[i] : 0;
      const [p, q] = [points[i], points[i + 1]];
      const e = { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, z: p.z + (q.z - p.z) * k };
      rod.visible = run > 0.001;
      rod.position.set((p.x + e.x) / 2, (p.y + e.y) / 2, (p.z + e.z) / 2);
      rod.scale.set(this.radius, Math.max(run, 0.001), this.radius);
      rod.rotation.z = Math.atan2(e.y - p.y, e.x - p.x) - Math.PI / 2;
      const joint = this.joints[i + 1];
      joint.visible = rod.visible;
      joint.position.set(e.x, e.y, e.z);
      joint.scale.setScalar(i === 2 && k > 0.99 ? this.radius * 1.75 : this.radius);
    });
  }
}

export type Change = { op: "c" | "u" | "d"; id: number; what: string; amount: number; at: string };
const shop: [string, number][] = [["chai", 20], ["auto", 85], ["dosa", 60], ["petrol", 500], ["mangoes", 350], ["rent", 18000], ["samosa", 15], ["ticket", 210], ["flowers", 30], ["biryani", 280]];
export const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
let next = 88210;
export function change(n: number): Change {
  const [what, amount] = shop[n % shop.length];
  return { op: n % 7 === 3 ? "u" : n % 11 === 8 ? "d" : "c", id: ++next, what, amount, at: `16:${String(10 + (n % 50)).padStart(2, "0")}` };
}
const opTint = { c: "#0b8f62", u: "#2742d1", d: "#d5311f" };

/** One change event as a strip you can reprint. */
export class Strip {
  group = new THREE.Group();
  private print: Print;
  constructor(w: number, h: number, d: number) {
    this.print = new Print(w, h, () => {});
    this.print.mesh.position.z = d / 2 + 0.008;
    this.group.add(block(w, h, d, "#ffffff", 0.09), this.print.mesh);
  }
  set({ op, id, what, amount }: Change) {
    this.print.redraw((c, w, h) => {
      c.fillStyle = opTint[op];
      c.beginPath();
      c.roundRect(0.09, 0.08, h - 0.16, h - 0.16, 0.07);
      c.fill();
      words(c, op, 0.09 + (h - 0.16) / 2, h / 2 + 0.01, 0.24, { fill: "#fff", align: "center" });
      words(c, `${id}  ${what}  ${rupees(amount)}`, h + 0.06, h / 2 + 0.01, 0.2, { mono: true, weight: 500, max: w - h - 0.2 });
    });
  }
}
