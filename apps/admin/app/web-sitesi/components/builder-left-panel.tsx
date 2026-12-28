"use client";

import { useState } from "react";
import type { AdminMarketingPage } from "../../../lib/auth-client";
import type { BuilderActions, LeftPanelMode, WebsiteArea, WebsiteSelection } from "../lib/builder-types";
import {
  getPageContentSource,
  getSectionDefinition,
  pageLabel,
  readableSectionLabel
} from "../lib/section-registry";

export function BuilderLeftPanel({
  areas,
  pages,
  selection,
  actions
}: {
  areas: Array<{ key: WebsiteArea; label: string; description: string }>;
  pages: AdminMarketingPage[];
  selection: WebsiteSelection;
  actions: BuilderActions;
}) {
  const [search, setSearch] = useState("");
  const currentPage = pages.find((page) => page.key === selection.selectedPageKey) ?? pages[0] ?? null;

  return (
    <aside className="admin-website-builder__left" aria-label="Sayfa ve bileşen gezgini">
      <div className="admin-builder-panel-tabs" role="tablist" aria-label="Sol panel modu">
        {(["sayfalar", "bolumler"] as LeftPanelMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            role="tab"
            aria-selected={selection.leftPanelMode === mode}
            data-active={selection.leftPanelMode === mode}
            onClick={() => actions.dispatchSelection({ type: "set-left-panel-mode", mode })}
          >
            {mode === "sayfalar" ? "Sayfalar" : "Bölümler"}
          </button>
        ))}
      </div>

      <label className="admin-builder-search">
        <span>Ara</span>
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Sayfa veya bölüm ara" />
      </label>

      {selection.leftPanelMode === "sayfalar" ? (
        <PageTree areas={areas} pages={pages} selection={selection} actions={actions} search={search} />
      ) : null}
      {selection.leftPanelMode === "bolumler" ? (
        <SectionTree currentPage={currentPage} selection={selection} actions={actions} search={search} />
      ) : null}
    </aside>
  );
}

function PageTree({
  areas,
  pages,
  selection,
  actions,
  search
}: {
  areas: Array<{ key: WebsiteArea; label: string; description: string }>;
  pages: AdminMarketingPage[];
  selection: WebsiteSelection;
  actions: BuilderActions;
  search: string;
}) {
  const visiblePages = pages.filter((page) => matches(search, pageLabel(page), page.slug, page.title));

  return (
    <div className="admin-builder-tree" role="tree" aria-label="Sayfa ağacı">
      <div className="admin-builder-tree__group">
        <h2>Global</h2>
        {areas
          .filter((area) => ["genel", "marka", "tipografi", "header", "footer", "ana-sayfa-slideri", "ucretsiz-materyaller", "akademik-kadro", "basari-hikayeleri", "gecmis"].includes(area.key))
          .map((area) => (
            <button
              key={area.key}
              type="button"
              role="treeitem"
              aria-selected={selection.selectedArea === area.key}
              className="admin-website-builder__area"
              data-active={selection.selectedArea === area.key}
              onClick={() => actions.dispatchSelection({ type: "select-area", area: area.key })}
            >
              <strong>{area.label}</strong>
              <span>{area.description}</span>
            </button>
          ))}
      </div>

      <div className="admin-builder-tree__group">
        <h2>Sayfalar</h2>
        {visiblePages.length === 0 ? (
          <p className="admin-builder-tree__empty">
            {search
              ? "Aramanızla eşleşen sayfa yok."
              : "Sayfa kaydı bulunamadı. Veritabanı henüz seed edilmemiş olabilir."}
          </p>
        ) : null}
        {visiblePages.map((page) => {
          const source = getPageContentSource(page.key);
          const href = `/${page.slug === "home" ? "" : page.slug}`;

          // A page the site does not read its sections from is not an editing
          // target; it is a pointer to wherever its content really lives.
          if (!source.editableHere) {
            return (
              <button
                key={page.key}
                type="button"
                role="treeitem"
                aria-selected={false}
                className="admin-website-builder__area admin-website-builder__area--elsewhere"
                disabled={!source.managedByArea}
                onClick={() => {
                  if (source.managedByArea) {
                    actions.dispatchSelection({ type: "select-area", area: source.managedByArea });
                  }
                }}
              >
                <strong>{pageLabel(page)}</strong>
                <span>{href}</span>
                <small>{source.managedByArea ? `${source.note} Açmak için tıklayın →` : source.note}</small>
              </button>
            );
          }

          return (
            <button
              key={page.key}
              type="button"
              role="treeitem"
              aria-selected={selection.selectedPageKey === page.key && selection.selectedArea === "sayfalar"}
              className="admin-website-builder__area"
              data-active={selection.selectedPageKey === page.key && selection.selectedArea === "sayfalar"}
              onClick={() => {
                actions.dispatchSelection({ type: "select-area", area: "sayfalar" });
                actions.dispatchSelection({ type: "select-page", pageKey: page.key });
              }}
            >
              <strong>{pageLabel(page)}</strong>
              <span>
                {href} · {page.publishStatus === "PUBLISHED" ? "Sitede yayında" : "Yayınlanmamış değişiklikler var"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SectionTree({
  currentPage,
  selection,
  actions,
  search
}: {
  currentPage: AdminMarketingPage | null;
  selection: WebsiteSelection;
  actions: BuilderActions;
  search: string;
}) {
  if (!currentPage) {
    return <div className="admin-empty-state">Düzenlenecek sayfa bulunamadı.</div>;
  }

  const sections = currentPage.sections.filter((section) =>
    matches(search, readableSectionLabel(section), section.sectionKey, section.variantKey ?? "")
  );

  return (
    <div className="admin-builder-section-list" role="tree" aria-label={`${pageLabel(currentPage)} bölümleri`}>
      {sections.map((section, index) => {
        const definition = getSectionDefinition(section);
        return (
          <article
            key={section.sectionKey}
            className="admin-builder-section-node"
            data-active={selection.selectedSectionKey === section.sectionKey}
          >
            <button
              type="button"
              role="treeitem"
              aria-selected={selection.selectedSectionKey === section.sectionKey}
              onClick={() => {
                actions.dispatchSelection({
                  type: "select-area",
                  area: selection.selectedArea === "ana-sayfa-slideri" ? "ana-sayfa-slideri" : "sayfalar"
                });
                actions.dispatchSelection({ type: "select-section", sectionKey: section.sectionKey });
              }}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{readableSectionLabel(section)}</strong>
              <small>{definition.behavior === "locked" ? "Kilitli" : section.isActive === false ? "Gizli" : "Aktif"}</small>
            </button>
            <div className="admin-builder-section-node__actions">
              <button type="button" aria-label="Yukarı taşı" onClick={() => actions.moveSectionTo(section.sectionKey, -1)}>↑</button>
              <button type="button" aria-label="Aşağı taşı" onClick={() => actions.moveSectionTo(section.sectionKey, 1)}>↓</button>
              <button type="button" aria-label={section.isActive === false ? "Göster" : "Gizle"} onClick={() => actions.toggleSection(section.sectionKey)}>
                {section.isActive === false ? "Göster" : "Gizle"}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function matches(search: string, ...values: Array<string | null | undefined>) {
  const query = search.trim().toLocaleLowerCase("tr-TR");
  if (!query) {
    return true;
  }

  return values.some((value) => value?.toLocaleLowerCase("tr-TR").includes(query));
}
