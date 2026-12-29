import * as THREE from "three";
import { atlas, type Atlas, blockGeometry, fit, font, instances, place, prints, random } from "../story/kit";
import type { Body } from "../story/physics";

export const names = [
  "payments", "payments_v2", "payments_final", "tmp_final_v2", "txn_fct", "txn_fct_old", "mrch_mstr", "rfnd_log_new", "cust_dim", "cust_dim_2", "do_not_use", "test_123",
  "stlmt_btch", "daily_agg", "daily_agg_new", "events_raw", "events_raw2", "ask_ravi", "kyc_status", "offers", "offers_tmp", "wallet_ldgr", "bank_codes", "city_map",
  "audit_log", "copy_of_copy", "monthly_rpt", "device_info", "upi_handle", "fraud_flag", "tickets", "sms_log", "tmp_tmp", "final_final", "refunds_old_bkp", "new_col",
];
export const cellOf = (name: string) => names.indexOf(name);

/** Brown board with its corrugation showing, drawn once. */
export function cardboard() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 256, 256);
  const seed = random(77);
  for (let x = 0; x < 256; x += 8) {
    c.fillStyle = `rgba(90,50,10,${0.05 + seed() * 0.05})`;
    c.fillRect(x, 0, 3, 256);
  }
  for (let i = 0; i < 900; i++) {
    c.fillStyle = seed() > 0.5 ? "rgba(80,45,10,.11)" : "rgba(255,255,255,.2)";
    c.fillRect(seed() * 256, seed() * 256, 1 + seed() * 9, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** A shipping label, slightly crooked, with a barcode nobody has ever scanned. */
export function label(c: CanvasRenderingContext2D, name: string, w: number, h: number, seed: () => number, big = false) {
  c.save();
  c.translate(w / 2, h / 2);
  c.rotate((seed() - 0.5) * 0.05);
  c.fillStyle = "#fffdf6";
  c.beginPath();
  c.roundRect(-w * 0.45, -h * 0.4, w * 0.9, h * 0.8, 10);
  c.fill();
  c.fillStyle = "#1d1a2b";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = big ? font(h * 0.36, 800) : font(h * 0.27, 500, true);
  fit(c, name, 0, big ? -h * 0.06 : -h * 0.1, w * 0.8);
  let x = -w * 0.36;
  while (x < w * 0.36) {
    const bar = 1 + seed() * 5;
    c.fillRect(x, h * 0.16, bar, h * 0.15);
    x += bar + 2 + seed() * 5;
  }
  c.restore();
}

export function labels(list: string[] = names, big = false) {
  const seed = random(4242);
  return atlas(list.length, [384, 224], (c, i, w, h) => label(c, list[i], w, h, seed, big));
}

export type Size = [w: number, h: number, d: number];
type Item = { body: Body; z: number; cell: number };

/** Every loose box of one size: board, a strip of tape and a label. */
export class Boxes {
  items: Item[] = [];
  private board: THREE.InstancedMesh;
  private tape: THREE.InstancedMesh;
  private print: THREE.InstancedMesh;
  private size: Size;

  constructor(group: THREE.Group, size: Size, items: Item[], sheet: Atlas, texture: THREE.Texture, tints = ["#d9a566", "#cf9857", "#e2b47a", "#c48f50"]) {
    this.size = size;
    this.items = items;
    const [w, h, d] = size;
    this.board = instances(blockGeometry(w, h, d, 0.035), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.92 }), items.length, items.map((_, i) => tints[(i * 7) % tints.length]));
    this.tape = instances(new THREE.BoxGeometry(Math.min(0.3, w * 0.2), h + 0.012, d + 0.012), new THREE.MeshStandardMaterial({ color: "#f0dcae", roughness: 0.3 }), items.length);
    this.tape.castShadow = false;
    const wide = Math.min(w * 0.82, h * 1.25);
    this.print = prints(sheet, items.map((item) => item.cell), [wide, wide * (224 / 384)]);
    this.print.receiveShadow = true;
    group.add(this.board, this.tape, this.print);
  }

  draw() {
    this.items.forEach(({ body, z }, i) => {
      const y = body.enabled ? body.y : -99;
      place(this.board, i, body.x, y, z, body.a);
      place(this.tape, i, body.x, y, z, body.a);
      place(this.print, i, body.x, y, z + this.size[2] / 2 + 0.012, body.a);
    });
    for (const mesh of [this.board, this.tape, this.print]) mesh.instanceMatrix.needsUpdate = true;
  }
}

/** A strip of packing tape hung between two points. */
export class Tape {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private position: THREE.BufferAttribute;
  private wide: number;
  private tip: number;
  static readonly SEGMENTS = 18;

  constructor(tint: string, wide: number) {
    const n = Tape.SEGMENTS + 1;
    this.wide = wide;
    // Tipped toward the reader, or it would be seen edge on.
    this.tip = wide * 0.42;
    this.position = new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", this.position);
    const index: number[] = [];
    for (let i = 0; i < Tape.SEGMENTS; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    geometry.setIndex(index);
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: tint, roughness: 0.4, side: THREE.DoubleSide }));
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }

  /** `load` is where along it something heavy stands, 0 to 1, or -1. */
  hang(a: THREE.Vector3Like, b: THREE.Vector3Like, amount: number, load = -1, weight = 0) {
    this.mesh.visible = amount > 0.01;
    if (!this.mesh.visible) return;
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const far = Math.hypot(dx, dy) || 1;
    const [ox, oy] = [(Math.abs(dy) * Math.sign(dy) * this.tip) / far, (-Math.abs(dx) * this.tip) / far];
    for (let i = 0; i <= Tape.SEGMENTS; i++) {
      const t = (i / Tape.SEGMENTS) * amount;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const y = a.y + (b.y - a.y) * t - sag(t, load, weight);
      this.position.setXYZ(i * 2, x, y, z - this.wide / 2);
      this.position.setXYZ(i * 2 + 1, x + ox, y + oy, z + this.wide / 2);
    }
    this.position.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

export function sag(t: number, load: number, weight: number) {
  const slack = 0.42 * t * (1 - t);
  if (load <= 0 || load >= 1) return slack;
  // A weight pulls the strip into two straight runs.
  return slack + weight * (t < load ? t / load : (1 - t) / (1 - load)) * 4 * load * (1 - load);
}
