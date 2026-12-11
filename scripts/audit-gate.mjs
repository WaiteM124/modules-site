#!/usr/bin/env node
// Fails on any high/critical production advisory not accepted in security/audit-allowlist.json,
// and on any accepted entry past its review date. Run: node scripts/audit-gate.mjs
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const FAIL_SEVERITIES = new Set(["high", "critical"]);
const allowlist = JSON.parse(readFileSync(new URL("../security/audit-allowlist.json", import.meta.url), "utf8"));

let raw;
try {
  raw = execSync("npm audit --omit=dev --json", { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
} catch (error) {
  // npm audit exits non-zero when it finds anything; the JSON is still on stdout.
  raw = error.stdout;
  if (!raw) throw error;
}

const report = JSON.parse(raw);
const found = new Map();
for (const vulnerability of Object.values(report.vulnerabilities ?? {})) {
  for (const via of vulnerability.via) {
    if (typeof via === "string" || !FAIL_SEVERITIES.has(via.severity)) continue;
    const id = String(via.url).split("/").pop();
    found.set(id, { package: via.name, severity: via.severity, title: via.title, url: via.url });
  }
}

const today = new Date().toISOString().slice(0, 10);
const accepted = new Map();
const problems = [];
for (const entry of allowlist.entries) {
  if (!entry.reason?.trim()) problems.push(`allowlist entry for ${entry.package} has no reason`);
  if (!entry.review_by || entry.review_by < today) {
    problems.push(`allowlist entry for ${entry.package} is past review_by (${entry.review_by}); re-assess it`);
  }
  for (const id of entry.ids) accepted.set(id, entry);
}

for (const [id, advisory] of found) {
  const entry = accepted.get(id);
  if (!entry || entry.package !== advisory.package) {
    problems.push(`unaccepted ${advisory.severity} advisory in ${advisory.package}: ${advisory.title} (${advisory.url})`);
  }
}

const stale = [...accepted.keys()].filter((id) => !found.has(id));
for (const id of stale) console.warn(`note: ${id} is allowlisted but no longer reported; remove it.`);

console.log(`npm audit --omit=dev: ${found.size} high/critical advisories; ${accepted.size} accepted in the allowlist.`);
if (problems.length) {
  for (const problem of problems) console.error(`FAIL: ${problem}`);
  process.exit(1);
}
console.log("Audit gate passed.");
