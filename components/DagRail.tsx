"use client";

import { useEffect, useState } from "react";
import styles from "./DagRail.module.css";

// The page as a DAG. `lane` 1 is the side branch; `from` lists upstream tasks by index.
const tasks = [
  { id: "top", label: "hello", lane: 0, from: [] },
  { id: "work", label: "phonepe", lane: 0, from: [0] },
  { id: "open-source", label: "open_source", lane: 1, from: [1] },
  { id: "career", label: "career", lane: 0, from: [1] },
  { id: "projects", label: "side_projects", lane: 0, from: [2, 3] },
  { id: "skills", label: "tools", lane: 0, from: [4] },
  { id: "writing", label: "writing", lane: 0, from: [5] },
  { id: "off-the-clock", label: "off_the_clock", lane: 1, from: [6] },
  { id: "contact", label: "say_hi", lane: 0, from: [6, 7] },
] as const;

const ROW = 34;
const x = (lane: number) => 9 + lane * 18;
const y = (row: number) => ROW / 2 + row * ROW;

function edge(from: number, to: number) {
  const [x1, y1, x2, y2] = [x(tasks[from].lane), y(from), x(tasks[to].lane), y(to)];
  if (x1 === x2) return `M${x1} ${y1}V${y2}`;
  // Lane changes happen in the row next to the side branch.
  return x2 > x1
    ? `M${x1} ${y1}C${x1} ${y1 + 20} ${x2} ${y2 - 20} ${x2} ${y2}`
    : `M${x1} ${y1}C${x1} ${y1 + 20} ${x2} ${y1 + 14} ${x2} ${y1 + ROW}V${y2}`;
}

export default function DagRail() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = innerHeight * 0.4;
      let next = 0;
      tasks.forEach((task, index) => {
        const top = document.getElementById(task.id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) next = index;
      });
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) next = tasks.length - 1;
      setCurrent(next);
    };
    const schedule = () => { frame ||= requestAnimationFrame(update); };
    schedule();
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
    };
  }, []);

  const state = (index: number) => (index < current ? "success" : index === current ? "running" : "queued");

  return (
    <nav className={styles.rail} aria-label="Sections">
      <div className={styles.graph}>
        <svg width="36" height={tasks.length * ROW} aria-hidden="true">
          {tasks.flatMap((task, to) => task.from.map((from) => (
            <path key={`${from}-${to}`} d={edge(from, to)} className={to <= current ? styles.edgeDone : styles.edge} />
          )))}
          {tasks.map((task, index) => (
            <rect key={task.id} x={x(task.lane) - 5} y={y(index) - 5} width="10" height="10" rx="3" className={styles[state(index)]} />
          ))}
        </svg>
        <ol>
          {tasks.map((task, index) => (
            <li key={task.id}>
              <a href={`#${task.id}`} aria-current={index === current ? "true" : undefined}>{task.label}</a>
            </li>
          ))}
        </ol>
      </div>
      <p>{current === tasks.length - 1 ? "All tasks done. First try, too." : `${current} of ${tasks.length} tasks done`}</p>
    </nav>
  );
}
