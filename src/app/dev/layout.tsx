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

export default function DevLayout({ children }: React.PropsWithChildren) {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  return (
    <div className={`${inter.className} flex min-h-screen flex-col bg-zinc-950 text-zinc-100`}>
      {children}
    </div>
  );
}
