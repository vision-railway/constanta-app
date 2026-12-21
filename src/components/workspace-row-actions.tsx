"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useState } from "react";
import {
  leaveWorkspace,
  updateWorkspaceSettings,
  type WorkspaceActionState,
} from "@/app/actions/workspaces";
import { DeleteWorkspaceDialog } from "@/components/delete-workspace-dialog";
import { Dialog } from "@/components/dialog";
import { LogOutIcon, PencilIcon, TrashIcon } from "@/components/icons";

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

const primaryButtonClass =
  "rounded-md bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300";

const secondaryButtonClass =
  "rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800";

const iconButtonClass =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

function EditWorkspaceDialog({
  workspace,
  onClose,
}: {
  workspace: { id: number; name: string; description: string };
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<
    WorkspaceActionState,
    FormData
  >(updateWorkspaceSettings, undefined);
  const router = useRouter();
  const titleId = useId();
  const nameId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!state?.success) return;
    router.refresh();
    onClose();
  }, [state?.success, router, onClose]);

  const closeIfIdle = () => {
    if (!pending) onClose();
  };

  return (
    <Dialog onClose={closeIfIdle} labelledBy={titleId}>
      <form action={formAction} className="space-y-5">
        <h2 id={titleId} className="pr-8 text-lg font-semibold">
          Редактировать пространство
        </h2>
        <input type="hidden" name="workspace_id" value={workspace.id} />
        <div className="space-y-1">
          <label htmlFor={nameId} className="block text-sm font-medium">
            Отображаемое название
          </label>
          <input
            id={nameId}
            name="name"
            required
            maxLength={100}
            defaultValue={workspace.name}
            className={inputClass}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={descriptionId} className="block text-sm font-medium">
            Описание
          </label>
          <textarea
            id={descriptionId}
            name="description"
            rows={3}
            maxLength={2000}
            defaultValue={workspace.description}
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
            {pending ? "Сохранение…" : "Сохранить"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function LeaveWorkspaceDialog({
  workspace,
  onClose,
}: {
  workspace: { id: number; name: string };
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<
    WorkspaceActionState,
    FormData
  >(leaveWorkspace, undefined);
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
        <h2 id={titleId} className="pr-8 text-lg font-semibold">
          Покинуть пространство?
        </h2>
        <input type="hidden" name="workspace_id" value={workspace.id} />
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Вы перестанете видеть материалы пространства «{workspace.name}».
          Вернуться можно по новому приглашению.
        </p>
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
            {pending ? "Выход…" : "Покинуть"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function WorkspaceRowActions({
  workspace,
  canEdit,
  canLeave,
  isLastOwner,
}: {
  workspace: { id: number; name: string; slug: string; description: string };
  canEdit: boolean;
  canLeave: boolean;
  isLastOwner: boolean;
}) {
  const [dialog, setDialog] = useState<"edit" | "leave" | "delete" | null>(
    null,
  );
  const close = () => setDialog(null);

  return (
    <div className="flex shrink-0 items-center gap-1">
      {canEdit && (
        <button
          type="button"
          onClick={() => setDialog("edit")}
          aria-label={`Редактировать пространство ${workspace.name}`}
          title="Редактировать"
          className={iconButtonClass}
        >
          <PencilIcon />
        </button>
      )}
      {canLeave && (
        <button
          type="button"
          onClick={() => setDialog("leave")}
          aria-label={`Покинуть пространство ${workspace.name}`}
          title="Покинуть пространство"
          className={iconButtonClass}
        >
          <LogOutIcon />
        </button>
      )}
      {isLastOwner && (
        <button
          type="button"
          disabled
          aria-label={`Нельзя покинуть пространство ${workspace.name}: вы единственный владелец`}
          title="Нельзя покинуть пространство: сначала назначьте другого владельца."
          className={iconButtonClass}
        >
          <LogOutIcon />
        </button>
      )}
      {canEdit && (
        <button
          type="button"
          onClick={() => setDialog("delete")}
          aria-label={`Удалить пространство ${workspace.name}`}
          title="Удалить пространство"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 dark:text-zinc-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
        >
          <TrashIcon />
        </button>
      )}
      {dialog === "edit" && (
        <EditWorkspaceDialog workspace={workspace} onClose={close} />
      )}
      {dialog === "leave" && (
        <LeaveWorkspaceDialog workspace={workspace} onClose={close} />
      )}
      {dialog === "delete" && (
        <DeleteWorkspaceDialog workspace={workspace} onClose={close} />
      )}
    </div>
  );
}
