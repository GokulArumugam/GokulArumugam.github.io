// Fetches the GitHub contribution calendars for both accounts at build time
// and writes a combined dataset consumed by ContributionChart.
//
// Pages refreshes the public snapshot on a schedule. Both hosts read it in the
// browser; tokenless builds retain the checked-in snapshot and its sync date.

import { writeFileSync, mkdirSync, copyFileSync } from "node:fs";

const OUT = "lib/contributions.json";
const PUBLIC_OUT = "public/data/contributions.json";
const USERS = ["GokulArumugam", "gokulguugu"];

const QUERY = `
  query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`;

async function fetchCalendar(user, token) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ query: QUERY, variables: { login: user } }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${user}`);
  const body = await res.json();
  if (body.errors) throw new Error(`GraphQL error for ${user}: ${JSON.stringify(body.errors)}`);
  return body.data.user.contributionsCollection.contributionCalendar;
}

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log("contributions: GITHUB_TOKEN not set — keeping previous data / chart fallback");
  mkdirSync("public/data", { recursive: true });
  copyFileSync(OUT, PUBLIC_OUT);
  process.exit(0);
}

try {
  const calendars = await Promise.all(USERS.map((u) => fetchCalendar(u, token)));

  // Merge by date across accounts
  const byDate = new Map();
  let total = 0;
  for (const cal of calendars) {
    for (const week of cal.weeks) {
      for (const day of week.contributionDays) {
        const prev = byDate.get(day.date) ?? 0;
        byDate.set(day.date, prev + day.contributionCount);
        total += day.contributionCount;
      }
    }
  }

  // Rebuild a continuous week/column structure anchored to the first week
  const dates = [...byDate.keys()].sort();
  if (!dates.length) throw new Error("no contribution data returned");
  const days = dates.map((date) => byDate.get(date));
  const max = Math.max(...days, 1);

  const data = {
    generatedAt: new Date().toISOString(),
    users: USERS,
    total,
    max,
    days: dates.map((date, i) => ({ date, count: days[i] })),
  };

  mkdirSync(OUT.split("/").slice(0, -1).join("/"), { recursive: true });
  writeFileSync(OUT, JSON.stringify(data));
  console.log(`contributions: wrote ${total} contributions across ${dates.length} days (${USERS.join(" + ")})`);
} catch (err) {
  console.error(`contributions: fetch failed (${err.message}) — retaining previous sync date`);
  // A failed scheduled sync should be visible in Actions, not silently succeed.
  if (process.env.GITHUB_ACTIONS === "true") process.exitCode = 1;
}

mkdirSync("public/data", { recursive: true });
copyFileSync(OUT, PUBLIC_OUT);
