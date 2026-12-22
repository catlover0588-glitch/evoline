import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Space_Grotesk, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import NativeAndroidBootstrap from "@/components/NativeAndroidBootstrap";
import ConsoleHeader from "@/components/ConsoleHeader";
import SiteNavigation from "@/components/SiteNavigation";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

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
  themeColor: "#18181b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <ConsoleHeader />
        <SiteNavigation variant="mobile" />
        <main className="container">{children}</main>
        <footer className="footer">
          <strong>Evoline</strong> — the evolution-first Pokédex. Free and offline-first, no
          account, no tracking. Unofficial fan project — not affiliated with Niantic, Scopely,
          Nintendo or The Pokémon Company.
        </footer>
        <Toaster richColors position="bottom-right" />
        <ServiceWorkerRegister />
        <NativeAndroidBootstrap />
      </body>
    </html>
  );
}
