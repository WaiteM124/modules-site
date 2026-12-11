import type { Entry } from "./types";

/**
 * Format compact metadata for a grid tile (e.g., "4:5 · 35S").
 * Derives from aspect_ratio and compact format/duration info when available.
 */
export function formatTileMeta(entry: Entry): string {
  const parts: string[] = [];

  if (entry.aspect_ratio) {
    parts.push(entry.aspect_ratio);
  }

  const durationTag = extractDurationTag(entry.specs.format);
  if (durationTag) {
    parts.push(durationTag);
  }

  return parts.join(" · ");
}

/**
 * Extract a compact duration tag from a format spec string.
 * "1080x1350 · 30 fps · 35s" → "35S"
 * Returns null if no duration found.
 */
export function extractDurationTag(format: string | undefined): string | null {
  if (!format) return null;
  const match = /(\d+)\s*s(?:ec|econds?)?(?:\s|$|·)/i.exec(format);
  return match ? `${match[1]}S` : null;
}
