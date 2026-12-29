import * as THREE from "three";
import { Everyone, type Floor, H, Jobs, Map3D, Pipeline, type Pointer, type Spot, type Stage, Street, Tools, Warehouse } from "./floors";
import { clamp, Row, smooth } from "./kit";

type Slot = { key: string; element: HTMLElement; pin: HTMLElement; beats: { element: HTMLElement; from: number; to: number }[]; floor?: Floor; y: number; p: number };

export type Hooks = {
  /** Fires when the payment reaches a new floor. */
  floor(key: string): void;
  fallen(total: number): void;
};

/** What the lacquer reflects: a dim room with a big window and two strip lights, so shine has a shape. */
function studio() {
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

/**
 * One fixed canvas behind the page. Each `[data-floor]` section has a floor of the building that is locked to the
 * section's own pixels, so the painted background, the words and the toys move as one.
 */
export class Engine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(24, 1, 1, 80);
  private sun = new THREE.DirectionalLight("#fff6e6", 2.7);
  private torch = new THREE.SpotLight("#ffe2ad", 0, 40, 0.36, 0.75, 1.1);
  private shade: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;
  private slots: Slot[];
  private stage!: Stage;
  private holes!: { street: number; everyone: number; pipeline: number; jobs: number; warehouse: number };
  private token!: Row;
  private pointer: Pointer = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, inside: false };
  private held: Floor | null = null;
  private frame = 0;
  private last = 0;
  private time = 0;
  private current = "";
  private drawn = "";
  private unit = 1;
  private slow = 0;
  private count = 0;
  private quality = 1;
  private cleanup: (() => void)[] = [];
  private canvas: HTMLCanvasElement;
  private hooks: Hooks;
  private root: HTMLElement;
  private logos: Stage["logos"];
  private still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(canvas: HTMLCanvasElement, root: HTMLElement, logos: Stage["logos"], hooks: Hooks) {
    this.canvas = canvas;
    this.root = root;
    this.logos = logos;
    this.hooks = hooks;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.LinearToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.localClippingEnabled = true;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(studio(), 0.02).texture;
    pmrem.dispose();

    this.sun.position.set(-7, 11, 15);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 5;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.ShadowMaterial({ opacity: 0.17 }));
    this.shade.position.z = -2.6;
    this.shade.receiveShadow = true;
    this.scene.add(this.sun, this.sun.target, this.torch, this.torch.target, this.shade);

    this.slots = [...root.querySelectorAll<HTMLElement>("[data-floor]")].map((element) => ({
      key: element.dataset.floor!,
      element,
      pin: element.firstElementChild as HTMLElement,
      beats: [...element.querySelectorAll<HTMLElement>("[data-beat]")].map((beat) => {
        const [from, to] = beat.dataset.beat!.split(",").map(Number);
        return { element: beat, from, to };
      }),
      y: 99,
      p: 0,
    }));
    this.measure();
    this.listen();
    this.step(0);
    this.render();
    this.frame = requestAnimationFrame(this.tick);
    this.buildLater();
  }

  /* Layout */

  private measure() {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const pin = this.slots[0].pin.clientHeight || height;
    this.unit = H / pin;
    const W = width * this.unit;
    const portrait = W < 11;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, portrait ? 2 : 1.75) * this.quality);
    this.renderer.setSize(width, height, false);
    const view = height * this.unit;
    this.camera.aspect = width / height;
    this.camera.position.z = view / 2 / Math.tan((this.camera.fov * Math.PI) / 360);
    this.camera.far = this.camera.position.z + 12;
    this.camera.updateProjectionMatrix();
    const box = this.sun.shadow.camera;
    box.left = -W / 2 - 3;
    box.right = W / 2 + 3;
    box.top = view / 2 + 4;
    box.bottom = -view / 2 - 4;
    box.near = 1;
    box.far = 40;
    box.updateProjectionMatrix();
    if (this.stage && Math.abs(W - this.stage.W) / this.stage.W < 0.02) return;

    for (const slot of this.slots) this.drop(slot);
    if (this.token) this.scene.remove(this.token.group);
    this.stage = { W, portrait, still: this.still, small: width < 1100, logos: this.logos };
    this.token = new Row(portrait ? 0.4 : 0.56);
    this.scene.add(this.token.group);
    this.holes = portrait
      ? { street: W * 0.07, everyone: -W / 2 + 0.9, pipeline: -W / 2 + 0.75, jobs: W * 0.3, warehouse: 0 }
      : { street: W * 0.265, everyone: W * 0.02, pipeline: W * 0.02 - 0.2, jobs: W * 0.4, warehouse: W * 0.12 };
  }

  private build(slot: Slot) {
    const { stage, holes } = this;
    const r = this.token.radius;
    const make: Record<string, () => Floor> = {
      street: () => new Street(stage, false, r),
      everyone: () => new Everyone(stage, holes.street, holes.everyone, r),
      pipeline: () => new Pipeline(stage, holes.everyone, holes.pipeline, r),
      jobs: () => new Jobs(stage, holes.pipeline, holes.jobs, r),
      warehouse: () => new Warehouse(stage, holes.jobs, holes.warehouse),
      map: () => new Map3D(stage, holes.warehouse, r),
      tools: () => new Tools(stage),
      end: () => new Street(stage, true, r),
    };
    slot.floor = make[slot.key]();
    slot.floor.group.visible = false;
    if (slot.floor instanceof Jobs) slot.floor.onFall = (total) => this.hooks.fallen(total);
    this.scene.add(slot.floor.group);
    return slot.floor;
  }

  /** Floors further down are put together between frames, so the first one is never held up. */
  private buildLater() {
    const next = () => {
      const slot = this.slots.find((candidate) => !candidate.floor);
      if (!slot || !this.frame) return;
      const floor = this.build(slot);
      this.renderer.compile(floor.group, this.camera, this.scene);
      setTimeout(next, 60);
    };
    setTimeout(next, 350);
  }

  private drop(slot: Slot) {
    if (!slot.floor) return;
    this.scene.remove(slot.floor.group);
    slot.floor.group.traverse((child) => {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      for (const material of [mesh.material].flat()) if (material) {
        (material as THREE.MeshStandardMaterial).map?.dispose();
        material.dispose();
      }
    });
    slot.floor = undefined;
  }

  /* Input */

  private listen() {
    const on = <K extends keyof WindowEventMap>(name: K, handler: (event: WindowEventMap[K]) => void, options?: AddEventListenerOptions) => {
      window.addEventListener(name, handler, options);
      this.cleanup.push(() => window.removeEventListener(name, handler, options));
    };
    const move = (event: PointerEvent) => {
      const x = (event.clientX - this.canvas.clientWidth / 2) * this.unit;
      const y = (this.canvas.clientHeight / 2 - event.clientY) * this.unit;
      if (!this.pointer.inside) Object.assign(this.pointer, { px: x, py: y });
      Object.assign(this.pointer, { x, y, inside: true });
    };
    const over = () => this.slots.find((slot) => slot.floor && Math.abs(this.pointer.y - slot.y) < H / 2);
    on("pointermove", move, { passive: true });
    on("pointerdown", (event) => {
      move(event);
      if (event.button !== 0 || (event.target as Element).closest?.("a,button,input,textarea,summary,video,[data-solid]")) return;
      const slot = over();
      if (!slot?.floor?.grab) return;
      const took = slot.floor.grab(this.pointer.x, this.pointer.y - slot.y);
      if (event.pointerType === "mouse" && took) {
        this.held = slot.floor;
        this.root.dataset.holding = "";
        event.preventDefault();
      } else if (took) {
        // A finger has to be able to scroll, so a tap is a flick upward.
        slot.floor.release?.();
        slot.floor.world?.push(this.pointer.x, this.pointer.y - slot.y, 0, 15, 1.2, 1);
      }
    });
    on("selectstart" as keyof WindowEventMap, (event) => { if (this.held) event.preventDefault(); });
    const up = () => {
      this.held?.release?.();
      this.held = null;
      delete this.root.dataset.holding;
    };
    on("pointerup", (event) => {
      up();
      if (event.pointerType !== "mouse") this.pointer.inside = false;
    });
    on("pointercancel", () => { up(); this.pointer.inside = false; });
    on("blur", up);
    const leave = () => { this.pointer.inside = false; };
    document.documentElement.addEventListener("mouseleave", leave);
    this.cleanup.push(() => document.documentElement.removeEventListener("mouseleave", leave));

    let waiting = 0;
    const sizes = new ResizeObserver(() => {
      clearTimeout(waiting);
      waiting = window.setTimeout(() => { this.measure(); }, 120);
    });
    sizes.observe(this.canvas);
    this.cleanup.push(() => { sizes.disconnect(); clearTimeout(waiting); });
    const hidden = () => { this.last = 0; };
    document.addEventListener("visibilitychange", hidden);
    this.cleanup.push(() => document.removeEventListener("visibilitychange", hidden));
  }

  act(key: string, name: string) {
    this.slots.find((slot) => slot.key === key)?.floor?.act?.(name);
    if (name === "pay") this.token.bump(1.6);
  }

  /* Frame */

  /** Reads the page, then moves everything. Split from drawing so tests can run it without a GPU. */
  step(dt: number) {
    this.time += dt;
    const middle = this.canvas.clientHeight / 2;
    let dark = 0;
    let live = 0;
    for (const slot of this.slots) {
      const rect = slot.pin.getBoundingClientRect();
      const outer = slot.element.getBoundingClientRect();
      slot.y = (middle - (rect.top + rect.height / 2)) * this.unit;
      const travel = outer.height - rect.height;
      slot.p = travel > 1 ? clamp(-outer.top / travel) : clamp(0.5 - outer.top / rect.height / 2);
      const near = Math.abs(slot.y) < H * 1.02;
      if (near && !slot.floor) this.build(slot);
      if (slot.floor) {
        slot.floor.group.visible = near;
        slot.floor.group.position.y = slot.y;
        slot.floor.ceiling.constant = slot.y + H / 2;
      }
      if (near) live++;
      if (near && slot.floor?.dark) {
        dark = smooth(clamp(1.35 - (Math.abs(slot.y) / H) * 1.35));
        const at = slot.floor.torch!;
        this.torch.position.set(at.x * 0.8, slot.y + at.y + 1.6, 11);
        this.torch.target.position.set(at.x, slot.y + at.y, 0);
      }
      for (const beat of slot.beats) beat.element.toggleAttribute("data-on", slot.p >= beat.from && slot.p < beat.to);
    }

    if (dt > 0) {
      const { pointer } = this;
      pointer.vx = clamp(pointer.vx * 0.4 + ((pointer.x - pointer.px) / dt) * 0.6, -40, 40);
      pointer.vy = clamp(pointer.vy * 0.4 + ((pointer.y - pointer.py) / dt) * 0.6, -40, 40);
    }

    const spot = this.locate();
    if (spot && !spot.hidden) {
      const look = this.pointer.inside ? this.pointer : { x: spot.x - 2, y: spot.y + 1 };
      if (!this.token.group.visible) this.token.jump(spot.x, spot.y);
      this.token.group.visible = true;
      this.token.update(spot, look, dt, this.still);
    } else this.token.group.visible = false;

    const at = this.token.at;
    for (const slot of this.slots) {
      if (!slot.floor?.group.visible) continue;
      const pointer = { ...this.pointer, y: this.pointer.y - slot.y, py: this.pointer.py - slot.y };
      if (this.held === slot.floor) slot.floor.drag?.(pointer.x, pointer.y);
      slot.floor.update(this.still ? 0 : dt, this.still ? 0 : this.time, slot.p, pointer, { ...at, y: at.y - slot.y });
    }
    this.pointer.px = this.pointer.x;
    this.pointer.py = this.pointer.y;

    this.scene.environmentIntensity = 0.95 * (1 - dark) + 0.05 * dark;
    this.sun.intensity = 2.7 * (1 - dark) + 0.05 * dark;
    this.torch.intensity = 95 * dark;
    this.shade.material.opacity = 0.2 * (1 - dark);
    this.canvas.style.visibility = live ? "visible" : "hidden";
    return live > 0;
  }

  /** Where the payment should be in the world right now, including between floors. */
  private locate(): Spot | null {
    let best = this.slots[0];
    for (const slot of this.slots) if (Math.abs(slot.y) < Math.abs(best.y)) best = slot;
    if (Math.abs(best.y) > H * 0.98 || !best.floor) return null;
    const index = this.slots.indexOf(best);
    const [from, to] = best.y > 0.01 ? [best, this.slots[index + 1]] : best.y < -0.01 ? [this.slots[index - 1], best] : [best, undefined];
    if (this.current !== best.key) {
      this.current = best.key;
      this.hooks.floor(best.key);
    }
    const here = best.floor.row(best.p);
    // Falling through the gap, if the two floors really are next to each other.
    if (from?.floor && to?.floor && Math.abs(from.y - to.y - H) < 0.2) {
      const q = clamp(from.y / H);
      const a = from.floor.row(1);
      const b = to.floor.row(0);
      if (a.hidden || b.hidden) return null;
      const k = q * q * (3 - 2 * q);
      return { x: a.x + (b.x - a.x) * k, y: from.y + a.y + (to.y + b.y - from.y - a.y) * k, z: (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * k, scale: a.scale };
    }
    return { ...here, y: here.y + best.y };
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    if (document.hidden) return;
    // With reduced motion the picture only changes when the page does.
    if (this.still) {
      const view = `${scrollY} ${this.stage.W} ${this.slots.filter((slot) => slot.floor).length} ${document.documentElement.scrollHeight}`;
      if (view === this.drawn) return;
      this.drawn = view;
    }
    const elapsed = this.last ? (now - this.last) / 1000 : 1 / 60;
    this.last = now;
    if (this.step(clamp(elapsed, 1 / 240, 1 / 32))) {
      this.render();
      this.adapt(elapsed);
    }
  };

  /** Drops resolution, then shadows, if the machine can't keep up. */
  private adapt(elapsed: number) {
    if (elapsed > 0.5) return;
    this.slow += elapsed;
    if (++this.count < 45) return;
    const average = this.slow / this.count;
    this.slow = this.count = 0;
    if (average < 0.024) return;
    if (this.quality > 0.56) {
      this.quality *= 0.8;
      this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75) * this.quality);
      this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false);
      // Resizing wipes the canvas, and an empty one would flash.
      this.render();
    } else if (average > 0.034 && this.sun.shadow.mapSize.x > 1024) {
      this.sun.shadow.mapSize.set(1024, 1024);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    for (const undo of this.cleanup) undo();
    for (const slot of this.slots) this.drop(slot);
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
