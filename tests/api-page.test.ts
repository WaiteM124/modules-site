import { describe, expect, it } from "vitest";
import { createTestD1 } from "./helpers/d1";
import { apiContext } from "./helpers/context";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("/api page source", () => {
  const pageSource = readFileSync(join(import.meta.dirname, "../src/pages/api/index.astro"), "utf-8");

  it("documents GET /api/modules endpoint", () => {
    expect(pageSource).toContain("/api/modules");
    expect(pageSource).toContain("Published entries, JSON array");
  });

  it("documents the section query parameter", () => {
    expect(pageSource).toContain("?section=project");
    expect(pageSource).toContain("?section=research");
  });

  it("documents GET /api/modules/:slug endpoint", () => {
    expect(pageSource).toContain("/api/modules/:slug");
    expect(pageSource).toContain("Single entry by slug");
  });

  it("documents POST /api/publish endpoint", () => {
    expect(pageSource).toContain("/api/publish");
    expect(pageSource).toContain("Authorization: Bearer");
  });

  it("documents the publish payload schema fields", () => {
    const requiredFields = ["slug", "code", "section", "title", "media_url"];
    const optionalFields = [
      "summary",
      "poster_url",
      "aspect_ratio",
      "instagram_url",
      "specs",
      "sort_order",
      "published_at",
    ];

    for (const field of requiredFields) {
      expect(pageSource).toContain(`>${field}<`);
    }
    for (const field of optionalFields) {
      expect(pageSource).toContain(`>${field}<`);
    }
  });

  it("includes curl example for GET /api/modules", () => {
    expect(pageSource).toContain("curl https://modules.mileswaite.net/api/modules");
  });

  it("includes copy buttons", () => {
    expect(pageSource).toContain("copy-btn");
    expect(pageSource).toContain("Copy");
  });

  it("includes Raw JSON link to /api/modules", () => {
    expect(pageSource).toContain('href="/api/modules"');
    expect(pageSource).toContain("Raw JSON");
  });

  it("renders live JSON preview from D1", () => {
    expect(pageSource).toContain("Live response");
    expect(pageSource).toContain("liveJson");
    expect(pageSource).toContain("listEntries");
  });

  it("uses existing styling patterns (hairline borders, monospace)", () => {
    expect(pageSource).toContain("hairline-t");
    expect(pageSource).toContain("hairline-b");
    expect(pageSource).toContain("font-mono");
    expect(pageSource).toContain("text-muted");
    expect(pageSource).toContain("bg-surface");
  });

  it("uses BaseLayout", () => {
    expect(pageSource).toContain("BaseLayout");
    expect(pageSource).toContain('title="API"');
  });

  it("sets prerender to false for SSR", () => {
    expect(pageSource).toContain("export const prerender = false");
  });
});

describe("Footer API link", () => {
  const footerSource = readFileSync(join(import.meta.dirname, "../src/components/Footer.astro"), "utf-8");

  it("contains a link to /api with label /api", () => {
    expect(footerSource).toContain('href: "/api"');
    expect(footerSource).toContain('label: "/api"');
  });

  it("does not contain the old /api/modules link", () => {
    expect(footerSource).not.toContain('href: "/api/modules"');
    expect(footerSource).not.toContain('label: "/api/modules"');
  });
});

describe("Existing API routes remain unchanged", () => {
  it("GET /api/modules still returns JSON array of entries", async () => {
    const { GET } = await import("../src/pages/api/modules/index");
    const db = createTestD1();
    const env = { DB: db };
    const request = new Request("https://modules.mileswaite.net/api/modules");

    const response = await GET(apiContext(request, env));
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("application/json");
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
  });

  it("GET /api/modules supports ?section=project filter", async () => {
    const { GET } = await import("../src/pages/api/modules/index");
    const db = createTestD1();
    db.raw.exec(`
      INSERT INTO entries (slug, code, section, title, media_url, sort_order, published_at)
      VALUES ('test-proj', '099', 'project', 'Test Project', 'https://media.mileswaite.net/t.mp4', 99, '2026-12-11T00:00:00.000Z');
    `);
    const env = { DB: db };
    const request = new Request("https://modules.mileswaite.net/api/modules?section=project");

    const response = await GET(apiContext(request, env));
    expect(response.status).toBe(200);
    const entries = (await response.json()) as { section: string }[];
    expect(entries.every((e) => e.section === "project")).toBe(true);
  });

  it("GET /api/modules supports ?section=research filter", async () => {
    const { GET } = await import("../src/pages/api/modules/index");
    const db = createTestD1();
    const env = { DB: db };
    const request = new Request("https://modules.mileswaite.net/api/modules?section=research");

    const response = await GET(apiContext(request, env));
    expect(response.status).toBe(200);
    const entries = (await response.json()) as { section: string }[];
    expect(entries.every((e) => e.section === "research")).toBe(true);
  });

  it("POST /api/publish returns 503 when token is not configured", async () => {
    const { POST } = await import("../src/pages/api/publish");
    const db = createTestD1({ seed: false });
    const env = { DB: db };
    const payload = {
      slug: "test-entry",
      code: "001",
      section: "project",
      title: "Test Entry",
      media_url: "https://media.mileswaite.net/test.mp4",
    };
    const request = new Request("https://modules.mileswaite.net/api/publish", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer some-token",
      },
      body: JSON.stringify(payload),
    });

    const response = await POST(apiContext(request, env));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "publish_disabled" });
  });

  it("POST /api/publish returns 401 with wrong token", async () => {
    const { POST } = await import("../src/pages/api/publish");
    const db = createTestD1({ seed: false });
    const env = { DB: db, PUBLISH_API_TOKEN: "correct-token" };
    const payload = {
      slug: "test-entry",
      code: "001",
      section: "project",
      title: "Test Entry",
      media_url: "https://media.mileswaite.net/test.mp4",
    };
    const request = new Request("https://modules.mileswaite.net/api/publish", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer wrong-token",
      },
      body: JSON.stringify(payload),
    });

    const response = await POST(apiContext(request, env));
    expect(response.status).toBe(401);
  });

  it("POST /api/publish returns 201 with valid token and payload", async () => {
    const { POST } = await import("../src/pages/api/publish");
    const db = createTestD1({ seed: false });
    const env = { DB: db, PUBLISH_API_TOKEN: "test-token" };
    const payload = {
      slug: "new-module",
      code: "002",
      section: "project",
      title: "New Module",
      media_url: "https://media.mileswaite.net/new.mp4",
    };
    const request = new Request("https://modules.mileswaite.net/api/publish", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer test-token",
      },
      body: JSON.stringify(payload),
    });

    const response = await POST(apiContext(request, env));
    expect(response.status).toBe(201);
    const body = (await response.json()) as { created: boolean };
    expect(body.created).toBe(true);
  });
});
