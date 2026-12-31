import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCategoryTree,
  buildPackageCardPreviewProduct,
  canManageGlobalCatalog,
  getAvailableCommerceTabs,
  getCardContentWarnings,
  getCanonicalCategoryHref,
  getProductCategoryPath,
  getProductSaveBlockers,
  getPublishReadiness,
  getSubcategoriesForRoot,
  deriveVariantSku,
  isValidProductSlug,
  normalizeSlugInput,
  slugifyPackageName,
  normalizeCategoryForSave,
  normalizeProductForSave,
  shouldClearStaffSessionForCommerceError
} from "./commerce-catalog-ui";
import type { AdminCatalogCategory, AdminCatalogProduct } from "./commerce-client";

describe("commerce catalog admin UI helpers", () => {
  it("exposes catalog tabs only to super admin while preserving order access", () => {
    assert.deepEqual(
      getAvailableCommerceTabs({ roleKeys: ["super-admin"], permissionKeys: [] }),
      ["categories", "products", "orders"]
    );

    assert.equal(
      canManageGlobalCatalog({
        roleKeys: ["branch-admin"],
        permissionKeys: ["products.manage", "pricing.manage", "coupons.manage", "orders.read"]
      }),
      false
    );
    assert.deepEqual(
      getAvailableCommerceTabs({
        roleKeys: ["branch-admin"],
        permissionKeys: ["products.manage", "pricing.manage", "orders.read"]
      }),
      ["orders"]
    );
    assert.deepEqual(
      getAvailableCommerceTabs({ roleKeys: ["instructor"], permissionKeys: [] }),
      []
    );
  });

  it("keeps controlled 403 responses from clearing a staff session", () => {
    assert.equal(shouldClearStaffSessionForCommerceError({ status: 403 }), false);
    assert.equal(shouldClearStaffSessionForCommerceError({ status: 401 }), true);
  });

  it("builds the two-level public catalog hierarchy from dynamic categories", () => {
    const tree = buildCategoryTree(sampleCategories, sampleProducts);

    assert.deepEqual(
      tree.map((entry) => entry.category.name),
      [
        "Online Koçluk",
        "Yüz Yüze Koçluk",
        "Yazılı Kampı (Hazırlık)",
        "Özel Ders",
        "Deneme Kulübü",
        "Tekrar Kampı"
      ]
    );
    assert.deepEqual(
      tree[0].subcategories.map((entry) => entry.name),
      ["YKS", "LGS", "9. ve 10. Sınıflar", "11. Sınıf", "KPSS"]
    );
    assert.deepEqual(
      tree.find((entry) => entry.category.slug === "deneme-kulubu")?.subcategories.map((entry) => entry.name),
      ["Basılı Kargo", "Gerçek Mekan"]
    );
    assert.equal(tree[0].directProductCount, 1);
    assert.equal(tree[0].childProductCount, 1);
    assert.equal(tree[0].totalProductCount, 2);
  });

  it("filters subcategories by selected root and active state", () => {
    assert.deepEqual(
      getSubcategoriesForRoot(sampleCategories, "ozel-ders").map((entry) => entry.name),
      ["Online"]
    );
    assert.deepEqual(
      getSubcategoriesForRoot(sampleCategories, "ozel-ders", true).map((entry) => entry.name),
      ["Online", "Yüz Yüze"]
    );
  });

  it("surfaces root-assigned packages as repair-needed records", () => {
    const rootAssigned = sampleProducts.find((product) => product.slug === "legacy-root-package");
    assert.ok(rootAssigned);

    const path = getProductCategoryPath(rootAssigned, sampleCategories);

    assert.equal(path.label, "Online Koçluk → Alt kategori ataması eksik");
    assert.equal(path.hasMissingSubcategory, true);
  });

  it("derives canonical public links without exposing raw query-string work", () => {
    const child = category({
      slug: "online-kocluk--lgs",
      name: "LGS",
      parentSlug: "online-kocluk",
      ctaHref: null
    });

    assert.equal(getCanonicalCategoryHref(child), "/paketlerimiz?kategori=online-kocluk&alt=lgs");
    assert.equal(
      normalizeCategoryForSave(child).ctaHref,
      "/paketlerimiz?kategori=online-kocluk&alt=lgs"
    );
  });

  it("strips category response-only fields from save payloads", () => {
    const payload = normalizeCategoryForSave({
      ...category({
        slug: "online-kocluk",
        name: "Online KoÃ§luk",
        ctaHref: null
      }),
      parentName: "YanlÄ±ÅŸ parent",
      childCategoryCount: 5,
      productCount: 8
    });

    assert.deepEqual(Object.keys(payload).sort(), [
      "ctaHref",
      "description",
      "id",
      "isActive",
      "name",
      "parentSlug",
      "seoDescription",
      "seoTitle",
      "slug",
      "sortOrder"
    ]);
    assert.equal("parentName" in payload, false);
    assert.equal("childCategoryCount" in payload, false);
    assert.equal("productCount" in payload, false);
  });

  it("strips product response-only fields from save payloads", () => {
    const responseProduct = productDraft({
      id: "prod_1",
      categorySlug: "online-kocluk",
      categoryName: "Online KoÃ§luk",
      rootCategorySlug: "online-kocluk",
      rootCategoryName: "Online KoÃ§luk",
      categoryIsRoot: true,
      categoryIsActive: true,
      rootCategoryIsActive: true,
      variants: [
        {
          ...variant({
            id: "variant_1",
            title: " AylÄ±k ",
            sku: " YKS-AYLIK ",
            billingLabel: " â‚º1.200 ",
            compareAtPrice: " 1500 ",
            isDefault: true,
            sortOrder: 20
          }),
          derivedLabel: "response-only"
        } as AdminCatalogProduct["variants"][number]
      ],
      detailAudienceHeading: " Audience heading ",
      detailAudienceBody: " Audience body ",
      detailBenefitsHeading: " Benefits heading ",
      detailBenefitsDescription: " Benefits description ",
      detailBackCtaLabel: " Back ",
      detailPurchaseCtaLabel: " Purchase ",
      features: [
        {
          id: "feature_1",
          title: " HaftalÄ±k takip ",
          description: " Plan ",
          iconKey: " coach ",
          sortOrder: 30,
          derivedPreviewLabel: "response-only"
        } as AdminCatalogProduct["features"][number]
      ]
    });

    const payload = normalizeProductForSave(responseProduct, "DRAFT");

    assert.equal("categoryName" in payload, false);
    assert.equal("rootCategorySlug" in payload, false);
    assert.equal("rootCategoryName" in payload, false);
    assert.equal("categoryIsRoot" in payload, false);
    assert.equal("categoryIsActive" in payload, false);
    assert.equal("rootCategoryIsActive" in payload, false);
    assert.equal("derivedLabel" in payload.variants[0], false);
    assert.equal("derivedPreviewLabel" in payload.features[0], false);
    assert.equal(payload.publishStatus, "DRAFT");
    assert.equal(payload.categorySlug, "online-kocluk");
    assert.equal(payload.variants[0].title, "AylÄ±k");
    assert.equal(payload.variants[0].sku, "YKS-AYLIK");
    assert.equal(payload.variants[0].sortOrder, 20);
    assert.equal(payload.features[0].title, "HaftalÄ±k takip");
    assert.equal(payload.features[0].sortOrder, 30);
    assert.equal(payload.detailAudienceHeading, "Audience heading");
    assert.equal(payload.detailAudienceBody, "Audience body");
    assert.equal(payload.detailBenefitsHeading, "Benefits heading");
    assert.equal(payload.detailBenefitsDescription, "Benefits description");
    assert.equal(payload.detailBackCtaLabel, "Back");
    assert.equal(payload.detailPurchaseCtaLabel, "Purchase");
  });

  it("creates a PackageCard-compatible preview model with readiness and warnings", () => {
    const product = productDraft({
      categorySlug: "online-kocluk--yks",
      shortDescription: "Kısa ve net açıklama",
      variants: [
        variant({
          title: "Standart",
          sku: "YKS-STD",
          price: "1200",
          compareAtPrice: "1500",
          billingLabel: "₺1.200",
          hasInstallments: true,
          installmentCount: 6,
          isDefault: true
        })
      ],
      features: [
        { title: "Haftalık koç görüşmesi", description: "Plan ve takip", iconKey: "coach", sortOrder: 10 }
      ]
    });

    const preview = buildPackageCardPreviewProduct(product);
    const readiness = getPublishReadiness(product, sampleCategories);

    assert.equal(preview.title, product.name);
    assert.equal(preview.price, "₺1.200");
    assert.equal(preview.compareAtPrice, "1500 TRY");
    assert.equal(preview.installmentLabel, "6 Aya Varan Taksit");
    assert.deepEqual(preview.features, ["Haftalık koç görüşmesi"]);
    assert.equal(readiness.every((item) => item.ready), true);
  });

  it("warns when card content can degrade the public package card layout", () => {
    const warnings = getCardContentWarnings(
      productDraft({
        name: "Çok uzun paket başlığı ".repeat(5),
        shortDescription: "Kısa açıklama ".repeat(20),
        features: Array.from({ length: 9 }, (_, index) => ({
          title: index === 0 ? "Çok uzun özellik ".repeat(10) : `Özellik ${index}`,
          description: null,
          iconKey: null,
          sortOrder: index
        }))
      })
    );

    assert.ok(warnings.includes("Paket başlığı kart görünümü için uzun olabilir."));
    assert.ok(warnings.includes("Kısa açıklama kart yüksekliğini artırabilir."));
    assert.ok(warnings.includes("Çok sayıda özellik kartlar arasında yükseklik farkı oluşturabilir."));
    assert.ok(warnings.includes("Uzun özellik metni kart görünümünde satır sayısını artırabilir."));
  });
});

const sampleCategories: AdminCatalogCategory[] = [
  category({ slug: "online-kocluk", name: "Online Koçluk", sortOrder: 10 }),
  category({ slug: "yuz-yuze-kocluk", name: "Yüz Yüze Koçluk", sortOrder: 20 }),
  category({ slug: "yazili-kampi", name: "Yazılı Kampı (Hazırlık)", sortOrder: 30 }),
  category({ slug: "ozel-ders", name: "Özel Ders", sortOrder: 40 }),
  category({ slug: "deneme-kulubu", name: "Deneme Kulübü", sortOrder: 50 }),
  category({ slug: "tekrar-kampi", name: "Tekrar Kampı", sortOrder: 60 }),
  category({ slug: "online-kocluk--yks", name: "YKS", parentSlug: "online-kocluk", sortOrder: 10 }),
  category({ slug: "online-kocluk--lgs", name: "LGS", parentSlug: "online-kocluk", sortOrder: 20 }),
  category({ slug: "online-kocluk--9-10-sinif", name: "9. ve 10. Sınıflar", parentSlug: "online-kocluk", sortOrder: 30 }),
  category({ slug: "online-kocluk--11-sinif", name: "11. Sınıf", parentSlug: "online-kocluk", sortOrder: 40 }),
  category({ slug: "online-kocluk--kpss", name: "KPSS", parentSlug: "online-kocluk", sortOrder: 50 }),
  category({ slug: "deneme-kulubu--basili-kargo", name: "Basılı Kargo", parentSlug: "deneme-kulubu", sortOrder: 10 }),
  category({ slug: "deneme-kulubu--gercek-mekan", name: "Gerçek Mekan", parentSlug: "deneme-kulubu", sortOrder: 20 }),
  category({ slug: "ozel-ders--online", name: "Online", parentSlug: "ozel-ders", sortOrder: 10 }),
  category({ slug: "ozel-ders--yuz-yuze", name: "Yüz Yüze", parentSlug: "ozel-ders", sortOrder: 20, isActive: false })
];

const sampleProducts: AdminCatalogProduct[] = [
  productDraft({ slug: "published-yks", name: "YKS Paketi", categorySlug: "online-kocluk--yks" }),
  productDraft({ slug: "legacy-root-package", name: "Eski Root Paket", categorySlug: "online-kocluk" })
];

function category(input: Partial<AdminCatalogCategory>): AdminCatalogCategory {
  return {
    id: input.id ?? `cat_${input.slug}`,
    slug: input.slug ?? "category",
    name: input.name ?? "Kategori",
    parentSlug: input.parentSlug ?? null,
    description: input.description ?? null,
    seoTitle: input.seoTitle ?? null,
    seoDescription: input.seoDescription ?? null,
    ctaHref: input.ctaHref ?? null,
    sortOrder: input.sortOrder ?? 10,
    isActive: input.isActive ?? true
  };
}

function productDraft(input: Partial<AdminCatalogProduct>): AdminCatalogProduct {
  return {
    id: input.id ?? `prod_${input.slug ?? "package"}`,
    slug: input.slug ?? "package",
    name: input.name ?? "YKS Koçluk Paketi",
    categorySlug: input.categorySlug ?? "online-kocluk--yks",
    shortDescription: input.shortDescription ?? "Kısa açıklama",
    description: input.description ?? null,
    type: input.type ?? "COACHING",
    provider: input.provider ?? "LOCAL",
    publishStatus: input.publishStatus ?? "DRAFT",
    publishAt: input.publishAt ?? null,
    isFeatured: input.isFeatured ?? false,
    sortOrder: input.sortOrder ?? 10,
    accentColor: input.accentColor ?? "blue",
    seoTitle: input.seoTitle ?? null,
    seoDescription: input.seoDescription ?? null,
    coverImageUrl: input.coverImageUrl ?? null,
    introVideoSourceType: input.introVideoSourceType ?? null,
    introVideoUrl: input.introVideoUrl ?? null,
    introVideoPosterUrl: input.introVideoPosterUrl ?? null,
    introVideoTitle: input.introVideoTitle ?? null,
    detailAudienceHeading: input.detailAudienceHeading ?? null,
    detailAudienceBody: input.detailAudienceBody ?? null,
    detailBenefitsHeading: input.detailBenefitsHeading ?? null,
    detailBenefitsDescription: input.detailBenefitsDescription ?? null,
    detailBackCtaLabel: input.detailBackCtaLabel ?? null,
    detailPurchaseCtaLabel: input.detailPurchaseCtaLabel ?? null,
    variants: input.variants ?? [variant({ isDefault: true })],
    features: input.features ?? [{ title: "Özellik", description: null, iconKey: null, sortOrder: 10 }]
  };
}

function variant(input: Partial<AdminCatalogProduct["variants"][number]>): AdminCatalogProduct["variants"][number] {
  return {
    id: input.id ?? "variant_1",
    title: input.title ?? "Standart",
    sku: input.sku ?? "SKU-1",
    billingLabel: input.billingLabel ?? null,
    price: input.price ?? "1000",
    compareAtPrice: input.compareAtPrice ?? null,
    currency: input.currency ?? "TRY",
    isDefault: input.isDefault ?? false,
    isActive: input.isActive ?? true,
    hasInstallments: input.hasInstallments ?? false,
    installmentCount: input.installmentCount ?? null,
    sortOrder: input.sortOrder ?? 10,
    externalProductId: input.externalProductId ?? null,
    externalVariantId: input.externalVariantId ?? null
  };
}

/**
 * The API throws on the first validation failure, so before these helpers the
 * only way to learn what a package needed was to be rejected once per missing
 * field — with the message rendered far above the button that was pressed.
 */
describe("package save blockers", () => {
  // Mirrors SLUG_PATTERN in apps/api/src/admin-commerce/admin-commerce.service.ts.
  const apiSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:--[a-z0-9]+(?:-[a-z0-9]+)*)?$/;

  it("turns a Turkish package name into a slug the API accepts", () => {
    const slug = slugifyPackageName("YKS Aylık Koçluk Paketi");

    assert.equal(slug, "yks-aylik-kocluk-paketi");
    assert.match(slug, apiSlugPattern);
  });

  it("transliterates every Turkish letter rather than dropping it", () => {
    assert.equal(slugifyPackageName("Şubat Çalışma Günlüğü ve İngilizce"), "subat-calisma-gunlugu-ve-ingilizce");
    assert.match(slugifyPackageName("Şubat Çalışma Günlüğü ve İngilizce"), apiSlugPattern);
  });

  it("collapses punctuation and spacing instead of producing an invalid slug", () => {
    assert.equal(slugifyPackageName("  LGS — 2026 / Tam Paket!!  "), "lgs-2026-tam-paket");
    assert.match(slugifyPackageName("  LGS — 2026 / Tam Paket!!  "), apiSlugPattern);
    assert.equal(isValidProductSlug("Yks Kocluk"), false);
    assert.equal(isValidProductSlug("yks-kocluk"), true);
  });

  it("lets a hyphen survive being typed", () => {
    // The full slugify strips trailing hyphens, so using it on every keystroke
    // made "-" impossible to enter: yks- became yks, and the next letter
    // produced yksa.
    assert.equal(normalizeSlugInput("yks-"), "yks-");
    assert.equal(normalizeSlugInput("yks-aylik"), "yks-aylik");
    assert.equal(normalizeSlugInput("YKS Aylık"), "yks-aylik");
    assert.equal(normalizeSlugInput("yks!"), "yks-");
  });

  it("tidies a half-typed address when the package is saved", () => {
    assert.equal(slugifyPackageName("yks--"), "yks");
    assert.equal(slugifyPackageName("-yks-aylik-"), "yks-aylik");
  });

  it("derives a stock code from the package address", () => {
    assert.equal(deriveVariantSku("yks-aylik-kocluk", 0), "YKS-AYLIK-KOCLUK-1");
    assert.equal(deriveVariantSku("yks-aylik-kocluk", 2), "YKS-AYLIK-KOCLUK-3");
    assert.equal(deriveVariantSku("", 0), "");
  });

  it("requires a category, which the API does not check but the catalogue needs", () => {
    // The fixture coalesces with ??, so "" is how absence is expressed here.
    const blockers = getProductSaveBlockers(productDraft({ categorySlug: "" }));

    assert.deepEqual(blockers.map((blocker) => blocker.fieldId), ["productSubcategory"]);
  });

  it("passes a package that is ready to save", () => {
    assert.deepEqual(getProductSaveBlockers(productDraft({})), []);
  });

  it("reports every missing field at once rather than one per rejected save", () => {
    const blockers = getProductSaveBlockers(
      productDraft({
        name: "",
        slug: "",
        categorySlug: "",
        variants: [variant({ title: "", sku: "", price: "" })]
      })
    );

    assert.deepEqual(
      blockers.map((blocker) => blocker.fieldId),
      ["productName", "productSubcategory", "productSlug", "variantTitle-0", "variantSku-0", "variantPrice-0"]
    );
  });

  it("points at the option that is incomplete when there are several", () => {
    const blockers = getProductSaveBlockers(
      productDraft({
        variants: [variant({}), variant({ id: "variant_2", title: "", price: "" })]
      })
    );

    assert.deepEqual(
      blockers.map((blocker) => blocker.fieldId),
      ["variantTitle-1", "variantPrice-1"]
    );
    assert.match(blockers[0].message, /2\. seçenek/);
  });

  it("accepts a comma decimal, which Turkish keyboards produce", () => {
    assert.deepEqual(getProductSaveBlockers(productDraft({ variants: [variant({ price: "1499,90" })] })), []);
  });

  it("names the field in a sentence that reads on its own under that field", () => {
    // The message is shown twice: in the summary beside the button and under
    // the field itself, so it cannot start mid-sentence.
    const [blocker] = getProductSaveBlockers(productDraft({ variants: [variant({ title: "" })] }));

    assert.equal(blocker.message, "Seçenek başlığı girilmelidir.");
  });

  it("carries a schedule only on a package that stays closed", () => {
    const when = "2027-06-01T07:00:00.000Z";

    assert.equal(normalizeProductForSave(productDraft({}), "DRAFT", when).publishAt, when);
    // Publishing now and publishing later are mutually exclusive, and an
    // archived package must not wake up on a timer.
    assert.equal(normalizeProductForSave(productDraft({}), "PUBLISHED", when).publishAt, null);
    assert.equal(normalizeProductForSave(productDraft({}), "ARCHIVED", when).publishAt, null);
  });

  it("keeps an existing schedule when none is supplied, and clears it on request", () => {
    const scheduled = productDraft({ publishAt: "2027-06-01T07:00:00.000Z" });

    assert.equal(normalizeProductForSave(scheduled, "DRAFT").publishAt, "2027-06-01T07:00:00.000Z");
    assert.equal(normalizeProductForSave(scheduled, "DRAFT", null).publishAt, null);
  });

  it("refuses a package with no options at all", () => {
    const blockers = getProductSaveBlockers(productDraft({ variants: [] }));

    assert.deepEqual(blockers.map((blocker) => blocker.fieldId), ["productVariants"]);
  });
});
