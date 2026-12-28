import "./globals.css";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = { title: "MessMacro", description: "Food, money and gym assistant for hostel and PG life", manifest: "/manifest.json", icons: { icon: "/icon.svg" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ea580c" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
