import type { Metadata } from "next";
import "./globals.css";

// Next's metadata API doesn't auto-prefix a plain manifest string with
// basePath, so it's built the same way next.config.mjs decides the base path.
const basePath = process.env.GH_PAGES === "1" ? "/smart-scan-pos" : "";

export const metadata: Metadata = {
  title: "Smart Scan POS",
  description: "كاشير ذكي: باركود بالكاميرا + تعرف بالذكاء الاصطناعي دون اتصال",
  manifest: `${basePath}/manifest.json`,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
