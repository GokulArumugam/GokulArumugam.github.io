"use client";

import { useEffect, useState } from "react";
import snapshot from "@/lib/activity.json";
import { pullNotes, repoLogos } from "@/lib/opensource";
import styles from "./OpenSource.module.css";

type Day = { date: string; count: number };
type Pull = { url: string; repo: string; title: string; created: string; merged: string | null };
type Activity = { generatedAt: string; users: string[]; total: number; max: number; days: Day[]; pulls: Pull[] };

const LIVE_URL = "https://gokularumugam.github.io/data/contributions.json";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortDate(date: string) {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** Accepts only a complete, newer snapshot; anything else keeps the bundled one. */
function isNewer(data: Activity, current: Activity) {
  if (!data || !Array.isArray(data.days) || data.days.length < 350 || data.days.length > 373) return false;
  if (!Array.isArray(data.users) || data.users.join() !== current.users.join()) return false;
  if (!(Date.parse(data.generatedAt) > Date.parse(current.generatedAt))) return false;
  if (!Number.isInteger(data.total) || !(data.max >= 1)) return false;
  let sum = 0;
  for (let i = 0; i < data.days.length; i++) {
    const { date, count } = data.days[i] ?? {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(count) || count < 0 || count > data.max) return false;
    if (i > 0 && Date.parse(date) - Date.parse(data.days[i - 1].date) !== 86400000) return false;
    sum += count;
  }
  return sum === data.total;
}

const validPulls = (pulls: unknown): pulls is Pull[] =>
  Array.isArray(pulls) && pulls.length > 0 && pulls.every((pull) =>
    typeof pull?.url === "string" && pull.url.startsWith("https://github.com/") &&
    typeof pull.repo === "string" && typeof pull.title === "string" && typeof pull.created === "string");

function useActivity() {
  const [activity, setActivity] = useState<Activity>(snapshot);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    fetch(LIVE_URL, { signal: controller.signal, cache: "no-cache" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!isNewer(data, snapshot)) return;
        setActivity({ ...data, pulls: validPulls(data.pulls) ? data.pulls : snapshot.pulls });
      })
      .catch(() => { /* Offline or blocked: the bundled snapshot and its sync date stay. */ })
      .finally(() => clearTimeout(timeout));
    return () => { clearTimeout(timeout); controller.abort(); };
  }, []);

  return activity;
}

function level(count: number, max: number) {
  if (count <= 0) return 0;
  if (max <= 4) return Math.min(count, 4);
  return Math.min(4, Math.max(1, Math.floor((count / max) * 4) + 1));
}

function Calendar({ activity }: { activity: Activity }) {
  const { days, max, total, users, generatedAt } = activity;
  // The rolling year can begin midweek. Pad to Sunday without inventing days.
  const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const step = 14;
  const top = 18;
  const columns = Math.ceil((days.length + offset) / 7);

  const labels = days.flatMap((day, index) => {
    const column = Math.floor((index + offset) / 7);
    return day.date.endsWith("-01") && column < columns - 2 ? [{ column, label: MONTHS[Number(day.date.slice(5, 7)) - 1] }] : [];
  });

  return (
    <div className={styles.calendar}>
      <div className={styles.scroll} tabIndex={0} role="group" aria-label="Contribution calendar">
        <svg viewBox={`0 0 ${columns * step} ${7 * step + top}`} role="img" aria-label={`${total} GitHub contributions in the last year`}>
          {labels.map(({ column, label }) => <text key={`${label}-${column}`} x={column * step} y="11">{label}</text>)}
          {days.map((day, index) => (
            <rect
              key={day.date}
              data-level={level(day.count, max)}
              x={Math.floor((index + offset) / 7) * step}
              y={top + ((index + offset) % 7) * step}
              width="11"
              height="11"
              rx="2.5"
            >
              <title>{`${day.date}: ${day.count} contribution${day.count === 1 ? "" : "s"}`}</title>
            </rect>
          ))}
        </svg>
      </div>
      <p className={styles.synced}>
        {total} contributions in the last year across {users.join(" and ")}. Synced <time dateTime={generatedAt}>{shortDate(generatedAt)}</time>.
      </p>
    </div>
  );
}

export default function OpenSource() {
  const activity = useActivity();
  const pulls = [...activity.pulls].sort((a, b) => (b.merged ?? b.created).localeCompare(a.merged ?? a.created));
  const merged = pulls.filter((pull) => pull.merged).length;
  const open = pulls.length - merged;

  return (
    <>
      <p className={styles.tally}>
        <span data-state="merged">{merged} merged</span>
        <span data-state="open">{open} in review</span>
      </p>

      <ol className={styles.pulls}>
        {pulls.map((pull) => {
          const note = pullNotes[pull.url];
          const logo = repoLogos[pull.repo];
          return (
            <li key={pull.url}>
              <a href={pull.url} target="_blank" rel="noopener noreferrer">
                <span className={styles.logo} aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {logo ? <img src={`/logos/${logo}.svg`} alt="" width="28" height="28" loading="lazy" /> : pull.repo.split("/")[1]?.[0]?.toUpperCase()}
                </span>
                <span className={styles.repo}>{pull.repo}<span>#{pull.url.split("/").pop()}</span></span>
                <span className={styles.what}>
                  <strong>{note?.title ?? pull.title}</strong>
                  {note && <span>{note.note}</span>}
                </span>
                <span className={styles.when}>
                  <span data-state={pull.merged ? "merged" : "open"}>{pull.merged ? "Merged" : "In review"}</span>
                  <span>{pull.merged ? shortDate(pull.merged) : `since ${shortDate(pull.created)}`}</span>
                  {note && <span>{note.stack}</span>}
                </span>
              </a>
            </li>
          );
        })}
      </ol>

      <Calendar activity={activity} />
    </>
  );
}
