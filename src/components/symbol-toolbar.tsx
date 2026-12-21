"use client";

import type { ReactNode } from "react";
import { GridIcon, ListIcon } from "@/components/icons";
import { SortMenu } from "@/components/sort-menu";
import type {
  SortDirection,
  SymbolSortField,
  SymbolViewMode,
} from "@/lib/symbol-display";

export function SymbolToolbar({
  countLabel,
  sort,
  sortOptions,
  direction,
  onSortChange,
  onDirectionToggle,
  view,
  onViewChange,
}: {
  countLabel: ReactNode;
  sort: SymbolSortField;
  sortOptions: readonly { value: SymbolSortField; label: string }[];
  direction: SortDirection;
  onSortChange: (value: SymbolSortField) => void;
  onDirectionToggle: () => void;
  view: SymbolViewMode;
  onViewChange: (view: SymbolViewMode) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {countLabel}
      <div className="flex items-center gap-2">
        <SortMenu
          sort={sort}
          options={sortOptions}
          onSortChange={onSortChange}
          direction={direction}
          onDirectionToggle={onDirectionToggle}
        />

        <fieldset
          aria-label="Вид отображения"
          className="m-0 flex min-w-0 items-center gap-0.5 rounded-md border border-zinc-300 p-0.5 dark:border-zinc-700"
        >
          {(
            [
              { mode: "list", label: "Список", icon: ListIcon },
              { mode: "cards", label: "Карточки", icon: GridIcon },
            ] as const
          ).map(({ mode, label, icon: Icon }) => {
            const active = view === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={active}
                onClick={() => onViewChange(mode)}
                className={`inline-flex size-8 items-center justify-center rounded transition-colors ${
                  active
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                }`}
              >
                <Icon />
              </button>
            );
          })}
        </fieldset>
      </div>
    </div>
  );
}
