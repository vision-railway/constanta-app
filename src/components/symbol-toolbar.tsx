"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  GridIcon,
  ListIcon,
  SortIcon,
} from "@/components/icons";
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
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sortOpen) return;

    function onPointerDown(event: PointerEvent) {
      if (!sortRef.current?.contains(event.target as Node)) {
        setSortOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSortOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sortOpen]);

  const sortLabel =
    sortOptions.find((option) => option.value === sort)?.label ?? "";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {countLabel}
      <div className="flex items-center gap-2">
        <div ref={sortRef} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={sortOpen}
            aria-label={`Сортировка: ${sortLabel}`}
            title={`Сортировка: ${sortLabel}`}
            onClick={() => setSortOpen((open) => !open)}
            className={`inline-flex size-9 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 ${
              sortOpen
                ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
                : ""
            }`}
          >
            <SortIcon />
          </button>
          {sortOpen && (
            <div
              role="menu"
              aria-label="Сортировка"
              className="absolute right-0 z-20 mt-1 w-56 rounded-lg border border-zinc-200 bg-white p-1 text-zinc-900 shadow-lg dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {sortOptions.map((option) => {
                const active = sort === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onSortChange(option.value);
                      setSortOpen(false);
                    }}
                    className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
                      active ? "font-medium" : ""
                    }`}
                  >
                    <span className="flex size-4 shrink-0 items-center justify-center">
                      {active && <CheckIcon />}
                    </span>
                    {option.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onDirectionToggle}
          aria-label={`Направление сортировки: ${
            direction === "asc" ? "по возрастанию" : "по убыванию"
          }`}
          title={direction === "asc" ? "По возрастанию" : "По убыванию"}
          className="inline-flex size-9 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          {direction === "asc" ? <ArrowUpIcon /> : <ArrowDownIcon />}
        </button>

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
