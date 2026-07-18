import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Arc Layer — Website Delivery OS",
  description: "A local-first operating system for shipping websites.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
