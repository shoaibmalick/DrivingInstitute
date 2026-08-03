// Pinned to "en-US" explicitly (not the ambient locale) so server-rendered and
// client-rendered output are byte-identical — an unpinned toLocaleString()
// resolves against Node's ICU default on the server and the browser's locale
// on the client, which silently differ and trigger a hydration mismatch.
export function formatDateTime(date: Date): string {
  return date.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
