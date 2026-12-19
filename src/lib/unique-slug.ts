import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify } from "@/lib/slug";
import type { Database } from "@/types/database";

export async function uniqueSlug(
  supabase: SupabaseClient<Database>,
  table: "sections" | "tags" | "collections",
  workspaceId: string,
  name: string,
) {
  const base = slugify(name);
  let candidate = base;
  for (let suffix = 2; suffix < 100; suffix++) {
    const { data } = await supabase
      .from(table)
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("slug", candidate)
      .maybeSingle();
    if (!data) return candidate;
    candidate = `${base}-${suffix}`;
  }
  return `${base}-${Date.now()}`;
}
