"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useState } from "react";
import {
  type CollectionPickerState,
  importPublicSymbol,
  setSymbolCollections,
} from "@/app/actions/collections";
import { Dialog } from "@/components/dialog";
import { FolderPlusIcon } from "@/components/icons";
import { type SectionOption, SectionSelect } from "@/components/section-select";
import type { CollectionOption } from "@/lib/collections";

const triggerBase =
  "inline-flex items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

const selectClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

function CollectionPickerDialog({
  symbolId,
  mode,
  collections,
  sections,
  initialIds,
  alreadyImported,
  onClose,
}: {
  symbolId: number;
  mode: "own" | "import";
  collections: CollectionOption[];
  sections: SectionOption[];
  initialIds: number[];
  alreadyImported: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const action = mode === "own" ? setSymbolCollections : importPublicSymbol;
  const [state, formAction, pending] = useActionState<
    CollectionPickerState,
    FormData
  >(action, undefined);
  const [ordered] = useState(() => {
    const selected = new Set(initialIds);
    return [...collections].sort((a, b) => {
      const aSelected = selected.has(a.id);
      const bSelected = selected.has(b.id);
      if (aSelected !== bSelected) return aSelected ? -1 : 1;
      return a.name.localeCompare(b.name, "ru");
    });
  });
  const [selected, setSelected] = useState(
    () =>
      new Set(
        initialIds.filter((id) =>
          collections.some((collection) => collection.id === id),
        ),
      ),
  );
  const [sectionChoice, setSectionChoice] = useState("none");
  const titleId = useId();
  const sectionFieldId = useId();
  const showSection = mode === "import" && !alreadyImported;

  useEffect(() => {
    if (!state?.success) return;
    router.refresh();
    onClose();
  }, [state?.success, router, onClose]);

  const closeIfIdle = () => {
    if (!pending) onClose();
  };

  const toggle = (id: number, checked: boolean) => {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const title =
    mode === "own"
      ? "Добавить в коллекции"
      : alreadyImported
        ? "Коллекции символа"
        : "Скопировать символ";
  const description =
    mode === "own"
      ? "Отметьте коллекции, в которых должен быть символ."
      : alreadyImported
        ? "Символ уже в личном аккаунте. Отметьте коллекции, в которых он должен быть."
        : "Символ будет скопирован в личный аккаунт. Выберите раздел и отметьте коллекции, куда его сразу добавить, или оставьте список пустым.";
  const submitLabel =
    mode === "own" || alreadyImported ? "Сохранить" : "Скопировать";

  return (
    <Dialog
      onClose={closeIfIdle}
      labelledBy={titleId}
      panelClassName="max-w-md"
    >
      <form action={formAction} className="space-y-5">
        <input type="hidden" name="symbol_id" value={symbolId} />
        {Array.from(selected).map((id) => (
          <input key={id} type="hidden" name="collection_id" value={id} />
        ))}

        <div className="space-y-1.5 pr-8">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {description}
          </p>
        </div>

        {showSection && (
          <div className="space-y-1.5">
            <label
              htmlFor={sectionFieldId}
              className="block text-sm font-medium"
            >
              Раздел
            </label>
            <SectionSelect
              id={sectionFieldId}
              name="section_id"
              value={sectionChoice}
              options={[
                { value: "none", label: "Без раздела" },
                ...sections.map((section) => ({
                  value: String(section.id),
                  label: section.name,
                  color: section.color ?? "#a1a1aa",
                })),
              ]}
              onChange={setSectionChoice}
              className={selectClass}
            />
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              В какое место личного пространства положить символ.
            </p>
          </div>
        )}

        {ordered.length > 0 ? (
          <fieldset>
            <legend className="sr-only">Коллекции</legend>
            <div className="max-h-64 space-y-0.5 overflow-y-auto rounded-lg border border-zinc-200 p-1.5 dark:border-zinc-800">
              {ordered.map((collection) => {
                const checked = selected.has(collection.id);
                const id = `picker-${symbolId}-${collection.id}`;
                return (
                  <label
                    key={collection.id}
                    htmlFor={id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  >
                    <input
                      id={id}
                      type="checkbox"
                      checked={checked}
                      onChange={(event) =>
                        toggle(collection.id, event.target.checked)
                      }
                      className="size-4 shrink-0 accent-zinc-900 dark:accent-zinc-100"
                    />
                    <span className="min-w-0 truncate">{collection.name}</span>
                  </label>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              Выбрано: {selected.size}
            </p>
          </fieldset>
        ) : (
          <p className="rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            {mode === "own"
              ? "Коллекций пока нет."
              : "В личном аккаунте пока нет коллекций. Символ можно скопировать без коллекции."}
          </p>
        )}

        {state?.error && (
          <p
            role="alert"
            className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
          >
            {state.error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={closeIfIdle}
            disabled={pending}
            className="rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={pending || (mode === "own" && ordered.length === 0)}
            className="rounded-md bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            {pending ? "Сохранение…" : submitLabel}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function CollectionPickerButton({
  symbolId,
  mode,
  collections,
  sections = [],
  initialIds,
  alreadyImported = false,
  variant = "icon",
  label,
  className = "",
}: {
  symbolId: number;
  mode: "own" | "import";
  collections: CollectionOption[];
  sections?: SectionOption[];
  initialIds: number[];
  alreadyImported?: boolean;
  variant?: "icon" | "button";
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const triggerLabel =
    label ??
    (mode === "import" && !alreadyImported
      ? "Скопировать себе"
      : "В коллекции");

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={triggerLabel}
        title={triggerLabel}
        className={
          variant === "icon"
            ? `${triggerBase} size-8 ${className}`
            : `${triggerBase} gap-1.5 px-3 py-1.5 text-sm ${className}`
        }
      >
        <FolderPlusIcon />
        {variant === "button" && <span>{triggerLabel}</span>}
      </button>
      {open && (
        <CollectionPickerDialog
          symbolId={symbolId}
          mode={mode}
          collections={collections}
          sections={sections}
          initialIds={initialIds}
          alreadyImported={alreadyImported}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
