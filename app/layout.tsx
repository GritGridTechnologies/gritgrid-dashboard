import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GritGrid Company Console",
    template: "%s · GritGrid Console",
  },
  description:
    "GritGrid company operations console covering activity, employees, attendance, WhatsApp, inquiries, projects, tasks, orchestration, agents, integrations, system health, approvals, audit logs and settings.",
  robots: { index: false, follow: false },
  applicationName: "GritGrid Console",
};

export const viewport: Viewport = {
  themeColor: "#0b0e0e",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  userScalable: true,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable} bg-background`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  );
}
