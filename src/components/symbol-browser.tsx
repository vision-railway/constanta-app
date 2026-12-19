"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import {
  CheckIcon,
  GridIcon,
  ListIcon,
  PencilIcon,
  SortIcon,
} from "@/components/icons";
import { Latex } from "@/components/math";
import { symbolKindLabels, symbolKinds } from "@/lib/validation/symbols";

type SymbolKind = (typeof symbolKinds)[number];
type SortOption = "updated" | "created" | "name";
type ViewMode = "list" | "cards";
type GroupKey = "sections" | "kinds" | "tags";
type GroupSelection = string[] | null;

export type BrowserSymbol = {
  id: string;
  latex: string;
  name: string;
  aliases: string[];
  kind: SymbolKind | null;
  value: string | null;
  unit: string | null;
  created_at: string;
  updated_at: string;
  section: { name: string; color: string | null } | null;
  tags: string[];
  is_favorite: boolean;
};

type Filters = {
  q: string;
  sections: GroupSelection;
  kinds: GroupSelection;
  tags: GroupSelection;
  favorites: boolean;
  sort: SortOption;
  view: ViewMode;
};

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

const defaultFilters: Filters = {
  q: "",
  sections: null,
  kinds: null,
  tags: null,
  favorites: false,
  sort: "updated",
  view: "list",
};

function parseGroup(params: URLSearchParams, key: string): GroupSelection {
  const values = params.getAll(key);
  if (values.length === 0) return null;
  return Array.from(new Set(values.filter((value) => value !== "")));
}

function parseFilters(params: URLSearchParams): Filters {
  const sort = params.get("sort");
  const view = params.get("view");
  return {
    q: params.get("q") ?? "",
    sections: parseGroup(params, "section"),
    kinds: parseGroup(params, "kind"),
    tags: parseGroup(params, "tag"),
    favorites: params.get("favorites") === "1",
    sort: sort === "created" || sort === "name" ? sort : "updated",
    view: view === "cards" ? "cards" : "list",
  };
}

function serializeFilters(filters: Filters) {
  const params = new URLSearchParams();
  if (filters.q !== "") params.set("q", filters.q);

  const groups: [string, GroupSelection][] = [
    ["section", filters.sections],
    ["kind", filters.kinds],
    ["tag", filters.tags],
  ];
  for (const [key, values] of groups) {
    if (values === null) continue;
    if (values.length === 0) {
      params.append(key, "");
      continue;
    }
    for (const value of values) params.append(key, value);
  }

  if (filters.favorites) params.set("favorites", "1");
  if (filters.sort !== defaultFilters.sort) params.set("sort", filters.sort);
  if (filters.view !== defaultFilters.view) params.set("view", filters.view);
  return params.toString();
}

function getWindowSearch() {
  return new URLSearchParams(window.location.search).toString();
}

function matchesGroup(selection: GroupSelection, values: string[]) {
  if (selection === null) return true;
  if (selection.length === 0) return false;
  return values.some((value) => selection.includes(value));
}

function isGroupAll(selection: GroupSelection, options: readonly string[]) {
  return (
    selection === null || options.every((option) => selection.includes(option))
  );
}

export function SymbolBrowser({
  workspaceSlug,
  canEdit,
  symbols,
}: {
  workspaceSlug: string;
  canEdit: boolean;
  symbols: BrowserSymbol[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() =>
    parseFilters(searchParams),
  );
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const previousFiltersRef = useRef(filters);
  const lastSeenSearchRef = useRef(searchParams.toString());
  const searchString = searchParams.toString();

  useEffect(() => {
    const previous = previousFiltersRef.current;
    previousFiltersRef.current = filters;
    if (previous === filters) return;

    const serialized = serializeFilters(filters);
    if (serialized === getWindowSearch()) return;

    const onlyQueryChanged =
      previous.q !== filters.q &&
      previous.sections === filters.sections &&
      previous.kinds === filters.kinds &&
      previous.tags === filters.tags &&
      previous.favorites === filters.favorites &&
      previous.sort === filters.sort &&
      previous.view === filters.view;

    const apply = () => {
      const next = serializeFilters(filters);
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
    if (searchString === serializeFilters(filtersRef.current)) return;
    setFilters(parseFilters(new URLSearchParams(searchString)));
  }, [searchString]);

  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sortOpen) return;

    function onPointerDown(event: PointerEvent) {
      if (!sortRef.current?.contains(event.target as Node)) {
        setSortOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSortOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sortOpen]);

  const sections = useMemo(
    () =>
      [
        ...new Map(
          symbols
            .filter((symbol) => symbol.section)
            .map((symbol) => [
              symbol.section?.name ?? "",
              {
                name: symbol.section?.name ?? "",
                color: symbol.section?.color ?? null,
              },
            ]),
        ).values(),
      ].sort((a, b) => a.name.localeCompare(b.name, "ru")),
    [symbols],
  );
  const sectionNames = useMemo(
    () => sections.map((section) => section.name),
    [sections],
  );

  const tags = useMemo(
    () =>
      [...new Set(symbols.flatMap((symbol) => symbol.tags))].sort((a, b) =>
        a.localeCompare(b, "ru"),
      ),
    [symbols],
  );

  const sectionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const symbol of symbols) {
      if (symbol.section) {
        counts.set(
          symbol.section.name,
          (counts.get(symbol.section.name) ?? 0) + 1,
        );
      }
    }
    return counts;
  }, [symbols]);

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const symbol of symbols) {
      for (const name of symbol.tags) {
        counts.set(name, (counts.get(name) ?? 0) + 1);
      }
    }
    return counts;
  }, [symbols]);

  const kindCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const symbol of symbols) {
      if (symbol.kind) {
        counts.set(symbol.kind, (counts.get(symbol.kind) ?? 0) + 1);
      }
    }
    return counts;
  }, [symbols]);

  const deferredQ = useDeferredValue(filters.q);
  const visible = useMemo(() => {
    const needle = deferredQ.trim().toLowerCase();
    const filtered = symbols.filter((symbol) => {
      if (
        !matchesGroup(
          filters.sections,
          symbol.section ? [symbol.section.name] : [],
        )
      ) {
        return false;
      }
      if (!matchesGroup(filters.kinds, symbol.kind ? [symbol.kind] : [])) {
        return false;
      }
      if (!matchesGroup(filters.tags, symbol.tags)) return false;
      if (filters.favorites && !symbol.is_favorite) return false;
      if (!needle) return true;
      return (
        symbol.name.toLowerCase().includes(needle) ||
        symbol.latex.toLowerCase().includes(needle) ||
        symbol.aliases.some((alias) => alias.toLowerCase().includes(needle))
      );
    });

    if (filters.sort === "name") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "ru"));
    }
    const field = filters.sort === "created" ? "created_at" : "updated_at";
    return [...filtered].sort(
      (a, b) => Date.parse(b[field]) - Date.parse(a[field]),
    );
  }, [
    symbols,
    filters.sections,
    filters.kinds,
    filters.tags,
    filters.favorites,
    filters.sort,
    deferredQ,
  ]);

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
      favorites: false,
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

  const activeFilterCount =
    (filters.q.trim() ? 1 : 0) +
    (filters.favorites ? 1 : 0) +
    narrowedGroups.length;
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
  if (filters.favorites) {
    activeChips.push({
      key: "favorites",
      label: "Избранное",
      clear: () => setFilters((prev) => ({ ...prev, favorites: false })),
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
            count={symbols.length}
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
            count={symbols.length}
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
            count={symbols.length}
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

  return (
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Найдено: {visible.length}
          </p>
          <div className="flex items-center gap-2">
            <div ref={sortRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={sortOpen}
                aria-label={`Сортировка: ${sortLabels[filters.sort]}`}
                title={`Сортировка: ${sortLabels[filters.sort]}`}
                onClick={() => setSortOpen((open) => !open)}
                className={`inline-flex size-9 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 ${
                  sortOpen
                    ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
                    : ""
                }`}
              >
                <SortIcon />
              </button>
              {sortOpen && (
                <div
                  role="menu"
                  aria-label="Сортировка"
                  className="absolute right-0 z-20 mt-1 w-56 rounded-lg border border-zinc-200 bg-white p-1 text-zinc-900 shadow-lg dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  {sortOptions.map((option) => {
                    const active = filters.sort === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => {
                          setFilters((prev) => ({
                            ...prev,
                            sort: option.value,
                          }));
                          setSortOpen(false);
                        }}
                        className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
                          active ? "font-medium" : ""
                        }`}
                      >
                        <span className="flex size-4 shrink-0 items-center justify-center">
                          {active && <CheckIcon />}
                        </span>
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <fieldset
              aria-label="Вид отображения"
              className="m-0 flex min-w-0 items-center gap-0.5 rounded-md border border-zinc-300 p-0.5 dark:border-zinc-700"
            >
              {(
                [
                  { mode: "list", label: "Список", icon: ListIcon },
                  { mode: "cards", label: "Карточки", icon: GridIcon },
                ] as const
              ).map(({ mode, label, icon: Icon }) => {
                const active = filters.view === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-label={label}
                    title={label}
                    aria-pressed={active}
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, view: mode }))
                    }
                    className={`inline-flex size-8 items-center justify-center rounded transition-colors ${
                      active
                        ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    }`}
                  >
                    <Icon />
                  </button>
                );
              })}
            </fieldset>
          </div>
        </div>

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

        {visible.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {hasEmptyGroup
              ? "Выберите хотя бы один вариант в фильтрах или нажмите «Все»."
              : hasFilters
                ? "Ничего не найдено."
                : "Пока нет символов."}
          </p>
        ) : filters.view === "cards" ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {visible.map((symbol) => (
              <li
                key={symbol.id}
                className="relative flex flex-col rounded-lg border border-zinc-200 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                <Link
                  href={`/w/${workspaceSlug}/symbols/${symbol.id}`}
                  className="flex flex-1 flex-col gap-3 p-4 pr-14"
                >
                  <div className="flex min-h-14 items-center justify-center overflow-x-auto">
                    <Latex latex={symbol.latex} className="text-xl" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-medium">
                      {symbol.is_favorite && (
                        <span
                          role="img"
                          aria-label="В избранном"
                          className="mr-1 text-amber-500"
                        >
                          ★
                        </span>
                      )}
                      {symbol.name}
                    </p>
                    <Meta symbol={symbol} />
                  </div>
                </Link>
                <LatexCode symbol={symbol} className="mx-4 mb-4" />
                {canEdit && (
                  <EditLink
                    slug={workspaceSlug}
                    id={symbol.id}
                    name={symbol.name}
                  />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-3">
            {visible.map((symbol) => (
              <li
                key={symbol.id}
                className="relative rounded-lg border border-zinc-200 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                <Link
                  href={`/w/${workspaceSlug}/symbols/${symbol.id}`}
                  className="block p-4 pr-14"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex w-24 shrink-0 items-center justify-center self-stretch overflow-x-auto py-1">
                      <Latex latex={symbol.latex} className="text-lg" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium">
                        {symbol.is_favorite && (
                          <span
                            role="img"
                            aria-label="В избранном"
                            className="mr-1 text-amber-500"
                          >
                            ★
                          </span>
                        )}
                        {symbol.name}
                      </p>
                      <Meta symbol={symbol} />
                    </div>
                  </div>
                </Link>
                <LatexCode symbol={symbol} className="mx-4 mb-4 sm:ml-32" />
                {canEdit && (
                  <EditLink
                    slug={workspaceSlug}
                    id={symbol.id}
                    name={symbol.name}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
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

function LatexCode({
  symbol,
  className = "",
}: {
  symbol: BrowserSymbol;
  className?: string;
}) {
  return (
    <div
      className={`flex min-w-0 items-center gap-2 rounded-md bg-zinc-100 px-2.5 py-1.5 dark:bg-zinc-900 ${className}`}
    >
      <code className="min-w-0 flex-1 break-all font-mono text-xs text-zinc-600 dark:text-zinc-400">
        {symbol.latex}
      </code>
      <CopyButton
        text={symbol.latex}
        label={`Копировать LaTeX: ${symbol.name}`}
        className="border-transparent bg-white/70 dark:bg-zinc-800"
      />
    </div>
  );
}

function EditLink({
  slug,
  id,
  name,
}: {
  slug: string;
  id: string;
  name: string;
}) {
  return (
    <Link
      href={`/w/${slug}/symbols/${id}/edit`}
      aria-label={`Редактировать: ${name}`}
      title="Редактировать"
      className="absolute right-3 top-3 inline-flex size-8 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
    >
      <PencilIcon />
    </Link>
  );
}

function Meta({ symbol }: { symbol: BrowserSymbol }) {
  const details = [
    symbol.section?.name,
    symbol.kind ? symbolKindLabels[symbol.kind] : null,
  ].filter(Boolean);

  return (
    <>
      {details.length > 0 && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {symbol.section?.color && (
            <span
              className="mr-1.5 inline-block size-2 rounded-full"
              style={{ backgroundColor: symbol.section.color }}
            />
          )}
          {details.join(" · ")}
        </p>
      )}
      {(symbol.value || symbol.unit) && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {[symbol.value, symbol.unit].filter(Boolean).join(" ")}
        </p>
      )}
      {symbol.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {symbol.tags.map((name) => (
            <span
              key={name}
              className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {name}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
