"use client";

import { resolveSiteUrl } from "../../../lib/site-url";
import { useClientValue } from "../../../lib/use-client-value";
import type { AdminMarketingPage } from "../../../lib/auth-client";
import type { BuilderActions, BuilderStatus, ResponsiveMode, WebsiteArea, WebsiteSelection } from "../lib/builder-types";
import { pageLabel, readableSectionLabel } from "../lib/section-registry";

/**
 * One sentence, in the words the question is actually asked in: "is what I
 * typed on the website yet?"
 *
 * The toolbar used to answer it three times at once — a save clock, a
 * three-state badge and a stale-draft warning — in vocabulary ("taslak",
 * "yayındaki içerikle aynı") that assumes the reader knows drafts exist.
 */
function publishStateLabel(status: BuilderStatus) {
  if (status.saving) {
    return "Kaydediliyor...";
  }
  if (status.isDirty) {
    // Autosave refuses half-loaded areas and invalid sliders, and says why in
    // the error banner. Claiming "saving..." underneath that would be the kind
    // of quiet lie this panel is being cleaned of.
    return status.error ? "Kaydedilemedi — yukarıdaki uyarıya bakın" : "Değişiklikler kaydediliyor...";
  }
  if (status.hasDraft) {
    return "Kaydedildi — sitede henüz yayında değil";
  }
  return "Her şey sitede yayında";
}

function publishStateTone(status: BuilderStatus) {
  if (status.isDirty && status.error) {
    return "red";
  }
  if (status.isDirty || status.saving) {
    return "amber";
  }
  return status.hasDraft ? "blue" : "teal";
}

export function BuilderToolbar({
  pages,
  selection,
  status,
  selectedAreaLabel,
  canManage,
  canPublish,
  canUndo,
  canRedo,
  onOpenPreview,
  actions
}: {
  pages: AdminMarketingPage[];
  selection: WebsiteSelection;
  status: BuilderStatus;
  selectedAreaLabel: string;
  canManage: boolean;
  canPublish: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onOpenPreview: () => void;
  actions: BuilderActions;
}) {
  // window is unavailable during server rendering, so the live-site URL is
  // read as a client-only value rather than assigned from an effect.
  const siteUrl = useClientValue(resolveSiteUrl, null);

  const currentPage =
    selection.selectedArea === "ana-sayfa-slideri"
      ? pages.find((page) => page.key === "home") ?? null
      : pages.find((page) => page.key === selection.selectedPageKey) ?? pages[0] ?? null;
  const materialsBlocked =
    selection.selectedArea === "ucretsiz-materyaller" && (!status.materialsLoaded || status.areaLoading);
  const showPageSelector = selection.selectedArea === "sayfalar" && pages.length > 0;
  // Something is waiting to go out when the editor is still writing the draft
  // or a saved draft has not been published yet.
  const hasChangesToPublish = status.isDirty || status.hasDraft;
  // The crumb used to print the raw section key, so editors were told they
  // were working on "showcase-hero".
  const selectedSection = currentPage?.sections.find(
    (section) => section.sectionKey === selection.selectedSectionKey
  );
  const selectedSectionLabel = selectedSection ? readableSectionLabel(selectedSection) : "Bölüm seç";

  return (
    <div className="admin-builder-toolbar" role="toolbar" aria-label="Web sitesi düzenleme araçları">
      <div className="admin-builder-toolbar__left">
        {showPageSelector ? (
          <label className="admin-builder-toolbar__page">
            <span>Sayfa</span>
            <select
              value={currentPage?.key ?? ""}
              onChange={(event) => {
                actions.dispatchSelection({ type: "select-area", area: "sayfalar" });
                actions.dispatchSelection({ type: "select-page", pageKey: event.target.value });
              }}
            >
              {pages.map((page) => (
                <option key={page.key} value={page.key}>
                  {pageLabel(page)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <div className="admin-builder-toolbar__page" aria-label="Seçili sayfa">
            <span>Sayfa</span>
            <strong>{selection.selectedArea === "ana-sayfa-slideri" ? "Ana Sayfa" : selectedAreaLabel}</strong>
          </div>
        )}
        <div className="admin-builder-toolbar__crumb">
          <strong>{selectedAreaLabel}</strong>
          <span>{currentPage ? `${pageLabel(currentPage)} / ${selectedSectionLabel}` : "Alan seç"}</span>
        </div>
        <span
          className="admin-builder-badge"
          data-tone={publishStateTone(status)}
          title={status.lastSavedAt ? `Son kayıt ${status.lastSavedAt}` : undefined}
        >
          {publishStateLabel(status)}
        </span>
        {status.draftIsStale ? (
          <span className="admin-builder-badge" data-tone="amber" role="status">
            Dikkat: siz düzenlerken başka biri yayına yeni bir sürüm çıkardı. Yayınlarsanız onun değişiklikleri silinir.
          </span>
        ) : null}
      </div>

      <div className="admin-builder-toolbar__center">
        <button type="button" className="admin-icon-button" disabled={!canUndo} onClick={actions.undo} aria-label="Geri al">
          ↶
        </button>
        <button type="button" className="admin-icon-button" disabled={!canRedo} onClick={actions.redo} aria-label="İleri al">
          ↷
        </button>
        <div className="admin-builder-segment" role="tablist" aria-label="Önizleme genişliği">
          {(["desktop", "tablet", "mobile"] as ResponsiveMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-selected={selection.responsiveMode === mode}
              data-active={selection.responsiveMode === mode}
              onClick={() => actions.dispatchSelection({ type: "set-responsive-mode", mode })}
            >
              {mode === "desktop" ? "Desktop" : mode === "tablet" ? "Tablet" : "Mobil"}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-builder-toolbar__right">
        {/* Top-right, in a bar that stays put: the preview is one click away
            from anywhere in a long form. */}
        <button className="admin-button--ghost" type="button" onClick={onOpenPreview}>
          Canlı Görünüm
        </button>
        {/*
          Drafts autosave, so there is no save button to press. The single
          deliberate action left is putting the work on the website, and it is
          disabled while there is nothing waiting to go out.
        */}
        <button
          className="admin-button"
          type="button"
          disabled={status.saving || !canPublish || materialsBlocked || !hasChangesToPublish}
          title={`${selectedAreaLabel} alanındaki değişiklikler yayınlanır`}
          onClick={() => void actions.saveCurrent("publish")}
        >
          {status.saving ? "Yayınlanıyor..." : "Değişiklikleri Yayınla"}
        </button>
        <button className="admin-button--ghost" type="button" onClick={() => void actions.requestPreviewToken()}>
          Önizle
        </button>
        {status.hasDraft ? (
          <button
            className="admin-button--ghost"
            type="button"
            disabled={status.saving || !canManage}
            onClick={() => void actions.discardDraft()}
            title="Yayınlanmamış değişiklikleri at ve sitedeki haline geri dön"
          >
            Yayındaki Hâline Dön
          </button>
        ) : null}
        <button
          className="admin-button--ghost"
          type="button"
          onClick={() => actions.dispatchSelection({ type: "select-area", area: "gecmis" as WebsiteArea })}
        >
          Geçmiş
        </button>
        <a
          className="admin-button--ghost"
          href={siteUrl ?? "#"}
          target="_blank"
          rel="noreferrer"
          aria-disabled={siteUrl ? undefined : true}
          title={siteUrl ?? "Public site adresi çözümlenemedi"}
        >
          Canlı Sayfa
        </a>
      </div>
    </div>
  );
}
