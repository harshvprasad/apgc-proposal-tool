import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "APGC proposal tool · Vision Hygiene Systems",
  description: "Internal tool: field-survey counts to APGC cost-benefit PDF and client deck.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
