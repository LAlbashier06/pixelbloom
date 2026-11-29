import type { Metadata, Viewport } from "next";
import { Caveat, Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans, Silkscreen } from "next/font/google";
import { Grain } from "@/components/ui/Grain";
import "./globals.css";

const serif = Instrument_Serif({ subsets: ["latin"], weight: ["400"], style: ["normal", "italic"], variable: "--font-serif", display: "swap" });
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-hand", display: "swap" });
const silkscreen = Silkscreen({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-pixel", display: "swap" });

export const metadata: Metadata = {
  title: "PixelBloom · Digital Floral Atelier",
  description: "Compose individual stems across six art styles and send a living digital bouquet or windowsill keepsake.",
};

export const viewport: Viewport = {
  themeColor: "#FAF7F1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable} ${caveat.variable} ${silkscreen.variable}`}>
      <body className="min-h-[100dvh] bg-cream-50 text-ink antialiased">
        <Grain />
        {children}
      </body>
    </html>
  );
}
