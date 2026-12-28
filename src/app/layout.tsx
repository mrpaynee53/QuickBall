import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./polish.css";
import "./theme.css";
import "./arena.css";

const title = "QuickBall | Kadronu kur. Sahaya çık.";
const description = "Paketleri aç, futbolcu kartlarını topla ve ilk 11’ini kur. Arkadaşlarına meydan oku!";
const image = "/images/quickball-share.jpg";

export const metadata: Metadata = {
  title: { default: "QUICKBALL", template: "%s · QUICKBALL" },
  metadataBase: new URL("https://quick-ball.vercel.app"),
  description,
  openGraph: {
    type: "website", siteName: "QuickBall", locale: "tr_TR", title, description,
    images: [{ url: image, width: 1200, height: 630, type: "image/jpeg", alt: "QuickBall futbolcu kartları" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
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
