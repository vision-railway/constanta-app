"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { Latex } from "@/components/math";
import { symbolKindLabels, symbolKinds } from "@/lib/validation/symbols";

export type BrowserSymbol = {
  id: string;
  latex: string;
  name: string;
  aliases: string[];
  kind: keyof typeof symbolKindLabels | null;
  value: string | null;
  unit: string | null;
  updated_at: string;
  section: { name: string; color: string | null } | null;
  tags: string[];
  is_favorite: boolean;
};

const controlClass =
  "rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

const filterItemClass = (active: boolean) =>
  `flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
    active
      ? "bg-zinc-100 font-medium text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
      : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
  }`;

export function SymbolBrowser({
  workspaceSlug,
  canEdit,
  symbols,
}: {
  workspaceSlug: string;
  canEdit: boolean;
  symbols: BrowserSymbol[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const section = searchParams.get("section") ?? "";
  const tag = searchParams.get("tag") ?? "";
  const kind = searchParams.get("kind") ?? "";
  const favoritesOnly = searchParams.get("favorites") === "1";
  const sort = searchParams.get("sort") ?? "updated";
  const view = searchParams.get("view") ?? "list";

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (
      value === "" ||
      (key === "sort" && value === "updated") ||
      (key === "view" && value === "list")
    ) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  function resetFilters() {
    const next = new URLSearchParams(searchParams.toString());
    for (const key of ["q", "section", "tag", "kind", "favorites"]) {
      next.delete(key);
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  const sections = useMemo(
    () =>
      [
        ...new Map(
          symbols
            .filter((s) => s.section)
            .map((s) => [
              s.section?.name ?? "",
              {
                name: s.section?.name ?? "",
                color: s.section?.color ?? null,
              },
            ]),
        ).values(),
      ].sort((a, b) => a.name.localeCompare(b.name, "ru")),
    [symbols],
  );

  const tags = useMemo(
    () =>
      [...new Set(symbols.flatMap((s) => s.tags))].sort((a, b) =>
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

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = symbols.filter((symbol) => {
      if (section && symbol.section?.name !== section) return false;
      if (tag && !symbol.tags.includes(tag)) return false;
      if (kind && symbol.kind !== kind) return false;
      if (favoritesOnly && !symbol.is_favorite) return false;
      if (!needle) return true;
      return (
        symbol.name.toLowerCase().includes(needle) ||
        symbol.latex.toLowerCase().includes(needle) ||
        symbol.aliases.some((alias) => alias.toLowerCase().includes(needle))
      );
    });
    if (sort === "name") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name, "ru"));
    }
    return filtered;
  }, [symbols, q, section, tag, kind, favoritesOnly, sort]);

  const activeFilterCount = [
    q,
    section,
    tag,
    kind,
    favoritesOnly ? "1" : "",
  ].filter(Boolean).length;
  const hasFilters = activeFilterCount > 0;

  const activeChips: { key: string; label: string; clear: () => void }[] = [];
  if (q) {
    activeChips.push({
      key: "q",
      label: `Поиск: ${q}`,
      clear: () => setParam("q", ""),
    });
  }
  if (section) {
    activeChips.push({
      key: "section",
      label: `Раздел: ${section}`,
      clear: () => setParam("section", ""),
    });
  }
  if (tag) {
    activeChips.push({
      key: "tag",
      label: `Тег: ${tag}`,
      clear: () => setParam("tag", ""),
    });
  }
  if (kind) {
    activeChips.push({
      key: "kind",
      label: `Тип: ${
        symbolKindLabels[kind as keyof typeof symbolKindLabels] ?? kind
      }`,
      clear: () => setParam("kind", ""),
    });
  }
  if (favoritesOnly) {
    activeChips.push({
      key: "favorites",
      label: "Избранное",
      clear: () => setParam("favorites", ""),
    });
  }

  function renderFilterPanel(searchId: string) {
    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <label
            htmlFor={searchId}
            className="block text-xs font-semibold uppercase tracking-wide text-zinc-500"
          >
            Поиск
          </label>
          <input
            id={searchId}
            type="search"
            value={q}
            onChange={(event) => setParam("q", event.target.value)}
            placeholder="Название, синоним, LaTeX…"
            className="w-full rounded-md border border-zinc-300 bg-transparent px-2.5 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
          />
        </div>

        <div className="space-y-0.5">
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Раздел
          </p>
          <button
            type="button"
            onClick={() => setParam("section", "")}
            aria-pressed={!section}
            className={filterItemClass(!section)}
          >
            <span>Все разделы</span>
            <span className="text-xs tabular-nums text-zinc-500">
              {symbols.length}
            </span>
          </button>
          {sections.map((item) => {
            const active = section === item.name;
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => setParam("section", active ? "" : item.name)}
                aria-pressed={active}
                className={filterItemClass(active)}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color ?? "#a1a1aa" }}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="text-xs tabular-nums text-zinc-500">
                  {sectionCounts.get(item.name) ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-0.5">
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Тип
          </p>
          <button
            type="button"
            onClick={() => setParam("kind", "")}
            aria-pressed={!kind}
            className={filterItemClass(!kind)}
          >
            <span>Все типы</span>
            <span className="text-xs tabular-nums text-zinc-500">
              {symbols.length}
            </span>
          </button>
          {symbolKinds.map((item) => {
            const active = kind === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setParam("kind", active ? "" : item)}
                aria-pressed={active}
                className={filterItemClass(active)}
              >
                <span>{symbolKindLabels[item]}</span>
                <span className="text-xs tabular-nums text-zinc-500">
                  {kindCounts.get(item) ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-0.5">
          <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Теги
          </p>
          <button
            type="button"
            onClick={() => setParam("tag", "")}
            aria-pressed={!tag}
            className={filterItemClass(!tag)}
          >
            <span>Все теги</span>
            <span className="text-xs tabular-nums text-zinc-500">
              {tags.length}
            </span>
          </button>
          {tags.length > 0 ? (
            <div className="max-h-64 space-y-0.5 overflow-y-auto">
              {tags.map((name) => {
                const active = tag === name;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setParam("tag", active ? "" : name)}
                    aria-pressed={active}
                    className={filterItemClass(active)}
                  >
                    <span className="truncate">{name}</span>
                    <span className="text-xs tabular-nums text-zinc-500">
                      {tagCounts.get(name) ?? 0}
                    </span>
                  </button>
                );
              })}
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
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sort}
              onChange={(event) => setParam("sort", event.target.value)}
              aria-label="Сортировка"
              className={controlClass}
            >
              <option value="updated">Сначала изменённые</option>
              <option value="name">По названию</option>
            </select>
            <div className="flex overflow-hidden rounded-md border border-zinc-300 dark:border-zinc-700">
              {(["list", "cards"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setParam("view", mode)}
                  aria-pressed={view === mode}
                  className={`px-3 py-1.5 text-sm ${
                    view === mode
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  {mode === "list" ? "Список" : "Карточки"}
                </button>
              ))}
            </div>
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
            {hasFilters ? "Ничего не найдено." : "Пока нет символов."}
          </p>
        ) : view === "cards" ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {visible.map((symbol) => (
              <li
                key={symbol.id}
                className="relative rounded-lg border border-zinc-200 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                <Link
                  href={`/w/${workspaceSlug}/symbols/${symbol.id}`}
                  className="flex h-full flex-col gap-3 p-4 pr-16"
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
                {canEdit && <EditLink slug={workspaceSlug} id={symbol.id} />}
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
                  className="block p-4 pr-24"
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
                {canEdit && <EditLink slug={workspaceSlug} id={symbol.id} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function EditLink({ slug, id }: { slug: string; id: string }) {
  return (
    <Link
      href={`/w/${slug}/symbols/${id}/edit`}
      className="absolute right-4 top-4 text-sm underline"
    >
      Изменить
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
