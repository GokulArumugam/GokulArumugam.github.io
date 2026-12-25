// Plain-language notes for pull requests, keyed by URL. Status, dates and any
// newer pull requests come from GitHub (scripts/fetch-activity.mjs), so a PR
// without a note here still shows up with its own title.
export const pullNotes: Record<string, { title: string; note: string; stack: string }> = {
  "https://github.com/duckdb/duckdb/pull/30181": {
    title: "Wrong results when comparing infinite dates",
    note: "The optimizer rewrote the filter into an AND with one child. Release builds quietly dropped rows, debug builds crashed.",
    stack: "C++, SQL",
  },
  "https://github.com/debezium/debezium/pull/8387": {
    title: "MySQL parser was dropping the closing */",
    note: "Partitioned tables end with a version comment, and schema history stored it without the last two characters. Small fix, long evening.",
    stack: "Java, ANTLR",
  },
  "https://github.com/snowflakedb/drivers/pull/1414": {
    title: "Memory leak when fetching MAP and INTERVAL columns",
    note: "Every fetched row leaked Python objects. My repro went from 62.6 MiB leaked to zero.",
    stack: "C++, Python",
  },
  "https://github.com/dbt-labs/dbt/pull/17298": {
    title: "Failed dbt deps left packages and lockfile disagreeing",
    note: "The upgrade replaced your packages first and checked whether it could write the lockfile second. Now it’s the other way round.",
    stack: "Rust",
  },
  "https://github.com/apache/airflow/pull/77516": {
    title: "StrEnum for the trigger and DAG warning enums",
    note: "So database queries bind the value and not the enum object. Four enums, and an audit of every place that touches them.",
    stack: "Python",
  },
};

// Logos in public/logos. A repository that isn't listed gets its first letter.
export const repoLogos: Record<string, string> = {
  "duckdb/duckdb": "duckdb",
  "debezium/debezium": "debezium",
  "snowflakedb/drivers": "snowflake",
  "dbt-labs/dbt": "dbt",
  "apache/airflow": "airflow",
};
