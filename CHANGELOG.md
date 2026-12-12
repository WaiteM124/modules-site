# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Dark mode default:** New visitors always start in dark mode (`D`), regardless of OS/browser `prefers-color-scheme: light`. Preference persists in `localStorage`.
- **Custom minimal video player:** Replaced browser default controls with a custom 1px hairline player on detail pages (`/modules/[slug]`):
  - Full-width 1px hairline scrub/progress track with buffered indicator and pointer/touch/keyboard scrubbing.
  - Live monospace timecode readout (`MM:SS:FF` at the clip's nominal fps, parsed from `specs.format` or defaulting to 30) plus total duration and frame counter.
  - Plain-text controls: `PLAY` / `PAUSE`, `MUTE` / `UNMUTE`, `FULL` (fullscreen toggle). No icons, no rounded pill buttons.
  - Keyboard shortcuts on detail page: `Space` (play/pause), `M` (mute/unmute), `F` (fullscreen), `←` / `→` (prev/next module navigation when available).
  - Prev/Next navigation links in the detail page footer.
- **Composed layout for small catalogues (1–2 entries):** When the homepage (`/`) or research page (`/research`) has only 1 entry, renders a deliberate asymmetric split layout (large 4:5 media frame, hairline-ruled index with specs). With 2 entries, renders a balanced 2-column grid. With 3+ entries, the existing tight 2px-gutter 3-column desktop grid.
- **Astro View Transitions:** Enabled native `<ClientRouter />` with `view-transition-name` matching between grid tiles and detail page for smooth morphing navigation. All client scripts (theme toggle, tile hover listeners, video player) re-initialise cleanly on `astro:page-load` and clean up on `astro:before-swap`.
- **Tile metadata:** Grid tiles now display a quiet right-hand monospace tag with aspect ratio and compact duration (e.g., `4:5 · 35S`) when available.
- **New tests:** Added tests for timecode formatting, tile metadata formatting, small-catalogue layouts, video player markup, and dark-mode default.
- **New lib modules:** `src/lib/timecode.ts` (timecode formatting helpers) and `src/lib/tile-meta.ts` (tile metadata formatting).
- **New components:** `HeroTile.astro` (single-entry hero layout), `VideoPlayer.astro` (custom video player).
- **Adjacent entry navigation:** `getAdjacentEntries` function in `src/lib/entries.ts` for prev/next module links.

- `modules.mileswaite.net` site: Astro 5 (server output) on Cloudflare Workers with Tailwind CSS v4.
- Projects (`/`) and Research (`/research`) grids with 2px gutters, hover/focus video previews, and module detail pages (`/modules/[slug]`) with a full-bleed player, sound toggle, and spec table.
- Typographic `L / D` theme toggle (dark default), persisted in `localStorage` and applied before paint.
- D1 schema (`migrations/0001_init.sql`) and seed entry `001 Colour Wave / Wireframe Study` (`migrations/0002_seed_first_module.sql`).
- `GET /api/modules`, `GET /api/modules/[slug]`, and a fail-closed, bearer-token `POST /api/publish` with Zod validation and upsert by slug.
- Vitest suite (publish, read API, theme toggle), production audit gate with a reviewed allowlist, and ADR 0001.

### Changed

- **Repository policy:** the D1 `database_id` in `wrangler.jsonc` is a resource identifier and may be committed (Workers Builds needs it). Secrets, tokens, private keys, and Cloudflare account IDs are still never committed. AGENTS.md, CONTRIBUTING.md, README, threat model, and Cursor rules updated.
- **Docs:** AGENTS.md, Cursor frontend rule, and ADR 0001 describe the theme toggle as lowercase `l / d`, matching the merged header change.
- Replaced the template's Python scaffolding, eval gate, Docker, and Terraform with the Node toolchain. CI now runs lint, typecheck, test, and build; CodeQL scans JavaScript/TypeScript; Dependabot tracks npm.

## [0.1.0] - 2026-11-26

### Added

- Initial engineering-standards template: AGENTS.md, Cursor rules, PR template, lint/test CI, offline eval gate, and a minimal Python skeleton.
