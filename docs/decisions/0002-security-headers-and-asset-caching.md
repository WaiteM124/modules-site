# 0002: Security headers on every response class, immutable build assets, and a Report-Only CSP

**Status:** Accepted
**Date:** 2026-12-12

---

## Context

The site serves four classes of response:

| Class | Served by | Example |
|---|---|---|
| On-demand HTML | Worker (Astro SSR) | `/`, `/modules/[slug]`, `/api`, 404 |
| API JSON | Worker | `/api/modules`, `/api/publish` |
| Prerendered HTML | Workers Assets | `/research`, `/research/001-subpixel-sdf-kick` |
| Build output and static files | Workers Assets | `/_astro/*.js`, `/_astro/*.css`, fonts, `/favicon.svg` |

`src/middleware.ts` only runs for Worker responses. On 12 Dec 2026 (read-only checks against the live site), the prerendered `/research` pages had no `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, or `Permissions-Policy` header. Content-hashed `/_astro/*` files were sent with `Cache-Control: public, max-age=0, must-revalidate`, so browsers revalidated them on every visit. There was no Content-Security-Policy.

## Decision

1. **One source of truth.** `src/lib/security-headers.ts` defines the header names and values. The middleware applies them to Worker responses, and `public/_headers` (Workers Assets format) repeats them for asset responses. `tests/security-headers.test.ts` parses `public/_headers` and fails if it differs from the module. The file is static, so it cannot import the module. A test is the cheapest way to keep the two copies in step.
2. **Caching.**
   - `/_astro/*`: `public, max-age=31536000, immutable`. The filenames are content-hashed by Vite.
   - `/favicon.svg`: `public, max-age=86400`. The URL is stable, so it gets one day rather than immutable.
   - **Prerendered HTML keeps the Workers Assets default** (`ETag` with revalidation). Its URLs are stable and its content changes on every deploy that touches it, and it must always point at the current hashed assets. A revalidation that returns `304` costs one small round trip, while a stale `max-age` would show old pages for its whole lifetime after a deploy. Worker HTML keeps `LIST_CACHE_CONTROL` from ADR 0001.
3. **Content-Security-Policy, Report-Only first, with no report endpoint.**
   `default-src 'self'; script-src 'self' 'sha256-…'; style-src 'self' 'unsafe-inline'; img-src 'self' https://media.mileswaite.net data:; media-src 'self' https://media.mileswaite.net; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`.
   Enforcing mode is a later, separate change, made once the site has been checked in a browser with the Report-Only header.
4. **Hand-rolled header, not Astro's CSP.** Astro 5.18 offers only `experimental.csp`, which emits a `<meta http-equiv="content-security-policy">` tag (`astro/dist/runtime/server/render/head.js`). A meta CSP cannot be Report-Only, ignores `frame-ancestors`, and does not cover API JSON. Revisit this after the Astro major upgrade (Phase 4).
5. **Exactly one inline script.** The theme bootstrap lives in `src/lib/theme-script.ts` and is rendered verbatim by `BaseLayout.astro`. Its SHA-256 is pinned in `THEME_SCRIPT_HASH`; a test recomputes it, so any edit to the script fails CI until the hash is updated. Astro used to inline small processed scripts (for example the theme toggle) into the HTML, and their hashes would change with every bundler change. `astro.config.mjs` now sets `vite.build.assetsInlineLimit` so that `.js` is never inlined; CSS keeps Vite's 4 KiB default. As a backstop, `scripts/check-csp.mjs` runs as part of `npm run build` and fails the build if any inline script in `dist/**/*.html` is not hashed in `dist/_headers`.
6. **`style-src 'unsafe-inline'` is kept.** Three things need it:
   - Astro inlines small stylesheets as `<style>`.
   - Markup carries per-entry `style` attributes (`aspect-ratio`, `view-transition-name`).
   - `<ClientRouter />` injects `<style>` during transitions.

   Hashing those would need `'unsafe-hashes'` plus a hash per entry value. Entry data reaches CSS only through Astro's attribute escaping, so the remaining risk is CSS-only injection.
7. **No `*.workers.dev` URL or preview URLs.** `wrangler.jsonc` sets `workers_dev: false` and `preview_urls: false` to match the dashboard. A preview version would run with the production `DB` binding and `PUBLISH_API_TOKEN` at a URL outside the zone's protections. Non-production branch builds are build-only checks (see `docs/runbooks/workers-builds.md`).

## Alternatives

- **Generate `public/_headers` from the TS module at build time.** This would remove the duplicated copy, but it adds a build step that Workers Builds must run before `astro build` copies `public/`. A failing test gives the same guarantee with less machinery.
- **Hash every inline script after the build and inject the hashes.** Prerendered and Worker-rendered pages would need the same list, and the Worker cannot read `dist/_headers`. Keeping scripts external avoids the problem. The cost is one more cacheable, immutable request for each small component script.
- **Nonces.** These need per-response HTML rewriting in the Worker and do not work for prerendered pages served by Workers Assets.
- **A short `max-age` with `stale-while-revalidate` for prerendered HTML.** Rejected for the staleness reason in Decision 2.

## Consequences

- Every response class carries `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and the Report-Only CSP.
- Small component scripts (theme toggle, module grid, API page, detail page) load as separate `/_astro/*.js` files instead of being inlined. Each is immutable-cached after the first visit.
- Changing the theme script, adding an `is:inline` script, or adding an external origin (fonts, analytics, a new media host) requires updating `src/lib/security-headers.ts` and `public/_headers` together. The tests point at both.
- Violations show up only in the browser console until a report endpoint is agreed.
