import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GritGrid Company Dashboard",
    template: "%s · GritGrid",
  },
  description:
    "GritGrid Technologies company operations dashboard — workforce, attendance, customer conversations, delivery, automation and governance in one workspace.",
  applicationName: "GritGrid Dashboard",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#100D19",
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable} bg-canvas`}>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
