"use client";

import { useRouter } from "next/navigation";
import {
  type FormEvent,
  useActionState,
  useEffect,
  useId,
  useState,
} from "react";
import {
  type CollectionFormState,
  createCollection,
  deleteCollection,
  updateCollection,
} from "@/app/actions/collections";
import { Dialog } from "@/components/dialog";
import { PencilIcon, PlusIcon, TrashIcon } from "@/components/icons";

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

const primaryButtonClass =
  "rounded-md bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300";

const secondaryButtonClass =
  "rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800";

const iconButtonClass =
  "inline-flex size-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

const publishConfirm =
  "Названия, LaTeX и заметки символов этой коллекции станут видны всем, включая незалогиненных. Продолжить?";

export type CollectionFormData = {
  id: number;
  name: string;
  description: string;
  visibility: "private" | "public";
};

function CollectionFields({
  workspaceId,
  collection,
  isPrivate,
  onPrivateChange,
}: {
  workspaceId: number;
  collection?: CollectionFormData;
  isPrivate: boolean;
  onPrivateChange: (value: boolean) => void;
}) {
  const nameId = useId();
  const descriptionId = useId();
  const visibilityId = useId();

  return (
    <>
      <input type="hidden" name="workspace_id" value={workspaceId} />
      {collection && <input type="hidden" name="id" value={collection.id} />}
      <input
        type="hidden"
        name="visibility"
        value={isPrivate ? "private" : "public"}
      />

      <div className="space-y-1.5">
        <label htmlFor={nameId} className="block text-sm font-medium">
          Название
        </label>
        <input
          id={nameId}
          name="name"
          required
          maxLength={100}
          defaultValue={collection?.name ?? ""}
          className={inputClass}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={descriptionId} className="block text-sm font-medium">
          Описание
        </label>
        <textarea
          id={descriptionId}
          name="description"
          rows={2}
          maxLength={2000}
          defaultValue={collection?.description ?? ""}
          className={inputClass}
        />
      </div>

      <label
        htmlFor={visibilityId}
        className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-200 p-3 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
      >
        <input
          id={visibilityId}
          type="checkbox"
          checked={isPrivate}
          onChange={(event) => onPrivateChange(event.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-zinc-900 dark:accent-zinc-100"
        />
        <span>
          <span className="block text-sm font-medium">Приватная</span>
          <span className="block text-xs text-zinc-500 dark:text-zinc-400">
            Видна только участникам пространства. Снимите галочку, чтобы открыть
            коллекцию всем.
          </span>
        </span>
      </label>
    </>
  );
}

export function CollectionCreateDialog({
  workspaceId,
}: {
  workspaceId: number;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<
    CollectionFormState,
    FormData
  >(createCollection, undefined);
  const [isPrivate, setIsPrivate] = useState(true);
  const titleId = useId();

  const closeIfIdle = () => {
    if (!pending) setOpen(false);
  };

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!isPrivate && !window.confirm(publishConfirm)) {
      event.preventDefault();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h2 className="text-xl font-semibold">Коллекции</h2>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          <PlusIcon />
          Новая коллекция
        </button>
      </div>

      {open && (
        <Dialog
          onClose={closeIfIdle}
          labelledBy={titleId}
          panelClassName="max-w-lg"
        >
          <form
            action={formAction}
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            <h2 id={titleId} className="pr-8 text-lg font-semibold">
              Новая коллекция
            </h2>
            <CollectionFields
              workspaceId={workspaceId}
              isPrivate={isPrivate}
              onPrivateChange={setIsPrivate}
            />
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
                {pending ? "Создание…" : "Создать коллекцию"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}

function CollectionEditDialog({
  workspaceId,
  collection,
  onClose,
}: {
  workspaceId: number;
  collection: CollectionFormData;
  onClose: () => void;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<
    CollectionFormState,
    FormData
  >(updateCollection, undefined);
  const [isPrivate, setIsPrivate] = useState(
    collection.visibility === "private",
  );
  const titleId = useId();

  useEffect(() => {
    if (!state?.success) return;
    router.refresh();
    onClose();
  }, [state?.success, router, onClose]);

  const closeIfIdle = () => {
    if (!pending) onClose();
  };

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (
      !isPrivate &&
      collection.visibility !== "public" &&
      !window.confirm(publishConfirm)
    ) {
      event.preventDefault();
    }
  }

  return (
    <Dialog onClose={closeIfIdle} labelledBy={titleId}>
      <form action={formAction} onSubmit={handleSubmit} className="space-y-5">
        <h2 id={titleId} className="pr-8 text-lg font-semibold">
          Редактировать коллекцию
        </h2>
        <CollectionFields
          workspaceId={workspaceId}
          collection={collection}
          isPrivate={isPrivate}
          onPrivateChange={setIsPrivate}
        />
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
            {pending ? "Сохранение…" : "Сохранить"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function CollectionDeleteDialog({
  workspaceId,
  collection,
  onClose,
}: {
  workspaceId: number;
  collection: CollectionFormData;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<
    CollectionFormState,
    FormData
  >(deleteCollection, undefined);
  const titleId = useId();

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
        <input type="hidden" name="id" value={collection.id} />

        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400"
          >
            <TrashIcon className="size-5" />
          </span>
          <div className="min-w-0 space-y-1.5">
            <h2 id={titleId} className="pr-8 text-lg font-semibold">
              Удалить коллекцию?
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Коллекция «{collection.name}» будет удалена. Символы останутся в
              пространстве, а публичная ссылка перестанет работать.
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

export function CollectionEditButton({
  workspaceId,
  collection,
}: {
  workspaceId: number;
  collection: CollectionFormData;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Редактировать коллекцию: ${collection.name}`}
        title="Редактировать коллекцию"
        className={iconButtonClass}
      >
        <PencilIcon />
      </button>
      {open && (
        <CollectionEditDialog
          workspaceId={workspaceId}
          collection={collection}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export function CollectionActions({
  workspaceId,
  collection,
}: {
  workspaceId: number;
  collection: CollectionFormData;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <CollectionEditButton workspaceId={workspaceId} collection={collection} />
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Удалить коллекцию: ${collection.name}`}
        title="Удалить коллекцию"
        className={`${iconButtonClass} hover:bg-red-50 hover:text-red-600 focus-visible:ring-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-400`}
      >
        <TrashIcon />
      </button>
      {open && (
        <CollectionDeleteDialog
          workspaceId={workspaceId}
          collection={collection}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
