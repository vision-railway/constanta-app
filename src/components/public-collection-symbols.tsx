"use client";

import { useMemo, useState } from "react";
import { CollectionPickerButton } from "@/components/collection-picker";
import { Dialog } from "@/components/dialog";
import type { SectionOption } from "@/components/section-select";
import { SymbolDetail } from "@/components/symbol-detail";
import { SymbolList, type SymbolListItem } from "@/components/symbol-list";
import { SymbolToolbar } from "@/components/symbol-toolbar";
import type { CollectionOption } from "@/lib/collections";
import {
  defaultSortDirection,
  type SortDirection,
  type SymbolSortField,
  type SymbolViewMode,
  sortSymbols,
} from "@/lib/symbol-display";

export type PublicCollectionSymbol = SymbolListItem & {
  aliases: string[];
  notes_md: string;
  created_at: string;
  updated_at: string;
  position: number;
  initialCollectionIds: string[];
  alreadyImported: boolean;
};

const sortOptions: { value: SymbolSortField; label: string }[] = [
  { value: "position", label: "По порядку" },
  { value: "updated", label: "По дате изменения" },
  { value: "created", label: "По дате добавления" },
  { value: "name", label: "По названию" },
];

export function PublicCollectionSymbols({
  symbols,
  canCopy,
  collections,
  sections,
  initialView,
  initialSort,
  initialDirection,
}: {
  symbols: PublicCollectionSymbol[];
  canCopy: boolean;
  collections: CollectionOption[];
  sections: SectionOption[];
  initialView: SymbolViewMode;
  initialSort: SymbolSortField;
  initialDirection: SortDirection;
}) {
  const [view, setView] = useState(initialView);
  const [sort, setSort] = useState(initialSort);
  const [direction, setDirection] = useState(initialDirection);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = selectedId
    ? symbols.find((symbol) => symbol.id === selectedId)
    : undefined;
  const sorted = useMemo(
    () => sortSymbols(symbols, sort, direction),
    [symbols, sort, direction],
  );

  function syncQuery(next: {
    view: SymbolViewMode;
    sort: SymbolSortField;
    direction: SortDirection;
  }) {
    const params = new URLSearchParams(window.location.search);
    if (next.view === "list") params.delete("view");
    else params.set("view", next.view);
    if (next.sort === "position") params.delete("sort");
    else params.set("sort", next.sort);
    if (next.direction === defaultSortDirection(next.sort)) {
      params.delete("dir");
    } else {
      params.set("dir", next.direction);
    }
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      query ? `${window.location.pathname}?${query}` : window.location.pathname,
    );
  }

  return (
    <>
      <div className="space-y-4">
        <SymbolToolbar
          countLabel={
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Символов: {symbols.length}
            </p>
          }
          sort={sort}
          sortOptions={sortOptions}
          direction={direction}
          onSortChange={(nextSort) => {
            const nextDirection = defaultSortDirection(nextSort);
            setSort(nextSort);
            setDirection(nextDirection);
            syncQuery({ view, sort: nextSort, direction: nextDirection });
          }}
          onDirectionToggle={() => {
            const nextDirection = direction === "asc" ? "desc" : "asc";
            setDirection(nextDirection);
            syncQuery({ view, sort, direction: nextDirection });
          }}
          view={view}
          onViewChange={(nextView) => {
            setView(nextView);
            syncQuery({ view: nextView, sort, direction });
          }}
        />
        <SymbolList
          symbols={sorted}
          view={view}
          onSelect={(symbol) => setSelectedId(symbol.id)}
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
        />
      </div>
      {selected && (
        <Dialog
          onClose={() => setSelectedId(null)}
          panelClassName="max-w-2xl pt-12"
        >
          <SymbolDetail
            symbol={selected}
            actions={
              canCopy ? (
                <CollectionPickerButton
                  symbolId={selected.id}
                  mode="import"
                  collections={collections}
                  sections={sections}
                  initialIds={selected.initialCollectionIds}
                  alreadyImported={selected.alreadyImported}
                  variant="button"
                />
              ) : undefined
            }
          />
        </Dialog>
      )}
    </>
  );
}
