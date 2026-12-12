# Architecture Decision Records

Lightweight ADRs for durable choices in this repository. Prefer reconstructing decisions from code and the README over inventing rationale.

## Format

Project records are `NNNN-short-title.md` (from `0001`), started from [ADR-000-template.md](ADR-000-template.md). The `ADR-001`/`ADR-002` records came with the template and keep their original names. Take the next free number, and rebase before adding one to avoid number clashes.

## Index

| ADR | Title | Status |
|---|---|---|
| [000](ADR-000-template.md) | ADR template | — |
| [001](ADR-001-use-ai-project-template.md) | Use the ai-project-template engineering standards | Accepted |
| [002](ADR-002-template-platform-defaults.md) | Platform defaults for security, observability, and delivery | Superseded in part by 0001 (Python, eval, Docker, and Terraform defaults removed) |
| [0001](0001-modules-site-architecture.md) | modules-site architecture: Astro 5 on Cloudflare Workers, D1, R2, and a fail-closed publish API | Accepted |
| [0002](0002-security-headers-and-asset-caching.md) | Security headers on every response class, immutable build assets, and a Report-Only CSP | Accepted |

When behaviour changes, update the relevant ADR (or supersede it) and keep `AGENTS.md` in sync.
