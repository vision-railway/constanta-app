import type { ReactNode } from "react";
import { CollectionPickerButton } from "@/components/collection-picker";
import { CopyButton } from "@/components/copy-button";
import { FitLatex } from "@/components/fit-latex";
import { PencilIcon } from "@/components/icons";
import { Markdown } from "@/components/markdown";
import { SymbolDeleteButton } from "@/components/symbol-delete-button";
import { SymbolKindIcon } from "@/components/symbol-kind-icon";
import type { CollectionOption } from "@/lib/collections";
import { symbolKindLabels, type symbolKinds } from "@/lib/validation/symbols";

export type SymbolDetailSymbol = {
  id: number;
  latex: string;
  name: string;
  aliases: string[];
  kind: (typeof symbolKinds)[number] | null;
  value: string | null;
  unit: string | null;
  notes_md: string;
  section: { name: string; color: string | null } | null;
  tags: string[];
};

export function SymbolDetail({
  symbol,
  workspaceId,
  canEdit = false,
  actions,
  collections = [],
  collectionIds = [],
  onEdit,
  onDeleted,
}: {
  symbol: SymbolDetailSymbol;
  workspaceId?: number;
  canEdit?: boolean;
  actions?: ReactNode;
  collections?: CollectionOption[];
  collectionIds?: number[];
  onEdit?: () => void;
  onDeleted?: () => void;
}) {
  const details = [
    symbol.section?.name,
    symbol.kind ? symbolKindLabels[symbol.kind] : null,
  ].filter(Boolean);
  const footer =
    actions ??
    (canEdit && workspaceId ? (
      <>
        <CollectionPickerButton
          symbolId={symbol.id}
          mode="own"
          collections={collections}
          initialIds={collectionIds}
          variant="button"
        />
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Редактировать: ${symbol.name}`}
            title="Редактировать"
            className="inline-flex size-9 items-center justify-center rounded-md bg-zinc-900 text-white transition-colors hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            <PencilIcon />
          </button>
        )}
        <SymbolDeleteButton
          workspaceId={workspaceId}
          symbolId={symbol.id}
          symbolName={symbol.name}
          className="ml-auto"
          onDeleted={onDeleted}
        />
      </>
    ) : null);

  return (
    <article className="space-y-6">
      <header className="flex flex-col items-center gap-4 text-center">
        <FitLatex
          latex={symbol.latex}
          display
          className="text-2xl [&_.katex-display]:m-0"
          frameClassName="h-44 w-full"
        />
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">{symbol.name}</h1>
          {details.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
              {symbol.section && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {symbol.section.color && (
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: symbol.section.color }}
                    />
                  )}
                  {symbol.section.name}
                </span>
              )}
              {symbol.kind && (
                <span className="inline-flex items-center gap-1">
                  <SymbolKindIcon kind={symbol.kind} />
                  {symbolKindLabels[symbol.kind]}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex w-full items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-left dark:border-zinc-800 dark:bg-zinc-950">
          <code className="min-w-0 flex-1 break-all font-mono text-xs text-zinc-700 dark:text-zinc-300">
            {symbol.latex}
          </code>
          <CopyButton text={symbol.latex} label="Копировать LaTeX" />
        </div>
      </header>

      {(symbol.value || symbol.unit) && (
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          {symbol.value && (
            <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
              <dt className="text-xs text-zinc-500">Значение</dt>
              <dd className="mt-1 flex items-start justify-between gap-3">
                <span className="min-w-0 break-words font-mono">
                  {symbol.value}
                </span>
                <CopyButton text={symbol.value} label="Копировать значение" />
              </dd>
            </div>
          )}
          {symbol.unit && (
            <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
              <dt className="text-xs text-zinc-500">Единица измерения</dt>
              <dd className="mt-1 flex items-start justify-between gap-3">
                <span className="min-w-0 break-words">{symbol.unit}</span>
                <CopyButton
                  text={symbol.unit}
                  label="Копировать единицу измерения"
                />
              </dd>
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
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-medium text-zinc-500">Заметки</h2>
            <CopyButton text={symbol.notes_md} label="Копировать заметки" />
          </div>
          <Markdown>{symbol.notes_md}</Markdown>
        </section>
      )}

      {symbol.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {symbol.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {footer && (
        <footer className="flex flex-wrap items-center gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          {footer}
        </footer>
      )}
    </article>
  );
}
