import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PwaInstall } from "@/components/PwaInstall";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BeyondLGTM - Engineering Judgment Practice",
  description: "Interactive engineering challenges for practicing engineers.",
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
