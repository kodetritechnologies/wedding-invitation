import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import FloatingWhatsApp from "@/components/public/FloatingWhatsApp";
import WebsiteBannerModal from "@/components/public/WebsiteBannerModal";
import FontAwesomeLoader from "@/components/public/FontAwesomeLoader";
import { AppToaster } from "@/lib/toast";
import { AuthProvider } from "@/components/auth/AuthContext";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://mangalpatrika.kodetri.com"),
  title: "Mangal Patrika — Har Shaadi Ki Shuruaat, Ek Khoobsurat Nimantran",
  description:
    "Mangal Patrika by Kodetri Technologies — Royal interactive digital wedding patrika with Google Maps navigation, live RSVP headcount tracking, and 1-click WhatsApp distribution.",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon.png", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="hi"
      className={`${poppins.variable} font-sans h-full antialiased`}
    >
      <head>
        <link
          rel="preconnect"
          href="https://cdnjs.cloudflare.com"
          crossOrigin="anonymous"
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col font-sans antialiased text-stone-700 bg-white selection:bg-[#720E16] selection:text-white"
      >
        <AuthProvider>
          {children}
          <AppToaster />
          <FontAwesomeLoader />
          <Suspense fallback={null}>
            <FloatingWhatsApp />
          </Suspense>
          <Suspense fallback={null}>
            <WebsiteBannerModal />
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
