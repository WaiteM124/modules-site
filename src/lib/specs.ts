import type { Entry } from "./types";

export interface SpecRow {
  label: string;
  value: string;
}

/** Spec keys that map to each fixed row of the technical table, in priority order. */
const ROWS: ReadonlyArray<{ label: string; keys: readonly string[] }> = [
  { label: "System", keys: ["system", "engine"] },
  { label: "Resolution / FPS", keys: ["resolution_fps", "format", "resolution"] },
  { label: "Control / MIDI / OSC", keys: ["control", "audio_control", "midi", "osc"] },
  { label: "Notes", keys: ["notes", "shader"] },
];

const EMPTY = "—";

/** Format an ISO timestamp as YYYY-MM-DD (UTC). */
export function formatDate(iso: string | null): string {
  if (!iso) return EMPTY;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? EMPTY : date.toISOString().slice(0, 10);
}

/** Build the fixed technical spec table for an entry. Unmapped spec keys are folded into Notes. */
export function specRows(entry: Entry): SpecRow[] {
  const used = new Set<string>();
  const rows = ROWS.map(({ label, keys }) => {
    const values: string[] = [];
    for (const key of keys) {
      const value = entry.specs[key];
      if (value) {
        values.push(value);
        used.add(key);
      }
    }
    return { label, values };
  });

  const notes = rows.find((row) => row.label === "Notes");
  for (const [key, value] of Object.entries(entry.specs)) {
    if (!used.has(key) && value) notes?.values.push(`${key.replace(/_/g, " ")}: ${value}`);
  }

  return [
    ...rows.map(({ label, values }) => ({ label, value: values.length ? values.join(" · ") : EMPTY })),
    { label: "Date", value: formatDate(entry.published_at) },
  ];
}

/** CSS aspect-ratio value from "4:5". Falls back to 16 / 9. */
export function cssAspectRatio(ratio: string): string {
  const match = /^(\d+):(\d+)$/.exec(ratio);
  return match ? `${match[1]} / ${match[2]}` : "16 / 9";
}
