/// <reference types="astro/client" />

type D1Like = import("./lib/d1").D1Like;

interface Env {
  /** Cloudflare D1 database holding the `entries` table. */
  DB?: D1Like;
  /** Bearer token for POST /api/publish. Unset or empty disables publishing (503). */
  PUBLISH_API_TOKEN?: string;
}

type Runtime = import("@astrojs/cloudflare").Runtime<Env>;

declare namespace App {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface Locals extends Runtime {}
}
