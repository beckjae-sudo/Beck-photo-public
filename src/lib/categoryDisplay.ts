import { AlbumSummary, isFeaturedCategory } from "./types";

export type CategoryGroupKey = "CORVIAN HS" | "CORVIAN MS" | "OTHER ORGS";

export interface CategoryPresentation {
  /** Exact category string from album/config data — never mutated. */
  raw: string;
  /** Group heading under which this category renders. */
  group: CategoryGroupKey;
  /** Presentation label shown inside the group. */
  label: string;
  /** Optional subtle context expanding acronyms without renaming data. */
  context?: string;
}

export interface CategoryGroup {
  heading: CategoryGroupKey;
  items: CategoryPresentation[];
}

const GROUP_ORDER: CategoryGroupKey[] = [
  "CORVIAN HS",
  "CORVIAN MS",
  "OTHER ORGS",
];

const CORVIAN_HS_PREFIX = /^corvian\s+(?:hs|high(?:\s+school)?)\b/i;
const CORVIAN_MS_PREFIX = /^corvian\s+(?:ms|middle(?:\s+school)?)\b/i;

function classifyGroup(category: string): CategoryGroupKey {
  const trimmed = category.trim();
  if (CORVIAN_HS_PREFIX.test(trimmed)) return "CORVIAN HS";
  if (CORVIAN_MS_PREFIX.test(trimmed)) return "CORVIAN MS";
  return "OTHER ORGS";
}

function hasSportEvidence(
  category: string,
  albums: AlbumSummary[],
  pattern: RegExp
): boolean {
  const key = category.trim().toLowerCase();
  return albums.some((album) => {
    if ((album.category || "").trim().toLowerCase() !== key) return false;
    const text = `${album.title || ""} ${album.sub_category || ""}`;
    return pattern.test(text);
  });
}

/**
 * Presentation-only grouping and label formatting for a category.
 * Does not rename categories, slugs, or album data.
 */
export function presentCategory(
  category: string,
  albums: AlbumSummary[]
): CategoryPresentation {
  const trimmed = category.trim();
  const group = classifyGroup(trimmed);

  if (group === "CORVIAN HS") {
    const stripped = trimmed
      .replace(/^corvian\s+(?:hs|high(?:\s+school)?)(?:[\s\-–—:]+)?/i, "")
      .trim();
    return {
      raw: category,
      group,
      label: stripped || trimmed,
    };
  }

  if (group === "CORVIAN MS") {
    const stripped = trimmed
      .replace(/^corvian\s+(?:ms|middle(?:\s+school)?)(?:[\s\-–—:]+)?/i, "")
      .trim();
    return {
      raw: category,
      group,
      label: stripped || trimmed,
    };
  }

  // Acronym expansions (presentation only). Sport-specific context is added
  // only when album data for the category supports that sport.
  if (/^hyaa\b/i.test(trimmed)) {
    const basketballSupported = hasSportEvidence(
      category,
      albums,
      /\b(basketball|hoops|bball)\b/i
    );
    return {
      raw: category,
      group,
      label: trimmed.replace(/\s*-\s*/, " — "),
      context: basketballSupported
        ? "Huntersville Youth Athletics · Basketball"
        : "Huntersville Youth Athletics",
    };
  }

  if (/^lkn\b/i.test(trimmed)) {
    const baseballSupported = hasSportEvidence(
      category,
      albums,
      /\b(baseball|diamond)\b/i
    );
    return {
      raw: category,
      group,
      label: trimmed,
      context: baseballSupported ? "Lake Norman · Baseball" : "Lake Norman",
    };
  }

  return {
    raw: category,
    group,
    label: trimmed,
  };
}

/** Group categories into CORVIAN HS / CORVIAN MS / OTHER ORGS (non-empty groups only). */
export function groupCategories(
  categories: string[],
  albums: AlbumSummary[]
): CategoryGroup[] {
  const buckets: Record<CategoryGroupKey, CategoryPresentation[]> = {
    "CORVIAN HS": [],
    "CORVIAN MS": [],
    "OTHER ORGS": [],
  };

  for (const cat of categories) {
    const pres = presentCategory(cat, albums);
    buckets[pres.group].push(pres);
  }

  // Keep featured/misc ("More from Beck/Photo") at the end of OTHER ORGS
  buckets["OTHER ORGS"].sort((a, b) => {
    const aFeat = isFeaturedCategory(a.raw) ? 1 : 0;
    const bFeat = isFeaturedCategory(b.raw) ? 1 : 0;
    return aFeat - bFeat;
  });

  return GROUP_ORDER.filter((heading) => buckets[heading].length > 0).map(
    (heading) => ({
      heading,
      items: buckets[heading],
    })
  );
}
