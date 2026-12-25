import styles from "@/app/home.module.css";

// The second value is a file in public/logos. Ideas and practices don't have a logo.
const groups: { label: string; tools: [name: string, logo?: string][] }[] = [
  { label: "AI and agents", tools: [["MCP servers", "mcp.svg"], ["Neo4j knowledge graphs", "neo4j.svg"], ["Ollama", "ollama.svg"], ["GPT", "openai.svg"], ["RAG pipelines"], ["Vector databases"]] },
  { label: "Languages", tools: [["Python", "python.svg"], ["SQL", "sql.svg"], ["T-SQL", "sql-server.webp"], ["Java", "java.svg"]] },
  { label: "Processing", tools: [["Spark", "spark.svg"], ["PySpark", "spark.svg"], ["Flink", "flink.webp"], ["MapReduce", "hadoop.svg"]] },
  { label: "Streaming and CDC", tools: [["Kafka", "kafka.svg"], ["Debezium", "debezium.svg"], ["RabbitMQ", "rabbitmq.svg"]] },
  { label: "Orchestration", tools: [["Airflow", "airflow.svg"], ["dbt", "dbt.svg"], ["Argo Workflows", "argo.svg"]] },
  { label: "Storage and query", tools: [["Hive ACID", "hive.webp"], ["Delta Lake", "delta-lake.svg"], ["Iceberg", "iceberg.webp"], ["Snowflake", "snowflake.svg"], ["Trino", "trino.svg"], ["MariaDB", "mariadb.svg"], ["PostgreSQL", "postgresql.svg"], ["Redis", "redis.svg"]] },
  { label: "File formats", tools: [["Parquet", "parquet.svg"], ["Avro", "avro.svg"], ["ORC", "orc.webp"]] },
  { label: "Platform", tools: [["HDFS and YARN", "hadoop.svg"], ["Docker", "docker.svg"], ["Kubernetes", "kubernetes.svg"], ["GitLab CI/CD", "gitlab.svg"], ["Linux", "linux.webp"]] },
  { label: "Cloud", tools: [["Azure: ADF, ADLS, Blob", "azure.svg"], ["Databricks", "databricks.svg"], ["AWS: S3, Glue, EMR", "aws.svg"]] },
  { label: "Practices", tools: [["CDC"], ["ETL and ELT"], ["Schema design"], ["Data quality and reconciliation"], ["Observability"], ["Incident response"]] },
  { label: "Where it all ends up", tools: [["Excel", "excel.svg"]] },
];

export default function Toolbox() {
  return (
    <dl className={styles.tools}>
      {groups.map(({ label, tools }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {tools.map(([name, logo]) => (
              <span key={name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {logo && <i><img src={`/logos/${logo}`} alt="" width="20" height="20" loading="lazy" /></i>}
                {name}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
