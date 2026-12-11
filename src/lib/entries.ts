import type { D1Like } from "./d1";
import type { PublishInput } from "./schema";
import { normalisePublishedAt } from "./schema";
import type { Entry, EntryRow, Section } from "./types";

const COLUMNS =
  "slug, code, section, title, summary, media_url, poster_url, aspect_ratio, instagram_url, specs_json, sort_order, published_at";

function parseSpecs(json: string): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const specs: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "string") specs[key] = value;
    }
    return specs;
  } catch {
    return {};
  }
}

export function toEntry(row: EntryRow): Entry {
  return {
    slug: row.slug,
    code: row.code,
    section: row.section,
    title: row.title,
    summary: row.summary,
    media_url: row.media_url,
    poster_url: row.poster_url,
    aspect_ratio: row.aspect_ratio,
    instagram_url: row.instagram_url,
    specs: parseSpecs(row.specs_json),
    sort_order: Number(row.sort_order),
    published_at: row.published_at,
  };
}

/** Published entries, optionally limited to one section, in display order. */
export async function listEntries(db: D1Like, section?: Section): Promise<Entry[]> {
  const where = ["published_at IS NOT NULL"];
  const binds: unknown[] = [];
  if (section) {
    where.push("section = ?");
    binds.push(section);
  }
  const { results } = await db
    .prepare(`SELECT ${COLUMNS} FROM entries WHERE ${where.join(" AND ")} ORDER BY sort_order ASC, code ASC, id ASC`)
    .bind(...binds)
    .all<EntryRow>();
  return results.map(toEntry);
}

/** One entry by slug. Drafts (no `published_at`) are excluded unless asked for. */
export async function getEntry(
  db: D1Like,
  slug: string,
  options: { includeDrafts?: boolean } = {},
): Promise<Entry | null> {
  const draftFilter = options.includeDrafts ? "" : " AND published_at IS NOT NULL";
  const row = await db
    .prepare(`SELECT ${COLUMNS} FROM entries WHERE slug = ?${draftFilter} LIMIT 1`)
    .bind(slug)
    .first<EntryRow>();
  return row ? toEntry(row) : null;
}

export interface AdjacentEntries {
  prev: Entry | null;
  next: Entry | null;
}

/** Get adjacent (prev/next) entries for navigation, in display order within the same section. */
export async function getAdjacentEntries(db: D1Like, entry: Entry): Promise<AdjacentEntries> {
  const { results } = await db
    .prepare(
      `SELECT ${COLUMNS} FROM entries
       WHERE published_at IS NOT NULL AND section = ?
       ORDER BY sort_order ASC, code ASC, id ASC`,
    )
    .bind(entry.section)
    .all<EntryRow>();

  const entries = results.map(toEntry);
  const index = entries.findIndex((e) => e.slug === entry.slug);
  if (index === -1) return { prev: null, next: null };

  return {
    prev: index > 0 ? (entries[index - 1] ?? null) : null,
    next: index < entries.length - 1 ? (entries[index + 1] ?? null) : null,
  };
}

/** Insert or update an entry keyed by slug. `created` is true for a new slug. */
export async function upsertEntry(
  db: D1Like,
  input: PublishInput,
  now: Date = new Date(),
): Promise<{ created: boolean; entry: Entry }> {
  const existing = await db.prepare("SELECT id FROM entries WHERE slug = ? LIMIT 1").bind(input.slug).first();

  await db
    .prepare(
      `INSERT INTO entries (${COLUMNS})
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (slug) DO UPDATE SET
         code = excluded.code,
         section = excluded.section,
         title = excluded.title,
         summary = excluded.summary,
         media_url = excluded.media_url,
         poster_url = excluded.poster_url,
         aspect_ratio = excluded.aspect_ratio,
         instagram_url = excluded.instagram_url,
         specs_json = excluded.specs_json,
         sort_order = excluded.sort_order,
         published_at = excluded.published_at`,
    )
    .bind(
      input.slug,
      input.code,
      input.section,
      input.title,
      input.summary,
      input.media_url,
      input.poster_url ?? null,
      input.aspect_ratio,
      input.instagram_url ?? null,
      JSON.stringify(input.specs),
      input.sort_order,
      normalisePublishedAt(input.published_at, now),
    )
    .run();

  const entry = await getEntry(db, input.slug, { includeDrafts: true });
  if (!entry) throw new Error(`upsert of ${input.slug} did not persist`);
  return { created: existing === null, entry };
}
