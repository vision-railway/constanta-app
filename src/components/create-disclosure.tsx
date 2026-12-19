"use client";

import { type ReactNode, useId, useState } from "react";
import { PlusIcon } from "@/components/icons";

export function CreateDisclosure({
  title,
  description,
  actionLabel,
  children,
}: {
  title: string;
  description?: string;
  actionLabel: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{title}</h2>
          {description && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          <PlusIcon />
          {actionLabel}
        </button>
      </div>
      {open && (
        <div
          id={panelId}
          className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
        >
          {children}
        </div>
      )}
    </div>
  );
}
