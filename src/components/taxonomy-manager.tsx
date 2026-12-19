"use client";

import { useActionState } from "react";
import {
  createSection,
  createTag,
  deleteSection,
  deleteTag,
  type TaxonomyState,
  updateSection,
  updateTag,
} from "@/app/actions/taxonomy";

const inputClass =
  "rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

type Item = { id: string; name: string; color: string | null };

function CreateForm({
  kind,
  workspaceId,
}: {
  kind: "section" | "tag";
  workspaceId: string;
}) {
  const [state, action, pending] = useActionState<TaxonomyState, FormData>(
    kind === "section" ? createSection : createTag,
    undefined,
  );

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="workspace_id" value={workspaceId} />
      <div className="flex flex-wrap items-center gap-2">
        <input
          name="name"
          required
          maxLength={100}
          placeholder={kind === "section" ? "Новый раздел" : "Новый тег"}
          className={`${inputClass} min-w-48 flex-1`}
        />
        <input
          name="color"
          type="color"
          defaultValue={kind === "section" ? "#71717a" : "#71717a"}
          aria-label="Цвет"
          className="h-9 w-10 cursor-pointer rounded border border-zinc-300 bg-transparent dark:border-zinc-700"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {pending ? "…" : "Добавить"}
        </button>
      </div>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
    </form>
  );
}

function ItemRow({
  kind,
  workspaceId,
  item,
}: {
  kind: "section" | "tag";
  workspaceId: string;
  item: Item;
}) {
  const [updateState, updateAction, updatePending] = useActionState<
    TaxonomyState,
    FormData
  >(kind === "section" ? updateSection : updateTag, undefined);
  const [deleteState, deleteAction, deletePending] = useActionState<
    TaxonomyState,
    FormData
  >(kind === "section" ? deleteSection : deleteTag, undefined);

  return (
    <li className="space-y-1 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="flex flex-wrap items-center gap-2">
        <form
          action={updateAction}
          className="flex flex-1 flex-wrap items-center gap-2"
        >
          <input type="hidden" name="workspace_id" value={workspaceId} />
          <input type="hidden" name="id" value={item.id} />
          <input
            name="name"
            required
            maxLength={100}
            defaultValue={item.name}
            className={`${inputClass} min-w-40 flex-1`}
          />
          <input
            name="color"
            type="color"
            defaultValue={item.color ?? "#71717a"}
            aria-label="Цвет"
            className="h-9 w-10 cursor-pointer rounded border border-zinc-300 bg-transparent dark:border-zinc-700"
          />
          <button
            type="submit"
            disabled={updatePending}
            className="text-sm underline disabled:opacity-50"
          >
            Сохранить
          </button>
        </form>
        <form
          action={deleteAction}
          onSubmit={(event) => {
            const message =
              kind === "section"
                ? `Удалить раздел «${item.name}»? Символы останутся без раздела.`
                : `Удалить тег «${item.name}»?`;
            if (!window.confirm(message)) event.preventDefault();
          }}
        >
          <input type="hidden" name="workspace_id" value={workspaceId} />
          <input type="hidden" name="id" value={item.id} />
          <button
            type="submit"
            disabled={deletePending}
            className="text-sm text-red-600 underline disabled:opacity-50"
          >
            Удалить
          </button>
        </form>
      </div>
      {(updateState?.error || deleteState?.error) && (
        <p className="text-sm text-red-600">
          {updateState?.error ?? deleteState?.error}
        </p>
      )}
    </li>
  );
}

export function TaxonomyManager({
  kind,
  workspaceId,
  items,
}: {
  kind: "section" | "tag";
  workspaceId: string;
  items: Item[];
}) {
  return (
    <div className="space-y-4">
      <CreateForm kind={kind} workspaceId={workspaceId} />
      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item) => (
            <ItemRow
              key={item.id}
              kind={kind}
              workspaceId={workspaceId}
              item={item}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Пока пусто.</p>
      )}
    </div>
  );
}
