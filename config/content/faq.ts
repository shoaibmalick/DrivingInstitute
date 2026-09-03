import { z } from "zod";

import { isPlaceholder, PLACEHOLDER_PREFIX } from "@/lib/placeholder-guard";

import { BDE_CORE } from "./packages";

/**
 * Frequently asked questions.
 *
 * ## What may be answered here, and what may not
 *
 * Two kinds of question end up on a driving-school FAQ, and they have very
 * different rules:
 *
 * 1. **Regulatory facts** — the shape of the BDE course, the 8-month G2 rule,
 *    the one-year completion window. These are Ontario law, identical at every
 *    approved school, and answering them is just accurate writing.
 *
 * 2. **Northline's own policies** — cancellation notice, late fees, which test
 *    centre, what a lesson costs. These are the business's decisions and cannot
 *    be inferred from anything. Where the client has not supplied one, the
 *    answer is a sentinel that blocks a public build. It is not filled with the
 *    competitor's policy, and not with a reasonable-sounding guess.
 *
 * The second category is why a cancellation answer sits unanswered below rather
 * than saying "24 hours" — which is the market norm, and would be a policy this
 * business never agreed to, published on its own site, in a place customers
 * would reasonably rely on.
 */

const faqItemSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
  /** Groups the accordion. Kept small on purpose. */
  category: z.enum(["course", "lessons", "booking", "practical"]),
});

export type FaqItem = z.infer<typeof faqItemSchema>;

const NEEDS_CLIENT_ANSWER = `${PLACEHOLDER_PREFIX}_VERIFIED_POLICY`;

export const faqItems = z.array(faqItemSchema).parse([
  // ── The course ────────────────────────────────────────────────────────────
  {
    category: "course",
    question: "What is the BDE course, and what does it include?",
    answer: `Beginner Driver Education is Ontario's government-approved driver training program. It runs to ${BDE_CORE.totalHours} hours in total: ${BDE_CORE.onlineHours} hours of classroom or online instruction, ${BDE_CORE.homeworkHours} hours of homework, and ${BDE_CORE.inCarHours} hours of one-on-one in-car lessons. We file your completion with the Ministry of Transportation on your behalf.`,
  },
  {
    category: "course",
    question: "Can I do the classroom hours online?",
    answer:
      "Yes. The 20-hour instruction component is available both online and in class, so you can take whichever suits your schedule.",
  },
  {
    category: "course",
    question: "How soon can I take my G2 road test?",
    answer: `Graduates of an MTO-approved BDE course may take the G2 road test after ${BDE_CORE.g2EligibilityMonths} months, rather than the standard 12.`,
  },
  {
    category: "course",
    question: "Is there a deadline to finish the course?",
    answer: `Yes — the Ministry requires the course to be completed within ${BDE_CORE.completionWindowMonths} months of registering.`,
  },
  {
    category: "course",
    question: "Will the course reduce my insurance?",
    answer:
      "It may. Many insurers offer a discount to BDE graduates, but whether one applies and how much it is worth depends entirely on your own insurer. We would encourage you to confirm it with them directly rather than take a figure from us.",
  },

  // ── Lessons ───────────────────────────────────────────────────────────────
  {
    category: "lessons",
    question: "Do you teach in automatic or manual cars?",
    answer: "Automatic only. Our vehicles are dual-control and maintained to a high standard.",
  },
  {
    category: "lessons",
    question: "What languages do your instructors speak?",
    answer: "Our instructors teach in English, Urdu and Hindi.",
  },
  {
    category: "lessons",
    question: "Do you offer lessons if I already have my licence?",
    answer:
      "Yes. Private G lessons are open to anyone preparing for the full G road test, and we also work with corporate and fleet clients training staff drivers.",
  },

  // ── Booking ───────────────────────────────────────────────────────────────
  {
    category: "booking",
    question: "How do I book?",
    answer:
      "Send us an enquiry through the website with the package or lesson you are interested in. You can give a preferred start date if you have one in mind, or leave it blank and we will work it out together. We will call you to confirm the details. If you would rather speak to someone straight away, please call us.",
  },
  {
    category: "booking",
    question: "How far ahead can I book?",
    answer:
      "Up to a year in advance. Bear in mind the Ministry's rule that the BDE course must be completed within 12 months of registering.",
  },
  {
    category: "booking",
    question: "What if I need to cancel or reschedule a lesson?",
    // Unanswered on purpose. See the note at the top of this file: the notice
    // period and any late fee are Northline's policy to set, and a customer
    // would reasonably rely on whatever is printed here.
    answer: NEEDS_CLIENT_ANSWER,
  },

  // ── Practical ─────────────────────────────────────────────────────────────
  {
    category: "practical",
    question: "Where do you teach?",
    answer:
      "Across the Greater Toronto Area and Durham Region. Our office is at 1593 Wilson Ave, Suite 205, in North York.",
  },
  {
    category: "practical",
    question: "Do you pick up and drop off?",
    answer:
      "Yes, on every package. What it costs depends on where we are collecting you from, so we confirm that with you once you have sent an enquiry.",
  },
  {
    category: "practical",
    question: "What do I need before my first in-car lesson?",
    answer:
      "A valid Ontario G1 licence, and the online portion of the course completed — the Ministry requires the classroom hours to be finished before in-car instruction begins.",
  },
]);

/** True once a question has a real answer, so the accordion can skip the rest. */
export function isAnswered(item: FaqItem): boolean {
  return !isPlaceholder(item.answer);
}

/** The questions ready to publish. Unanswered ones are simply not rendered. */
export const answeredFaqItems = faqItems.filter(isAnswered);
