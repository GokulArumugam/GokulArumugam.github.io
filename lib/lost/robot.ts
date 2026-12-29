import * as THREE from "three";
import { blockGeometry, clamp, lacquer, sign } from "../story/kit";
import { Spring } from "../story/physics";

export type Mood = "off" | "calm" | "worried" | "sure" | "shocked" | "happy" | "lost";

const paint: Record<Mood, (c: CanvasRenderingContext2D, w: number, h: number, open: number, x: number, y: number) => void> = {
  off: (c, w, h) => { bar(c, w * 0.36, h * 0.5, 34, 5); bar(c, w * 0.64, h * 0.5, 34, 5); },
  calm: (c, w, h, open, x, y) => { for (const s of [0.34, 0.66]) bar(c, w * s + x, h * 0.48 + y, 30, 62 * open); },
  worried: (c, w, h, open, x, y) => {
    for (const s of [0.34, 0.66]) bar(c, w * s + x, h * 0.54 + y, 30, 44 * open);
    line(c, [[w * 0.24, h * 0.3], [w * 0.4, h * 0.2]]);
    line(c, [[w * 0.76, h * 0.3], [w * 0.6, h * 0.2]]);
  },
  sure: (c, w, h, _o, x, y) => {
    for (const s of [0.34, 0.66]) { c.beginPath(); c.arc(w * s + x, h * 0.58 + y, 30, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    line(c, [[w * 0.42, h * 0.8], [w * 0.5, h * 0.84], [w * 0.62, h * 0.74]]);
  },
  shocked: (c, w, h) => {
    for (const s of [0.34, 0.66]) { c.beginPath(); c.arc(w * s, h * 0.44, 25, 0, 7); c.stroke(); }
    c.beginPath(); c.ellipse(w * 0.5, h * 0.82, 11, 15, 0, 0, 7); c.fill();
  },
  happy: (c, w, h, _o, x, y) => {
    for (const s of [0.32, 0.68]) { c.beginPath(); c.arc(w * s + x, h * 0.5 + y, 32, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
    c.beginPath(); c.arc(w * 0.5, h * 0.62, 30, 0.1, Math.PI - 0.1); c.closePath(); c.fill();
  },
  lost: (c, w, h) => {
    c.font = `800 ${h * 0.78}px sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("?", w * 0.5, h * 0.54);
  },
};
function bar(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) / 2);
  c.fill();
}
function line(c: CanvasRenderingContext2D, points: [number, number][]) {
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.stroke();
}

/** One wheel, a spring for a neck, a torch, and a face that hides nothing. */
export class Robot {
  group = new THREE.Group();
  /** Where the torch ends, in world space. */
  tip = new THREE.Vector3();
  mood: Mood = "off";
  private wheel = new THREE.Group();
  private frame = new THREE.Group();
  private head = new THREE.Group();
  private bead = new THREE.Group();
  private coil: THREE.Mesh[] = [];
  private face: { mesh: THREE.Mesh; paint: ReturnType<typeof sign>["paint"] };
  private arms: { upper: THREE.Mesh; lower: THREE.Mesh; elbow: THREE.Mesh; hand: THREE.Group; side: number; x: Spring; y: Spring }[] = [];
  private lean = new Spring(0, 60, 0.32);
  private bob = new Spring(0, 130, 0.22);
  private nodX = new Spring(0, 70, 0.28);
  private nodY = new Spring(0, 120, 0.2);
  private whip = new Spring(0, 150, 0.07);
  private turn = 0;
  private x = 0;
  private speed = 0;
  private blink = 2;
  private open = 1;
  private drawn = "";
  private aim = { x: 1, y: 0.1 };
  private hop = new Spring(0, 150, 0.3);

  constructor() {
    const aqua = lacquer("#3ccfbd", { roughness: 0.36 });
    const deep = lacquer("#178a80", { roughness: 0.4 });
    const milk = lacquer("#fff6e3");
    const dark = lacquer("#171b2b", { roughness: 0.5, clearcoat: 0.4 });
    const steel = new THREE.MeshStandardMaterial({ color: "#aab2c4", metalness: 0.75, roughness: 0.34 });

    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.17, 20, 56), dark);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.26, 40).rotateX(Math.PI / 2), milk);
    this.wheel.add(tyre, hub);
    for (let i = 0; i < 5; i++) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 16).rotateX(Math.PI / 2), deep);
      bolt.position.set(Math.cos((i / 5) * 6.283) * 0.24, Math.sin((i / 5) * 6.283) * 0.24, 0);
      this.wheel.add(bolt);
    }
    this.wheel.position.y = 0.67;

    for (const z of [-0.33, 0.33]) {
      const fork = new THREE.Mesh(blockGeometry(0.2, 0.95, 0.09, 0.04), steel);
      fork.position.set(0, 0.98, z);
      this.frame.add(fork);
    }
    const body = new THREE.Mesh(blockGeometry(1.36, 1.06, 0.98, 0.22), aqua);
    body.position.y = 1.86;
    const plate = sign(0.86, 0.34, 256, (c, w, h) => {
      c.fillStyle = "#fff6e3";
      c.beginPath();
      c.roundRect(0, 0, w, h, 18);
      c.fill();
      c.fillStyle = "#178a80";
      c.font = "700 58px monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("AGENT", w / 2, h * 0.55);
    });
    plate.mesh.position.set(0, 1.84, 0.495);
    const bumper = new THREE.Mesh(blockGeometry(1.44, 0.16, 1.06, 0.07), deep);
    bumper.position.y = 1.42;
    this.frame.add(body, plate.mesh, bumper);
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.042, 10, 28).rotateX(Math.PI / 2), steel);
      this.coil.push(ring);
      this.frame.add(ring);
    }

    const skull = new THREE.Mesh(blockGeometry(1.62, 1.12, 0.96, 0.26), aqua);
    const visor = new THREE.Mesh(blockGeometry(1.34, 0.84, 0.12, 0.05), new THREE.MeshPhysicalMaterial({ color: "#10131f", roughness: 0.18, clearcoat: 1 }));
    visor.position.z = 0.455;
    this.face = sign(1.24, 0.76, 320, () => {});
    const screen = this.face.mesh.material as THREE.MeshStandardMaterial;
    this.face.mesh.material = new THREE.MeshBasicMaterial({ map: screen.map, transparent: true, toneMapped: false });
    this.face.mesh.position.z = 0.522;
    this.head.add(skull, visor, this.face.mesh);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.16, 28).rotateZ(Math.PI / 2), deep);
      ear.position.x = side * 0.86;
      this.head.add(ear);
    }
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, 0.52, 10).translate(0, 0.26, 0), steel);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), lacquer("#ff4d5e"));
    ball.position.y = 0.56;
    this.bead.add(stalk, ball);
    this.bead.position.set(0.42, 0.54, 0);
    this.head.add(this.bead);
    this.frame.add(this.head);

    const bone = new THREE.CylinderGeometry(0.075, 0.075, 1, 12);
    for (const side of [-1, 1]) {
      const upper = new THREE.Mesh(bone, steel);
      const lower = new THREE.Mesh(bone, steel);
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), deep);
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), deep);
      shoulder.position.set(side * 0.7, 2.06, 0.34);
      const hand = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), milk);
      hand.add(palm);
      if (side > 0) {
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.62, 20).rotateZ(-Math.PI / 2).translate(0.2, 0, 0), dark);
        const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.13, 0.26, 24).rotateZ(-Math.PI / 2).translate(0.6, 0, 0), lacquer("#ffd447"));
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.03, 24).rotateZ(-Math.PI / 2).translate(0.735, 0, 0), new THREE.MeshBasicMaterial({ color: "#fff3c4", toneMapped: false }));
        hand.add(grip, bell, lens);
      }
      this.frame.add(upper, lower, elbow, shoulder, hand);
      this.arms.push({ upper, lower, elbow, hand, side, x: new Spring(side * 1.05, 90, 0.5), y: new Spring(1.5, 90, 0.5) });
    }
    this.group.add(this.wheel, this.frame);
    this.group.traverse((child) => { child.castShadow = true; });
    this.face.mesh.castShadow = false;
  }

  jolt(amount = 1) {
    this.hop.velocity += 9 * amount;
    this.nodY.velocity -= 4 * amount;
    this.whip.velocity += 6 * amount;
  }

  /** How high the free hand has to be to carry something overhead. */
  get lift() {
    return this.group.position.y + (3.92 + this.nodY.value * 0.2 + Math.max(0, this.hop.value) * 0.4) * this.group.scale.y;
  }

  update(dt: number, time: number, at: { x: number; y: number; z: number }, look: { x: number; y: number }, pose: { carry: boolean; wave: boolean; rest: boolean; scale: number }) {
    const still = dt === 0;
    const { scale } = pose;
    const velocity = still ? 0 : clamp((at.x - this.x) / dt, -26, 26);
    const pull = velocity - this.speed;
    this.speed = velocity;
    this.turn -= (at.x - this.x) / (0.67 * scale);
    this.x = at.x;
    this.lean.velocity -= clamp(pull, -5, 5) * 0.16;
    this.nodX.velocity -= clamp(pull, -5, 5) * 0.12;
    this.whip.velocity -= clamp(pull, -5, 5) * 0.5;
    const lean = clamp(this.lean.to(clamp(-velocity * 0.022, -0.24, 0.24), dt), -0.45, 0.45);
    const hop = Math.max(0, this.hop.to(0, dt)) * 0.4;
    const idle = still || this.mood === "off" ? 0 : Math.sin(time * 2.1) * 0.02;
    const droop = this.bob.to(this.mood === "off" ? -0.2 : 0, dt);

    this.group.position.set(at.x, at.y + hop, at.z);
    this.group.scale.setScalar(scale);
    this.wheel.rotation.z = this.turn;
    // It balances, so the frame tips around the axle.
    this.frame.rotation.z = lean;
    this.frame.position.set(Math.sin(lean) * 0.67, 0.67 - Math.cos(lean) * 0.67, 0);

    const [lx, ly] = [look.x - at.x, look.y - at.y - 3 * scale];
    const far = Math.hypot(lx, ly) || 1;
    const nx = clamp(this.nodX.to(this.mood === "off" ? 0.1 : clamp(lx / 9, -0.12, 0.12), dt), -0.4, 0.4);
    const ny = this.nodY.to(droop + idle, dt);
    this.head.position.set(nx, 3.2 + ny, 0);
    this.head.rotation.z = -nx * 0.7 + (this.mood === "off" ? -0.16 : this.mood === "lost" ? Math.sin(time * 1.6) * 0.12 : 0);
    const k = still ? 1 : Math.min(1, dt * 7);
    this.head.rotation.y += ((this.mood === "off" ? 0 : clamp(lx / 9, -0.62, 0.62)) - this.head.rotation.y) * k;
    this.head.rotation.x += ((this.mood === "off" ? 0.34 : clamp(-ly / 13, -0.3, 0.34)) - this.head.rotation.x) * k;
    this.bead.rotation.z = clamp(this.whip.to(0, dt) * 0.35, -0.9, 0.9);
    this.coil.forEach((ring, i) => {
      const t = i / (this.coil.length - 1);
      ring.position.set(nx * t * t, 2.42 + (0.26 + ny) * t, 0);
      ring.rotation.z = -nx * t * 0.7;
    });

    const [tx, ty] = [lx / far, clamp(ly / far, -0.82, 0.95)];
    this.aim.x += (tx - this.aim.x) * k;
    this.aim.y += (ty - this.aim.y) * k;
    for (const arm of this.arms) {
      const torch = arm.side > 0;
      let goal: [number, number];
      if (this.mood === "off") goal = [arm.side * 0.95, 1.12];
      else if (torch && pose.rest) goal = [1.2, 1.36 + idle * 2];
      else if (torch) goal = [Math.max(0.55, 0.78 + this.aim.x * 0.9 + Math.max(0, this.aim.y) * 0.42), 1.95 + this.aim.y * 0.8];
      else if (pose.carry) goal = [-0.5, 3.86 + ny];
      else if (pose.wave) goal = [-1.45 + Math.sin(time * 9) * 0.26, 3.1];
      else goal = [-1.1, 1.52 + idle * 3];
      const hx = arm.x.to(goal[0], dt);
      const hy = arm.y.to(goal[1], dt);
      bend(arm, arm.side * 0.7, 2.06, hx, hy);
      if (torch) arm.hand.rotation.z += ((pose.rest ? -1.15 : Math.atan2(this.aim.y, this.aim.x)) - arm.hand.rotation.z) * k;
    }
    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 1.5 + Math.random() * 3;
    this.open += ((this.blink < 0 ? 0.1 : 1) - this.open) * Math.min(1, dt * 30 || 1);
    const [ex, ey] = [clamp(lx / 6, -1, 1) * 14, clamp(-ly / 7, -1, 1) * 9];
    const key = `${this.mood} ${this.open.toFixed(1)} ${Math.round(ex / 2)} ${Math.round(ey / 2)}`;
    if (key !== this.drawn) {
      this.drawn = key;
      this.face.paint((c, w, h) => {
        c.fillStyle = c.strokeStyle = this.mood === "shocked" ? "#ff8d8d" : this.mood === "off" ? "#5a6a7a" : "#ffe489";
        c.lineWidth = 13;
        c.lineCap = c.lineJoin = "round";
        paint[this.mood](c, w, h, this.open, ex, ey);
      });
    }
    this.group.updateMatrixWorld();
    this.arms[1].hand.localToWorld(this.tip.set(0.76, 0, 0));
  }
}

const REACH = 0.72;
function bend(arm: { upper: THREE.Mesh; lower: THREE.Mesh; elbow: THREE.Mesh; hand: THREE.Group; side: number }, sx: number, sy: number, hx: number, hy: number) {
  let [dx, dy] = [hx - sx, hy - sy];
  const d = Math.hypot(dx, dy) || 0.01;
  const reach = Math.min(d, REACH * 1.98);
  dx = (dx / d) * reach;
  dy = (dy / d) * reach;
  const out = Math.sqrt(Math.max(0, REACH * REACH - (reach * reach) / 4)) * arm.side;
  const [ex, ey] = [sx + dx / 2 + (-dy / reach) * -out, sy + dy / 2 + (dx / reach) * -out];
  const z = 0.36;
  const rod = (mesh: THREE.Mesh, x1: number, y1: number, x2: number, y2: number) => {
    mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, z);
    mesh.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2;
    mesh.scale.y = Math.hypot(x2 - x1, y2 - y1);
  };
  rod(arm.upper, sx, sy, ex, ey);
  rod(arm.lower, ex, ey, sx + dx, sy + dy);
  arm.elbow.position.set(ex, ey, z);
  arm.hand.position.set(sx + dx, sy + dy, z + 0.05);
}
