"use client";

import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import type { FilterOption } from "@/components/checkbox-filter-list";
import { FilterSearchInput } from "@/components/filter-search-input";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";

export function DropdownMultiSelect({
  items,
  selected,
  allLabel,
  allCount,
  onChange,
  placeholder,
  searchPlaceholder,
}: {
  items: readonly FilterOption[];
  selected: readonly string[];
  allLabel: string;
  allCount: number;
  onChange: (next: string[]) => void;
  placeholder: string;
  searchPlaceholder: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  // "All" is explicit: manually selecting every option must not check it.
  const [allChecked, setAllChecked] = useState(false);
  const [position, setPosition] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase("ru");
    if (!needle) return items;
    return items.filter((item) =>
      item.label.toLocaleLowerCase("ru").includes(needle),
    );
  }, [items, search]);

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

  const names = selected.map(
    (value) => items.find((item) => item.value === value)?.label ?? value,
  );
  const triggerLabel =
    selected.length === 0
      ? placeholder
      : selected.length <= 2
        ? names.join(", ")
        : `Выбрано: ${selected.length}`;

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }

    function updatePosition() {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const openAbove = spaceBelow < 300 && spaceAbove > spaceBelow;
      setPosition({
        left: rect.left,
        width: rect.width,
        ...(openAbove
          ? { bottom: window.innerHeight - rect.top + 8 }
          : { top: rect.bottom + 8 }),
      });
    }

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        !containerRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    }
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggle(value: string, checked: boolean) {
    setAllChecked(false);
    onChange(
      checked
        ? [...selected, value]
        : selected.filter((item) => item !== value),
    );
  }

  function onSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, filtered.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = filtered[activeIndex];
      if (!item) return;
      const checked = selectedSet.has(item.value);
      if (item.count === 0 && !checked) return;
      toggle(item.value, !checked);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          setOpen((value) => !value);
          setSearch("");
          setActiveIndex(0);
        }}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-filter-surface px-3 text-left text-sm outline-none transition-colors hover:bg-filter-hover focus-visible:ring-2 focus-visible:ring-accent ${
          selected.length > 0 ? "border-accent/60" : "border-filter-line"
        }`}
      >
        <span className="min-w-0 truncate">{triggerLabel}</span>
        <ChevronDownIcon
          className={`size-4 shrink-0 text-zinc-500 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open &&
        position &&
        createPortal(
          <div
            ref={panelRef}
            style={{
              top: position.top,
              bottom: position.bottom,
              left: position.left,
              width: position.width,
            }}
            className="filter-pop-in fixed z-[60] rounded-xl border border-filter-line bg-filter-panel p-2.5 shadow-xl shadow-black/20"
          >
            <FilterSearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setActiveIndex(0);
              }}
              onKeyDown={onSearchKeyDown}
              placeholder={searchPlaceholder}
              label={`Поиск: ${placeholder}`}
              inputRef={searchRef}
            />

            <div
              id={listId}
              role="listbox"
              aria-multiselectable="true"
              aria-label={placeholder}
              className="custom-scroll mt-2 max-h-72 space-y-0.5 overflow-y-auto overscroll-contain pr-1"
            >
              {search.trim() === "" && (
                <DropdownRow
                  label={allLabel}
                  count={allCount}
                  checked={allActive}
                  highlighted={allActive}
                  disabled={items.length === 0}
                  onToggle={toggleAll}
                />
              )}
              {filtered.map((item, index) => {
                const checked = selectedSet.has(item.value);
                const disabled = item.count === 0 && !checked;
                return (
                  <DropdownRow
                    key={item.value}
                    id={`${listId}-${index}`}
                    label={item.label}
                    count={item.count}
                    icon={item.icon}
                    checked={checked}
                    disabled={disabled}
                    muted={item.count === 0}
                    active={index === activeIndex}
                    onMouseEnter={() => setActiveIndex(index)}
                    onToggle={() => toggle(item.value, !checked)}
                  />
                );
              })}
              {filtered.length === 0 && (
                <p className="px-2 py-3 text-xs text-zinc-500">
                  Ничего не найдено
                </p>
              )}
            </div>

            {selected.length > 0 && (
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-filter-line px-1 pt-2">
                <span className="text-xs text-zinc-500">
                  Выбрано: {selected.length}
                </span>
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
              </div>
            )}
          </div>,
          document.body,
        )}
      <span className="sr-only" aria-live="polite">
        {open ? `${triggerLabel}. Выбрано: ${selected.length}` : ""}
      </span>
    </div>
  );
}

function DropdownRow({
  id,
  label,
  count,
  icon,
  checked,
  disabled = false,
  muted = false,
  highlighted = false,
  active = false,
  onToggle,
  onMouseEnter,
}: {
  id?: string;
  label: string;
  count: number;
  icon?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  muted?: boolean;
  highlighted?: boolean;
  active?: boolean;
  onToggle: () => void;
  onMouseEnter?: () => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="option"
      aria-selected={checked}
      aria-disabled={disabled}
      disabled={disabled}
      onClick={onToggle}
      onMouseEnter={onMouseEnter}
      className={`flex min-h-8 w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
        disabled ? "cursor-not-allowed" : "cursor-pointer hover:bg-filter-hover"
      } ${highlighted ? "bg-filter-active" : ""} ${
        active ? "bg-filter-hover" : ""
      } ${muted ? "opacity-50" : ""}`}
    >
      <span
        aria-hidden="true"
        className={`inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] border text-transparent transition-colors ${
          checked
            ? "border-accent bg-accent text-white"
            : "border-zinc-400/80 bg-transparent"
        }`}
      >
        <CheckIcon className="size-3" />
      </span>
      {icon && <span className="shrink-0 text-zinc-500">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className="shrink-0 text-xs tabular-nums text-zinc-500">
        ({count})
      </span>
    </button>
  );
}
