"use client";

import { useActionState, useEffect, useId, useMemo, useState } from "react";
import {
  createSection,
  createTag,
  deleteSection,
  deleteTag,
  type TaxonomyState,
  updateSection,
  updateTag,
} from "@/app/actions/taxonomy";
import { Dialog } from "@/components/dialog";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/icons";

export type TaxonomyKind = "section" | "tag";

export type TaxonomyItem = {
  id: string;
  name: string;
  color: string | null;
  created_at: string;
  updated_at: string;
};

const palette = [
  { value: "#71717a", label: "Графитовый" },
  { value: "#64748b", label: "Серо-синий" },
  { value: "#ef4444", label: "Красный" },
  { value: "#f97316", label: "Оранжевый" },
  { value: "#f59e0b", label: "Янтарный" },
  { value: "#eab308", label: "Жёлтый" },
  { value: "#84cc16", label: "Лаймовый" },
  { value: "#22c55e", label: "Зелёный" },
  { value: "#10b981", label: "Изумрудный" },
  { value: "#14b8a6", label: "Бирюзовый" },
  { value: "#06b6d4", label: "Голубой" },
  { value: "#0ea5e9", label: "Небесный" },
  { value: "#3b82f6", label: "Синий" },
  { value: "#6366f1", label: "Индиго" },
  { value: "#8b5cf6", label: "Фиолетовый" },
  { value: "#a855f7", label: "Пурпурный" },
  { value: "#d946ef", label: "Фуксия" },
  { value: "#ec4899", label: "Розовый" },
  { value: "#f43f5e", label: "Малиновый" },
];

const defaultColor = "#71717a";

const copyByKind = {
  section: {
    title: "Управление разделами",
    description:
      "Создавайте разделы, меняйте название и цвет. Символы остаются привязанными к разделам.",
    actionLabel: "Новый раздел",
    createTitle: "Новый раздел",
    editTitle: "Редактировать раздел",
    deleteTitle: "Удалить раздел?",
    deleteDescription: (name: string) =>
      `Раздел «${name}» будет удалён. Символы останутся без раздела.`,
    empty: "Разделов пока нет.",
  },
  tag: {
    title: "Управление тегами",
    description:
      "Новые теги удобнее добавлять прямо в форме символа. Здесь можно переименовать, перекрасить или удалить существующие.",
    actionLabel: "Новый тег",
    createTitle: "Новый тег",
    editTitle: "Редактировать тег",
    deleteTitle: "Удалить тег?",
    deleteDescription: (name: string) =>
      `Тег «${name}» будет удалён и исчезнет у всех символов.`,
    empty: "Тегов пока нет.",
  },
} satisfies Record<
  TaxonomyKind,
  {
    title: string;
    description: string;
    actionLabel: string;
    createTitle: string;
    editTitle: string;
    deleteTitle: string;
    deleteDescription: (name: string) => string;
    empty: string;
  }
>;

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

const secondaryButtonClass =
  "rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800";

const primaryButtonClass =
  "rounded-md bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300";

const iconButtonClass =
  "inline-flex size-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

type SortField = "name" | "created" | "updated";
type SortDirection = "asc" | "desc";

const sortLabels: Record<SortField, string> = {
  name: "По названию",
  created: "По дате создания",
  updated: "По дате изменения",
};

const sortOptions: { value: SortField; label: string }[] = [
  { value: "name", label: sortLabels.name },
  { value: "created", label: sortLabels.created },
  { value: "updated", label: sortLabels.updated },
];

type DialogState =
  | { mode: "create" }
  | { mode: "edit"; item: TaxonomyItem }
  | { mode: "delete"; item: TaxonomyItem }
  | null;

function normalizeColor(value: string | null | undefined) {
  const normalized = value?.trim().toLowerCase();
  if (normalized && /^#[0-9a-f]{6}$/.test(normalized)) return normalized;
  return defaultColor;
}

function TaxonomyFormDialog({
  kind,
  workspaceId,
  item,
  onClose,
}: {
  kind: TaxonomyKind;
  workspaceId: string;
  item?: TaxonomyItem;
  onClose: () => void;
}) {
  const copy = copyByKind[kind];
  const isEdit = Boolean(item);
  const action = isEdit
    ? kind === "section"
      ? updateSection
      : updateTag
    : kind === "section"
      ? createSection
      : createTag;
  const [state, formAction, pending] = useActionState<TaxonomyState, FormData>(
    action,
    undefined,
  );
  const [name, setName] = useState(item?.name ?? "");
  const [color, setColor] = useState(() => normalizeColor(item?.color));
  const titleId = useId();
  const nameId = useId();
  const customColorId = useId();
  const isPreset = palette.some((swatch) => swatch.value === color);

  useEffect(() => {
    if (state?.success) onClose();
  }, [state?.success, onClose]);

  const closeIfIdle = () => {
    if (!pending) onClose();
  };

  return (
    <Dialog onClose={closeIfIdle} labelledBy={titleId}>
      <form action={formAction} className="space-y-5">
        <input type="hidden" name="workspace_id" value={workspaceId} />
        {item && <input type="hidden" name="id" value={item.id} />}

        <h2 id={titleId} className="pr-8 text-lg font-semibold">
          {isEdit ? copy.editTitle : copy.createTitle}
        </h2>

        <div className="space-y-1.5">
          <label htmlFor={nameId} className="block text-sm font-medium">
            Название
          </label>
          <input
            id={nameId}
            name="name"
            required
            maxLength={100}
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={
              kind === "section" ? "Например, Механика" : "Например, формулы"
            }
            className={inputClass}
          />
        </div>

        <fieldset className="space-y-2.5">
          <legend className="text-sm font-medium">Цвет</legend>
          <div className="flex flex-wrap gap-2">
            {palette.map((swatch) => {
              const selected = color === swatch.value;
              return (
                <button
                  key={swatch.value}
                  type="button"
                  aria-label={swatch.label}
                  title={swatch.label}
                  aria-pressed={selected}
                  onClick={() => setColor(swatch.value)}
                  style={{ backgroundColor: swatch.value }}
                  className={`flex size-8 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900 ${
                    selected
                      ? "ring-2 ring-zinc-900 ring-offset-2 dark:ring-zinc-100 dark:ring-offset-zinc-900"
                      : ""
                  }`}
                >
                  {selected && (
                    <CheckIcon className="size-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" />
                  )}
                </button>
              );
            })}
          </div>

          <div
            className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 transition-colors ${
              isPreset
                ? "border-zinc-200 dark:border-zinc-800"
                : "border-zinc-500 ring-1 ring-zinc-500 dark:border-zinc-400 dark:ring-zinc-400"
            }`}
          >
            <div className="min-w-0">
              <label
                htmlFor={customColorId}
                className="block text-sm font-medium"
              >
                Свой цвет
              </label>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Дополнительно — любой оттенок.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-mono text-xs uppercase text-zinc-500 dark:text-zinc-400">
                {color}
              </span>
              <input
                id={customColorId}
                type="color"
                value={color}
                onChange={(event) => setColor(event.target.value)}
                className="h-9 w-12 cursor-pointer rounded-md border border-zinc-300 bg-transparent p-0.5 dark:border-zinc-700"
              />
            </div>
          </div>
          <input type="hidden" name="color" value={color} />
        </fieldset>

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
            className={secondaryButtonClass}
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={pending}
            className={primaryButtonClass}
          >
            {pending
              ? isEdit
                ? "Сохранение…"
                : "Добавление…"
              : isEdit
                ? "Сохранить"
                : "Добавить"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function TaxonomyDeleteDialog({
  kind,
  workspaceId,
  item,
  onClose,
}: {
  kind: TaxonomyKind;
  workspaceId: string;
  item: TaxonomyItem;
  onClose: () => void;
}) {
  const copy = copyByKind[kind];
  const action = kind === "section" ? deleteSection : deleteTag;
  const [state, formAction, pending] = useActionState<TaxonomyState, FormData>(
    action,
    undefined,
  );
  const titleId = useId();

  useEffect(() => {
    if (state?.success) onClose();
  }, [state?.success, onClose]);

  const closeIfIdle = () => {
    if (!pending) onClose();
  };

  return (
    <Dialog
      onClose={closeIfIdle}
      labelledBy={titleId}
      panelClassName="max-w-md"
    >
      <form action={formAction} className="space-y-5">
        <input type="hidden" name="workspace_id" value={workspaceId} />
        <input type="hidden" name="id" value={item.id} />

        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400"
          >
            <TrashIcon className="size-5" />
          </span>
          <div className="min-w-0 space-y-1.5">
            <h2 id={titleId} className="pr-8 text-lg font-semibold">
              {copy.deleteTitle}
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {copy.deleteDescription(item.name)}
            </p>
          </div>
        </div>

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
            className={secondaryButtonClass}
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-red-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
          >
            {pending ? "Удаление…" : "Удалить"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function TaxonomyManager({
  kind,
  workspaceId,
  items,
}: {
  kind: TaxonomyKind;
  workspaceId: string;
  items: TaxonomyItem[];
}) {
  const copy = copyByKind[kind];
  const [dialog, setDialog] = useState<DialogState>(null);
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const sorted = useMemo(() => {
    const factor = sortDirection === "asc" ? 1 : -1;
    return [...items].sort((a, b) => {
      if (sortField === "name") {
        return a.name.localeCompare(b.name, "ru") * factor;
      }
      const field = sortField === "created" ? "created_at" : "updated_at";
      const byDate =
        (new Date(a[field]).getTime() - new Date(b[field]).getTime()) * factor;
      return byDate || a.name.localeCompare(b.name, "ru");
    });
  }, [items, sortField, sortDirection]);

  const closeDialog = () => setDialog(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{copy.title}</h2>
          <p className="max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
            {copy.description}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDialog({ mode: "create" })}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          <PlusIcon />
          {copy.actionLabel}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Всего: {items.length}
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor={`taxonomy-sort-${kind}`} className="sr-only">
            Сортировка
          </label>
          <select
            id={`taxonomy-sort-${kind}`}
            value={sortField}
            onChange={(event) => setSortField(event.target.value as SortField)}
            className="rounded-md border border-zinc-300 bg-transparent px-2.5 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              setSortDirection((value) => (value === "asc" ? "desc" : "asc"))
            }
            aria-label={`Направление сортировки: ${
              sortDirection === "asc" ? "по возрастанию" : "по убыванию"
            }`}
            title={sortDirection === "asc" ? "По возрастанию" : "По убыванию"}
            className="inline-flex size-9 items-center justify-center rounded-md border border-zinc-300 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            {sortDirection === "asc" ? <ArrowUpIcon /> : <ArrowDownIcon />}
          </button>
        </div>
      </div>

      {sorted.length > 0 ? (
        <ul className="space-y-2">
          {sorted.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-zinc-200 px-4 py-2.5 dark:border-zinc-800"
            >
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-full"
                style={{ backgroundColor: item.color ?? "#a1a1aa" }}
              />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {item.name}
              </span>
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setDialog({ mode: "edit", item })}
                  aria-label={`Редактировать: ${item.name}`}
                  title="Редактировать"
                  className={iconButtonClass}
                >
                  <PencilIcon />
                </button>
                <button
                  type="button"
                  onClick={() => setDialog({ mode: "delete", item })}
                  aria-label={`Удалить: ${item.name}`}
                  title="Удалить"
                  className={`${iconButtonClass} hover:bg-red-50 hover:text-red-600 focus-visible:ring-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-400`}
                >
                  <TrashIcon />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{copy.empty}</p>
      )}

      {dialog?.mode === "create" && (
        <TaxonomyFormDialog
          key="create"
          kind={kind}
          workspaceId={workspaceId}
          onClose={closeDialog}
        />
      )}
      {dialog?.mode === "edit" && (
        <TaxonomyFormDialog
          key={`edit-${dialog.item.id}`}
          kind={kind}
          workspaceId={workspaceId}
          item={dialog.item}
          onClose={closeDialog}
        />
      )}
      {dialog?.mode === "delete" && (
        <TaxonomyDeleteDialog
          key={`delete-${dialog.item.id}`}
          kind={kind}
          workspaceId={workspaceId}
          item={dialog.item}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
