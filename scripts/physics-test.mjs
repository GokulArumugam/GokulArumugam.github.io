// The toy physics, without a browser: things stand, settle, stay in the box and can be dragged.
import assert from "node:assert/strict";
import { Spring, World } from "../lib/story/physics.ts";

const run = (world, seconds) => { for (let i = 0; i < seconds * 60; i++) world.step(1 / 60); };
const floor = () => {
  const world = new World();
  world.box(0, -0.5, 20, 0.5, 0, "static");
  return world;
};

let world = floor();
const stack = Array.from({ length: 5 }, (_, i) => world.box(0, 0.25 + i * 0.52, 0.9, 0.25));
run(world, 4);
assert(Math.abs(stack[4].y - 2.25) < 0.08, `A stack of five stands: ${stack[4].y}`);
assert(stack.every((box) => box.asleep), "and goes to sleep");

world = floor();
for (const side of [-1, 1]) world.box(side * 9.5, 5, 0.5, 20, 0, "static");
let seed = 1;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const heap = Array.from({ length: 70 }, (_, i) => world.box((random() - 0.5) * 15, 2 + i * 0.35, 0.6 + random() * 0.5, 0.27, random() * 3));
const start = performance.now();
run(world, 9);
const cost = (performance.now() - start) / 540;
assert(heap.every((box) => Number.isFinite(box.x) && box.y > 0 && Math.abs(box.x) < 9.2), "A heap stays in its box");
assert(heap.filter((box) => box.asleep).length > 60, "and settles");
assert(cost < 4, `and is cheap: ${cost.toFixed(2)} ms a step`);

world = floor();
const held = world.box(0, 0.3, 0.8, 0.3);
run(world, 1);
world.hold(held, held.x, held.y);
world.drag(3, 4);
run(world, 1.5);
assert(Math.hypot(held.x - 3, held.y - 4) < 0.3, "A dragged box follows the pointer");
world.release();
run(world, 2);
assert(held.y < 0.6, "and falls when let go");

const spring = new Spring(0, 60, 0.4);
let peak = 0;
for (let i = 0; i < 240; i++) peak = Math.max(peak, spring.to(1, 1 / 60));
assert(peak > 1.1 && Math.abs(spring.value - 1) < 0.01, "Springs overshoot once, then settle");
console.log(`Physics passed, ${cost.toFixed(2)} ms a step for a heap of 70`);
