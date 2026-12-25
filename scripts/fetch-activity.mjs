// Refreshes the GitHub data shown in the open source section: the combined
// contribution calendar and the pull requests sent to other people's repos.
//
// GitHub Pages runs this on a schedule and publishes /data/contributions.json.
// Both hosts read that file in the browser. Builds without a token (Vercel,
// local) keep the snapshot in lib/activity.json and its original sync date.

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const OUT = "lib/activity.json";
const PUBLIC_OUT = "public/data/contributions.json";
const USERS = ["GokulArumugam", "gokulguugu"];

const CALENDAR = `
  query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar { weeks { contributionDays { date contributionCount } } }
      }
    }
  }
`;

const PULLS = `
  query($search: String!) {
    search(query: $search, type: ISSUE, first: 50) {
      nodes {
        ... on PullRequest {
          url title state createdAt mergedAt
          repository { nameWithOwner }
        }
      }
    }
  }
`;

async function github(query, variables, token) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const body = await res.json();
  if (body.errors) throw new Error(`GraphQL: ${JSON.stringify(body.errors)}`);
  return body.data;
}

async function fetchDays(token) {
  const byDate = new Map();
  for (const login of USERS) {
    const data = await github(CALENDAR, { login }, token);
    for (const week of data.user.contributionsCollection.contributionCalendar.weeks) {
      for (const day of week.contributionDays) {
        byDate.set(day.date, (byDate.get(day.date) ?? 0) + day.contributionCount);
      }
    }
  }
  if (!byDate.size) throw new Error("no contribution days returned");
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count }));
}

async function fetchPulls(token) {
  const search = `author:${USERS[0]} is:pr is:public -user:${USERS[0]} sort:created-desc`;
  const data = await github(PULLS, { search }, token);
  return data.search.nodes
    .filter((pull) => pull.url && pull.state !== "CLOSED")
    .map((pull) => ({
      url: pull.url,
      repo: pull.repository.nameWithOwner,
      title: pull.title,
      created: pull.createdAt.slice(0, 10),
      merged: pull.mergedAt ? pull.mergedAt.slice(0, 10) : null,
    }));
}

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log("activity: GITHUB_TOKEN not set, keeping the checked-in snapshot");
} else {
  try {
    const [days, pulls] = await Promise.all([fetchDays(token), fetchPulls(token)]);
    const total = days.reduce((sum, day) => sum + day.count, 0);
    const max = Math.max(1, ...days.map((day) => day.count));
    // A search hiccup should not empty the list of pull requests.
    const previous = JSON.parse(readFileSync(OUT, "utf8")).pulls;
    writeFileSync(OUT, JSON.stringify({
      generatedAt: new Date().toISOString(),
      users: USERS,
      total,
      max,
      days,
      pulls: pulls.length ? pulls : previous,
    }));
    console.log(`activity: ${total} contributions, ${pulls.length} upstream pull requests`);
  } catch (error) {
    console.error(`activity: refresh failed (${error.message}), keeping the previous snapshot`);
    // A failed scheduled sync should show up in Actions, not pass silently.
    if (process.env.GITHUB_ACTIONS === "true") process.exitCode = 1;
  }
}

mkdirSync("public/data", { recursive: true });
copyFileSync(OUT, PUBLIC_OUT);
