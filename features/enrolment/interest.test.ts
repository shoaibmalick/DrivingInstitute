import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { initialNotesFor, LESSON_PREFIX, PACKAGE_PREFIX } from "./interest";

/**
 * These tests exist because of a production-only bug, so they are written to
 * catch its cause rather than its symptom.
 *
 * The symptom was a 400 on every enquiry. The cause was that a Server
 * Component imported these constants out of a `"use client"` module, where
 * Next replaces every export with a client-reference proxy — so the server saw
 * a throwing function, not a string, and interpolating it produced the stub's
 * source as the option value.
 *
 * Asserting the values are strings would not have caught it: under Vitest they
 * always are. There is no client/server boundary in a unit test, which is
 * exactly why this class of bug survives a green suite and a clean build.
 *
 * So the assertion is on the file: the module that defines them must not carry
 * the directive that makes the boundary apply.
 */
describe("interest option prefixes", () => {
  it("are defined in a module with no 'use client' directive", () => {
    const source = readFileSync(join(__dirname, "interest.ts"), "utf8");

    // Only the directive form matters — a mention inside a comment is fine,
    // and this file's own comment block is full of them.
    const firstStatement = source
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line.startsWith('"use ') || line.startsWith("'use "));

    expect(firstStatement).toBeUndefined();
  });

  it("distinguish a package from a lesson", () => {
    expect(PACKAGE_PREFIX).not.toBe(LESSON_PREFIX);
    expect(`${PACKAGE_PREFIX}GOLD`.startsWith(PACKAGE_PREFIX)).toBe(true);
    expect(`${LESSON_PREFIX}g2-lesson`.startsWith(PACKAGE_PREFIX)).toBe(false);
  });

  it("round-trip to the value the API expects", () => {
    expect(`${PACKAGE_PREFIX}GOLD`.slice(PACKAGE_PREFIX.length)).toBe("GOLD");
    expect(`${LESSON_PREFIX}g2-lesson`.slice(LESSON_PREFIX.length)).toBe("g2-lesson");
  });
});

describe("initialNotesFor", () => {
  it("turns a lesson and an hour count into a sentence", () => {
    expect(initialNotesFor("g2-lesson", "4")).toBe("I'd like 4 hours of lessons.");
    expect(initialNotesFor("g-lesson", "1")).toBe("I'd like 1 hour of lessons.");
  });

  it("ignores hours without a lesson", () => {
    expect(initialNotesFor(undefined, "4")).toBeUndefined();
  });

  /** The note is built from the number, so nothing else in the URL reaches the form. */
  it("ignores anything that is not a whole number in range", () => {
    for (const bad of ["0", "101", "-3", "2.5", "4abc", "<b>4</b>", "", " 4"]) {
      expect(initialNotesFor("g2-lesson", bad)).toBeUndefined();
    }
  });
});
