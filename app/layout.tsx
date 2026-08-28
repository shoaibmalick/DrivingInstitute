import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Chatbot } from "@/components/blocks/chatbot";
import { SiteFooter } from "@/components/blocks/site-footer";
import { SiteHeader } from "@/components/blocks/site-header";
import { siteConfig } from "@/config/site.config";
import { getActiveTheme, getBusiness } from "@/features/site-settings";
import { isFeatureEnabled } from "@/lib/features";
import { siteUrl } from "@/lib/env";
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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Which of config/theme.presets.ts the client selected at
  // /dashboard/settings. Every route renders through this layout, so this is
  // what makes the choice site-wide rather than per-page.
  const [theme, business] = await Promise.all([getActiveTheme(), getBusiness()]);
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
      <body className="flex min-h-full flex-col">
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
            __html: serialiseJsonLd(
              buildLocalBusinessSchema({ ...siteConfig, business }, siteUrl),
            ),
          }}
        />
        <SiteHeader
          business={business}
          nav={siteConfig.nav}
          /* Resolved here, on the server, so the header does not have to pull
             the features config into the client bundle to decide its own
             label. A client whose primary action is not booking passes its
             own — "Reserve a table", "Request a quote". */
          cta={
            isFeatureEnabled("booking")
              ? { label: "Book an appointment", href: "#booking" }
              : { label: "Get in touch", href: "#contact" }
          }
        />
        {children}
        <SiteFooter business={business} />
        <Chatbot />
      </body>
    </html>
  );
}
