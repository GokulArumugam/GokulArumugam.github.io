import type { AsyncDuckDB } from "@duckdb/duckdb-wasm";

// The dynamic import keeps DuckDB out of the page bundle. The engine and worker
// are served from /duckdb (see scripts/copy-duckdb.mjs).
const assets = {
  mainModule: "/duckdb/duckdb-eh.wasm",
  mainWorker: "/duckdb/duckdb-browser-eh.worker.js",
};

export async function startDuckDB(): Promise<AsyncDuckDB> {
  const duckdb = await import("@duckdb/duckdb-wasm");
  const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), new Worker(assets.mainWorker));
  await db.instantiate(assets.mainModule);
  return db;
}
