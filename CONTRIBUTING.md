# Contributing

Short human guide. Agents and non-negotiable principles: see [AGENTS.md](AGENTS.md).

## Setup

**Prerequisites:** Node 24 and npm. A Cloudflare account is only needed to deploy.

```bash
npm ci
cp .env.example .dev.vars   # placeholders only; never commit .dev.vars
npm run db:migrate:local
```

## Local checks

Run these before opening a pull request:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run audit:gate
```

Do not add entries to `security/audit-allowlist.json` just to make CI pass. Each entry needs a reason specific to this site and a `review_by` date.

## Branch naming

Branch from `main` with a short, descriptive name:

| Prefix | Use for |
|---|---|
| `feat/<short-slug>` | New behaviour |
| `fix/<short-slug>` | Bug fixes |
| `docs/<short-slug>` | Documentation only |
| `chore/<short-slug>` | Tooling, CI, or dependency housekeeping |
| `refactor/<short-slug>` | Behaviour-preserving restructuring |

Examples: `feat/research-notes`, `fix/tile-video-preload`.

## Pull request flow

1. Create a branch from an up-to-date `main`.
2. Make a small, focused change (one concern per PR).
3. Run the local checks above.
4. Open a pull request against `main` and fill in the pull request template.
5. Wait for **Lint and test**, **Security**, and **CodeQL** to go green.
6. Do not merge, deploy, apply remote D1 migrations, tag a release, or trigger privileged workflows without Miles's go-ahead. Do not push straight to `main`.

State assumptions, concurrent work, and follow-ups in the description. Do not delete or weaken tests solely to make CI pass.

## Definition of done

- Principles in `AGENTS.md` respected (PR flow, no secrets, honest metrics, no client material, fail closed)
- Tests added or updated and passing; lint, type checks, build, and audit gate clean
- No secrets, tokens, private keys, or Cloudflare account IDs in the change (the D1 `database_id` in `wrangler.jsonc` is a resource identifier and is allowed)
- Docs and CHANGELOG updated when behaviour or workflow changes
- Existing CI green on the PR
