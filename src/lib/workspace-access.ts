import { createClient } from "@/lib/supabase/server";
import { parseId } from "@/lib/validation/symbols";

export function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function getEditableContext(workspaceId: string) {
  const id = parseId(workspaceId);
  if (id === null) {
    return { error: "Пространство не найдено." } as const;
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    return { error: "Требуется вход." } as const;
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select(
      "id, slug, is_official, editors_can_publish, workspace_members(user_id, role)",
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!workspace) {
    return { error: "Пространство не найдено." } as const;
  }

  const role = workspace.workspace_members.find(
    (member) => member.user_id === userId,
  )?.role;

  if (role !== "owner" && role !== "editor") {
    return { error: "Недостаточно прав для изменения." } as const;
  }

  return { supabase, workspace, role } as const;
}

export async function getManageableContext(
  workspaceId: string,
  { allowPersonal = false }: { allowPersonal?: boolean } = {},
) {
  const id = parseId(workspaceId);
  if (id === null) {
    return { error: "Пространство не найдено." } as const;
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    return { error: "Требуется вход." } as const;
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select(
      "id, name, slug, description, is_official, is_personal, editors_can_publish, workspace_members(user_id, role)",
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!workspace) {
    return { error: "Пространство не найдено." } as const;
  }

  const role = workspace.workspace_members.find(
    (member) => member.user_id === userId,
  )?.role;

  if (
    workspace.is_official ||
    role !== "owner" ||
    (workspace.is_personal && !allowPersonal)
  ) {
    return { error: "Недостаточно прав для управления." } as const;
  }

  return { supabase, workspace, userId } as const;
}
