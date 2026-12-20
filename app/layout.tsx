import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import NativeAndroidBootstrap from "@/components/NativeAndroidBootstrap";
import SiteNavigation from "@/components/SiteNavigation";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { publicPath } from "@/lib/publicPath";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Evoline — the evolution-first Pokédex",
  description:
    "Evoline: the evolution-first Pokédex. See how far every evolution really is. A free, offline-first Pokémon GO companion.",
};

export const viewport: Viewport = {
  themeColor: "#020617",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}>
      <body>
        <header className="site-header">
          <div className="container header-inner">
            <Link href="/" className="brand">
              Evol<span>ine</span>
            </Link>
            <SiteNavigation variant="desktop" />
          </div>
        </header>
        <SiteNavigation variant="mobile" />
        <main className="container">{children}</main>
        <footer className="footer">
          <strong>Evoline</strong> — the evolution-first Pokédex. Free and offline-first, no
          account, no tracking. Unofficial fan project — not affiliated with Niantic, Scopely,
          Nintendo or The Pokémon Company.
        </footer>
        <Toaster richColors position="bottom-right" theme="dark" />
        <ServiceWorkerRegister />
        <NativeAndroidBootstrap />
      </body>
    </html>
  );
}
