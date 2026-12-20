import type { MetadataRoute } from "next";
import { getVisibleAlbums } from "@/lib/r2";
import { categorySlug, displayAlbumDate } from "@/lib/types";

export const dynamic = "force-dynamic";

const BASE_URL = "https://beck.photos";

function parseAlbumDate(date?: string | null): Date | undefined {
  const clean = displayAlbumDate(date);
  if (!clean) return undefined;
  const parsed = new Date(clean);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function encodeAlbumPath(id: string): string {
  return id
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const albums = await getVisibleAlbums();

  const categoryLastMod = new Map<string, Date | undefined>();
  let latestAlbumDate: Date | undefined;

  for (const album of albums) {
    const albumDate = parseAlbumDate(album.date);
    if (albumDate && (!latestAlbumDate || albumDate > latestAlbumDate)) {
      latestAlbumDate = albumDate;
    }

    const rawCat = (album.category || "").trim();
    if (!rawCat) continue;
    const slug = categorySlug(rawCat);
    if (!slug) continue;

    const prev = categoryLastMod.get(slug);
    if (!categoryLastMod.has(slug)) {
      categoryLastMod.set(slug, albumDate);
    } else if (albumDate && (!prev || albumDate > prev)) {
      categoryLastMod.set(slug, albumDate);
    }
  }

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
      ...(latestAlbumDate ? { lastModified: latestAlbumDate } : {}),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  const categoryEntries: MetadataRoute.Sitemap = Array.from(
    categoryLastMod.entries()
  ).map(([slug, lastMod]) => ({
    url: `${BASE_URL}/category/${slug}`,
    ...(lastMod ? { lastModified: lastMod } : {}),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const seenAlbumIds = new Set<string>();
  const albumEntries: MetadataRoute.Sitemap = [];
  for (const album of albums) {
    if (!album.id || seenAlbumIds.has(album.id)) continue;
    seenAlbumIds.add(album.id);
    const lastMod = parseAlbumDate(album.date);
    albumEntries.push({
      url: `${BASE_URL}/album/${encodeAlbumPath(album.id)}`,
      ...(lastMod ? { lastModified: lastMod } : {}),
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  return [...staticEntries, ...categoryEntries, ...albumEntries];
}
