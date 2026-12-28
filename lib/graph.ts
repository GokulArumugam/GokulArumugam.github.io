import { email } from "@/lib/personal";

/**
 * A small knowledge graph about Gokul's work. The ask box on the home page and /llms.txt both read it.
 * A node with a `note` answers with it; a node without one answers from its edges.
 */
type Kind = "person" | "company" | "work" | "project" | "open source" | "tool" | "topic";
export type Node = { id: string; kind: Kind; label: string; aliases: string[]; note?: string; href?: string };
export type Edge = [from: string, relation: string, to: string];

export const nodes: Node[] = [
  { id: "gokul", kind: "person", label: "Gokul", href: "#career", aliases: ["who are you", "who is gokul", "gokul", "about you", "yourself", "experience", "years", "background", "career"], note: "Data engineer with 5+ years of batch and streaming, now building context and knowledge graphs for LLM agents at PhonePe. Before that, Bare International and TTK Services." },
  { id: "phonepe", kind: "company", label: "PhonePe", href: "/work/", aliases: ["phonepe", "current job", "day job", "what do you do", "work"], note: "Data platform team, since December 2024. Pipelines that load the warehouse, services that keep them alive, and AI tooling on top so people and agents can ask it things." },
  { id: "bare", kind: "company", label: "Bare International", href: "#career-bare-international", aliases: ["bare international", "bare", "previous job", "last job"], note: "Analytical Engineer from November 2022 to December 2024. Real-time events, a Delta Lake for 4 analyst teams, and a graph-based data catalog." },
  { id: "ttk", kind: "company", label: "TTK Services", href: "#career-ttk-services", aliases: ["ttk services", "ttk", "first job", "analyst"], note: "Data Analyst from November 2020 to November 2022. SQL Server, Power BI and automated checks that replaced 60% of the manual ones." },

  { id: "context", kind: "work", label: "Context graph for agents", href: "/work/#work-context", aliases: ["working on", "right now", "currently", "these days", "context", "knowledge graph", "knowledge graphs", "ontology", "semantic layer", "graph"], note: "Context and knowledge graphs, so LLM agents can find their way around a PB-scale warehouse and answer questions in natural language. Mostly it means writing down what everyone on the team already knows." },
  { id: "mcp", kind: "work", label: "MCP server for Hive", href: "/work/#work-mcp", aliases: ["mcp", "mcp server", "model context protocol", "natural language", "text to sql", "nl2sql"], note: "An MCP server that lets an LLM query Hive. It runs with your own token, can only read, and logs everything. 60+ people use it and ad-hoc data requests are down 20%." },
  { id: "bot", kind: "work", label: "On-call triage chatbot", href: "/work/#work-chatbot", aliases: ["chatbot", "bot", "triage", "on call", "oncall", "rag", "retrieval"], note: "A RAG chatbot over live Slack threads, 500+ Confluence pages and Grafana metrics, with a two-stage LLM pipeline. It cut on-call queries by 30%." },
  { id: "cdc", kind: "work", label: "CDC pipeline", href: "/work/", aliases: ["cdc", "change data capture", "pipeline", "pipelines", "ingestion", "etl", "schema evolution"], note: "A config-driven pipeline that takes about 3 TB of changes a day from 150+ MariaDB shards into 400+ Hive tables, including when someone alters a schema and forgets to say." },
  { id: "jobs", kind: "work", label: "StreamJobManager", href: "/work/#work-streaming", aliases: ["streamjobmanager", "streaming", "stream jobs", "restart", "reliability"], note: "Watches 200+ Spark streaming jobs and restarts the ones that die. Manual restarts went from 30 a week to almost none." },
  { id: "recon", kind: "work", label: "Shard to Hive validation", href: "/work/", aliases: ["data quality", "validation", "quality", "testing"], note: "An Airflow framework that compares row counts and aggregates between the MariaDB shards and Hive. Catches 4 to 5 issues per cycle before analytics sees them." },
  { id: "archive", kind: "work", label: "Archival to Azure", href: "/work/", aliases: ["archival", "storage", "retention", "replication", "cost"], note: "Copies on-prem Hive data to Azure Blob and enforces six-month retention. Hot storage went down by half." },
  { id: "catalog", kind: "work", label: "Data catalog", href: "#career-bare-international", aliases: ["catalog", "data catalog", "lineage", "metadata", "discovery"], note: "A graph-based catalog at Bare International with automated metadata and lineage across 40+ datasets. The human-readable ancestor of what I'm building for agents now." },

  { id: "notetaker", kind: "project", label: "Note Taker", href: "/projects/note-taker/", aliases: ["note taker", "notes app", "macos app", "rust"], note: "A free macOS app with Markdown notes on the left and an architecture board on the right. Rust core, no account, no network calls." },
  { id: "atlas", kind: "project", label: "Atlas", href: "/projects/atlas/", aliases: ["atlas", "ai analyst", "security", "permissions", "guardrails"], note: "An AI data analyst that takes permissions seriously. The model sees table and column names, never rows, and every query goes through a SQL firewall." },
  { id: "wiki", kind: "project", label: "Wikipedia pipeline", href: "/projects/real-time-wikipedia-edits-pipeline/", aliases: ["wikipedia", "wiki", "lakehouse"], note: "Streams live Wikipedia edits into Iceberg tables on one laptop, and survives being killed halfway." },
  { id: "payments", kind: "project", label: "Payments reconciliation", href: "/projects/payments-reconciliation-engine/", aliases: ["reconciliation", "payments", "settlement"], note: "Matches a million payments against the bank file in under five seconds and explains every one that disagrees." },

  { id: "oss", kind: "topic", label: "Open source", href: "#open-source", aliases: ["open source", "open sourced", "opensource", "contributions", "contribute", "contributor", "pull requests", "prs", "github"], note: "Merged fixes in DuckDB and Debezium, and pull requests to Airflow, dbt and Snowflake. The list below has the live status." },
  { id: "ai", kind: "topic", label: "AI work", href: "/work/#work-mcp", aliases: ["ai", "llm", "llms", "agent", "agents", "genai", "machine learning"], note: "Three things at PhonePe and one at home, all about the same problem: letting a model use real data without letting it make things up." },
  { id: "skills", kind: "topic", label: "Tools", href: "#skills", aliases: ["tools", "skills", "stack", "tech stack", "technologies"], note: "Python and SQL every day. Spark, Kafka, Airflow and Hive most days. MCP, RAG and graphs on top. Excel when nobody is looking." },
  { id: "certs", kind: "topic", label: "Certifications", href: "#career", aliases: ["certifications", "certified", "certificate", "certificates", "education", "degree", "study", "college"], note: "Azure Data Engineer Associate, Azure Data Fundamentals, and two Google professional certificates. The degree is in commerce, which explains the reconciliation engine." },
  { id: "off", kind: "topic", label: "Off the clock", href: "#off-the-clock", aliases: ["hobbies", "hobby", "fun", "f1", "formula 1", "nba", "basketball", "music", "free time", "weekend"], note: "F1 on Sundays, NBA at 6 AM, and Uptown Funk more often than is reasonable." },
  { id: "contact", kind: "topic", label: "Email", href: `mailto:${email}`, aliases: ["contact", "email", "reach", "hire", "hiring", "job offer", "available", "talk", "say hi", "hello", "hi"], note: `Hi. Email is best: ${email}` },

  ...(
    [
      ["spark", "Spark", "pyspark"], ["kafka", "Kafka"], ["airflow", "Airflow"], ["hive", "Hive", "hadoop"], ["debezium", "Debezium"],
      ["mariadb", "MariaDB", "mysql"], ["redis", "Redis"], ["ollama", "Ollama"], ["gpt", "GPT", "openai"], ["neo4j", "Neo4j", "graph database"],
      ["fastapi", "FastAPI"], ["duckdb", "DuckDB"], ["dbt", "dbt"], ["snowflake", "Snowflake"], ["iceberg", "Iceberg"], ["delta", "Delta Lake", "databricks"],
      ["azure", "Azure", "cloud"], ["powerbi", "Power BI", "dashboards"], ["postgres", "PostgreSQL", "postgres"], ["yarn", "YARN"],
    ] as const
  ).map(([id, label, alias]): Node => ({ id, kind: "tool", label, href: "#skills", aliases: [label.toLowerCase(), ...(alias ? [alias] : [])] })),
];

export const edges: Edge[] = [
  ["gokul", "works at", "phonepe"], ["gokul", "worked at", "bare"], ["gokul", "worked at", "ttk"], ["gokul", "contributes to", "oss"], ["gokul", "building", "context"],
  ["phonepe", "building", "context"], ["phonepe", "built", "mcp"], ["phonepe", "built", "bot"], ["phonepe", "built", "cdc"], ["phonepe", "built", "jobs"], ["phonepe", "built", "recon"], ["phonepe", "built", "archive"],
  ["bare", "built", "catalog"], ["bare", "used", "delta"], ["bare", "used", "kafka"], ["ttk", "used", "powerbi"],
  ["context", "grew out of", "catalog"], ["context", "feeds", "mcp"], ["context", "describes", "hive"],
  ["mcp", "queries", "hive"], ["bot", "caches in", "redis"], ["bot", "runs", "ollama"], ["bot", "runs", "gpt"],
  ["cdc", "reads", "mariadb"], ["cdc", "uses", "debezium"], ["cdc", "uses", "kafka"], ["cdc", "uses", "spark"], ["cdc", "uses", "airflow"], ["cdc", "writes", "hive"],
  ["jobs", "polls", "yarn"], ["jobs", "restarts", "spark"], ["recon", "uses", "airflow"], ["recon", "checks", "mariadb"], ["recon", "checks", "hive"],
  ["archive", "copies", "hive"], ["archive", "writes", "azure"], ["catalog", "uses", "neo4j"], ["catalog", "uses", "fastapi"],
  ["atlas", "queries", "duckdb"], ["atlas", "queries", "postgres"], ["wiki", "uses", "spark"], ["wiki", "writes", "iceberg"], ["payments", "uses", "duckdb"],
  ["oss", "merged fix", "duckdb"], ["oss", "merged fix", "debezium"], ["oss", "pull request", "airflow"], ["oss", "pull request", "dbt"], ["oss", "pull request", "snowflake"],
  ["ai", "includes", "context"], ["ai", "includes", "mcp"], ["ai", "includes", "bot"], ["ai", "includes", "atlas"],
];

const byId = new Map(nodes.map((node) => [node.id, node]));

export type Neighbour = { relation: string; node: Node; incoming: boolean };
export type Answer = { matched: string; node: Node; text: string; neighbours: Neighbour[] };

const MAX_NEIGHBOURS = 6;

function neighboursOf(id: string): Neighbour[] {
  return edges.flatMap(([from, relation, to]): Neighbour[] => {
    if (from === id) return [{ relation, node: byId.get(to)!, incoming: false }];
    if (to === id) return [{ relation, node: byId.get(from)!, incoming: true }];
    return [];
  });
}

function list(items: string[]) {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** One typo is fine in a word of five letters or more. */
function nearly(a: string, b: string) {
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < Math.min(a.length, b.length) - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const [restA, restB] = [a.slice(start, a.length - end), b.slice(start, b.length - end)];
  const swapped = restA.length === 2 && restA === [...restB].reverse().join("");
  return swapped || Math.max(restA.length, restB.length) <= 1;
}

// A named tool or project says more about the question than a word like "work" or "years".
const weight: Record<Kind, number> = { tool: 20, project: 20, work: 12, "open source": 12, company: 8, topic: 4, person: 0 };

export function ask(question: string): Answer | null {
  const words = question.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (!words) return null;
  const tokens = words.split(" ");
  let best: { node: Node; alias: string; score: number } | null = null;
  for (const node of nodes) {
    for (const alias of node.aliases) {
      const exact = ` ${words} `.includes(` ${alias} `);
      if (!exact && !tokens.some((token) => nearly(token, alias))) continue;
      const score = alias.length + weight[node.kind] - (exact ? 0 : 15);
      if (!best || score > best.score) best = { node, alias, score };
    }
  }
  if (!best) return null;

  const { node, alias } = best;
  const neighbours = neighboursOf(node.id);
  const places = [...new Set(neighbours.map((neighbour) => neighbour.node.label))];
  return {
    matched: alias,
    node,
    text: node.note ?? `${node.label} shows up in ${places.length === 1 ? "one place" : `${places.length} places`}: ${list(places)}.`,
    neighbours: neighbours.slice(0, MAX_NEIGHBOURS),
  };
}
