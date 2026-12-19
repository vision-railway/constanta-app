import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CreateDisclosure } from "@/components/create-disclosure";
import {
  TaxonomyCreateForm,
  TaxonomyManager,
} from "@/components/taxonomy-manager";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function SectionsPage({
  params,
}: PageProps<"/w/[slug]/sections">) {
  return (
    <Suspense
      fallback={
        <main className="flex w-full flex-1 items-center justify-center">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <SectionsContent params={params} />
    </Suspense>
  );
}

async function SectionsContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const { supabase, workspace, canEdit } = await getWorkspaceContext(slug);
  if (!canEdit) notFound();

  const { data: sections } = await supabase
    .from("sections")
    .select("id, name, color")
    .eq("workspace_id", workspace.id)
    .order("position", { ascending: true })
    .order("name", { ascending: true });

  return (
    <main className="flex w-full max-w-3xl flex-col gap-6">
      <CreateDisclosure
        title="Управление разделами"
        description="Создавайте разделы, меняйте название и цвет. Символы остаются привязанными к разделам."
        actionLabel="Новый раздел"
      >
        <TaxonomyCreateForm kind="section" workspaceId={workspace.id} />
      </CreateDisclosure>
      <TaxonomyManager
        kind="section"
        workspaceId={workspace.id}
        items={sections ?? []}
      />
    </main>
  );
}
