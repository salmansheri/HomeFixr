import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { themeInitScript } from "@/lib/theme";

import { HeaderAccount } from "./header-account";
import { ThemeSwitch } from "./theme-switch";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HomeFixr Admin",
  description: "Operations console for HomeFixr",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // data-theme is set by the pre-paint script before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-canvas text-ink">
        <header className="flex items-center gap-6 border-b border-line bg-surface px-6 py-4">
          <Link href="/" className="mr-4 font-semibold">
            HomeFixr Admin
          </Link>
          <Suspense>
            <HeaderAccount />
          </Suspense>
          <div className="ml-auto">
            <ThemeSwitch />
          </div>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </body>
    </html>
  );
}
