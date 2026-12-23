import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import ServiceWorkerRegister from "@/components/pwa/ServiceWorkerRegister";
import CookieNotice from "@/components/site/CookieNotice";
import "./globals.css";

const appUrl = process.env.APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "CreatorKit — Your creative workspace",
    template: "%s",
  },
  description:
    "Plan content, write scripts, organize hashtag sets, store private media, and track performance manually in one calm workspace.",
  openGraph: {
    type: "website",
    siteName: "CreatorKit",
    title: "CreatorKit — Plan, script and track your content",
    description:
      "One calm, private workspace for content calendars, scripts, hashtag collections, private media, and manual performance tracking.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "CreatorKit — Your creative workspace",
    description:
      "Plan content, write scripts, organize hashtag sets, store private media, and track performance manually.",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0c0d15",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <CookieNotice />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
