"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { handleSchema } from "@/lib/validation/handles";
import { parseId, uuidPattern } from "@/lib/validation/symbols";
import { getManageableContext, getString } from "@/lib/workspace-access";

export type WorkspaceFormState =
  | { error?: string; success?: boolean }
  | undefined;

export type WorkspaceActionState =
  | { error?: string; success?: boolean }
  | undefined;

const memberRoles = ["owner", "editor", "viewer"] as const;

const workspaceNameSchema = z
  .string()
  .trim()
  .min(1, { error: "Введите название." })
  .max(100, { error: "Название должно быть не длиннее 100 символов." });

const workspaceDescriptionSchema = z
  .string()
  .trim()
  .max(2000, { error: "Описание должно быть не длиннее 2000 символов." });

const workspaceDetailsSchema = z.object({
  slug: handleSchema,
  name: workspaceNameSchema,
  description: workspaceDescriptionSchema,
});

const roleSchema = z.enum(memberRoles, {
  error: "Некорректная роль.",
});

export async function createWorkspace(
  _prev: WorkspaceFormState,
  formData: FormData,
): Promise<WorkspaceFormState> {
  const parsed = workspaceDetailsSchema.safeParse({
    slug: getString(formData, "slug"),
    name: getString(formData, "name"),
    description: getString(formData, "description"),
  });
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

  const { data: available, error: checkError } = await supabase.rpc(
    "is_handle_available",
    { p_handle: parsed.data.slug },
  );
  if (checkError) {
    return { error: "Не удалось проверить адрес. Попробуйте ещё раз." };
  }
  if (!available) {
    return { error: "Адрес уже занят." };
  }

  const { error } = await supabase.from("workspaces").insert(parsed.data);
  if (error?.code === "23505") {
    return { error: "Адрес уже занят." };
  }
  if (error) {
    return { error: "Не удалось создать пространство." };
  }

  revalidatePath("/workspaces");
  redirect(`/w/${parsed.data.slug}`);
}

export async function updateWorkspaceSettings(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const parsed = z
    .object({
      name: workspaceNameSchema,
      description: workspaceDescriptionSchema,
    })
    .safeParse({
      name: getString(formData, "name"),
      description: getString(formData, "description"),
    });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Некорректное значение.",
    };
  }

  const context = await getManageableContext(
    getString(formData, "workspace_id"),
  );
  if ("error" in context) return { error: context.error };

  const { supabase, workspace } = context;
  const { error } = await supabase
    .from("workspaces")
    .update({
      name: parsed.data.name,
      description: parsed.data.description,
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

  const username = handleSchema.safeParse(getString(formData, "username"));
  if (!username.success) {
    return {
      error: username.error.issues[0]?.message ?? "Некорректный логин.",
    };
  }

  const role = roleSchema.safeParse(getString(formData, "role"));
  if (!role.success) {
    return { error: role.error.issues[0]?.message ?? "Некорректная роль." };
  }

  const { supabase, workspace, userId } = context;
  const { data: inviteeId, error: lookupError } = await supabase.rpc(
    "find_user_by_username",
    { p_username: username.data },
  );

  if (lookupError) {
    return { error: "Не удалось найти пользователя. Попробуйте ещё раз." };
  }
  if (!inviteeId) {
    return { error: "Пользователь с таким логином не найден." };
  }
  if (inviteeId === userId) {
    return { error: "Нельзя пригласить самого себя." };
  }

  const { data: member } = await supabase
    .from("workspace_members")
    .select("user_id")
    .eq("workspace_id", workspace.id)
    .eq("user_id", inviteeId)
    .maybeSingle();

  if (member) {
    return { error: "Пользователь уже состоит в пространстве." };
  }

  const { error } = await supabase.from("workspace_invites").insert({
    workspace_id: workspace.id,
    invitee_id: inviteeId,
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

export async function deleteWorkspace(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const context = await getManageableContext(
    getString(formData, "workspace_id"),
  );
  if ("error" in context) return { error: context.error };

  const { supabase, workspace } = context;
  if (getString(formData, "confirm_name").trim() !== workspace.slug) {
    return { error: "Имя пространства введено неверно." };
  }

  const { error } = await supabase.rpc("delete_workspace", {
    p_workspace_id: workspace.id,
  });
  if (error) return { error: "Не удалось удалить пространство." };

  revalidatePath("/", "layout");
  redirect("/workspaces");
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
