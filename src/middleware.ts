import { defineMiddleware } from "astro:middleware";
import { applySecurityHeaders } from "./lib/security-headers";

/**
 * Security headers on every Worker response. Static assets bypass the Worker;
 * public/_headers mirrors the same values (tests/security-headers.test.ts enforces the match).
 */
export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  applySecurityHeaders(response.headers);
  return response;
});
