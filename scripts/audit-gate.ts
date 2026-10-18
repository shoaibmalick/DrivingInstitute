/**
 * The CI dependency audit: `npm audit --audit-level=high`, plus a reasoned
 * allowlist for advisories that have no fix yet.
 *
 * ## Why not plain `npm audit`
 *
 * `npm audit` has no way to accept a single advisory. When one is published
 * with no patched version — GHSA-vfj7-8cjw-p6xm in `braces`, September 2026 —
 * every repo's CI goes red and stays red, and nothing anyone does in the repo
 * can turn it green. A gate that cannot pass stops being read, and then the
 * next advisory, the one that does have a fix, lands unnoticed. That is worse
 * than the exemption.
 *
 * ## Why the exemption cannot outlive its reason
 *
 * Entries are keyed by advisory id, never by package, so excusing one
 * advisory in `braces` does not excuse the next one. And an excused advisory
 * fails the gate again as soon as GitHub records a patched version: "no fix
 * exists" is the only reason this file accepts, so the moment that stops
 * being true the entry stops working, without anyone having to remember it.
 *
 * If the advisory database cannot be reached the gate fails rather than
 * trusting the entry — a check that quietly passes when it could not run is
 * worse than none (the same reasoning as the drift job).
 */

import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const ALLOWLIST_FILE = "audit-allow.json";

/** Mirrors the old `--audit-level=high`. */
const BLOCKING_SEVERITIES = new Set(["high", "critical"]);

const GHSA_ID = /^GHSA(-[23456789cfghjmpqrvwx]{4}){3}$/;

export interface Advisory {
  id: string;
  title: string;
  packageName: string;
  severity: string;
  range: string;
}

export interface AuditAllowEntry {
  advisory: string;
  reason: string;
}

/** The part of `npm audit --json` (npm 7+) this reads. */
interface AuditReport {
  vulnerabilities?: Record<string, { via?: unknown[] }>;
}

/**
 * Every distinct advisory in the report. npm lists each affected package and
 * repeats the root advisory down the chain; the objects in `via` are the
 * advisories themselves, the strings are just "because of that package".
 */
export function collectAdvisories(report: AuditReport): Advisory[] {
  const byId = new Map<string, Advisory>();
  for (const vulnerability of Object.values(report.vulnerabilities ?? {})) {
    for (const via of vulnerability.via ?? []) {
      if (typeof via !== "object" || via === null) continue;
      const { url, title, name, severity, range } = via as Record<string, unknown>;
      if (typeof url !== "string") continue;
      const id = url.split("/").pop() ?? url;
      byId.set(id, {
        id,
        title: String(title ?? ""),
        packageName: String(name ?? ""),
        severity: String(severity ?? ""),
        range: String(range ?? ""),
      });
    }
  }
  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export function parseAuditAllowlist(raw: string): AuditAllowEntry[] {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error(`${ALLOWLIST_FILE} must contain a JSON array of {advisory, reason} objects.`);
  }
  return parsed.map((entry, index) => {
    if (typeof entry !== "object" || entry === null) {
      throw new Error(`${ALLOWLIST_FILE}[${index}] is not an object.`);
    }
    const { advisory, reason } = entry as Record<string, unknown>;
    if (typeof advisory !== "string" || !GHSA_ID.test(advisory)) {
      throw new Error(
        `${ALLOWLIST_FILE}[${index}] needs an "advisory" GHSA id, e.g. GHSA-vfj7-8cjw-p6xm.`,
      );
    }
    if (typeof reason !== "string" || reason.trim().length === 0) {
      throw new Error(
        `${ALLOWLIST_FILE}[${index}] ("${advisory}") needs a non-empty "reason" explaining why it cannot reach us.`,
      );
    }
    return { advisory, reason: reason.trim() };
  });
}

export interface Verdict {
  /** High or critical, not allowlisted. */
  blocking: Advisory[];
  /** Allowlisted, present, and a fix has since been released. */
  fixReleased: Advisory[];
  /** Allowlisted and still unfixable — reported, not failed. */
  excused: Array<Advisory & { reason: string }>;
  /** Entries matching nothing in the report; safe to delete. */
  stale: AuditAllowEntry[];
}

/**
 * Pure, so the interesting logic is testable without npm or the network.
 * `hasPatch` is only asked about allowlisted advisories that are present.
 */
export function evaluate(
  advisories: Advisory[],
  allowlist: AuditAllowEntry[],
  hasPatch: (advisoryId: string) => boolean,
): Verdict {
  const reasons = new Map(allowlist.map((entry) => [entry.advisory, entry.reason]));
  const verdict: Verdict = { blocking: [], fixReleased: [], excused: [], stale: [] };

  for (const advisory of advisories) {
    if (!BLOCKING_SEVERITIES.has(advisory.severity)) continue;
    const reason = reasons.get(advisory.id);
    if (reason === undefined) verdict.blocking.push(advisory);
    else if (hasPatch(advisory.id)) verdict.fixReleased.push(advisory);
    else verdict.excused.push({ ...advisory, reason });
  }

  const present = new Set(advisories.map((advisory) => advisory.id));
  verdict.stale = allowlist.filter((entry) => !present.has(entry.advisory));
  return verdict;
}

export function isFailure(verdict: Verdict): boolean {
  return verdict.blocking.length > 0 || verdict.fixReleased.length > 0;
}

function runNpmAudit(): AuditReport {
  try {
    return JSON.parse(execSync("npm audit --json", { encoding: "utf8", maxBuffer: 64 << 20 }));
  } catch (error) {
    // npm audit exits non-zero whenever it finds anything; the report is still on stdout.
    const stdout = (error as { stdout?: unknown }).stdout;
    if (typeof stdout === "string" && stdout.trim().startsWith("{")) return JSON.parse(stdout);
    throw error;
  }
}

/** Whether GitHub records a patched version for this advisory, for any package. */
async function fetchHasPatch(advisoryId: string): Promise<boolean> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
  // CI passes its token so shared runners don't hit the anonymous rate limit.
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const response = await fetch(`https://api.github.com/advisories/${advisoryId}`, { headers });
  if (!response.ok) {
    throw new Error(
      `Could not read ${advisoryId} from the advisory database (${response.status}).`,
    );
  }
  const body = (await response.json()) as {
    vulnerabilities?: Array<{ first_patched_version?: string | null }>;
  };
  return (body.vulnerabilities ?? []).some((v) => Boolean(v.first_patched_version));
}

function describe(advisory: Advisory): string {
  return `${advisory.id}  ${advisory.packageName} ${advisory.range} (${advisory.severity}) — ${advisory.title}`;
}

async function main(): Promise<number> {
  const allowlist = existsSync(ALLOWLIST_FILE)
    ? parseAuditAllowlist(readFileSync(ALLOWLIST_FILE, "utf8"))
    : [];
  const advisories = collectAdvisories(runNpmAudit());

  const allowed = new Set(allowlist.map((entry) => entry.advisory));
  const patched = new Map<string, boolean>();
  for (const advisory of advisories) {
    if (allowed.has(advisory.id)) patched.set(advisory.id, await fetchHasPatch(advisory.id));
  }

  const verdict = evaluate(advisories, allowlist, (id) => patched.get(id) ?? false);

  for (const advisory of verdict.blocking) console.log(`  ✗ ${describe(advisory)}`);
  for (const advisory of verdict.fixReleased) {
    console.log(`  ✗ ${describe(advisory)}`);
    console.log(`      A fix has been released. Upgrade, then remove it from ${ALLOWLIST_FILE}.`);
  }
  for (const advisory of verdict.excused) {
    console.log(`  - ${describe(advisory)}`);
    console.log(`      allowlisted: ${advisory.reason}`);
  }
  for (const entry of verdict.stale) {
    console.log(`  ? ${entry.advisory} is in ${ALLOWLIST_FILE} but no longer reported; delete it.`);
  }

  if (!isFailure(verdict)) {
    console.log("\nNo unexcused high or critical advisories.\n");
    return 0;
  }
  console.log(
    `\nFix by upgrading (npm audit fix, or a bump in package.json). Add an entry to\n` +
      `${ALLOWLIST_FILE} only when no patched version exists and you can say why the\n` +
      `vulnerable code cannot be reached.\n`,
  );
  return 1;
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  // exitCode, not exit(): exiting while fetch's sockets are still closing
  // aborts Node on Windows (a libuv assertion), turning a pass into a crash.
  process.exitCode = await main();
}
