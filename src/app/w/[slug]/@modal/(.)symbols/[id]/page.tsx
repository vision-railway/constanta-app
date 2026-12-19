import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Modal } from "@/components/modal";
import { SymbolDetail } from "@/components/symbol-detail";
import { getSymbolDetail } from "@/lib/symbols";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function SymbolModalPage({
  params,
}: PageProps<"/w/[slug]/symbols/[id]">) {
  return (
    <Suspense fallback={null}>
      <SymbolModalContent params={params} />
    </Suspense>
  );
}

async function SymbolModalContent({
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
    <Modal path={`/w/${workspace.slug}/symbols/${symbol.id}`}>
      <SymbolDetail
        symbol={symbol}
        workspaceId={workspace.id}
        workspaceSlug={workspace.slug}
        canEdit={canEdit}
      />
    </Modal>
  );
}
