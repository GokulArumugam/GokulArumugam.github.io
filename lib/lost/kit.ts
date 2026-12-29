import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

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

/** Painted and polished: a soft body with a hard shine on top. */
export function lacquer(tint: string, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  return new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.16, ...extra });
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
