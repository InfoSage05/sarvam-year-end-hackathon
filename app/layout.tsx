import "./globals.css";
import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk, Syne } from "next/font/google";

const fontSyne = Syne({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-syne",
  display: "swap",
});

const fontSpaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const fontPlusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const fontJetBrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MessMacro — Hostel Food, Money & Gym HUD",
  description: "One voice-first assistant for hostel food, budget and gym. Built for the Sarvam Year-End Hackathon.",
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "MessMacro" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#070709",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${fontSyne.variable} ${fontSpaceGrotesk.variable} ${fontPlusJakarta.variable} ${fontJetBrains.variable}`}
    >
      <body className="min-h-[100dvh] bg-[var(--mm-bg-base)] font-sans text-[var(--mm-text-primary)] antialiased selection:bg-[#FF1E2D] selection:text-[#070709]">
        {children}
      </body>
    </html>
  );
}
