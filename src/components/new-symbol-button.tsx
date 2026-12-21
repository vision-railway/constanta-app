"use client";

import { useState } from "react";
import { PlusIcon } from "@/components/icons";
import type { SectionOption } from "@/components/section-select";
import { SymbolFormDialog } from "@/components/symbol-form";

export function NewSymbolButton({
  workspaceId,
  sections,
  availableTags,
}: {
  workspaceId: number;
  sections: SectionOption[];
  availableTags: { id: number; name: string }[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        <PlusIcon />
        Новый символ
      </button>
      {open && (
        <SymbolFormDialog
          title="Новый символ"
          workspaceId={workspaceId}
          sections={sections}
          availableTags={availableTags}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
