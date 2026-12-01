import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ATELIER — Autumn/Winter Editorial Lookbook",
  description:
    "One silhouette. Infinite form. Explore eight signature menswear looks in a seamless scroll-linked studio presentation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-[#EBEAE6] text-[#141414] antialiased selection:bg-[#141414] selection:text-[#EBEAE6]">
        {children}
      </body>
    </html>
  );
}
