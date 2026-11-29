import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import { Nav } from "@/components/Nav";
import { Backdrop } from "@/components/Backdrop";
import { AccountProvider } from "@/components/AccountProvider";
import "./globals.css";
import { SITE } from "@/lib/site";
import { LegalLinks } from "@/components/LegalLinks";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Space_Grotesk({ variable: "--font-display", subsets: ["latin"], weight: ["500", "700"] });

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
