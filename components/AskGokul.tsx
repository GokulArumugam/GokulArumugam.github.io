"use client";

import { useState } from "react";
import { ask, edges, nodes, type Answer } from "@/lib/graph";
import { email } from "@/lib/personal";
import styles from "./AskGokul.module.css";

const suggestions = ["What are you working on?", "What have you built with LLMs?", "Have you used Kafka?", "Any open source?"];
const ROW = 36;

/** The matched node on the left, what it connects to on the right. */
function Walk({ answer }: { answer: Answer }) {
  const height = answer.neighbours.length * ROW;
  return (
    <div className={styles.walk} role="img" aria-label={`${answer.node.label} connects to ${answer.neighbours.map(({ node }) => node.label).join(", ")}`}>
      <span className={styles.root}>{answer.node.label}</span>
      <svg width="48" height={height} aria-hidden="true">
        {answer.neighbours.map(({ node }, index) => {
          const y = index * ROW + ROW / 2;
          return <path key={node.id + index} pathLength="1" style={{ animationDelay: `${500 + index * 90}ms` }} d={`M0 ${height / 2}C26 ${height / 2} 22 ${y} 48 ${y}`} />;
        })}
      </svg>
      <ul>
        {answer.neighbours.map(({ node, relation, incoming }, index) => (
          <li key={node.id + index} style={{ animationDelay: `${640 + index * 90}ms` }}>
            <b data-kind={node.kind}>{node.label}</b>
            <span>{incoming ? `${relation} it` : relation}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Answers questions about Gokul from lib/graph.ts. There is no model behind it, and it says so. */
export default function AskGokul() {
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState<{ question: string; answer: Answer | null; run: number } | null>(null);

  const submit = (question: string) => {
    if (!question.trim()) return;
    setDraft(question);
    setAsked((previous) => ({ question, answer: ask(question), run: (previous?.run ?? 0) + 1 }));
  };
  const answer = asked?.answer;

  return (
    <div className={styles.ask}>
      <form className={styles.form} onSubmit={(event) => { event.preventDefault(); submit(draft); }}>
        <label className={styles.box}>
          <span className={styles.hidden}>Ask about Gokul&rsquo;s work</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7 17 5M7 8l8 9M18 7l-1.5 9" /><circle cx="5.5" cy="7" r="2.5" /><circle cx="18.5" cy="5" r="2.5" /><circle cx="16.5" cy="18.5" r="2.5" /></svg>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask about my work, a tool or a project" maxLength={160} autoComplete="off" enterKeyHint="search" />
        </label>
        <button type="submit">Ask</button>
      </form>
      <div className={styles.suggestions} role="group" aria-label="Suggested questions">
        {suggestions.map((question) => <button key={question} type="button" onClick={() => submit(question)}>{question}</button>)}
      </div>

      <div aria-live="polite">
        {asked && (
          <div key={asked.run} className={styles.result} data-found={!!answer}>
            <div>
              <ol className={styles.trace}>
                <li><b>search</b>{answer ? <>matched &ldquo;{answer.matched}&rdquo;</> : "no match"}</li>
                <li><b>walk</b>{answer ? `${answer.node.label}, ${answer.neighbours.length} ${answer.neighbours.length === 1 ? "edge" : "edges"}` : `looked at all ${nodes.length} nodes`}</li>
              </ol>
              <p className={styles.answer}>
                {answer ? answer.text : "That isn’t in the graph, and I’d rather not guess. The full-size version of me answers email."}
              </p>
              <a className={styles.source} href={answer?.node.href ?? `mailto:${email}`}>
                {!answer || answer.node.id === "contact" ? "Send an email" : answer.node.href?.startsWith("/") ? "Read about it" : "Show me on this page"}
              </a>
            </div>
            {answer && answer.neighbours.length > 0 && <Walk answer={answer} />}
          </div>
        )}
      </div>
      <p className={styles.fine}>No LLM in this one. It&rsquo;s a knowledge graph with {nodes.length} nodes and {edges.length} edges, so it can&rsquo;t make things up.</p>
    </div>
  );
}
