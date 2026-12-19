export interface AlbumSummary {
  id: string;
  title: string;
  date: string;
  category?: string;
  /** Optional per-album kit description for auto-tagging; overrides the
   *  category-level Team look when this game used the other kit. */
  teamLook?: string;
  sub_category?: string;
  photo_count: number;
  cover_url: string;
  focal_point?: string;
  photos_pool?: string[];
}

/** One player on a team's roster (Phase 1 viewer-identity feature).
 *  Jersey number is the identity anchor; the name is display-only. */
export interface RosterPlayer {
  number: string;
  name?: string;
  active: boolean;
}

/** Rosters keyed by category (team) name, exactly as stored in the config. */
export type RosterMap = Record<string, RosterPlayer[]>;

/** Validate/normalize an unknown value into a RosterMap. Drops malformed
 *  entries; a player with no jersey number is dropped (number is required). */
export function sanitizeRosters(input: unknown): RosterMap {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const out: RosterMap = {};
  for (const [cat, list] of Object.entries(input as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const players: RosterPlayer[] = [];
    for (const item of list) {
      const p = (item || {}) as Partial<RosterPlayer>;
      const number = String(p.number ?? "").trim().slice(0, 12);
      if (!number) continue;
      const name = String(p.name ?? "").trim().slice(0, 60);
      players.push({ number, ...(name ? { name } : {}), active: p.active !== false });
    }
    out[cat] = players;
  }
  return out;
}

/** Team look descriptions keyed by category, e.g. "white jerseys with red
 *  numbers, red shorts". Written by the admin in the Rosters section and
 *  used ONLY to tell the auto-tagger which team's jersey numbers to read. */
export type TeamDescriptionMap = Record<string, string>;

/** Validate/normalize an unknown value into a TeamDescriptionMap. */
export function sanitizeTeamDescriptions(input: unknown): TeamDescriptionMap {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const out: TeamDescriptionMap = {};
  for (const [cat, value] of Object.entries(input as Record<string, unknown>)) {
    const text = String(value ?? "").trim().slice(0, 200);
    if (text) out[cat] = text;
  }
  return out;
}

/** The team look description stored for a category (case-insensitive match). */
export function teamDescriptionFor(
  descriptions: TeamDescriptionMap | undefined,
  category: string
): string {
  if (!descriptions || !category) return "";
  const target = category.trim().toLowerCase();
  for (const [cat, text] of Object.entries(descriptions)) {
    if (cat.trim().toLowerCase() === target) return String(text || "");
  }
  return "";
}

/**
 * Config for the PUBLIC companion site, stored as site_config_public.json
 * in the shared R2 bucket. The family site keeps using site_config.json.
 */
export interface PublicSiteConfig {
  site_title: string;
  badge_text: string;
  hero_headline: string;
  hero_description: string;
  theme_preset: string;
  /** Categories (case-insensitive) that may appear on the public site.
   *  Albums in any other category stay off the public site entirely. */
  visible_categories: string[];
  /** How many of the most recent albums the homepage showcase shows. */
  latest_count: number;
  /** Canonical category list, managed in /admin. Drives the upload form's
   *  category picker and the admin category manager. */
  categories: string[];
  /** Background-image brightness (0-100) for the splash hero, homepage
   *  mosaic wallpaper, and album page backdrop. Admin-set site-wide defaults. */
  splash_brightness: number;
  mosaic_brightness: number;
  album_backdrop_brightness: number;
  /** Per-field font keys (see src/lib/fonts.ts). "geist" = original look. */
  font_brand: string;
  font_badge: string;
  font_headline: string;
  font_description: string;
  font_ui: string;
  /** Team rosters (Phase 1): category name -> players. Drives the claim
   *  picker and player tagging. Managed in /admin → Site Design. */
  rosters: RosterMap;
  /** Team look descriptions (Phase 2 auto-tag): category name -> text
   *  describing the subject team's kit, so the number reader can tell
   *  our players from the opposing team. Managed next to the rosters. */
  team_descriptions: TeamDescriptionMap;
  /** Splash top-bar archive label, e.g. "ARCHIVE / VOL. 02". */
  splash_archive_label: string;
  /** Category-page overlines: sports categories vs the featured/misc one. */
  category_overline_sports: string;
  category_overline_featured: string;
  /** About page copy. Body paragraphs separated by blank lines. */
  about_heading: string;
  about_body: string;
  /** Support modal fund copy (taglines + descriptions). */
  support_gear_tagline: string;
  support_gear_description: string;
  support_jaden_tagline: string;
  support_jaden_description: string;
}

/** Trim/clamp an admin-editable copy field, falling back when blank. */
export function sanitizeCopyText(
  value: unknown,
  fallback: string,
  maxLength = 200
): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return fallback;
  return text.slice(0, maxLength);
}

/** True for the misc/featured category that is not a sport archive. */
export function isFeaturedCategory(name?: string | null): boolean {
  return (name || "").trim().toLowerCase().startsWith("more from");
}

/** Overline label for a category page, from config copy fields. */
export function categoryOverline(
  config: Pick<
    PublicSiteConfig,
    "category_overline_sports" | "category_overline_featured"
  >,
  categoryName?: string | null
): string {
  return isFeaturedCategory(categoryName)
    ? config.category_overline_featured
    : config.category_overline_sports;
}

/** Clamp a brightness value to the 0-100 range, falling back when invalid. */
export function clampBrightness(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(100, Math.max(0, Math.round(n)));
}

/** Seed categories observed on the original family site. The admin can
 *  rename, add, or remove these freely. */
export const SEED_CATEGORIES = [
  "Corvian HS Basketball",
  "Corvian HS Football",
  "Corvian HS Baseball",
  "Corvian HS Soccer",
  "Corvian MS Soccer",
  "Canes Baseball",
  "More from Beck/Photo",
];

export const DEFAULT_PUBLIC_CONFIG: PublicSiteConfig = {
  site_title: "BECK / PHOTO",
  badge_text: "Sports Action Photography",
  hero_headline: "Game Day Highlights",
  hero_description:
    "Browse recent game albums and download high-resolution photos.",
  theme_preset: "slate-glow",
  // Fail-safe default: nothing is public until the owner picks categories
  // in /admin. This keeps family albums off the public site by default.
  visible_categories: [],
  latest_count: 10,
  categories: [...SEED_CATEGORIES],
  splash_brightness: 80,
  mosaic_brightness: 40,
  album_backdrop_brightness: 25,
  font_brand: "geist",
  font_badge: "geist",
  font_headline: "geist",
  font_description: "geist",
  font_ui: "geist",
  rosters: {},
  team_descriptions: {},
  splash_archive_label: "ARCHIVE / VOL. 02",
  category_overline_sports: "SPORT ARCHIVE",
  category_overline_featured: "FEATURED ARCHIVE",
  about_heading: "About beck.photos",
  about_body: [
    "I\u2019m Jae Beck, a Huntersville, North Carolina dad who spends a lot of weekends on sidelines with a camera. beck.photos is where I share game galleries from Corvian school sports and the youth teams my boys play on \u2014 soccer, baseball, basketball, football, and wrestling.",
    "Photos here are free for players and families to download and share. If you post one, a credit to beck.photos is appreciated. Please don\u2019t use them commercially without asking first.",
    "Questions, corrections, or a photo you\u2019d like taken down? Email me at beck.jae@gmail.com and I\u2019ll take care of it.",
  ].join("\n\n"),
  support_gear_tagline: "Site & Equipment Reinvestment",
  support_gear_description:
    "Keeps the servers running and helps fund fast SD cards, lens cleaning, and camera maintenance.",
  support_jaden_tagline: "Jaden Beck \u2014 Photography & Media",
  support_jaden_description:
    "Direct support for Jaden's time behind the lens, editing sideline action, and high school creative projects.",
};

export function isAlbumVisible(
  album: AlbumSummary,
  visibleCategories: string[]
): boolean {
  if (!album.category) return false;
  const cat = album.category.toLowerCase().trim();
  return visibleCategories.some((c) => c.toLowerCase().trim() === cat);
}

export function categorySlug(category: string): string {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/** Placeholder dates stored for undated albums; never shown to visitors. */
export function displayAlbumDate(date?: string | null): string | null {
  const d = (date || "").trim();
  if (!d || d === "1999-01-01" || d.startsWith("1999-01-01")) return null;
  return d;
}

/** "1 photo" / "N photos" label for an album photo count. */
export function photoCountLabel(count?: number | null): string {
  const n = count || 0;
  return `${n} ${n === 1 ? "photo" : "photos"}`;
}
