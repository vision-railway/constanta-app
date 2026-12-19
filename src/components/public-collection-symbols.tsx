"use client";

import { useMemo, useState } from "react";
import { CollectionPickerButton } from "@/components/collection-picker";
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
  workspaceSlug,
  collectionSlug,
  fromQuery,
  symbols,
  canCopy,
  collections,
  initialView,
  initialSort,
  initialDirection,
}: {
  workspaceSlug: string;
  collectionSlug: string;
  fromQuery: string;
  symbols: PublicCollectionSymbol[];
  canCopy: boolean;
  collections: CollectionOption[];
  initialView: SymbolViewMode;
  initialSort: SymbolSortField;
  initialDirection: SortDirection;
}) {
  const [view, setView] = useState(initialView);
  const [sort, setSort] = useState(initialSort);
  const [direction, setDirection] = useState(initialDirection);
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
        hrefFor={(symbol) =>
          `/c/${workspaceSlug}/${collectionSlug}/symbols/${symbol.id}${fromQuery}`
        }
        renderActions={
          canCopy
            ? (symbol) => (
                <CollectionPickerButton
                  symbolId={symbol.id}
                  mode="import"
                  collections={collections}
                  initialIds={symbol.initialCollectionIds}
                  alreadyImported={symbol.alreadyImported}
                />
              )
            : undefined
        }
      />
    </div>
  );
}
