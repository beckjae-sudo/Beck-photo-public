import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ALL_FONT_VARIABLES } from "@/lib/fonts";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://beck.photos"),
  title: {
    default: "BECK / PHOTO — Action & High-Resolution Athletics",
    template: "%s | BECK / PHOTO",
  },
  description:
    "Sports action photography by Jaden Beck. Browse recent game galleries and download high-resolution photos.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "BECK / PHOTO",
    url: "https://beck.photos/",
    title: "BECK / PHOTO — Action & High-Resolution Athletics",
    description:
      "Sports action photography by Jaden Beck. Browse recent game galleries and download high-resolution photos.",
  },
  twitter: {
    card: "summary_large_image",
    title: "BECK / PHOTO — Action & High-Resolution Athletics",
    description:
      "Sports action photography by Jaden Beck. Browse recent game galleries and download high-resolution photos.",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png?v=2",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${ALL_FONT_VARIABLES} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-neutral-950 text-neutral-100">{children}</body>
    </html>
  );
}
