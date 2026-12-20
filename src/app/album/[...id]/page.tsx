import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PublicAlbumView from "@/components/PublicAlbumView";
import { getVisibleAlbums } from "@/lib/r2";
import { displayAlbumDate, photoCountLabel } from "@/lib/types";

export const dynamic = "force-dynamic";

function albumIdFromSegments(segments: string[]): string {
  return segments
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    })
    .join("/");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string[] }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const segments = Array.isArray(resolvedParams?.id) ? resolvedParams.id : [];
  const albumId = albumIdFromSegments(segments);
  // Privacy gate mirrors the page: non-visible albums get generic metadata.
  const visibleAlbums = await getVisibleAlbums();
  const album = visibleAlbums.find((a) => a.id === albumId);
  if (!album) {
    return {
      title: "Gallery not found",
      description: "This gallery does not exist or is not shared publicly.",
      robots: { index: false, follow: false },
    };
  }
  const date = displayAlbumDate(album.date);
  const parts = [album.category, date, photoCountLabel(album.photo_count)]
    .filter(Boolean)
    .join(" · ");
  const description = `${album.title}${parts ? ` — ${parts}` : ""}. Free high-resolution sports photography downloads on Beck/Photo (Charlotte / Lake Norman, NC).`;
  const canonical = `/album/${album.id
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")}`;
  return {
    title: album.title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: "BECK / PHOTO",
      url: canonical,
      title: `${album.title} | BECK / PHOTO`,
      description,
      ...(album.cover_url
        ? { images: [{ url: album.cover_url, alt: `${album.title} — BECK / PHOTO` }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${album.title} | BECK / PHOTO`,
      description,
      ...(album.cover_url ? { images: [album.cover_url] } : {}),
    },
  };
}

export default async function AlbumPage({
  params,
}: {
  params: Promise<{ id: string[] }>;
}) {
  const resolvedParams = await params;
  const segments = Array.isArray(resolvedParams?.id) ? resolvedParams.id : [];
  const albumId = albumIdFromSegments(segments);

  // Privacy gate: only albums in this site's public index AND in a visible
  // category may be viewed here. The bucket is shared with the family site,
  // so without this check any family album would render by direct URL.
  // Anything not listed gets the generic not-found (no existence oracle),
  // exactly like the category page.
  const visibleAlbums = await getVisibleAlbums();
  if (!albumId || !visibleAlbums.some((a) => a.id === albumId)) {
    notFound();
  }

  return <PublicAlbumView />;
}
