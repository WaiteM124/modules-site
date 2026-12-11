export const SECTIONS = ["project", "research"] as const;
export type Section = (typeof SECTIONS)[number];

/** Public shape of an entry, as returned by the API and used by pages. */
export interface Entry {
  slug: string;
  code: string;
  section: Section;
  title: string;
  summary: string;
  media_url: string;
  poster_url: string | null;
  aspect_ratio: string;
  instagram_url: string | null;
  specs: Record<string, string>;
  sort_order: number;
  published_at: string | null;
}

/** Row shape of the `entries` table (selected columns). */
export interface EntryRow {
  slug: string;
  code: string;
  section: Section;
  title: string;
  summary: string;
  media_url: string;
  poster_url: string | null;
  aspect_ratio: string;
  instagram_url: string | null;
  specs_json: string;
  sort_order: number;
  published_at: string | null;
}

export function isSection(value: unknown): value is Section {
  return typeof value === "string" && (SECTIONS as readonly string[]).includes(value);
}
