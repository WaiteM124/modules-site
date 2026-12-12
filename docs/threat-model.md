# Threat model

**Status:** Initial
**Last updated:** 2026-12-11

## Purpose and scope

`modules.mileswaite.net` is a public, read-mostly portfolio: SSR pages and a JSON read API backed by Cloudflare D1, plus one write endpoint (`POST /api/publish`) used only by Miles's own tooling. Video and posters are served directly from the public R2 domain `media.mileswaite.net`. In scope: the Worker, the D1 database, the publish token, CI, and dependencies. Out of scope: R2 bucket administration and the Cloudflare account itself.

## Assets

| Asset | Sensitivity | Notes |
|---|---|---|
| `PUBLISH_API_TOKEN` | Critical | Whoever holds it can change every entry. Kept as a Wrangler secret and in a local `.dev.vars` only |
| D1 `entries` content | Medium | Public once published. Its integrity matters (defacement, malicious links) |
| Draft entries (`published_at` null) | Low–medium | Unreleased work. Never returned by public routes |
| Cloudflare account / database IDs | Medium | Never committed. Placeholders only |
| Source code | Low | Public repository |

## Trust boundaries

| Boundary | Inside | Outside |
|---|---|---|
| Visitor → Worker | Route handlers, Zod schema, D1 queries | Browsers, crawlers, any API caller |
| Publisher → `/api/publish` | Token check, validation, upsert | Anyone without the token |
| Worker → D1 | Parameterised statements via the `DB` binding | — |
| Browser → R2 media | Absolute URLs restricted to `https://media.mileswaite.net` | Other hosts (rejected by the schema) |
| CI → repository | Least-privilege workflow tokens | Fork pull requests, third-party actions |

## Threats and mitigations

| Threat | Mitigation | Status |
|---|---|---|
| Unauthenticated writes because the token was never configured | `/api/publish` returns `503` when the token is unset, empty, or whitespace, before reading anything else. Tested | Done |
| Token guessing / timing attacks | Bearer token compared as SHA-256 digests with constant-time XOR (no length leak). `401` on any mismatch | Done. Add Cloudflare rate limiting on `/api/publish` if abuse appears |
| SQL injection | All statements use `.bind()`. `section` is validated against an enum | Done |
| Stored XSS / malicious links via entry fields | Astro escapes all expressions, and `set:html` is never used. URLs must be `https` and limited to `media.mileswaite.net` / `instagram.com`. Strict schema rejects unknown keys | Done |
| Oversized or hostile payloads | `415` for non-JSON, `413` above 64 KiB, Zod length limits on every field, at most 20 specs | Done |
| CSRF on publish | A bearer header is required (browsers do not attach it automatically). JSON-only. Astro `checkOrigin` on | Done |
| Draft leakage | Every public query filters `published_at IS NOT NULL`. Tested | Done |
| Clickjacking / MIME sniffing / script injection | `src/lib/security-headers.ts`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and a CSP. Applied by the middleware to Worker responses and by `public/_headers` to Workers Assets responses (ADR 0002) | Done. CSP is Report-Only; enforcing mode is a follow-up |
| Secrets in git | `.gitignore` (`.dev.vars`, `.env*`), placeholders in `wrangler.jsonc`, gitleaks pre-commit, GitHub secret scanning and push protection | Repository settings applied by hand |
| Vulnerable dependencies | `npm run audit:gate` in CI fails on new high/critical advisories. Accepted ones need a reason and review date. CodeQL. Dependabot | Done. See residual risks |

## Residual risks

- **Astro 5.18.2 has unpatched advisories** (fixed only in Astro 6/7). They are assessed as not reachable with the features this site uses (see `security/audit-allowlist.json`), but an upgrade to the current Astro major is the real fix. Owner: Miles. Review by 2027-03-11.
- There is a single shared publish token and no per-request audit log. Rotate it with `wrangler secret put PUBLISH_API_TOKEN` if it may have leaked.
- Cache headers (`s-maxage=300`) mean a bad entry can stay visible at the edge for up to about 5 minutes after it is corrected.
