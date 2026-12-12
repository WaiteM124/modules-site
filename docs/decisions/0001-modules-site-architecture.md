# 0001: modules-site architecture: Astro 5 on Cloudflare Workers, D1, R2, and a fail-closed publish API

**Status:** Accepted
**Date:** 2026-12-11

---

## Context

`modules.mileswaite.net` indexes Miles Waite's real-time TouchDesigner audiovisual modules. The site needs to:

- Render a full-bleed video grid and per-module detail pages, with a typographic `L / D` theme toggle and no theme flash.
- Read entries from a store that Miles's own tooling can update without a redeploy.
- Serve video that is already hosted on the public Cloudflare R2 domain `https://media.mileswaite.net`.
- Let new entries be published over HTTP, safely, from scripts.

The domain and media already live on Cloudflare.

## Decision

1. **Astro 5, server output, `@astrojs/cloudflare` adapter**, with TypeScript strict and Tailwind CSS v4 (Vite plugin). Pages and API routes render on demand in a Worker, so new entries appear without a rebuild. Astro 5 has no separate `hybrid` mode: `output: "server"` with per-route `prerender` covers the same need. HTML and list responses send `Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=600`.
2. **Cloudflare Workers + static assets** (`wrangler.jsonc`, `main: dist/_worker.js/index.js`, `assets.directory: dist`), deployed to the custom domain `modules.mileswaite.net`.
3. **Cloudflare D1** (`DB` binding, database `modules-db`) holds one `entries` table (`migrations/0001_init.sql`), seeded with entry `001` (`migrations/0002_seed_first_module.sql`). `specs_json` holds free-form technical specs as a JSON object of strings. The detail page maps known keys to fixed rows (System, Resolution / FPS, Control / MIDI / OSC, Notes, Date), and unknown keys fold into Notes. `published_at IS NULL` means a draft, hidden from all public reads.
4. **R2 for media, read-only by URL.** D1 stores absolute `https://media.mileswaite.net/...` URLs, and the browser fetches them directly from R2's public domain. The Worker does not proxy media, so no R2 binding is needed. A placeholder `MEDIA` binding is left commented out in `wrangler.jsonc` for later server-side use. The publish schema only accepts media URLs on that host.
5. **Fail-closed publish API (`POST /api/publish`).**
   - If `PUBLISH_API_TOKEN` is unset, empty, or whitespace, the route **always** returns `503`. It checks this before reading headers or body, so a misconfigured deploy can never accept writes.
   - `Authorization: Bearer <token>` is compared in constant time. Both values are hashed with SHA-256 and the digests are compared with XOR-accumulate, so neither content nor length leaks through timing. Any failure returns `401`.
   - Only `application/json` is accepted (`415`), and the body is capped at 64 KiB (`413`). Astro's `checkOrigin` CSRF guard also stays on.
   - The body is validated with a strict Zod 4 schema (`400`, with unknown keys rejected), then upserted by `slug` with `INSERT … ON CONFLICT(slug) DO UPDATE`. The response is `201` for a new slug and `200` for an update.
6. **Read API:** `GET /api/modules[?section=project|research]` returns an ordered JSON array (`sort_order`, then `code`). `GET /api/modules/[slug]` returns one entry or `404`. An invalid `section` is `400`.
7. **Testing:** Vitest under Astro's `getViteConfig`. Route modules are called directly with a stub `APIContext`. D1 is replaced by `tests/helpers/d1.ts`, which runs the **real migration files** against in-memory SQLite (`node:sqlite`). Components are rendered with the Astro Container API, which is how the `L / D` toggle is checked for having no icons.
8. **Sessions disabled** (`session.driver: "null"`), because the site keeps no per-user state. This stops the adapter from requiring a `SESSION` KV namespace.

## Alternatives

- **Static Astro build plus a JSON file in git.** Simpler, but every new module would need a commit and a deploy, and it would leave no route for scripted publishing.
- **Cloudflare Pages Functions.** These still work, but Cloudflare now steers new projects to Workers with static assets, which also gives one config file and custom-domain routing.
- **Astro 6/7.** These are newer and get security fixes that 5.x no longer receives (see Consequences). The brief specified Astro 5, so this PR pins `astro@^5.18.2` and `@astrojs/cloudflare@^12.6`. Upgrading is a follow-up.
- **Workers KV or R2 JSON objects instead of D1.** KV has no ordering, filtering, or uniqueness constraints. D1 gives SQL ordering, a `UNIQUE(slug)` upsert, and versioned migrations.
- **Miniflare / `@cloudflare/vitest-pool-workers` for tests.** These are closer to production, but heavier and tied to specific Wrangler versions. Because `node:sqlite` runs the same migrations, the SQL itself is still tested. The Wrangler smoke test (see the README) covers the runtime.
- **Comparing tokens with `crypto.subtle.timingSafeEqual`.** That function exists only on Workers, not in Node, and it needs equal lengths. The digest-then-compare approach is portable and hides the length.

## Consequences

- New entries go live through `POST /api/publish` (or a D1 migration) without redeploying, behind 60 to 300 seconds of caching.
- The site depends on `PUBLISH_API_TOKEN` being set with `wrangler secret put`. Until it is, publishing returns `503`, which is intended.
- **Astro 5 is past its fix window.** `npm audit` reports advisories against `astro@5.18.2` that are fixed only in 6/7. None of the high or critical ones reaches a feature this site uses. Since this ADR was written the site has gained `<ClientRouter />` view transitions and prerendered `/research` pages. Re-checked on 2026-12-12: no error page is prerendered (`404.astro` renders on demand and there is no `500.astro`), there are no `transition:*` directives (view-transition names are plain `style` values built from slugs), and there is no `define:vars`, server islands, `base`, MDX, dynamic slot or tag names, or image optimisation (the image service is `passthrough`). Each accepted advisory is listed with its reason and a `review_by` date in `security/audit-allowlist.json`. `scripts/audit-gate.mjs` fails CI on any new high or critical advisory, or on an expired entry. **Follow-up:** upgrade to the current Astro major and remove the `astro` allowlist entries.
- All packages are pinned to one Vite 6 copy (`overrides.vite: "$vite"`) and `@astrojs/language-server ~2.16` (the last line that supports Astro 5's compiler), so that `astro check` and Vitest agree with Astro 5. Dependabot ignores major bumps of `astro`, `@astrojs/*`, and `vite`.
- The template's Python scaffolding (package, pytest, evals, prompts, Dockerfile, Terraform) has been removed, because it does not apply to this site. The template's engineering standards (PR flow, no secrets, fail closed, CodeQL, dependency audit, pre-commit with gitleaks) are kept and adapted to Node.
