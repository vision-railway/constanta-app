import type { ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";
import { FitLatex } from "@/components/fit-latex";
import { SymbolKindIcon } from "@/components/symbol-kind-icon";
import { symbolKindLabels, type symbolKinds } from "@/lib/validation/symbols";

type SymbolKind = (typeof symbolKinds)[number];

export type CardSymbol = {
  latex: string;
  name: string;
  kind: SymbolKind | null;
  value: string | null;
  unit: string | null;
  section: { name: string; color: string | null } | null;
  tags: string[];
};

export function SymbolCard({
  symbol,
  onSelect,
  actions,
}: {
  symbol: CardSymbol;
  onSelect: () => void;
  actions?: ReactNode;
}) {
  return (
    <li className="relative flex flex-col rounded-lg border border-zinc-200 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900">
      <button
        type="button"
        onClick={onSelect}
        className="flex flex-1 flex-col gap-3 p-4 pr-24 text-left"
      >
        <FitLatex
          latex={symbol.latex}
          className="text-xl"
          frameClassName="h-24 w-full"
        />
        <div className="space-y-1">
          <p className="font-medium">{symbol.name}</p>
          <SymbolMeta symbol={symbol} />
        </div>
      </button>
      <SymbolLatexCode symbol={symbol} className="mx-4 mb-4" />
      {actions && (
        <div className="absolute right-3 top-3 flex items-center gap-1">
          {actions}
        </div>
      )}
    </li>
  );
}

export function SymbolLatexCode({
  symbol,
  className = "",
}: {
  symbol: Pick<CardSymbol, "latex" | "name">;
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
        className="bg-white dark:bg-zinc-800"
      />
    </div>
  );
}

export function SymbolMeta({ symbol }: { symbol: CardSymbol }) {
  return (
    <>
      {(symbol.section?.name || symbol.kind) && (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-zinc-600 dark:text-zinc-400">
          {symbol.section?.name && (
            <span className="inline-flex items-center gap-1.5">
              {symbol.section.color && (
                <span
                  className="inline-block size-2 rounded-full"
                  style={{ backgroundColor: symbol.section.color }}
                />
              )}
              {symbol.section.name}
            </span>
          )}
          {symbol.section?.name && symbol.kind && (
            <span aria-hidden="true">·</span>
          )}
          {symbol.kind && (
            <span className="inline-flex items-center gap-1">
              <SymbolKindIcon kind={symbol.kind} />
              {symbolKindLabels[symbol.kind]}
            </span>
          )}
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
