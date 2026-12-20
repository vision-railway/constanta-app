"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useState } from "react";
import { deleteSymbol, type SymbolFormState } from "@/app/actions/symbols";
import { Dialog } from "@/components/dialog";
import { TrashIcon } from "@/components/icons";

export function SymbolDeleteButton({
  workspaceId,
  symbolId,
  symbolName,
  className = "",
  onDeleted,
}: {
  workspaceId: string;
  symbolId: string;
  symbolName: string;
  className?: string;
  onDeleted?: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<
    SymbolFormState,
    FormData
  >(deleteSymbol, undefined);
  const titleId = useId();

  useEffect(() => {
    if (!state?.success) return;
    router.refresh();
    onDeleted?.();
  }, [state?.success, router, onDeleted]);

  const closeIfIdle = () => {
    if (!pending) setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Удалить символ: ${symbolName}`}
        title="Удалить символ"
        className={`inline-flex size-9 items-center justify-center rounded-md text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 dark:text-red-400 dark:hover:bg-red-950/40 ${className}`}
      >
        <TrashIcon />
      </button>
      {open && (
        <Dialog
          onClose={closeIfIdle}
          labelledBy={titleId}
          panelClassName="max-w-md"
        >
          <form action={formAction} className="space-y-5">
            <input type="hidden" name="workspace_id" value={workspaceId} />
            <input type="hidden" name="symbol_id" value={symbolId} />

            <div className="flex items-start gap-4">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400"
              >
                <TrashIcon className="size-5" />
              </span>
              <div className="min-w-0 space-y-1.5">
                <h2 id={titleId} className="pr-8 text-lg font-semibold">
                  Удалить символ?
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Символ «{symbolName}» будет удалён из пространства.
                </p>
              </div>
            </div>

            {state?.message && (
              <p
                role="alert"
                className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
              >
                {state.message}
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
                disabled={pending}
                className="rounded-md bg-red-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {pending ? "Удаление…" : "Удалить"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
