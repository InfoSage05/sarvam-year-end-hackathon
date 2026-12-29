import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "MessMacro — Cyberpunk Hostel Food, Money & Gym HUD",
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
    <html lang="en" className="dark">
      <body className="min-h-[100dvh] bg-[var(--mm-bg-base)] font-sans text-[var(--mm-text-primary)] antialiased selection:bg-[#FF1E2D] selection:text-[#070709]">
        {children}
      </body>
    </html>
  );
}
