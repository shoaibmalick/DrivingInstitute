import { z } from "zod";

import { businessHoursSchema } from "@/config/schema/site.schema";

/**
 * An optional text override.
 *
 * A blank box is not an empty value — it means "no override, use the
 * configured one". Trimming to undefined is what makes clearing a field a
 * supported way back to config rather than a way to publish an empty phone
 * number.
 */
const override = (max: number) =>
  z
    .string()
    .max(max)
    .optional()
    .transform((value) => {
      const trimmed = value?.trim();
      return trimmed ? trimmed : undefined;
    });

/**
 * What the dashboard may send for the business's contact details.
 *
 * Deliberately looser than `siteConfigSchema.business` in one place and
 * stricter in another:
 *
 * - **Every field is optional**, because null means "use config" and the form
 *   posts blanks for anything the business has not overridden.
 * - **Hours reuse `businessHoursSchema`** rather than a looser copy, so the
 *   dashboard cannot store a shape the site cannot render — the same `HH:MM`
 *   regex and day enum the config file has always enforced.
 *
 * The email is validated as an email when present. It is where booking and
 * lead notifications are sent, so a typo here silently stops the business
 * hearing about new customers — the most expensive failure on this form.
 */
export const saveBusinessSchema = z
  .object({
    phone: override(40),
    email: z
      .union([z.literal(""), z.email("That doesn't look like an email address")])
      .optional()
      .transform((value) => {
        const trimmed = value?.trim();
        return trimmed ? trimmed : undefined;
      }),
    addressStreet: override(200),
    addressCity: override(100),
    addressState: override(100),
    addressZip: override(20),
    addressCountry: override(100),
    /**
     * All seven days or none.
     *
     * A partial week would merge unpredictably against the configured one, and
     * the form always posts the full week anyway — a "Closed" day is
     * `{ opens: null, closes: null }`, not an omitted entry.
     */
    hours: z.array(businessHoursSchema).length(7).optional(),
  })
  .strict();

export type SaveBusinessInput = z.infer<typeof saveBusinessSchema>;

const WEEK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

const DAY_NAME: Record<(typeof WEEK)[number], string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

/**
 * The opening week, saved on its own from the "Opening days & hours" card.
 *
 * Stricter than the shape `businessHoursSchema` allows, because these checks
 * are about a week that makes sense, not one the site can merely render:
 * every day exactly once, a day is open (both times) or closed (neither), and
 * it closes after it opens. Each message names the day, since the form shows
 * the first one and the owner has to find it among seven rows.
 */
export const saveOpeningHoursSchema = z
  .object({
    hours: z.array(businessHoursSchema).length(7, "Send all seven days of the week."),
  })
  .strict()
  .superRefine(({ hours }, ctx) => {
    const days = hours.map((entry) => entry.day);
    if (WEEK.some((day) => !days.includes(day))) {
      ctx.addIssue({ code: "custom", path: ["hours"], message: "Each day must appear once." });
      return;
    }

    hours.forEach((entry, index) => {
      const name = DAY_NAME[entry.day];
      if ((entry.opens === null) !== (entry.closes === null)) {
        ctx.addIssue({
          code: "custom",
          path: ["hours", index],
          message: `${name}: set both an opening and a closing time, or mark the day closed.`,
        });
      } else if (entry.opens !== null && entry.closes !== null && entry.closes <= entry.opens) {
        // "HH:MM" compares correctly as a string.
        ctx.addIssue({
          code: "custom",
          path: ["hours", index],
          message: `${name}: the closing time must be after the opening time.`,
        });
      }
    });
  });

export type SaveOpeningHoursInput = z.infer<typeof saveOpeningHoursSchema>;
