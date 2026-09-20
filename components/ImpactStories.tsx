import styles from "@/app/home.module.css";

const stories = [
  {
    id: "cdc",
    number: "01",
    category: "Freshness / Change data capture",
    title: "400+ tables. Preferably no surprises.",
    metric: "3 TB",
    unit: "of changes, every day",
    description: "A CDC platform connecting 150+ MariaDB shards and 400+ tables to the teams that need them.",
    problem: "Six teams needed fresh data from a large, sharded MariaDB estate, including tables whose schemas evolve.",
    implementation: "Built a multi-tenant Debezium deployment on Kubernetes, feeding Kafka, PySpark, and Hive ACID. Supported schema evolution along the ingestion path.",
    outcome: "3 TB/day processed across 150+ shards and 400+ tables, with sub-hour data freshness for six teams.",
  },
  {
    id: "archival",
    number: "02",
    category: "Scale / Data lifecycle",
    title: "Turns out, not everything needs hot storage.",
    metric: "50+ PB",
    unit: "across environments",
    description: "A cross-environment pipeline that made archival possible, with 50% less hot storage.",
    problem: "A large data estate needed a path across environments and table formats to enable archival and reduce hot-storage requirements.",
    implementation: "Built a pipeline spanning replication, Iceberg-to-Hive conversion, and managed-to-external table conversion.",
    outcome: "Enabled archival across a 50+ PB estate and reduced hot storage by 50%.",
  },
  {
    id: "recovery",
    number: "03",
    category: "Reliability / Stream recovery",
    title: "Restart the job. Not my sleep schedule.",
    metric: "200+",
    unit: "streaming jobs managed",
    description: "Foxtrot StreamJobManager: turning job recovery into a system responsibility.",
    problem: "Failed Kafka-to-Hive streams needed to be detected and restarted without repeated manual intervention.",
    implementation: "Built Foxtrot StreamJobManager to poll YARN for job state and automatically restart failed Kafka-to-Hive streaming jobs.",
    outcome: "Managed 200+ jobs with near-zero manual intervention for stream recovery.",
  },
  {
    id: "batch",
    number: "04",
    category: "Efficiency / Critical batch",
    title: "We were counting the expensive way.",
    metric: "650+",
    unit: "executor-hours saved / day at peak",
    description: "Replacing count() with Kafka offset counting cut a critical batch from 60 to 35 minutes.",
    problem: "A critical batch spent unnecessary runtime counting records with count().",
    implementation: "Replaced count() with Kafka offset counting to avoid the expensive counting work in the batch pipeline.",
    outcome: "Runtime fell from 60 to 35 minutes, approximately 40% lower, reclaiming 650+ executor-hours/day at peak load.",
  },
] as const;

export default function ImpactStories() {
  return (
    <section id="work" className={styles.section} aria-labelledby="impact-heading">
      <div className={styles.sectionHeading}>
        <span className={styles.sectionNumber} aria-hidden="true">02</span>
        <h2 id="impact-heading">What I&rsquo;ve been building at PhonePe.</h2>
        <span className={styles.sectionAside}>Selected impact / PhonePe</span>
      </div>
      <div className={styles.sectionIntro}>
        <p className={styles.largeIntro}>The job behind<br />the job title.</p>
        <p>A few things I&rsquo;ve built and fixed: getting data in, keeping streams alive, and figuring out why that Spark job is still running.</p>
      </div>
      <p className={styles.finePrint}>Selected professional work. Diagrams illustrate the ideas, not internal architecture or live telemetry.</p>

      <div className={styles.stories}>
        {stories.map((story) => (
          <article key={story.id} className={`${styles.story} ${styles[story.id]}`}>
            <div className={styles.storyTopline}><span>{story.category}</span><span aria-hidden="true">/{story.number}</span></div>
            <div className={styles.storyCopy}>
              <div><h3>{story.title}</h3><p>{story.description}</p></div>
              <p className={styles.storyMetric}><strong>{story.metric}</strong><span>{story.unit}</span></p>
            </div>

            {story.id === "cdc" && (
              <figure className={styles.diagram}>
                <ol className={styles.pipeline} aria-label="Illustrative CDC data flow">
                  <li><strong>MariaDB</strong><span>150+ shards / 400+ tables</span></li>
                  <li><strong>Debezium</strong><span>Multi-tenant Kubernetes</span></li>
                  <li><strong>Kafka</strong><span>Change streams</span></li>
                  <li><strong>PySpark</strong><span>Processing</span></li>
                  <li><strong>Hive ACID</strong><span>Analytical tables</span></li>
                </ol>
                <figcaption>Illustrative flow <span>Schema evolution supported / Sub-hour freshness / 6 teams</span></figcaption>
              </figure>
            )}
            {story.id === "archival" && (
              <figure className={styles.diagram}>
                <div className={styles.storageDiagram}>
                  <div className={styles.storageSteps}><span>Replicate across environments</span><span>Iceberg to Hive</span><span>Managed to external</span></div>
                  <div className={styles.storageResult}><strong>1/2</strong><span>the hot storage</span></div>
                </div>
                <figcaption>Illustrative archival path / 50% less hot storage</figcaption>
              </figure>
            )}
            {story.id === "recovery" && (
              <figure className={styles.diagram}>
                <ol className={styles.recoveryLoop} aria-label="Illustrative recovery loop">
                  <li>Poll YARN</li><li>Detect failure</li><li>Restart stream</li>
                </ol>
                <div className={styles.loopReturn} aria-hidden="true">Continue monitoring &#8617;</div>
                <figcaption>Illustrative control loop / Kafka-to-Hive streams</figcaption>
              </figure>
            )}
            {story.id === "batch" && (
              <figure className={styles.diagram}>
                <div className={styles.runtimeChart} role="img" aria-label="Batch runtime: before, 60 minutes; after Kafka offset counting, 35 minutes. Bar lengths are proportional.">
                  <div><span>Before</span><span className={styles.runtimeBefore}><b>60 min</b></span></div>
                  <div><span>After</span><span className={styles.runtimeAfter}><b>35 min</b></span></div>
                </div>
                <figcaption>Illustrative comparison / Approximately 40% lower batch runtime</figcaption>
              </figure>
            )}

            <details className={styles.storyDetails}>
              <summary>Inside the system<span aria-hidden="true" className={styles.detailsPlus}>+</span></summary>
              <dl>
                <div><dt>Problem</dt><dd>{story.problem}</dd></div>
                <div><dt>Implementation</dt><dd>{story.implementation}</dd></div>
                <div><dt>Outcome</dt><dd>{story.outcome}</dd></div>
              </dl>
            </details>
          </article>
        ))}
      </div>

      <div className={styles.moreOutcomes}>
        <article>
          <span className={styles.eyebrow}>Knowledge / On-call RAG</span>
          <h3>30% fewer inbound queries.</h3>
          <p>Joined Slack, 500+ Confluence pages, and Grafana through a two-stage Ollama/GPT workflow with Redis retrieval. Less searching for answers during on-call.</p>
        </article>
        <article>
          <span className={styles.eyebrow}>Performance / Tail latency</span>
          <h3>40% lower P99 latency.</h3>
          <p>Debugged Spark memory bottlenecks, JVM garbage-collection pauses, and Kafka partition imbalances; tuned executors and shuffle partitions for faster real-time analytics.</p>
        </article>
      </div>
    </section>
  );
}
