import { io } from "next/cache";
import Link from "next/link";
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
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center p-6">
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
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <Link
        href={`/w/${workspace.slug}`}
        className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
      >
        ← {workspace.name}
      </Link>
      <SymbolDetail
        symbol={symbol}
        workspaceSlug={workspace.slug}
        canEdit={canEdit}
      />
    </main>
  );
}
