/**
 * The subset of the Cloudflare D1 API this site uses.
 * The real `D1Database` binding satisfies it structurally, and tests supply
 * an in-memory SQLite implementation that runs the real migrations.
 */
export interface D1ResultLike<T> {
  results: T[];
}

export interface D1RunResultLike {
  meta: { changes?: number };
}

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<D1ResultLike<T>>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<D1RunResultLike>;
}

export interface D1Like {
  prepare(query: string): D1PreparedStatementLike;
}
