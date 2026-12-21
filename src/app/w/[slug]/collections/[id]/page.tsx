import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { forkCollection } from "@/app/actions/collections";
import { CollectionActions } from "@/components/collection-form";
import {
  CollectionSymbolList,
  type CollectionSymbolRow,
} from "@/components/collection-symbol-list";
import { parseCollectionSymbolFilters } from "@/lib/collection-symbol-filters";
import { getWorkspaceCollections } from "@/lib/collections";
import { parseId } from "@/lib/validation/symbols";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function CollectionPage({
  params,
  searchParams,
}: PageProps<"/w/[slug]/collections/[id]">) {
  return (
    <Suspense
      fallback={
        <main className="flex w-full flex-1 items-center justify-center">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <CollectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CollectionContent({
  params,
  searchParams,
}: Pick<PageProps<"/w/[slug]/collections/[id]">, "params" | "searchParams">) {
  await io();
  const { slug, id } = await params;
  const collectionId = parseId(id);
  if (collectionId === null) notFound();
  const initialFilters = parseCollectionSymbolFilters(await searchParams);
  const { supabase, userId, workspace, canEdit } =
    await getWorkspaceContext(slug);

  const [
    { data: collection },
    { data: items },
    { data: workspaces },
    collections,
    { data: links },
    { data: sections },
    { data: tags },
  ] = await Promise.all([
    supabase
      .from("collections")
      .select("id, name, slug, description, visibility")
      .eq("id", collectionId)
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("collection_symbols")
      .select(
        "symbol_id, position, symbols(id, latex, name, aliases, kind, value, unit, notes_md, section_id, created_at, updated_at, deleted_at, sections(name, color), symbol_tags(tags(name)))",
      )
      .eq("collection_id", collectionId)
      .eq("workspace_id", workspace.id)
      .order("position", { ascending: true }),
    supabase
      .from("workspaces")
      .select("id, name, slug, workspace_members!inner(user_id, role)")
      .eq("workspace_members.user_id", userId)
      .eq("is_official", false)
      .is("deleted_at", null),
    getWorkspaceCollections(supabase, workspace.id),
    supabase
      .from("collection_symbols")
      .select("symbol_id, collection_id")
      .eq("workspace_id", workspace.id),
    supabase
      .from("sections")
      .select("id, name, color")
      .eq("workspace_id", workspace.id)
      .order("position", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("tags")
      .select("id, name")
      .eq("workspace_id", workspace.id)
      .order("name", { ascending: true }),
  ]);

  if (!collection) {
    notFound();
  }

  const rows: CollectionSymbolRow[] = (items ?? []).flatMap((item) => {
    const symbol = item.symbols;
    if (!symbol || symbol.deleted_at) return [];
    return [
      {
        id: symbol.id,
        latex: symbol.latex,
        name: symbol.name,
        aliases: symbol.aliases,
        kind: symbol.kind,
        value: symbol.value,
        unit: symbol.unit,
        notes_md: symbol.notes_md,
        section_id: symbol.section_id,
        section: symbol.sections,
        tags: symbol.symbol_tags
          .map((tag) => tag.tags?.name)
          .filter((name): name is string => Boolean(name)),
        created_at: symbol.created_at,
        updated_at: symbol.updated_at,
        position: item.position,
      },
    ];
  });
  const collectionIdsBySymbol: Record<number, number[]> = {};
  for (const link of links ?? []) {
    const ids = collectionIdsBySymbol[link.symbol_id] ?? [];
    ids.push(link.collection_id);
    collectionIdsBySymbol[link.symbol_id] = ids;
  }
  const forkTargets = (workspaces ?? []).filter(
    (target) =>
      target.id !== workspace.id &&
      target.workspace_members.some(
        (member) =>
          member.user_id === userId &&
          (member.role === "owner" || member.role === "editor"),
      ),
  );

  return (
    <main className="flex w-full flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link
            href={`/w/${workspace.slug}/collections`}
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            ← Коллекции
          </Link>
          <h2 className="mt-1 text-xl font-semibold">{collection.name}</h2>
          {collection.visibility === "public" && (
            <Link
              href={`/c/${workspace.slug}/${collection.slug}`}
              className="mt-1 inline-block text-sm underline"
            >
              Публичная ссылка
            </Link>
          )}
          {collection.description && (
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {collection.description}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-start gap-2">
          <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {collection.visibility === "public" ? "публичная" : "приватная"}
          </span>
          {canEdit && (
            <CollectionActions
              workspaceId={workspace.id}
              collection={{
                id: collection.id,
                name: collection.name,
                description: collection.description,
                visibility: collection.visibility,
              }}
            />
          )}
        </div>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">Символы</h2>
        {rows.length > 0 ? (
          <CollectionSymbolList
            workspaceId={workspace.id}
            collectionId={collection.id}
            canEdit={canEdit}
            symbols={rows}
            collections={collections}
            collectionIdsBySymbol={collectionIdsBySymbol}
            sections={sections ?? []}
            availableTags={tags ?? []}
            initialFilters={initialFilters}
          />
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            В коллекции пока нет символов.
          </p>
        )}
      </section>

      {forkTargets.length > 0 && (
        <form
          action={forkCollection}
          className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800"
        >
          <input type="hidden" name="collection_id" value={collection.id} />
          <input type="hidden" name="workspace_slug" value={workspace.slug} />
          <select
            name="target_workspace_id"
            required
            aria-label="Целевое пространство"
            className="rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
          >
            <option value="">Скопировать в пространство…</option>
            {forkTargets.map((target) => (
              <option key={target.id} value={target.id}>
                {target.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Скопировать
          </button>
        </form>
      )}
    </main>
  );
}
