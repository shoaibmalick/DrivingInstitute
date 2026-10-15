"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { FIELD } from "@/components/ui/field";
import type { SiteConfig } from "@/config/schema/site.schema";

import { saveBusinessAction } from "../api/save-business";
import type { SiteSettingsActionResult } from "../api/set-theme-preset";

type Props = {
  /** What is stored as an override. Empty string means "not overridden". */
  stored: {
    phone: string;
    email: string;
    addressStreet: string;
    addressCity: string;
    addressState: string;
    addressZip: string;
    addressCountry: string;
  };
  /**
   * The configured values, shown as placeholders.
   *
   * Without them an empty box looks like missing data rather than "inheriting
   * from config", which is the single most confusing thing about an
   * override-shaped form.
   */
  fallback: SiteConfig["business"];
};

/**
 * Contact details, editable by the business. Opening hours have their own
 * card and save (opening-hours-form.tsx).
 *
 * Every text field is an override: leave it blank and the value from
 * `config/site.config.ts` shows through, which is what the placeholders are
 * telling you. That is also the only way back once something has been saved.
 */
export function BusinessSettingsForm({ stored, fallback }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<SiteSettingsActionResult | null>(null);

  const [phone, setPhone] = useState(stored.phone);
  const [email, setEmail] = useState(stored.email);
  const [street, setStreet] = useState(stored.addressStreet);
  const [city, setCity] = useState(stored.addressCity);
  const [state, setState] = useState(stored.addressState);
  const [zip, setZip] = useState(stored.addressZip);
  const [country, setCountry] = useState(stored.addressCountry);

  function save() {
    setResult(null);
    startTransition(async () => {
      const outcome = await saveBusinessAction({
        phone,
        email,
        addressStreet: street,
        addressCity: city,
        addressState: state,
        addressZip: zip,
        addressCountry: country,
      });
      setResult(outcome);
      router.refresh();
    });
  }

  const text = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    placeholder: string,
  ) => (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-foreground font-medium">{label}</span>
      <input
        className={FIELD}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );

  return (
    <section className="border-border flex flex-col gap-4 rounded-lg border p-5">
      <div>
        <h2 className="text-foreground text-lg font-medium">Contact details</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          What visitors see on the site, and what search engines are told. Leave a box empty to keep
          the value the site was set up with — the greyed-out text shows what that is.
        </p>
      </div>

      {/* The only confirmation that anything happened, announced as well as shown. */}
      <p aria-live="polite" className="sr-only">
        {result ? (result.ok ? result.message : result.error) : ""}
      </p>
      {result && (
        <p
          aria-hidden="true"
          className={result.ok ? "text-foreground text-sm" : "text-destructive text-sm"}
        >
          {result.ok ? result.message : result.error}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {text("Phone", phone, setPhone, fallback.phone)}
        {text("Email", email, setEmail, fallback.email)}
      </div>
      <p className="text-muted-foreground -mt-2 text-xs">
        Booking and enquiry notifications are sent to this address, so a typo here means you stop
        hearing about new customers.
      </p>

      {/*
        The placeholders show what config would fall back to. A mobile business
        configures no address at all — it says where it works with `areaServed`
        instead — so there may be nothing to fall back to, and the fields show
        an empty placeholder rather than the component failing to render.

        The inputs themselves stay: an owner who later takes premises can fill
        them in here without a redeploy, which is the whole point of this page.
      */}
      <div className="grid gap-3 sm:grid-cols-2">
        {text("Street", street, setStreet, fallback.address?.street ?? "")}
        {text("City", city, setCity, fallback.address?.city ?? "")}
        {text("Province or state", state, setState, fallback.address?.state ?? "")}
        {text("Postal code", zip, setZip, fallback.address?.zip ?? "")}
        {text("Country", country, setCountry, fallback.address?.country ?? "")}
      </div>

      <div>
        <Button type="button" onClick={save} disabled={pending}>
          {pending ? "Saving…" : "Save contact details"}
        </Button>
      </div>
    </section>
  );
}
