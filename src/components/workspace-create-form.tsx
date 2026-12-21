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
        <label htmlFor="workspace-slug" className="block text-sm font-medium">
          Адрес
        </label>
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-sm text-zinc-500">/w/</span>
          <input
            id="workspace-slug"
            name="slug"
            required
            maxLength={50}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="dinamika-kogan"
            className={inputClass}
          />
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Строчные латинские буквы, цифры и дефис. Адрес нельзя будет изменить.
        </p>
      </div>
      <div className="space-y-1">
        <label htmlFor="workspace-name" className="block text-sm font-medium">
          Отображаемое название
        </label>
        <input
          id="workspace-name"
          name="name"
          required
          maxLength={100}
          placeholder="Например, Динамика пути Когана"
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
