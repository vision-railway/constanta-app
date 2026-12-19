import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SymbolDetail } from "@/components/symbol-detail";
import { getSymbolDetail } from "@/lib/symbols";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function SymbolPage({
  params,
}: PageProps<"/w/[slug]/symbols/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="flex w-full flex-1 items-center justify-center">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <SymbolContent params={params} />
    </Suspense>
  );
}

async function SymbolContent({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  await io();
  const { slug, id } = await params;
  const { supabase, workspace, canEdit } = await getWorkspaceContext(slug);
  const symbol = await getSymbolDetail(supabase, workspace.id, id);

  if (!symbol) {
    notFound();
  }

  return (
    <main className="flex w-full max-w-3xl flex-col gap-6">
      <SymbolDetail
        symbol={symbol}
        workspaceId={workspace.id}
        workspaceSlug={workspace.slug}
        canEdit={canEdit}
      />
    </main>
  );
}
