"use client";

import { type ReactNode, useEffect, useId, useMemo, useState } from "react";
import { FilterSearchInput } from "@/components/filter-search-input";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";

export type FilterOption = {
  value: string;
  label: string;
  count: number;
  color?: string | null;
  icon?: ReactNode;
};

export function CheckboxFilterList({
  items,
  selected,
  allLabel,
  allCount,
  onChange,
  searchable = true,
  searchThreshold = 8,
  visibleLimit = 7,
  searchPlaceholder = "Найти в списке",
}: {
  items: readonly FilterOption[];
  selected: readonly string[];
  allLabel: string;
  allCount: number;
  onChange: (next: string[]) => void;
  searchable?: boolean;
  searchThreshold?: number;
  visibleLimit?: number;
  searchPlaceholder?: string;
}) {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(false);
  // "All" is explicit: manually selecting every option must not check it.
  const [allChecked, setAllChecked] = useState(false);
  const idPrefix = useId();
  const showSearch = searchable && items.length > searchThreshold;
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const allItemsSelected =
    items.length > 0 && items.every((item) => selectedSet.has(item.value));
  const allActive = allChecked && allItemsSelected;

  useEffect(() => {
    if (!allActive) setAllChecked(false);
  }, [allActive]);

  function toggleAll() {
    if (allActive) {
      setAllChecked(false);
      onChange([]);
    } else {
      setAllChecked(true);
      onChange(items.map((item) => item.value));
    }
  }

  const filtered = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase("ru");
    if (!needle) return items;
    return items.filter((item) =>
      item.label.toLocaleLowerCase("ru").includes(needle),
    );
  }, [items, search]);

  const shown = expanded ? filtered : filtered.slice(0, visibleLimit);
  const hasMore = filtered.length > visibleLimit;
  const scrollable = expanded && hasMore;

  function toggle(value: string, checked: boolean) {
    setAllChecked(false);
    onChange(
      checked
        ? [...selected, value]
        : selected.filter((item) => item !== value),
    );
  }

  return (
    <div>
      {showSearch && (
        <div className="mb-2">
          <FilterSearchInput
            value={search}
            onChange={setSearch}
            placeholder={searchPlaceholder}
            label={`${allLabel}: поиск по списку`}
          />
        </div>
      )}

      <div
        className={`space-y-0.5 ${
          scrollable
            ? "custom-scroll max-h-80 overflow-y-auto overscroll-contain pr-1"
            : ""
        }`}
      >
        <FilterCheckboxRow
          id={`${idPrefix}-all`}
          label={allLabel}
          count={allCount}
          checked={allActive}
          highlighted={allActive}
          disabled={items.length === 0}
          onChange={toggleAll}
        />
        {shown.map((item) => {
          const checked = selectedSet.has(item.value);
          const disabled = item.count === 0 && !checked;
          return (
            <FilterCheckboxRow
              key={item.value}
              id={`${idPrefix}-${item.value}`}
              label={item.label}
              count={item.count}
              color={item.color}
              icon={item.icon}
              checked={checked}
              disabled={disabled}
              muted={item.count === 0}
              onChange={(next) => toggle(item.value, next)}
            />
          );
        })}
      </div>

      {filtered.length === 0 && search.trim() !== "" && (
        <p className="px-1 py-2 text-xs text-zinc-500">Ничего не найдено</p>
      )}

      {(hasMore || selected.length > 0) && (
        <div className="mt-2 flex items-center justify-between gap-2 px-1">
          {hasMore ? (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
              className="inline-flex items-center gap-1 rounded-md text-xs font-medium text-accent-text transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {expanded ? "Свернуть" : "Показать всё"}
              <ChevronDownIcon
                className={`size-3.5 transition-transform duration-150 ${
                  expanded ? "rotate-180" : ""
                }`}
              />
            </button>
          ) : (
            <span />
          )}
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setAllChecked(false);
                onChange([]);
              }}
              className="rounded-md text-xs font-medium text-danger transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
            >
              Сбросить
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function FilterCheckboxRow({
  id,
  label,
  count,
  color,
  icon,
  checked,
  disabled = false,
  muted = false,
  highlighted = false,
  onChange,
}: {
  id: string;
  label: string;
  count: number;
  color?: string | null;
  icon?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  muted?: boolean;
  highlighted?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      className={`flex min-h-8 items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors ${
        disabled ? "cursor-not-allowed" : "cursor-pointer hover:bg-filter-hover"
      } ${highlighted ? "bg-filter-active" : ""} ${muted ? "opacity-50" : ""}`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] border border-zinc-400/80 bg-transparent text-transparent transition-colors peer-checked:border-accent peer-checked:bg-accent peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-filter-panel"
      >
        <CheckIcon className="size-3" />
      </span>
      {color !== undefined && (
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: color ?? "#a1a1aa" }}
        />
      )}
      {icon && <span className="shrink-0 text-zinc-500">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className="shrink-0 text-xs tabular-nums text-zinc-500">
        ({count})
      </span>
    </label>
  );
}
