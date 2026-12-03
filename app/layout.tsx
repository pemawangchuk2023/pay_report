import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { meta, navData } from "@/lib/report";
import { AppShell } from "@/components/report/app-shell";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "Report of the Seventh Pay Commission",
    template: "%s | Seventh Pay Commission",
  },
  description:
    "The full text, tables and annexures of the Report of the Seventh Pay Commission, Royal Government of Bhutan, submitted 29 November 2026, as readable web pages.",
  robots: { index: true, follow: true },
};

/**
 * Applies the saved light or dark choice before the first paint, so the page
 * does not flash the wrong theme. It reads one localStorage key and nothing
 * else.
 */
const themeScript = `(function(){try{var t=localStorage.getItem('pay-report-theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}if(t==='dark'){document.documentElement.classList.add('dark')}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={cn("h-full", "antialiased", inter.variable, "font-sans")}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <AppShell nav={navData()} title={meta.title} pdfFile={meta.pdfFile}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
