import PublicHomeView from "@/components/PublicHomeView";
import { getPublicSiteConfig, getVisibleAlbums, getPublicBaseUrl } from "@/lib/r2";
import type { AlbumSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Attach up to 10 evenly-sampled thumbnail frames per album for homepage
 * hover scrubbing (mirrors the category-page manifest enrichment, capped
 * server-side so the homepage payload stays lean). Manifests are cached
 * briefly; scrub frames may lag a fresh upload by a few minutes.
 */
async function withScrubFrames(
  albums: AlbumSummary[]
): Promise<AlbumSummary[]> {
  const baseUrl = getPublicBaseUrl();
  if (!baseUrl) return albums;
  return Promise.all(
    albums.map(async (album) => {
      try {
        const res = await fetch(`${baseUrl}/${album.id}/manifest.json`, {
          next: { revalidate: 300 },
        });
        if (res.ok) {
          const manifest = await res.json();
          const thumbs: string[] = (manifest.photos || [])
            .map(
              (p: { urls?: { display?: string; thumb?: string } }) =>
                p.urls?.thumb || p.urls?.display
            )
            .filter(Boolean);
          const pool = Array.from(new Set(thumbs));
          const frames =
            pool.length <= 10
              ? pool
              : Array.from({ length: 10 }, (_, i) =>
                  pool[Math.floor((i * pool.length) / 10)]
                );
          return { ...album, photos_pool: Array.from(new Set(frames)) };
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
}

export default async function HomePage() {
  const [config, visibleAlbums] = await Promise.all([
    getPublicSiteConfig(),
    getVisibleAlbums(),
  ]);
  const albums = await withScrubFrames(visibleAlbums);

  // Distinct visible categories, ordered by most albums first
  const counts = new Map<string, number>();
  for (const a of albums) {
    const c = (a.category || "").trim();
    if (c) counts.set(c, (counts.get(c) || 0) + 1);
  }
  const categories = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([c]) => c);

  return (
    <PublicHomeView albums={albums} config={config} categories={categories} />
  );
}
