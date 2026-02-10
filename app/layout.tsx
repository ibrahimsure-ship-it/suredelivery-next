import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppButton } from "@/components/WhatsAppButton";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SureDelivery – Reliable Same‑Day Delivery",
  description:
    "SureDelivery is a modern courier platform for fast, reliable, and transparent deliveries with real‑time tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <div className="flex min-h-screen flex-col bg-background">
          <Header />
          <main className="flex-1 bg-background">
            <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-10">
              {children}
            </div>
          </main>
          <Footer />
          <WhatsAppButton />
        </div>
      </body>
    </html>
  );
}

