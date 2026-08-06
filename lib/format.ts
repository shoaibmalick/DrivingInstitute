import { siteConfig } from "@/config/site.config";

/**
 * An appointment time, in the business's own timezone.
 *
 * Two things are pinned deliberately, and both were bugs:
 *
 * The locale is pinned to "en-US" so server- and client-rendered output are
 * byte-identical — an unpinned toLocaleString() resolves against Node's ICU
 * default on the server and the browser's locale on the client, which silently
 * differ and trigger a hydration mismatch.
 *
 * The timezone is pinned to the business's, because it was previously left to
 * the runtime. Vercel runs UTC, so a 1:00 PM appointment appeared as 5:00 PM in
 * the dashboard, on the customer's account page, and in the confirmation email
 * — a four-hour error in the one detail the whole booking exists to convey. It
 * defaults rather than being a required argument so that no call site can
 * reproduce that by forgetting it; pass an override only for a genuinely
 * different zone.
 */
export function formatDateTime(
  date: Date,
  timeZone: string = siteConfig.business.timezone,
): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

/**
 * A submission date — when a review was left, when a lead came in.
 *
 * Same two pins as above, and the timezone one matters *more* here rather than
 * less. A four-hour drift on a time is wrong by four hours; on a date-only
 * value it is wrong by a whole day. A review left at 11:30 PM in Toronto is
 * already tomorrow in UTC, so an unpinned formatter would file it under the
 * wrong date entirely.
 *
 * Includes the year, unlike formatDateTime — these are archive lists read by
 * date, and "Aug 6" stops being useful the moment a practice has two years of
 * leads in the table.
 */
export function formatDate(date: Date, timeZone: string = siteConfig.business.timezone): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

/**
 * Longer form for emails, where there is room and no ambiguity is welcome.
 * Includes the zone name so a customer reading it elsewhere can tell which
 * clock the time refers to.
 */
export function formatDateTimeLong(
  date: Date,
  timeZone: string = siteConfig.business.timezone,
): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(date);
}
