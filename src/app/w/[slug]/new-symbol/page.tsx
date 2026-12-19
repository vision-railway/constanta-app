import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SymbolForm } from "@/components/symbol-form";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function NewSymbolPage({
  params,
}: PageProps<"/w/[slug]/new-symbol">) {
  return (
    <Suspense
      fallback={
        <main className="flex w-full flex-1 items-center justify-center">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <NewSymbolContent params={params} />
    </Suspense>
  );
}

async function NewSymbolContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const { supabase, workspace, canEdit } = await getWorkspaceContext(slug);

  if (!canEdit) {
    notFound();
  }

  const [{ data: sections }, { data: tags }] = await Promise.all([
    supabase
      .from("sections")
      .select("id, name")
      .eq("workspace_id", workspace.id)
      .order("position", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("tags")
      .select("id, name")
      .eq("workspace_id", workspace.id)
      .order("name", { ascending: true }),
  ]);

  return (
    <main className="flex w-full max-w-3xl flex-col gap-6">
      <h2 className="text-xl font-semibold">Новый символ</h2>

      <SymbolForm
        workspaceId={workspace.id}
        workspaceSlug={workspace.slug}
        sections={sections ?? []}
        availableTags={tags ?? []}
      />
    </main>
  );
}
