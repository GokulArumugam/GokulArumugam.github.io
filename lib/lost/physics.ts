/**
 * A small 2D rigid-body engine: circles and boxes, stacking, friction, static ramps, kinematic movers and a
 * pointer that can push or drag. Sequential impulses with warm starting, a grid broadphase and sleeping.
 * Everything is drawn in 3D, but the toy building is flat, so two dimensions are enough and far cheaper.
 */

export type Kind = "dynamic" | "static" | "kinematic";

export class Body {
  x = 0;
  y = 0;
  a = 0;
  vx = 0;
  vy = 0;
  w = 0;
  /** Half extents of a box. Zero for a circle. */
  hw = 0;
  hh = 0;
  r = 0;
  im = 0;
  ii = 0;
  friction = 0.45;
  bounce = 0.12;
  /** Surface speed along the body's own x, for conveyor belts. */
  belt = 0;
  asleep = false;
  still = 0;
  enabled = true;
  id = 0;
  tag = 0;
  kind: Kind;
  constructor(kind: Kind) {
    this.kind = kind;
  }
  get bound() {
    return this.r || Math.hypot(this.hw, this.hh);
  }
  wake() {
    this.asleep = false;
    this.still = 0;
  }
}

type Point = { x: number; y: number; depth: number; pn: number; pt: number; mn: number; mt: number; bias: number; rest: number };
type Contact = { a: Body; b: Body; nx: number; ny: number; points: Point[] };

const SLOP = 0.012;
/** Points this close to touching stay in the solver, so a resting stack keeps its memory of the load. */
const MARGIN = 0.03;
const BETA = 0.22;
const SLEEP_AFTER = 0.55;

export class World {
  bodies: Body[] = [];
  gravity = -22;
  iterations = 9;
  /** Off for things that should never come to rest, like a marble run. */
  sleeps = true;
  private contacts = new Map<number, Contact>();
  private next = 1;
  private grab: { body: Body; lx: number; ly: number; x: number; y: number } | null = null;

  add(body: Body, density = 1) {
    body.id = this.next++;
    if (body.kind === "dynamic") {
      const mass = density * (body.r ? Math.PI * body.r * body.r : 4 * body.hw * body.hh);
      const inertia = body.r ? (mass * body.r * body.r) / 2 : (mass * (4 * body.hw * body.hw + 4 * body.hh * body.hh)) / 12;
      body.im = 1 / mass;
      body.ii = 1 / inertia;
    }
    this.bodies.push(body);
    return body;
  }

  circle(x: number, y: number, r: number, kind: Kind = "dynamic", density = 1) {
    const body = new Body(kind);
    body.x = x;
    body.y = y;
    body.r = r;
    return this.add(body, density);
  }

  box(x: number, y: number, hw: number, hh: number, angle = 0, kind: Kind = "dynamic", density = 1) {
    const body = new Body(kind);
    body.x = x;
    body.y = y;
    body.hw = hw;
    body.hh = hh;
    body.a = angle;
    return this.add(body, density);
  }

  /** Shoves everything near a moving point, the way a finger would. */
  push(x: number, y: number, vx: number, vy: number, radius: number, strength = 1) {
    for (const body of this.bodies) {
      if (body.kind !== "dynamic" || !body.enabled) continue;
      const dx = body.x - x;
      const dy = body.y - y;
      const distance = Math.hypot(dx, dy);
      if (distance > radius + body.bound) continue;
      const k = strength * (1 - distance / (radius + body.bound));
      body.vx += (vx * 0.55 + (dx / (distance || 1)) * 2.2) * k;
      body.vy += (vy * 0.55 + (dy / (distance || 1)) * 2.2) * k;
      body.w += (dx * vy - dy * vx) * 0.14 * k;
      body.wake();
    }
  }

  at(x: number, y: number) {
    let best: Body | null = null;
    for (const body of this.bodies) {
      if (body.kind !== "dynamic" || !body.enabled) continue;
      if (body.r ? Math.hypot(body.x - x, body.y - y) <= body.r * 1.15 : inside(body, x, y)) best = body;
    }
    return best;
  }

  hold(body: Body, x: number, y: number) {
    const c = Math.cos(body.a);
    const s = Math.sin(body.a);
    const dx = x - body.x;
    const dy = y - body.y;
    this.grab = { body, lx: c * dx + s * dy, ly: -s * dx + c * dy, x, y };
  }

  drag(x: number, y: number) {
    if (this.grab) {
      this.grab.x = x;
      this.grab.y = y;
    }
  }

  release() {
    this.grab = null;
  }

  get holding() {
    return this.grab?.body ?? null;
  }

  step(dt: number) {
    const { bodies } = this;
    for (const body of bodies) {
      if (body.kind !== "dynamic" || body.asleep || !body.enabled) continue;
      body.vy += this.gravity * dt;
      body.vx *= 1 - 0.12 * dt;
      body.w *= 1 - 0.5 * dt;
    }
    if (this.grab) {
      const { body, lx, ly, x, y } = this.grab;
      body.wake();
      const c = Math.cos(body.a);
      const s = Math.sin(body.a);
      const rx = c * lx - s * ly;
      const ry = s * lx + c * ly;
      // A critically damped pull toward the pointer. Heavy things lag, light things keep up.
      body.vx += ((x - body.x - rx) * 190 - body.vx * 22) * dt;
      body.vy += ((y - body.y - ry) * 190 - body.vy * 22) * dt;
      body.w += (rx * (y - body.y - ry) - ry * (x - body.x - rx)) * 26 * dt - body.w * 5 * dt;
    }

    this.collide();
    const inverse = 1 / dt;
    // Approach speeds first, for bounces. Warm starting would disturb them.
    for (const contact of this.contacts.values()) prepare(contact, inverse);
    for (const contact of this.contacts.values()) for (const p of contact.points) apply(contact, p, contact.nx * p.pn - contact.ny * p.pt, contact.ny * p.pn + contact.nx * p.pt);
    for (let i = 0; i < this.iterations; i++) for (const contact of this.contacts.values()) solve(contact);

    for (const body of bodies) {
      if (body.kind === "static" || body.asleep || !body.enabled) continue;
      body.x += body.vx * dt;
      body.y += body.vy * dt;
      body.a += body.w * dt;
      if (body.kind !== "dynamic") continue;
      if (body.vx * body.vx + body.vy * body.vy + body.w * body.w * 0.2 < 0.02) {
        body.still += dt;
        if (this.sleeps && body.still > SLEEP_AFTER) {
          body.asleep = true;
          body.vx = body.vy = body.w = 0;
        }
      } else body.still = 0;
    }
  }

  private collide() {
    const cell = 2.4;
    const grid = new Map<number, Body[]>();
    const large: Body[] = [];
    const active: Body[] = [];
    for (const body of this.bodies) {
      if (!body.enabled) continue;
      if (body.kind === "static" || body.bound > cell) large.push(body);
      else {
        active.push(body);
        const key = Math.floor(body.x / cell) * 4096 + Math.floor(body.y / cell);
        const list = grid.get(key);
        if (list) list.push(body);
        else grid.set(key, [body]);
      }
    }
    const alive = new Set<number>();
    const test = (a: Body, b: Body) => {
      if (a.im === 0 && b.im === 0) return;
      const restA = a.asleep || a.kind === "static";
      const restB = b.asleep || b.kind === "static";
      const [first, second] = a.id < b.id ? [a, b] : [b, a];
      const key = first.id * 100003 + second.id;
      const old = this.contacts.get(key);
      if (restA && restB) {
        if (old) alive.add(key);
        return;
      }
      const reach = a.bound + b.bound;
      if (Math.abs(a.x - b.x) > reach || Math.abs(a.y - b.y) > reach) return;
      const found = touch(first, second);
      if (!found) return;
      // Something moving fast enough wakes what it hits.
      for (const [sleeper, mover] of [[a, b], [b, a]]) {
        if (sleeper.asleep && Math.abs(mover.vx) + Math.abs(mover.vy) + Math.abs(mover.w) > 0.55) sleeper.wake();
      }
      if (old) {
        for (const point of found.points) {
          const same = old.points.find((candidate) => Math.abs(candidate.x - point.x) + Math.abs(candidate.y - point.y) < 0.18);
          if (same) {
            point.pn = same.pn;
            point.pt = same.pt;
          }
        }
      }
      this.contacts.set(key, found);
      alive.add(key);
    };
    for (const body of active) {
      const cx = Math.floor(body.x / cell);
      const cy = Math.floor(body.y / cell);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const list = grid.get((cx + i) * 4096 + cy + j);
        if (list) for (const other of list) if (other.id > body.id) test(body, other);
      }
      for (const other of large) test(body, other);
    }
    for (let i = 0; i < large.length; i++) for (let j = i + 1; j < large.length; j++) test(large[i], large[j]);
    for (const [key, { a, b }] of this.contacts) if (!alive.has(key)) {
      this.contacts.delete(key);
      // Whatever was leaning on something that has gone needs to find out.
      a.wake();
      b.wake();
    }
  }
}

function inside(body: Body, x: number, y: number) {
  const c = Math.cos(body.a);
  const s = Math.sin(body.a);
  const dx = x - body.x;
  const dy = y - body.y;
  return Math.abs(c * dx + s * dy) <= body.hw && Math.abs(-s * dx + c * dy) <= body.hh;
}

const point = (x: number, y: number, depth: number): Point => ({ x, y, depth, pn: 0, pt: 0, mn: 0, mt: 0, bias: 0, rest: 0 });

/** The normal always points from a to b. */
function touch(a: Body, b: Body): Contact | null {
  if (a.r && b.r) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.hypot(dx, dy);
    const depth = a.r + b.r - distance;
    if (depth <= 0) return null;
    const nx = distance ? dx / distance : 0;
    const ny = distance ? dy / distance : 1;
    return { a, b, nx, ny, points: [point(a.x + nx * a.r, a.y + ny * a.r, depth)] };
  }
  if (a.r) {
    const found = circleBox(a, b);
    return found && { a, b, nx: -found.nx, ny: -found.ny, points: found.points };
  }
  if (b.r) {
    const found = circleBox(b, a);
    return found && { a, b, nx: found.nx, ny: found.ny, points: found.points };
  }
  return boxBox(a, b);
}

/** Normal from the box to the circle. */
function circleBox(circle: Body, box: Body) {
  const c = Math.cos(box.a);
  const s = Math.sin(box.a);
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const lx = c * dx + s * dy;
  const ly = -s * dx + c * dy;
  let px = Math.max(-box.hw, Math.min(box.hw, lx));
  let py = Math.max(-box.hh, Math.min(box.hh, ly));
  let nx: number;
  let ny: number;
  let depth: number;
  if (px === lx && py === ly) {
    const ex = box.hw - Math.abs(lx);
    const ey = box.hh - Math.abs(ly);
    if (ex < ey) {
      nx = Math.sign(lx) || 1;
      ny = 0;
      px = nx * box.hw;
      depth = circle.r + ex;
    } else {
      nx = 0;
      ny = Math.sign(ly) || 1;
      py = ny * box.hh;
      depth = circle.r + ey;
    }
  } else {
    const ox = lx - px;
    const oy = ly - py;
    const distance = Math.hypot(ox, oy);
    depth = circle.r - distance;
    if (depth <= 0) return null;
    nx = ox / distance;
    ny = oy / distance;
  }
  return { nx: c * nx - s * ny, ny: s * nx + c * ny, points: [point(box.x + c * px - s * py, box.y + s * px + c * py, depth)] };
}

function corners(box: Body) {
  const c = Math.cos(box.a);
  const s = Math.sin(box.a);
  return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => {
    const x = i * box.hw;
    const y = j * box.hh;
    return [box.x + c * x - s * y, box.y + s * x + c * y] as [number, number];
  });
}

/** Separating axes, then the incident edge clipped against the reference face. */
function boxBox(a: Body, b: Body): Contact | null {
  let best = Infinity;
  let reference = a;
  let nx = 0;
  let ny = 0;
  const cornersA = corners(a);
  const cornersB = corners(b);
  for (const box of [a, b]) {
    const other = box === a ? cornersB : cornersA;
    const c = Math.cos(box.a);
    const s = Math.sin(box.a);
    for (const [ax, ay, half] of [[c, s, box.hw], [-c, -s, box.hw], [-s, c, box.hh], [s, -c, box.hh]]) {
      let low = Infinity;
      for (const [x, y] of other) low = Math.min(low, (x - box.x) * ax + (y - box.y) * ay);
      const depth = half - low;
      if (depth <= -MARGIN) return null;
      // Prefer the first body's faces, so resting stacks don't flip between the two.
      if (depth < best - (box === b ? 0.006 : 0)) {
        best = depth;
        reference = box;
        nx = ax;
        ny = ay;
      }
    }
  }
  const incident = reference === a ? cornersB : cornersA;
  let edge = 0;
  let low = Infinity;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = incident[i];
    const [x2, y2] = incident[(i + 1) % 4];
    const value = (x1 + x2 - 2 * reference.x) * nx + (y1 + y2 - 2 * reference.y) * ny;
    if (value < low) {
      low = value;
      edge = i;
    }
  }
  const alongX = Math.abs(nx * Math.cos(reference.a) + ny * Math.sin(reference.a)) > 0.5;
  const half = alongX ? reference.hh : reference.hw;
  const face = alongX ? reference.hw : reference.hh;
  const [tx, ty] = [-ny, nx];
  const side = ([x, y]: [number, number]) => (x - reference.x) * tx + (y - reference.y) * ty;
  let p = incident[edge];
  let q = incident[(edge + 1) % 4];
  for (const sign of [1, -1]) {
    const dp = sign * side(p) - half;
    const dq = sign * side(q) - half;
    if (dp > 0 && dq > 0) return null;
    if (dp > 0 || dq > 0) {
      const t = dp / (dp - dq);
      const cut: [number, number] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      if (dp > 0) p = cut;
      else q = cut;
    }
  }
  const points: Point[] = [];
  for (const [x, y] of [p, q]) {
    const depth = face - ((x - reference.x) * nx + (y - reference.y) * ny);
    if (depth > -MARGIN) points.push(point(x, y, depth));
  }
  if (!points.length) return null;
  const flip = reference === a ? 1 : -1;
  return { a, b, nx: nx * flip, ny: ny * flip, points };
}

const mass = (body: Body) => (body.asleep ? 0 : body.im);
const spin = (body: Body) => (body.asleep ? 0 : body.ii);

function apply(contact: Contact, p: Point, ix: number, iy: number) {
  const { a, b } = contact;
  a.vx -= ix * mass(a);
  a.vy -= iy * mass(a);
  a.w -= ((p.x - a.x) * iy - (p.y - a.y) * ix) * spin(a);
  b.vx += ix * mass(b);
  b.vy += iy * mass(b);
  b.w += ((p.x - b.x) * iy - (p.y - b.y) * ix) * spin(b);
}

function prepare(contact: Contact, inverse: number) {
  const { a, b, nx, ny } = contact;
  const sum = mass(a) + mass(b);
  for (const p of contact.points) {
    const [ax, ay, bx, by] = [p.x - a.x, p.y - a.y, p.x - b.x, p.y - b.y];
    const an = ax * ny - ay * nx;
    const bn = bx * ny - by * nx;
    const at = ax * nx + ay * ny;
    const bt = bx * nx + by * ny;
    p.mn = 1 / (sum + an * an * spin(a) + bn * bn * spin(b) || 1);
    p.mt = 1 / (sum + at * at * spin(a) + bt * bt * spin(b) || 1);
    // Apart: may close the gap this step but no further. Overlapping: pushed out gently.
    p.bias = p.depth < 0 ? p.depth * inverse : Math.min(BETA * inverse * Math.max(0, p.depth - SLOP), 6);
    const speed = (b.vx - b.w * by - a.vx + a.w * ay) * nx + (b.vy + b.w * bx - a.vy - a.w * ax) * ny;
    p.rest = speed < -1.6 && p.depth > 0 ? -speed * Math.max(a.bounce, b.bounce) : 0;
  }
}

function solve(contact: Contact) {
  const { a, b, nx, ny } = contact;
  const friction = Math.sqrt(a.friction * b.friction);
  for (const p of contact.points) {
    let vx = b.vx - b.w * (p.y - b.y) - a.vx + a.w * (p.y - a.y);
    let vy = b.vy + b.w * (p.x - b.x) - a.vy - a.w * (p.x - a.x);
    const before = p.pn;
    p.pn = Math.max(0, before + p.mn * ((p.rest || p.bias) - (vx * nx + vy * ny)));
    apply(contact, p, nx * (p.pn - before), ny * (p.pn - before));
    vx = b.vx - b.w * (p.y - b.y) - a.vx + a.w * (p.y - a.y);
    vy = b.vy + b.w * (p.x - b.x) - a.vy - a.w * (p.x - a.x);
    if (a.belt || b.belt) {
      vx += b.belt * Math.cos(b.a) - a.belt * Math.cos(a.a);
      vy += b.belt * Math.sin(b.a) - a.belt * Math.sin(a.a);
    }
    const old = p.pt;
    const limit = friction * p.pn;
    p.pt = Math.max(-limit, Math.min(limit, old - p.mt * (-vx * ny + vy * nx)));
    apply(contact, p, -ny * (p.pt - old), nx * (p.pt - old));
  }
}

/** A value that knows where it is going. Damping of 1 settles without passing the target, less overshoots. */
export class Spring {
  velocity = 0;
  value: number;
  stiffness: number;
  damping: number;
  constructor(value: number, stiffness = 48, damping = 0.82) {
    this.value = value;
    this.stiffness = stiffness;
    this.damping = damping;
  }
  to(target: number, dt: number) {
    const steps = Math.max(1, Math.ceil(dt / 0.012));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.velocity += ((target - this.value) * this.stiffness - this.velocity * 2 * this.damping * Math.sqrt(this.stiffness)) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
  set(value: number) {
    this.value = value;
    this.velocity = 0;
  }
}
