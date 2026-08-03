import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Chatbot } from "@/components/blocks/chatbot";
import { siteConfig } from "@/config/site.config";
import { themeConfig } from "@/config/theme.config";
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

export const metadata: Metadata = {
  title: siteConfig.seo.defaultTitle,
  description: siteConfig.seo.defaultDescription,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      style={themeConfigToCssVars(themeConfig)}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <Chatbot />
      </body>
    </html>
  );
}
