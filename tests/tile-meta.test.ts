import { describe, expect, it } from "vitest";
import { formatTileMeta, extractDurationTag } from "../src/lib/tile-meta";
import type { Entry } from "../src/lib/types";

function makeEntry(overrides: Partial<Entry> = {}): Entry {
  return {
    slug: "test-entry",
    code: "001",
    section: "project",
    title: "Test Entry",
    summary: "",
    media_url: "https://media.mileswaite.net/test.mp4",
    poster_url: null,
    aspect_ratio: "4:5",
    instagram_url: null,
    specs: {},
    sort_order: 1,
    published_at: "2026-12-11T00:00:00.000Z",
    ...overrides,
  };
}

describe("formatTileMeta", () => {
  it("returns aspect ratio when no format spec", () => {
    expect(formatTileMeta(makeEntry())).toBe("4:5");
  });

  it("returns aspect ratio and duration tag when format has duration", () => {
    expect(
      formatTileMeta(
        makeEntry({
          specs: { format: "1080x1350 · 30 fps · 35s" },
        }),
      ),
    ).toBe("4:5 · 35S");
  });

  it("returns aspect ratio only when format has no duration", () => {
    expect(
      formatTileMeta(
        makeEntry({
          specs: { format: "1080x1350 · 30 fps" },
        }),
      ),
    ).toBe("4:5");
  });

  it("handles different aspect ratios", () => {
    expect(formatTileMeta(makeEntry({ aspect_ratio: "16:9" }))).toBe("16:9");
  });
});

describe("extractDurationTag", () => {
  it("extracts duration from format spec", () => {
    expect(extractDurationTag("1080x1350 · 30 fps · 35s")).toBe("35S");
    expect(extractDurationTag("120s")).toBe("120S");
    expect(extractDurationTag("15 seconds")).toBe("15S");
    expect(extractDurationTag("15sec")).toBe("15S");
  });

  it("returns null when no duration found", () => {
    expect(extractDurationTag("1080x1350 · 30 fps")).toBeNull();
    expect(extractDurationTag(undefined)).toBeNull();
    expect(extractDurationTag("")).toBeNull();
  });
});
