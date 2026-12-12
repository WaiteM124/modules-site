import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { DOMParser } from "linkedom";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import VideoPlayer from "../src/components/VideoPlayer.astro";
import type { Entry } from "../src/lib/types";

function parse(html: string) {
  const document = new DOMParser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, "text/html");
  return document;
}

function readComponentSource(componentPath: string): string {
  return readFileSync(resolve(__dirname, "..", componentPath), "utf-8");
}

function makeEntry(overrides: Partial<Entry> = {}): Entry {
  return {
    slug: "test-entry",
    code: "001",
    section: "project",
    title: "Test Entry",
    summary: "A test entry",
    media_url: "https://media.mileswaite.net/test.mp4",
    poster_url: "https://media.mileswaite.net/test.jpg",
    aspect_ratio: "4:5",
    instagram_url: null,
    specs: { format: "1080x1350 · 30 fps · 35s" },
    sort_order: 1,
    published_at: "2026-12-11T00:00:00.000Z",
    ...overrides,
  };
}

async function render(component: Parameters<AstroContainer["renderToString"]>[0], props: Record<string, unknown>) {
  const container = await AstroContainer.create();
  const html = await container.renderToString(component, { props });
  return parse(html);
}

function parseWithoutScripts(html: string) {
  const document = new DOMParser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, "text/html");
  for (const node of document.querySelectorAll("script, style")) node.remove();
  return document;
}

async function renderRaw(component: Parameters<AstroContainer["renderToString"]>[0], props: Record<string, unknown>) {
  const container = await AstroContainer.create();
  return await container.renderToString(component, { props });
}

describe("VideoPlayer", () => {
  it("renders the video element with correct attributes", async () => {
    const entry = makeEntry();
    const document = await render(VideoPlayer, { entry });

    const video = document.querySelector("video#module-player");
    expect(video).not.toBeNull();
    expect(video?.getAttribute("src")).toBe(entry.media_url);
    expect(video?.getAttribute("poster")).toBe(entry.poster_url);
    expect(video?.hasAttribute("muted")).toBe(true);
    expect(video?.hasAttribute("loop")).toBe(true);
    expect(video?.hasAttribute("playsinline")).toBe(true);
  });

  it("renders plain-text PLAY button (no icons)", async () => {
    const document = parseWithoutScripts(await renderRaw(VideoPlayer, { entry: makeEntry() }));

    const playBtn = document.querySelector("[data-player-play]");
    expect(playBtn).not.toBeNull();
    expect(playBtn?.textContent?.trim()).toBe("PLAY");
    expect(document.querySelectorAll("svg, img, i")).toHaveLength(0);
  });

  it("renders plain-text MUTE button (no icons)", async () => {
    const document = parseWithoutScripts(await renderRaw(VideoPlayer, { entry: makeEntry() }));

    const muteBtn = document.querySelector("[data-player-mute]");
    expect(muteBtn).not.toBeNull();
    expect(muteBtn?.textContent?.trim()).toBe("MUTE");
  });

  it("renders plain-text FULL button (no icons)", async () => {
    const document = parseWithoutScripts(await renderRaw(VideoPlayer, { entry: makeEntry() }));

    const fullBtn = document.querySelector("[data-player-full]");
    expect(fullBtn).not.toBeNull();
    expect(fullBtn?.textContent?.trim()).toBe("FULL");
  });

  it("renders 1px hairline scrub track", async () => {
    const document = await render(VideoPlayer, { entry: makeEntry() });

    const scrubTrack = document.querySelector("[data-player-scrub]");
    expect(scrubTrack).not.toBeNull();
    expect(scrubTrack?.classList.contains("h-[1px]")).toBe(true);
  });

  it("renders timecode display elements", async () => {
    const document = await render(VideoPlayer, { entry: makeEntry() });

    expect(document.querySelector("[data-player-time]")).not.toBeNull();
    expect(document.querySelector("[data-player-duration]")).not.toBeNull();
    expect(document.querySelector("[data-player-frames]")).not.toBeNull();
  });

  it("includes fps from format spec in data attribute", async () => {
    const entry = makeEntry({ specs: { format: "1080x1350 · 24 fps · 35s" } });
    const document = await render(VideoPlayer, { entry });

    const player = document.querySelector("[data-video-player]");
    expect(player?.getAttribute("data-fps")).toBe("24");
  });

  it("defaults to 30 fps when format has no fps", async () => {
    const entry = makeEntry({ specs: {} });
    const document = await render(VideoPlayer, { entry });

    const player = document.querySelector("[data-video-player]");
    expect(player?.getAttribute("data-fps")).toBe("30");
  });

  it("includes view transition name when provided", async () => {
    const document = await render(VideoPlayer, {
      entry: makeEntry(),
      transitionName: "module-test-entry",
    });

    const video = document.querySelector("video");
    expect(video?.getAttribute("data-transition-name")).toBe("module-test-entry");
  });

  it("renders progress and buffered indicators", async () => {
    const document = await render(VideoPlayer, { entry: makeEntry() });

    expect(document.querySelector("[data-player-progress]")).not.toBeNull();
    expect(document.querySelector("[data-player-buffered]")).not.toBeNull();
    expect(document.querySelector("[data-player-handle]")).not.toBeNull();
  });
});

describe("VideoPlayer recovery logic", () => {
  const componentSource = readComponentSource("src/components/VideoPlayer.astro");

  it("script includes needsReload helper for view transition recovery", () => {
    expect(componentSource).toContain("needsReload");
    expect(componentSource).toContain("video.error");
    expect(componentSource).toContain("NETWORK_NO_SOURCE");
    expect(componentSource).toContain("HAVE_NOTHING");
  });

  it("script includes safeReloadAndPlay helper", () => {
    expect(componentSource).toContain("safeReloadAndPlay");
    expect(componentSource).toContain("video.load()");
  });

  it("script includes one-shot error handler for automatic recovery", () => {
    expect(componentSource).toContain("handleVideoError");
    expect(componentSource).toContain("errorRecoveryAttempted");
    expect(componentSource).toContain('addEventListener("error", handleVideoError, { once: true })');
  });

  it("play button handler uses safeReloadAndPlay for error recovery", () => {
    expect(componentSource).toContain("function handlePlay()");
    expect(componentSource).toContain("safeReloadAndPlay(v)");
  });

  it("script cleans up error handler on player cleanup", () => {
    expect(componentSource).toContain('v.removeEventListener("error", handleVideoError)');
  });
});
