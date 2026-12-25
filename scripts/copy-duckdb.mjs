// The DuckDB-WASM engine is 36 MB, so it is copied from node_modules when the
// site is built instead of being committed. The version follows package-lock.json.
import { copyFileSync, mkdirSync } from "node:fs";

const from = "node_modules/@duckdb/duckdb-wasm/dist";
const to = "public/duckdb";

mkdirSync(to, { recursive: true });
for (const file of ["duckdb-eh.wasm", "duckdb-browser-eh.worker.js"]) {
  copyFileSync(`${from}/${file}`, `${to}/${file}`);
}
