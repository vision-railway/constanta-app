import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type CollectionOption = {
  id: string;
  name: string;
};

export type FavoriteCollection = {
  id: string;
  name: string;
  slug: string;
  description: string;
  workspace: { name: string; slug: string };
};

export async function getWorkspaceCollections(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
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
