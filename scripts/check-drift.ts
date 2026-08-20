/**
 * Detects behavioural drift between a client repo and the template it was
 * cloned from.
 *
 * ## Why this exists
 *
 * Four times now a fix has been written in a client repo and never brought
 * back up to the template, so the next client inherited the bug. Nothing
 * caught any of them, because CI passes in every repo — each is internally
 * consistent with itself. The drift is only visible *between* repos, and
 * nothing was looking there.
 *
 * ## Why not git ancestry
 *
 * The obvious check is "has this client merged upstream/master". It does not
 * work. At the time this was written both clients reported zero unmerged
 * upstream commits while `lib/structured-data.ts` carried a hardening fix in
 * one of them and nowhere else. Ancestry answers "is the client behind the
 * template", and the direction that keeps hurting us is the opposite one:
 * a fix stranded in a client, ahead of the template, invisible to a merge.
 *
 * So this compares content, not history.
 *
 * ## Why content is normalized before comparing
 *
 * A raw byte-diff of lib/ and server/services/ between the template and the
 * dental client flags 18 files. Seventeen of them differ only in client
 * vocabulary inside comments and test fixtures — "business" became "practice",
 * "customer" became "patient", `Acme Dental` became the real name. A report
 * that cries wolf 17 times out of 18 is one nobody reads by the second week,
 * which would leave us exactly where we started.
 *
 * Stripping comments and collapsing string literals takes those 18 files down
 * to 4: the two that carry the real stranded fix, and the two that are the
 * client's own design system. That is a report worth reading.
 *
 * The cost is real and worth stating: a change *only* to a comment or *only*
 * to a string literal is invisible here. That is the deliberate trade. Prose
 * diverges between these repos by design; behaviour does not.
 */

import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * The behavioural surface. Everything here is expected to stay identical
 * across every repo; see the "Template vs Client Repo" section of CLAUDE.md
 * for the presentation/behaviour split this encodes.
 *
 * Deliberately does NOT include /components, /app or a feature's components —
 * those are presentation and are expected to diverge permanently. Adding them
 * would reintroduce the noise problem this tool exists to avoid.
 */
export const WATCHED_PATHS = [
  "lib",
  "server/services",
  "auth.ts",
  "proxy.ts",
  ".github/workflows/ci.yml",
] as const;

export const ALLOWLIST_FILE = "drift-allow.json";

export type Classification = "DIVERGED" | "MISSING" | "EXTRA";

export interface Finding {
  path: string;
  classification: Classification;
  /** Set when an allowlist entry excused this finding. */
  allowedReason?: string;
}

/**
 * MISSING and DIVERGED fail the check. EXTRA never does.
 *
 * A client having files the template lacks is the normal case, not a problem:
 * Golden Fork has `menuService.ts` because restaurants have menus. Failing on
 * that would train everyone to ignore the output.
 */
export const GATING: readonly Classification[] = ["MISSING", "DIVERGED"];

/**
 * Strips what is expected to differ, keeping what is not.
 *
 * Order matters. Comments are removed before string literals are collapsed,
 * because these files are full of prose containing apostrophes ("don't"),
 * and collapsing quotes first would treat one of those as the start of a
 * string literal and swallow everything up to the next apostrophe.
 *
 * Only *whole-line* `//` comments are stripped, never trailing ones. A
 * trailing-comment rule would have to run before string collapsing to know
 * what is inside a literal, and `"https://example.test"` would lose its tail.
 * The price is that a change to a trailing comment registers as drift. That is
 * the safe direction to be wrong in: a false positive costs a glance, a false
 * negative is another stranded security fix.
 */
export function normalize(source: string): string {
  return (
    source
      .replace(/\r\n/g, "\n")
      // Block comments, including the JSDoc that dominates this codebase.
      .replace(/\/\*[\s\S]*?\*\//g, "")
      // Whole-line // comments only — see the note above.
      .replace(/^[ \t]*\/\/[^\n]*$/gm, "")
      // String literals become a placeholder, so client vocabulary and test
      // fixture data stop registering as behavioural change.
      .replace(/"(?:[^"\\\n]|\\.)*"/g, "~S~")
      .replace(/'(?:[^'\\\n]|\\.)*'/g, "~S~")
      .replace(/`(?:[^`\\]|\\.)*`/g, "~S~")
      .replace(/[ \t]+$/gm, "")
      .replace(/^[ \t]+/gm, "")
      .replace(/\n{2,}/g, "\n")
      .trim()
  );
}

export interface AllowEntry {
  path: string;
  reason: string;
}

/**
 * An allowlist entry must carry a reason. The entry is not the point — the
 * reason is. "lib/theme.ts differs" tells a future reader nothing; "the
 * client's design system adds type/spacing/motion tokens" tells them whether
 * the exemption still holds.
 */
export function parseAllowlist(raw: string): AllowEntry[] {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error(`${ALLOWLIST_FILE} must contain a JSON array of {path, reason} objects.`);
  }
  return parsed.map((entry, index) => {
    if (typeof entry !== "object" || entry === null) {
      throw new Error(`${ALLOWLIST_FILE}[${index}] is not an object.`);
    }
    const { path, reason } = entry as Record<string, unknown>;
    if (typeof path !== "string" || path.length === 0) {
      throw new Error(`${ALLOWLIST_FILE}[${index}] needs a non-empty "path".`);
    }
    if (typeof reason !== "string" || reason.trim().length === 0) {
      throw new Error(
        `${ALLOWLIST_FILE}[${index}] ("${path}") needs a non-empty "reason" explaining why this divergence is expected.`,
      );
    }
    return { path, reason: reason.trim() };
  });
}

export interface FileSide {
  /** Tracked paths, repo-relative, forward slashes. */
  paths: Set<string>;
  read(path: string): string;
}

/**
 * Pure comparison, so the interesting logic is testable without a git repo.
 */
export function compare(local: FileSide, reference: FileSide, allowlist: AllowEntry[]): Finding[] {
  const allowed = new Map(allowlist.map((entry) => [entry.path, entry.reason]));
  const findings: Finding[] = [];

  const everyPath = [...new Set([...local.paths, ...reference.paths])].sort();

  for (const path of everyPath) {
    const inLocal = local.paths.has(path);
    const inReference = reference.paths.has(path);

    let classification: Classification;
    if (inLocal && !inReference) {
      classification = "EXTRA";
    } else if (!inLocal && inReference) {
      classification = "MISSING";
    } else {
      if (normalize(local.read(path)) === normalize(reference.read(path))) continue;
      classification = "DIVERGED";
    }

    const allowedReason = allowed.get(path);
    findings.push(
      allowedReason ? { path, classification, allowedReason } : { path, classification },
    );
  }

  return findings;
}

export function isFailure(finding: Finding): boolean {
  return finding.allowedReason === undefined && GATING.includes(finding.classification);
}

// ---------------------------------------------------------------------------
// git plumbing
// ---------------------------------------------------------------------------

function git(repoRoot: string, args: string[]): string {
  return execFileSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    // Capture stderr rather than inheriting it. The ref-resolution failure is
    // an expected path — running this where there is no `upstream` — and git's
    // own "ambiguous argument" spew buries the message that tells you what to
    // do about it.
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function trackedPaths(repoRoot: string, ref: string | null): Set<string> {
  const args = ref
    ? ["ls-tree", "-r", "--name-only", ref, "--", ...WATCHED_PATHS]
    : ["ls-files", "--", ...WATCHED_PATHS];
  const out = git(repoRoot, args);
  return new Set(
    out
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  );
}

function makeLocalSide(repoRoot: string): FileSide {
  return {
    paths: trackedPaths(repoRoot, null),
    // Read from the working tree, not the index, so uncommitted drift counts.
    read: (path) => readFileSync(join(repoRoot, path), "utf8"),
  };
}

function makeReferenceSide(repoRoot: string, ref: string): FileSide {
  return {
    paths: trackedPaths(repoRoot, ref),
    read: (path) => git(repoRoot, ["show", `${ref}:${path}`]),
  };
}

function loadAllowlist(repoRoot: string): AllowEntry[] {
  const file = join(repoRoot, ALLOWLIST_FILE);
  if (!existsSync(file)) return [];
  return parseAllowlist(readFileSync(file, "utf8"));
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const LABEL: Record<Classification, string> = {
  DIVERGED: "differs from the template",
  MISSING: "exists in the template but not here",
  EXTRA: "exists here but not in the template",
};

function main(argv: string[]): number {
  const repoRoot = resolve(process.cwd());
  const refFlag = argv.indexOf("--ref");
  const ref = refFlag === -1 ? "upstream/master" : argv[refFlag + 1];

  if (!ref) {
    console.error("--ref needs a value.");
    return 2;
  }

  if (argv.includes("--fetch")) {
    const remote = ref.split("/")[0];
    console.log(`Fetching ${remote}...`);
    git(repoRoot, ["fetch", remote, "--quiet"]);
  }

  let refDescription: string;
  try {
    refDescription = git(repoRoot, [
      "log",
      "-1",
      "--format=%h  %ad  %s",
      "--date=short",
      ref,
    ]).trim();
  } catch {
    console.error(
      `Cannot resolve "${ref}".\n` +
        `Run this from a client repo that has the template as a remote, or pass --ref.\n` +
        `If the remote exists but the ref is unknown, try: npm run check:drift -- --fetch`,
    );
    return 2;
  }

  const findings = compare(
    makeLocalSide(repoRoot),
    makeReferenceSide(repoRoot, ref),
    loadAllowlist(repoRoot),
  );

  console.log(`\nBehavioural drift vs ${ref}`);
  console.log(`  reference: ${refDescription}`);
  console.log(`  surface:   ${WATCHED_PATHS.join(", ")}\n`);

  const failures = findings.filter(isFailure);
  const excused = findings.filter((f) => f.allowedReason !== undefined);
  const extras = findings.filter(
    (f) => f.classification === "EXTRA" && f.allowedReason === undefined,
  );

  for (const finding of failures) {
    console.log(`  ✗ ${finding.classification.padEnd(8)} ${finding.path}`);
    console.log(`               ${LABEL[finding.classification]}`);
  }

  if (extras.length > 0) {
    console.log(`\n  ${extras.length} client-specific file(s), not a problem:`);
    for (const finding of extras) console.log(`    + ${finding.path}`);
  }

  if (excused.length > 0) {
    console.log(`\n  ${excused.length} allowlisted divergence(s):`);
    for (const finding of excused) console.log(`    - ${finding.path} — ${finding.allowedReason}`);
  }

  if (failures.length === 0) {
    console.log("\nNo unexplained behavioural drift.\n");
    return 0;
  }

  console.log(
    `\n${failures.length} file(s) drifted.\n\n` +
      `If the change belongs in the template, write it there and merge down — that is\n` +
      `what stops the next client inheriting the problem. If the divergence is genuinely\n` +
      `this client's, add it to ${ALLOWLIST_FILE} with a reason.\n`,
  );
  return 1;
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  process.exit(main(process.argv.slice(2)));
}
