/**
 * Single source of truth for response security headers.
 *
 * - Worker responses (on-demand pages, API JSON, 404): applied by src/middleware.ts.
 * - Workers Assets responses (prerendered /research pages, /_astro/*, favicon): the middleware
 *   does not run, so public/_headers carries the same values. tests/security-headers.test.ts
 *   parses that file and fails if it drifts from this module.
 *
 * See docs/decisions/0002-security-headers-and-asset-caching.md.
 */

export const MEDIA_ORIGIN = "https://media.mileswaite.net";

/**
 * SHA-256 of THEME_SCRIPT (src/lib/theme-script.ts), the only inline script on any page.
 * Pinned as a literal because public/_headers is a static file; a test recomputes it.
 */
export const THEME_SCRIPT_HASH = "sha256-cQdb8k55IDBZ7f5XHOGmYhciMpa+/kJaz6o5K/ZCsoA=";

/**
 * Content-Security-Policy directives, in emitted order.
 *
 * style-src keeps 'unsafe-inline': Astro inlines small stylesheets as <style> elements,
 * server-rendered markup carries per-entry `style` attributes (aspect-ratio,
 * view-transition-name), and <ClientRouter /> injects <style> during transitions.
 * Hashing those would need 'unsafe-hashes' plus a hash per entry value. No request or
 * entry data reaches CSS unescaped, so the residual risk is CSS-only injection.
 */
export const CSP_DIRECTIVES: ReadonlyArray<readonly [string, readonly string[]]> = [
  ["default-src", ["'self'"]],
  ["script-src", ["'self'", `'${THEME_SCRIPT_HASH}'`]],
  ["style-src", ["'self'", "'unsafe-inline'"]],
  ["img-src", ["'self'", MEDIA_ORIGIN, "data:"]],
  ["media-src", ["'self'", MEDIA_ORIGIN]],
  ["font-src", ["'self'"]],
  ["connect-src", ["'self'"]],
  ["frame-ancestors", ["'none'"]],
  ["base-uri", ["'self'"]],
  ["form-action", ["'self'"]],
];

export const CONTENT_SECURITY_POLICY = CSP_DIRECTIVES.map(([name, values]) => `${name} ${values.join(" ")}`).join("; ");

/**
 * Headers sent on every HTML, JSON, and static response.
 * The CSP is Report-Only (no report endpoint) until it has been checked in a browser;
 * switching to enforcing mode is a separate change.
 */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy-Report-Only": CONTENT_SECURITY_POLICY,
};

/** Content-hashed build output under /_astro/: safe to cache forever. */
export const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";

/** /favicon.svg keeps a stable URL, so it gets a one-day cache rather than immutable. */
export const FAVICON_CACHE_CONTROL = "public, max-age=86400";

/** Set every security header on a mutable Headers object, replacing existing values. */
export function applySecurityHeaders(headers: Headers): void {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
}
