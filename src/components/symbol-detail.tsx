import Link from "next/link";
import { toggleFavorite } from "@/app/actions/favorites";
import { CopyButton } from "@/components/copy-button";
import { Markdown } from "@/components/markdown";
import { Latex } from "@/components/math";
import type { SymbolDetailData } from "@/lib/symbols";
import { symbolKindLabels } from "@/lib/validation/symbols";

export function SymbolDetail({
  symbol,
  workspaceSlug,
  canEdit,
}: {
  symbol: SymbolDetailData;
  workspaceSlug: string;
  canEdit: boolean;
}) {
  const tags = symbol.symbol_tags
    .map((item) => item.tags)
    .filter((tag) => tag !== null);
  const details = [
    symbol.sections?.name,
    symbol.kind ? symbolKindLabels[symbol.kind] : null,
  ].filter(Boolean);

  return (
    <article className="space-y-6">
      <header className="space-y-2 pr-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Latex
            latex={symbol.latex}
            display
            className="min-w-0 text-xl [&_.katex-display]:m-0 [&_.katex-display]:text-left"
          />
          <CopyButton text={symbol.latex} />
        </div>
        <h1 className="text-2xl font-semibold">{symbol.name}</h1>
        {details.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
            {symbol.sections && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {symbol.sections.color && (
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: symbol.sections.color }}
                  />
                )}
                {symbol.sections.name}
              </span>
            )}
            {symbol.kind && <span>{symbolKindLabels[symbol.kind]}</span>}
          </div>
        )}
      </header>

      {(symbol.value || symbol.unit) && (
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {symbol.value && (
            <div>
              <dt className="text-zinc-500">Значение</dt>
              <dd className="font-mono">{symbol.value}</dd>
            </div>
          )}
          {symbol.unit && (
            <div>
              <dt className="text-zinc-500">Единица измерения</dt>
              <dd>{symbol.unit}</dd>
            </div>
          )}
        </dl>
      )}

      {symbol.aliases.length > 0 && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Синонимы: {symbol.aliases.join(", ")}
        </p>
      )}

      {symbol.notes_md && (
        <section className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <Markdown>{symbol.notes_md}</Markdown>
        </section>
      )}

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag.name}
              className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}

      <footer className="flex flex-wrap items-center gap-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <form action={toggleFavorite}>
          <input type="hidden" name="symbol_id" value={symbol.id} />
          <input type="hidden" name="workspace_slug" value={workspaceSlug} />
          <button
            type="submit"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            {symbol.is_favorite ? "★ В избранном" : "☆ В избранное"}
          </button>
        </form>
        {canEdit && (
          <Link
            href={`/w/${workspaceSlug}/symbols/${symbol.id}/edit`}
            className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Изменить
          </Link>
        )}
      </footer>
    </article>
  );
}
