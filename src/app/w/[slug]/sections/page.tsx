import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TaxonomyManager } from "@/components/taxonomy-manager";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function SectionsPage({
  params,
}: PageProps<"/w/[slug]/sections">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center p-6">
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
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <div>
        <Link
          href={`/w/${workspace.slug}`}
          className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
        >
          ← {workspace.name}
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">Разделы</h1>
      </div>
      <TaxonomyManager
        kind="section"
        workspaceId={workspace.id}
        items={sections ?? []}
      />
    </main>
  );
}
