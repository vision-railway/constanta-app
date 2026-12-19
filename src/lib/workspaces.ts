import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function getWorkspaceContext(slug: string) {
  const supabase = await createClient();
  const { data: claimsData, error } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (error || !userId) {
    redirect("/login");
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name, slug, is_official, workspace_members(user_id, role)")
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();

  if (!workspace) {
    notFound();
  }

  const role =
    workspace.workspace_members.find((member) => member.user_id === userId)
      ?.role ?? "viewer";

  return {
    supabase,
    userId,
    workspace,
    role,
    canEdit: !workspace.is_official && (role === "owner" || role === "editor"),
  };
}
