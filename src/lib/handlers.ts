import { parseBearerToken, timingSafeEqual } from "./auth";
import { getEntry, listEntries, upsertEntry } from "./entries";
import { LIST_CACHE_CONTROL, NO_STORE, errorResponse, json } from "./http";
import { z } from "zod";
import { SLUG_PATTERN, publishSchema } from "./schema";
import { isSection } from "./types";

/** Largest accepted publish body, in bytes. */
export const MAX_PUBLISH_BYTES = 64 * 1024;

/** GET /api/modules[?section=project|research] */
export async function handleListModules(url: URL, env: Env): Promise<Response> {
  const section = url.searchParams.get("section");
  if (section !== null && !isSection(section)) {
    return errorResponse(400, "invalid_section", { allowed: ["project", "research"] });
  }
  if (!env.DB) return errorResponse(503, "storage_unavailable");
  const entries = await listEntries(env.DB, section ?? undefined);
  return json(entries, 200, { "Cache-Control": LIST_CACHE_CONTROL });
}

/** GET /api/modules/[slug] */
export async function handleGetModule(slug: string | undefined, env: Env): Promise<Response> {
  if (!slug || slug.length > 120 || !SLUG_PATTERN.test(slug)) {
    return errorResponse(404, "not_found");
  }
  if (!env.DB) return errorResponse(503, "storage_unavailable");
  const entry = await getEntry(env.DB, slug);
  if (!entry) return errorResponse(404, "not_found");
  return json(entry, 200, { "Cache-Control": LIST_CACHE_CONTROL });
}

/**
 * POST /api/publish
 *
 * Order of checks (fail closed):
 *   503 publishing disabled (no token configured)
 *   401 missing or wrong bearer token
 *   415 / 413 / 400 body type, size, JSON, schema
 *   201 created / 200 updated
 */
export async function handlePublish(request: Request, env: Env): Promise<Response> {
  const expected = env.PUBLISH_API_TOKEN?.trim();
  if (!expected) return errorResponse(503, "publish_disabled");

  const presented = parseBearerToken(request.headers.get("Authorization"));
  if (!presented || !(await timingSafeEqual(presented, expected))) {
    return errorResponse(401, "unauthorized", {}, { "WWW-Authenticate": 'Bearer realm="publish"' });
  }

  const contentType = request.headers.get("Content-Type") ?? "";
  if (!/^application\/json\b/i.test(contentType)) {
    return errorResponse(415, "unsupported_media_type", { expected: "application/json" });
  }

  const declaredLength = Number(request.headers.get("Content-Length") ?? "0");
  if (declaredLength > MAX_PUBLISH_BYTES) return errorResponse(413, "payload_too_large");
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_PUBLISH_BYTES) {
    return errorResponse(413, "payload_too_large");
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return errorResponse(400, "invalid_json");
  }

  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(400, "invalid_payload", { issues: z.flattenError(parsed.error) });
  }

  if (!env.DB) return errorResponse(503, "storage_unavailable");
  const { created, entry } = await upsertEntry(env.DB, parsed.data);
  return json({ created, entry }, created ? 201 : 200, {
    "Cache-Control": NO_STORE,
    Location: `/api/modules/${entry.slug}`,
  });
}
