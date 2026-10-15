import { describe, expect, it } from "vitest";

import { saveOpeningHoursSchema } from "./business.schema";

const WEEK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
type Day = (typeof WEEK)[number];

/** A full week open 9 to 5, with `changes` applied to the named days. */
function week(changes: Partial<Record<Day, [string | null, string | null]>> = {}) {
  return WEEK.map((day) => {
    const [opens, closes] = changes[day] ?? ["09:00", "17:00"];
    return { day, opens, closes };
  });
}

describe("saveOpeningHoursSchema", () => {
  it("accepts a full week with a closed day", () => {
    const result = saveOpeningHoursSchema.safeParse({ hours: week({ sun: [null, null] }) });
    expect(result.success).toBe(true);
  });

  it("refuses a day that closes before it opens, naming the day", () => {
    const result = saveOpeningHoursSchema.safeParse({ hours: week({ tue: ["17:00", "09:00"] }) });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/^Tuesday: the closing time must be after/);
  });

  it("refuses a day that opens and closes at the same time", () => {
    const result = saveOpeningHoursSchema.safeParse({ hours: week({ mon: ["09:00", "09:00"] }) });
    expect(result.success).toBe(false);
  });

  it("refuses a half-filled day", () => {
    const result = saveOpeningHoursSchema.safeParse({ hours: week({ wed: ["09:00", null] }) });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/^Wednesday: set both/);
  });

  it("refuses six days, and a week with one day twice", () => {
    expect(saveOpeningHoursSchema.safeParse({ hours: week().slice(0, 6) }).success).toBe(false);

    const doubled = week();
    doubled[6] = { day: "mon", opens: "09:00", closes: "17:00" };
    expect(saveOpeningHoursSchema.safeParse({ hours: doubled }).success).toBe(false);
  });

  it("refuses times that are not HH:MM", () => {
    const result = saveOpeningHoursSchema.safeParse({ hours: week({ mon: ["9am", "5pm"] }) });
    expect(result.success).toBe(false);
  });
});
