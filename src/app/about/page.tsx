import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { getPublicSiteConfig } from "@/lib/r2";

export const dynamic = "force-dynamic";

const description =
  "About beck.photos — sideline sports galleries from Huntersville, North Carolina, free for players and families to download and share.";

export const metadata: Metadata = {
  title: "About",
  description,
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    siteName: "BECK / PHOTO",
    url: "/about",
    title: "About | BECK / PHOTO",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "About | BECK / PHOTO",
    description,
  },
};

function renderParagraph(text: string, key: number) {
  const parts = text.split(/(beck\.jae@gmail\.com)/g);
  return (
    <p key={key}>
      {parts.map((part, i) =>
        part === "beck.jae@gmail.com" ? (
          <a
            key={i}
            href="mailto:beck.jae@gmail.com"
            className="text-white underline decoration-neutral-500 underline-offset-4 hover:decoration-neutral-100 transition"
          >
            {part}
          </a>
        ) : (
          part
        )
      )}
    </p>
  );
}

export default async function AboutPage() {
  const config = await getPublicSiteConfig();
  const paragraphs = config.about_body
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean);
  return (
    <div className="min-h-screen w-full bg-neutral-950 text-neutral-100 select-none">
      <header className="border-b border-neutral-800/60 sticky top-0 z-30 bg-neutral-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="font-black text-sm tracking-tighter uppercase text-white flex items-center gap-1 hover:opacity-80 transition"
            aria-label="Back to Beck/Photo home"
          >
            <span>BECK</span>
            <span className="text-blue-500 font-light">/</span>
            <span>PHOTO</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-neutral-300 hover:text-white transition py-2 px-3 min-h-[40px]"
          >
            <ArrowLeft size={13} /> GALLERIES
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 pt-14 pb-20 space-y-8">
        <div className="space-y-3 border-b border-neutral-800/80 pb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400 font-mono block">
            ABOUT / CONTACT
          </span>
          <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
            {config.about_heading}
          </h1>
        </div>

        <div className="space-y-5 text-base leading-relaxed text-neutral-300">
          {paragraphs.map((text, i) => renderParagraph(text, i))}
        </div>

        <a
          href="mailto:beck.jae@gmail.com"
          className="inline-flex items-center gap-2 px-6 min-h-[48px] rounded-full bg-neutral-100 hover:bg-white text-black text-xs font-bold tracking-widest uppercase transition"
        >
          <Mail size={14} /> Email Jae
        </a>
      </main>

      <footer className="border-t border-neutral-900 bg-neutral-950/80">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between text-xs text-neutral-500 font-mono">
          <span>BECK / PHOTO &copy; {new Date().getFullYear()}</span>
          <Link href="/" className="hover:text-neutral-300 transition">
            GALLERIES
          </Link>
        </div>
      </footer>
    </div>
  );
}
