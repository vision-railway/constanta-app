"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { Latex } from "@/components/math";
import { symbolKindLabels } from "@/lib/validation/symbols";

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
};

const controlClass =
  "rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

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

  const sections = useMemo(
    () =>
      [
        ...new Set(symbols.map((s) => s.section?.name).filter(Boolean)),
      ].sort() as string[],
    [symbols],
  );
  const tags = useMemo(
    () => [...new Set(symbols.flatMap((s) => s.tags))].sort(),
    [symbols],
  );

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = symbols.filter((symbol) => {
      if (section && symbol.section?.name !== section) return false;
      if (tag && !symbol.tags.includes(tag)) return false;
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
  }, [symbols, q, section, tag, sort]);

  const hasFilters = Boolean(q || section || tag);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={q}
          onChange={(event) => setParam("q", event.target.value)}
          placeholder="Поиск по названию, синониму, LaTeX…"
          aria-label="Поиск символов"
          className={`${controlClass} min-w-48 flex-1`}
        />
        <select
          value={section}
          onChange={(event) => setParam("section", event.target.value)}
          aria-label="Раздел"
          className={controlClass}
        >
          <option value="">Все разделы</option>
          {sections.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <select
          value={tag}
          onChange={(event) => setParam("tag", event.target.value)}
          aria-label="Тег"
          className={controlClass}
        >
          <option value="">Все теги</option>
          {tags.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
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
                  <p className="font-medium">{symbol.name}</p>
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
                    <p className="font-medium">{symbol.name}</p>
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
