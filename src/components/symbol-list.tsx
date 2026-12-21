import type { ReactNode } from "react";
import { FitLatex } from "@/components/fit-latex";
import {
  type CardSymbol,
  SymbolCard,
  SymbolLatexCode,
  SymbolMeta,
} from "@/components/symbol-card";
import type { SymbolViewMode } from "@/lib/symbol-display";

export type SymbolListItem = CardSymbol & { id: number };

export function SymbolList<T extends SymbolListItem>({
  symbols,
  view,
  onSelect,
  renderActions,
}: {
  symbols: T[];
  view: SymbolViewMode;
  onSelect: (symbol: T) => void;
  renderActions?: (symbol: T) => ReactNode;
}) {
  if (view === "cards") {
    return (
      <ul className="grid gap-3 sm:grid-cols-2">
        {symbols.map((symbol) => (
          <SymbolCard
            key={symbol.id}
            symbol={symbol}
            onSelect={() => onSelect(symbol)}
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
            <button
              type="button"
              onClick={() => onSelect(symbol)}
              className="block w-full p-4 pr-24 text-left"
            >
              <div className="flex items-start gap-4">
                <div className="w-32 shrink-0 sm:w-48">
                  <FitLatex
                    latex={symbol.latex}
                    className="text-lg"
                    frameClassName="h-20 w-full"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">{symbol.name}</p>
                  <SymbolMeta symbol={symbol} />
                </div>
              </div>
            </button>
            <SymbolLatexCode symbol={symbol} className="mx-4 mb-4 sm:ml-56" />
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
