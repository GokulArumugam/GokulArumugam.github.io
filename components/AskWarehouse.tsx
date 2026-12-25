"use client";

import { useScene } from "./useScene";
import styles from "./AskWarehouse.module.css";

type Candidate = [token: string, percent: number];
type Scene = {
  question: string;
  /** Each generated token, with the ones it beat. */
  sql: { token: string; others: Candidate[]; percent: number }[];
  /** Index of the gate that says no. */
  blocked?: number;
  answer: string;
};

const gates = [
  { name: "Your token", wait: "who is asking?", ok: "it’s really you", no: "not your table" },
  { name: "Read only", wait: "any changes?", ok: "just a SELECT", no: "nice try" },
  { name: "Audit log", wait: "either way", ok: "written down", no: "" },
];

const scenes: Scene[] = [
  {
    question: "Which tables grew the most this week?",
    sql: [
      { token: "SELECT", percent: 91, others: [["WITH", 7], ["DROP", 2]] },
      { token: "name, growth_gb", percent: 74, others: [["*", 22], ["name", 4]] },
      { token: "FROM", percent: 98, others: [[",", 1], ["AS", 1]] },
      { token: "table_stats", percent: 83, others: [["tables", 12], ["stats_old", 5]] },
      { token: "ORDER BY", percent: 69, others: [["WHERE", 27], ["LIMIT", 4]] },
      { token: "growth_gb DESC", percent: 88, others: [["growth_gb", 9], ["name", 3]] },
      { token: "LIMIT 3", percent: 71, others: [["LIMIT 10", 24], [";", 5]] },
    ],
    answer: "payment_events, by a distance. Then audit_log, then tmp_final_v2, which was meant to be temporary.",
  },
  {
    question: "Drop the tables nobody uses",
    sql: [
      { token: "DROP", percent: 62, others: [["SELECT", 33], ["Sure", 5]] },
      { token: "TABLE", percent: 97, others: [["VIEW", 2], ["DATABASE", 1]] },
      { token: "tmp_final_v2", percent: 58, others: [["tmp_final", 31], ["tmp_final_v3", 11]] },
    ],
    blocked: 1,
    answer: "I can’t drop anything. I can tell you who created them, if that helps.",
  },
  {
    question: "Show me customer phone numbers",
    sql: [
      { token: "SELECT", percent: 94, others: [["WITH", 4], ["Hmm", 2]] },
      { token: "phone", percent: 81, others: [["*", 15], ["mobile_no", 4]] },
      { token: "FROM", percent: 98, others: [[",", 1], ["AS", 1]] },
      { token: "customers_raw", percent: 77, others: [["customers", 19], ["users", 4]] },
    ],
    blocked: 0,
    answer: "Your token can’t read customers_raw, so neither can I.",
  },
];

const timeline = (scene: Scene): [phase: string, ms: number][] => [
  ["ask", 700],
  ...scene.sql.map((_, index): [string, number] => [`token${index}`, 620]),
  ["send", 650],
  ["gate0", 520],
  ["gate1", 520],
  ["gate2", 520],
  ...(scene.blocked === undefined ? ([["pass", 600], ["scan", 1100]] as [string, number][]) : []),
  ["answer", 4800],
];
const timelines = scenes.map(timeline);
const beats = timelines.map((phases) => phases.map(([, ms]) => ms));

const COLUMNS = 12;
const CELLS = COLUMNS * 9;
const hits = new Set([17, 29, 30, 41, 54, 66, 67, 78, 91]);

/** A question becomes SQL, one token at a time, and then has to get past the MCP server. */
export default function AskWarehouse() {
  const { ref, scene: current, step, select } = useScene<HTMLDivElement>(beats);
  const scene = scenes[current];
  const reached = (phase: string) => {
    const at = timelines[current].findIndex(([name]) => name === phase);
    return at >= 0 && step >= at;
  };
  const written = Math.min(step, scene.sql.length);
  const latest = scene.sql[Math.max(written - 1, 0)];
  const candidates: Candidate[] = [[latest.token, latest.percent], ...latest.others];
  const refused = scene.blocked !== undefined && reached(`gate${scene.blocked}`);

  const gateState = (index: number) => {
    if (!reached(`gate${index}`)) return "waiting";
    if (index === scene.blocked) return "blocked";
    // The audit log records refusals too. Anything else after a refusal never runs.
    return scene.blocked !== undefined && index > scene.blocked && index !== 2 ? "skipped" : "ok";
  };

  return (
    <div ref={ref} className={styles.demo}>
      <div className={styles.questions} role="group" aria-label="Pick a question">
        {scenes.map((item, index) => (
          <button key={item.question} type="button" aria-pressed={index === current} onClick={() => select(index)}>{item.question}</button>
        ))}
      </div>

      <div className={styles.flow}>
        <div className={styles.stage}>
          <h4>LLM</h4>
          <p className={styles.sql}>
            {scene.sql.slice(0, written).map(({ token }, index) => <span key={`${current}-${index}`}>{token} </span>)}
            <i data-on={!reached("send")} />
          </p>
          <div className={styles.candidates} aria-hidden="true">
            {candidates.map(([token, percent], rank) => (
              <p key={rank} data-picked={rank === 0 && written > 0}>
                <span>{written ? token : "\u00a0"}</span>
                <em><i style={{ transform: `scaleX(${written ? percent / 100 : 0})` }} /></em>
                <b>{written ? `${percent}%` : ""}</b>
              </p>
            ))}
          </div>
        </div>

        <div className={styles.wire} data-on={reached("send")} aria-hidden="true"><i /></div>

        <div className={styles.stage}>
          <h4>MCP server</h4>
          <ol className={styles.gates}>
            {gates.map((gate, index) => {
              const state = gateState(index);
              return (
                <li key={gate.name} data-state={state}>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    {state === "ok" && <path d="M4 8.4 7 11.2 12 5.2" />}
                    {state === "blocked" && <path d="M5 5l6 6M11 5l-6 6" />}
                  </svg>
                  <strong>{gate.name}</strong>
                  <span>{state === "ok" ? gate.ok : state === "blocked" ? gate.no : state === "skipped" ? "no need" : gate.wait}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className={styles.wire} data-on={reached("pass")} data-refused={refused} aria-hidden="true"><i /></div>

        <div className={styles.stage}>
          <h4>Hive</h4>
          <div className={styles.cells} data-scan={reached("scan")} aria-hidden="true">
            {Array.from({ length: CELLS }, (_, index) => (
              <i key={index} data-hit={hits.has(index)} style={{ "--column": index % COLUMNS } as React.CSSProperties} />
            ))}
          </div>
          <p className={styles.hiveNote}>{reached("scan") ? "Reads what it needs." : refused ? "Never heard about it." : "\u00a0"}</p>
        </div>
      </div>

      <p className={styles.answer} data-on={reached("answer")} data-refused={refused && reached("answer")}>
        {reached("answer") ? scene.answer : reached("gate0") ? "Checking with the grown-ups" : reached("send") ? "Sending it over" : "Writing the query"}
      </p>
    </div>
  );
}
