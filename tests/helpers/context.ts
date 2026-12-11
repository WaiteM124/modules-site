import type { APIContext } from "astro";

/** Minimal APIContext for calling route handlers directly. */
export function apiContext(request: Request, env: Env, params: Record<string, string | undefined> = {}): APIContext {
  return {
    request,
    url: new URL(request.url),
    params,
    locals: { runtime: { env } },
  } as unknown as APIContext;
}
