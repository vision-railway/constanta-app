"use client";

import { useState } from "react";
import { removeSymbolFromCollection } from "@/app/actions/collections";
import {
  type CollectionBrowserSymbol,
  CollectionSymbolBrowser,
} from "@/components/collection-symbol-browser";
import { TrashIcon } from "@/components/icons";
import type { SectionOption } from "@/components/section-select";
import { SymbolDetail } from "@/components/symbol-detail";
import {
  SymbolFormDialog,
  type SymbolFormSymbol,
} from "@/components/symbol-form";
import type { CollectionSymbolFilters } from "@/lib/collection-symbol-filters";
import type { CollectionOption } from "@/lib/collections";

export type CollectionSymbolRow = CollectionBrowserSymbol & {
  section_id: number | null;
};

export function CollectionSymbolList({
  workspaceId,
  collectionId,
  canEdit,
  symbols,
  collections,
  collectionIdsBySymbol,
  sections,
  availableTags,
  initialFilters,
}: {
  workspaceId: number;
  collectionId: number;
  canEdit: boolean;
  symbols: CollectionSymbolRow[];
  collections: CollectionOption[];
  collectionIdsBySymbol: Record<number, number[]>;
  sections: SectionOption[];
  availableTags: { id: number; name: string }[];
  initialFilters: CollectionSymbolFilters;
}) {
  const [editSymbolId, setEditSymbolId] = useState<number | null>(null);
  const editSource = editSymbolId
    ? symbols.find((symbol) => symbol.id === editSymbolId)
    : undefined;
  const editSymbol: SymbolFormSymbol | undefined = editSource
    ? {
        id: editSource.id,
        name: editSource.name,
        latex: editSource.latex,
        kind: editSource.kind ?? "",
        value: editSource.value ?? "",
        unit: editSource.unit ?? "",
        notes_md: editSource.notes_md,
        section_id: editSource.section_id?.toString() ?? "",
        aliases: editSource.aliases.join(", "),
        tagNames: editSource.tags,
      }
    : undefined;

  return (
    <>
      <CollectionSymbolBrowser
        symbols={symbols}
        initialFilters={initialFilters}
        sectionFilters={sections}
        tagFilters={availableTags}
        renderActions={
          canEdit
            ? (symbol) => (
                <form action={removeSymbolFromCollection}>
                  <input
                    type="hidden"
                    name="workspace_id"
                    value={workspaceId}
                  />
                  <input
                    type="hidden"
                    name="collection_id"
                    value={collectionId}
                  />
                  <input type="hidden" name="symbol_id" value={symbol.id} />
                  <button
                    type="submit"
                    aria-label={`Убрать ${symbol.name} из коллекции`}
                    title="Убрать из коллекции"
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 dark:text-zinc-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <TrashIcon />
                  </button>
                </form>
              )
            : undefined
        }
        renderDetail={(symbol, close) => (
          <SymbolDetail
            symbol={symbol}
            workspaceId={workspaceId}
            canEdit={canEdit}
            collections={collections}
            collectionIds={collectionIdsBySymbol[symbol.id] ?? []}
            onEdit={() => setEditSymbolId(symbol.id)}
            onDeleted={close}
          />
        )}
      />
      {editSymbol && (
        <SymbolFormDialog
          title="Редактирование символа"
          subtitle={editSymbol.name}
          workspaceId={workspaceId}
          sections={sections}
          availableTags={availableTags}
          symbol={editSymbol}
          onClose={() => setEditSymbolId(null)}
        />
      )}
    </>
  );
}
