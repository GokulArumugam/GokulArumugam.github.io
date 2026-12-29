import * as THREE from "three";
import { blockGeometry, clamp, instances, lacquer, lathe, mix, place, random, range, smooth } from "./kit";
import { Spring } from "./physics";
import { block, change, type Change, INK, logo, Pipe, Print, put, RED, rupees, Strip, Table, type TableSpec, words } from "./parts";
import type { Mood } from "./robot";

export type Point = { x: number; y: number; z?: number };
/** Somewhere the robot stands, from one moment of a level to another. `at` gets how far through that stay it is. */
export type Foot = { from: number; to: number; at: (f: number) => Point; hop?: number; falls?: boolean };
export type Svgs = Record<string, string>;

/** Each level is drawn once in its own space, about 11 wide and 10 tall around the middle. */
export abstract class Level {
  group = new THREE.Group();
  feet: Foot[] = [];
  portrait: boolean;
  /** Size of the robot here. */
  size = 0.74;
  /** Lowest and highest things on a tall screen, robot included, so the level can be fitted under the words. */
  span: [number, number] = [-6.5, 3];
  constructor(portrait: boolean) {
    this.portrait = portrait;
  }
  abstract update(dt: number, time: number, k: number): void;
  mood(k: number): Mood {
    void k;
    return "calm";
  }
  act(name: string) {
    void name;
  }
  /** A press at a point in the level's space. True if something there can now be dragged. */
  press(point: Point): boolean {
    return !point;
  }
  drag(point: Point) {
    void point;
  }
  release() {}
  landed(foot: number) {
    void foot;
  }
}

const settle = (table: Table, y: number, dt: number) => {
  table.group.position.y = y + table.dip.to(0, dt) * 0.5;
};

/* Start: a job waiting in a table, and everything there is to collect. */
export class Start extends Level {
  private table = new Table({ name: "agents", accent: "#0b6e4f", rowH: 0.44, cols: [["agent", 1.35], ["job", 2.75], ["status", 1.25]], rows: [["robot_01", "find chai spend", "ready"], ["robot_02", "ask robot_01", "waiting"]] });
  private seat: number;
  private coins: { mesh: THREE.Group; x: number; y: number }[] = [];
  constructor(portrait: boolean, svgs: Svgs) {
    super(portrait);
    this.size = 0.92;
    this.seat = portrait ? 0 : -3.4;
    this.span = [-1, 4.8];
    this.group.add(put(this.table.group, 0, this.seat));
    const names = ["mariadb", "debezium", "kafka", "spark", "airflow", "hive"];
    names.forEach((name, i) => {
      const a = Math.PI * (1.06 - i * 0.224);
      const side = i < 3 ? -1 : 1;
      const [x, y] = portrait ? [side * [4.4, 2.7, 4.4][i % 3], [3.6, 2.3, 1][i % 3]] : [Math.cos(a) * 5.1, -1.5 + Math.sin(a) * 5.4];
      const mesh = put(logo(svgs[name], name, portrait ? 1.35 : 1.6, 0.3, name === "kafka" || name === "mariadb" ? "#ffffff" : undefined), x, y);
      this.group.add(mesh);
      this.coins.push({ mesh, x, y });
    });
    this.feet = [{ from: 0, to: 1, at: () => ({ ...this.table.top, z: 0.1 }) }];
  }
  landed() {
    this.table.dip.velocity -= 4;
  }
  update(dt: number, time: number) {
    settle(this.table, this.seat, dt);
    this.coins.forEach(({ mesh, y }, i) => {
      mesh.position.y = y + Math.sin(time * 1.5 + i * 0.9) * 0.14;
      mesh.rotation.y = Math.sin(time * 0.9 + i * 0.7) * 0.55;
    });
  }
}

/* MariaDB: a live table. Debezium reads what changed and writes it down. */
export class Source extends Level {
  private rows: Change[] = Array.from({ length: 5 }, (_, i) => ({ ...change(i), op: "c" as const }));
  private table: Table;
  private strip = new Strip(3.1, 0.52, 0.66);
  private card: Print;
  private cardBox: THREE.Mesh;
  private gate: THREE.Group;
  private flying = { t: 9, from: 0, change: this.rows[4] };
  private wait = 0.6;
  private n = 20;
  private seat: Point;
  private gateX: number;
  private cardAt: Point;
  private kick = new Spring(0, 160, 0.25);

  constructor(portrait: boolean, svgs: Svgs) {
    super(portrait);
    this.table = new Table({ name: "payments", note: "shard 042", accent: "#c98b4b", rowH: 0.42, cols: [["id", 1.05], ["what", 1.3], ["amount", 1.25], ["at", 0.95]], rows: this.cells() });
    this.table.group.scale.setScalar(portrait ? 1.16 : 1.06);
    this.span = [-6.6, 3.3];
    this.seat = portrait ? { x: -2.6, y: -1.5 } : { x: -2.9, y: -2.5 };
    this.gateX = portrait ? 2.2 : 1.15;
    this.cardAt = portrait ? { x: 2.5, y: -5.2 } : { x: 4, y: -2.9 };
    put(this.table.group, this.seat.x, this.seat.y);
    const seal = put(logo(svgs.mariadb, "mariadb", 2.5, 0.34, "#ffffff"), portrait ? -4 : -4.6, portrait ? 1.6 : 0.75, -0.7);
    this.gate = put(new THREE.Group(), this.gateX, 0);
    const mark = put(logo(svgs.debezium, "debezium", 1.7, 0.4), 0, portrait ? 1.6 : 0.95);
    this.gate.add(put(block(0.34, 5, 1.1, "#ffffff", 0.12), 0, portrait ? -1.9 : -2.5), mark);
    const w = 3.7;
    this.cardBox = put(block(w, 2.7, 0.3, "#0d1230", 0.14), this.cardAt.x, this.cardAt.y);
    this.card = new Print(w, 2.7, () => {});
    put(this.card.mesh, this.cardAt.x, this.cardAt.y, 0.158);
    this.write(this.rows[4]);
    this.strip.group.visible = false;
    this.group.add(this.table.group, seal, this.gate, this.cardBox, this.card.mesh, this.strip.group);
    this.feet = [
      { from: 0, to: 0.46, at: (f) => ({ x: this.seat.x + mix(-1.2, 1, smooth(f)), y: this.table.top.y, z: 0.1 }) },
      { from: 0.66, to: 1, hop: portrait ? 2 : 3.4, at: () => ({ x: this.cardAt.x, y: this.cardBox.position.y + 1.38, z: 0.1 }) },
    ];
  }

  private cells() {
    return this.rows.map(({ id, what, amount, at }) => [String(id), what, rupees(amount), at]);
  }
  private write({ op, what, amount }: Change) {
    const lines: [string, string][] = [["{", "#8fa0ff"], [`  "op": "${op}",`, op === "c" ? "#7ee0a6" : op === "u" ? "#a9b6ff" : "#ff9c90"], ['  "source": "shard_042",', "#ffffff"], [`  "${op === "d" ? "before" : "after"}": {`, "#ffffff"], [`    "what": "${what}",`, "#ffd447"], [`    "amount": ${amount} }`, "#ffd447"], ["}", "#8fa0ff"]];
    this.card.redraw((c) => lines.forEach(([text, fill], i) => words(c, text, 0.24, 0.35 + i * 0.335, 0.235, { fill, mono: true, weight: 500, max: 3.3 })));
  }
  private send() {
    const next = change(this.n++);
    let j = 4;
    if (next.op === "c") this.rows = [...this.rows.slice(1), next];
    else {
      j = this.n % 4;
      const old = this.rows[j];
      if (next.op === "u") this.rows[j] = { ...old, amount: old.amount + 10, op: "u" };
      Object.assign(next, { id: old.id, what: old.what, amount: this.rows[j].amount });
      if (next.op === "d") this.rows = [{ ...change(this.n++), op: "c" }, ...this.rows.filter((_, i) => i !== j)];
    }
    this.table.paint(this.cells(), next.op === "d" ? -1 : j);
    this.strip.set(next);
    const cell = this.table.cell(0, j);
    this.flying = { t: 0, from: this.seat.y + cell.y * this.table.group.scale.y, change: next };
  }

  act(name: string) {
    if (name === "change" && this.flying.t > 0.5) this.send();
  }
  press({ x, y }: Point) {
    const { w, h, group } = this.table;
    if (Math.abs(x - group.position.x) < (w / 2) * group.scale.x && Math.abs(y - group.position.y) < (h / 2) * group.scale.y) this.act("change");
    return false;
  }
  landed(foot: number) {
    if (foot) this.kick.velocity -= 5;
    else this.table.dip.velocity -= 4;
  }

  update(dt: number) {
    settle(this.table, this.seat.y, dt);
    this.cardBox.position.y = this.cardAt.y + this.kick.to(0, dt) * 0.4;
    this.card.mesh.position.y = this.cardBox.position.y;
    const { flying, strip, portrait } = this;
    const before = flying.t;
    flying.t += dt / 1.35;
    if (flying.t > 1) {
      this.wait -= dt;
      if (this.wait < 0) {
        this.wait = 0.7;
        this.send();
      }
    }
    strip.group.visible = flying.t < 1;
    if (flying.t < 1) {
      const out = smooth(range(flying.t, 0, 0.55));
      const over = smooth(range(flying.t, 0.55, 1));
      const start = this.seat.x + 1.6;
      strip.group.position.set(mix(mix(start, this.gateX, out), this.cardAt.x, over), mix(mix(flying.from, flying.from, out), this.cardAt.y, over) + (portrait ? 0 : Math.sin(over * Math.PI) * 0.5), 0.86);
      strip.group.scale.setScalar(mix(1, 0.9, over));
    }
    if (before < 1 && flying.t >= 1) {
      this.write(flying.change);
      this.kick.velocity += 2.4;
    }
    // The reader glows a little as something goes through it.
    const near = Math.exp(-(((flying.t - 0.55) * 7) ** 2));
    this.gate.scale.setScalar(1 + near * 0.045);
  }
}

/* Kafka: partitions as platforms that never stop moving. */
type Tile = { box: THREE.Group; print: Print; offset: number; fresh: number };
type Lane = { x: number; y: number; tiles: Tile[]; next: number; speed: number; run: number; dip: Spring; name: THREE.Mesh };
const PITCH = 1.12;
export class Queue extends Level {
  private lanes: Lane[] = [];
  private falling = { strip: new Strip(3.1, 0.52, 0.66), t: 9, lane: 0 };
  private n = 40;

  constructor(portrait: boolean, svgs: Svgs) {
    super(portrait);
    const many = 5;
    this.span = [-6.7, 4.4];
    const spots: Point[] = portrait ? [{ x: -5.2, y: -5.6 }, { x: -2.9, y: -2.4 }, { x: -0.4, y: 0.9 }] : [{ x: -5.9, y: -3.6 }, { x: -2.9, y: -1.1 }, { x: 0.1, y: 1.4 }];
    spots.forEach(({ x, y }, n) => {
      const name = new Print(2.4, 0.4, (c, _w, h) => words(c, `partition ${n}`, 0, h / 2, 0.28, { fill: "#c9cede", mono: true, weight: 500 }));
      const lane: Lane = { x, y, next: 1040 + n * 1171, tiles: [], speed: 0.55 + n * 0.16, run: 0, dip: new Spring(0, 120, 0.3), name: put(name.mesh, x + 1.4, y - 0.82, 0.1) };
      for (let i = 0; i < many; i++) {
        const box = new THREE.Group();
        const print = new Print(1, 1, () => {});
        print.mesh.position.z = 0.558;
        box.add(block(1.04, 1.04, 1.1, "#ffffff", 0.14), print.mesh);
        const tile = { box, print, offset: lane.next++, fresh: 0 };
        this.label(tile, i === many - 1);
        lane.tiles.push(tile);
        this.group.add(box);
      }
      this.group.add(name.mesh);
      this.lanes.push(lane);
    });
    const mark = portrait ? put(logo(svgs.kafka, "kafka", 2.3, 0.36, "#ffffff"), 4, -4.6, -0.3) : put(logo(svgs.kafka, "kafka", 3.1, 0.44, "#ffffff"), -4.6, 2.6, -0.3);
    this.falling.strip.group.visible = false;
    this.group.add(mark, this.falling.strip.group);
    const ride = (n: number, a: number, b: number) => (f: number) => ({ x: this.lanes[n].x + mix(a, b, f), y: this.lanes[n].y + 0.54 + this.lanes[n].dip.value * 0.5, z: 0.1 });
    this.feet = [
      { from: 0, to: 0.24, at: ride(0, 0.95, 1.7) },
      { from: 0.36, to: 0.58, hop: 1.5, at: ride(1, 0.95, 1.7) },
      { from: 0.7, to: 1, hop: 1.5, at: ride(2, 1.1, 3.6) },
    ];
  }

  private label(tile: Tile, fresh: boolean) {
    tile.print.redraw((c, w, h) => {
      c.fillStyle = fresh ? RED : "#eef0f8";
      c.beginPath();
      c.roundRect(0.03, 0.03, w - 0.06, h - 0.06, 0.12);
      c.fill();
      words(c, String(tile.offset), w / 2, h / 2 + 0.01, 0.31, { fill: fresh ? "#fff" : INK, mono: true, weight: 500, align: "center", max: w - 0.14 });
    });
  }
  act(name: string) {
    if (name !== "produce" || this.falling.t < 1) return;
    this.falling.strip.set(change(this.n++));
    Object.assign(this.falling, { t: 0, lane: (this.falling.lane + 1) % 3 });
  }
  landed(foot: number) {
    this.lanes[foot].dip.velocity -= 5;
  }

  update(dt: number) {
    const { falling } = this;
    const before = falling.t;
    falling.t += dt / 0.75;
    falling.strip.group.visible = falling.t < 1;
    if (falling.t < 1) {
      const lane = this.lanes[falling.lane];
      falling.strip.group.position.set(lane.x + PITCH * (lane.tiles.length - 1), mix(8, lane.y + 0.7, falling.t * falling.t), 0.9);
    } else if (before < 1) {
      const lane = this.lanes[falling.lane];
      lane.dip.velocity -= 6;
      // It pushes the queue along by one.
      lane.run += PITCH * 0.98;
    }
    for (const lane of this.lanes) {
      const dip = lane.dip.to(0, dt) * 0.5;
      const long = lane.tiles.length * PITCH;
      lane.run += dt * lane.speed;
      const step = Math.floor(lane.run / PITCH);
      lane.tiles.forEach((tile, i) => {
        // Oldest on the left, newest on the right.
        const slot = (((i - step) % lane.tiles.length) + lane.tiles.length) % lane.tiles.length;
        const x = slot * PITCH - (lane.run - step * PITCH) + PITCH;
        const offset = lane.next + step + slot - lane.tiles.length;
        const fresh = slot === lane.tiles.length - 1 ? 1 : 0;
        if (offset !== tile.offset || fresh !== tile.fresh) {
          Object.assign(tile, { offset, fresh });
          this.label(tile, fresh === 1);
        }
        const size = clamp(Math.min(x / 0.7, (long + 0.55 - x) / 0.55), 0.001, 1);
        tile.box.position.set(lane.x + x - PITCH / 2, lane.y + dip, 0);
        tile.box.scale.setScalar(size);
      });
      lane.name.position.y = lane.y - 0.82 + dip;
    }
  }
}

/* Spark: tasks going up and down, and a table that grows a column. */
export class Engine extends Level {
  private pistons: { group: THREE.Group; x: number; phase: number; dip: Spring }[] = [];
  private star: THREE.Group;
  private table: Table;
  private column = new THREE.Group();
  private slide = new Spring(1, 60, 0.42);
  private grown = false;
  private auto = false;
  private seat: Point;
  private base: number;

  constructor(portrait: boolean, svgs: Svgs) {
    super(portrait);
    this.span = [-6.4, 3];
    this.base = portrait ? -5.6 : -4.3;
    const x0 = portrait ? -4.5 : -5.2;
    for (let i = 0; i < 4; i++) {
      const group = new THREE.Group();
      const print = new Print(1.2, 0.95, (c, w) => {
        words(c, `task ${i}`, w / 2, 0.24, 0.27, { mono: true, weight: 500, align: "center" });
        c.fillStyle = "#e9ecf6";
        c.fillRect(0.14, 0.52, w - 0.28, 0.16);
        c.fillStyle = "#e25a1c";
        c.fillRect(0.14, 0.52, (w - 0.28) * [0.9, 0.55, 0.75, 0.35][i], 0.16);
      });
      put(print.mesh, 0, -0.62, 0.76);
      group.add(put(block(1.4, 7, 1.5, i % 2 ? "#fff3e6" : "#ffffff", 0.16), 0, -3.5), print.mesh);
      group.position.x = x0 + i * 1.6;
      this.group.add(group);
      this.pistons.push({ group, x: group.position.x, phase: i * 1.45, dip: new Spring(0, 120, 0.3) });
    }
    this.star = put(logo(svgs.spark, "spark", portrait ? 2.4 : 3.2, 0.5), portrait ? -3.4 : -2.9, portrait ? 0.4 : 2.7, -0.4);
    const rows = [["88213", "chai", "₹20"], ["88214", "auto", "₹85"], ["88215", "dosa", "₹60"], ["88216", "petrol", "₹500"]];
    this.table = new Table({ name: "hive.payments", accent: "#2742d1", rowH: 0.42, cols: [["id", 1.05], ["what", 1.15], ["amount", 1.15]], rows });
    this.seat = portrait ? { x: 2.9, y: -1.6 } : { x: 3, y: -1.7 };
    this.table.group.scale.setScalar(1.06);
    put(this.table.group, this.seat.x, this.seat.y);
    const w = 0.95;
    const h = this.table.h - 0.52;
    const print = new Print(w, h, (c) => {
      c.fillStyle = RED;
      c.fillRect(0, 0, w, 0.36);
      words(c, "tip", w / 2, 0.19, 0.19, { fill: "#fff", mono: true, weight: 500, align: "center" });
      ["₹0", "₹10", "₹0", "₹0"].forEach((v, j) => words(c, v, w / 2, 0.36 + (j + 0.5) * 0.42, 0.2, { mono: true, weight: 500, align: "center" }));
    });
    print.mesh.position.z = 0.21;
    this.column.add(block(w, h, 0.4, "#ffffff", 0.06), print.mesh);
    this.table.group.add(this.column);
    this.group.add(this.star, this.table.group);
    const top = (n: number) => ({ x: this.pistons[n].x, y: this.pistons[n].group.position.y + 0.02, z: 0.1 });
    this.feet = [
      { from: 0, to: 0.1, at: () => top(0) },
      { from: 0.2, to: 0.28, hop: 1.1, at: () => top(1) },
      { from: 0.38, to: 0.46, hop: 1.1, at: () => top(2) },
      { from: 0.55, to: 0.63, hop: 1.1, at: () => top(3) },
      { from: 0.75, to: 1, hop: 1.5, at: (f) => ({ x: this.seat.x + mix(-0.9, 0.7, smooth(f)), y: this.table.top.y, z: 0.1 }) },
    ];
  }
  act(name: string) {
    if (name === "alter") this.grown = !this.grown;
  }
  landed(foot: number) {
    if (foot < 4) this.pistons[foot].dip.velocity -= 5;
    else this.table.dip.velocity -= 4;
  }
  update(dt: number, time: number, k: number) {
    if (k > 0.6 && !this.auto) this.grown = this.auto = true;
    if (k < 0.1) this.auto = this.grown = false;
    settle(this.table, this.seat.y, dt);
    for (const piston of this.pistons) piston.group.position.y = this.base + 2.35 + Math.sin(time * 1.5 + piston.phase) * 0.62 + piston.dip.to(0, dt) * 0.5;
    this.star.rotation.z = Math.sin(time * 1.6) * 0.16;
    this.star.scale.setScalar(1 + Math.sin(time * 6) * 0.018);
    const away = this.slide.to(this.grown ? 0 : 1, dt);
    this.column.position.set(this.table.w / 2 + 0.55 + away * 5.4, -0.26, 0.05);
    this.column.rotation.z = -away * 0.5;
    this.column.visible = away < 0.97;
  }
}

/* Airflow: the grid view, with the run times as steps. */
type Task = "ok" | "bad" | "retry" | "run" | "wait";
const taskTint: Record<Task, string> = { ok: "#0b8f62", bad: "#d5311f", retry: "#ffb81a", run: "#7ee081", wait: "#c9d0e6" };
const RUNS = 12;
const TASKS = ["extract", "dedupe", "schema_check", "merge_hive", "row_counts"];
const STEP = 0.72;
export class Grid extends Level {
  onBreak?: () => void;
  private wheel: THREE.Group;
  private squares: THREE.InstancedMesh;
  private bars: THREE.InstancedMesh;
  private state: Task[] = Array(RUNS * TASKS.length).fill("ok");
  private clock: number[] = Array(RUNS * TASKS.length).fill(0);
  private pop: Spring[] = Array.from({ length: RUNS * TASKS.length }, () => new Spring(0, 180, 0.25));
  private tall: number[] = [];
  private dips = Array.from({ length: RUNS }, () => new Spring(0, 150, 0.3));
  private quiet = 0;
  private x0: number;
  private y0: number;

  constructor(portrait: boolean, svgs: Svgs) {
    super(portrait);
    this.size = 0.62;
    this.span = [-7.5, 3];
    this.x0 = -2.85;
    this.y0 = portrait ? -3 : -1.4;
    const board = portrait ? put(block(11, 9.8, 0.4, "#ffffff", 0.3), 0, -2.6, -1.25) : put(block(11.9, 10, 0.4, "#ffffff", 0.3), 0, -0.65, -1.25);
    const seed = random(9);
    for (let i = 0; i < RUNS; i++) this.tall.push(0.75 + seed() * 1.35 + (i === 6 ? 0.55 : 0));
    this.squares = instances(blockGeometry(0.58, 0.58, 0.55, 0.12), lacquer("#ffffff"), RUNS * TASKS.length, ["#ffffff"]);
    this.bars = instances(blockGeometry(0.58, 1, 0.8, 0.09), lacquer("#ffffff"), RUNS, ["#ffffff"]);
    this.wheel = put(logo(svgs.airflow, "airflow", 2.3, 0.4), portrait ? -4 : -4.4, portrait ? 1.1 : 2.75, -0.6);
    const title = new Print(2.6, 0.5, (c, _w, h) => words(c, "shards_to_hive", 0, h / 2, 0.3, { mono: true, weight: 500, max: 2.55 }));
    put(title.mesh, portrait ? -4 : -4.35, portrait ? -0.95 : 0.7, -1.04);
    const hint = new Print(5, 0.4, (c, _w, h) => words(c, `${portrait ? "Tap" : "Click"} a square to break it`, 0, h / 2, 0.26, { fill: "#4d5470", weight: 600 }));
    put(hint.mesh, this.x0 + 2.2, this.y0 - 4 * STEP - 0.84, -1.04);
    TASKS.forEach((task, j) => {
      const name = new Print(2.2, 0.44, (c, w, h) => words(c, task, w, h / 2, 0.27, { mono: true, weight: 500, align: "right", max: w }));
      this.group.add(put(name.mesh, this.x0 - 1.62, this.y0 - j * STEP, -1.04));
    });
    this.group.add(board, this.squares, this.bars, this.wheel, title.mesh, hint.mesh);
    this.feet = this.tall.map((_, i) => ({
      from: 0.05 + (i / RUNS) * 0.88,
      to: 0.05 + ((i + 0.42) / RUNS) * 0.88,
      hop: i === 7 || i === 6 ? 0.9 : 0.5,
      at: () => ({ x: this.x0 + i * STEP, y: this.top(i), z: -0.35 }),
    }));
    this.feet[0].from = 0;
    this.feet[RUNS - 1].to = 1;
    this.tint();
  }
  private top(i: number) {
    return this.y0 + 0.62 + this.tall[i] + this.dips[i].value * 0.35;
  }
  private tint() {
    const paint = new THREE.Color();
    this.state.forEach((state, n) => this.squares.setColorAt(n, paint.set(taskTint[state])));
    for (let i = 0; i < RUNS; i++) {
      const run = TASKS.map((_, j) => this.state[i * TASKS.length + j]);
      this.bars.setColorAt(i, paint.set(taskTint[run.includes("bad") ? "bad" : run.includes("retry") ? "retry" : run.includes("run") ? "run" : "ok"]));
    }
    for (const mesh of [this.squares, this.bars]) if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  private fail(n: number, mine: boolean) {
    if (this.state[n] !== "ok") return;
    this.state[n] = "bad";
    this.clock[n] = 1.5;
    this.pop[n].velocity += 6;
    if (mine) this.onBreak?.();
    this.tint();
  }
  act(name: string) {
    if (name === "break") for (const n of [this.state.indexOf("ok", Math.floor(Math.random() * 40)), 33]) if (n >= 0) this.fail(n, n !== 33 || this.state[33] === "ok");
  }
  press({ x, y }: Point) {
    const i = Math.round((x - this.x0) / STEP);
    const j = Math.round((this.y0 - y) / STEP);
    if (i >= 0 && i < RUNS && j >= 0 && j < TASKS.length) this.fail(i * TASKS.length + j, true);
    return false;
  }
  landed(foot: number) {
    this.dips[foot].velocity -= 4;
  }
  mood(k: number): Mood {
    const i = Math.floor((k - 0.05) / (0.88 / RUNS));
    return i >= 5 && i <= 6 ? "shocked" : "calm";
  }
  update(dt: number, time: number) {
    this.wheel.rotation.z = -time * 0.9;
    let changed = false;
    let calm = true;
    this.state.forEach((state, n) => {
      if (state === "bad" || state === "retry") {
        calm = false;
        this.clock[n] -= dt;
        if (this.clock[n] < 0) {
          this.state[n] = state === "bad" ? "retry" : "ok";
          this.clock[n] = 1.1;
          this.pop[n].velocity += 5;
          changed = true;
        }
      }
      const i = Math.floor(n / TASKS.length);
      place(this.squares, n, this.x0 + i * STEP, this.y0 - (n % TASKS.length) * STEP, -0.75, 0, 1 + clamp(this.pop[n].to(0, dt), -0.3, 0.4));
    });
    // Something is always about to go wrong.
    this.quiet = calm ? this.quiet + dt : 0;
    if (this.quiet > 1.3) this.fail(6 * TASKS.length + 3, false);
    if (changed) this.tint();
    const dummy = helper;
    this.tall.forEach((h, i) => {
      const high = h + this.dips[i].to(0, dt) * 0.35;
      dummy.position.set(this.x0 + i * STEP, this.y0 + 0.62 + high / 2, -0.65);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, high, 1);
      dummy.updateMatrix();
      this.bars.setMatrixAt(i, dummy.matrix);
    });
    this.squares.instanceMatrix.needsUpdate = this.bars.instanceMatrix.needsUpdate = true;
  }
}
const helper = new THREE.Object3D();

/* No map: names everywhere, meaning nowhere. */
export class Dark extends Level {
  private tables: { table: Table; x: number; y: number; z: number; sway: number }[] = [];
  constructor(portrait: boolean) {
    super(portrait);
    this.span = [-7, 2.5];
    const spots: [string, number, number, number, string][] = portrait
      ? [["payments_final", -3, -4.6, 0, "#5a6596"], ["tmp_final_v2", 1.6, -2.2, 0, "#6b5a96"], ["refunds_old_bkp", 2.6, -6, 0, "#96705a"], ["ask_ravi", -3.6, 0.6, -1.4, "#4d5784"], ["final_final", 3.6, 1.4, -1.4, "#4d5784"]]
      : [["payments_final", -4.1, -3, 0, "#5a6596"], ["tmp_final_v2", -0.4, -0.9, 0, "#6b5a96"], ["refunds_old_bkp", 3.6, -2.6, 0, "#96705a"], ["payments_v2", 4.3, 2.3, -1.4, "#4d5784"], ["ask_ravi", -4.2, 2, -1.4, "#4d5784"], ["do_not_use", 0.1, 3.7, -1.4, "#4d5784"], ["copy_of_copy", 0.2, -5, -1.4, "#4d5784"]];
    for (const [name, x, y, z, accent] of spots) {
      const spec: TableSpec = { name, accent, cols: [["col_1", 1.05], ["col_2", 1.05], ["col_3", 1.05]], rows: [["?", "?", "?"], ["?", "?", "?"]] };
      const table = new Table(spec);
      put(table.group, x, y, z);
      this.group.add(table.group);
      this.tables.push({ table, x, y, z, sway: x * 1.7 + y });
    }
    const stand = (n: number, a: number, b: number) => (f: number) => ({ x: this.tables[n].x + mix(a, b, smooth(f)), y: this.tables[n].table.top.y, z: 0.1 });
    this.feet = [
      { from: 0, to: 0.2, at: stand(0, -0.8, 0.8) },
      { from: 0.3, to: 0.42, hop: 1.5, at: stand(1, -0.6, 0.6) },
      { from: 0.52, to: 1, hop: 1.6, falls: true, at: stand(2, -0.3, 0) },
    ];
  }
  mood(k: number): Mood {
    return k > 0.72 ? "shocked" : k > 0.5 ? "sure" : k > 0.24 ? "worried" : "lost";
  }
  landed(foot: number) {
    this.tables[foot].table.dip.velocity -= 4;
  }
  /** The confident one gives way. How far it has gone depends only on the scroll, so going back undoes it. */
  private fallen(k: number) {
    return range(k, 0.72, 1) ** 2 * 15;
  }
  update(dt: number, time: number, k: number) {
    this.tables.forEach(({ table, y, sway }, i) => {
      const drift = i < 3 ? Math.sin(time * 1.1 + sway) * 0.08 : Math.sin(time * 0.7 + sway) * 0.2;
      settle(table, y + drift - (i === 2 ? this.fallen(k) : 0), dt);
      const shake = i === 2 ? range(k, 0.6, 0.72) * (k < 0.74 ? 1 : 0) : 0;
      table.group.rotation.z = i === 2 ? Math.sin(time * 34) * 0.03 * shake - range(k, 0.72, 1) * 0.5 : Math.sin(time * 0.6 + sway) * 0.02;
    });
  }
}

/* Warehouse: every table in its place, and the keys that hold them together. */
type Shelf = { table: Table; x: Spring; y: Spring; seat: Point; size: Spring; scale: number; pull: Point | null; after: number };
type Join = { pipe: Pipe; a: [string, number]; b: [string, number]; sideways?: boolean; from: number; to: number };
const specs: Record<string, TableSpec> = {
  cust_dim: { name: "cust_dim", accent: "#0b6e4f", pop: [0], cols: [["customer_id", 1.35], ["name", 1.1], ["city_id", 1.05]], rows: [["c_41", "you", "blr"], ["c_12", "Meera", "maa"], ["c_90", "Arjun", "pnq"]] },
  txn_fct: { name: "txn_fct", accent: "#2742d1", pop: [1, 2], cols: [["txn_id", 1.05], ["customer_id", 1.35], ["merchant_id", 1.35], ["amount", 0.95]], rows: [["88213", "c_41", "m_07", "₹20"], ["88214", "c_12", "m_33", "₹85"], ["88215", "c_41", "m_07", "₹20"], ["88216", "c_90", "m_51", "₹500"]] },
  mrch_mstr: { name: "mrch_mstr", accent: "#d5311f", pop: [0, 2], cols: [["merchant_id", 1.35], ["name", 1.4], ["category_id", 1.35]], rows: [["m_07", "corner tapri", "k_3"], ["m_33", "auto stand", "k_8"], ["m_51", "petrol bunk", "k_9"]] },
  category: { name: "category", accent: "#7d4ee0", pop: [0], hit: [2, 0], cols: [["category_id", 1.35], ["name", 1.05], ["last_week", 1.3]], rows: [["k_3", "chai", "₹140"], ["k_8", "travel", "₹510"], ["k_9", "fuel", "₹500"]] },
  city_dim: { name: "city_dim", accent: "#1c8ea6", cols: [["city_id", 1.1], ["name", 1.5]], rows: [["blr", "Bengaluru"], ["maa", "Chennai"]] },
  stlmt_btch: { name: "stlmt_btch", accent: "#1f7a5c", cols: [["merchant_id", 1.35], ["bank", 1.1], ["batch", 1.05]], rows: [["m_07", "north", "b_881"], ["m_33", "south", "b_882"]] },
  rfnd_log: { name: "rfnd_log", accent: "#c4611a", cols: [["txn_id", 1.1], ["status", 1.05], ["day", 0.95]], rows: [["88140", "7", "Mon"], ["88188", "1", "Thu"]] },
};
export class Warehouse extends Level {
  private shelves: Record<string, Shelf> = {};
  private joins: Join[] = [];
  private glasses: { group: THREE.Group; drop: Spring; on: boolean }[] = [];
  private pulse: THREE.Mesh;
  private held: Shelf | null = null;

  constructor(portrait: boolean, svgs: Svgs) {
    super(portrait);
    this.size = 0.7;
    this.span = [-10.9, 5.3];
    const seats: [string, number, number, number][] = portrait
      ? [["cust_dim", -2.6, 1.4, 1.3], ["txn_fct", 1.9, -2.2, 1.3], ["mrch_mstr", -2.2, -5.6, 1.3], ["category", 2.5, -9, 1.36]]
      : [["cust_dim", -5.2, 2.4, 1.32], ["txn_fct", -4.5, -3.7, 1.32], ["mrch_mstr", 2.1, -0.2, 1.32], ["category", 5.15, -4.3, 1.32], ["city_dim", 0.1, 3.9, 1.1], ["stlmt_btch", 5.6, 3.8, 1.08], ["rfnd_log", 0.85, -4.75, 1]];
    const board = portrait ? put(block(11, 14.2, 0.5, "#fff6df", 0.4), 0, -3.75, -1.7) : put(block(16.2, 12.8, 0.5, "#fff6df", 0.4), 0, -0.05, -1.7);
    const mark = portrait ? put(logo(svgs.hive, "hive", 1.7, 0.3), 4.1, 2.2, -1.1) : put(logo(svgs.hive, "hive", 2.1, 0.32), -2.9, 5.9, -1.1);
    this.group.add(board, mark);
    if (!portrait) {
      const title = new Print(6, 0.9, (c) => words(c, "Data warehouse", 0, 0.46, 0.66));
      this.group.add(put(title.mesh, 1.3, 5.55, -1.42));
    }
    seats.forEach(([name, x, y, scale], i) => {
      const table = new Table(specs[name]);
      const shelf: Shelf = { table, scale, seat: { x, y }, x: new Spring(x, 46, 0.5), y: new Spring(y, 46, 0.42), size: new Spring(i ? 0 : 1, 70, 0.5), pull: null, after: i ? 0.03 + i * 0.03 : -9 };
      this.shelves[name] = shelf;
      this.group.add(table.group);
    });
    const join = (a: [string, number], b: [string, number], from: number, to: number, main = true, sideways = false) => {
      const pipe = new Pipe(main ? RED : "#8f98b8", main ? 0.1 : 0.055, main);
      this.group.add(pipe.group);
      this.joins.push({ pipe, a, b, from, to, sideways });
    };
    join(["cust_dim", 0], ["txn_fct", 1], 0.4, 0.49);
    join(["txn_fct", 2], ["mrch_mstr", 0], 0.53, 0.62);
    join(["mrch_mstr", 2], ["category", 0], 0.66, 0.75);
    if (!portrait) {
      join(["cust_dim", 2], ["city_dim", 0], 0.22, 0.3, false, true);
      join(["mrch_mstr", 0], ["stlmt_btch", 0], 0.25, 0.33, false);
      join(["txn_fct", 3], ["rfnd_log", 0], 0.28, 0.36, false, true);
    }
    this.pulse = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), new THREE.MeshBasicMaterial({ color: "#fff3a8" }));
    this.group.add(this.pulse);

    const tea = new THREE.MeshPhysicalMaterial({ color: "#a4521a", roughness: 0.3, clearcoat: 1 });
    const clear = new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.34, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide });
    const [full, glass] = [lathe([[0, 0], [0.12, 0], [0.165, 0.36], [0, 0.36]], 24), lathe([[0.13, -0.02], [0.2, 0.5], [0.185, 0.5]], 24)];
    for (let i = 0; i < 7; i++) {
      const group = new THREE.Group();
      const cup = new THREE.Mesh(full, tea);
      cup.castShadow = true;
      group.add(cup, new THREE.Mesh(glass, clear));
      group.visible = false;
      this.group.add(group);
      this.glasses.push({ group, drop: new Spring(1, 90, 0.42), on: false });
    }
    const on = (name: string, a: number, b: number) => (f: number) => {
      const { table, size } = this.shelves[name];
      return { x: table.group.position.x + mix(a, b, smooth(f)) * this.shelves[name].scale, y: table.group.position.y + (table.h / 2 + 0.04) * this.shelves[name].scale * Math.max(size.value, 0.2), z: 0.32 };
    };
    this.feet = [
      { from: 0.02, to: 0.42, at: on("cust_dim", -0.4, 0.3) },
      { from: 0.5, to: 0.55, hop: 1.1, at: on("txn_fct", -0.4, 0.5) },
      { from: 0.63, to: 0.68, hop: 1.7, at: on("mrch_mstr", -0.6, 0.6) },
      { from: 0.77, to: 1, hop: 1.5, at: on("category", 1.42, 1.42) },
    ];
  }

  mood(k: number): Mood {
    return k > 0.76 ? "happy" : "calm";
  }
  landed(foot: number) {
    const name = ["cust_dim", "txn_fct", "mrch_mstr", "category"][foot];
    this.shelves[name].y.velocity -= 3.2;
  }
  press({ x, y }: Point) {
    let best: Shelf | null = null;
    for (const shelf of Object.values(this.shelves)) {
      const { position } = shelf.table.group;
      if (Math.abs(x - position.x) < (shelf.table.w / 2) * shelf.scale && Math.abs(y - position.y) < (shelf.table.h / 2) * shelf.scale) best = shelf;
    }
    this.held = best;
    if (best) best.pull = { x: x - best.table.group.position.x, y: y - best.table.group.position.y };
    return !!best;
  }
  drag({ x, y }: Point) {
    if (this.held?.pull) Object.assign(this.held.seat, { hx: x - this.held.pull.x, hy: y - this.held.pull.y });
  }
  release() {
    if (this.held) {
      this.held.pull = null;
      delete (this.held.seat as { hx?: number }).hx;
    }
    this.held = null;
  }
  /** A tap: the table jumps, and the pipes go with it. */
  tap() {
    if (this.held) this.held.y.velocity += 7;
    this.release();
  }

  private edge(name: string, col: number, up: boolean) {
    const { table, scale } = this.shelves[name];
    const { x, y } = table.group.position;
    return { x: x + table.cell(col, 0).x * scale, y: y + (table.h / 2 + 0.05) * scale * (up ? 1 : -1), z: -0.02 };
  }
  private side(name: string, col: number, right: boolean) {
    const { table, scale } = this.shelves[name];
    const { x, y } = table.group.position;
    return { x: x + (table.w / 2 + 0.08) * scale * (right ? 1 : -1), y: y + table.cell(col, -1).y * scale, z: 0.1 };
  }

  update(dt: number, time: number, k: number) {
    for (const shelf of Object.values(this.shelves)) {
      const { table, seat, x, y, size, scale, pull, after } = shelf;
      const hand = seat as Point & { hx?: number; hy?: number };
      const near = size.to(k > after ? 1 : 0, dt);
      table.group.position.set(x.to(pull && hand.hx !== undefined ? hand.hx : seat.x, dt), y.to((pull && hand.hy !== undefined ? hand.hy : seat.y) + Math.sin(time * 0.9 + seat.x) * 0.05, dt), pull ? 0.5 : 0);
      table.group.scale.setScalar(Math.max(0.001, near * scale));
      table.group.visible = near > 0.02;
      table.group.rotation.z = clamp(-x.velocity * 0.012, -0.16, 0.16);
      if (table.hit) table.hit.position.z = 0.1 + smooth(range(k, 0.74, 0.8)) * 0.35 + (k > 0.8 ? Math.sin(time * 4) * 0.03 : 0);
    }
    for (const { pipe, a, b, sideways, from, to } of this.joins) {
      const [A, B] = [this.shelves[a[0]], this.shelves[b[0]]];
      const amount = Math.min(smooth(range(k, from, to)), A.size.value, B.size.value);
      if (sideways) {
        const [p, q] = [this.side(a[0], a[1], true), this.side(b[0], b[1], false)];
        pipe.lay(p, q, (p.x + q.x) / 2, true, amount);
      } else {
        const over = A.table.group.position.y > B.table.group.position.y;
        const [p, q] = [this.edge(a[0], a[1], !over), this.edge(b[0], b[1], over)];
        pipe.lay(p, q, (p.y + q.y) / 2, false, amount);
      }
    }
    // Something running along the keys, once they are joined up.
    const turn = (time * 0.42) % 3;
    const { a, b, to } = this.joins[Math.floor(turn)];
    const over = this.shelves[a[0]].table.group.position.y > this.shelves[b[0]].table.group.position.y;
    const [p, q] = [this.edge(a[0], a[1], !over), this.edge(b[0], b[1], over)];
    const bend = (p.y + q.y) / 2;
    const runs = [Math.abs(bend - p.y), Math.abs(q.x - p.x), Math.abs(q.y - bend)];
    let along = (turn % 1) * (runs[0] + runs[1] + runs[2]);
    this.pulse.visible = k > to;
    if (along < runs[0]) this.pulse.position.set(p.x, mix(p.y, bend, along / runs[0]), p.z);
    else if ((along -= runs[0]) < runs[1]) this.pulse.position.set(mix(p.x, q.x, along / runs[1]), bend, p.z);
    else this.pulse.position.set(q.x, mix(bend, q.y, clamp((along - runs[1]) / (runs[2] || 1))), q.z);

    const { table, scale } = this.shelves.category;
    this.glasses.forEach(({ group, drop }, i) => {
      const here = k > 0.835 + i * 0.013;
      const far = drop.to(here ? 0 : 1, dt);
      group.visible = here || far < 0.9;
      group.position.set(table.group.position.x + (-0.98 + i * 0.33) * scale, table.group.position.y + (table.h / 2 + 0.05) * scale + Math.max(0, far) * 5, 0.15);
      group.scale.setScalar(scale * 0.95);
    });
  }
}
