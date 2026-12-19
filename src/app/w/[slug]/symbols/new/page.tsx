import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SymbolForm } from "@/components/symbol-form";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function NewSymbolPage({
  params,
}: PageProps<"/w/[slug]/symbols/new">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center p-6">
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
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <div>
        <Link
          href={`/w/${workspace.slug}`}
          className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
        >
          ← {workspace.name}
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">Новый символ</h1>
      </div>

      <SymbolForm
        workspaceId={workspace.id}
        workspaceSlug={workspace.slug}
        sections={sections ?? []}
        tags={tags ?? []}
      />
    </main>
  );
}
