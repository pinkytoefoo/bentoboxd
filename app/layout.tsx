import { DM_Sans } from "next/font/google";

import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

import Navbar from "@/components/navbar";
import { Toaster } from "sonner";

const reader = DM_Sans({ subsets: ["latin"], variable: "--font-reader" });
export const metadata = { title: "bentoboxd" };
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={reader.variable}>
      <body className="antialiased">
        <a href="#content" className="sr-only focus:not-sr-only">
          Skip to content
        </a>
        <ThemeProvider>
          <Navbar />
          <div id="content" tabIndex={-1}>
            {children}
          </div>
          <footer className="wrap py-8 text-sm text-muted-foreground">
            <a
              href="https://mangabaka.org"
              className="underline underline-offset-4"
              target="_blank"
              rel="noreferrer"
            >
              catalog by mangabaka
            </a>
          </footer>
          <Toaster position="bottom-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
