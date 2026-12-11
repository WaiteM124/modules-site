import { describe, expect, it } from "vitest";
import { POST } from "../src/pages/api/publish";
import { getEntry } from "../src/lib/entries";
import { apiContext } from "./helpers/context";
import { createTestD1 } from "./helpers/d1";

const TOKEN = "test-token-0123456789abcdef";

const validPayload = {
  slug: "feedback-lattice",
  code: "002",
  section: "project",
  title: "Feedback Lattice",
  summary: "Feedback network driven by OSC.",
  media_url: "https://media.mileswaite.net/social/feedback-lattice.mp4",
  aspect_ratio: "4:5",
  instagram_url: "https://www.instagram.com/reel/ABC123/",
  specs: { engine: "TouchDesigner 2025", format: "1080x1350 · 30 fps" },
  sort_order: 2,
  published_at: "2026-12-11",
};

function publishRequest(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("https://modules.mileswaite.net/api/publish", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN}`, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function publish(env: Env, request: Request): Promise<Response> {
  return POST(apiContext(request, env));
}

describe("POST /api/publish", () => {
  describe("fails closed when PUBLISH_API_TOKEN is not configured", () => {
    for (const [label, token] of [
      ["unset", undefined],
      ["empty", ""],
      ["whitespace", "   "],
    ] as const) {
      it(`returns 503 when the token is ${label}, even with a bearer header`, async () => {
        const db = createTestD1();
        const env: Env = token === undefined ? { DB: db } : { DB: db, PUBLISH_API_TOKEN: token };
        const response = await publish(env, publishRequest(validPayload, { Authorization: `Bearer ${token ?? ""}` }));
        expect(response.status).toBe(503);
        expect(await response.json()).toEqual({ error: "publish_disabled" });
        expect(await getEntry(db, validPayload.slug, { includeDrafts: true })).toBeNull();
      });
    }
  });

  describe("authentication", () => {
    it("returns 401 with no Authorization header", async () => {
      const db = createTestD1();
      const request = new Request("https://modules.mileswaite.net/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validPayload),
      });
      const response = await publish({ DB: db, PUBLISH_API_TOKEN: TOKEN }, request);
      expect(response.status).toBe(401);
      expect(response.headers.get("WWW-Authenticate")).toMatch(/^Bearer/);
    });

    it.each([
      ["wrong token", `Bearer ${TOKEN}x`],
      ["prefix of token", `Bearer ${TOKEN.slice(0, 8)}`],
      ["wrong scheme", `Basic ${TOKEN}`],
      ["empty bearer", "Bearer "],
    ])("returns 401 for %s and writes nothing", async (_label, header) => {
      const db = createTestD1();
      const response = await publish(
        { DB: db, PUBLISH_API_TOKEN: TOKEN },
        publishRequest(validPayload, { Authorization: header }),
      );
      expect(response.status).toBe(401);
      expect(await getEntry(db, validPayload.slug, { includeDrafts: true })).toBeNull();
    });
  });

  describe("payload validation", () => {
    const env = (): Env => ({ DB: createTestD1(), PUBLISH_API_TOKEN: TOKEN });

    it("returns 400 for malformed JSON", async () => {
      const response = await publish(env(), publishRequest("{not json"));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "invalid_json" });
    });

    it.each([
      ["missing title", { ...validPayload, title: undefined }],
      ["bad section", { ...validPayload, section: "archive" }],
      ["bad slug", { ...validPayload, slug: "Not A Slug" }],
      ["bad code", { ...validPayload, code: "two" }],
      ["media on another host", { ...validPayload, media_url: "https://example.com/a.mp4" }],
      ["http media url", { ...validPayload, media_url: "http://media.mileswaite.net/a.mp4" }],
      ["non-instagram reel url", { ...validPayload, instagram_url: "https://example.com/reel/1" }],
      ["unknown field", { ...validPayload, is_admin: true }],
      ["non-string spec", { ...validPayload, specs: { engine: 5 } }],
      ["array body", [validPayload]],
    ])("returns 400 for %s", async (_label, payload) => {
      const response = await publish(env(), publishRequest(payload));
      expect(response.status).toBe(400);
      expect(((await response.json()) as { error: string }).error).toBe("invalid_payload");
    });

    it("returns 415 for a non-JSON content type", async () => {
      const response = await publish(env(), publishRequest(validPayload, { "Content-Type": "text/plain" }));
      expect(response.status).toBe(415);
    });

    it("returns 413 for an oversized body", async () => {
      const response = await publish(env(), publishRequest({ ...validPayload, summary: "x".repeat(70 * 1024) }));
      expect(response.status).toBe(413);
    });
  });

  describe("upsert", () => {
    it("returns 201 and inserts a new entry, then 200 and updates it by slug", async () => {
      const db = createTestD1();
      const env: Env = { DB: db, PUBLISH_API_TOKEN: TOKEN };

      const created = await publish(env, publishRequest(validPayload));
      expect(created.status).toBe(201);
      expect(created.headers.get("Location")).toBe("/api/modules/feedback-lattice");
      const createdBody = (await created.json()) as { created: boolean; entry: Record<string, unknown> };
      expect(createdBody.created).toBe(true);
      expect(createdBody.entry).toMatchObject({
        slug: "feedback-lattice",
        code: "002",
        section: "project",
        specs: { engine: "TouchDesigner 2025", format: "1080x1350 · 30 fps" },
        published_at: "2026-12-11T00:00:00.000Z",
        poster_url: null,
      });

      const updated = await publish(env, publishRequest({ ...validPayload, title: "Feedback Lattice II" }));
      expect(updated.status).toBe(200);
      expect(((await updated.json()) as { created: boolean }).created).toBe(false);

      const stored = await getEntry(db, "feedback-lattice");
      expect(stored?.title).toBe("Feedback Lattice II");
      const count = db.raw.prepare("SELECT COUNT(*) AS n FROM entries WHERE slug = ?").get("feedback-lattice");
      expect(count).toEqual({ n: 1 });
    });

    it("stores a draft (published_at: null) that stays hidden from public reads", async () => {
      const db = createTestD1();
      const response = await publish(
        { DB: db, PUBLISH_API_TOKEN: TOKEN },
        publishRequest({ ...validPayload, slug: "draft-study", published_at: null }),
      );
      expect(response.status).toBe(201);
      expect(await getEntry(db, "draft-study")).toBeNull();
      expect(await getEntry(db, "draft-study", { includeDrafts: true })).not.toBeNull();
    });
  });
});
