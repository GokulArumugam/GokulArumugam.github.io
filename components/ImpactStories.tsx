import AskWarehouse from "@/components/AskWarehouse";
import ContextGraph from "@/components/ContextGraph";
import JobGrid from "@/components/JobGrid";
import TriageChat from "@/components/TriageChat";
import styles from "@/app/home.module.css";

const more = [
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
];

export default function ImpactStories() {
  return (
    <section id="work" className={styles.section} aria-labelledby="work-heading">
      <h2 id="work-heading">What I do at PhonePe</h2>
      <p className={styles.lead}>
        That blue box up there is most of it: a config-driven CDC pipeline that takes about 3 TB of changes a day from
        MariaDB and upserts them into Hive, including when somebody changes a schema and forgets to mention it. The rest
        is keeping it running, making it cheaper, and lately, explaining it to agents.
      </p>

      <article id="work-mcp" className={styles.panel}>
        <div className={styles.panelCopy}>
          <h3>Ask the warehouse in English</h3>
          <p>
            An MCP server that lets an LLM query Hive for you. It runs as you, it can only read, and it writes everything
            down. 60+ people use it, and ad-hoc data requests are down 20%.
          </p>
        </div>
        <AskWarehouse />
      </article>

      <article id="work-streaming" className={styles.panel}>
        <div className={styles.panelCopy}>
          <h3>Streaming jobs that restart themselves</h3>
          <p>
            StreamJobManager polls YARN, notices when a Spark Structured Streaming job has died, and starts it again. It
            looks after 200+ jobs. Manual restarts went from 30 a week to almost none.
          </p>
        </div>
        <JobGrid />
      </article>

      <article id="work-chatbot" className={styles.panel}>
        <TriageChat>
          <div className={styles.panelCopy}>
            <h3>A chatbot for the on-call channel</h3>
            <p>
              It reads Slack threads, Confluence and Grafana so the person on call doesn&rsquo;t have to do it while
              half asleep. It cut on-call queries by 30%. The answer was usually in Slack.
            </p>
          </div>
        </TriageChat>
      </article>

      <article id="work-context" className={styles.panel}>
        <ContextGraph>
          <div className={styles.panelCopy}>
            <h3>Telling agents what the tables mean</h3>
            <p>
              Give an LLM 400 table names and it will pick one, very confidently. What it&rsquo;s missing is a map: what
              things are called, where they live, how they join. That&rsquo;s what I&rsquo;m building now. My
              first one was for people, a Neo4j catalog across 40+ datasets. People at least ask when they&rsquo;re lost.
            </p>
          </div>
        </ContextGraph>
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
