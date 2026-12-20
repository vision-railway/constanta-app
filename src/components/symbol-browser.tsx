"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { fetchWorkspaceSymbolsPage } from "@/app/actions/symbols";
import { CollectionPickerButton } from "@/components/collection-picker";
import { Dialog } from "@/components/dialog";
import { PencilIcon } from "@/components/icons";
import type { SectionOption } from "@/components/section-select";
import { SymbolDetail } from "@/components/symbol-detail";
import {
  SymbolFormDialog,
  type SymbolFormSymbol,
} from "@/components/symbol-form";
import { SymbolList } from "@/components/symbol-list";
import { SymbolToolbar } from "@/components/symbol-toolbar";
import type { CollectionOption } from "@/lib/collections";
import { defaultSortDirection } from "@/lib/symbol-display";
import {
  type GroupSelection,
  parseSymbolFilters,
  type SymbolFilters,
  type SymbolSortOption,
  serializeSymbolFilters,
} from "@/lib/symbol-filters";
import type {
  BrowserSymbol,
  SymbolFacets,
  SymbolSearchPage,
} from "@/lib/symbol-search";
import { symbolKindLabels, symbolKinds } from "@/lib/validation/symbols";

type SymbolKind = (typeof symbolKinds)[number];
type SortOption = SymbolSortOption;
type GroupKey = "sections" | "kinds" | "tags";

type SymbolDialog =
  | { mode: "view"; id: string }
  | { mode: "edit"; id: string; backToView: boolean }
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

function getWindowSearch() {
  return new URLSearchParams(window.location.search).toString();
}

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

function isGroupAll(selection: GroupSelection, options: readonly string[]) {
  return (
    selection === null || options.every((option) => selection.includes(option))
  );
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
  workspaceId: string;
  workspaceSlug: string;
  canEdit: boolean;
  initialFilters: SymbolFilters;
  initialPage: SymbolSearchPage;
  collections: CollectionOption[];
  sections: SectionOption[];
  availableTags: { id: string; name: string }[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<SymbolFilters>(initialFilters);
  const [items, setItems] = useState<BrowserSymbol[]>(initialPage.items);
  const [collectionIdsBySymbol, setCollectionIdsBySymbol] = useState<
    Record<string, string[]>
  >(initialPage.collectionIdsBySymbol);
  const [total, setTotal] = useState(initialPage.total);
  const [allCount, setAllCount] = useState(initialPage.allCount);
  const [facets, setFacets] = useState<SymbolFacets>(initialPage.facets);
  const [offset, setOffset] = useState(initialPage.items.length);
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<SymbolDialog>(null);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const requestIdRef = useRef(0);
  const loadedQueryRef = useRef(serializeSymbolFilters(initialFilters));

  const previousFiltersRef = useRef(filters);
  const lastSeenSearchRef = useRef(searchParams.toString());
  const searchString = searchParams.toString();

  useEffect(() => {
    const previous = previousFiltersRef.current;
    previousFiltersRef.current = filters;
    if (previous === filters) return;

    const serialized = serializeSymbolFilters(filters);
    if (serialized === getWindowSearch()) return;

    const onlyQueryChanged =
      previous.q !== filters.q &&
      previous.sections === filters.sections &&
      previous.kinds === filters.kinds &&
      previous.tags === filters.tags &&
      previous.sort === filters.sort &&
      previous.direction === filters.direction &&
      previous.view === filters.view;

    const apply = () => {
      const next = serializeSymbolFilters(filters);
      if (next === getWindowSearch()) return;
      window.history.replaceState(
        null,
        "",
        next ? `${pathname}?${next}` : pathname,
      );
    };

    if (onlyQueryChanged) {
      const timer = window.setTimeout(apply, 250);
      return () => window.clearTimeout(timer);
    }
    apply();
  }, [filters, pathname]);

  useEffect(() => {
    if (searchString === lastSeenSearchRef.current) return;
    lastSeenSearchRef.current = searchString;
    if (searchString !== getWindowSearch()) return;
    if (searchString === serializeSymbolFilters(filtersRef.current)) return;
    setFilters(parseSymbolFilters(new URLSearchParams(searchString)));
  }, [searchString]);

  useEffect(() => {
    requestIdRef.current += 1;
    loadedQueryRef.current = serializeSymbolFilters(initialFilters);
    setFilters(initialFilters);
    setItems(initialPage.items);
    setCollectionIdsBySymbol(initialPage.collectionIdsBySymbol);
    setTotal(initialPage.total);
    setAllCount(initialPage.allCount);
    setFacets(initialPage.facets);
    setOffset(initialPage.items.length);
    setSearching(false);
    setLoadingMore(false);
    setLoadError(null);
  }, [initialPage, initialFilters]);

  const filtersKey = serializeSymbolFilters(filters);
  useEffect(() => {
    if (filtersKey === loadedQueryRef.current) return;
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
      setAllCount(result.allCount);
      setFacets(result.facets);
      setOffset(result.items.length);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [filtersKey, workspaceSlug]);

  async function loadMore() {
    if (loadingMore || searching) return;
    const requestId = ++requestIdRef.current;
    setLoadingMore(true);
    setLoadError(null);
    const result = await fetchPage({
      slug: workspaceSlug,
      query: serializeSymbolFilters(filters),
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
    setAllCount(result.allCount);
    setFacets(result.facets);
  }

  const sections = useMemo(
    () =>
      Object.entries(facets.sections)
        .map(([name, info]) => ({ name, color: info.color }))
        .sort((a, b) => a.name.localeCompare(b.name, "ru")),
    [facets],
  );
  const sectionNames = useMemo(
    () => sections.map((section) => section.name),
    [sections],
  );

  const tags = useMemo(
    () => Object.keys(facets.tags).sort((a, b) => a.localeCompare(b, "ru")),
    [facets],
  );

  const sectionCounts = useMemo(
    () =>
      new Map(
        Object.entries(facets.sections).map(([name, info]) => [
          name,
          info.count,
        ]),
      ),
    [facets],
  );

  const tagCounts = useMemo(
    () => new Map(Object.entries(facets.tags)),
    [facets],
  );

  const kindCounts = useMemo(
    () => new Map(Object.entries(facets.kinds)),
    [facets],
  );

  function toggleOption(
    key: GroupKey,
    option: string,
    options: readonly string[],
    checked: boolean,
  ) {
    setFilters((prev) => {
      const current = prev[key] === null ? [...options] : [...prev[key]];
      const next = checked
        ? Array.from(new Set([...current, option]))
        : current.filter((value) => value !== option);
      const allSelected =
        options.length > 0 && options.every((value) => next.includes(value));
      return { ...prev, [key]: allSelected ? null : next };
    });
  }

  function resetFilters() {
    setFilters((prev) => ({
      ...prev,
      q: "",
      sections: null,
      kinds: null,
      tags: null,
    }));
  }

  const allGroups: {
    key: GroupKey;
    label: string;
    options: readonly string[];
  }[] = [
    { key: "sections", label: "Раздел", options: sectionNames },
    { key: "kinds", label: "Тип", options: symbolKinds },
    { key: "tags", label: "Тег", options: tags },
  ];
  const narrowedGroups = allGroups.filter(
    (group) => !isGroupAll(filters[group.key], group.options),
  );

  const activeFilterCount = (filters.q.trim() ? 1 : 0) + narrowedGroups.length;
  const hasFilters = activeFilterCount > 0;
  const hasEmptyGroup =
    filters.sections?.length === 0 ||
    filters.kinds?.length === 0 ||
    filters.tags?.length === 0;

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (filters.q.trim()) {
    activeChips.push({
      key: "q",
      label: `Поиск: ${filters.q}`,
      clear: () => setFilters((prev) => ({ ...prev, q: "" })),
    });
  }
  for (const group of narrowedGroups) {
    const selection = filters[group.key] ?? [];
    if (selection.length === 0) {
      activeChips.push({
        key: `${group.key}:none`,
        label: `${group.label}: ничего не выбрано`,
        clear: () => setFilters((prev) => ({ ...prev, [group.key]: null })),
      });
      continue;
    }
    for (const value of selection) {
      const displayValue =
        group.key === "kinds"
          ? (symbolKindLabels[value as SymbolKind] ?? value)
          : value;
      activeChips.push({
        key: `${group.key}:${value}`,
        label: `${group.label}: ${displayValue}`,
        clear: () => toggleOption(group.key, value, group.options, false),
      });
    }
  }

  function renderFilterPanel(searchId: string) {
    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <label
            htmlFor={searchId}
            className="block px-2 text-xs font-semibold uppercase tracking-wide text-zinc-500"
          >
            Поиск
          </label>
          <input
            id={searchId}
            type="search"
            maxLength={200}
            value={filters.q}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, q: event.target.value }))
            }
            placeholder="Название, синоним, LaTeX…"
            className="w-full rounded-md border border-zinc-300 bg-transparent px-2.5 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
          />
        </div>

        <div className="space-y-1">
          <p className="px-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Раздел
          </p>
          <FilterCheckboxRow
            label="Все разделы"
            checked={isGroupAll(filters.sections, sectionNames)}
            count={allCount}
            disabled={sectionNames.length === 0}
            onChange={(checked) =>
              setFilters((prev) => ({
                ...prev,
                sections: checked ? null : [],
              }))
            }
          />
          {sectionNames.length > 0 ? (
            <div className="max-h-48 space-y-0.5 overflow-y-auto overscroll-contain pr-0.5">
              {sections.map((item) => (
                <FilterCheckboxRow
                  key={item.name}
                  label={item.name}
                  color={item.color}
                  checked={
                    filters.sections === null ||
                    filters.sections.includes(item.name)
                  }
                  count={sectionCounts.get(item.name) ?? 0}
                  onChange={(checked) =>
                    toggleOption("sections", item.name, sectionNames, checked)
                  }
                />
              ))}
            </div>
          ) : (
            <p className="px-2 py-1 text-xs text-zinc-500">
              Разделов пока нет.
            </p>
          )}
        </div>

        <div className="space-y-1">
          <p className="px-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Тип
          </p>
          <FilterCheckboxRow
            label="Все типы"
            checked={isGroupAll(filters.kinds, symbolKinds)}
            count={allCount}
            onChange={(checked) =>
              setFilters((prev) => ({
                ...prev,
                kinds: checked ? null : [],
              }))
            }
          />
          <div className="max-h-48 space-y-0.5 overflow-y-auto overscroll-contain pr-0.5">
            {symbolKinds.map((item) => (
              <FilterCheckboxRow
                key={item}
                label={symbolKindLabels[item]}
                checked={filters.kinds === null || filters.kinds.includes(item)}
                count={kindCounts.get(item) ?? 0}
                onChange={(checked) =>
                  toggleOption("kinds", item, symbolKinds, checked)
                }
              />
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <p className="px-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Теги
          </p>
          <FilterCheckboxRow
            label="Все теги"
            checked={isGroupAll(filters.tags, tags)}
            count={allCount}
            disabled={tags.length === 0}
            onChange={(checked) =>
              setFilters((prev) => ({ ...prev, tags: checked ? null : [] }))
            }
          />
          {tags.length > 0 ? (
            <div className="max-h-48 space-y-0.5 overflow-y-auto overscroll-contain pr-0.5">
              {tags.map((name) => (
                <FilterCheckboxRow
                  key={name}
                  label={name}
                  checked={filters.tags === null || filters.tags.includes(name)}
                  count={tagCounts.get(name) ?? 0}
                  onChange={(checked) =>
                    toggleOption("tags", name, tags, checked)
                  }
                />
              ))}
            </div>
          ) : (
            <p className="px-2 py-1 text-xs text-zinc-500">Тегов пока нет.</p>
          )}
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="w-full rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            Сбросить фильтры
          </button>
        )}
      </div>
    );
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
          section_id: selectedSymbol.section_id ?? "",
          aliases: selectedSymbol.aliases.join(", "),
          tagNames: selectedSymbol.tags,
        }
      : undefined;

  return (
    <>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="lg:sticky lg:top-6 lg:w-56 lg:shrink-0">
          <details className="group rounded-lg border border-zinc-200 lg:hidden dark:border-zinc-800">
            <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-sm font-medium">
              <span>
                Фильтры
                {activeFilterCount > 0 && (
                  <span className="ml-2 rounded-full bg-zinc-900 px-1.5 py-0.5 text-xs text-white dark:bg-zinc-100 dark:text-zinc-900">
                    {activeFilterCount}
                  </span>
                )}
              </span>
              <span
                aria-hidden="true"
                className="text-zinc-500 transition-transform group-open:rotate-180"
              >
                ▾
              </span>
            </summary>
            <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
              {renderFilterPanel("symbol-search-mobile")}
            </div>
          </details>
          <div className="hidden rounded-lg border border-zinc-200 p-3 lg:block dark:border-zinc-800">
            {renderFilterPanel("symbol-search-desktop")}
          </div>
        </aside>

        <div className="min-w-0 flex-1 space-y-4">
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
                  className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                >
                  <span>{chip.label}</span>
                  <span aria-hidden="true">×</span>
                  <span className="sr-only">Убрать фильтр</span>
                </button>
              ))}
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-zinc-600 underline dark:text-zinc-400"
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
                : hasEmptyGroup
                  ? "Выберите хотя бы один вариант в фильтрах или нажмите «Все»."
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

function FilterCheckboxRow({
  label,
  checked,
  count,
  color,
  disabled = false,
  onChange,
}: {
  label: string;
  checked: boolean;
  count: number;
  color?: string | null;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm ${
        disabled
          ? "cursor-default opacity-60"
          : "cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900"
      }`}
    >
      <span className="flex min-w-0 items-center gap-2">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          className="size-4 shrink-0 accent-zinc-900 dark:accent-zinc-100"
        />
        {color !== undefined && (
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: color ?? "#a1a1aa" }}
          />
        )}
        <span className="truncate">{label}</span>
      </span>
      <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
        {count}
      </span>
    </label>
  );
}

function EditButton({ name, onEdit }: { name: string; onEdit: () => void }) {
  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={`Редактировать: ${name}`}
      title="Редактировать"
      className="inline-flex size-8 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
    >
      <PencilIcon />
    </button>
  );
}
