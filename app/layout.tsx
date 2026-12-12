import type { Metadata } from "next";
import { Inter, Unbounded, Geist_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin"],
  weight: ["500", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sun Reader - Sun, Space & Earth Monitor",
  description: "Real-time space data from free public APIs: solar activity (NASA DONKI), space weather and aurora (NOAA), live ISS, near-Earth asteroids and a live satellite map.",
  keywords: ["solar", "sun", "NASA", "NOAA", "CME", "solar flare", "geomagnetic storm", "space weather", "aurora", "ISS", "asteroids", "satellites"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${unbounded.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
