import styles from "@/app/home.module.css";

// Icons live in public/tools.svg.
const groups: { label: string; tools: [name: string, icon?: string][] }[] = [
  { label: "AI and agents", tools: [["MCP servers", "modelcontextprotocol"], ["Knowledge graphs: Neo4j", "neo4j"], ["RAG pipelines"], ["Vector databases"], ["LLM inference: Ollama, GPT", "ollama"]] },
  { label: "Languages", tools: [["Python", "python"], ["SQL", "generic"], ["T-SQL", "generic"], ["Java", "openjdk"]] },
  { label: "Processing", tools: [["Spark", "apachespark"], ["PySpark", "apachespark"], ["Flink", "apacheflink"], ["MapReduce", "apachehadoop"]] },
  { label: "Streaming and CDC", tools: [["Kafka", "apachekafka"], ["Debezium"], ["RabbitMQ", "rabbitmq"]] },
  { label: "Orchestration", tools: [["Airflow", "apacheairflow"], ["dbt"], ["Argo Workflows", "argo"]] },
  { label: "Storage and query", tools: [["Hive ACID", "apachehive"], ["Delta Lake"], ["Iceberg"], ["Snowflake", "snowflake"], ["Trino", "trino"], ["MariaDB", "mariadb"], ["PostgreSQL", "postgresql"], ["Redis", "redis"]] },
  { label: "File formats", tools: [["Parquet", "apacheparquet"], ["Avro", "apacheavro"], ["ORC"]] },
  { label: "Platform", tools: [["HDFS and YARN", "apachehadoop"], ["Docker", "docker"], ["Kubernetes", "kubernetes"], ["GitLab CI/CD", "gitlab"], ["Linux", "linux"]] },
  { label: "Cloud", tools: [["Azure: ADF, ADLS, Blob"], ["Databricks", "databricks"], ["AWS: S3, Glue, EMR"]] },
  { label: "Practices", tools: [["CDC"], ["ETL and ELT"], ["Schema design"], ["Data quality and reconciliation"], ["Observability"], ["Incident response"]] },
  { label: "Where it all ends up", tools: [["Excel", "generic"]] },
];

export default function Toolbox() {
  return (
    <dl className={styles.tools}>
      {groups.map(({ label, tools }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {tools.map(([name, icon]) => (
              <span key={name}>
                {icon && <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><use href={`/tools.svg#${icon}`} /></svg>}
                {name}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
