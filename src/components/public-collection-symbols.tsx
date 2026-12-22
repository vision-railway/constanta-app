"use client";

import { CollectionPickerButton } from "@/components/collection-picker";
import { CollectionSymbolBrowser } from "@/components/collection-symbol-browser";
import type { SectionOption } from "@/components/section-select";
import { SymbolDetail } from "@/components/symbol-detail";
import type { SymbolListItem } from "@/components/symbol-list";
import type { CollectionSymbolFilters } from "@/lib/collection-symbol-filters";

export type PublicCollectionSymbol = SymbolListItem & {
  aliases: string[];
  notes_md: string;
  created_at: string;
  updated_at: string;
  position: number;
  alreadyImported: boolean;
};

export function PublicCollectionSymbols({
  symbols,
  canCopy,
  sections,
  initialFilters,
}: {
  symbols: PublicCollectionSymbol[];
  canCopy: boolean;
  sections: SectionOption[];
  initialFilters: CollectionSymbolFilters;
}) {
  return (
    <CollectionSymbolBrowser
      symbols={symbols}
      initialFilters={initialFilters}
      renderActions={
        canCopy
          ? (symbol) => (
              <CollectionPickerButton
                symbolId={symbol.id}
                mode="import"
                sections={sections}
                alreadyImported={symbol.alreadyImported}
              />
            )
          : undefined
      }
      renderDetail={(symbol) => (
        <SymbolDetail
          symbol={symbol}
          actions={
            canCopy ? (
              <CollectionPickerButton
                symbolId={symbol.id}
                mode="import"
                sections={sections}
                alreadyImported={symbol.alreadyImported}
                variant="button"
              />
            ) : undefined
          }
        />
      )}
    />
  );
}
