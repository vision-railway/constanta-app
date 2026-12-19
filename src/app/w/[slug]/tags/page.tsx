import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TaxonomyManager } from "@/components/taxonomy-manager";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function TagsPage({ params }: PageProps<"/w/[slug]/tags">) {
  return (
    <Suspense
      fallback={
        <main className="flex w-full flex-1 items-center justify-center">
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
    <main className="flex w-full max-w-3xl flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold">Управление тегами</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Новые теги удобнее добавлять прямо в форме символа. Здесь можно
          переименовать или удалить существующие.
        </p>
      </div>
      <TaxonomyManager
        kind="tag"
        workspaceId={workspace.id}
        items={tags ?? []}
      />
    </main>
  );
}
