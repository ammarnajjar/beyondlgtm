import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PwaInstall } from "@/components/PwaInstall";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";
import { siteUrl } from "@/lib/seo";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "BeyondLGTM — Engineering Judgment Practice",
    template: "%s | BeyondLGTM",
  },
  description:
    "Practice engineering judgment with interactive technical challenges. " +
    "Realistic incident response, debugging, and architecture scenarios " +
    "for senior and staff engineers.",
  openGraph: {
    type: "website",
    siteName: "BeyondLGTM",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    site: "@BeyondLGTM",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "BeyondLGTM",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-screen flex flex-col">
        {children}
        <PwaInstall />
        <PwaInstallPrompt />
      </body>
    </html>
  );
}
