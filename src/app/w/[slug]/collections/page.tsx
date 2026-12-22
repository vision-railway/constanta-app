import { io } from "next/cache";
import { Suspense } from "react";
import {
  CollectionCreateDialog,
  CollectionEditButton,
} from "@/components/collection-form";
import {
  CollectionBadge,
  CollectionCard,
  CollectionList,
  CollectionSearchForm,
  collectionEmptyMessage,
} from "@/components/collection-list";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function CollectionsPage({
  params,
  searchParams,
}: PageProps<"/w/[slug]/collections">) {
  return (
    <Suspense
      fallback={
        <main className="flex w-full flex-1 items-center justify-center">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <CollectionsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CollectionsContent({
  params,
  searchParams,
}: Pick<PageProps<"/w/[slug]/collections">, "params" | "searchParams">) {
  await io();
  const { slug } = await params;
  const queryParams = await searchParams;
  const query =
    typeof queryParams.q === "string" ? queryParams.q.trim().slice(0, 100) : "";
  const { supabase, workspace, canEdit } = await getWorkspaceContext(slug);

  const { data: collections } = await supabase
    .from("collections")
    .select("id, name, description, visibility")
    .eq("workspace_id", workspace.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  const needle = query.toLocaleLowerCase("ru");
  const rows = (collections ?? []).filter(
    (collection) =>
      !needle ||
      [collection.name, collection.description].some((value) =>
        (value ?? "").toLocaleLowerCase("ru").includes(needle),
      ),
  );

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {canEdit ? (
        <CollectionCreateDialog workspaceId={workspace.id} />
      ) : (
        <h2 className="text-xl font-semibold">Коллекции</h2>
      )}

      <CollectionSearchForm
        action={`/w/${workspace.slug}/collections`}
        query={query}
        label="Поиск коллекций"
        placeholder="Поиск по названию или описанию"
      />

      {rows.length > 0 ? (
        <CollectionList>
          {rows.map((collection) => (
            <CollectionCard
              key={collection.id}
              href={`/w/${workspace.slug}/collections/${collection.id}`}
              name={collection.name}
              badge={
                <CollectionBadge>
                  {collection.visibility === "public"
                    ? "публичная"
                    : "приватная"}
                </CollectionBadge>
              }
              description={collection.description}
              actions={
                canEdit ? (
                  <CollectionEditButton
                    workspaceId={workspace.id}
                    collection={{
                      id: collection.id,
                      name: collection.name,
                      description: collection.description ?? "",
                      visibility: collection.visibility,
                    }}
                  />
                ) : undefined
              }
            />
          ))}
        </CollectionList>
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {collectionEmptyMessage(query, "Пока нет коллекций.")}
        </p>
      )}
    </main>
  );
}
