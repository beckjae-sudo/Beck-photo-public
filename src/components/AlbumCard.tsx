"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Folder } from "lucide-react";
import { AlbumSummary, displayAlbumDate, photoCountLabel } from "@/lib/types";
import { getFocalPointStyle } from "@/lib/imageRandomizer";

/** Evenly sample up to `max` frames from a photo pool for hover scrubbing. */
function scrubFrames(album: AlbumSummary, max = 10): string[] {
  const pool = Array.from(new Set((album.photos_pool || []).filter(Boolean)));
  if (pool.length <= max) return pool;
  const frames: string[] = [];
  for (let i = 0; i < max; i++) {
    frames.push(pool[Math.floor((i * pool.length) / max)]);
  }
  return Array.from(new Set(frames));
}

export default function AlbumCard({ album }: { album: AlbumSummary }) {
  const frames = useMemo(() => scrubFrames(album), [album]);
  const [frameIndex, setFrameIndex] = useState<number | null>(null);
  const [scrubEnabled, setScrubEnabled] = useState(false);

  const handleEnter = () => {
    if (frames.length < 2 || typeof window === "undefined") return;
    const hoverOk = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (!hoverOk || reduced) return;
    setScrubEnabled(true);
    // Preload on first hover intent, never on page load.
    frames.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  };

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!scrubEnabled || frames.length < 2) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    const ratio = Math.min(
      0.999,
      Math.max(0, (e.clientX - rect.left) / rect.width)
    );
    setFrameIndex(Math.floor(ratio * frames.length));
  };

  const src =
    frameIndex !== null && frames[frameIndex]
      ? frames[frameIndex]
      : album.cover_url;

  const meta = [
    album.category,
    displayAlbumDate(album.date),
    photoCountLabel(album.photo_count),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/album/${album.id}`}
      className="group relative rounded-2xl overflow-hidden border border-neutral-800/80 hover:border-neutral-500 bg-neutral-900 transition-all duration-300 flex flex-col shadow-xl hover:shadow-2xl"
    >
      <div
        className="relative aspect-4/3 overflow-hidden bg-neutral-900"
        onMouseEnter={handleEnter}
        onMouseMove={handleMove}
        onMouseLeave={() => setFrameIndex(null)}
      >
        {src ? (
          <img
            src={src}
            alt={`${album.title} album cover`}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            style={getFocalPointStyle(album.focal_point)}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-neutral-700">
            <Folder size={40} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

        {frames.length > 1 && frameIndex === null && (
          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 hidden [@media(hover:hover)_and_(pointer:fine)]:block px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/65 backdrop-blur-md text-neutral-200 border border-white/20"
          >
            hover to scrub
          </span>
        )}
        {frameIndex !== null && frames.length > 1 && (
          <span
            aria-hidden="true"
            className="absolute bottom-3 left-3 flex gap-1"
          >
            {frames.map((_, i) => (
              <span
                key={i}
                className={`h-0.5 w-3 rounded-full ${
                  i === frameIndex ? "bg-neutral-100" : "bg-neutral-100/30"
                }`}
              />
            ))}
          </span>
        )}
      </div>

      <div className="p-5 pt-4 space-y-1 flex-1 flex flex-col justify-end">
        <h3 className="text-[21px] font-bold text-white transition leading-snug">
          {album.title}
        </h3>
        <p className="text-sm text-neutral-400">{meta}</p>
      </div>
    </Link>
  );
}
