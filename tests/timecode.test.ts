import { describe, expect, it } from "vitest";
import { formatTimecode, formatDuration, formatFrameCount, parseFpsFromFormat } from "../src/lib/timecode";

describe("formatTimecode", () => {
  it("formats 0 seconds as 00:00:00", () => {
    expect(formatTimecode(0, 30)).toBe("00:00:00");
  });

  it("formats seconds with frames at 30 fps", () => {
    expect(formatTimecode(1.5, 30)).toBe("00:01:15");
    expect(formatTimecode(65.5, 30)).toBe("01:05:15");
  });

  it("formats seconds with frames at 24 fps", () => {
    expect(formatTimecode(1.5, 24)).toBe("00:01:12");
  });

  it("handles negative or invalid values", () => {
    expect(formatTimecode(-1, 30)).toBe("00:00:00");
    expect(formatTimecode(NaN, 30)).toBe("00:00:00");
    expect(formatTimecode(Infinity, 30)).toBe("00:00:00");
  });

  it("defaults to 30 fps when not specified", () => {
    expect(formatTimecode(1)).toBe("00:01:00");
  });
});

describe("formatDuration", () => {
  it("formats 0 seconds as 00:00", () => {
    expect(formatDuration(0)).toBe("00:00");
  });

  it("formats seconds and minutes correctly", () => {
    expect(formatDuration(35)).toBe("00:35");
    expect(formatDuration(65)).toBe("01:05");
    expect(formatDuration(125)).toBe("02:05");
  });

  it("handles negative or invalid values", () => {
    expect(formatDuration(-1)).toBe("00:00");
    expect(formatDuration(NaN)).toBe("00:00");
    expect(formatDuration(Infinity)).toBe("00:00");
  });
});

describe("formatFrameCount", () => {
  it("formats frame count at 30 fps", () => {
    expect(formatFrameCount(1, 30)).toBe("30");
    expect(formatFrameCount(35, 30)).toBe("1050");
  });

  it("handles negative or invalid values", () => {
    expect(formatFrameCount(-1, 30)).toBe("0");
    expect(formatFrameCount(NaN, 30)).toBe("0");
  });
});

describe("parseFpsFromFormat", () => {
  it("parses fps from format string", () => {
    expect(parseFpsFromFormat("1080x1350 · 30 fps · 35s")).toBe(30);
    expect(parseFpsFromFormat("1920x1080 · 24fps")).toBe(24);
    expect(parseFpsFromFormat("60 FPS")).toBe(60);
  });

  it("returns null when format is undefined or has no fps", () => {
    expect(parseFpsFromFormat(undefined)).toBeNull();
    expect(parseFpsFromFormat("1080x1350")).toBeNull();
    expect(parseFpsFromFormat("")).toBeNull();
  });
});
