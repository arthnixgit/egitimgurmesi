"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import type {
  AdminFreeMaterialCategory,
  AdminFreeMaterialItem,
  AdminMarketingPage,
  AdminMarketingPageSection,
  AdminStaffProfilesDocument,
  AdminSuccessStoriesDocument
} from "../../../lib/auth-client";
import type {
  BuilderActions,
  BuilderStatus,
  WebsiteArea,
  WebsiteBuilderData,
  WebsiteSelection
} from "../lib/builder-types";
import { BuilderCanvas } from "./builder-canvas";
import { BuilderInspector } from "./builder-inspector";
import { BuilderLeftPanel } from "./builder-left-panel";
import { FreeMaterialEditor } from "./free-material-editor";
import { BuilderToolbar } from "./builder-toolbar";

export function WebsiteBuilderShell({
  areas,
  data,
  selection,
  status,
  canManage,
  canPublish,
  canUndo,
  canRedo,
  isBranchAdmin,
  currentPage,
  currentSection,
  currentMaterialCategory,
  currentMaterialItem,
  setStaffProfiles,
  setSuccessStories,
  actions
}: {
  areas: Array<{ key: WebsiteArea; label: string; description: string }>;
  data: WebsiteBuilderData;
  selection: WebsiteSelection;
  status: BuilderStatus;
  canManage: boolean;
  canPublish: boolean;
  canUndo: boolean;
  canRedo: boolean;
  isBranchAdmin: boolean;
  currentPage: AdminMarketingPage | null;
  currentSection: AdminMarketingPageSection | null;
  currentMaterialCategory: AdminFreeMaterialCategory | null;
  currentMaterialItem: AdminFreeMaterialItem | null;
  setStaffProfiles: Dispatch<SetStateAction<AdminStaffProfilesDocument>>;
  setSuccessStories: Dispatch<SetStateAction<AdminSuccessStoriesDocument>>;
  actions: BuilderActions;
}) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const selectedAreaLabel =
    areas.find((area) => area.key === selection.selectedArea)?.label ?? "Web Sitesi Yönetimi";

  return (
    <main className="admin-page-shell admin-website-builder admin-website-builder--visual">
      {/*
        The page title and its description already sit in the sticky bar above.
        Repeating them here cost roughly 400px before the first control on a
        laptop — on a form where the preview and the fields are fighting for
        the same screen.
      */}
      {isBranchAdmin ? (
        <p className="admin-website-builder__global-warning" role="status">
          Bu alanda yapılan değişiklikler tüm genel web sitesini etkiler.
        </p>
      ) : null}

      <BuilderToolbar
        pages={data.pages}
        selection={selection}
        status={status}
        selectedAreaLabel={selectedAreaLabel}
        canManage={canManage}
        canPublish={canPublish}
        canUndo={canUndo}
        canRedo={canRedo}
        onOpenPreview={() => setPreviewOpen(true)}
        actions={actions}
      />

      {status.error ? <div className="admin-alert admin-alert--danger" role="alert">{status.error}</div> : null}
      {status.message ? <div className="admin-alert admin-alert--success" role="status">{status.message}</div> : null}

      {selection.selectedArea === "ucretsiz-materyaller" ? (
        <section className="admin-website-builder__materials-shell" data-mode={selection.responsiveMode}>
          <BuilderLeftPanel areas={areas} pages={data.pages} selection={selection} actions={actions} />
          <FreeMaterialEditor
            materials={data.materials}
            selectedCategory={currentMaterialCategory}
            selectedItem={currentMaterialItem}
            actions={actions}
          />
        </section>
      ) : (
        /*
         * Two panes, not three. The settings column was 376px wide at best and
         * dropped below the canvas on any ordinary laptop, which made the one
         * pane people actually type in the least usable thing on the page.
         * The editor takes the width now and the preview moved behind the
         * Canlı Görünüm button in the sticky toolbar.
         */
        <section className="admin-website-builder__layout" data-mode={selection.responsiveMode}>
          <BuilderLeftPanel areas={areas} pages={data.pages} selection={selection} actions={actions} />
          <BuilderInspector
            data={data}
            selection={selection}
            status={status}
            selectedAreaLabel={selectedAreaLabel}
            currentPage={currentPage}
            currentSection={currentSection}
            setStaffProfiles={setStaffProfiles}
            setSuccessStories={setSuccessStories}
            actions={actions}
          />
        </section>
      )}

      {previewOpen ? (
        <div
          className="admin-modal__backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setPreviewOpen(false);
            }
          }}
        >
          <div className="admin-modal admin-modal--preview" role="dialog" aria-modal="true" aria-label="Canlı görünüm">
            <div className="admin-modal__bar">
              <strong>Canlı görünüm — {selectedAreaLabel}</strong>
              <button className="admin-button--ghost" type="button" onClick={() => setPreviewOpen(false)}>
                Kapat
              </button>
            </div>
            <BuilderCanvas
              selectedArea={selection.selectedArea}
              selection={selection}
              settings={data.settings}
              navigation={data.navigation}
              currentPage={currentPage}
              currentSection={currentSection}
              materials={data.materials}
              currentMaterialCategory={currentMaterialCategory}
              currentMaterialItem={currentMaterialItem}
              staffProfiles={data.staffProfiles}
              successStories={data.successStories}
              areaLoading={status.areaLoading}
              previewUrl={status.previewUrl}
              previewLoading={status.previewLoading}
              actions={actions}
            />
          </div>
        </div>
      ) : null}
    </main>
  );
}
