import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type CollectionOption = {
  id: number;
  name: string;
};

export type FavoriteCollection = {
  id: number;
  name: string;
  slug: string;
  description: string;
  workspace: { name: string; slug: string };
};

export async function getWorkspaceCollections(
  supabase: SupabaseClient<Database>,
  workspaceId: number,
): Promise<CollectionOption[]> {
  const { data } = await supabase
    .from("collections")
    .select("id, name")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("name", { ascending: true });

  return data ?? [];
}

export async function getPersonalWorkspace(
  supabase: SupabaseClient<Database>,
  userId: string,
) {
  const { data } = await supabase
    .from("workspaces")
    .select("id, slug, workspace_members!inner(user_id)")
    .eq("is_personal", true)
    .eq("workspace_members.user_id", userId)
    .is("deleted_at", null)
    .maybeSingle();

  return data;
}

export async function getPersonalAccountMenu(
  supabase: SupabaseClient<Database>,
  userId: string,
) {
  const personal = await getPersonalWorkspace(supabase, userId);
  if (!personal) return undefined;

  const { count } = await supabase
    .from("symbols")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", personal.id)
    .is("deleted_at", null);

  return { slug: personal.slug, symbolsCount: count ?? 0 };
}

export async function getPublicSymbolCopyState(
  supabase: SupabaseClient<Database>,
  userId: string | null,
  workspaceId: number,
  symbolIds: number[],
) {
  const empty = {
    canCopy: false,
    collections: [] as CollectionOption[],
    sections: [] as { id: number; name: string; color: string | null }[],
    copiesByOrigin: new Map<
      number,
      { symbolId: number; collectionIds: number[] }
    >(),
  };
  if (!userId) return empty;

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();
  if (membership) return empty;

  const personal = await getPersonalWorkspace(supabase, userId);
  const [{ data: copies }, collections, { data: sections }] = await Promise.all(
    [
      personal && symbolIds.length > 0
        ? supabase
            .from("symbols")
            .select("id, origin_symbol_id")
            .eq("workspace_id", personal.id)
            .is("deleted_at", null)
            .in("origin_symbol_id", symbolIds)
        : Promise.resolve({ data: [] }),
      personal
        ? getWorkspaceCollections(supabase, personal.id)
        : Promise.resolve([]),
      personal
        ? supabase
            .from("sections")
            .select("id, name, color")
            .eq("workspace_id", personal.id)
            .order("position", { ascending: true })
            .order("name", { ascending: true })
        : Promise.resolve({ data: [] }),
    ],
  );

  const copiesByOrigin = new Map<
    number,
    { symbolId: number; collectionIds: number[] }
  >();
  const copyRows = copies ?? [];
  if (personal && copyRows.length > 0) {
    const { data: links } = await supabase
      .from("collection_symbols")
      .select("symbol_id, collection_id")
      .eq("workspace_id", personal.id)
      .in(
        "symbol_id",
        copyRows.map((copy) => copy.id),
      );
    for (const copy of copyRows) {
      if (!copy.origin_symbol_id) continue;
      copiesByOrigin.set(copy.origin_symbol_id, {
        symbolId: copy.id,
        collectionIds: (links ?? [])
          .filter((link) => link.symbol_id === copy.id)
          .map((link) => link.collection_id),
      });
    }
  }

  return {
    canCopy: true,
    collections: collections ?? [],
    sections: sections ?? [],
    copiesByOrigin,
  };
}

export async function getFavoriteCollections(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<FavoriteCollection[]> {
  const { data } = await supabase
    .from("collection_stars")
    .select(
      "created_at, collections!inner(id, name, slug, description, visibility, deleted_at, workspaces!inner(id, name, slug, deleted_at, workspace_members(user_id)))",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  const favorites: FavoriteCollection[] = [];
  for (const row of data ?? []) {
    const collection = row.collections;
    const workspace = collection?.workspaces;
    if (
      !collection ||
      collection.visibility !== "public" ||
      collection.deleted_at ||
      !workspace ||
      workspace.deleted_at ||
      workspace.workspace_members.some((member) => member.user_id === userId)
    ) {
      continue;
    }
    favorites.push({
      id: collection.id,
      name: collection.name,
      slug: collection.slug,
      description: collection.description,
      workspace: { name: workspace.name, slug: workspace.slug },
    });
  }
  return favorites;
}
