import { answeredFaqItems, type FaqItem } from "@/config/content/faq";

/**
 * The FAQ, grouped.
 *
 * ## Native <details>, not a JavaScript accordion
 *
 * A disclosure widget is the one component where the browser's own element is
 * strictly better than anything we would build: it is keyboard-accessible and
 * screen-reader-correct without a line of ARIA, it works before hydration, and
 * — the part that matters for a page whose whole job is search visibility —
 * browsers now find text inside a closed `<details>`, so Ctrl+F and Google both
 * see the answers.
 *
 * ## Unanswered questions are absent, not blank
 *
 * `answeredFaqItems` filters out anything still carrying a placeholder. A
 * question rendered with an empty answer is worse than no question: it looks
 * broken, and it teaches a visitor that the site does not know its own
 * policies. The cancellation policy is the live example — see config/content/faq.ts.
 */

const GROUP_LABEL: Record<FaqItem["category"], string> = {
  course: "The BDE course",
  lessons: "Lessons",
  booking: "Booking",
  practical: "Practical questions",
};

const GROUP_ORDER: FaqItem["category"][] = ["course", "lessons", "booking", "practical"];

export function FaqAccordion() {
  const grouped = GROUP_ORDER.map((category) => ({
    category,
    items: answeredFaqItems.filter((item) => item.category === category),
  })).filter((group) => group.items.length > 0);

  if (grouped.length === 0) return null;

  return (
    <div className="flex flex-col gap-12">
      {grouped.map((group) => (
        <div key={group.category}>
          <h2 className="text-foreground text-2xl font-semibold tracking-tight">
            {GROUP_LABEL[group.category]}
          </h2>
          <div className="mt-5 flex flex-col gap-3">
            {group.items.map((item) => (
              <details
                key={item.question}
                className="border-border bg-card group rounded-xl border px-5 py-4"
              >
                <summary className="text-foreground flex cursor-pointer items-center justify-between gap-4 text-base font-medium marker:content-none">
                  {item.question}
                  <span
                    aria-hidden
                    className="text-muted-foreground shrink-0 transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="text-muted-foreground mt-3 text-sm leading-relaxed">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
