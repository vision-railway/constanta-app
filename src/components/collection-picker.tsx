"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useState } from "react";
import {
  type CollectionPickerState,
  getCollectionPickerTargets,
  saveCollectionPicker,
} from "@/app/actions/collections";
import { Dialog } from "@/components/dialog";
import { FolderPlusIcon } from "@/components/icons";
import { SectionSelect } from "@/components/section-select";
import type { CollectionPickerTarget } from "@/lib/collections";

const triggerBase =
  "inline-flex items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

const selectClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

function CollectionPickerDialog({
  symbolId,
  onClose,
}: {
  symbolId: number;
  onClose: () => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<
    CollectionPickerState,
    FormData
  >(saveCollectionPicker, undefined);
  const [targets, setTargets] = useState<CollectionPickerTarget[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [targetId, setTargetId] = useState<number | null>(null);
  const [selectedByTarget, setSelectedByTarget] = useState<
    Record<number, Set<number>>
  >({});
  const [sectionByTarget, setSectionByTarget] = useState<
    Record<number, string>
  >({});
  const titleId = useId();
  const sectionFieldId = useId();
  const targetFieldId = useId();

  useEffect(() => {
    let active = true;
    getCollectionPickerTargets(symbolId)
      .then((result) => {
        if (!active) return;
        if ("error" in result) {
          setTargets([]);
          setLoadError(result.error);
          return;
        }
        const initialTarget =
          result.targets.find((target) => target.isPersonal) ??
          result.targets[0];
        setTargets(result.targets);
        setTargetId(initialTarget?.id ?? null);
        setSelectedByTarget(
          Object.fromEntries(
            result.targets.map((target) => [
              target.id,
              new Set(target.initialIds),
            ]),
          ),
        );
      })
      .catch(() => {
        if (!active) return;
        setTargets([]);
        setLoadError("Не удалось загрузить пространства.");
      });
    return () => {
      active = false;
    };
  }, [symbolId]);

  useEffect(() => {
    if (!state?.success) return;
    router.refresh();
    onClose();
  }, [state?.success, router, onClose]);

  const closeIfIdle = () => {
    if (!pending) onClose();
  };

  const currentTarget = targets?.find((target) => target.id === targetId);
  const selectedIds =
    currentTarget === undefined
      ? new Set<number>()
      : (selectedByTarget[currentTarget.id] ?? new Set<number>());
  const orderedCollections = currentTarget
    ? [...currentTarget.collections].sort((a, b) => {
        const aSelected = selectedIds.has(a.id);
        const bSelected = selectedIds.has(b.id);
        if (aSelected !== bSelected) return aSelected ? -1 : 1;
        return a.name.localeCompare(b.name, "ru");
      })
    : [];

  const willCopy =
    currentTarget !== undefined &&
    !currentTarget.isSource &&
    !currentTarget.hasSymbol;
  const sectionChoice =
    currentTarget === undefined
      ? "none"
      : (sectionByTarget[currentTarget.id] ?? "none");

  const toggle = (id: number, checked: boolean) => {
    if (currentTarget === undefined) return;
    setSelectedByTarget((current) => {
      const next = new Set(current[currentTarget.id] ?? []);
      if (checked) next.add(id);
      else next.delete(id);
      return { ...current, [currentTarget.id]: next };
    });
  };

  const title = willCopy ? "Скопировать символ" : "Добавить в коллекции";

  let description = "Отметьте коллекции, в которых должен быть символ.";
  if (targets === null) {
    description = "Загрузка пространств…";
  } else if (currentTarget === undefined) {
    description = "Нет доступных пространств.";
  } else if (willCopy) {
    const destination = currentTarget.isPersonal
      ? "личное пространство"
      : `пространство «${currentTarget.name}»`;
    description = `Символ будет скопирован в ${destination}. Выберите раздел и отметьте коллекции, куда его сразу добавить, или оставьте список пустым.`;
  } else if (currentTarget.hasSymbol) {
    description =
      "Отметьте коллекции этого пространства, в которых должен быть символ.";
  }

  const hasCollections = orderedCollections.length > 0;
  const saveDisabled =
    pending || currentTarget === undefined || (!willCopy && !hasCollections);
  const submitLabel = willCopy ? "Скопировать" : "Сохранить";

  return (
    <Dialog
      onClose={closeIfIdle}
      labelledBy={titleId}
      panelClassName="max-w-md"
    >
      <form action={formAction} className="space-y-5">
        <input type="hidden" name="symbol_id" value={symbolId} />
        {currentTarget !== undefined && (
          <input
            type="hidden"
            name="target_workspace_id"
            value={currentTarget.id}
          />
        )}
        {Array.from(selectedIds).map((id) => (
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

        <div className="space-y-1.5">
          <label htmlFor={targetFieldId} className="block text-sm font-medium">
            Пространство
          </label>
          <select
            id={targetFieldId}
            value={targetId ?? ""}
            onChange={(event) => setTargetId(Number(event.target.value))}
            disabled={pending || targetId === null}
            className={selectClass}
          >
            {targets === null && <option value="">Загрузка…</option>}
            {targets?.length === 0 && (
              <option value="">Нет доступных пространств</option>
            )}
            {targets?.map((target) => (
              <option key={target.id} value={target.id}>
                {target.isPersonal ? "Личное пространство" : target.name}
              </option>
            ))}
          </select>
        </div>

        {willCopy && currentTarget !== undefined && (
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
                ...currentTarget.sections.map((section) => ({
                  value: String(section.id),
                  label: section.name,
                  color: section.color ?? "#a1a1aa",
                })),
              ]}
              onChange={(value) =>
                setSectionByTarget((current) => ({
                  ...current,
                  [currentTarget.id]: value,
                }))
              }
              className={selectClass}
            />
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              В какой раздел пространства положить копию символа.
            </p>
          </div>
        )}

        {loadError ? (
          <p
            role="alert"
            className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
          >
            {loadError}
          </p>
        ) : targets === null ? null : orderedCollections.length > 0 ? (
          <fieldset>
            <legend className="sr-only">Коллекции</legend>
            <div className="max-h-64 space-y-0.5 overflow-y-auto rounded-lg border border-zinc-200 p-1.5 dark:border-zinc-800">
              {orderedCollections.map((collection) => {
                const checked = selectedIds.has(collection.id);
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
              Выбрано: {selectedIds.size}
            </p>
          </fieldset>
        ) : currentTarget !== undefined ? (
          <p className="rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            {willCopy
              ? "Коллекций пока нет. Символ можно скопировать без коллекции."
              : "Коллекций пока нет."}
          </p>
        ) : null}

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
            disabled={saveDisabled}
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
  alreadyImported = false,
  variant = "icon",
  label,
  className = "",
}: {
  symbolId: number;
  mode: "own" | "import";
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
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
