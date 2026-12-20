"use client";

import type { KeyboardEvent, Ref } from "react";
import { SearchIcon, XIcon } from "@/components/icons";

export function FilterSearchInput({
  value,
  onChange,
  placeholder,
  label,
  inputRef,
  onKeyDown,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  inputRef?: Ref<HTMLInputElement>;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
}) {
  return (
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={label}
        ref={inputRef}
        autoComplete="off"
        className="h-9 w-full rounded-lg border border-filter-line bg-filter-surface pl-8 pr-8 text-sm text-current outline-none transition-colors placeholder:text-zinc-500 focus:border-accent focus:ring-2 focus:ring-accent/20"
      />
      {value !== "" && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Очистить поле"
          className="absolute right-1.5 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-filter-hover hover:text-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <XIcon className="size-3.5" />
        </button>
      )}
    </div>
  );
}
