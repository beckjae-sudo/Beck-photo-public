"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Coffee, LayoutGrid, Search, X } from "lucide-react";
import SupportModal, { FundType } from "@/components/SupportModal";
import AlbumCard from "@/components/AlbumCard";
import { AlbumSummary, PublicSiteConfig, categorySlug, clampBrightness } from "@/lib/types";
import { groupCategories } from "@/lib/categoryDisplay";
import { fontVariableFor } from "@/lib/fonts";
import { shuffleArray, getFocalPointStyle } from "@/lib/imageRandomizer";

const INSTAGRAM_HANDLE = "shot.by.jaden2";
const INSTAGRAM_URL = `https://instagram.com/${INSTAGRAM_HANDLE}`;
const SPLASH_SEEN_KEY = "beck_public_entered_gallery";

function InstagramIcon({ size = 14, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width={20} height={20} x={2} y={2} rx={5} ry={5} />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function getHighResCoverUrl(url: string): string {
  if (!url) return "";
  return url
    .replace(/\/thumb\//, "/display/")
    .replace(/_thumb\./, "_display.")
    .replace(/thumb/g, "display");
}

export default function PublicHomeView({
  albums = [],
  config,
  categories,
}: {
  albums: AlbumSummary[];
  config: PublicSiteConfig;
  categories: string[];
}) {
  const [showSplash, setShowSplash] = useState(true);
  const [currentCoverIndex, setCurrentCoverIndex] = useState(0);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [showAllAlbums, setShowAllAlbums] = useState(false);
  const [albumSearch, setAlbumSearch] = useState("");
  const [albumCategory, setAlbumCategory] = useState<string | null>(null);
  const [supportFund, setSupportFund] = useState<FundType>("gear");

  // Admin-set site-wide background brightness (0-100), from site config.
  const splashOpacity = clampBrightness(config.splash_brightness, 80) / 100;
  const mosaicOpacity = clampBrightness(config.mosaic_brightness, 40) / 100;

  // Admin-set per-field typefaces (fall back to Geist on unknown keys)
  const ff = (key: unknown) => ({ fontFamily: `var(${fontVariableFor(key)})` });
  const uiFont = ff(config.font_ui);

  const openSupport = (fund: FundType = "gear") => {
    setSupportFund(fund);
    setIsSupportOpen(true);
  };

  // Skip splash on return visits within the session
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SPLASH_SEEN_KEY) === "true") {
        setShowSplash(false);
      }
    } catch {
      // sessionStorage unavailable — show splash
    }
  }, []);

  // Splash carousel photos (high-res covers, shuffled client-side)
  const baseSplashPhotos = useMemo(() => {
    return albums
      .filter((a) => Boolean(a.cover_url))
      .map((a) => ({
        url: getHighResCoverUrl(a.cover_url),
        focal_point: a.focal_point,
      }));
  }, [albums]);

  const [splashPhotos, setSplashPhotos] = useState(baseSplashPhotos);
  useEffect(() => {
    if (baseSplashPhotos.length > 0) {
      setSplashPhotos(shuffleArray(baseSplashPhotos));
    }
  }, [baseSplashPhotos]);

  useEffect(() => {
    if (!showSplash || splashPhotos.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentCoverIndex((prev) => (prev + 1) % splashPhotos.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [showSplash, splashPhotos.length]);

  const handleEnterGallery = () => {
    setShowSplash(false);
    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, "true");
    } catch {
      // ignore
    }
  };

  const handleReturnToSplash = () => {
    setShowSplash(true);
    try {
      sessionStorage.removeItem(SPLASH_SEEN_KEY);
    } catch {
      // ignore
    }
  };

  // Mosaic background: deterministic base, shuffled once on the client
  const baseMosaicPhotos = useMemo(() => {
    const covers = albums
      .filter((a) => Boolean(a.cover_url))
      .map((a) => ({ url: a.cover_url, focal_point: a.focal_point }));
    if (covers.length === 0) return [];
    let tiles = [...covers];
    while (tiles.length < 24) tiles = [...tiles, ...covers];
    return tiles.slice(0, 24);
  }, [albums]);

  const [mosaicPhotos, setMosaicPhotos] = useState(baseMosaicPhotos);
  useEffect(() => {
    setMosaicPhotos(shuffleArray(baseMosaicPhotos));
  }, [baseMosaicPhotos]);

  const latestCount =
    config.latest_count > 0 ? Math.min(50, Math.floor(config.latest_count)) : 3;
  const latestAlbums = albums.slice(0, latestCount);

  const groupedCategories = useMemo(
    () => groupCategories(categories, albums),
    [categories, albums]
  );

  // Lookup expanded presentation context for search matching without altering data
  const categoryContextByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const group of groupedCategories) {
      for (const item of group.items) {
        if (item.context) {
          map.set(item.raw.toLowerCase(), item.context.toLowerCase());
        }
      }
    }
    return map;
  }, [groupedCategories]);

  const filteredAlbums = useMemo(() => {
    const q = albumSearch.trim().toLowerCase();
    return albums.filter((a) => {
      if (albumCategory && (a.category || "").toLowerCase() !== albumCategory.toLowerCase())
        return false;
      if (!q) return true;
      const catKey = (a.category || "").toLowerCase();
      const catContext = categoryContextByKey.get(catKey) || "";
      return (
        a.title.toLowerCase().includes(q) ||
        catKey.includes(q) ||
        catContext.includes(q)
      );
    });
  }, [albums, albumSearch, albumCategory, categoryContextByKey]);

  const isFiltering = albumCategory !== null || albumSearch.trim().length > 0;
  const showingFilteredOrAll = showAllAlbums || isFiltering;
  const displayedAlbums = showingFilteredOrAll ? filteredAlbums : latestAlbums;

  // Per-category album counts, memoized (pill bar can hold many categories)
  const albumCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of albums) {
      const key = (a.category || "").toLowerCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }, [albums]);
  const albumCountFor = (cat: string) => albumCounts.get(cat.toLowerCase()) || 0;

  return (
    <div
      className="relative min-h-screen bg-black text-neutral-100 overflow-x-hidden select-none"
      style={uiFont}
    >
      {/* ----------------- SPLASH SCREEN ----------------- */}
      {showSplash && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-between p-8 md:p-14 bg-black overflow-hidden">
          {splashPhotos.length > 0 ? (
            // Mount only previous (fading out), current, and next (preloading)
            // slides — not every cover — while preserving the crossfade.
            (splashPhotos.length === 1
              ? [0]
              : splashPhotos.length === 2
                ? [0, 1]
                : [-1, 0, 1]
            ).map((offset) => {
              const idx =
                (currentCoverIndex + offset + splashPhotos.length) %
                splashPhotos.length;
              const item = splashPhotos[idx];
              const isCurrent = offset === 0;
              return (
                <div
                  key={`${item.url}-${idx}`}
                  className="absolute inset-0 transition-opacity duration-1000 ease-in-out pointer-events-none"
                  style={{ opacity: isCurrent ? splashOpacity : 0 }}
                  aria-hidden="true"
                >
                  <img
                    src={item.url}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover"
                    style={getFocalPointStyle(item.focal_point)}
                    loading={isCurrent ? "eager" : "lazy"}
                    decoding="async"
                    fetchPriority={isCurrent && currentCoverIndex === 0 ? "high" : "auto"}
                  />
                </div>
              );
            })
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-neutral-950 via-black to-neutral-900 opacity-90" />
          )}

          <div className="absolute inset-0 bg-radial from-transparent via-black/40 to-black/90 pointer-events-none" />
          <div className="absolute inset-0 bg-black/30 pointer-events-none" />

          {/* Top bar */}
          <div className="relative z-10 w-full flex justify-between items-center max-w-7xl mx-auto text-[11px] font-mono tracking-[0.25em] text-neutral-300 uppercase drop-shadow-md">
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
              {config.splash_archive_label}
            </span>
            <span>{albums.length} GALLERIES</span>
          </div>

          {/* Center brand */}
          <div className="relative z-10 text-center space-y-7 max-w-3xl mx-auto flex flex-col items-center">
            <div className="space-y-3">
              <p
                className="text-5xl sm:text-7xl md:text-8xl font-black uppercase tracking-[-0.07em] text-white flex items-center justify-center gap-2 drop-shadow-2xl"
                style={ff(config.font_brand)}
              >
                <span className="bg-clip-text text-transparent bg-gradient-to-b from-white via-neutral-100 to-neutral-300">
                  BECK
                </span>
                <span className="text-blue-500 font-light tracking-normal transform -skew-x-12">
                  /
                </span>
                <span className="bg-clip-text text-transparent bg-gradient-to-b from-white via-neutral-100 to-neutral-400">
                  PHOTO
                </span>
              </p>
              <p
                className="text-[11px] sm:text-xs uppercase tracking-[0.45em] text-neutral-200 font-mono font-medium drop-shadow-md"
                style={ff(config.font_badge)}
              >
                {config.badge_text || "Action & High-Resolution Athletics"}
              </p>
            </div>

            <div className="flex flex-col items-center gap-4">
              <button
                onClick={handleEnterGallery}
                className="group relative flex items-center gap-3 px-8 py-3.5 rounded-full bg-white/10 hover:bg-white/20 active:bg-white/25 text-white text-xs font-semibold tracking-widest uppercase backdrop-blur-xl border border-white/25 hover:border-white/40 shadow-[0_8px_32px_0_rgba(0,0,0,0.5),inset_0_1px_1px_0_rgba(255,255,255,0.4)] transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
              >
                <span>Enter Gallery</span>
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform text-blue-400" />
              </button>

              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 hover:border-white/35 text-[11px] text-neutral-200 hover:text-white transition-all duration-300 hover:scale-[1.02] shadow-lg group"
              >
                <InstagramIcon size={13} className="text-pink-400 group-hover:scale-110 transition-transform" />
                <span>
                  Follow more of Jaden Beck&apos;s work{" "}
                  <span className="font-semibold text-white group-hover:underline">@{INSTAGRAM_HANDLE}</span>
                </span>
              </a>
            </div>
          </div>

          <div className="relative z-10 text-[10px] text-neutral-400 font-mono tracking-[0.2em] uppercase drop-shadow-md">
            Direct Cloudflare R2 Delivery
          </div>
        </div>
      )}

      {/* ----------------- DIRECTORY VIEW ----------------- */}
      <div
        className="min-h-screen bg-neutral-950 relative flex flex-col justify-between overflow-hidden"
        style={uiFont}
      >
        {/* Mosaic backdrop */}
        {mosaicPhotos.length > 0 && (
          <div
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
            style={{ opacity: mosaicOpacity }}
          >
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1 sm:gap-1.5 p-1 -rotate-1 scale-105 filter saturate-75 contrast-110">
              {mosaicPhotos.map((item, idx) => (
                <div
                  key={`${item.url}-${idx}`}
                  className={`rounded-xl overflow-hidden bg-neutral-900 border border-white/5 ${
                    idx % 3 === 0 ? "aspect-4/3" : idx % 2 === 0 ? "aspect-square" : "aspect-3/4"
                  }`}
                >
                  <img
                    src={item.url}
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover"
                    style={getFocalPointStyle(item.focal_point)}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="pointer-events-none fixed inset-0 z-0 bg-radial from-transparent via-neutral-950/40 to-neutral-950/90" />
        <div className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-t from-neutral-950 via-transparent to-neutral-950/80" />

        <div className="relative z-10 flex flex-col min-h-screen bg-neutral-950">
          <header className="border-b border-neutral-800/80 sticky top-0 z-30 bg-neutral-950">
            <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
              <button
                onClick={handleReturnToSplash}
                className="font-black text-sm tracking-tighter uppercase text-white flex items-center gap-1 hover:opacity-80 transition cursor-pointer"
                title="Return to Splash Screen"
                aria-label="Return to splash screen"
                style={ff(config.font_brand)}
              >
                <span>BECK</span>
                <span className="text-blue-500 font-light">/</span>
                <span>PHOTO</span>
              </button>

              <div className="flex items-center gap-3">
                <Link
                  href="/about"
                  className="text-xs font-mono text-neutral-300 hover:text-white transition py-2 px-2 min-h-[40px] flex items-center"
                >
                  ABOUT
                </Link>
                <button
                  onClick={() => openSupport("gear")}
                  className="flex items-center gap-1.5 text-xs font-mono text-neutral-300 hover:text-white transition py-2 px-3 min-h-[40px] rounded-lg bg-neutral-900/80 hover:bg-neutral-800 border border-neutral-800 hover:border-neutral-700 cursor-pointer"
                  title="Sideline Support & Gear Funds"
                >
                  <Coffee size={12} className="text-amber-400" />
                  <span className="hidden sm:inline">SUPPORT // FUNDS</span>
                  <span className="sm:hidden">SUPPORT</span>
                </button>

                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden md:flex items-center gap-1.5 text-xs font-mono text-neutral-400 hover:text-white transition py-1.5 px-2.5 rounded-lg hover:bg-neutral-900 border border-transparent hover:border-neutral-800"
                  title="Follow Jaden Beck on Instagram"
                >
                  <InstagramIcon size={12} className="text-neutral-400" />
                  <span>@{INSTAGRAM_HANDLE}</span>
                </a>

                <span className="text-xs font-mono text-neutral-500 pl-1">
                  {albums.length} GALLERIES
                </span>
              </div>
            </div>
          </header>

          <main className="relative max-w-7xl mx-auto px-6 pt-10 pb-16 space-y-12 w-full">
            {/* Hero */}
            <div className="relative text-center space-y-4 max-w-3xl mx-auto px-6 py-8">
              <p
                className="relative text-[11px] sm:text-xs uppercase tracking-[0.45em] text-neutral-300 font-mono"
                style={ff(config.font_badge)}
              >
                {config.badge_text}
              </p>
              <h1
                className="relative text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight text-white"
                style={ff(config.font_headline)}
              >
                {config.hero_headline}
              </h1>
              <p
                className="relative text-sm sm:text-base text-neutral-300 max-w-xl mx-auto"
                style={ff(config.font_description)}
              >
                {config.hero_description}
              </p>
              <p className="relative text-[11px] sm:text-xs font-mono tracking-wider text-neutral-400 pt-1">
                Free high-resolution downloads — no account, no watermark
              </p>
            </div>

            {/* Grouped categories — shown once for both filtering and archive navigation */}
            {groupedCategories.length > 0 && (
              <section aria-label="Browse and filter by category" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-mono tracking-widest text-neutral-400 uppercase">
                    <LayoutGrid size={13} className="text-neutral-400" />
                    <span>Browse by category</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {albumCategory !== null && (
                      <>
                        <button
                          type="button"
                          onClick={() => setAlbumCategory(null)}
                          className="px-3 min-h-[36px] rounded-full border border-neutral-700 bg-neutral-900 hover:border-neutral-500 text-[11px] font-mono uppercase tracking-wider text-neutral-200 hover:text-white transition cursor-pointer"
                        >
                          All categories
                        </button>
                        <Link
                          href={`/category/${categorySlug(albumCategory)}`}
                          className="inline-flex items-center gap-1 px-3 min-h-[36px] rounded-full border border-neutral-700 bg-neutral-900 hover:border-neutral-500 text-[11px] font-mono uppercase tracking-wider text-neutral-200 hover:text-white transition"
                        >
                          <span>Open archive</span>
                          <ArrowUpRight size={12} />
                        </Link>
                      </>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-neutral-800/90 bg-neutral-950 p-4 sm:p-5 space-y-5">
                  {groupedCategories.map((group) => (
                    <div key={group.heading} className="space-y-2.5">
                      <h2 className="text-[10px] font-mono font-bold tracking-[0.22em] text-neutral-500 uppercase">
                        {group.heading}
                      </h2>
                      <div
                        className="flex flex-wrap gap-2"
                        role="group"
                        aria-label={group.heading}
                      >
                        {group.items.map((item) => {
                          const isSelected = albumCategory === item.raw;
                          const count = albumCountFor(item.raw);
                          return (
                            <div
                              key={item.raw}
                              className={`inline-flex items-stretch rounded-xl border transition overflow-hidden ${
                                isSelected
                                  ? "bg-neutral-100 text-black border-neutral-100"
                                  : "bg-neutral-900 text-neutral-200 border-neutral-800 hover:border-neutral-600"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setAlbumCategory(isSelected ? null : item.raw)
                                }
                                aria-pressed={isSelected}
                                title={`Filter by ${item.raw} (${count} ${count === 1 ? "album" : "albums"})`}
                                className="px-3.5 py-2 min-h-[44px] text-left flex flex-col justify-center cursor-pointer"
                              >
                                <span
                                  className={`text-xs font-mono uppercase tracking-wider whitespace-nowrap ${
                                    isSelected
                                      ? "font-bold text-black"
                                      : "font-semibold text-neutral-100"
                                  }`}
                                >
                                  {item.label}
                                </span>
                                {item.context && (
                                  <span
                                    className={`text-[10px] leading-tight whitespace-nowrap ${
                                      isSelected
                                        ? "text-neutral-700"
                                        : "text-neutral-400"
                                    }`}
                                  >
                                    {item.context}
                                  </span>
                                )}
                              </button>
                              <Link
                                href={`/category/${categorySlug(item.raw)}`}
                                title={`Open ${item.raw} archive (${count} ${count === 1 ? "album" : "albums"})`}
                                aria-label={`Open ${item.raw} archive`}
                                className={`px-2.5 min-h-[44px] flex items-center gap-1 border-l transition ${
                                  isSelected
                                    ? "border-neutral-300 text-neutral-800 hover:bg-neutral-200"
                                    : "border-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-800"
                                }`}
                              >
                                <span className="text-[10px] font-mono">{count}</span>
                                <ArrowUpRight size={12} />
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Latest albums showcase / expandable All Albums */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800/80 pb-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-mono tracking-widest text-neutral-400 uppercase">
                    {albumCategory
                      ? albumCategory
                      : showingFilteredOrAll
                        ? "All Albums"
                        : "Latest Albums"}
                  </span>
                  {albumCategory && (
                    <button
                      type="button"
                      onClick={() => setAlbumCategory(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-900 border border-neutral-800 hover:border-neutral-600 text-[11px] font-mono text-neutral-300 hover:text-white transition cursor-pointer"
                      aria-label={`Clear ${albumCategory} filter`}
                    >
                      <X size={11} />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[11px] font-mono text-neutral-500">
                    Showing {displayedAlbums.length} of {albums.length}
                  </span>
                  {!isFiltering && albums.length > latestAlbums.length && (
                    <button
                      type="button"
                      onClick={() => setShowAllAlbums((v) => !v)}
                      aria-expanded={showAllAlbums}
                      className="text-[11px] font-mono tracking-widest uppercase text-neutral-200 hover:text-white border border-neutral-700 hover:border-neutral-400 rounded-full px-4 min-h-[40px] transition cursor-pointer bg-neutral-900"
                    >
                      {showAllAlbums ? "Show latest" : `View all ${albums.length}`}
                    </button>
                  )}
                </div>
              </div>

              {albums.length > 0 && (
                <div className="relative max-w-md">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none"
                  />
                  <input
                    type="search"
                    value={albumSearch}
                    onChange={(e) => setAlbumSearch(e.target.value)}
                    placeholder="Search albums…"
                    aria-label="Search albums"
                    className="w-full min-h-[44px] rounded-full bg-neutral-900 border border-neutral-800 focus:border-neutral-400 outline-none pl-10 pr-10 text-sm text-neutral-100 placeholder:text-neutral-500"
                  />
                  {albumSearch && (
                    <button
                      type="button"
                      onClick={() => setAlbumSearch("")}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-neutral-400 hover:text-white cursor-pointer"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              )}

              {displayedAlbums.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {displayedAlbums.map((album) => (
                    <AlbumCard key={album.id} album={album} />
                  ))}
                </div>
              ) : showingFilteredOrAll ? (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-neutral-200 font-mono uppercase tracking-wider">
                    No albums match
                  </p>
                  <p className="text-xs text-neutral-400">
                    Try a different search or category.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-neutral-200 font-mono uppercase tracking-wider">
                    Galleries coming soon
                  </p>
                  <p className="text-xs text-neutral-400 max-w-md mx-auto">
                    The public gallery list has not been configured yet. The site
                    owner can choose which categories to share in the admin panel.
                  </p>
                </div>
              )}
            </div>
          </main>

          <footer className="border-t border-neutral-900 bg-neutral-950 mt-auto">
            <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500 font-mono">
              <div>
                <span>
                  {config.site_title} &copy; {new Date().getFullYear()}
                </span>
              </div>
              <div className="flex items-center gap-6">
                <Link href="/about" className="hover:text-neutral-300 transition">
                  ABOUT / CONTACT
                </Link>
                <button
                  onClick={() => openSupport("gear")}
                  className="hover:text-neutral-300 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Coffee size={13} className="text-amber-400" />
                  <span>SUPPORT // FUNDS</span>
                </button>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-neutral-300 transition flex items-center gap-1.5"
                >
                  <InstagramIcon size={13} />
                  <span>@{INSTAGRAM_HANDLE}</span>
                </a>
              </div>
            </div>
          </footer>
        </div>

        <SupportModal
          copy={config}
          isOpen={isSupportOpen}
          onClose={() => setIsSupportOpen(false)}
          defaultFund={supportFund}
        />
      </div>
    </div>
  );
}
