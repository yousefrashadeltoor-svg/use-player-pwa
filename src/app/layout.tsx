import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cairo, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-arabic",
  display: "swap",
});

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  title: "USE PLAYER — مشغل الوسائط الشامل | Joseph MR",
  description:
    "تطبيق ويب تقدمي خارق يعمل أوفلاين 100% لتشغيل الموسيقى والفيديو والمستندات PDF والصور مع OCR والروابط الخارجية ومساعد ذكي محلي بالعامية المصرية — من تطوير Joseph MR.",
  applicationName: "USE PLAYER",
  authors: [{ name: "Joseph MR" }],
  creator: "Joseph MR",
  manifest: `${base}/manifest.webmanifest`,
  icons: {
    icon: [
      { url: `${base}/favicon.png`, sizes: "64x64", type: "image/png" },
      { url: `${base}/icons/icon-192.png`, sizes: "192x192", type: "image/png" },
      { url: `${base}/icons/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: `${base}/icons/apple-touch-icon.png`, sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "USE PLAYER",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#07080d",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${ibmArabic.variable}`} suppressHydrationWarning>
      <body className="antialiased overflow-x-hidden selection:bg-violet-500/40 selection:text-white">
        {children}
      </body>
    </html>
  );
}
