"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  SortIcon,
} from "@/components/icons";

const buttonClass =
  "inline-flex size-9 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

export function SortMenu<T extends string>({
  sort,
  options,
  onSortChange,
  direction,
  onDirectionToggle,
}: {
  sort: T;
  options: readonly { value: T; label: string }[];
  onSortChange: (value: T) => void;
  direction: "asc" | "desc";
  onDirectionToggle: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const sortLabel =
    options.find((option) => option.value === sort)?.label ?? "";

  return (
    <div className="flex items-center gap-2">
      <div ref={ref} className="relative">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Сортировка: ${sortLabel}`}
          title={`Сортировка: ${sortLabel}`}
          onClick={() => setOpen((value) => !value)}
          className={`${buttonClass} ${
            open
              ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
              : ""
          }`}
        >
          <SortIcon />
        </button>
        {open && (
          <div
            role="menu"
            aria-label="Сортировка"
            className="absolute right-0 z-20 mt-1 w-56 rounded-lg border border-zinc-200 bg-white p-1 text-zinc-900 shadow-lg dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {options.map((option) => {
              const active = sort === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    onSortChange(option.value);
                    setOpen(false);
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
        className={buttonClass}
      >
        {direction === "asc" ? <ArrowUpIcon /> : <ArrowDownIcon />}
      </button>
    </div>
  );
}
