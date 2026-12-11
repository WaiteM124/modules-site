import { describe, expect, it } from "vitest";
import { GET as getModule } from "../src/pages/api/modules/[slug]";
import { GET as listModules } from "../src/pages/api/modules/index";
import type { Entry } from "../src/lib/types";
import { apiContext } from "./helpers/context";
import { createTestD1 } from "./helpers/d1";

function seededEnv(): Env {
  const db = createTestD1();
  db.raw.exec(`
    INSERT INTO entries (slug, code, section, title, media_url, sort_order, published_at)
    VALUES
      ('lattice-notes', 'R-001', 'research', 'Lattice Notes', 'https://media.mileswaite.net/r1.mp4', 1, '2026-12-11T00:00:00.000Z'),
      ('second-study', '002', 'project', 'Second Study', 'https://media.mileswaite.net/p2.mp4', 2, '2026-12-11T00:00:00.000Z'),
      ('hidden-draft', '003', 'project', 'Hidden Draft', 'https://media.mileswaite.net/p3.mp4', 3, NULL);
  `);
  return { DB: db };
}

async function list(env: Env, query = ""): Promise<Response> {
  return listModules(apiContext(new Request(`https://modules.mileswaite.net/api/modules${query}`), env));
}

async function get(env: Env, slug: string): Promise<Response> {
  return getModule(apiContext(new Request(`https://modules.mileswaite.net/api/modules/${slug}`), env, { slug }));
}

describe("GET /api/modules", () => {
  it("returns all published entries in sort order with a Cache-Control header", async () => {
    const response = await list(seededEnv());
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("application/json");
    expect(response.headers.get("Cache-Control")).toMatch(/max-age=\d+/);
    const entries = (await response.json()) as Entry[];
    expect(entries.map((e) => e.slug)).toEqual(["colour-wave-wireframe-study", "lattice-notes", "second-study"]);
  });

  it("filters to projects with ?section=project", async () => {
    const entries = (await (await list(seededEnv(), "?section=project")).json()) as Entry[];
    expect(entries.map((e) => e.code)).toEqual(["001", "002"]);
    expect(entries.every((e) => e.section === "project")).toBe(true);
  });

  it("filters to research with ?section=research", async () => {
    const entries = (await (await list(seededEnv(), "?section=research")).json()) as Entry[];
    expect(entries.map((e) => e.code)).toEqual(["R-001"]);
  });

  it("returns 400 for an unknown section", async () => {
    const response = await list(seededEnv(), "?section=archive");
    expect(response.status).toBe(400);
  });

  it("exposes the seeded entry 001 with parsed specs", async () => {
    const [first] = (await (await list(seededEnv(), "?section=project")).json()) as Entry[];
    expect(first).toEqual({
      slug: "colour-wave-wireframe-study",
      code: "001",
      section: "project",
      title: "Colour Wave / Wireframe Study",
      summary:
        "MIDI-driven wireframe geometry and GLSL colour wave triggered directly from Ableton Live into TouchDesigner.",
      media_url: "https://media.mileswaite.net/social/2026-12-10_miditest12_4_colorwave_30s_v3_closeups_4x5_final.mp4",
      poster_url: null,
      aspect_ratio: "4:5",
      instagram_url: "https://www.instagram.com/reel/Dgz8ZVsB-Mv/",
      specs: {
        engine: "TouchDesigner 2025",
        audio_control: "Ableton Live (MIDI/OSC)",
        format: "1080x1350 · 30 fps · 35s",
        shader: "GLSL colour wave",
      },
      sort_order: 1,
      published_at: "2026-12-10T00:00:00.000Z",
    });
  });
});

describe("GET /api/modules/[slug]", () => {
  it("returns 200 and the entry for a published slug", async () => {
    const response = await get(seededEnv(), "colour-wave-wireframe-study");
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toMatch(/max-age=\d+/);
    expect(((await response.json()) as Entry).code).toBe("001");
  });

  it("returns 404 for an unknown slug", async () => {
    const response = await get(seededEnv(), "does-not-exist");
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "not_found" });
  });

  it("returns 404 for a draft", async () => {
    expect((await get(seededEnv(), "hidden-draft")).status).toBe(404);
  });

  it("returns 404 for a malformed slug without querying", async () => {
    expect((await get({}, "../etc/passwd")).status).toBe(404);
  });
});
