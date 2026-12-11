import { z } from "zod";
import { SECTIONS } from "./types";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MEDIA_HOST = "media.mileswaite.net";
const INSTAGRAM_HOSTS = ["www.instagram.com", "instagram.com"];

function httpsUrlOnHosts(hosts: readonly string[], message: string) {
  return z
    .string()
    .trim()
    .max(2048)
    .refine((value) => {
      try {
        const url = new URL(value);
        return url.protocol === "https:" && hosts.includes(url.hostname) && !url.username && !url.password;
      } catch {
        return false;
      }
    }, message);
}

const mediaUrl = httpsUrlOnHosts([MEDIA_HOST], `must be an https URL on ${MEDIA_HOST}`);
const instagramUrl = httpsUrlOnHosts(INSTAGRAM_HOSTS, "must be an https instagram.com URL");

const publishedAt = z.union([z.iso.datetime({ offset: true }), z.iso.date()]);

/** Body accepted by POST /api/publish. Unknown keys are rejected. */
export const publishSchema = z
  .object({
    slug: z.string().max(120).regex(SLUG_PATTERN, "must be lowercase kebab-case"),
    code: z.string().regex(/^(?:R-)?\d{3,4}$/, "must look like 001 or R-001"),
    section: z.enum(SECTIONS),
    title: z.string().trim().min(1).max(200),
    summary: z.string().trim().max(2000).default(""),
    media_url: mediaUrl,
    poster_url: mediaUrl.nullable().optional(),
    aspect_ratio: z
      .string()
      .regex(/^[1-9]\d?:[1-9]\d?$/, "must look like 4:5 or 16:9")
      .default("16:9"),
    instagram_url: instagramUrl.nullable().optional(),
    specs: z
      .record(z.string().regex(/^[a-z][a-z0-9_]{0,39}$/), z.string().trim().max(300))
      .refine((specs) => Object.keys(specs).length <= 20, "at most 20 specs")
      .default({}),
    sort_order: z.number().int().min(-1_000_000).max(1_000_000).default(0),
    /** ISO date or datetime. Omitted: now. `null`: unpublished draft (hidden from the site and API). */
    published_at: publishedAt.nullable().optional(),
  })
  .strict();

export type PublishInput = z.infer<typeof publishSchema>;

/** Normalise `published_at` to a full ISO timestamp, `null` for drafts. */
export function normalisePublishedAt(value: string | null | undefined, now: Date = new Date()): string | null {
  if (value === null) return null;
  if (value === undefined) return now.toISOString();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value}T00:00:00.000Z`;
  return new Date(value).toISOString();
}
