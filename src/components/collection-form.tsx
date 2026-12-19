"use client";

import { type FormEvent, useActionState } from "react";
import {
  type CollectionFormState,
  createCollection,
  deleteCollection,
  updateCollection,
} from "@/app/actions/collections";

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

export type CollectionFormData = {
  id: string;
  name: string;
  description: string;
  visibility: "private" | "public";
};

export function CollectionForm({
  workspaceId,
  collection,
}: {
  workspaceId: string;
  collection?: CollectionFormData;
}) {
  const action = collection ? updateCollection : createCollection;
  const [state, formAction, pending] = useActionState<
    CollectionFormState,
    FormData
  >(action, undefined);
  const [deleteState, deleteAction, deletePending] = useActionState<
    CollectionFormState,
    FormData
  >(deleteCollection, undefined);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const visibility = formData.get("visibility");
    const wasPublic = collection?.visibility === "public";
    if (
      visibility === "public" &&
      !wasPublic &&
      !window.confirm(
        "Названия, LaTeX и заметки символов этой коллекции станут видны всем, включая незалогиненных. Продолжить?",
      )
    ) {
      event.preventDefault();
    }
  }

  return (
    <div className="space-y-3">
      <form action={formAction} onSubmit={handleSubmit} className="space-y-3">
        <input type="hidden" name="workspace_id" value={workspaceId} />
        {collection && <input type="hidden" name="id" value={collection.id} />}
        <div className="space-y-1">
          <label
            htmlFor={`collection-name-${collection?.id ?? "new"}`}
            className="block text-sm font-medium"
          >
            Название
          </label>
          <input
            id={`collection-name-${collection?.id ?? "new"}`}
            name="name"
            required
            maxLength={100}
            defaultValue={collection?.name ?? ""}
            className={inputClass}
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor={`collection-description-${collection?.id ?? "new"}`}
            className="block text-sm font-medium"
          >
            Описание
          </label>
          <textarea
            id={`collection-description-${collection?.id ?? "new"}`}
            name="description"
            rows={2}
            maxLength={2000}
            defaultValue={collection?.description ?? ""}
            className={inputClass}
          />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label
              htmlFor={`collection-visibility-${collection?.id ?? "new"}`}
              className="block text-sm font-medium"
            >
              Видимость
            </label>
            <select
              id={`collection-visibility-${collection?.id ?? "new"}`}
              name="visibility"
              defaultValue={collection?.visibility ?? "private"}
              className={inputClass}
            >
              <option value="private">
                Приватная — видят участники пространства
              </option>
              <option value="public">Публичная — видят все</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            {pending
              ? "Подождите…"
              : collection
                ? "Сохранить"
                : "Создать коллекцию"}
          </button>
        </div>
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state?.success && (
          <p className="text-sm text-emerald-600">Сохранено.</p>
        )}
      </form>

      {collection && (
        <form
          action={deleteAction}
          onSubmit={(event) => {
            if (!window.confirm(`Удалить коллекцию «${collection.name}»?`)) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="workspace_id" value={workspaceId} />
          <input type="hidden" name="id" value={collection.id} />
          <button
            type="submit"
            disabled={deletePending}
            className="text-sm text-red-600 underline disabled:opacity-50"
          >
            {deletePending ? "Удаление…" : "Удалить коллекцию"}
          </button>
          {deleteState?.error && (
            <p className="text-sm text-red-600">{deleteState.error}</p>
          )}
        </form>
      )}
    </div>
  );
}
