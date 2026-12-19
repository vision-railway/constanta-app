import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CollectionPickerButton } from "@/components/collection-picker";
import { PageLoading, PageShell } from "@/components/page-shell";
import { SymbolDetail } from "@/components/symbol-detail";
import {
  getPublicCollectionContext,
  getPublicSymbolCopyState,
} from "@/lib/collections";
import { createClient } from "@/lib/supabase/server";
import { getSymbolDetail } from "@/lib/symbols";

export default function PublicSymbolPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string; collection: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PublicSymbolContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PublicSymbolContent({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string; collection: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await io();
  const {
    workspace: workspaceSlug,
    collection: collectionSlug,
    id,
  } = await params;
  const { from } = await searchParams;
  const fromQuery = from === "favorites" ? "?from=favorites" : "";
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
    <PageShell>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <p className="text-sm">
          <Link
            href={`/c/${collection.workspace.slug}/${collection.slug}${fromQuery}`}
            className="text-zinc-600 hover:underline dark:text-zinc-400"
          >
            ← {collection.name}
          </Link>
        </p>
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
      </div>
    </PageShell>
  );
}
