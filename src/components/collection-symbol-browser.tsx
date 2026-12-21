"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import {
  CheckboxFilterList,
  type FilterOption,
} from "@/components/checkbox-filter-list";
import { Dialog } from "@/components/dialog";
import { DropdownMultiSelect } from "@/components/dropdown-multi-select";
import { FilterSearchInput } from "@/components/filter-search-input";
import { FilterSection } from "@/components/filter-section";
import type { SymbolDetailSymbol } from "@/components/symbol-detail";
import { SymbolKindIcon } from "@/components/symbol-kind-icon";
import { SymbolList } from "@/components/symbol-list";
import { SymbolToolbar } from "@/components/symbol-toolbar";
import {
  applyCollectionSymbolFilters,
  type CollectionSymbolFilters,
} from "@/lib/collection-symbol-filters";
import {
  defaultSortDirection,
  type SymbolSortField,
  sortSymbols,
} from "@/lib/symbol-display";
import { FILTER_UNASSIGNED } from "@/lib/symbol-filters";
import { symbolKindLabels, symbolKinds } from "@/lib/validation/symbols";

export type CollectionBrowserSymbol = SymbolDetailSymbol & {
  created_at: string;
  updated_at: string;
  position: number;
};

const sortOptions: { value: SymbolSortField; label: string }[] = [
  { value: "position", label: "По порядку" },
  { value: "updated", label: "По дате изменения" },
  { value: "created", label: "По дате добавления" },
  { value: "name", label: "По названию" },
];

const URL_SYNC_DELAY = 300;

export function CollectionSymbolBrowser<T extends CollectionBrowserSymbol>({
  symbols,
  initialFilters,
  sectionFilters,
  tagFilters,
  renderActions,
  renderDetail,
}: {
  symbols: T[];
  initialFilters: CollectionSymbolFilters;
  sectionFilters?: { name: string; color: string | null }[];
  tagFilters?: { name: string }[];
  renderActions?: (symbol: T) => ReactNode;
  renderDetail?: (symbol: T, close: () => void) => ReactNode;
}) {
  const pathname = usePathname();
  const [filters, setFilters] = useState(initialFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = applyCollectionSymbolFilters(
        new URLSearchParams(window.location.search),
        filters,
      );
      const query = params.toString();
      const url = query ? `${pathname}?${query}` : pathname;
      if (`${window.location.pathname}${window.location.search}` === url) {
        return;
      }
      window.history.replaceState(null, "", url);
    }, URL_SYNC_DELAY);
    return () => window.clearTimeout(timer);
  }, [pathname, filters]);

  const needle = filters.q.trim().toLocaleLowerCase("ru");
  const queryMatches = useMemo(
    () =>
      symbols.filter(
        (symbol) =>
          !needle ||
          [symbol.name, symbol.latex, ...symbol.aliases].some((value) =>
            value.toLocaleLowerCase("ru").includes(needle),
          ),
      ),
    [symbols, needle],
  );
  const filtered = useMemo(
    () =>
      queryMatches.filter((symbol) => {
        if (sectionFilters && filters.sections.length > 0) {
          if (symbol.section === null) {
            if (!filters.sections.includes(FILTER_UNASSIGNED)) return false;
          } else if (!filters.sections.includes(symbol.section.name)) {
            return false;
          }
        }
        if (filters.types.length > 0) {
          if (symbol.kind === null) {
            if (!filters.types.includes(FILTER_UNASSIGNED)) return false;
          } else if (!filters.types.includes(symbol.kind)) {
            return false;
          }
        }
        if (tagFilters && filters.tags.length > 0) {
          if (symbol.tags.length === 0) {
            if (!filters.tags.includes(FILTER_UNASSIGNED)) return false;
          } else {
            const selectedTags = filters.tags.filter(
              (value) => value !== FILTER_UNASSIGNED,
            );
            if (!symbol.tags.some((tag) => selectedTags.includes(tag))) {
              return false;
            }
          }
        }
        return true;
      }),
    [
      queryMatches,
      filters.sections,
      filters.types,
      filters.tags,
      sectionFilters,
      tagFilters,
    ],
  );
  const sorted = useMemo(
    () => sortSymbols(filtered, filters.sort, filters.direction),
    [filtered, filters.sort, filters.direction],
  );

  const sectionItems = useMemo<FilterOption[]>(() => {
    if (!sectionFilters) return [];
    const counts: Record<string, number> = {};
    let unassigned = 0;
    for (const symbol of queryMatches) {
      if (symbol.section === null) {
        unassigned += 1;
      } else {
        counts[symbol.section.name] = (counts[symbol.section.name] ?? 0) + 1;
      }
    }
    return [
      ...sectionFilters.map((section) => ({
        value: section.name,
        label: section.name,
        color: section.color ?? "#a1a1aa",
        count: counts[section.name] ?? 0,
      })),
      {
        value: FILTER_UNASSIGNED,
        label: "Без раздела",
        color: "#71717a",
        count: unassigned,
      },
    ];
  }, [sectionFilters, queryMatches]);

  const tagItems = useMemo<FilterOption[]>(() => {
    if (!tagFilters) return [];
    const counts: Record<string, number> = {};
    let unassigned = 0;
    for (const symbol of queryMatches) {
      if (symbol.tags.length === 0) {
        unassigned += 1;
      } else {
        for (const tag of symbol.tags) {
          counts[tag] = (counts[tag] ?? 0) + 1;
        }
      }
    }
    return [
      ...tagFilters.map((tag) => ({
        value: tag.name,
        label: tag.name,
        count: counts[tag.name] ?? 0,
      })),
      {
        value: FILTER_UNASSIGNED,
        label: "Без тегов",
        count: unassigned,
      },
    ];
  }, [tagFilters, queryMatches]);

  const typeItems = useMemo<FilterOption[]>(() => {
    const counts: Record<string, number> = {};
    let unassigned = 0;
    for (const symbol of queryMatches) {
      if (symbol.kind === null) unassigned += 1;
      else counts[symbol.kind] = (counts[symbol.kind] ?? 0) + 1;
    }
    return [
      ...symbolKinds.map((kind) => ({
        value: kind,
        label: symbolKindLabels[kind],
        count: counts[kind] ?? 0,
        icon: <SymbolKindIcon kind={kind} />,
      })),
      {
        value: FILTER_UNASSIGNED,
        label: "Без типа",
        count: unassigned,
      },
    ];
  }, [queryMatches]);

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (filters.q.trim()) {
    activeChips.push({
      key: "q",
      label: `Поиск: ${filters.q}`,
      clear: () => setFilters((prev) => ({ ...prev, q: "" })),
    });
  }
  if (sectionFilters) {
    for (const value of filters.sections) {
      activeChips.push({
        key: `section:${value}`,
        label: `Раздел: ${value === FILTER_UNASSIGNED ? "Без раздела" : value}`,
        clear: () =>
          setFilters((prev) => ({
            ...prev,
            sections: prev.sections.filter((item) => item !== value),
          })),
      });
    }
  }
  for (const value of filters.types) {
    const label =
      value === FILTER_UNASSIGNED
        ? "Без типа"
        : (symbolKindLabels[value as keyof typeof symbolKindLabels] ?? value);
    activeChips.push({
      key: `type:${value}`,
      label: `Тип: ${label}`,
      clear: () =>
        setFilters((prev) => ({
          ...prev,
          types: prev.types.filter((item) => item !== value),
        })),
    });
  }
  if (tagFilters) {
    for (const value of filters.tags) {
      activeChips.push({
        key: `tag:${value}`,
        label: `Теги: ${value === FILTER_UNASSIGNED ? "Без тегов" : value}`,
        clear: () =>
          setFilters((prev) => ({
            ...prev,
            tags: prev.tags.filter((item) => item !== value),
          })),
      });
    }
  }

  const hasFilters = activeChips.length > 0;

  function resetFilters() {
    setFilters((prev) => ({
      ...prev,
      q: "",
      sections: [],
      types: [],
      tags: [],
    }));
  }

  function renderPanel() {
    return (
      <div className="space-y-4">
        <FilterSearchInput
          value={filters.q}
          onChange={(q) => setFilters((prev) => ({ ...prev, q }))}
          placeholder="Название, синоним, LaTeX…"
          label="Поиск по символам"
        />
        {sectionFilters && (
          <FilterSection title="Раздел" active={filters.sections.length > 0}>
            <CheckboxFilterList
              items={sectionItems}
              selected={filters.sections}
              allLabel="Все разделы"
              allCount={queryMatches.length}
              searchable
              searchThreshold={8}
              onChange={(sections) =>
                setFilters((prev) => ({ ...prev, sections }))
              }
            />
          </FilterSection>
        )}
        <FilterSection title="Тип" active={filters.types.length > 0}>
          <DropdownMultiSelect
            items={typeItems}
            selected={filters.types}
            allLabel="Любой тип"
            allCount={queryMatches.length}
            placeholder="Любой тип"
            searchPlaceholder="Название типа"
            onChange={(types) => setFilters((prev) => ({ ...prev, types }))}
          />
        </FilterSection>
        {tagFilters && (
          <FilterSection title="Теги" active={filters.tags.length > 0}>
            <CheckboxFilterList
              items={tagItems}
              selected={filters.tags}
              allLabel="Все теги"
              allCount={queryMatches.length}
              searchable
              searchThreshold={8}
              onChange={(tags) => setFilters((prev) => ({ ...prev, tags }))}
            />
          </FilterSection>
        )}
      </div>
    );
  }

  const selected = selectedId
    ? symbols.find((symbol) => symbol.id === selectedId)
    : undefined;

  return (
    <>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="hidden lg:sticky lg:top-6 lg:block lg:w-72 lg:shrink-0 xl:w-80">
          <div className="flex max-h-[calc(100dvh-3rem)] flex-col overflow-hidden rounded-xl border border-filter-line bg-filter-panel">
            <div className="custom-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
              {renderPanel()}
            </div>
            <div className="border-t border-filter-line p-3">
              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasFilters}
                className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-filter-line bg-filter-surface px-3 text-sm font-medium transition-colors hover:bg-filter-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                Сбросить фильтры
                {activeChips.length > 0 && (
                  <span className="rounded-full bg-accent px-1.5 py-0.5 text-[11px] leading-none text-white">
                    {activeChips.length}
                  </span>
                )}
              </button>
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
              {activeChips.length > 0 && (
                <span className="rounded-full bg-accent px-1.5 py-0.5 text-[11px] leading-none text-white">
                  {activeChips.length}
                </span>
              )}
            </button>
          </div>

          <SymbolToolbar
            countLabel={
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Найдено: {sorted.length}
              </p>
            }
            sort={filters.sort}
            sortOptions={sortOptions}
            direction={filters.direction}
            onSortChange={(sort) =>
              setFilters((prev) => ({
                ...prev,
                sort,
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

          {sorted.length === 0 ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {hasFilters ? "Ничего не найдено." : "Пока нет символов."}
            </p>
          ) : (
            <SymbolList
              symbols={sorted}
              view={filters.view}
              onSelect={(symbol) => setSelectedId(symbol.id)}
              renderActions={renderActions}
            />
          )}
        </div>
      </div>

      {filtersOpen && (
        <Dialog
          variant="drawer"
          onClose={() => setFiltersOpen(false)}
          labelledBy="collection-mobile-filters-title"
        >
          <div className="flex h-full flex-col">
            <div className="border-b border-filter-line px-4 py-4 pr-14">
              <h2
                id="collection-mobile-filters-title"
                className="text-base font-semibold"
              >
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
                Показать: {sorted.length}
              </button>
            </div>
          </div>
        </Dialog>
      )}

      {selected && renderDetail && (
        <Dialog
          onClose={() => setSelectedId(null)}
          panelClassName="max-w-2xl pt-12"
        >
          {renderDetail(selected, () => setSelectedId(null))}
        </Dialog>
      )}
    </>
  );
}
