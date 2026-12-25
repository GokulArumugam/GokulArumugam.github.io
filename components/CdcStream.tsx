"use client";

import { useEffect, useRef } from "react";
import styles from "./CdcStream.module.css";

const SHARDS = 150;
const TABLES = 400;
const LANES = 6;
const BYTES_PER_MS = 3e12 / 86_400_000; // 3 TB a day

type Change = { shard: number; lane: number; table: number; start: number; duration: number; ddl: boolean };

function formatBytes(bytes: number) {
  return bytes < 1e9 ? `${Math.floor(bytes / 1e6)} MB` : `${(bytes / 1e9).toFixed(2)} GB`;
}

/** One dot per shard, one cell per Hive table, and change events moving between them. */
export default function CdcStream() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const opened = performance.now();
    const heat = new Float32Array(TABLES);
    const altered = new Uint8Array(TABLES);
    let changes: Change[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let visible = false;

    const geometry = () => {
      const narrow = width < 620;
      const shardColumns = narrow ? 6 : 10;
      const tableColumns = narrow ? 14 : 20;
      const shardRows = Math.ceil(SHARDS / shardColumns);
      const tableRows = Math.ceil(TABLES / tableColumns);
      const shardStep = Math.min(narrow ? 9 : 28, (height - 8) / shardRows);
      const tableStep = Math.min((width * (narrow ? 0.42 : 0.44)) / tableColumns, (height - 8) / tableRows);
      const left = width - tableColumns * tableStep;
      return {
        shard: (i: number) => ({
          x: (i % shardColumns) * shardStep + shardStep / 2,
          y: (height - shardRows * shardStep) / 2 + Math.floor(i / shardColumns) * shardStep + shardStep / 2,
        }),
        table: (i: number) => ({
          x: left + (i % tableColumns) * tableStep,
          y: (height - tableRows * tableStep) / 2 + Math.floor(i / tableColumns) * tableStep,
        }),
        lane: (i: number) => height * (0.2 + (0.6 * i) / (LANES - 1)),
        shardStep,
        tableStep,
        laneStart: shardColumns * shardStep + (left - shardColumns * shardStep) * 0.28,
        laneEnd: left - (left - shardColumns * shardStep) * 0.24,
      };
    };

    const spawn = (now: number): Change => ({
      shard: Math.floor(Math.random() * SHARDS),
      lane: Math.floor(Math.random() * LANES),
      table: Math.floor(Math.random() * TABLES),
      start: now,
      duration: 1900 + Math.random() * 1100,
      ddl: Math.random() < 0.035,
    });

    const draw = (now: number) => {
      const g = geometry();
      context.clearRect(0, 0, width, height);

      context.fillStyle = "rgba(255,255,255,.42)";
      for (let i = 0; i < SHARDS; i++) {
        const p = g.shard(i);
        context.beginPath();
        context.arc(p.x, p.y, Math.max(1.4, g.shardStep * 0.17), 0, 7);
        context.fill();
      }

      context.strokeStyle = "rgba(255,255,255,.2)";
      context.lineWidth = 1;
      for (let i = 0; i < LANES; i++) {
        context.beginPath();
        context.moveTo(g.laneStart, g.lane(i));
        context.lineTo(g.laneEnd, g.lane(i));
        context.stroke();
      }

      const size = g.tableStep * 0.72;
      for (let i = 0; i < TABLES; i++) {
        const p = g.table(i);
        context.fillStyle = altered[i]
          ? `rgba(255,190,92,${0.45 + heat[i] * 0.55})`
          : `rgba(255,255,255,${0.13 + heat[i] * 0.82})`;
        context.fillRect(p.x, p.y, size, size);
      }

      for (const change of changes) {
        const t = (now - change.start) / change.duration;
        if (t < 0 || t > 1) continue;
        const from = g.shard(change.shard);
        const to = g.table(change.table);
        const laneY = g.lane(change.lane);
        const ease = (v: number) => v * v * (3 - 2 * v);
        let px: number;
        let py: number;
        if (t < 0.3) {
          const k = t / 0.3;
          px = from.x + (g.laneStart - from.x) * k;
          py = from.y + (laneY - from.y) * ease(k);
        } else if (t < 0.7) {
          px = g.laneStart + (g.laneEnd - g.laneStart) * ((t - 0.3) / 0.4);
          py = laneY;
        } else {
          const k = (t - 0.7) / 0.3;
          px = g.laneEnd + (to.x + size / 2 - g.laneEnd) * k;
          py = laneY + (to.y + size / 2 - laneY) * ease(k);
        }
        context.fillStyle = change.ddl ? "#ffbe5c" : "#fff";
        context.fillRect(px - 3, py - 1.5, 6, 3);
      }
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const delta = Math.min(now - last, 60);
      last = now;
      for (let i = 0; i < TABLES; i++) heat[i] *= Math.exp(-delta / 900);
      changes = changes.filter((change) => {
        if (now < change.start + change.duration) return true;
        heat[change.table] = 1;
        altered[change.table] = change.ddl ? 1 : 0;
        return false;
      });
      const target = width < 620 ? 45 : 110;
      if (changes.length < target && Math.random() < 0.8) changes.push(spawn(now));
      draw(now);
    };

    const start = () => {
      if (still || frame || !visible || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const stop = () => { cancelAnimationFrame(frame); frame = 0; };

    const resize = () => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(performance.now());
    };

    // Begin mid-flow, so the picture reads before anything has moved.
    const seeded = performance.now();
    for (let i = 0; i < (still ? 110 : 60); i++) changes.push(spawn(seeded - Math.random() * 1900));
    for (let i = 0; i < TABLES; i++) heat[i] = Math.random() < 0.3 ? Math.random() * 0.8 : 0;

    const count = () => {
      if (counterRef.current) counterRef.current.textContent = formatBytes((performance.now() - opened) * BYTES_PER_MS);
    };
    const counter = setInterval(count, still ? 1000 : 100);

    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    const views = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start(); else stop();
    });
    views.observe(canvas);
    const visibility = () => { if (document.hidden) stop(); else start(); };
    document.addEventListener("visibilitychange", visibility);

    return () => {
      stop();
      clearInterval(counter);
      sizes.disconnect();
      views.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  return (
    <figure className={styles.stream}>
      <div className={styles.labels}>
        <p><strong>150+</strong> MariaDB shards</p>
        <p>Debezium, Kafka, Spark</p>
        <p><strong>400+</strong> Hive tables</p>
      </div>
      <canvas ref={canvasRef} className={styles.canvas} role="img" aria-label="Animation of change events moving from 150 database shards, through Kafka, into 400 Hive tables." />
      <figcaption>
        <span><strong ref={counterRef} className={styles.counter}>0 MB</strong> of changes since you opened this page, give or take. That&rsquo;s 3 TB a day averaged out. Prod doesn&rsquo;t know you&rsquo;re here.</span>
        <span className={styles.key}><i aria-hidden="true" />someone ran an ALTER TABLE</span>
      </figcaption>
    </figure>
  );
}
