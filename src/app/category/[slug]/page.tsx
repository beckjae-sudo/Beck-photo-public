import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryGalleryView, { AlbumSummary } from "@/components/CategoryGalleryView";
import { getPublicSiteConfig, getVisibleAlbums, getPublicBaseUrl } from "@/lib/r2";
import { categorySlug, categoryOverline } from "@/lib/types";
import { fontVariableFor } from "@/lib/fonts";

export const dynamic = "force-dynamic";

function matchesSlug(
  album: AlbumSummary,
  slug: string,
  visibleCategories: string[]
): boolean {
  const cat = (album.category || "").toLowerCase();
  const title = (album.title || "").toLowerCase();
  const catSlug = categorySlug(album.category || "");

  // Only match against categories that are visible on the public site
  const visibleSlugs = new Set(visibleCategories.map(categorySlug));
  if (catSlug && !visibleSlugs.has(catSlug)) return false;

  if (catSlug === slug) return true;
  if (slug === "basketball" && (cat.includes("basketball") || title.includes("basketball") || title.includes("hoops"))) return true;
  if (slug === "baseball" && (cat.includes("baseball") || title.includes("baseball") || title.includes("diamond"))) return true;
  if (slug === "football" && (cat.includes("football") || title.includes("football") || title.includes("gridiron"))) return true;
  if (slug === "soccer" && (cat.includes("soccer") || title.includes("soccer") || title.includes("fc"))) return true;

  return cat.includes(slug) || title.includes(slug);
}

function titleForSlug(slug: string, albums: AlbumSummary[]): string {
  if (slug === "baseball") return "Baseball";
  if (slug === "basketball") return "Basketball";
  if (slug === "football") return "Football";
  if (slug === "soccer") return "Soccer";
  return (
    albums[0]?.category ||
    slug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const slug = decodeURIComponent(resolvedParams?.slug || "").toLowerCase().trim();
  const [config, albums] = await Promise.all([
    getPublicSiteConfig(),
    getVisibleAlbums(),
  ]);
  const matched = albums.filter((a) =>
    matchesSlug(a, slug, config.visible_categories)
  );
  if (matched.length === 0) {
    return {
      title: "Gallery not found",
      description: "This gallery does not exist or is not shared publicly.",
      robots: { index: false, follow: false },
    };
  }
  const title = titleForSlug(slug, matched);
  const description = `${title} sports photography galleries in Charlotte & Lake Norman, NC on Beck/Photo — ${matched.length} ${
    matched.length === 1 ? "album" : "albums"
  } with free high-resolution downloads.`;
  const canonical = `/category/${slug}`;
  const cover = matched.find((a) => a.cover_url)?.cover_url;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: "BECK / PHOTO",
      url: canonical,
      title: `${title} | BECK / PHOTO`,
      description,
      ...(cover ? { images: [{ url: cover, alt: `${title} — BECK / PHOTO` }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | BECK / PHOTO`,
      description,
      ...(cover ? { images: [cover] } : {}),
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  const slug = decodeURIComponent(resolvedParams?.slug || "").toLowerCase().trim();

  const [config, albums] = await Promise.all([
    getPublicSiteConfig(),
    getVisibleAlbums(),
  ]);

  const matched = albums.filter((a) =>
    matchesSlug(a, slug, config.visible_categories)
  );

  // Hide non-public categories behind a generic not-found (no existence oracle)
  if (matched.length === 0) notFound();

  // Pool individual game photos from each album manifest (parallel)
  const baseUrl = getPublicBaseUrl();
  const enrichedAlbums = await Promise.all(
    matched.map(async (album) => {
      try {
        const manifestRes = await fetch(`${baseUrl}/${album.id}/manifest.json`, {
          cache: "no-store",
        });
        if (manifestRes.ok) {
          const manifestData = await manifestRes.json();
          const photoUrls = (manifestData.photos || []).map(
            (p: { urls?: { display?: string; thumb?: string } }) =>
              p.urls?.thumb || p.urls?.display
          );
          return { ...album, photos_pool: photoUrls };
        }
      } catch {
        // fall through to cover-only pool
      }
      return {
        ...album,
        photos_pool: album.cover_url ? [album.cover_url] : [],
      };
    })
  );

  return (
    <CategoryGalleryView
      sportSlug={slug}
      sportTitle={titleForSlug(slug, matched)}
      albums={enrichedAlbums}
      fontUiVar={fontVariableFor(config.font_ui)}
      overline={categoryOverline(config, matched[0]?.category || titleForSlug(slug, matched))}
      supportCopy={config}
    />
  );
}
