# Runbook: Workers Builds check on pull requests

**Owner:** Miles (Cloudflare dashboard access). Agents do not change dashboard settings.

## Symptom

The GitHub check **"Workers Builds: modules-site"** fails on pull-request branches but passes on `main`:

| Commit | Build ID | Result |
|---|---|---|
| PR #7 head `a10480b` | `72b030ac-d34e-4f23-a83d-29be49446c52` | failure, ~63 s after push |
| PR #8 head `270d1e4` | `d691c2e5-c52d-4ed1-9b18-dd47c4946556` | failure, ~32 s after push |
| PR #9 head | `076247f5-9ad7-4c3d-a0cb-b17da855e4c4` | failure |
| PR #10 (docs only) | `660f0493-006a-4180-9a3c-7acf578906cb` | failure, ~58 s |
| PR #11 (Phase 1, `workers_dev` / `preview_urls` set to `false`) | `7dc5cad2-92a8-4307-a9e3-14a11ec301ad` | failure, ~66 s |
| `main` after merging #7 / #8 | `dd95daee-…`, `994c2668-…` | success (58–118 s) |

What is known (Phase 0, 12 Dec 2026):

- The same code passed `npm run build` in GitHub Actions and later built and deployed from `main`. The application code is not the cause.
- Locally (Windows 11, Node 24.22.3, wrangler 4.173.1), `npm ci`, `npm run build`, `npx wrangler versions upload --dry-run`, and `npx wrangler deploy --dry-run` all succeed. A dry run does not contact the Cloudflare API, so it cannot catch server-side rejections.
- The GitHub check output contains only the build ID, not the error.
- Branch builds run the **non-production branch deploy command** (default `npx wrangler versions upload`). `main` runs the production deploy command (`npx wrangler deploy`). That step is the leading suspect, but this is **not confirmed**.
- Phase 1 sets `"workers_dev": false` and `"preview_urls": false` in `wrangler.jsonc` to match the dashboard. **That did not fix it:** PR #11's branch build still failed. The mismatch is ruled out as the sole cause. A docs-only branch (PR #10) also fails, which again points away from the code and towards the branch build settings or the deploy step.

## Manual check (Miles)

1. Cloudflare dashboard → **Workers & Pages** → **modules-site** → **Deployments** → **Builds**.
2. Open build `076247f5-9ad7-4c3d-a0cb-b17da855e4c4` (PR #9). Copy the full log, especially the last 40 lines and any `✘ [ERROR]` block.
3. **Settings** → **Build**. Record:
   - **Build command** (expected: `npm run build`)
   - **Deploy command** (expected: `npx wrangler deploy`)
   - **Builds for non-production branches**: on or off
   - **Non-production branch deploy command** (default: `npx wrangler versions upload`)
   - **Build variables**: names only, never values (for example `NODE_VERSION`)
   - **API token**: whether it is the auto-generated Workers Builds token or a custom one
4. Also open build `7dc5cad2-92a8-4307-a9e3-14a11ec301ad` (PR #11, with `workers_dev` / `preview_urls` set to `false`) and paste its log. That build already has the explicit settings, so its error is the one to act on. Do not guess past the log.

## Decision (12 Dec 2026)

- **Preview URLs stay off.** A preview version runs with the production `DB` binding and `PUBLISH_API_TOKEN` at a public `*.workers.dev` URL, outside the custom domain's zone protections. If previews are ever wanted, put Cloudflare Access in front of them first, and preferably bind a separate preview D1 database.
- **Non-production branch builds remain a build-only check.** If the log shows that `versions upload` itself cannot succeed with previews off, the fallback is to set the non-production branch deploy command to a no-op. For example, `npx wrangler versions upload --dry-run` validates the bundle and bindings without uploading. This is a dashboard change for Miles.
