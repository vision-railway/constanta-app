"use client";

import { CollectionPickerButton } from "@/components/collection-picker";
import { CollectionSymbolBrowser } from "@/components/collection-symbol-browser";
import type { SectionOption } from "@/components/section-select";
import { SymbolDetail } from "@/components/symbol-detail";
import type { SymbolListItem } from "@/components/symbol-list";
import type { CollectionSymbolFilters } from "@/lib/collection-symbol-filters";
import type { CollectionOption } from "@/lib/collections";

export type PublicCollectionSymbol = SymbolListItem & {
  aliases: string[];
  notes_md: string;
  created_at: string;
  updated_at: string;
  position: number;
  initialCollectionIds: string[];
  alreadyImported: boolean;
};

export function PublicCollectionSymbols({
  symbols,
  canCopy,
  collections,
  sections,
  initialFilters,
}: {
  symbols: PublicCollectionSymbol[];
  canCopy: boolean;
  collections: CollectionOption[];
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
                collections={collections}
                sections={sections}
                initialIds={symbol.initialCollectionIds}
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
                collections={collections}
                sections={sections}
                initialIds={symbol.initialCollectionIds}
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
