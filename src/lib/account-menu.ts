import type { SupabaseClient } from "@supabase/supabase-js";
import { getPersonalWorkspace } from "@/lib/collections";
import type { Database } from "@/types/database";

export type AccountMenuWorkspaceData = {
  slug: string;
  canEdit: boolean;
  isPersonal: boolean;
  isOfficial: boolean;
  isMember: boolean;
  counts: {
    symbols: number;
    collections: number;
  };
};

export async function getPersonalAccountMenu(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<AccountMenuWorkspaceData | undefined> {
  const personal = await getPersonalWorkspace(supabase, userId);
  if (!personal) return undefined;

  const [{ count: symbols }, { count: collections }] = await Promise.all([
    supabase
      .from("symbols")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", personal.id)
      .is("deleted_at", null),
    supabase
      .from("collections")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", personal.id)
      .is("deleted_at", null),
  ]);

  return {
    slug: personal.slug,
    canEdit: true,
    isPersonal: true,
    isOfficial: false,
    isMember: true,
    counts: {
      symbols: symbols ?? 0,
      collections: collections ?? 0,
    },
  };
}
