import Link from "next/link";
import type { ReactNode } from "react";
import { Latex } from "@/components/math";
import {
  type CardSymbol,
  SymbolCard,
  SymbolLatexCode,
  SymbolMeta,
} from "@/components/symbol-card";
import type { SymbolViewMode } from "@/lib/symbol-display";

export type SymbolListItem = CardSymbol & { id: string };

export function SymbolList<T extends SymbolListItem>({
  symbols,
  view,
  hrefFor,
  renderActions,
}: {
  symbols: T[];
  view: SymbolViewMode;
  hrefFor: (symbol: T) => string;
  renderActions?: (symbol: T) => ReactNode;
}) {
  if (view === "cards") {
    return (
      <ul className="grid gap-3 sm:grid-cols-2">
        {symbols.map((symbol) => (
          <SymbolCard
            key={symbol.id}
            symbol={symbol}
            href={hrefFor(symbol)}
            actions={renderActions?.(symbol)}
          />
        ))}
      </ul>
    );
  }

  return (
    <ul className="space-y-3">
      {symbols.map((symbol) => {
        const actions = renderActions?.(symbol);
        return (
          <li
            key={symbol.id}
            className="relative rounded-lg border border-zinc-200 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
          >
            <Link href={hrefFor(symbol)} className="block p-4 pr-24">
              <div className="flex items-start gap-4">
                <div className="flex w-24 shrink-0 items-center justify-center self-stretch overflow-x-auto py-1">
                  <Latex latex={symbol.latex} className="text-lg" />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">{symbol.name}</p>
                  <SymbolMeta symbol={symbol} />
                </div>
              </div>
            </Link>
            <SymbolLatexCode symbol={symbol} className="mx-4 mb-4 sm:ml-32" />
            {actions && (
              <div className="absolute right-3 top-3 flex items-center gap-1">
                {actions}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
