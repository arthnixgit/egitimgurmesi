/**
 * The marketing-page section variants the public website can actually render.
 *
 * This list is the contract between the admin builder and apps/web. The admin
 * panel used to offer roughly twenty insertable widgets while the site matched
 * only a handful of section keys, so a customer could add a section, publish
 * it, and watch nothing appear. Both sides now assert against this list:
 * apps/web proves it renders every variant here, and the admin panel proves it
 * never offers one that is missing from it.
 *
 * Adding a variant means shipping its public renderer first, then listing it.
 */
export const RENDERABLE_SECTION_VARIANTS = [
  // Homepage
  "showcase-hero",
  "logo-rail",
  "packages-surface",
  "video-showcase",
  "feature-highlights",
  "contact-cta",
  // Hakkımızda
  "about-intro",
  // Paketlerimiz
  "directory-intro",
  "guarantee-ribbon"
] as const;

export type RenderableSectionVariant = (typeof RENDERABLE_SECTION_VARIANTS)[number];

export function isRenderableSectionVariant(value: string | null | undefined): value is RenderableSectionVariant {
  return (RENDERABLE_SECTION_VARIANTS as readonly string[]).includes(value ?? "");
}

/**
 * Marketing page keys whose stored sections the public website actually reads.
 *
 * The variant contract above stops the builder offering a block the site
 * cannot render. It does not stop the builder offering a whole *page* the site
 * never consults: apps/web reads marketing sections in `/`, `/hakkimizda` and
 * `/paketlerimiz` only. The remaining marketing pages are either rendered from
 * their own admin panel (free materials, academic staff, success stories) or
 * straight from code (`/yuz-yuze-kocluk`), so text typed into their page
 * editor is saved, published, and never seen by a visitor.
 *
 * Listing a page here means apps/web reads its sections. Adding one means
 * shipping that reader first, exactly like the variant list.
 */
export const SITE_RENDERED_PAGE_KEYS = ["home", "about", "packages"] as const;

export type SiteRenderedPageKey = (typeof SITE_RENDERED_PAGE_KEYS)[number];

export function isSiteRenderedPage(value: string | null | undefined): value is SiteRenderedPageKey {
  return (SITE_RENDERED_PAGE_KEYS as readonly string[]).includes(value ?? "");
}
