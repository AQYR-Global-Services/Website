import type { Metadata } from "next";
import Script from "next/script";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import "../style.css";
import "../site-motion.css";
import "../home-entrance.css";
import "../about-profile.css";
import "../team-directory.css";
import { brandName, shareImage, siteUrl } from "@/lib/site";
import { siteStructuredData } from "@/lib/structured-data";

// Change the URL with the contents so returning visitors cannot reuse an older interaction script.
const interactionVersion = createHash("sha256")
  .update(readFileSync(resolve(process.cwd(), "public/script.js")))
  .digest("hex").slice(0, 12);
const languagePositionScript = readFileSync(resolve(process.cwd(), "lib/language-position.js"), "utf8");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  icons: {
    icon: { url: "/aqyr-favicon.png", type: "image/png", sizes: "192x192" },
    shortcut: "/favicon.ico",
    apple: "/aqyr-github-avatar.png",
  },
  title: {
    default: "AQYR Global Services",
    template: "AQYR Global Services — %s",
  },
  description:
    "Australian visa, employer sponsorship and workforce support from AQYR Global Services, a subsidiary of AQYR Ltd (ASX:AQ1).",
  openGraph: { type: "website", siteName: brandName, title: brandName,
    url: siteUrl, locale: "en_AU", images: [shareImage] },
  twitter: { card: "summary_large_image", title: brandName,
    images: [{ url: shareImage.url, alt: shareImage.alt }] },
};

export function SiteDocument({
  children, language,
}: Readonly<{
  children: React.ReactNode;
  language: "en" | "zh";
}>) {
  return (
    <html lang={language === "zh" ? "zh-Hans" : "en"} data-lang={language} data-route-language={language} data-enquiry-sitekey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} suppressHydrationWarning>
      <body>
        {children}
        <script dangerouslySetInnerHTML={{ __html: languagePositionScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{
          __html: JSON.stringify(siteStructuredData).replace(/</g, "\\u003c"),
        }} />
        <Script src={`/script.js?v=${interactionVersion}`} strategy="afterInteractive" />
      </body>
    </html>
  );
}
