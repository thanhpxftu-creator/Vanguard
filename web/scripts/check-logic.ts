import { spawnSync } from "node:child_process";
import { Pool } from "pg";

async function main() {
const url = new URL(process.env.DATABASE_URL ?? "postgresql://stocks:stocks@localhost:5433/stocks");
const admin = new Pool({ connectionString: url.toString() });
const name = `vanguard_logic_${process.pid}_${Date.now()}`;
try {
  await admin.query(`create database "${name}"`);
  url.pathname = `/${name}`;
  const result = spawnSync(process.execPath, ["--import", "tsx", "--test", process.argv.includes("--access")?"scripts/access.http.test.ts":"scripts/logic.integration.test.ts"], {
    env: { ...process.env, DATABASE_URL: url.toString() }, stdio: "inherit",
  });
  process.exitCode = result.status ?? 1;
} finally {
  await admin.query(`drop database if exists "${name}" with (force)`);
  await admin.end();
}

}
main().catch(error => { console.error(error); process.exitCode=1; });
