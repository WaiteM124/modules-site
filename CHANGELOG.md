# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `modules.mileswaite.net` site: Astro 5 (server output) on Cloudflare Workers with Tailwind CSS v4.
- Projects (`/`) and Research (`/research`) grids with 2px gutters, hover/focus video previews, and module detail pages (`/modules/[slug]`) with a full-bleed player, sound toggle, and spec table.
- Typographic `L / D` theme toggle (dark default), persisted in `localStorage` and applied before paint.
- D1 schema (`migrations/0001_init.sql`) and seed entry `001 Colour Wave / Wireframe Study` (`migrations/0002_seed_first_module.sql`).
- `GET /api/modules`, `GET /api/modules/[slug]`, and a fail-closed, bearer-token `POST /api/publish` with Zod validation and upsert by slug.
- Vitest suite (publish, read API, theme toggle), production audit gate with a reviewed allowlist, and ADR 0001.

### Changed

- Replaced the template's Python scaffolding, eval gate, Docker, and Terraform with the Node toolchain. CI now runs lint, typecheck, test, and build; CodeQL scans JavaScript/TypeScript; Dependabot tracks npm.

## [0.1.0] - 2026-11-26

### Added

- Initial engineering-standards template: AGENTS.md, Cursor rules, PR template, lint/test CI, offline eval gate, and a minimal Python skeleton.
