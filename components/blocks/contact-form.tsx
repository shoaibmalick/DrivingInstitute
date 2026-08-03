import { LeadForm } from "@/features/leads";

export function ContactForm() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-20">
      <h2 className="text-foreground text-3xl font-semibold tracking-tight">Send us a message</h2>
      <div className="mt-10">
        <LeadForm />
      </div>
    </section>
  );
}
