"use client";

import type { ReactNode } from "react";
import { type CardSymbol, SymbolCard } from "@/components/symbol-card";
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
  return (
    <ul
      className={view === "cards" ? "grid gap-3 sm:grid-cols-2" : "space-y-2"}
    >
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
