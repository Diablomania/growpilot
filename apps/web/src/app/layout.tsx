import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GrowBox — Automated Seedling Cultivation",
  description:
    "GrowBox is a smart platform for automated seedling cultivation: smart lighting, precise irrigation, climate control, and live monitoring in one dashboard.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
