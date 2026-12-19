import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export async function getSymbolDetail(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  symbolId: string,
) {
  const [{ data: symbol }, { data: favorite }] = await Promise.all([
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
      .from("symbol_favorites")
      .select("symbol_id")
      .eq("symbol_id", symbolId)
      .maybeSingle(),
  ]);

  if (!symbol) {
    return null;
  }

  return { ...symbol, is_favorite: Boolean(favorite) };
}

export type SymbolDetailData = NonNullable<
  Awaited<ReturnType<typeof getSymbolDetail>>
>;
