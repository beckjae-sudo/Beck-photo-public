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

const SITE_DESCRIPTION =
  "Youth and high school sports action photography in Charlotte, Huntersville, and Lake Norman, NC by Jae & Jaden Beck. Browse game galleries with free high-resolution downloads.";

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://beck.photos/#website",
      url: "https://beck.photos/",
      name: "BECK / PHOTO",
      description: SITE_DESCRIPTION,
      inLanguage: "en-US",
      publisher: { "@id": "https://beck.photos/#organization" },
    },
    {
      "@type": "Organization",
      "@id": "https://beck.photos/#organization",
      name: "BECK / PHOTO",
      url: "https://beck.photos/",
      logo: "https://beck.photos/icons/icon-512.png?v=2",
      sameAs: ["https://instagram.com/shot.by.jaden2"],
      founder: { "@id": "https://beck.photos/#person" },
      areaServed: [
        {
          "@type": "City",
          name: "Charlotte",
          containedInPlace: { "@type": "State", name: "North Carolina" },
        },
        {
          "@type": "City",
          name: "Huntersville",
          containedInPlace: { "@type": "State", name: "North Carolina" },
        },
        {
          "@type": "Place",
          name: "Lake Norman, NC",
          address: {
            "@type": "PostalAddress",
            addressRegion: "NC",
            addressCountry: "US",
          },
        },
      ],
    },
    {
      "@type": "Person",
      "@id": "https://beck.photos/#person",
      name: "Jae Beck",
      url: "https://beck.photos/about",
      jobTitle: "Sports Photographer",
      homeLocation: {
        "@type": "Place",
        name: "Huntersville, North Carolina",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Huntersville",
          addressRegion: "NC",
          addressCountry: "US",
        },
      },
      worksFor: { "@id": "https://beck.photos/#organization" },
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://beck.photos"),
  title: {
    default: "BECK / PHOTO — Action & High-Resolution Athletics",
    template: "%s | BECK / PHOTO",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Charlotte NC sports photography",
    "Lake Norman sports photography",
    "Huntersville NC sports photography",
    "youth sports action photography",
    "high school sports photography",
    "Corvian Community School sports",
    "free high-resolution game photos",
    "BECK / PHOTO",
    "Jae Beck",
    "Jaden Beck",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "BECK / PHOTO",
    url: "https://beck.photos/",
    title: "BECK / PHOTO — Action & High-Resolution Athletics",
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "BECK / PHOTO — Action & High-Resolution Athletics",
    description: SITE_DESCRIPTION,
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
      <body className="min-h-full flex flex-col bg-neutral-950 text-neutral-100">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c"),
          }}
        />
        {children}
      </body>
    </html>
  );
}
