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

const TITLE = "Meld — Fusiones de Forbidden Memories";
const DESCRIPTION =
  "Calculadora de fusiones no oficial para Yu-Gi-Oh! Forbidden Memories (PS1): tablero HAND / FIELD, las 722 cartas, estrellas guardianas, terrenos y equips. En español, inglés y portugués.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s · Meld" },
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
        <Header />
        <LocaleBoundary>
          <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-16 pt-6 sm:px-6">{children}</main>
          <footer className="border-t border-line px-6 py-5 text-center text-xs text-faint">
            <T k="footer.note" />
          </footer>
          <Overlays />
          <KeyboardLayer />
        </LocaleBoundary>
      </body>
    </html>
  );
}
