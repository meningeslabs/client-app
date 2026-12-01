import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegistration } from "@/components/pwa-register";

const heading = Fraunces({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
  axes: ["SOFT", "WONK"],
});
const body = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});
const code = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-code",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.meningeslabs.com";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Meninges Labs â€” Client Workspace",
    template: "%s Â· Meninges Labs",
  },
  description:
    "Manage your projects, offers, agreements and billing with Meninges Labs."
  openGraph: {
    type: "website",
    siteName: "Meninges Labs",
    title: "Meninges Labs â€” Client Workspace",
    description: "Manage your projects, offers, agreements and billing with Meninges Labs.",
    url: appUrl,
    images: [{ url: "/meninges-labs-lockup-tagline-orange.png", width: 1200, height: 630, alt: "Meninges Labs" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Meninges Labs â€” Client Workspace",
    description: "Manage your projects, offers, agreements and billing with Meninges Labs.",
    images: ["/meninges-labs-lockup-tagline-orange.png"],
  },,
  applicationName: "Meninges Labs",
  appleWebApp: {
    capable: true,
    title: "Meninges",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#F7F0E6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${heading.variable} ${body.variable} ${code.variable}`}>
      <body className="min-h-dvh antialiased">
        {children}
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
