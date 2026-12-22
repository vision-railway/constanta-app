import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type CollectionOption = {
  id: number;
  name: string;
};

export type CollectionPickerTarget = {
  id: number;
  name: string;
  isPersonal: boolean;
  isSource: boolean;
  hasSymbol: boolean;
  collections: CollectionOption[];
  sections: { id: number; name: string; color: string | null }[];
  initialIds: number[];
};

export type FavoriteCollection = {
  id: number;
  name: string;
  slug: string;
  description: string;
  workspace: { name: string; slug: string };
};

export async function getCollectionPickerTargets(
  supabase: SupabaseClient<Database>,
  userId: string,
  symbolId: number,
): Promise<CollectionPickerTarget[] | null> {
  const { data: source } = await supabase
    .from("symbols")
    .select("id, workspace_id")
    .eq("id", symbolId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!source) return null;

  const { data: workspaces } = await supabase
    .from("workspaces")
    .select("id, name, is_personal, workspace_members!inner(user_id, role)")
    .eq("workspace_members.user_id", userId)
    .is("deleted_at", null);

  const editable = (workspaces ?? [])
    .filter((workspace) => {
      const role = workspace.workspace_members.find(
        (member) => member.user_id === userId,
      )?.role;
      return workspace.is_personal || role === "owner" || role === "editor";
    })
    .sort(
      (a, b) =>
        Number(b.is_personal) - Number(a.is_personal) ||
        a.name.localeCompare(b.name, "ru"),
    );
  if (editable.length === 0) return [];

  const workspaceIds = editable.map((workspace) => workspace.id);
  const [{ data: collections }, { data: sections }, { data: copies }] =
    await Promise.all([
      supabase
        .from("collections")
        .select("id, name, workspace_id")
        .in("workspace_id", workspaceIds)
        .is("deleted_at", null)
        .order("name", { ascending: true }),
      supabase
        .from("sections")
        .select("id, name, color, workspace_id")
        .in("workspace_id", workspaceIds)
        .order("position", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("symbols")
        .select("id, workspace_id")
        .in("workspace_id", workspaceIds)
        .eq("origin_symbol_id", symbolId)
        .is("deleted_at", null),
    ]);

  const copyByWorkspace = new Map<number, number>();
  for (const copy of copies ?? []) {
    if (!copyByWorkspace.has(copy.workspace_id)) {
      copyByWorkspace.set(copy.workspace_id, copy.id);
    }
  }

  const symbolByWorkspace = new Map<number, number>();
  for (const workspace of editable) {
    const targetSymbolId =
      workspace.id === source.workspace_id
        ? source.id
        : copyByWorkspace.get(workspace.id);
    if (targetSymbolId !== undefined) {
      symbolByWorkspace.set(workspace.id, targetSymbolId);
    }
  }

  const targetSymbolIds = [...symbolByWorkspace.values()];
  const { data: links } =
    targetSymbolIds.length > 0
      ? await supabase
          .from("collection_symbols")
          .select("symbol_id, collection_id")
          .in("workspace_id", workspaceIds)
          .in("symbol_id", targetSymbolIds)
      : { data: [] };

  return editable.map((workspace) => {
    const targetSymbolId = symbolByWorkspace.get(workspace.id);
    const targetCollections = (collections ?? [])
      .filter((collection) => collection.workspace_id === workspace.id)
      .map(({ id, name }) => ({ id, name }));
    const targetSections = (sections ?? [])
      .filter((section) => section.workspace_id === workspace.id)
      .map(({ id, name, color }) => ({ id, name, color }));
    const collectionIds = new Set(
      targetCollections.map((collection) => collection.id),
    );
    return {
      id: workspace.id,
      name: workspace.name,
      isPersonal: workspace.is_personal,
      isSource: workspace.id === source.workspace_id,
      hasSymbol: targetSymbolId !== undefined,
      collections: targetCollections,
      sections: targetSections,
      initialIds:
        targetSymbolId === undefined
          ? []
          : (links ?? [])
              .filter(
                (link) =>
                  link.symbol_id === targetSymbolId &&
                  collectionIds.has(link.collection_id),
              )
              .map((link) => link.collection_id),
    };
  });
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
    importedOrigins: new Set<number>(),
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
  const { data: copies } =
    personal && symbolIds.length > 0
      ? await supabase
          .from("symbols")
          .select("origin_symbol_id")
          .eq("workspace_id", personal.id)
          .is("deleted_at", null)
          .in("origin_symbol_id", symbolIds)
      : { data: [] };

  return {
    canCopy: true,
    importedOrigins: new Set(
      (copies ?? []).flatMap((copy) =>
        copy.origin_symbol_id === null ? [] : [copy.origin_symbol_id],
      ),
    ),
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
