import JobGrid from "@/components/JobGrid";
import styles from "@/app/home.module.css";

const more = [
  {
    title: "Ask the warehouse in English",
    result: "60+ users, 20% fewer ad-hoc requests",
    body: "An MCP server that turns questions into Hive queries. Per-user tokens, audit logging, and read-only, for reasons anyone who has met users will understand.",
  },
  {
    title: "Checking that both sides agree",
    result: "4 to 5 issues caught per cycle",
    body: "An Airflow framework that compares row counts and aggregates between the MariaDB shards and Hive. We find the mismatch before someone sends us a screenshot of it.",
  },
  {
    title: "Moving cold data out of the way",
    result: "50% less hot storage",
    body: "Replicates on-prem Hive datasets to Azure Blob, handles external customer tables, and enforces six-month retention. The temp tables are finally temporary.",
  },
  {
    title: "A chatbot for the on-call channel",
    result: "30% fewer on-call queries",
    body: "Searches live Slack threads, 500+ Confluence pages and Grafana metrics through a two-stage LLM pipeline (Ollama, GPT, Redis). The answer was usually in Slack.",
  },
];

export default function ImpactStories() {
  return (
    <section id="work" className={styles.section} aria-labelledby="work-heading">
      <h2 id="work-heading">What I do at PhonePe</h2>
      <p className={styles.lead}>
        That blue box up there is most of it: a config-driven CDC pipeline that takes about 3 TB of changes a day from
        MariaDB and upserts them into Hive, including when somebody changes a schema and forgets to mention it. The rest
        is keeping it running and making it cheaper.
      </p>

      <article className={styles.panel}>
        <div className={styles.panelCopy}>
          <h3>Streaming jobs that restart themselves</h3>
          <p>
            StreamJobManager polls YARN, notices when a Spark Structured Streaming job has died, and starts it again. It
            looks after 200+ jobs. Manual restarts went from 30 a week to almost none.
          </p>
        </div>
        <JobGrid />
      </article>

      <article className={styles.panel}>
        <div className={styles.batch}>
          <div className={styles.panelCopy}>
            <h3>The 25-minute count()</h3>
            <p>
              We were asking Spark to count rows that Kafka had already numbered. Reading the offsets instead saves 650+
              executor-hours a day at peak.
            </p>
            <pre className={styles.diff} aria-label="Simplified code change">
              <code><del>- rows = df.count()</del>{"\n"}<ins>+ rows = sum(end_offsets - start_offsets)</ins></code>
            </pre>
          </div>
          <div className={styles.runtime} role="img" aria-label="Batch runtime went from 60 minutes to 35 minutes">
            <p><span>Before</span><i style={{ width: "100%" }} /><b>60 min</b></p>
            <p><span>After</span><i style={{ width: "58.33%" }} /><b>35 min</b></p>
          </div>
        </div>
      </article>

      <div className={styles.more}>
        {more.map((item) => (
          <article key={item.title}>
            <h3>{item.title}</h3>
            <p className={styles.result}>{item.result}</p>
            <p>{item.body}</p>
          </article>
        ))}
      </div>
      <p className={styles.note}>The demos here are sketches of the ideas. Real numbers, pretend infrastructure.</p>
    </section>
  );
}
