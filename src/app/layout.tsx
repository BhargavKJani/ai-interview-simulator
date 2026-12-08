import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Nav } from "@/components/Nav";
import { Backdrop } from "@/components/Backdrop";
import { AccountProvider } from "@/components/AccountProvider";
import "./globals.css";
import { SITE } from "@/lib/site";
import { LegalLinks } from "@/components/LegalLinks";

const geistSans = localFont({
  src: "./fonts/Geist-Variable.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});
const geistMono = localFont({
  src: "./fonts/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});
const display = localFont({
  src: "./fonts/SpaceGrotesk-Variable.woff2",
  variable: "--font-display",
  weight: "300 700",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: "InterviewAI — AI Interview & Career Simulator",
  description: SITE.description,
  applicationName: SITE.name,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE.name, url: "/", locale: "en_IN", title: `${SITE.name}: ${SITE.tagline}`, description: SITE.description },
  twitter: { card: "summary_large_image", title: `${SITE.name}: ${SITE.tagline}`, description: SITE.description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#05060f" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}>
      <body className="relative min-h-full flex flex-col overflow-x-hidden">
        <AccountProvider>
          <Backdrop />
          <Nav />
          <main className="relative z-10 flex-1">{children}</main>
          <footer className="relative z-10 border-t border-white/5 py-8 text-center text-sm text-white/40">
            <p>© {2026} InterviewAI · Built with Next.js & Claude · Practise smarter, get hired faster.</p>
            <LegalLinks className="mt-3" />
          </footer>
        </AccountProvider>
      </body>
    </html>
  );
}
