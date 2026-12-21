"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fetchWorkspaceSymbolsPage } from "@/app/actions/symbols";
import type { FilterOption } from "@/components/checkbox-filter-list";
import { CollectionPickerButton } from "@/components/collection-picker";
import { Dialog } from "@/components/dialog";
import { PencilIcon } from "@/components/icons";
import { SymbolDetail } from "@/components/symbol-detail";
import {
  type FilterGroupOptions,
  SymbolFilterPanel,
} from "@/components/symbol-filter-panel";
import {
  SymbolFormDialog,
  type SymbolFormSymbol,
} from "@/components/symbol-form";
import { SymbolKindIcon } from "@/components/symbol-kind-icon";
import { SymbolList } from "@/components/symbol-list";
import { SymbolToolbar } from "@/components/symbol-toolbar";
import type { CollectionOption } from "@/lib/collections";
import { defaultSortDirection } from "@/lib/symbol-display";
import { symbolFilterGroups } from "@/lib/symbol-filter-config";
import {
  FILTER_UNASSIGNED,
  type SymbolFilterGroupId,
  type SymbolFilters,
  type SymbolSortOption,
} from "@/lib/symbol-filters";
import type {
  BrowserSymbol,
  SymbolFacets,
  SymbolFacetTotals,
  SymbolSearchPage,
} from "@/lib/symbol-search";
import { useSymbolFilters } from "@/lib/use-symbol-filters";
import { symbolKindLabels, symbolKinds } from "@/lib/validation/symbols";

type SymbolKind = (typeof symbolKinds)[number];
type SortOption = SymbolSortOption;

type SymbolDialog =
  | { mode: "view"; id: number }
  | { mode: "edit"; id: number; backToView: boolean }
  | null;

const sortLabels: Record<SortOption, string> = {
  updated: "По дате изменения",
  created: "По дате добавления",
  name: "По названию",
};

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "updated", label: sortLabels.updated },
  { value: "created", label: sortLabels.created },
  { value: "name", label: sortLabels.name },
];

const unassignedLabels = Object.fromEntries(
  symbolFilterGroups.map((group) => [group.id, group.unassignedLabel]),
) as Record<SymbolFilterGroupId, string>;

async function fetchPage(input: {
  slug: string;
  query: string;
  offset: number;
}) {
  try {
    return await fetchWorkspaceSymbolsPage(input);
  } catch {
    return { error: "Не удалось загрузить символы." };
  }
}

function resultLabel(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  const word =
    mod10 === 1 && mod100 !== 11
      ? "результат"
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? "результата"
        : "результатов";
  return `Показать ${count} ${word}`;
}

export function SymbolBrowser({
  workspaceId,
  workspaceSlug,
  canEdit,
  initialFilters,
  initialPage,
  collections,
  sections: availableSections,
  availableTags,
}: {
  workspaceId: number;
  workspaceSlug: string;
  canEdit: boolean;
  initialFilters: SymbolFilters;
  initialPage: SymbolSearchPage;
  collections: CollectionOption[];
  sections: { id: number; name: string; color: string | null }[];
  availableTags: { id: number; name: string }[];
}) {
  const {
    filters,
    setFilters,
    query: filtersKey,
    setGroup,
    resetFilters,
  } = useSymbolFilters(initialFilters);
  const [items, setItems] = useState<BrowserSymbol[]>(initialPage.items);
  const [collectionIdsBySymbol, setCollectionIdsBySymbol] = useState<
    Record<number, number[]>
  >(initialPage.collectionIdsBySymbol);
  const [total, setTotal] = useState(initialPage.total);
  const [facets, setFacets] = useState<SymbolFacets>(initialPage.facets);
  const [facetTotals, setFacetTotals] = useState<SymbolFacetTotals>(
    initialPage.facetTotals,
  );
  const [offset, setOffset] = useState(initialPage.items.length);
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<SymbolDialog>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const requestIdRef = useRef(0);
  const loadedQueryRef = useRef(filtersKey);
  const serverPageRef = useRef(initialPage);

  useEffect(() => {
    if (serverPageRef.current === initialPage) return;
    serverPageRef.current = initialPage;
    requestIdRef.current += 1;
    loadedQueryRef.current = filtersKey;
    setItems(initialPage.items);
    setCollectionIdsBySymbol(initialPage.collectionIdsBySymbol);
    setTotal(initialPage.total);
    setFacets(initialPage.facets);
    setFacetTotals(initialPage.facetTotals);
    setOffset(initialPage.items.length);
    setSearching(false);
    setLoadingMore(false);
    setLoadError(null);
  }, [initialPage, filtersKey]);

  useEffect(() => {
    if (filtersKey === loadedQueryRef.current) {
      setSearching(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setSearching(true);
    setLoadingMore(false);
    setLoadError(null);
    const timer = window.setTimeout(async () => {
      const result = await fetchPage({
        slug: workspaceSlug,
        query: filtersKey,
        offset: 0,
      });
      if (requestId !== requestIdRef.current) return;
      setSearching(false);
      if ("error" in result) {
        setLoadError(result.error);
        return;
      }
      loadedQueryRef.current = filtersKey;
      setItems(result.items);
      setCollectionIdsBySymbol(result.collectionIdsBySymbol);
      setTotal(result.total);
      setFacets(result.facets);
      setFacetTotals(result.facetTotals);
      setOffset(result.items.length);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [filtersKey, workspaceSlug]);

  async function loadMore() {
    if (loadingMore || searching) return;
    const requestId = ++requestIdRef.current;
    setLoadingMore(true);
    setLoadError(null);
    const result = await fetchPage({
      slug: workspaceSlug,
      query: filtersKey,
      offset,
    });
    if (requestId !== requestIdRef.current) return;
    setLoadingMore(false);
    if ("error" in result) {
      setLoadError(result.error);
      return;
    }
    setItems((prev) => {
      const existing = new Set(prev.map((symbol) => symbol.id));
      return [
        ...prev,
        ...result.items.filter((symbol) => !existing.has(symbol.id)),
      ];
    });
    setCollectionIdsBySymbol((prev) => ({
      ...prev,
      ...result.collectionIdsBySymbol,
    }));
    setOffset((prev) => prev + result.items.length);
    setTotal(result.total);
    setFacets(result.facets);
    setFacetTotals(result.facetTotals);
  }

  const options = useMemo<FilterGroupOptions>(() => {
    const sections: FilterOption[] = [
      ...availableSections.map((section) => ({
        value: section.name,
        label: section.name,
        color:
          section.color ?? facets.sections[section.name]?.color ?? "#a1a1aa",
        count: facets.sections[section.name]?.count ?? 0,
      })),
      {
        value: FILTER_UNASSIGNED,
        label: unassignedLabels.sections,
        color: "#71717a",
        count: facets.unassigned.sections,
      },
    ];
    const types: FilterOption[] = [
      ...symbolKinds.map((kind) => ({
        value: kind,
        label: symbolKindLabels[kind],
        count: facets.kinds[kind] ?? 0,
        icon: <SymbolKindIcon kind={kind} />,
      })),
      {
        value: FILTER_UNASSIGNED,
        label: unassignedLabels.types,
        count: facets.unassigned.types,
      },
    ];
    const tags: FilterOption[] = [
      ...availableTags.map((tag) => ({
        value: tag.name,
        label: tag.name,
        count: facets.tags[tag.name] ?? 0,
      })),
      {
        value: FILTER_UNASSIGNED,
        label: unassignedLabels.tags,
        count: facets.unassigned.tags,
      },
    ];
    return { sections, types, tags };
  }, [availableSections, availableTags, facets]);

  const allCounts: Record<SymbolFilterGroupId, number> = {
    sections: facetTotals.sections,
    types: facetTotals.kinds,
    tags: facetTotals.tags,
  };

  const activeGroups = symbolFilterGroups.filter(
    (group) => filters[group.id].length > 0,
  );
  const activeFilterCount =
    activeGroups.length + (filters.q.trim() !== "" ? 1 : 0);
  const hasFilters = activeFilterCount > 0;

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (filters.q.trim()) {
    activeChips.push({
      key: "q",
      label: `Поиск: ${filters.q}`,
      clear: () => setFilters((prev) => ({ ...prev, q: "" })),
    });
  }
  for (const group of activeGroups) {
    for (const value of filters[group.id]) {
      const displayValue =
        value === FILTER_UNASSIGNED
          ? unassignedLabels[group.id]
          : group.id === "types"
            ? (symbolKindLabels[value as SymbolKind] ?? value)
            : value;
      activeChips.push({
        key: `${group.id}:${value}`,
        label: `${group.title}: ${displayValue}`,
        clear: () =>
          setGroup(
            group.id,
            filters[group.id].filter((item) => item !== value),
          ),
      });
    }
  }

  const selectedSymbol =
    dialog && "id" in dialog
      ? items.find((symbol) => symbol.id === dialog.id)
      : undefined;
  const editSymbol: SymbolFormSymbol | undefined =
    dialog?.mode === "edit" && selectedSymbol
      ? {
          id: selectedSymbol.id,
          name: selectedSymbol.name,
          latex: selectedSymbol.latex,
          kind: selectedSymbol.kind ?? "",
          value: selectedSymbol.value ?? "",
          unit: selectedSymbol.unit ?? "",
          notes_md: selectedSymbol.notes_md,
          section_id: selectedSymbol.section_id?.toString() ?? "",
          aliases: selectedSymbol.aliases.join(", "),
          tagNames: selectedSymbol.tags,
        }
      : undefined;

  function renderPanel() {
    return (
      <SymbolFilterPanel
        filters={filters}
        options={options}
        allCounts={allCounts}
        onGroupChange={setGroup}
        onQueryChange={(q) => setFilters((prev) => ({ ...prev, q }))}
      />
    );
  }

  return (
    <>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="hidden lg:sticky lg:top-6 lg:block lg:w-72 lg:shrink-0 xl:w-80">
          <div className="flex max-h-[calc(100dvh-3rem)] flex-col overflow-hidden rounded-xl border border-filter-line bg-filter-panel">
            <div className="custom-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
              {renderPanel()}
            </div>
            <div className="border-t border-filter-line p-3">
              <ResetFiltersButton
                disabled={!hasFilters}
                count={activeFilterCount}
                onClick={resetFilters}
              />
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1 space-y-4">
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              aria-haspopup="dialog"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-filter-line bg-filter-surface px-3 text-sm font-medium transition-colors hover:bg-filter-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Фильтры
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-accent px-1.5 py-0.5 text-[11px] leading-none text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
          <SymbolToolbar
            countLabel={
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Найдено: {total}
              </p>
            }
            sort={filters.sort}
            sortOptions={sortOptions}
            direction={filters.direction}
            onSortChange={(sort) =>
              setFilters((prev) => ({
                ...prev,
                sort: sort as SortOption,
                direction: defaultSortDirection(sort),
              }))
            }
            onDirectionToggle={() =>
              setFilters((prev) => ({
                ...prev,
                direction: prev.direction === "asc" ? "desc" : "asc",
              }))
            }
            view={filters.view}
            onViewChange={(view) => setFilters((prev) => ({ ...prev, view }))}
          />

          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-700 transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                >
                  <span>{chip.label}</span>
                  <span aria-hidden="true">×</span>
                  <span className="sr-only">Убрать фильтр</span>
                </button>
              ))}
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-md px-1 text-xs text-zinc-600 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:text-zinc-400"
              >
                Сбросить всё
              </button>
            </div>
          )}

          {loadError && (
            <p role="alert" className="text-sm text-red-600">
              {loadError}
            </p>
          )}

          {items.length === 0 ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {searching
                ? "Загрузка…"
                : hasFilters
                  ? "Ничего не найдено."
                  : "Пока нет символов."}
            </p>
          ) : (
            <>
              <div
                aria-busy={searching}
                className={
                  searching
                    ? "opacity-60 transition-opacity"
                    : "transition-opacity"
                }
              >
                <SymbolList
                  symbols={items}
                  view={filters.view}
                  onSelect={(symbol) =>
                    setDialog({ mode: "view", id: symbol.id })
                  }
                  renderActions={
                    canEdit
                      ? (symbol) => (
                          <>
                            <CollectionPickerButton
                              symbolId={symbol.id}
                              mode="own"
                              collections={collections}
                              initialIds={
                                collectionIdsBySymbol[symbol.id] ?? []
                              }
                            />
                            <EditButton
                              name={symbol.name}
                              onEdit={() =>
                                setDialog({
                                  mode: "edit",
                                  id: symbol.id,
                                  backToView: false,
                                })
                              }
                            />
                          </>
                        )
                      : undefined
                  }
                />
              </div>
              <div className="flex flex-col items-center gap-1.5 pt-1">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Показано {items.length} из {total}
                </p>
                {offset < total && (
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={loadingMore || searching}
                    className="rounded-md border border-zinc-300 px-4 py-1.5 text-sm font-medium transition-colors hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    {loadingMore ? "Загрузка…" : "Показать ещё"}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {filtersOpen && (
        <Dialog
          variant="drawer"
          onClose={() => setFiltersOpen(false)}
          labelledBy="mobile-filters-title"
        >
          <div className="flex h-full flex-col">
            <div className="border-b border-filter-line px-4 py-4 pr-14">
              <h2 id="mobile-filters-title" className="text-base font-semibold">
                Фильтры
              </h2>
            </div>
            <div className="custom-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain bg-filter-panel p-4">
              {renderPanel()}
            </div>
            <div className="flex items-center gap-2 border-t border-filter-line bg-filter-panel p-3">
              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasFilters}
                className="h-10 shrink-0 rounded-lg border border-filter-line px-3 text-sm font-medium text-danger transition-colors hover:bg-filter-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                Сбросить
              </button>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="h-10 min-w-0 flex-1 rounded-lg bg-accent px-3 text-sm font-semibold text-white transition-colors hover:bg-orange-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-filter-panel"
              >
                {resultLabel(total)}
              </button>
            </div>
          </div>
        </Dialog>
      )}

      {dialog?.mode === "view" && selectedSymbol && (
        <Dialog
          onClose={() => setDialog(null)}
          panelClassName="max-w-2xl pt-12"
        >
          <SymbolDetail
            symbol={selectedSymbol}
            workspaceId={workspaceId}
            canEdit={canEdit}
            collections={collections}
            collectionIds={collectionIdsBySymbol[selectedSymbol.id] ?? []}
            onEdit={() =>
              setDialog({
                mode: "edit",
                id: selectedSymbol.id,
                backToView: true,
              })
            }
            onDeleted={() => setDialog(null)}
          />
        </Dialog>
      )}
      {dialog?.mode === "edit" && editSymbol && (
        <SymbolFormDialog
          title="Редактирование символа"
          subtitle={editSymbol.name}
          workspaceId={workspaceId}
          sections={availableSections}
          availableTags={availableTags}
          symbol={editSymbol}
          onClose={() =>
            setDialog(
              dialog.backToView ? { mode: "view", id: dialog.id } : null,
            )
          }
        />
      )}
    </>
  );
}

function ResetFiltersButton({
  disabled,
  count,
  onClick,
}: {
  disabled: boolean;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-filter-line bg-filter-surface px-3 text-sm font-medium transition-colors hover:bg-filter-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-40"
    >
      Сбросить фильтры
      {count > 0 && (
        <span className="rounded-full bg-accent px-1.5 py-0.5 text-[11px] leading-none text-white">
          {count}
        </span>
      )}
    </button>
  );
}

function EditButton({ name, onEdit }: { name: string; onEdit: () => void }) {
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={`Редактировать ${name}`}
      title="Редактировать"
      className="inline-flex size-8 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
    >
      <PencilIcon />
    </button>
  );
}
