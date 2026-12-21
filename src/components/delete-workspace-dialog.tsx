"use client";

import { useActionState, useId, useState } from "react";
import {
  deleteWorkspace,
  type WorkspaceActionState,
} from "@/app/actions/workspaces";
import { Dialog } from "@/components/dialog";

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

const secondaryButtonClass =
  "rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800";

export function DeleteWorkspaceDialog({
  workspace,
  onClose,
}: {
  workspace: { id: number; name: string; slug: string };
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<
    WorkspaceActionState,
    FormData
  >(deleteWorkspace, undefined);
  const [confirmation, setConfirmation] = useState("");
  const titleId = useId();
  const inputId = useId();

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
        <h2 id={titleId} className="pr-8 text-lg font-semibold">
          Удалить пространство?
        </h2>
        <input type="hidden" name="workspace_id" value={workspace.id} />
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Пространство «{workspace.name}» и все его материалы, коллекции,
          участники и приглашения будут удалены. Действие нельзя отменить.
        </p>
        <div className="space-y-1">
          <label htmlFor={inputId} className="block text-sm font-medium">
            Введите{" "}
            <span className="font-mono font-semibold">{workspace.slug}</span>{" "}
            для подтверждения
          </label>
          <input
            id={inputId}
            name="confirm_name"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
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
            disabled={pending || confirmation.trim() !== workspace.slug}
            className="rounded-md bg-red-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
          >
            {pending ? "Удаление…" : "Удалить пространство"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
