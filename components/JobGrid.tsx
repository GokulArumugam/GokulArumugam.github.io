"use client";

import { useEffect, useState } from "react";
import styles from "./JobGrid.module.css";

const JOBS = 200;
type State = "running" | "failed" | "restarting";
const jobName = (index: number) => `job_${String(index + 1).padStart(3, "0")}`;
const names = (jobs: number[]) => (jobs.length === 1 ? jobName(jobs[0]) : `${jobs.length} jobs`);

/** A toy version of StreamJobManager: poll, notice what died, restart it. */
export default function JobGrid() {
  const [jobs, setJobs] = useState<State[]>(() => Array(JOBS).fill("running"));
  const [log, setLog] = useState<string[]>(["200 running. Polling YARN."]);
  const [killed, setKilled] = useState(0);

  const write = (line: string) => setLog((lines) => [...lines, line].slice(-4));

  const kill = (targets: number[]) => {
    const alive = targets.filter((index) => jobs[index] === "running");
    if (!alive.length) return;
    setJobs((state) => state.map((job, index) => (alive.includes(index) ? "failed" : job)));
    setKilled((count) => count + alive.length);
    write(`${names(alive)} FAILED`);
  };

  const killSome = (count: number) => {
    const running = jobs.flatMap((job, index) => (job === "running" ? [index] : []));
    kill(running.sort(() => Math.random() - 0.5).slice(0, count));
  };

  useEffect(() => {
    const move = (from: State, to: State, delay: number, line: (moved: number[]) => string) => {
      const matching = jobs.flatMap((job, index) => (job === from ? [index] : []));
      if (!matching.length) return undefined;
      return setTimeout(() => {
        setJobs((state) => state.map((job, index) => (matching.includes(index) && job === from ? to : job)));
        write(line(matching));
      }, delay);
    };
    const timers = [
      move("failed", "restarting", 1600, (moved) => `poll: found ${names(moved)} down, restarting`),
      move("restarting", "running", 1100, (moved) => `${names(moved)} RUNNING`),
    ];
    return () => timers.forEach(clearTimeout);
  }, [jobs]);

  return (
    <div className={styles.demo}>
      <div
        className={styles.grid}
        aria-hidden="true"
        onClick={(event) => {
          const index = (event.target as HTMLElement).dataset.job;
          if (index) kill([Number(index)]);
        }}
      >
        {jobs.map((job, index) => <i key={index} data-job={index} data-state={job} title={jobName(index)} />)}
      </div>
      <div className={styles.side}>
        <div className={styles.actions}>
          <button type="button" onClick={() => killSome(1)}>Kill a job</button>
          <button type="button" onClick={() => killSome(25)}>Kill 25</button>
        </div>
        <p>{killed === 0 ? "Click any square. It can take it." : killed < 60 ? `${killed} killed, 0 people woken up.` : `${killed} killed. Rough day?`}</p>
        <ol className={styles.log} aria-live="polite" aria-label="Job manager log">
          {log.map((line, index) => <li key={`${killed}-${index}-${line}`}>{line}</li>)}
        </ol>
      </div>
    </div>
  );
}
