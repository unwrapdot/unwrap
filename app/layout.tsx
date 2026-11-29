
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const title = "Unwrap";
const description = "Not just a link. An experience.";

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL
    ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
    : undefined,

  title,
  description,
  applicationName: "Unwrap",

  icons: {
    icon: "/unwrap-logo-icon.png",
    shortcut: "/unwrap-logo-icon.png",
    apple: "/unwrap-logo-icon.png",
  },

  openGraph: {
    title,
    description,
    siteName: "Unwrap",
    type: "website",
    images: [
      {
        url: "/unwrap-logo-full-light.png",
        width: 1200,
        height: 630,
        alt: "Unwrap",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/unwrap-logo-full-light.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
