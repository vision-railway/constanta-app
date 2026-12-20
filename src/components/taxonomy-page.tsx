import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  type TaxonomyKind,
  TaxonomyManager,
} from "@/components/taxonomy-manager";
import { getWorkspaceContext } from "@/lib/workspaces";

export function TaxonomyPage({
  kind,
  params,
}: {
  kind: TaxonomyKind;
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="flex w-full flex-1 items-center justify-center">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <TaxonomyContent kind={kind} params={params} />
    </Suspense>
  );
}

async function TaxonomyContent({
  kind,
  params,
}: {
  kind: TaxonomyKind;
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const { supabase, workspace, canEdit } = await getWorkspaceContext(slug);
  if (!canEdit) notFound();

  const table = kind === "section" ? "sections" : "tags";
  const { data: items } = await supabase
    .from(table)
    .select("id, name, color, created_at, updated_at")
    .eq("workspace_id", workspace.id)
    .order("name", { ascending: true });

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <TaxonomyManager
        kind={kind}
        workspaceId={workspace.id}
        items={items ?? []}
      />
    </main>
  );
}
