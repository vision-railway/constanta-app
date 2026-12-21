"use client";

import { useRouter } from "next/navigation";
import {
  type FormEvent,
  useActionState,
  useEffect,
  useId,
  useState,
} from "react";
import { z } from "zod";
import {
  createSymbol,
  type SymbolFormState,
  updateSymbol,
} from "@/app/actions/symbols";
import { Dialog } from "@/components/dialog";
import { FitLatex } from "@/components/fit-latex";
import { Markdown } from "@/components/markdown";
import { type SectionOption, SectionSelect } from "@/components/section-select";
import { SymbolKindIcon } from "@/components/symbol-kind-icon";
import { TagPicker } from "@/components/tag-picker";
import { renderLatex } from "@/lib/katex";
import {
  symbolKindLabels,
  symbolKinds,
  symbolSchema,
} from "@/lib/validation/symbols";

type FieldErrors = NonNullable<NonNullable<SymbolFormState>["errors"]>;
type FieldName = keyof FieldErrors;
type Values = {
  name: string;
  latex: string;
  kind: string;
  value: string;
  unit: string;
  notes_md: string;
  section_id: string;
  aliases: string;
};

export type SymbolFormSymbol = {
  id: number;
  name: string;
  latex: string;
  kind: string;
  value: string;
  unit: string;
  notes_md: string;
  section_id: string;
  aliases: string;
  tagNames: string[];
};

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

export function SymbolForm({
  workspaceId,
  sections,
  availableTags,
  symbol,
  onCancel,
  onSuccess,
}: {
  workspaceId: number;
  sections: SectionOption[];
  availableTags: { id: number; name: string }[];
  symbol?: SymbolFormSymbol;
  onCancel?: () => void;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const action = symbol ? updateSymbol : createSymbol;
  const [state, formAction, pending] = useActionState<
    SymbolFormState,
    FormData
  >(action, undefined);

  useEffect(() => {
    if (!state?.success) return;
    router.refresh();
    onSuccess?.();
  }, [state?.success, router, onSuccess]);
  const [values, setValues] = useState<Values>({
    name: symbol?.name ?? "",
    latex: symbol?.latex ?? "",
    kind: symbol?.kind ?? "",
    value: symbol?.value ?? "",
    unit: symbol?.unit ?? "",
    notes_md: symbol?.notes_md ?? "",
    section_id: symbol?.section_id ?? "",
    aliases: symbol?.aliases ?? "",
  });
  const [selectedTags, setSelectedTags] = useState<string[]>(
    symbol?.tagNames ?? [],
  );
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [editedFields, setEditedFields] = useState<Set<FieldName>>(new Set());
  const [notesView, setNotesView] = useState<"write" | "preview">("write");

  function clearFieldError(field: FieldName) {
    setClientErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev,
    );
    setEditedFields((prev) =>
      prev.has(field) ? prev : new Set(prev).add(field),
    );
  }

  function setField(field: keyof Values, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    clearFieldError(field);
  }

  function getFieldError(field: FieldName) {
    if (pending || editedFields.has(field)) return undefined;
    return clientErrors[field]?.[0] ?? state?.errors?.[field]?.[0];
  }

  const latexPreview = values.latex.trim()
    ? renderLatex(values.latex, true)
    : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const parsed = symbolSchema.safeParse({
      ...values,
      tag_names: selectedTags,
    });
    setEditedFields(new Set());

    if (!parsed.success) {
      event.preventDefault();
      setClientErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }

    setClientErrors({});
  }

  return (
    <div className="space-y-6">
      <form
        action={formAction}
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        <input type="hidden" name="workspace_id" value={workspaceId} />
        {symbol && <input type="hidden" name="symbol_id" value={symbol.id} />}

        <div className="space-y-1">
          <label htmlFor="name" className="block text-sm font-medium">
            Название
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            value={values.name}
            onChange={(event) => setField("name", event.target.value)}
            className={inputClass}
          />
          {getFieldError("name") && (
            <p className="text-sm text-red-600">{getFieldError("name")}</p>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="latex" className="block text-sm font-medium">
            LaTeX-обозначение
          </label>
          <textarea
            id="latex"
            name="latex"
            required
            rows={4}
            value={values.latex}
            onChange={(event) => setField("latex", event.target.value)}
            className={`${inputClass} min-h-28 resize-y font-mono`}
          />
          {getFieldError("latex") && (
            <p className="text-sm text-red-600">{getFieldError("latex")}</p>
          )}
          <div className="space-y-1.5 rounded-md border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs text-zinc-500">Предпросмотр</p>
            {latexPreview ? (
              <FitLatex
                latex={values.latex}
                display
                className="text-lg [&_.katex-display]:m-0"
                frameClassName="h-36 w-full"
              />
            ) : (
              <div className="flex h-36 items-center justify-center text-center">
                <p className="text-sm text-zinc-500">
                  Введите LaTeX, чтобы увидеть предпросмотр.
                </p>
              </div>
            )}
            {latexPreview && "error" in latexPreview && (
              <p className="text-sm text-red-600">{latexPreview.error}</p>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="kind" className="block text-sm font-medium">
            Тип
          </label>
          <SectionSelect
            id="kind"
            name="kind"
            value={values.kind}
            placeholder="Не указан"
            options={[
              { value: "", label: "Не указан" },
              ...symbolKinds.map((kind) => ({
                value: kind,
                label: symbolKindLabels[kind],
                icon: <SymbolKindIcon kind={kind} />,
              })),
            ]}
            onChange={(value) => setField("kind", value)}
            className={inputClass}
          />
          {getFieldError("kind") && (
            <p className="text-sm text-red-600">{getFieldError("kind")}</p>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="section_id" className="block text-sm font-medium">
            Раздел
          </label>
          <SectionSelect
            id="section_id"
            name="section_id"
            value={values.section_id}
            options={[
              { value: "", label: "Без раздела" },
              ...sections.map((section) => ({
                value: String(section.id),
                label: section.name,
                color: section.color ?? "#a1a1aa",
              })),
            ]}
            onChange={(value) => setField("section_id", value)}
            className={inputClass}
          />
          {getFieldError("section_id") && (
            <p className="text-sm text-red-600">
              {getFieldError("section_id")}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="value" className="block text-sm font-medium">
            Значение
          </label>
          <input
            id="value"
            name="value"
            type="text"
            value={values.value}
            onChange={(event) => setField("value", event.target.value)}
            className={inputClass}
          />
          {getFieldError("value") && (
            <p className="text-sm text-red-600">{getFieldError("value")}</p>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="unit" className="block text-sm font-medium">
            Единица измерения
          </label>
          <input
            id="unit"
            name="unit"
            type="text"
            value={values.unit}
            onChange={(event) => setField("unit", event.target.value)}
            className={inputClass}
          />
          {getFieldError("unit") && (
            <p className="text-sm text-red-600">{getFieldError("unit")}</p>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="aliases" className="block text-sm font-medium">
            Синонимы
          </label>
          <input
            id="aliases"
            name="aliases"
            type="text"
            value={values.aliases}
            onChange={(event) => setField("aliases", event.target.value)}
            className={inputClass}
          />
          <p className="text-xs text-zinc-500">Через запятую, до 20 штук.</p>
          {getFieldError("aliases") && (
            <p className="text-sm text-red-600">{getFieldError("aliases")}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800">
            <label
              htmlFor="notes_md"
              className="block pb-1.5 text-sm font-medium"
            >
              Заметки (Markdown)
            </label>
            <div
              role="tablist"
              aria-label="Режим заметок"
              className="flex items-center gap-1"
            >
              {(
                [
                  { value: "write", label: "Написать" },
                  { value: "preview", label: "Предпросмотр" },
                ] as const
              ).map((tab) => {
                const active = notesView === tab.value;
                return (
                  <button
                    key={tab.value}
                    id={`notes-${tab.value}-tab`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls="notes-panel"
                    onClick={() => setNotesView(tab.value)}
                    className={`-mb-px border-b-2 px-2.5 py-1.5 text-sm transition-colors ${
                      active
                        ? "border-zinc-900 font-medium text-zinc-900 dark:border-zinc-100 dark:text-zinc-100"
                        : "border-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div
            id="notes-panel"
            role="tabpanel"
            aria-labelledby={`notes-${notesView}-tab`}
          >
            <div className={notesView === "write" ? "" : "hidden"}>
              <textarea
                id="notes_md"
                name="notes_md"
                rows={8}
                value={values.notes_md}
                onChange={(event) => setField("notes_md", event.target.value)}
                className={`${inputClass} resize-y`}
              />
            </div>
            {notesView === "preview" && (
              <div className="min-h-40 rounded-md border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                {values.notes_md.trim() ? (
                  <Markdown>{values.notes_md}</Markdown>
                ) : (
                  <p className="text-sm text-zinc-500">
                    Пока нечего показать — введите текст в режиме «Написать».
                  </p>
                )}
              </div>
            )}
          </div>
          {getFieldError("notes_md") && (
            <p className="text-sm text-red-600">{getFieldError("notes_md")}</p>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor="tag_names" className="block text-sm font-medium">
            Теги
          </label>
          <TagPicker
            id="tag_names"
            value={selectedTags}
            available={availableTags.map((tag) => tag.name)}
            onChange={(names) => {
              setSelectedTags(names);
              clearFieldError("tag_names");
            }}
          />
          <p className="text-xs text-zinc-500">
            Выберите существующий тег или введите новый и нажмите Enter.
          </p>
          {getFieldError("tag_names") && (
            <p className="text-sm text-red-600">{getFieldError("tag_names")}</p>
          )}
        </div>

        {state?.message && (
          <p role="alert" className="text-sm text-red-600">
            {state.message}
          </p>
        )}

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            {pending ? "Подождите…" : symbol ? "Сохранить" : "Создать символ"}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={pending}
              className="text-sm text-zinc-600 underline disabled:opacity-50 dark:text-zinc-400"
            >
              Отмена
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export function SymbolFormDialog({
  title,
  subtitle,
  onClose,
  onCancel = onClose,
  ...formProps
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  onCancel?: () => void;
} & Omit<Parameters<typeof SymbolForm>[0], "onCancel" | "onSuccess">) {
  const titleId = useId();

  return (
    <Dialog
      onClose={onClose}
      labelledBy={titleId}
      panelClassName="max-w-2xl pt-12"
    >
      <div className="space-y-6">
        <div>
          <h2 id={titleId} className="pr-8 text-xl font-semibold">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {subtitle}
            </p>
          )}
        </div>
        <SymbolForm {...formProps} onCancel={onCancel} onSuccess={onClose} />
      </div>
    </Dialog>
  );
}
