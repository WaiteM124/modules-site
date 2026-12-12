#!/usr/bin/env node
// Post-build CSP guard (runs as part of `npm run build`).
//
// Every inline executable <script> in the prerendered HTML under dist/ must have its SHA-256
// listed in the script-src of the Content-Security-Policy(-Report-Only) header in dist/_headers.
// Fails the build otherwise, so an inlined bundle or an edited theme script cannot ship with a
// stale hash. Worker-rendered pages share BaseLayout; tests/security-headers.test.ts covers them.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

const DIST = process.argv[2] ?? "dist";
const NON_EXECUTABLE_TYPES = new Set(["application/json", "application/ld+json", "importmap", "speculationrules"]);

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "_worker.js" ? [] : htmlFiles(path);
    return entry.name.endsWith(".html") ? [path] : [];
  });
}

const headers = readFileSync(join(DIST, "_headers"), "utf8");
const cspLine = headers.split(/\r?\n/).find((line) => /^\s*Content-Security-Policy(-Report-Only)?:/i.test(line));
if (!cspLine) {
  console.error(`check-csp: no Content-Security-Policy header in ${join(DIST, "_headers")}`);
  process.exit(1);
}
const scriptSrc = cspLine
  .slice(cspLine.indexOf(":") + 1)
  .split(";")
  .map((directive) => directive.trim().split(/\s+/))
  .find(([name]) => name === "script-src");
const allowed = new Set(scriptSrc?.slice(1) ?? []);

const failures = [];
const files = htmlFiles(DIST);
let inlineCount = 0;
for (const file of files) {
  const html = readFileSync(file, "utf8");
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)) {
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1]?.toLowerCase();
    if (type && NON_EXECUTABLE_TYPES.has(type)) continue;
    inlineCount += 1;
    const hash = `'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`;
    if (!allowed.has(hash)) failures.push(`${relative(DIST, file)}: inline script ${hash} not in script-src`);
  }
}

if (files.length === 0) {
  console.error(`check-csp: no HTML files found under ${DIST}`);
  process.exit(1);
}
if (failures.length > 0) {
  console.error(failures.join("\n"));
  console.error("check-csp: update THEME_SCRIPT_HASH in src/lib/security-headers.ts and public/_headers,");
  console.error("or keep the script external (see astro.config.mjs assetsInlineLimit).");
  process.exit(1);
}
console.log(`check-csp: ${inlineCount} inline script(s) in ${files.length} HTML file(s), all hashed in script-src.`);
