import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./polish.css";
import "./theme.css";
import "./arena.css";

export const metadata: Metadata = {
  title: { default: "QUICKBALL", template: "%s · QUICKBALL" },
  description: "Futbolcu kartı toplama ve takım yönetme oyunu.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#06111b",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;1,700;1,800;1,900&family=Barlow:wght@400;500;600;700;800&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
