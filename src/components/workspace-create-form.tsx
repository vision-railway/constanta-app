"use client";

import { useActionState, useId, useState } from "react";
import {
  createWorkspace,
  type WorkspaceFormState,
} from "@/app/actions/workspaces";
import { Dialog } from "@/components/dialog";
import { PlusIcon } from "@/components/icons";

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

const primaryButtonClass =
  "rounded-md bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300";

const secondaryButtonClass =
  "rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800";

export function WorkspaceCreateDialog() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<
    WorkspaceFormState,
    FormData
  >(createWorkspace, undefined);
  const titleId = useId();

  const closeIfIdle = () => {
    if (!pending) setOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Ваши пространства</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Создавайте пространства, приглашайте участников и настраивайте роли.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          <PlusIcon />
          Новое пространство
        </button>
      </div>

      {open && (
        <Dialog
          onClose={closeIfIdle}
          labelledBy={titleId}
          panelClassName="max-w-lg"
        >
          <form action={formAction} className="space-y-5">
            <h2 id={titleId} className="pr-8 text-lg font-semibold">
              Новое пространство
            </h2>
            <div className="space-y-1">
              <label
                htmlFor="workspace-slug"
                className="block text-sm font-medium"
              >
                Имя пространства
              </label>
              <input
                id="workspace-slug"
                name="slug"
                required
                maxLength={50}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className={inputClass}
              />
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Строчные латинские буквы, цифры и дефис. Имя нельзя будет
                изменить.
              </p>
            </div>
            <div className="space-y-1">
              <label
                htmlFor="workspace-name"
                className="block text-sm font-medium"
              >
                Отображаемое название
              </label>
              <input
                id="workspace-name"
                name="name"
                required
                maxLength={100}
                className={inputClass}
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="workspace-description"
                className="block text-sm font-medium"
              >
                Описание
              </label>
              <textarea
                id="workspace-description"
                name="description"
                rows={3}
                maxLength={2000}
                placeholder="Необязательно"
                className={inputClass}
              />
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
                className={primaryButtonClass}
              >
                {pending ? "Создание…" : "Создать пространство"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
