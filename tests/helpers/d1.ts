import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import type { D1Like, D1PreparedStatementLike } from "../../src/lib/d1";

const MIGRATIONS_DIR = join(import.meta.dirname, "..", "..", "migrations");

function toSqlValue(value: unknown): SQLInputValue {
  if (value === undefined) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  return value as SQLInputValue;
}

function statement(db: DatabaseSync, sql: string, values: SQLInputValue[]): D1PreparedStatementLike {
  return {
    bind: (...next) => statement(db, sql, next.map(toSqlValue)),
    all: async <T>() => ({ results: db.prepare(sql).all(...values) as T[] }),
    first: async <T>() => (db.prepare(sql).get(...values) as T | undefined) ?? null,
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...values).changes) } }),
  };
}

/**
 * In-memory SQLite database exposing the D1 subset the site uses.
 * Applies the real files in migrations/ in order, like `wrangler d1 migrations apply`.
 */
export function createTestD1(options: { seed?: boolean } = {}): D1Like & { raw: DatabaseSync } {
  const db = new DatabaseSync(":memory:");
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const file of files) {
    if (options.seed === false && file.includes("seed")) continue;
    db.exec(readFileSync(join(MIGRATIONS_DIR, file), "utf8"));
  }
  return { raw: db, prepare: (sql) => statement(db, sql, []) };
}
