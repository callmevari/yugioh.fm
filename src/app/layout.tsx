import { existsSync } from "node:fs";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Header } from "@/components/Header";
import { KeyboardLayer } from "@/components/Keyboard";
import { LocaleBoundary, T } from "@/components/LocaleBoundary";
import { Overlays } from "@/components/Overlays";
import { SHARE_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const TITLE = "Forbidden Memories Fusions: calculadora de fusiones de Yu-Gi-Oh! (PS1)";
const DESCRIPTION =
  "Calculadora de fusiones no oficial para Yu-Gi-Oh! Forbidden Memories (PS1): tablero HAND / FIELD, las 722 cartas, estrellas guardianas, terrenos y equips. En español, inglés y portugués.";

/**
 * Tab and home-screen icons. The pictures in public/brand/ are supplied locally and are not in the
 * repository; without them the site falls back to its own mark.
 */
const BRAND_ICONS = existsSync("public/brand/icon-192.png");
const icons: Metadata["icons"] = BRAND_ICONS
  ? {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/brand/icon-32.png", sizes: "32x32", type: "image/png" },
        { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: [{ url: "/brand/apple-touch-icon.png", sizes: "180x180" }],
    }
  : { icon: [{ url: "/icon.svg", type: "image/svg+xml" }] };

/** Tells search engines what the site is and how to label it in results. */
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  alternateName: ["Forbidden Memories Fusions", "Forbidden Memories fusion calculator"],
  url: SITE_URL,
  description: DESCRIPTION,
  applicationCategory: "GameApplication",
  operatingSystem: "Any",
  inLanguage: ["es", "en", "pt"],
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  about: { "@type": "VideoGame", name: "Yu-Gi-Oh! Forbidden Memories", gamePlatform: "PlayStation" },
};

export const metadata: Metadata = {
  icons,
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s · " + SITE_NAME },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["Yu-Gi-Oh! Forbidden Memories", "fusiones", "fusion calculator", "PS1", "estrellas guardianas", "guardian stars", "cartas", "fusões"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    url: "/",
    locale: "es_AR",
    alternateLocale: ["en_US", "pt_BR"],
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [SHARE_IMAGE.url] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#08090a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={geistSans.variable + " " + geistMono.variable + " h-full antialiased"}>
      <body className="flex min-h-full flex-col">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }} />
        <Header />
        <LocaleBoundary>
          <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-16 pt-6 sm:px-6">{children}</main>
          <footer className="border-t border-line px-6 py-5 text-center text-xs text-faint">
            <T k="footer.note" />
          </footer>
          <Overlays />
          <KeyboardLayer />
        </LocaleBoundary>
        {/* Cloudflare Web Analytics: visit counts without cookies. Only on the published site. */}
        {process.env.NODE_ENV === "production" && (
          <script defer type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "024af594f8e44baba38f9e6e4bc36929"}' />
        )}
      </body>
    </html>
  );
}
