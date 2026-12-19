"use client";

import Link from "next/link";
import { type FormEvent, useActionState, useState } from "react";
import { z } from "zod";
import {
  createSymbol,
  deleteSymbol,
  type SymbolFormState,
  updateSymbol,
} from "@/app/actions/symbols";
import { Markdown } from "@/components/markdown";
import { Latex } from "@/components/math";
import { renderLatex } from "@/lib/katex";
import { symbolKindLabels, symbolSchema } from "@/lib/validation/symbols";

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
  id: string;
  name: string;
  latex: string;
  kind: string;
  value: string;
  unit: string;
  notes_md: string;
  section_id: string;
  aliases: string;
  tagIds: string[];
};

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

export function SymbolForm({
  workspaceId,
  workspaceSlug,
  sections,
  tags,
  symbol,
}: {
  workspaceId: string;
  workspaceSlug: string;
  sections: { id: string; name: string }[];
  tags: { id: string; name: string }[];
  symbol?: SymbolFormSymbol;
}) {
  const action = symbol ? updateSymbol : createSymbol;
  const [state, formAction, pending] = useActionState<
    SymbolFormState,
    FormData
  >(action, undefined);
  const [deleteState, deleteAction, deletePending] = useActionState<
    SymbolFormState,
    FormData
  >(deleteSymbol, undefined);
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
  const [tagIds, setTagIds] = useState<string[]>(symbol?.tagIds ?? []);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [editedFields, setEditedFields] = useState<Set<FieldName>>(new Set());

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

  function toggleTag(tagId: string, checked: boolean) {
    setTagIds((prev) =>
      checked ? [...prev, tagId] : prev.filter((id) => id !== tagId),
    );
    clearFieldError("tag_ids");
  }

  function getFieldError(field: FieldName) {
    if (pending || editedFields.has(field)) return undefined;
    return clientErrors[field]?.[0] ?? state?.errors?.[field]?.[0];
  }

  const latexPreview = values.latex.trim() ? renderLatex(values.latex) : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const parsed = symbolSchema.safeParse({ ...values, tag_ids: tagIds });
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

        <div className="grid gap-4 sm:grid-cols-2">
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
            <input
              id="latex"
              name="latex"
              type="text"
              required
              value={values.latex}
              onChange={(event) => setField("latex", event.target.value)}
              className={`${inputClass} font-mono`}
            />
            {getFieldError("latex") && (
              <p className="text-sm text-red-600">{getFieldError("latex")}</p>
            )}
          </div>
        </div>

        {latexPreview && (
          <div className="space-y-1 rounded-md border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs text-zinc-500">Предпросмотр</p>
            <Latex latex={values.latex} className="text-lg" />
            {"error" in latexPreview && (
              <p className="text-sm text-red-600">{latexPreview.error}</p>
            )}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="kind" className="block text-sm font-medium">
              Тип
            </label>
            <select
              id="kind"
              name="kind"
              value={values.kind}
              onChange={(event) => setField("kind", event.target.value)}
              className={inputClass}
            >
              <option value="">Не указан</option>
              {Object.entries(symbolKindLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            {getFieldError("kind") && (
              <p className="text-sm text-red-600">{getFieldError("kind")}</p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="section_id" className="block text-sm font-medium">
              Раздел
            </label>
            <select
              id="section_id"
              name="section_id"
              value={values.section_id}
              onChange={(event) => setField("section_id", event.target.value)}
              className={inputClass}
            >
              <option value="">Без раздела</option>
              {sections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.name}
                </option>
              ))}
            </select>
            {getFieldError("section_id") && (
              <p className="text-sm text-red-600">
                {getFieldError("section_id")}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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

        <div className="space-y-1">
          <label htmlFor="notes_md" className="block text-sm font-medium">
            Заметки (Markdown)
          </label>
          <textarea
            id="notes_md"
            name="notes_md"
            rows={5}
            value={values.notes_md}
            onChange={(event) => setField("notes_md", event.target.value)}
            className={inputClass}
          />
          {getFieldError("notes_md") && (
            <p className="text-sm text-red-600">{getFieldError("notes_md")}</p>
          )}
          {values.notes_md.trim() && (
            <div className="mt-2 rounded-md border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="mb-2 text-xs text-zinc-500">Предпросмотр</p>
              <Markdown>{values.notes_md}</Markdown>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Теги</p>
          {tags.length > 0 ? (
            <div className="flex flex-wrap gap-3">
              {tags.map((tag) => (
                <label key={tag.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="tag_ids"
                    value={tag.id}
                    checked={tagIds.includes(tag.id)}
                    onChange={(event) =>
                      toggleTag(tag.id, event.target.checked)
                    }
                  />
                  {tag.name}
                </label>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-500">
              В пространстве пока нет тегов.
            </p>
          )}
          {getFieldError("tag_ids") && (
            <p className="text-sm text-red-600">{getFieldError("tag_ids")}</p>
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
          <Link
            href={`/w/${workspaceSlug}`}
            className="text-sm text-zinc-600 underline dark:text-zinc-400"
          >
            Отмена
          </Link>
        </div>
      </form>

      {symbol && (
        <form
          action={deleteAction}
          onSubmit={(event) => {
            if (!window.confirm("Удалить символ?")) {
              event.preventDefault();
            }
          }}
          className="border-t border-zinc-200 pt-4 dark:border-zinc-800"
        >
          <input type="hidden" name="workspace_id" value={workspaceId} />
          <input type="hidden" name="symbol_id" value={symbol.id} />
          {deleteState?.message && (
            <p role="alert" className="mb-2 text-sm text-red-600">
              {deleteState.message}
            </p>
          )}
          <button
            type="submit"
            disabled={deletePending}
            className="text-sm text-red-600 underline disabled:opacity-50"
          >
            {deletePending ? "Удаление…" : "Удалить символ"}
          </button>
        </form>
      )}
    </div>
  );
}
