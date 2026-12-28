import { isSiteRenderedPage, type HomeShowcaseSlide } from "@ega/ui";
import type { AdminMarketingPage, AdminMarketingPageSection } from "../../../lib/auth-client";
import type { HomeSliderPayload, SliderSettings, WebsiteArea } from "./builder-types";

export const HOME_SLIDER_SECTION_KEY = "showcase-hero";

export type SectionBehavior = "editable" | "dynamic" | "locked";

export type SectionDefinition = {
  variantKey: string;
  label: string;
  description: string;
  behavior: SectionBehavior;
  removable: boolean;
  duplicable: boolean;
};

export const sectionDefinitions: SectionDefinition[] = [
  {
    variantKey: "showcase-hero",
    label: "Ana sayfa büyük görsel alanı",
    description: "Ana sayfanın en üstündeki kayan görseller, başlıklar ve butonlar.",
    behavior: "editable",
    removable: false,
    duplicable: false
  },
  {
    variantKey: "logo-rail",
    label: "Kayan logo şeridi",
    description: "Ana sayfada soldan sağa kayan logolar ve görsel açıklamaları.",
    behavior: "editable",
    removable: false,
    duplicable: true
  },
  {
    variantKey: "packages-surface",
    label: "Paketler listesinin başlığı",
    description: "Paketlerin kendisi Paketler ve Satış bölümünden gelir; burada yalnızca üstteki başlık ve açıklama düzenlenir.",
    behavior: "dynamic",
    removable: false,
    duplicable: false
  },
  {
    variantKey: "directory-intro",
    label: "Paketler sayfası giriş yazısı",
    description: "Paketler sayfasının en üstündeki başlık ve tanıtım yazısı.",
    behavior: "editable",
    removable: false,
    duplicable: true
  },
  {
    variantKey: "guarantee-ribbon",
    label: "Güvence mesajı",
    description: "Paketler sayfasında fiyatların altında duran güven veren kısa mesaj.",
    behavior: "editable",
    removable: false,
    duplicable: false
  },
  {
    variantKey: "video-showcase",
    label: "Tanıtım videosu kartları",
    description: "Ana sayfadaki video tanıtım kartlarının başlığı ve içerikleri.",
    behavior: "editable",
    removable: false,
    duplicable: false
  },
  {
    variantKey: "feature-highlights",
    label: "\"Seni Neler Bekliyor?\" bölümü",
    description: "Ana sayfadaki bu başlığın altındaki etiketler ve anlatım yazıları.",
    behavior: "editable",
    removable: false,
    duplicable: false
  },
  {
    variantKey: "contact-cta",
    label: "Ana sayfa iletişim kutusu",
    description: "Ana sayfanın altındaki iletişim kartı: başlık, yazı ve butonlar.",
    behavior: "editable",
    removable: false,
    duplicable: false
  },
  {
    variantKey: "about-intro",
    label: "Hakkımızda giriş yazısı",
    description: "Hakkımızda sayfasının en üstündeki tanıtım yazısı.",
    behavior: "editable",
    removable: false,
    duplicable: true
  }
];

export const lockedRouteInventory = [
  { label: "Package detail", route: "/paketlerimiz/[slug]", reason: "Paket verisi Ticaret modülünden gelir." },
  { label: "Checkout", route: "/checkout/[slug]", reason: "Ödeme ve sipariş akışı sistem modülüdür." },
  { label: "Giriş", route: "/giris", reason: "Kimlik doğrulama sistemi kilitlidir." },
  { label: "Öğrenci hesabı", route: "/hesabim", reason: "Öğrenci paneli uygulama modülüdür." },
  { label: "Puan hesaplayıcı", route: "/ucretsiz-materyaller/puan-hesapla", reason: "Hesaplama motoru kilitlidir." },
  { label: "Geri sayım", route: "/ucretsiz-materyaller/*-kac-gun-kaldi", reason: "Canlı sayaç motoru kilitlidir." }
];

export const defaultSliderSettings: SliderSettings = {
  autoplay: true,
  intervalMs: 5200,
  transition: "fade",
  pauseOnHover: true,
  showArrows: true,
  showDots: true,
  keyboard: true,
  swipe: true,
  initialSlideId: "showcase-plan"
};

export const fallbackShowcaseSlides: HomeShowcaseSlide[] = [
  {
    id: "showcase-plan",
    label: "Başarıya Hazırlık",
    title: "Başarı planı ilk günden hazır",
    description:
      "Kayıttan sonra öğrenci; hedefe uygun paket, haftalık çalışma ritmi ve takip ekranı ile ne yapacağını net biçimde görür.",
    tone: "amber",
    mediaType: "IMAGE",
    mediaUrl: "/homepage/showcase-plan.png",
    mediaPosterUrl: "",
    mediaAlt: "Düzenli çalışan başarılı öğrenci"
  },
  {
    id: "showcase-coach",
    label: "Birebir Yönlendirme",
    title: "Koçlukla karar süreci sadeleşir",
    description:
      "Öğrenci ve veli; hedefleri, eksikleri ve doğru çalışma temposunu anlaşılır bir görüşme akışıyla netleştirir.",
    tone: "teal",
    mediaType: "IMAGE",
    mediaUrl: "/homepage/showcase-coach.png",
    mediaPosterUrl: "",
    mediaAlt: "Koçluk desteğiyle hedef belirleyen başarılı öğrenci"
  },
  {
    id: "showcase-library",
    label: "Dijital Çalışma Alanı",
    title: "Ders arşivi tek panelde hazır",
    description:
      "Canlı ders, video tekrar ve kaynak erişimi aynı hesapta toplanır; öğrenci kaldığı yerden güvenle devam eder.",
    tone: "blue",
    mediaType: "IMAGE",
    mediaUrl: "/homepage/showcase-library.png",
    mediaPosterUrl: "",
    mediaAlt: "Online ders izleyen başarılı öğrenci"
  }
];

export function createHomeSliderSection(sortOrder = 10): AdminMarketingPageSection {
  return {
    sectionKey: HOME_SLIDER_SECTION_KEY,
    eyebrow: fallbackShowcaseSlides[0]?.label ?? "Ana Sayfa",
    title: fallbackShowcaseSlides[0]?.title ?? "Ana Sayfa Sliderı",
    body: fallbackShowcaseSlides[0]?.description ?? "",
    variantKey: HOME_SLIDER_SECTION_KEY,
    payload: {
      slides: fallbackShowcaseSlides,
      settings: defaultSliderSettings
    },
    sortOrder,
    isActive: true,
    publishStatus: "DRAFT"
  };
}

export function createHomeSliderPageDraft(pages: readonly AdminMarketingPage[] = []): AdminMarketingPage {
  const existingHome = pages.find((page) => page.key === "home");

  if (!existingHome) {
    return {
      id: "",
      key: "home",
      slug: "home",
      title: "Ana Sayfa",
      excerpt: "",
      description: "Ana sayfa vitrin ve slider içeriği.",
      pageType: "HOME",
      publishStatus: "DRAFT",
      seoTitle: "",
      seoDescription: "",
      heroImageUrl: null,
      metadata: {},
      version: 1,
      sections: [createHomeSliderSection()]
    };
  }

  const hasSlider = existingHome.sections.some(
    (section) => section.sectionKey === HOME_SLIDER_SECTION_KEY || section.variantKey === HOME_SLIDER_SECTION_KEY
  );

  if (hasSlider) {
    return existingHome;
  }

  return {
    ...existingHome,
    sections: resequenceSections([createHomeSliderSection(10), ...existingHome.sections])
  };
}

export function getSectionDefinition(section: AdminMarketingPageSection) {
  const variantKey = section.variantKey ?? section.sectionKey;
  return (
    sectionDefinitions.find((definition) => definition.variantKey === variantKey) ?? {
      variantKey,
      label: readableSectionLabel(section),
      description: "Bu bölüm yapılandırılmış sayfa içeriği olarak düzenlenir.",
      behavior: "editable" as SectionBehavior,
      removable: true,
      duplicable: true
    }
  );
}

/**
 * What to call a section in front of an editor.
 *
 * The fallback used to be the raw variant key, so the panel cheerfully showed
 * people "showcase-hero" and "free-hub-preview" as if those were names. The
 * registry's own label comes first now, and a code key is the last resort
 * rather than the second.
 */
export function readableSectionLabel(section: AdminMarketingPageSection) {
  const variantKey = section.variantKey ?? section.sectionKey;
  const definition = sectionDefinitions.find((entry) => entry.variantKey === variantKey);

  return definition?.label || section.title || variantKey || section.sectionKey || "Bölüm";
}

/**
 * Page keys are kebab-case in the database ("in-person-coaching"). This map
 * used camelCase, so four of its seven entries never matched and those pages
 * fell back to page.title by accident.
 */
const PAGE_LABELS: Record<string, string> = {
  home: "Ana Sayfa",
  packages: "Paketlerimiz",
  about: "Hakkımızda",
  "free-materials": "Ücretsiz Materyaller",
  "academic-staff": "Akademik Kadro",
  "success-stories": "Başarılarımız",
  "in-person-coaching": "Yüz Yüze Koçluk"
};

export function pageLabel(page: AdminMarketingPage) {
  return PAGE_LABELS[page.key] ?? page.title;
}

export type PageContentSource =
  | { editableHere: true }
  | { editableHere: false; managedByArea: WebsiteArea | null; managedByLabel: string; note: string };

/**
 * Where a page that the public site does not read its sections from is really
 * edited. Three of these have a working panel of their own; Yüz Yüze Koçluk is
 * rendered from a constant in apps/web and has no editor at all.
 */
const PAGES_MANAGED_ELSEWHERE: Record<string, { area: WebsiteArea | null; label: string; note: string }> = {
  "free-materials": {
    area: "ucretsiz-materyaller",
    label: "Ücretsiz Materyaller",
    note: "Bu sayfanın içeriği Ücretsiz Materyaller bölümünden yönetilir."
  },
  "academic-staff": {
    area: "akademik-kadro",
    label: "Akademik Kadro",
    note: "Bu sayfanın içeriği Akademik Kadro bölümünden yönetilir."
  },
  "success-stories": {
    area: "basari-hikayeleri",
    label: "Başarı Hikayeleri",
    note: "Bu sayfanın içeriği Başarı Hikayeleri bölümünden yönetilir."
  },
  "in-person-coaching": {
    area: null,
    label: "",
    note: "Bu sayfanın yazıları şu an doğrudan koddan geliyor; panelden değiştirilemez."
  }
};

/**
 * Whether edits made to this page's sections can ever reach a visitor. The
 * builder used to present all seven marketing pages identically while apps/web
 * read only three of them, so a customer could type, save, publish, and watch
 * the live page stay exactly as it was.
 */
export function getPageContentSource(pageKey: string): PageContentSource {
  if (isSiteRenderedPage(pageKey)) {
    return { editableHere: true };
  }

  const managed = PAGES_MANAGED_ELSEWHERE[pageKey];

  return {
    editableHere: false,
    managedByArea: managed?.area ?? null,
    managedByLabel: managed?.label ?? "",
    note:
      managed?.note ??
      "Bu sayfa web sitesinde bu panelden okunmuyor; burada yapılan değişiklikler sitede görünmez."
  };
}

export function normalizeHomeSliderPayload(section: AdminMarketingPageSection | null | undefined): HomeSliderPayload {
  const payload = isRecord(section?.payload) ? section.payload : {};
  const sourceSlides = Array.isArray(payload.slides) ? payload.slides : [];
  const slides = Array.isArray(payload.slides) ? sourceSlides : fallbackShowcaseSlides;

  return {
    slides: slides
      .map((slide, index) => normalizeSlide(slide, fallbackShowcaseSlides[index] ?? fallbackShowcaseSlides[0]))
      .filter((slide): slide is HomeShowcaseSlide => Boolean(slide)),
    settings: normalizeSliderSettings(payload.settings)
  };
}

export function writeHomeSliderPayload(
  section: AdminMarketingPageSection,
  payload: HomeSliderPayload
): AdminMarketingPageSection {
  const currentPayload = isRecord(section.payload) ? section.payload : {};

  return {
    ...section,
    eyebrow: payload.slides[0]?.label ?? section.eyebrow ?? null,
    title: payload.slides[0]?.title ?? section.title ?? null,
    body: payload.slides[0]?.description ?? section.body ?? null,
    variantKey: HOME_SLIDER_SECTION_KEY,
    payload: {
      ...currentPayload,
      slides: payload.slides,
      settings: payload.settings
    }
  };
}

export function duplicatePageSection(section: AdminMarketingPageSection, sortOrder: number) {
  const keyBase = section.sectionKey.replace(/-copy-[a-z0-9]+$/i, "");
  return {
    ...section,
    id: undefined,
    sectionKey: `${keyBase}-copy-${Date.now().toString(36)}`,
    title: `${section.title ?? "Bölüm"} kopyası`,
    sortOrder,
    publishStatus: "DRAFT"
  };
}

export function resequenceSections(sections: AdminMarketingPageSection[]) {
  return sections.map((section, index) => ({
    ...section,
    sortOrder: (index + 1) * 10
  }));
}

function normalizeSlide(raw: unknown, fallback: HomeShowcaseSlide): HomeShowcaseSlide | null {
  if (!isRecord(raw)) {
    return fallback;
  }

  return {
    id: asNonEmptyString(raw.id, fallback.id),
    label: asNonEmptyString(raw.label, fallback.label),
    title: asNonEmptyString(raw.title, fallback.title),
    description: asNonEmptyString(raw.description, fallback.description),
    tone: raw.tone === "amber" || raw.tone === "teal" || raw.tone === "blue" ? raw.tone : fallback.tone,
    mediaType: raw.mediaType === "VIDEO" ? "VIDEO" : "IMAGE",
    mediaUrl: asString(raw.mediaUrl, fallback.mediaUrl),
    mobileMediaUrl: asString(raw.mobileMediaUrl, fallback.mobileMediaUrl ?? ""),
    mediaPosterUrl: asString(raw.mediaPosterUrl, fallback.mediaPosterUrl ?? ""),
    mediaAlt: asNonEmptyString(raw.mediaAlt, fallback.mediaAlt),
    primaryCtaLabel: asString(raw.primaryCtaLabel, fallback.primaryCtaLabel ?? ""),
    primaryCtaHref: asString(raw.primaryCtaHref, fallback.primaryCtaHref ?? ""),
    secondaryCtaLabel: asString(raw.secondaryCtaLabel, fallback.secondaryCtaLabel ?? ""),
    secondaryCtaHref: asString(raw.secondaryCtaHref, fallback.secondaryCtaHref ?? ""),
    objectFit: raw.objectFit === "contain" ? "contain" : "cover",
    focalPoint: asString(raw.focalPoint, fallback.focalPoint ?? "center"),
    isActive: typeof raw.isActive === "boolean" ? raw.isActive : fallback.isActive ?? true
  };
}

function normalizeSliderSettings(raw: unknown): SliderSettings {
  if (!isRecord(raw)) {
    return defaultSliderSettings;
  }

  const intervalMs = typeof raw.intervalMs === "number" ? raw.intervalMs : defaultSliderSettings.intervalMs;

  return {
    autoplay: typeof raw.autoplay === "boolean" ? raw.autoplay : defaultSliderSettings.autoplay,
    intervalMs: Math.min(Math.max(intervalMs, 2500), 15000),
    transition: raw.transition === "slide" ? "slide" : "fade",
    pauseOnHover:
      typeof raw.pauseOnHover === "boolean" ? raw.pauseOnHover : defaultSliderSettings.pauseOnHover,
    showArrows: typeof raw.showArrows === "boolean" ? raw.showArrows : defaultSliderSettings.showArrows,
    showDots: typeof raw.showDots === "boolean" ? raw.showDots : defaultSliderSettings.showDots,
    keyboard: typeof raw.keyboard === "boolean" ? raw.keyboard : defaultSliderSettings.keyboard,
    swipe: typeof raw.swipe === "boolean" ? raw.swipe : defaultSliderSettings.swipe,
    initialSlideId: asNonEmptyString(raw.initialSlideId, defaultSliderSettings.initialSlideId)
  };
}

function asNonEmptyString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function asString(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
