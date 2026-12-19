"use client";

import { type KeyboardEvent, useId, useMemo, useState } from "react";

export function TagPicker({
  id,
  value,
  available,
  onChange,
}: {
  id: string;
  value: string[];
  available: string[];
  onChange: (names: string[]) => void;
}) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [limitError, setLimitError] = useState(false);

  const selectedLower = useMemo(
    () => new Set(value.map((name) => name.toLowerCase())),
    [value],
  );

  const trimmed = query.trim();

  const suggestions = useMemo(() => {
    const needle = trimmed.toLowerCase();
    return available
      .filter(
        (name) =>
          !selectedLower.has(name.toLowerCase()) &&
          (!needle || name.toLowerCase().includes(needle)),
      )
      .slice(0, 8);
  }, [available, selectedLower, trimmed]);

  const exactMatch =
    trimmed.length > 0 &&
    (selectedLower.has(trimmed.toLowerCase()) ||
      available.some((name) => name.toLowerCase() === trimmed.toLowerCase()));
  const canCreate = trimmed.length > 0 && !exactMatch;

  function addTag(raw: string) {
    const name = raw.trim().replace(/\s+/g, " ");
    if (!name) return;
    const lower = name.toLowerCase();
    if (selectedLower.has(lower)) {
      setQuery("");
      setOpen(false);
      return;
    }
    if (value.length >= 20) {
      setLimitError(true);
      setQuery("");
      return;
    }
    const existing = available.find(
      (tagName) => tagName.toLowerCase() === lower,
    );
    onChange([...value, existing ?? name]);
    setQuery("");
    setLimitError(false);
    setOpen(false);
  }

  function removeTag(name: string) {
    onChange(value.filter((tagName) => tagName !== name));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      if (query.trim()) {
        event.preventDefault();
        addTag(query);
      }
      return;
    }
    if (event.key === "Backspace" && !query && value.length > 0) {
      removeTag(value[value.length - 1]);
      return;
    }
    if (event.key === "Escape") {
      setQuery("");
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <div className="rounded-md border border-zinc-300 bg-transparent px-2 py-1.5 focus-within:border-zinc-500 dark:border-zinc-700">
        <div className="flex flex-wrap items-center gap-1.5">
          {value.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {name}
              <button
                type="button"
                onClick={() => removeTag(name)}
                aria-label={`Убрать тег ${name}`}
                className="rounded-full px-0.5 leading-none text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                ×
              </button>
            </span>
          ))}
          <input
            id={id}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            value={query}
            maxLength={100}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
              setLimitError(false);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => {
              if (query.trim()) {
                addTag(query);
              } else {
                setOpen(false);
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder={value.length === 0 ? "Начните вводить тег…" : ""}
            className="min-w-24 flex-1 bg-transparent px-1 py-0.5 text-sm outline-none"
          />
        </div>
      </div>

      {value.map((name) => (
        <input key={name} type="hidden" name="tag_names" value={name} />
      ))}

      {open && (suggestions.length > 0 || canCreate) && (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 z-20 mt-1 max-h-56 overflow-y-auto rounded-md border border-zinc-200 bg-white p-1 text-zinc-900 shadow-lg dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        >
          {suggestions.map((name) => (
            <button
              key={name}
              type="button"
              role="option"
              aria-selected={false}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => addTag(name)}
              className="w-full rounded px-2 py-1.5 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {name}
            </button>
          ))}
          {canCreate && (
            <button
              type="button"
              role="option"
              aria-selected={false}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => addTag(trimmed)}
              className="w-full rounded px-2 py-1.5 text-left text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Создать «{trimmed}»
            </button>
          )}
        </div>
      )}

      {limitError && (
        <p className="mt-1 text-sm text-red-600">Не более 20 тегов.</p>
      )}
    </div>
  );
}
