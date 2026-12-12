import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { APIContext, MiddlewareNext } from "astro";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { DOMParser } from "linkedom";
import { afterAll, describe, expect, it } from "vitest";
import BaseLayout from "../src/layouts/BaseLayout.astro";
import {
  CONTENT_SECURITY_POLICY,
  CSP_DIRECTIVES,
  FAVICON_CACHE_CONTROL,
  IMMUTABLE_CACHE_CONTROL,
  SECURITY_HEADERS,
  THEME_SCRIPT_HASH,
} from "../src/lib/security-headers";
import { THEME_SCRIPT } from "../src/lib/theme-script";
import { onRequest } from "../src/middleware";

const ROOT = join(import.meta.dirname, "..");

function sha256(text: string): string {
  return `sha256-${createHash("sha256").update(text, "utf8").digest("base64")}`;
}

/** Minimal parser for the Workers Assets `_headers` format: path line, then indented `Name: value`. */
function parseHeadersFile(text: string): Map<string, Map<string, string>> {
  const rules = new Map<string, Map<string, string>>();
  let current: Map<string, string> | undefined;
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === "" || line.trimStart().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      current = new Map();
      rules.set(line.trim(), current);
      continue;
    }
    if (!current) throw new Error(`Header line before any path: ${line}`);
    const colon = line.indexOf(":");
    current.set(line.slice(0, colon).trim(), line.slice(colon + 1).trim());
  }
  return rules;
}

function scriptSrc(): string[] {
  return [...(CSP_DIRECTIVES.find(([name]) => name === "script-src")?.[1] ?? [])];
}

/** Bodies of inline, executable <script> elements (no src, JS type), as a browser parses them. */
function inlineScripts(html: string): string[] {
  const document = new DOMParser().parseFromString(html, "text/html");
  return [...document.querySelectorAll("script:not([src])")]
    .filter((script) => !/^application\/(ld\+)?json$/i.test(script.getAttribute("type") ?? ""))
    .map((script) => script.textContent ?? "");
}

describe("theme script hash", () => {
  it("THEME_SCRIPT_HASH is the SHA-256 of THEME_SCRIPT", () => {
    expect(THEME_SCRIPT_HASH, "theme script changed: update THEME_SCRIPT_HASH and public/_headers").toBe(
      sha256(THEME_SCRIPT),
    );
  });

  it("script-src allows the theme script hash and no unsafe sources", () => {
    expect(scriptSrc()).toEqual(["'self'", `'${THEME_SCRIPT_HASH}'`]);
    expect(CONTENT_SECURITY_POLICY).not.toMatch(/unsafe-eval|script-src[^;]*unsafe-inline/);
  });

  it("every inline script BaseLayout renders is hashed in script-src", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(BaseLayout, { props: { title: "t" } });
    const scripts = inlineScripts(html);

    expect(scripts).toContain(THEME_SCRIPT);
    for (const body of scripts) expect(scriptSrc()).toContain(`'${sha256(body)}'`);
  });

  it("BaseLayout is the only source file with an is:inline script", () => {
    const astroFiles = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
          ? astroFiles(join(dir, entry.name))
          : entry.name.endsWith(".astro")
            ? [join(dir, entry.name)]
            : [],
      );
    const withInline = astroFiles(join(ROOT, "src"))
      .filter((file) => /<script[^>]*\bis:inline/.test(readFileSync(file, "utf8")))
      .map((file) => file.slice(ROOT.length + 1).replaceAll("\\", "/"));

    expect(withInline).toEqual(["src/layouts/BaseLayout.astro"]);
  });
});

describe("Content-Security-Policy (Report-Only)", () => {
  it("is sent in report-only mode with the agreed directives", () => {
    expect(SECURITY_HEADERS["Content-Security-Policy"]).toBeUndefined();
    expect(SECURITY_HEADERS["Content-Security-Policy-Report-Only"]).toBe(CONTENT_SECURITY_POLICY);
    expect(CONTENT_SECURITY_POLICY).toBe(
      [
        "default-src 'self'",
        `script-src 'self' '${THEME_SCRIPT_HASH}'`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' https://media.mileswaite.net data:",
        "media-src 'self' https://media.mileswaite.net",
        "font-src 'self'",
        "connect-src 'self'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; "),
    );
    expect(CONTENT_SECURITY_POLICY).not.toMatch(/report-uri|report-to/);
  });
});

describe("middleware", () => {
  const context = {} as APIContext;

  it("sets every security header on Worker responses", async () => {
    const next: MiddlewareNext = async () => new Response("ok");
    const response = (await onRequest(context, next)) as Response;

    for (const [name, value] of Object.entries(SECURITY_HEADERS)) expect(response.headers.get(name)).toBe(value);
    expect(response.headers.get("X-Frame-Options")).toBe("DENY");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("keeps the route's own Cache-Control and Content-Type", async () => {
    const next: MiddlewareNext = async () =>
      new Response("{}", { headers: { "Cache-Control": "no-store", "Content-Type": "application/json" } });
    const response = (await onRequest(context, next)) as Response;

    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("Content-Type")).toBe("application/json");
  });
});

describe("public/_headers (Workers Assets)", () => {
  const rules = parseHeadersFile(readFileSync(join(ROOT, "public", "_headers"), "utf8"));

  it("has exactly the /*, /_astro/*, and /favicon.svg rules", () => {
    expect([...rules.keys()]).toEqual(["/*", "/_astro/*", "/favicon.svg"]);
  });

  it("sends the same security headers as the middleware on every asset", () => {
    expect(Object.fromEntries(rules.get("/*") ?? [])).toEqual(SECURITY_HEADERS);
  });

  it("caches content-hashed /_astro/* files as immutable for a year", () => {
    expect(Object.fromEntries(rules.get("/_astro/*") ?? [])).toEqual({ "Cache-Control": IMMUTABLE_CACHE_CONTROL });
    expect(IMMUTABLE_CACHE_CONTROL).toBe("public, max-age=31536000, immutable");
  });

  it("caches the favicon for one day", () => {
    expect(Object.fromEntries(rules.get("/favicon.svg") ?? [])).toEqual({ "Cache-Control": FAVICON_CACHE_CONTROL });
    expect(FAVICON_CACHE_CONTROL).toBe("public, max-age=86400");
  });

  it("leaves prerendered HTML on the Workers Assets default (ETag revalidation)", () => {
    expect(rules.get("/*")?.has("Cache-Control")).toBe(false);
  });
});

describe("scripts/check-csp.mjs", () => {
  const dirs: string[] = [];
  afterAll(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
  });

  function runOn(html: string) {
    const dist = mkdtempSync(join(tmpdir(), "check-csp-"));
    dirs.push(dist);
    mkdirSync(join(dist, "page"));
    writeFileSync(join(dist, "_headers"), readFileSync(join(ROOT, "public", "_headers")));
    writeFileSync(join(dist, "page", "index.html"), html);
    return spawnSync(process.execPath, [join(ROOT, "scripts", "check-csp.mjs"), dist], { encoding: "utf8" });
  }

  it("passes when the only inline script is the hashed theme script", () => {
    const result = runOn(`<head><script>${THEME_SCRIPT}</script><script type="module" src="/_astro/a.js"></script>`);
    expect(result.status, result.stderr).toBe(0);
  });

  it("fails the build on an inline script whose hash is not allowed", () => {
    const result = runOn(`<head><script>${THEME_SCRIPT}</script><script type="module">console.log(1)</script>`);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("not in script-src");
  });

  it("also catches inline scripts closed with a spaced or uppercase end tag", () => {
    const result = runOn(`<head><script>${THEME_SCRIPT}</script><SCRIPT>alert(1)</SCRIPT ></head>`);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("not in script-src");
  });

  it("fails when the theme script is edited without updating the hash", () => {
    const result = runOn(`<head><script>${THEME_SCRIPT.replace('"dark"', '"light"')}</script>`);
    expect(result.status).toBe(1);
  });
});
