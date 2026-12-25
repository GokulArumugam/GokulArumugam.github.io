"use client";

import { useScene } from "./useScene";
import styles from "./TriageChat.module.css";

type Scene = {
  who: string;
  question: string;
  short: string;
  answer: string;
  sources: string[];
  /** Which marks light up in each source: Slack line, Confluence pages, Grafana. */
  slack: number[];
  pages: number[];
  grafana: boolean;
  chart?: { label: string; values: number[] };
};

const scenes: Scene[] = [
  {
    who: "Backend dev",
    question: "is the orders pipeline stuck or is it just me",
    short: "Is the pipeline stuck?",
    answer: "Not just you. Consumer lag started climbing at 09:40, right after a deploy. Same thing happened last week and restarting the consumer fixed it.",
    sources: ["Slack, last Tuesday", "Grafana, consumer lag"],
    slack: [2, 5],
    pages: [141],
    grafana: true,
    chart: { label: "consumer lag", values: [3, 4, 3, 5, 4, 3, 4, 4, 9, 15, 22, 27, 33, 38] },
  },
  {
    who: "New joiner",
    question: "how do I backfill one day for a table",
    short: "How do I backfill?",
    answer: "There’s a runbook. Clear the partition, then rerun the DAG for that date. Ask the table owner first. The runbook says that part in bold.",
    sources: ["Confluence, backfill runbook"],
    slack: [3],
    pages: [88, 212, 367],
    grafana: false,
  },
  {
    who: "Analyst",
    question: "why is yesterday's number lower than usual",
    short: "Why is the number low?",
    answer: "Yesterday isn’t finished yet. Two late partitions are still loading. Give it an hour before you tell anyone.",
    sources: ["Grafana, rows loaded", "Slack, 3 replies"],
    slack: [1, 6],
    pages: [305],
    grafana: true,
    chart: { label: "rows loaded", values: [36, 37, 35, 38, 36, 37, 36, 38, 37, 36, 37, 35, 31, 21] },
  },
];

const words = (text: string) => text.split(" ");
const timeline = (scene: Scene): [phase: string, ms: number][] => [
  ...words(scene.question).map((_, index): [string, number] => [`type${index}`, 130]),
  ["sent", 600],
  ["redis", 1300],
  ["ollama", 1100],
  ["gpt", 700],
  ...words(scene.answer).map((_, index): [string, number] => [`say${index}`, 75]),
  ["sources", 5200],
];
const timelines = scenes.map(timeline);
const beats = timelines.map((phases) => phases.map(([, ms]) => ms));

// 500 pages, one mark each.
const pagePath = Array.from({ length: 500 }, (_, i) => `M${(i % 50) * 6} ${Math.floor(i / 50) * 6}h4v4h-4z`).join("");
const slackLines = [[0, 92], [18, 130], [18, 74], [0, 146], [18, 108], [18, 150], [0, 66], [18, 120]];
const trace = [22, 20, 23, 19, 21, 18, 22, 20, 17, 21, 19, 8, 12, 18, 20, 19, 22, 18, 21, 20];

function Chart({ label, values }: NonNullable<Scene["chart"]>) {
  const points = values.map((value, index) => `${(index / (values.length - 1)) * 240},${46 - value}`);
  return (
    <svg className={styles.chart} viewBox="-2 0 250 52" role="img" aria-label={`Small chart of ${label}`}>
      <path d="M0 47.5H240" />
      <polyline points={points.join(" ")} pathLength="1" />
      <circle cx="240" cy={46 - values[values.length - 1]} r="3.5" />
    </svg>
  );
}

function Exchange({ scene, said, thinking, done }: { scene: Scene; said: number; thinking: boolean; done: boolean }) {
  return (
    <>
      <div className={styles.message}>
        <span className={styles.avatar} aria-hidden="true">{scene.who[0]}</span>
        <div><strong>{scene.who}</strong><p>{scene.question}</p></div>
      </div>
      {(thinking || said > 0) && (
        <div className={`${styles.message} ${styles.bot}`}>
          <span className={styles.avatar} aria-hidden="true">
            <svg viewBox="0 0 20 20"><path d="M10 2.5V5M4.5 5h11A1.5 1.5 0 0 1 17 6.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 13.5v-7A1.5 1.5 0 0 1 4.5 5ZM7.5 9v2M12.5 9v2" /></svg>
          </span>
          <div>
            <strong>Triage bot</strong>
            {said === 0
              ? <p className={styles.dots} aria-label="Looking"><i /><i /><i /></p>
              : <p>{words(scene.answer).slice(0, said).join(" ")}</p>}
            {done && scene.chart && <Chart {...scene.chart} />}
            {done && <p className={styles.sources}>{scene.sources.map((source) => <span key={source}>{source}</span>)}</p>}
          </div>
        </div>
      )}
    </>
  );
}

/** The on-call bot: a question comes in, three sources get searched, two models take a pass, an answer goes out. */
export default function TriageChat({ children }: { children: React.ReactNode }) {
  const { ref, scene: current, step, select } = useScene<HTMLDivElement>(beats);
  const scene = scenes[current];
  const at = (phase: string) => timelines[current].findIndex(([name]) => name === phase);
  const reached = (phase: string) => step >= at(phase);
  const said = Math.max(0, Math.min(step - at("say0") + 1, words(scene.answer).length));
  const typed = reached("sent") ? "" : words(scene.question).slice(0, step + 1).join(" ");
  const previous = scenes[(current + scenes.length - 1) % scenes.length];
  const found = reached("ollama");
  const searching = reached("redis") && !found;

  return (
    <div className={styles.layout}>
      <div>
        {children}
        <div className={styles.search} data-searching={searching} data-found={found} aria-hidden="true">
          <div>
            <p>Slack threads <span>live</span></p>
            <svg viewBox="0 0 298 46">
              {slackLines.map(([indent, width], index) => (
                <rect key={index} className={scene.slack.includes(index) ? styles.hit : undefined} x={(index >= 4 ? 154 : 0) + indent} y={(index % 4) * 12} width={Math.min(width, 144 - indent)} height="6" rx="3" />
              ))}
            </svg>
          </div>
          <div>
            <p>Confluence <span>500+ pages</span></p>
            <svg viewBox="0 0 298 58">
              <path d={pagePath} />
              {scene.pages.map((page) => <rect key={page} className={styles.hit} x={(page % 50) * 6 - 2} y={Math.floor(page / 50) * 6 - 2} width="8" height="8" rx="1.5" />)}
            </svg>
          </div>
          <div>
            <p>Grafana <span>metrics</span></p>
            <svg viewBox="0 0 298 34">
              <polyline className={scene.grafana ? styles.hitLine : undefined} points={trace.map((value, index) => `${index * 15.6},${value + 4}`).join(" ")} />
            </svg>
          </div>
        </div>
        <ol className={styles.passes} aria-label="Steps">
          {[["redis", "Redis", "retrieval"], ["ollama", "Ollama", "first pass"], ["gpt", "GPT", "second pass"]].map(([phase, name, job]) => (
            <li key={phase} data-on={reached(phase)}><strong>{name}</strong><span>{job}</span></li>
          ))}
        </ol>
      </div>

      <div ref={ref} className={styles.window}>
        <p className={styles.channel}># data-oncall</p>
        <div className={styles.messages}>
          <Exchange scene={previous} said={words(previous.answer).length} thinking={false} done />
          {reached("sent") && <Exchange key={current} scene={scene} said={said} thinking={reached("redis")} done={reached("sources")} />}
        </div>
        <div className={styles.composer}>
          <p aria-hidden="true">
            <span data-empty={typed === ""}>{typed || "Message #data-oncall"}</span>
            <svg viewBox="0 0 20 20" data-on={typed !== ""}><path d="M3.5 10h12M10.5 5l5 5-5 5" /></svg>
          </p>
          <div role="group" aria-label="Ask the bot">
            {scenes.map((item, index) => (
              <button key={item.short} type="button" aria-pressed={index === current} onClick={() => select(index)}>{item.short}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
