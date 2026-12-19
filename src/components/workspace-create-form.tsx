"use client";

import { useActionState } from "react";
import {
  createWorkspace,
  type WorkspaceFormState,
} from "@/app/actions/workspaces";

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700";

export function WorkspaceCreateForm() {
  const [state, formAction, pending] = useActionState<
    WorkspaceFormState,
    FormData
  >(createWorkspace, undefined);

  return (
    <form action={formAction} className="space-y-3">
      <div className="space-y-1">
        <label htmlFor="workspace-name" className="block text-sm font-medium">
          Название пространства
        </label>
        <input
          id="workspace-name"
          name="name"
          required
          maxLength={100}
          placeholder="Например, Физический кружок"
          className={inputClass}
        />
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        {pending ? "Создание…" : "Создать пространство"}
      </button>
    </form>
  );
}
