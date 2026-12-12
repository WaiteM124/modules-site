import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { DOMParser } from "linkedom";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import ModuleGrid from "../src/components/ModuleGrid.astro";
import type { Entry } from "../src/lib/types";

function parse(html: string) {
  const document = new DOMParser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, "text/html");
  for (const node of document.querySelectorAll("script, style")) node.remove();
  return document;
}

function readComponentSource(componentPath: string): string {
  return readFileSync(resolve(__dirname, "..", componentPath), "utf-8");
}

function makeEntry(slug: string, code: string, overrides: Partial<Entry> = {}): Entry {
  return {
    slug,
    code,
    section: "project",
    title: `Entry ${code}`,
    summary: "",
    media_url: `https://media.mileswaite.net/${slug}.mp4`,
    poster_url: null,
    aspect_ratio: "4:5",
    instagram_url: null,
    specs: {},
    sort_order: parseInt(code, 10),
    published_at: "2026-12-11T00:00:00.000Z",
    ...overrides,
  };
}

async function render(component: Parameters<AstroContainer["renderToString"]>[0], props: Record<string, unknown>) {
  const container = await AstroContainer.create();
  return parse(await container.renderToString(component, { props }));
}

describe("ModuleGrid", () => {
  it("renders empty message when no entries", async () => {
    const document = await render(ModuleGrid, { entries: [], label: "Test" });
    expect(document.body.textContent).toContain("No entries.");
  });

  it("renders HeroTile for single entry (small catalogue)", async () => {
    const entries = [makeEntry("test-one", "001")];
    const document = await render(ModuleGrid, { entries, label: "Test" });

    expect(document.querySelector("[data-hero-tile]")).not.toBeNull();
    expect(document.querySelector("[data-module-grid]")).toBeNull();
    expect(document.querySelector("[data-small-catalogue]")).not.toBeNull();
  });

  it("renders 2-column grid for 2 entries (small catalogue)", async () => {
    const entries = [makeEntry("test-one", "001"), makeEntry("test-two", "002")];
    const document = await render(ModuleGrid, { entries, label: "Test" });

    expect(document.querySelector("[data-small-catalogue]")).not.toBeNull();
    expect(document.querySelectorAll("[data-tile]")).toHaveLength(2);
    expect(document.querySelector("[data-hero-tile]")).toBeNull();
    expect(document.querySelector("[data-module-grid]")).toBeNull();
  });

  it("renders 3-column grid for 3+ entries", async () => {
    const entries = [makeEntry("test-one", "001"), makeEntry("test-two", "002"), makeEntry("test-three", "003")];
    const document = await render(ModuleGrid, { entries, label: "Test" });

    expect(document.querySelector("[data-module-grid]")).not.toBeNull();
    expect(document.querySelector("[data-small-catalogue]")).toBeNull();
    expect(document.querySelectorAll("[data-tile]")).toHaveLength(3);
  });

  it("includes tile metadata when available", async () => {
    const entries = [
      makeEntry("test-one", "001", {
        aspect_ratio: "4:5",
        specs: { format: "1080x1350 · 30 fps · 35s" },
      }),
      makeEntry("test-two", "002"),
      makeEntry("test-three", "003"),
    ];
    const document = await render(ModuleGrid, { entries, label: "Test" });

    const metaElements = document.querySelectorAll("[data-tile-meta]");
    expect(metaElements.length).toBeGreaterThan(0);
  });

  it("includes view transition names on tiles", async () => {
    const entries = [makeEntry("test-entry", "001")];
    const document = await render(ModuleGrid, { entries, label: "Test" });

    const transitionEl = document.querySelector("[data-transition-name]");
    expect(transitionEl).not.toBeNull();
    expect(transitionEl?.getAttribute("data-transition-name")).toBe("module-test-entry");
  });
});

describe("ModuleGrid touch/viewport playback", () => {
  const componentSource = readComponentSource("src/components/ModuleGrid.astro");

  it("script detects touch devices via (hover: none) media query", () => {
    expect(componentSource).toContain('matchMedia("(hover: none)")');
    expect(componentSource).toContain("isTouch");
  });

  it("script creates touchPlayObserver with 0.6 threshold for viewport playback", () => {
    expect(componentSource).toContain("touchPlayObserver");
    expect(componentSource).toContain("threshold: 0.6");
  });

  it("script respects prefers-reduced-motion by not enabling touch autoplay", () => {
    expect(componentSource).toContain("prefers-reduced-motion: reduce");
    expect(componentSource).toContain("reduceMotion");
    expect(componentSource).toContain("isTouch.matches && !reduceMotion.matches");
  });

  it("script includes safeReloadAndPlay helper for view transition recovery", () => {
    expect(componentSource).toContain("needsReload");
    expect(componentSource).toContain("safeReloadAndPlay");
    expect(componentSource).toContain("video.error");
    expect(componentSource).toContain("NETWORK_NO_SOURCE");
  });

  it("script cleans up touchPlayObserver on astro:before-swap", () => {
    expect(componentSource).toContain("touchPlayObserver?.disconnect()");
    expect(componentSource).toContain('addEventListener("astro:before-swap", cleanupTiles)');
  });

  it("script tracks active touch videos for cleanup", () => {
    expect(componentSource).toContain("activeTouchVideos");
    expect(componentSource).toContain("activeTouchVideos.add(video)");
    expect(componentSource).toContain("activeTouchVideos.delete(video)");
    expect(componentSource).toContain("activeTouchVideos.clear()");
  });

  it("script keeps desktop hover/focus behavior unchanged for non-touch devices", () => {
    expect(componentSource).toContain('addEventListener("pointerenter"');
    expect(componentSource).toContain('addEventListener("pointerleave"');
    expect(componentSource).toContain('addEventListener("focus"');
    expect(componentSource).toContain('addEventListener("blur"');
  });
});
