"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { slugify } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import { parseId, uuidPattern } from "@/lib/validation/symbols";
import { getManageableContext, getString } from "@/lib/workspace-access";

export type WorkspaceFormState =
  | { error?: string; success?: boolean }
  | undefined;

export type WorkspaceActionState =
  | { error?: string; success?: boolean }
  | undefined;

const memberRoles = ["owner", "editor", "viewer"] as const;

const reservedSlugs = new Set([
  "admin",
  "api",
  "new",
  "login",
  "signup",
  "auth",
  "settings",
]);

const workspaceNameSchema = z
  .string()
  .trim()
  .min(1, { error: "Введите название." })
  .max(100, { error: "Название должно быть не длиннее 100 символов." });

const roleSchema = z.enum(memberRoles, {
  error: "Некорректная роль.",
});

export async function createWorkspace(
  _prev: WorkspaceFormState,
  formData: FormData,
): Promise<WorkspaceFormState> {
  const parsed = workspaceNameSchema.safeParse(getString(formData, "name"));
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Некорректное значение.",
    };
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  if (claimsError || !claimsData?.claims?.sub) {
    return { error: "Требуется вход." };
  }

  const base = slugify(parsed.data);
  for (let suffix = 1; suffix <= 50; suffix += 1) {
    const candidate = suffix === 1 ? base : `${base}-${suffix}`.slice(0, 50);
    if (reservedSlugs.has(candidate)) continue;

    const { error } = await supabase
      .from("workspaces")
      .insert({ name: parsed.data, slug: candidate });

    if (!error) {
      revalidatePath("/workspaces");
      redirect(`/w/${candidate}`);
    }
    if (error?.code === "23505" || error?.code === "23514") continue;
    return { error: "Не удалось создать пространство." };
  }

  return { error: "Не удалось подобрать адрес пространства." };
}

export async function updateWorkspaceSettings(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const name = workspaceNameSchema.safeParse(getString(formData, "name"));
  if (!name.success) {
    return { error: name.error.issues[0]?.message ?? "Некорректное значение." };
  }

  const context = await getManageableContext(
    getString(formData, "workspace_id"),
  );
  if ("error" in context) return { error: context.error };

  const { supabase, workspace } = context;
  const { error } = await supabase
    .from("workspaces")
    .update({
      name: name.data,
      editors_can_publish: getString(formData, "editors_can_publish") === "on",
    })
    .eq("id", workspace.id);

  if (error) return { error: "Не удалось сохранить настройки." };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function inviteMember(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const context = await getManageableContext(
    getString(formData, "workspace_id"),
  );
  if ("error" in context) return { error: context.error };

  const username = getString(formData, "username").trim();
  if (username.length < 2) {
    return { error: "Введите логин пользователя." };
  }

  const role = roleSchema.safeParse(getString(formData, "role"));
  if (!role.success) {
    return { error: role.error.issues[0]?.message ?? "Некорректная роль." };
  }

  const { supabase, workspace, userId } = context;
  const pattern = username.replace(/[\\%_]/g, "\\$&");
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username")
    .ilike("username", pattern)
    .limit(1)
    .maybeSingle();

  if (!profile) {
    return { error: "Пользователь с таким логином не найден." };
  }
  if (profile.id === userId) {
    return { error: "Нельзя пригласить самого себя." };
  }

  const { data: member } = await supabase
    .from("workspace_members")
    .select("user_id")
    .eq("workspace_id", workspace.id)
    .eq("user_id", profile.id)
    .maybeSingle();

  if (member) {
    return { error: "Пользователь уже состоит в пространстве." };
  }

  const { error } = await supabase.from("workspace_invites").insert({
    workspace_id: workspace.id,
    invitee_id: profile.id,
    role: role.data,
  });

  if (error?.code === "23505") {
    return { error: "Приглашение уже отправлено." };
  }
  if (error) return { error: "Не удалось отправить приглашение." };

  revalidatePath(`/w/${workspace.slug}/settings`);
  revalidatePath("/workspaces");
  return { success: true };
}

export async function cancelInvite(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const context = await getManageableContext(
    getString(formData, "workspace_id"),
  );
  if ("error" in context) return { error: context.error };

  const inviteId = parseId(getString(formData, "invite_id"));
  if (inviteId === null) {
    return { error: "Приглашение не найдено." };
  }

  const { supabase, workspace } = context;
  const { error } = await supabase
    .from("workspace_invites")
    .delete()
    .eq("id", inviteId)
    .eq("workspace_id", workspace.id);

  if (error) return { error: "Не удалось отменить приглашение." };

  revalidatePath(`/w/${workspace.slug}/settings`);
  revalidatePath("/workspaces");
  return { success: true };
}

export async function respondInvite(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const inviteId = parseId(getString(formData, "invite_id"));
  if (inviteId === null) {
    return { error: "Приглашение не найдено." };
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) {
    return { error: "Требуется вход." };
  }

  if (getString(formData, "decision") === "decline") {
    const { error } = await supabase
      .from("workspace_invites")
      .delete()
      .eq("id", inviteId)
      .eq("invitee_id", userId);

    if (error) return { error: "Не удалось отклонить приглашение." };

    revalidatePath("/workspaces");
    return { success: true };
  }

  const { data: slug, error } = await supabase.rpc("accept_workspace_invite", {
    p_invite_id: inviteId,
  });

  if (error || !slug) {
    return { error: "Приглашение больше не действует." };
  }

  revalidatePath("/workspaces");
  redirect(`/w/${slug}`);
}

export async function updateMemberRole(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const context = await getManageableContext(
    getString(formData, "workspace_id"),
  );
  if ("error" in context) return { error: context.error };

  const memberId = getString(formData, "user_id");
  const role = roleSchema.safeParse(getString(formData, "role"));
  if (!uuidPattern.test(memberId) || !role.success) {
    return { error: "Некорректная роль." };
  }

  const { supabase, workspace } = context;
  const { error } = await supabase
    .from("workspace_members")
    .update({ role: role.data })
    .eq("workspace_id", workspace.id)
    .eq("user_id", memberId);

  if (error?.code === "23514") {
    return { error: "Нельзя понизить последнего владельца." };
  }
  if (error) return { error: "Не удалось изменить роль." };

  revalidatePath(`/w/${workspace.slug}`, "layout");
  redirect(`/w/${workspace.slug}/settings`);
}

export async function removeMember(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const context = await getManageableContext(
    getString(formData, "workspace_id"),
  );
  if ("error" in context) return { error: context.error };

  const memberId = getString(formData, "user_id");
  if (!uuidPattern.test(memberId)) {
    return { error: "Участник не найден." };
  }

  const { supabase, workspace, userId } = context;
  if (memberId === userId) {
    return { error: "Чтобы выйти из пространства, используйте «Выйти»." };
  }

  const { error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("workspace_id", workspace.id)
    .eq("user_id", memberId);

  if (error?.code === "23514") {
    return { error: "Нельзя удалить последнего владельца." };
  }
  if (error) return { error: "Не удалось удалить участника." };

  revalidatePath(`/w/${workspace.slug}`, "layout");
  redirect(`/w/${workspace.slug}/settings`);
}

export async function leaveWorkspace(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const workspaceId = parseId(getString(formData, "workspace_id"));
  if (workspaceId === null) {
    return { error: "Пространство не найдено." };
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || !userId) {
    return { error: "Требуется вход." };
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, slug, is_personal, is_official")
    .eq("id", workspaceId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!workspace) return { error: "Пространство не найдено." };
  if (workspace.is_personal || workspace.is_official) {
    return { error: "Из этого пространства нельзя выйти." };
  }

  const { error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("workspace_id", workspace.id)
    .eq("user_id", userId);

  if (error?.code === "23514") {
    return { error: "Сначала назначьте другого владельца." };
  }
  if (error) return { error: "Не удалось выйти из пространства." };

  revalidatePath("/workspaces");
  redirect("/workspaces");
}
