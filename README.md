# modules.mileswaite.net

Index of real-time TouchDesigner audiovisual modules by Miles Waite: a full-bleed video grid of **Projects** and **Research**, per-module pages with a technical spec table, and a small JSON API.

Astro 5 (server output) on Cloudflare Workers, with entries in D1 and media on R2 (`https://media.mileswaite.net`). See [ADR 0001](docs/decisions/0001-modules-site-architecture.md).

## Routes

| Route | Purpose |
|---|---|
| `/` | Projects grid |
| `/research` | Research grid |
| `/modules/[slug]` | Full-bleed player, description, spec table (System, Resolution / FPS, Control / MIDI / OSC, Notes, Date), Instagram Reel link |
| `GET /api/modules` | Published entries in display order. Optional `?section=project\|research`. Cached (`max-age=60, s-maxage=300`) |
| `GET /api/modules/[slug]` | One published entry, or `404` |
| `POST /api/publish` | Token-protected upsert by `slug` (fails closed: `503` with no token configured) |

## Local development

Requires Node 24.

```bash
npm ci
cp .env.example .dev.vars          # set PUBLISH_API_TOKEN to any local value
npm run db:migrate:local           # local D1 under .wrangler/ (schema + seed 001)
npm run dev                        # http://localhost:4321
```

Checks (all run in CI):

```bash
npm run lint && npm run typecheck && npm test && npm run build
npm run audit:gate
```

To smoke-test the built Worker in the real runtime:

```bash
npm run build && npm run preview   # wrangler dev, http://localhost:8787
```

## Publishing an entry

```bash
curl -X POST https://modules.mileswaite.net/api/publish \
  -H "Authorization: Bearer $PUBLISH_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "slug": "example-study",
    "code": "002",
    "section": "project",
    "title": "Example Study",
    "summary": "One objective sentence.",
    "media_url": "https://media.mileswaite.net/social/example.mp4",
    "poster_url": "https://media.mileswaite.net/social/example.jpg",
    "aspect_ratio": "4:5",
    "instagram_url": "https://www.instagram.com/reel/XXXXXXXXXXX/",
    "specs": { "engine": "TouchDesigner 2025", "audio_control": "Ableton Live (MIDI/OSC)", "format": "1080x1350 · 30 fps" },
    "sort_order": 2
  }'
```

`201` means created and `200` means updated. `published_at` defaults to now. `"published_at": null` stores a hidden draft. The full contract is in [AGENTS.md](AGENTS.md#publish-api-contract).

## Deploying (Miles, after merge)

```bash
npx wrangler login
npx wrangler d1 create modules-db                 # prints the database_id
#   set that database_id in wrangler.jsonc (see note below)
npx wrangler d1 migrations apply modules-db --remote
npx wrangler secret put PUBLISH_API_TOKEN         # paste a value from: openssl rand -base64 32
npm run build
npx wrangler deploy
```

`wrangler.jsonc` holds the real D1 `database_id`, because Workers Builds deploys from the committed file. It is a resource identifier, not a credential. Secrets, tokens, and the Cloudflare account ID are never committed. The custom domain route (`modules.mileswaite.net`) is created by `wrangler deploy`, provided the `mileswaite.net` zone is on the same Cloudflare account.

## Repository standards

Created from `WaiteM124/ai-project-template`. See [AGENTS.md](AGENTS.md), [CONTRIBUTING.md](CONTRIBUTING.md), and [SECURITY.md](SECURITY.md).
