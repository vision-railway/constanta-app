"use client";

import { useState } from "react";
import { removeSymbolFromCollection } from "@/app/actions/collections";
import { Dialog } from "@/components/dialog";
import { FitLatex } from "@/components/fit-latex";
import { TrashIcon } from "@/components/icons";
import type { SectionOption } from "@/components/section-select";
import {
  SymbolDetail,
  type SymbolDetailSymbol,
} from "@/components/symbol-detail";
import {
  SymbolFormDialog,
  type SymbolFormSymbol,
} from "@/components/symbol-form";
import type { CollectionOption } from "@/lib/collections";

export type CollectionSymbolRow = SymbolDetailSymbol & {
  section_id: string | null;
};

type SymbolDialog =
  | { mode: "view"; id: string }
  | { mode: "edit"; id: string; backToView: boolean }
  | null;

export function CollectionSymbolList({
  workspaceId,
  collectionId,
  canEdit,
  symbols,
  collections,
  collectionIdsBySymbol,
  sections,
  availableTags,
}: {
  workspaceId: string;
  collectionId: string;
  canEdit: boolean;
  symbols: CollectionSymbolRow[];
  collections: CollectionOption[];
  collectionIdsBySymbol: Record<string, string[]>;
  sections: SectionOption[];
  availableTags: { id: string; name: string }[];
}) {
  const [dialog, setDialog] = useState<SymbolDialog>(null);
  const selectedSymbol =
    dialog && "id" in dialog
      ? symbols.find((symbol) => symbol.id === dialog.id)
      : undefined;
  const editSymbol: SymbolFormSymbol | undefined =
    dialog?.mode === "edit" && selectedSymbol
      ? {
          id: selectedSymbol.id,
          name: selectedSymbol.name,
          latex: selectedSymbol.latex,
          kind: selectedSymbol.kind ?? "",
          value: selectedSymbol.value ?? "",
          unit: selectedSymbol.unit ?? "",
          notes_md: selectedSymbol.notes_md,
          section_id: selectedSymbol.section_id ?? "",
          aliases: selectedSymbol.aliases.join(", "),
          tagNames: selectedSymbol.tags,
        }
      : undefined;

  return (
    <>
      <ul className="space-y-2">
        {symbols.map((symbol) => (
          <li
            key={symbol.id}
            className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
          >
            <button
              type="button"
              onClick={() => setDialog({ mode: "view", id: symbol.id })}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <span className="block w-32 shrink-0 sm:w-48">
                <FitLatex latex={symbol.latex} frameClassName="h-20 w-full" />
              </span>
              <span className="min-w-0">
                <span className="block font-medium">{symbol.name}</span>
                {symbol.section && (
                  <span className="block text-sm text-zinc-600 dark:text-zinc-400">
                    {symbol.section.name}
                  </span>
                )}
              </span>
            </button>
            {canEdit && (
              <form action={removeSymbolFromCollection}>
                <input type="hidden" name="workspace_id" value={workspaceId} />
                <input
                  type="hidden"
                  name="collection_id"
                  value={collectionId}
                />
                <input type="hidden" name="symbol_id" value={symbol.id} />
                <button
                  type="submit"
                  aria-label={`Убрать ${symbol.name} из коллекции`}
                  title="Убрать из коллекции"
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 dark:text-zinc-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                >
                  <TrashIcon />
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
      {dialog?.mode === "view" && selectedSymbol && (
        <Dialog
          onClose={() => setDialog(null)}
          panelClassName="max-w-2xl pt-12"
        >
          <SymbolDetail
            symbol={selectedSymbol}
            workspaceId={workspaceId}
            canEdit={canEdit}
            collections={collections}
            collectionIds={collectionIdsBySymbol[selectedSymbol.id] ?? []}
            onEdit={() =>
              setDialog({
                mode: "edit",
                id: selectedSymbol.id,
                backToView: true,
              })
            }
            onDeleted={() => setDialog(null)}
          />
        </Dialog>
      )}
      {dialog?.mode === "edit" && editSymbol && (
        <SymbolFormDialog
          title="Редактирование символа"
          subtitle={editSymbol.name}
          workspaceId={workspaceId}
          sections={sections}
          availableTags={availableTags}
          symbol={editSymbol}
          onClose={() =>
            setDialog(
              dialog.backToView ? { mode: "view", id: dialog.id } : null,
            )
          }
        />
      )}
    </>
  );
}
