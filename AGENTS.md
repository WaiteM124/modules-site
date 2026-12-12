# AGENTS.md — contributor & agent guide

Single source of truth for humans and AI agents (including Cursor) working in this repository.

**Product:** `modules.mileswaite.net` is a sparse, gallery-style index of Miles Waite's real-time TouchDesigner audiovisual modules. It has two sections: **Projects** (finished modules) and **Research** (studies and notes). Each entry has a looping video, a short objective description, and a technical spec table. It is for people who want to see the work and its technical setup. A token-protected publish API lets Miles's own tooling add or update entries.

**Owner:** Miles Waite

**This repository is public.** Treat every commit as world-readable.

---

## Non-negotiable principles

1. **Every change goes through a pull request.** Do not commit or push straight to `main`, including from a local machine. Open a branch, open a PR, and wait for CI to go green.
2. **No secrets.** Never commit secrets, API tokens, private keys, Cloudflare account IDs, or real D1 database IDs. `wrangler.jsonc` and `.env.example` hold placeholders only. Local secrets go in `.dev.vars` (git-ignored). Production secrets are set with `wrangler secret put`. If a secret is found, remove it from git history and tell the owner which keys to rotate.
3. **Never invent metrics or results.** Report only what was actually run and measured. Do not invent specs, dates, frame rates, or durations for entries: use only values Miles supplied.
4. **Never use client code or data.** Do not copy client material, and do not name client systems or projects in this repository.
5. **Tests are the spec.** Write tests first or alongside the code. Do not delete, skip, or weaken tests or the audit allowlist solely to make CI pass.
6. **Fail closed.** `POST /api/publish` returns `503` whenever `PUBLISH_API_TOKEN` is unset or empty. It never allows an unauthenticated write. Missing bindings return an error; they never fall back to an open behaviour.
7. **Miles merges.** Agents do not merge pull requests, deploy, apply remote D1 migrations, create releases, or dispatch privileged workflows without his go-ahead.

---

## Design rules (do not drift)

- **Reference:** Nonotak Studio. A full-bleed, tight-gutter (`2px`) visual grid where the renders carry the screen. No ornamental chrome.
- **Tone:** detached, objective, catalogue-like. No hype copy, slogans, emoji, or decorative icons.
- **Theme toggle:** the plain letters `L / D`. The active letter is ink-coloured and underlined; the other is muted. **Never use sun or moon icons or SVGs.** The theme is stored in `localStorage` under `theme` and applied by the inline `<head>` script before paint. Dark is the default.
- **Palette:** use only the CSS variables in `src/styles/global.css` (`canvas`, `surface`, `ink`, `muted`, `line`), through the Tailwind colours `bg-canvas`, `text-muted`, and so on. Do not add colours.
- **Type:** Inter for titles and text. IBM Plex Mono for index codes (`001`, `R-001`), dimensions, dates, and spec values.
- **Grid:** 1 / 2 / 3 columns (mobile / `md` / `lg`), `2px` gaps, uniform 4:5 tiles. A tile shows a still frame at rest and plays a muted loop on hover or focus. Video loads lazily, and users who prefer reduced motion get stills only.

---

## Repository layout

| Path | Role |
|---|---|
| `src/pages/` | Astro routes: `/`, `/research`, `/modules/[slug]`, `404`, and `api/` endpoints |
| `src/pages/api/` | Thin route wrappers. All logic is in `src/lib/handlers.ts` |
| `src/lib/` | Typed logic: D1 repository (`entries.ts`), Zod schema (`schema.ts`), constant-time auth (`auth.ts`), handlers, spec-table mapping |
| `src/components/`, `src/layouts/` | Header, footer, `L / D` toggle, grid, tile, base layout |
| `src/styles/global.css` | Tailwind v4 entry point, palette variables, hairline utilities |
| `src/lib/security-headers.ts`, `public/_headers` | Security headers and Report-Only CSP. The middleware applies them to Worker responses; `_headers` repeats them for Workers Assets (prerendered pages, `/_astro/*`). A test keeps the two identical (ADR 0002) |
| `migrations/` | D1 SQL migrations, applied in order by Wrangler |
| `tests/` | Vitest. `tests/helpers/d1.ts` runs the real migrations on in-memory SQLite (`node:sqlite`) |
| `scripts/audit-gate.mjs`, `security/audit-allowlist.json` | Dependency audit gate, with a reason and review date for each accepted advisory |
| `wrangler.jsonc` | Worker, D1, and (optional) R2 bindings. Placeholders only |
| `docs/decisions/` | Architecture decision records. Start with `0001-modules-site-architecture.md` |
| `docs/runbooks/` | Manual steps for Miles (Cloudflare dashboard and zone changes) |
| `.cursor/rules/` | Cursor rules that summarise this file for scoped globs |
| `.github/workflows/` | Lint and test (lint, typecheck, test, build), Security (audit gate), CodeQL, release |

Stack: **Astro 5** (server output, `@astrojs/cloudflare` adapter), TypeScript strict, Tailwind CSS v4, Zod 4, Cloudflare Workers + D1, media from the public R2 domain `https://media.mileswaite.net`. Node 24.

---

## How to run and test

```bash
npm ci
cp .env.example .dev.vars        # set PUBLISH_API_TOKEN locally; never commit .dev.vars
npm run db:migrate:local         # creates and seeds the local D1 database under .wrangler/
npm run dev                      # astro dev with local D1 bindings

npm run lint                     # ESLint + Prettier
npm run typecheck                # astro check
npm test                         # Vitest
npm run build                    # astro build -> dist/, then scripts/check-csp.mjs
npm run preview                  # wrangler dev against the built worker
npm run audit:gate               # npm audit (prod) against security/audit-allowlist.json
npm run check                    # lint + typecheck + test + build
```

---

## Publish API contract

`POST /api/publish` with `Authorization: Bearer <PUBLISH_API_TOKEN>` and `Content-Type: application/json`.

| Status | When |
|---|---|
| `503` | `PUBLISH_API_TOKEN` unset or empty (checked before anything else) |
| `401` | Missing, malformed, or wrong bearer token (constant-time compare) |
| `415` / `413` | Body not JSON / larger than 64 KiB |
| `400` | Malformed JSON, or the body fails the Zod schema in `src/lib/schema.ts` (unknown keys are rejected) |
| `201` / `200` | Created / updated, upserted by `slug` |

`media_url` and `poster_url` must be `https://media.mileswaite.net/...`. `instagram_url` must be an `https` instagram.com URL. If `published_at` is omitted it defaults to now. If it is `null`, the entry is a draft, hidden from pages and the read API.

---

## Engineering standards

- TypeScript strict (`astro/tsconfigs/strictest`). No `any` at boundaries.
- Keep route files thin. Put logic in `src/lib/`, where tests can call it without a Worker.
- Every SQL statement is parameterised with `.bind()`. Never interpolate request values into SQL.
- Small, focused PRs. One concern per PR, with assumptions and out-of-scope items stated.
- Astro 5 is pinned on purpose (see ADR 0001). Do not bump major versions of `astro`, `@astrojs/*`, or `vite` in a feature PR.
- Headers and CSP live in `src/lib/security-headers.ts` and `public/_headers`; change both together. The theme bootstrap is the only inline script. Do not add `is:inline` scripts or new origins without updating the CSP (ADR 0002).
- Docs track behaviour. Update the README, ADRs, CHANGELOG, and this file when behaviour, contracts, or run instructions change.
- When a Cursor rule and this file conflict, **this file wins**.

### Definition of done

- [ ] Principles above respected (PR flow, no secrets, honest data, no client material, fail closed)
- [ ] Tests added or updated, and existing tests not weakened
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and `npm run audit:gate` pass
- [ ] Docs and CHANGELOG updated if behaviour or workflow changed

---

## Workflow for agents

1. **Read before writing.** Inspect the layout, ADRs, neighbouring tests, and this file. Match existing patterns.
2. **Plan large changes.** For multi-file work, outline the approach, files touched, and risks before coding.
3. **Do not weaken tests or the audit allowlist** solely to make CI pass. An allowlist entry needs a reason specific to this site and a `review_by` date.
4. **State assumptions in the PR.**
5. **Do not merge, deploy, or run remote D1 migrations** without Miles's go-ahead.
6. **Cursor rules.** Follow `.cursor/rules/*.mdc`. When in conflict, this file wins.

---

## Related docs

- [README.md](README.md): overview, API, and deployment
- [CONTRIBUTING.md](CONTRIBUTING.md): branch naming, PR flow, and local checks
- [CHANGELOG.md](CHANGELOG.md): notable changes
- [docs/decisions/](docs/decisions/): architecture decision records
- [docs/threat-model.md](docs/threat-model.md): threat model
- [SECURITY.md](SECURITY.md): how to report vulnerabilities
