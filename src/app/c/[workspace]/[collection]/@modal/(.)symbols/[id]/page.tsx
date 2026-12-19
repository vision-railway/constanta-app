import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CollectionPickerButton } from "@/components/collection-picker";
import { Modal } from "@/components/modal";
import { SymbolDetail } from "@/components/symbol-detail";
import {
  getPublicCollectionContext,
  getPublicSymbolCopyState,
} from "@/lib/collections";
import { createClient } from "@/lib/supabase/server";
import { getSymbolDetail } from "@/lib/symbols";

export default function PublicSymbolModalPage({
  params,
}: {
  params: Promise<{ workspace: string; collection: string; id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <PublicSymbolModalContent params={params} />
    </Suspense>
  );
}

async function PublicSymbolModalContent({
  params,
}: {
  params: Promise<{ workspace: string; collection: string; id: string }>;
}) {
  await io();
  const {
    workspace: workspaceSlug,
    collection: collectionSlug,
    id,
  } = await params;
  const supabase = await createClient();
  const collection = await getPublicCollectionContext(
    supabase,
    workspaceSlug,
    collectionSlug,
  );

  if (!collection) {
    notFound();
  }

  const symbol = await getSymbolDetail(supabase, collection.workspace.id, id);
  if (!symbol) {
    notFound();
  }

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub ?? null;
  const copyState = await getPublicSymbolCopyState(
    supabase,
    userId,
    collection.workspace.id,
    [symbol.id],
  );
  const copy = copyState.copiesByOrigin.get(symbol.id);

  return (
    <Modal
      path={`/c/${collection.workspace.slug}/${collection.slug}/symbols/${symbol.id}`}
    >
      <SymbolDetail
        symbol={symbol}
        actions={
          copyState.canCopy ? (
            <CollectionPickerButton
              symbolId={symbol.id}
              mode="import"
              collections={copyState.collections}
              initialIds={copy?.collectionIds ?? []}
              alreadyImported={Boolean(copy)}
              variant="button"
            />
          ) : undefined
        }
      />
    </Modal>
  );
}
