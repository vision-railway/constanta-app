"use client";

import { useActionState } from "react";
import {
  type CollectionFormState,
  forkPublicCollection,
} from "@/app/actions/collections";

export function ForkCollectionButton({
  collectionId,
  label = "Скопировать себе",
}: {
  collectionId: number;
  label?: string;
}) {
  const [state, formAction, pending] = useActionState<
    CollectionFormState,
    FormData
  >(forkPublicCollection, undefined);

  return (
    <form action={formAction} className="space-y-1">
      <input type="hidden" name="collection_id" value={collectionId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
      >
        {pending ? "Копирование…" : label}
      </button>
      {state?.error && (
        <p role="alert" className="text-xs text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}
