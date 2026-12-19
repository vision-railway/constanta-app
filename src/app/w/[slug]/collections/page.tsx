import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { CollectionForm } from "@/components/collection-form";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function CollectionsPage({
  params,
}: PageProps<"/w/[slug]/collections">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center p-6">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <CollectionsContent params={params} />
    </Suspense>
  );
}

async function CollectionsContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const { supabase, workspace, canEdit } = await getWorkspaceContext(slug);

  const { data: collections } = await supabase
    .from("collections")
    .select("id, name, description, visibility")
    .eq("workspace_id", workspace.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <div>
        <Link
          href={`/w/${workspace.slug}`}
          className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
        >
          ← {workspace.name}
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">Коллекции</h1>
      </div>

      <ul className="space-y-3">
        {collections && collections.length > 0 ? (
          collections.map((collection) => (
            <li key={collection.id}>
              <Link
                href={`/w/${workspace.slug}/collections/${collection.id}`}
                className="flex items-start justify-between gap-4 rounded-lg border border-zinc-200 p-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
              >
                <div className="min-w-0">
                  <p className="font-medium">{collection.name}</p>
                  {collection.description && (
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {collection.description}
                    </p>
                  )}
                </div>
                <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {collection.visibility === "public"
                    ? "публичная"
                    : "приватная"}
                </span>
              </Link>
            </li>
          ))
        ) : (
          <li className="text-sm text-zinc-600 dark:text-zinc-400">
            Пока нет коллекций.
          </li>
        )}
      </ul>

      {canEdit && (
        <section className="space-y-3 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <h2 className="text-lg font-medium">Новая коллекция</h2>
          <CollectionForm workspaceId={workspace.id} />
        </section>
      )}
    </main>
  );
}
