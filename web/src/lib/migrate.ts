import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "./db";

const MIGRATIONS_DIR = path.join(process.cwd(), "db", "migrations");

// Chạy các file db/migrations/*.sql chưa áp dụng, theo thứ tự tên file.
export async function migrate() {
  await pool.query("create schema if not exists app");
  await pool.query(`
    create table if not exists app.schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )`);

  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();
  const applied = new Set(
    (await pool.query<{ name: string }>("select name from app.schema_migrations")).rows.map(
      (r) => r.name,
    ),
  );

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(path.join(MIGRATIONS_DIR, file), "utf8");
    const client = await pool.connect();
    try {
      await client.query("begin");
      await client.query(sql);
      await client.query("insert into app.schema_migrations (name) values ($1)", [file]);
      await client.query("commit");
      console.log(`[migrate] applied ${file}`);
    } catch (err) {
      await client.query("rollback");
      throw err;
    } finally {
      client.release();
    }
  }
}
