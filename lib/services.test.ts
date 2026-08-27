import { describe, expect, it } from "vitest";
import { groupServicesByCategory, slugifyCategory } from "./services";
import type { Service } from "@/config/schema/content.schema";

function service(slug: string, category?: string): Service {
  return { slug, name: slug, description: "A service.", durationMinutes: 30, category };
}

describe("groupServicesByCategory", () => {
  it("returns one group per category, in first-appearance order", () => {
    const groups = groupServicesByCategory([
      service("a", "Colour"),
      service("b", "Cutting"),
      service("c", "Colour"),
    ]);
    expect(groups.map((g) => g.category)).toEqual(["Colour", "Cutting"]);
  });

  it("preserves config order inside a group", () => {
    const groups = groupServicesByCategory([
      service("a", "Colour"),
      service("b", "Cutting"),
      service("c", "Colour"),
    ]);
    expect(groups[0].services.map((s) => s.slug)).toEqual(["a", "c"]);
  });

  it("puts uncategorised services in a trailing null group", () => {
    const groups = groupServicesByCategory([service("a"), service("b", "Colour")]);
    expect(groups.map((g) => g.category)).toEqual(["Colour", null]);
    expect(groups[1].services.map((s) => s.slug)).toEqual(["a"]);
  });

  it("returns a single null group when nothing is categorised", () => {
    const groups = groupServicesByCategory([service("a"), service("b")]);
    expect(groups).toHaveLength(1);
    expect(groups[0].category).toBeNull();
  });

  it("returns no groups for an empty list", () => {
    expect(groupServicesByCategory([])).toEqual([]);
  });
});

describe("slugifyCategory", () => {
  it("lowercases and hyphenates", () => {
    expect(slugifyCategory("Highlights & Foils")).toBe("highlights-foils");
  });

  it("collapses runs of punctuation into one hyphen", () => {
    expect(slugifyCategory("Women's Cutting & Styling")).toBe("women-s-cutting-styling");
  });

  it("leaves no leading or trailing hyphen", () => {
    expect(slugifyCategory("& Colour &")).toBe("colour");
  });

  it("keeps accented letters out of the id", () => {
    expect(slugifyCategory("Ombré Brows")).toBe("ombr-brows");
  });
});
