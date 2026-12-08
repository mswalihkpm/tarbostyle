import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "THE VOTEX MEN — Premium Men's Fashion",
  description:
    "Architectural menswear crafted in monochrome. Shop T-shirts, Oversized Tees, Shirts, Cargo Pants, Jeans, Hoodies, and Tailored Essentials across Kerala.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-white text-black antialiased selection:bg-black selection:text-white">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
