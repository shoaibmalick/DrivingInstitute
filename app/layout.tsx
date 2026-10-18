import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Chatbot } from "@/components/blocks/chatbot";
import { MobileActionBar } from "@/components/blocks/mobile-action-bar";
import { SiteFooter } from "@/components/blocks/site-footer";
import { SiteHeader } from "@/components/blocks/site-header";
import { siteConfig } from "@/config/site.config";
import { getSiteMedia } from "@/features/site-media";
import { getActiveTheme, getBusiness } from "@/features/site-settings";
import { siteUrl } from "@/lib/env";
import { isFeatureEnabled } from "@/lib/features";
import { buildLocalBusinessSchema, serialiseJsonLd } from "@/lib/structured-data";
import { themeConfigToCssVars } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

// Keyed by theme.config.ts's fontSans value — see the schema comment for why
// this is a closed set rather than an arbitrary Google Font name. The values
// here must match each font's own `variable` option above verbatim: a font
// object's `.variable` property is a generated class name (for `className`),
// not the CSS variable name itself, so it can't be used inside var().
const SANS_FONT_VARS = {
  geist: "--font-geist-sans",
  plusJakartaSans: "--font-plus-jakarta-sans",
} as const;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteConfig.seo.defaultTitle,
  description: siteConfig.seo.defaultDescription,
  alternates: { canonical: "/" },
  /**
   * LOAD-BEARING. Northline Driving School does not exist. This is a
   * demonstration build, and it carries fictional contact details in its
   * LocalBusiness structured data.
   *
   * config/site.config.ts fills those fields with values from ranges reserved
   * for fiction rather than blocking the build, and this is the thing that
   * makes that safe: the harm a fictional business does is being indexed and
   * presented to somebody as real, and nothing here will be. Anyone can still
   * open the link — noindex stops crawlers, not people — so it costs the
   * portfolio piece nothing.
   *
   * `app/robots.ts` carries the same instruction at the crawler level, because
   * a robots.txt disallow and a noindex header answer different questions and
   * not every crawler honours both.
   *
   * Remove BOTH, and fill in the real details, if this ever becomes a real
   * business. Removing either one alone is the state to avoid.
   */
  robots: { index: false, follow: false },
  // Without these, sharing the business on WhatsApp, Facebook or iMessage
  // produces a bare URL with no title, description or image — on a site whose
  // whole job is being passed between people, that is a real loss. seo.ogImage
  // existed in the schema but nothing read it until now.
  openGraph: {
    type: "website",
    siteName: siteConfig.business.name,
    title: siteConfig.seo.defaultTitle,
    description: siteConfig.seo.defaultDescription,
    url: siteUrl,
    ...(siteConfig.seo.ogImage ? { images: [{ url: siteConfig.seo.ogImage }] } : {}),
  },
  twitter: {
    card: siteConfig.seo.ogImage ? "summary_large_image" : "summary",
    title: siteConfig.seo.defaultTitle,
    description: siteConfig.seo.defaultDescription,
    ...(siteConfig.seo.ogImage ? { images: [siteConfig.seo.ogImage] } : {}),
  },
};

/**
 * Nav links that lead to an optional feature, keyed by href. A disabled
 * feature's page 404s, so its link must not render either.
 */
const FEATURE_LINKS: Record<string, () => boolean> = {
  "/g1-practice-test": () => isFeatureEnabled("g1TestPrep"),
};

const nav = siteConfig.nav.filter((link) => FEATURE_LINKS[link.href]?.() ?? true);

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Which of config/theme.presets.ts the client selected at
  // /dashboard/settings. Every route renders through this layout, so this is
  // what makes the choice site-wide rather than per-page.
  const [theme, business, media] = await Promise.all([
    getActiveTheme(),
    getBusiness(),
    getSiteMedia(),
  ]);
  const activeSansFontVar = SANS_FONT_VARS[theme.fontSans];

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${plusJakartaSans.variable} h-full antialiased`}
      style={
        {
          ...themeConfigToCssVars(theme),
          // globals.css's `@theme inline` block aliases Tailwind's font-sans
          // token to this plain --font-sans var (same pattern as the color
          // tokens) — without this, it was self-referential and invalid,
          // silently falling back to the browser default instead of Geist.
          "--font-sans": `var(${activeSansFontVar})`,
        } as CSSProperties
      }
    >
      {/*
        `pb-14 sm:pb-0` pays for MobileActionBar, which is `fixed` and therefore
        out of flow. Without it the bar sits on top of the last rows of the
        footer on a phone — which is exactly what the Golden Fork build does,
        and is the reason this line exists rather than being an oversight
        corrected later. Keyed to the same `sm` breakpoint that hides the bar,
        and to its `min-h-14` rows.
      */}
      <body className="flex min-h-full flex-col pb-14 sm:pb-0">
        {/* Tells search engines this is a real business at a real address with
            real hours, rather than leaving them to infer it from prose. Built
            from the same config the page renders, so the two cannot disagree. */}
        <script
          type="application/ld+json"
          // Serialised through serialiseJsonLd, which escapes "<" so a config
          // value can never close this tag early.
          dangerouslySetInnerHTML={{
            // A merged config rather than a changed signature: lib/structured-data.ts
            // is drift-watched, and spreading here keeps it byte-identical to the
            // template while the JSON-LD still picks up dashboard edits.
            __html: serialiseJsonLd(buildLocalBusinessSchema({ ...siteConfig, business }, siteUrl)),
          }}
        />
        {/*
          The kit has no header — its marketing page is one scroll with anchor
          links, which stops working the moment a client has real pages.
          Northline has seven, so it needs navigation.

          In the root layout rather than per-page so it is impossible to add a
          page and forget it. The admin dashboard has its own layout and its own
          header, so it is unaffected.

          `business` rather than `siteConfig.business` in both places: the
          merged object carries whatever the owner has edited at
          /dashboard/settings, so a changed phone number reaches the header and
          the footer without a redeploy. The nav stays config — it is a
          structural decision, not an operational one.

          This client's header takes no `cta` prop. The template's does, to pick
          its own button label from the booking flag; here the primary action is
          an enrolment enquiry rather than a booking, and the header states that
          itself. Presentation, and expected to diverge.
        */}
        <SiteHeader business={business} nav={nav} logo={media.logo} />
        {children}
        <SiteFooter business={business} logo={media.logo} />
        <MobileActionBar business={business} />
        <Chatbot />
      </body>
    </html>
  );
}
