import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TaxonomyManager } from "@/components/taxonomy-manager";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function TagsPage({ params }: PageProps<"/w/[slug]/tags">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center p-6">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <TagsContent params={params} />
    </Suspense>
  );
}

async function TagsContent({ params }: { params: Promise<{ slug: string }> }) {
  await io();
  const { slug } = await params;
  const { supabase, workspace, canEdit } = await getWorkspaceContext(slug);
  if (!canEdit) notFound();

  const { data: tags } = await supabase
    .from("tags")
    .select("id, name, color")
    .eq("workspace_id", workspace.id)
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
        <h1 className="mt-1 text-2xl font-semibold">Теги</h1>
      </div>
      <TaxonomyManager
        kind="tag"
        workspaceId={workspace.id}
        items={tags ?? []}
      />
    </main>
  );
}
