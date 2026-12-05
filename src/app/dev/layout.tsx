import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@/app/globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Preview — BeyondLGTM (Dev Only)",
  description: "Dev-only scenario preview",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DevRootLayout({ children }: React.PropsWithChildren) {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-screen flex flex-col bg-zinc-50 dark:bg-black">{children}</body>
    </html>
  );
}
