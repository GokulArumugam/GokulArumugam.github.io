"use client";

import { useEffect, useRef } from "react";
import { useScene } from "./useScene";
import styles from "./ContextGraph.module.css";

const SIDE = 20; // 20 x 20 = 400 tables
const concepts = [
  { name: "Refund", x: -0.72, z: 0.14, table: [2, 12] },
  { name: "Payment", x: 0.02, z: 0.02, table: [10, 10] },
  { name: "Merchant", x: 0.72, z: -0.24, table: [17, 6] },
  { name: "Customer", x: -0.18, z: -0.8, table: [8, 2] },
  { name: "Settlement", x: 0.36, z: 0.74, table: [13, 17] },
] as const;
const relations: [number, number][] = [[0, 1], [1, 2], [3, 1], [4, 1], [4, 2]];
const physical = ["rfnd_log_new", "txn_fct", "mrch_mstr"];
const guesses: [number, number][] = [[5, 4], [14, 13], [2, 16], [17, 3], [9, 15], [12, 6]];
const WRONG = guesses[guesses.length - 1];

const modes = [
  { label: "Table names only", phases: ["ask", ...guesses.map((_, index) => `guess${index}`), "answer"] },
  { label: "With the graph", phases: ["ask", "node0", "node1", "node2", "drop", "join", "answer"] },
];
const beats = [
  [900, ...guesses.map(() => 420), 4600],
  [900, 650, 650, 650, 900, 900, 5600],
];

type Look = { concept: number; steps: number[]; drop: number; join: number; guess: number[] };
const targets = (mode: number, step: number): Look => {
  const graph = mode === 1;
  return {
    concept: graph ? 1 : 0,
    steps: [1, 2, 3].map((needed) => (graph && step >= needed ? 1 : 0)),
    drop: graph && step >= 4 ? 1 : 0,
    join: graph && step >= 5 ? 1 : 0,
    guess: guesses.map((_, index) => {
      if (graph || step < index + 1) return 0;
      return index === guesses.length - 1 || step === index + 1 ? 1 : 0.25;
    }),
  };
};

/** Two planes: what the business calls things, floating above the 400 tables that hold them. */
export default function ContextGraph({ children }: { children: React.ReactNode }) {
  const { ref, scene: mode, step, select } = useScene<HTMLDivElement>(beats);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef<Look>(targets(mode, step));
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    target.current = targets(mode, step);
    redraw.current();
  }, [mode, step]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let look = structuredClone(target.current);
    let color: Record<"ink" | "muted" | "line" | "accent" | "surface" | "plane" | "cell" | "warn", string>;
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;

    const readColors = () => {
      const css = getComputedStyle(document.documentElement);
      const get = (name: string) => css.getPropertyValue(name).trim();
      color = { ink: get("--ink"), muted: get("--muted"), line: get("--line-strong"), accent: get("--accent"), surface: get("--surface"), plane: get("--tint"), cell: get("--heat-2"), warn: get("--warn") };
    };

    const draw = (now: number) => {
      const small = width < 460;
      const angle = Math.PI / 4 + (still ? 0 : Math.sin(now / 5200) * 0.16);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const scale = Math.min(width * 0.335, height * 0.4);
      const tilt = small ? 0.6 : 0.46;
      const gap = height - scale * 2.83 * tilt - (small ? 34 : 44);
      const floor = height - scale * 1.415 * tilt - 8;
      const project = (x: number, z: number, level: number) => ({
        x: width / 2 + (x * cos - z * sin) * scale,
        y: floor + (x * sin + z * cos) * scale * tilt - level * gap,
      });
      const cellAt = ([column, row]: readonly [number, number], level = 0) => project(((column + 0.5) / SIDE) * 2 - 1, ((row + 0.5) / SIDE) * 2 - 1, level);
      const plane = (level: number, alpha: number) => {
        context.beginPath();
        for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const p = project(x, z, level);
          context.lineTo(p.x, p.y);
        }
        context.closePath();
        context.globalAlpha = alpha;
        context.fillStyle = color.plane;
        context.fill();
        context.strokeStyle = color.line;
        context.lineWidth = 1;
        context.stroke();
        context.globalAlpha = 1;
      };
      const tile = (cell: readonly [number, number], fill: string, alpha: number, grow = 0.3) => {
        const x = ((cell[0] + 0.5) / SIDE) * 2 - 1;
        const z = ((cell[1] + 0.5) / SIDE) * 2 - 1;
        const r = grow / SIDE * 2;
        context.beginPath();
        for (const [dx, dz] of [[-r, -r], [r, -r], [r, r], [-r, r]]) {
          const p = project(x + dx, z + dz, 0);
          context.lineTo(p.x, p.y);
        }
        context.closePath();
        context.globalAlpha = alpha;
        context.fillStyle = fill;
        context.fill();
        context.globalAlpha = 1;
      };
      const line = (a: { x: number; y: number }, b: { x: number; y: number }, stroke: string, lineWidth: number, alpha: number, amount = 1, dash: number[] = []) => {
        if (alpha <= 0.01 || amount <= 0.01) return;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(a.x + (b.x - a.x) * amount, a.y + (b.y - a.y) * amount);
        context.globalAlpha = alpha;
        context.strokeStyle = stroke;
        context.lineWidth = lineWidth;
        context.setLineDash(dash);
        context.stroke();
        context.setLineDash([]);
        context.globalAlpha = 1;
      };
      const label = (text: string, p: { x: number; y: number }, font: string, fill: string, ink: string, alpha: number) => {
        if (alpha <= 0.01) return;
        context.globalAlpha = alpha;
        context.font = font;
        const w = context.measureText(text).width + 16;
        const x = Math.max(1, Math.min(width - w - 1, p.x - w / 2));
        context.beginPath();
        context.roundRect(x, p.y - 12, w, 24, 6);
        context.fillStyle = fill;
        context.fill();
        context.strokeStyle = fill === color.surface ? color.line : fill;
        context.lineWidth = 1;
        context.stroke();
        context.fillStyle = ink;
        context.textAlign = "left";
        context.textBaseline = "middle";
        context.fillText(text, x + 8, p.y + 0.5);
        context.globalAlpha = 1;
      };

      const family = getComputedStyle(canvas);
      const sans = `600 ${small ? 12 : 13}px ${family.fontFamily}`;
      const mono = `500 ${small ? 11 : 12}px ${family.getPropertyValue("--font-mono")}`;

      context.clearRect(0, 0, width, height);
      plane(0, 0.75);
      for (let i = 0; i < SIDE * SIDE; i++) tile([i % SIDE, Math.floor(i / SIDE)], color.cell, 0.4);

      guesses.forEach((cell, index) => {
        tile(cell, color.warn, look.guess[index], 0.55);
        if (index) line(cellAt(guesses[index - 1]), cellAt(cell), color.warn, 1.5, look.guess[index] * 0.8, 1, [4, 4]);
      });
      label("refunds_old_bkp", { x: cellAt(WRONG).x, y: cellAt(WRONG).y - 26 }, mono, color.warn, "#0f1b33", look.guess[guesses.length - 1]);

      // Joins between the real tables.
      line(cellAt(concepts[0].table), cellAt(concepts[1].table), color.accent, 2.5, 1, look.join);
      line(cellAt(concepts[1].table), cellAt(concepts[2].table), color.accent, 2.5, 1, look.join);

      concepts.forEach((concept, index) => {
        const lit = index < 3 ? look.steps[index] : 0;
        const top = project(concept.x, concept.z, 1);
        const bottom = cellAt(concept.table);
        line(top, bottom, color.line, 1, look.concept * 0.8, 1, [2, 5]);
        if (index < 3) {
          line(top, bottom, color.accent, 2, lit, look.drop);
          tile(concept.table, color.accent, look.drop, 0.6);
        }
      });

      plane(1, 0.24 + look.concept * 0.38); // Without the graph, the layer is there but empty.
      relations.forEach(([from, to], index) => {
        const a = project(concepts[from].x, concepts[from].z, 1);
        const b = project(concepts[to].x, concepts[to].z, 1);
        line(a, b, color.line, 1.5, look.concept);
        if (index < 2) line(a, b, color.accent, 3, 1, look.steps[index + 1]);
      });
      concepts.forEach((concept, index) => {
        const lit = index < 3 && look.steps[index] > 0.5;
        label(concept.name, project(concept.x, concept.z, 1), sans, lit ? color.accent : color.surface, lit ? color.surface : color.ink, look.concept);
      });
      physical.forEach((name, index) => {
        const p = cellAt(concepts[index].table);
        label(name, { x: p.x, y: p.y + (index === 1 ? 24 : 20) }, mono, color.surface, color.ink, look.drop);
      });
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const k = 1 - Math.exp(-Math.min(now - last, 60) / 170);
      last = now;
      const goal = target.current;
      const toward = (from: number, to: number) => from + (to - from) * k;
      look = {
        concept: toward(look.concept, goal.concept),
        drop: toward(look.drop, goal.drop),
        join: toward(look.join, goal.join),
        steps: look.steps.map((value, index) => toward(value, goal.steps[index])),
        guess: look.guess.map((value, index) => toward(value, goal.guess[index])),
      };
      draw(now);
    };

    const resize = () => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(performance.now());
    };

    readColors();
    if (still) redraw.current = () => { look = structuredClone(target.current); draw(0); };
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    const theme = new MutationObserver(() => { readColors(); draw(performance.now()); });
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    const views = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !still) { last = performance.now(); frame = requestAnimationFrame(tick); }
    });
    views.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      theme.disconnect();
      views.disconnect();
    };
  }, []);

  const answered = step === modes[mode].phases.length - 1;

  return (
    <div ref={ref} className={styles.layout}>
      <div className={styles.copy}>{children}</div>
      <canvas ref={canvasRef} className={styles.canvas} role="img" aria-label="Animation: a layer of business terms such as refund, payment and merchant sits above a grid of 400 tables. The agent follows the terms down to the three tables it needs." />
      <div className={styles.side}>
        <div className={styles.modes} role="group" aria-label="What the agent is given">
          {modes.map((item, index) => (
            <button key={item.label} type="button" aria-pressed={index === mode} onClick={() => select(index)}>{item.label}</button>
          ))}
        </div>
        <p className={styles.question}>Which merchants have the most failed refunds?</p>
        {mode === 0 ? (
          <ul className={styles.notes}>
            <li data-on={step >= 1}>Here are 400 table names. Good luck.</li>
            <li data-on={step >= guesses.length}><code>refunds_old_bkp</code> has &ldquo;refunds&rdquo; in it, so it must be that one.</li>
          </ul>
        ) : (
          <ul className={styles.notes}>
            <li data-on={step >= 1}><b>Refund</b> lives in <code>rfnd_log_new</code>, where status 7 means failed. Obviously.</li>
            <li data-on={step >= 2}><b>Payment</b> is <code>txn_fct</code>, joined on <code>txn_id</code></li>
            <li data-on={step >= 3}><b>Merchant</b> is <code>mrch_mstr</code>, joined on <code>mid</code></li>
          </ul>
        )}
        <p className={styles.verdict} data-on={answered} data-wrong={answered && mode === 0}>
          {!answered ? "Looking for the right table" : mode === 0 ? "“Good news, zero failed refunds.” That table stopped updating in 2023." : "Three tables, two joins, and an answer you can check."}
        </p>
      </div>
    </div>
  );
}
