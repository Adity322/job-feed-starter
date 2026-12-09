import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fresher Jobs: openings that don't ask for experience",
  description: "A clean, duplicate-free feed of jobs for freshers (0 to 1 years), newest first.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0F1B2D" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
