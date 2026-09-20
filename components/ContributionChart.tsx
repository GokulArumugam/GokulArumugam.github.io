"use client";

import { useEffect, useState } from "react";
import snapshot from "@/lib/contributions.json";

type Day = { date: string; count: number };

function level(count: number, max: number): number {
  if (count <= 0) return 0;
  if (max <= 4) return Math.min(count, 4);
  if (count >= Math.ceil(max * 0.75)) return 4;
  if (count >= Math.ceil(max * 0.5)) return 3;
  if (count >= Math.ceil(max * 0.25)) return 2;
  return 1;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function ContributionChart() {
  const [contributions, setContributions] = useState(snapshot);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    async function refresh() {
      try {
        const response = await fetch("https://gokularumugam.github.io/data/contributions.json", {
          signal: controller.signal,
          cache: "no-cache",
        });
        if (!response.ok) return;
        const data = await response.json();
        // Never replace a valid snapshot with partial, older, or malformed data.
        if (!data || !Array.isArray(data.days) || data.days.length < 350 || data.days.length > 373 ||
            !Array.isArray(data.users) || data.users.join() !== snapshot.users.join() ||
            !Number.isInteger(data.total) || data.total < 0 || !Number.isFinite(data.max) || data.max < 1 ||
            !(Date.parse(data.generatedAt) > Date.parse(snapshot.generatedAt))) return;
        let sum = 0;
        for (let i = 0; i < data.days.length; i++) {
          const day = data.days[i];
          if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day.date) || !Number.isFinite(Date.parse(day.date)) ||
              !Number.isInteger(day.count) || day.count < 0 || day.count > data.max ||
              (i > 0 && Date.parse(day.date) - Date.parse(data.days[i - 1].date) !== 86400000)) return;
          sum += day.count;
        }
        if (sum === data.total && !controller.signal.aborted) setContributions(data);
      } catch {
        // Network failures leave the bundled chart and its honest sync date intact.
      } finally {
        clearTimeout(timeout);
      }
    }
    void refresh();
    return () => { controller.abort(); clearTimeout(timeout); };
  }, []);

  const days: Day[] = contributions.days;
  const max: number = contributions.max;

  // The rolling year can begin midweek. Pad to Sunday without inventing days.
  const offset = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const padded: (Day | null)[] = [...Array<null>(offset).fill(null), ...days];
  const weeks: (Day | null)[][] = [];
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7));

  const cell = 11;
  const gap = 3;
  const labelH = 18;
  const width = weeks.length * (cell + gap) + 4;
  const height = 7 * (cell + gap) + labelH + 4;

  // Month labels: first week in which a new month starts (min 3 columns apart)
  const monthLabels: { x: number; label: string }[] = [];
  let lastMonth = -1;
  let lastLabelX = -99;
  weeks.forEach((week, wi) => {
    const firstDay = week.find((day) => day !== null)!;
    const month = new Date(`${firstDay.date}T00:00:00Z`).getUTCMonth();
    if (month !== lastMonth) {
      lastMonth = month;
      if (wi < weeks.length - 1 && wi - lastLabelX > 2) {
        monthLabels.push({ x: wi * (cell + gap), label: MONTHS[month] });
        lastLabelX = wi;
      }
    }
  });

  return (
    <div className="gh-card-wrap">
      <svg
        className="gh-chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        width="828"
        height="128"
        role="img"
        aria-label={`GitHub contribution calendar for ${contributions.users.join(" and ")}: ${contributions.total} contributions in the last year`}
      >
        {monthLabels.map((m) => (
          <text key={m.label + m.x} x={m.x} y={12} className="gh-chart-month">
            {m.label}
          </text>
        ))}
        {weeks.map((week, wi) =>
          week.map((day, di) => {
            if (!day) return null;
            const count = day.count;
            const lvl = level(count, max);
            return (
              <rect
                key={day.date}
                className={`gh-day gh-day-${lvl}`}
                x={wi * (cell + gap)}
                y={labelH + di * (cell + gap)}
                width={cell}
                height={cell}
                rx={2.5}
              >
                <title>{`${day.date}: ${count} contribution${count === 1 ? "" : "s"}`}</title>
              </rect>
            );
          }),
        )}
      </svg>
      <p className="gh-chart-meta">
        {contributions.total} contributions in the last year · {contributions.users.join(" + ")} ·
        synced <time dateTime={contributions.generatedAt}>{new Date(contributions.generatedAt).toISOString().slice(0, 16).replace("T", " ")} UTC</time>
        {" · refreshes every 6 hours"}
      </p>
    </div>
  );
}
