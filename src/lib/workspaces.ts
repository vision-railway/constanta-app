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
    .select(
      "id, name, slug, description, is_official, is_personal, editors_can_publish, workspace_members(user_id, role)",
    )
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();

  if (!workspace) {
    notFound();
  }

  const membership = workspace.workspace_members.find(
    (member) => member.user_id === userId,
  );
  const role = membership?.role ?? "viewer";

  return {
    supabase,
    userId,
    workspace,
    role,
    isMember: Boolean(membership),
    canEdit: role === "owner" || role === "editor",
    canManage:
      !workspace.is_personal && !workspace.is_official && role === "owner",
  };
}
