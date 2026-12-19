import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export async function getSymbolDetail(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  symbolId: string,
) {
  const [{ data: symbol }, { data: collections }, { data: links }] =
    await Promise.all([
      supabase
        .from("symbols")
        .select(
          "id, latex, name, aliases, kind, value, unit, notes_md, updated_at, sections(name, color), symbol_tags(tags(name))",
        )
        .eq("id", symbolId)
        .eq("workspace_id", workspaceId)
        .is("deleted_at", null)
        .maybeSingle(),
      supabase
        .from("collections")
        .select("id, name")
        .eq("workspace_id", workspaceId)
        .is("deleted_at", null)
        .order("name", { ascending: true }),
      supabase
        .from("collection_symbols")
        .select("collection_id")
        .eq("workspace_id", workspaceId)
        .eq("symbol_id", symbolId),
    ]);

  if (!symbol) {
    return null;
  }

  return {
    ...symbol,
    collections: collections ?? [],
    collection_ids: (links ?? []).map((link) => link.collection_id),
  };
}

export type SymbolDetailData = NonNullable<
  Awaited<ReturnType<typeof getSymbolDetail>>
>;
