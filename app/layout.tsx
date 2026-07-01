import type { Metadata } from "next";
import type { Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JetGlow Orbit Condition Maintenance",
  description: "Internal aircraft condition documentation and reporting MVP for JetGlow.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "JetGlow Orbit",
    statusBarStyle: "default"
  },
  formatDetection: {
    telephone: false
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#ffbc00"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
