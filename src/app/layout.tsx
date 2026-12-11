
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/contexts/auth-context";
import { QueryProvider } from "@/contexts/query-context";
import { Toaster } from "@/components/ui/toaster";
import MobileResponsiveFix from "@/components/responsive/MobileResponsiveFix";
import WebVitalsReporter from "@/components/perf/WebVitalsReporter";
import React from "react";
import LegacyServiceCleanup from "@/components/LegacyServiceCleanup";

const urbanist = localFont({
  src: [{path:"../../node_modules/@fontsource-variable/urbanist/files/urbanist-latin-wght-normal.woff2"},{path:"../../node_modules/@fontsource-variable/urbanist/files/urbanist-latin-ext-wght-normal.woff2"}],
  variable: "--font-urbanist", weight: "100 900", display: "swap",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning className={urbanist.variable}>
      <head>
        <title>Qore</title>
        <meta name="description" content="Advanced Inventory Management" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#E4D5C1" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#1A120C" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover"
        />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link
          rel="icon"
          href="/A0D5B407-8ADE-4410-B97B-520A830DA0FF.PNG"
          type="image/png"
        />
        <link
          rel="apple-touch-icon"
          href="/A0D5B407-8ADE-4410-B97B-520A830DA0FF.PNG"
        />
        {/* Kenar çubuğunun daraltılmış/açık hali ilk boyamadan önce bilinsin:
            sunucu her zaman açık işaretleme üretir, daraltma CSS ile <html>
            özniteliğinden gelir (GlassSidebar ile aynı anahtar ve kural). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var c=localStorage.getItem('qore.sidebar.collapsed.v1');if(c==='1'||(c===null&&innerWidth<1200))document.documentElement.setAttribute('data-qc-nav-collapsed','')}catch(e){}",
          }}
        />
      </head>
      <body className="font-sans">
        {/* visionOS ortamı: cam pencerelerin içinde durduğu oda (globals.css .qc-environment). */}
        <div className="qc-environment" aria-hidden="true" />
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <LegacyServiceCleanup />
            <QueryProvider>
              <MobileResponsiveFix />
              {children}
              <Toaster />
              <WebVitalsReporter />
            </QueryProvider>
          </AuthProvider>
        </ThemeProvider>
        {/* PDF.js is loaded lazily where needed - see src/lib/pdf.ts */}
        

      </body>
    </html>
  );
}
