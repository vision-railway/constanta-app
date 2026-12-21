import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  WorkspaceSettings,
  type WorkspaceSettingsInvite,
  type WorkspaceSettingsMember,
} from "@/components/workspace-settings";
import type { MemberRole } from "@/lib/member-roles";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function WorkspaceSettingsPage({
  params,
}: PageProps<"/w/[slug]/settings">) {
  return (
    <Suspense
      fallback={
        <main className="flex w-full flex-1 items-center justify-center">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <WorkspaceSettingsContent params={params} />
    </Suspense>
  );
}

async function WorkspaceSettingsContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const { supabase, userId, workspace, role, isMember } =
    await getWorkspaceContext(slug);

  if (!isMember || workspace.is_official) {
    notFound();
  }

  const isPersonal = workspace.is_personal;
  const canManage = role === "owner";
  let members: WorkspaceSettingsMember[] = [];
  let pendingInvites: WorkspaceSettingsInvite[] = [];

  if (!isPersonal) {
    const [{ data: memberRows }, { data: inviteRows }] = await Promise.all([
      supabase
        .from("workspace_members")
        .select("user_id, role")
        .eq("workspace_id", workspace.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("workspace_invites")
        .select("id, invitee_id, role, created_at")
        .eq("workspace_id", workspace.id)
        .order("created_at", { ascending: true }),
    ]);

    const invites = inviteRows ?? [];
    const profileIds = Array.from(
      new Set([
        ...(memberRows ?? []).map((member) => member.user_id),
        ...invites.map((invite) => invite.invitee_id),
      ]),
    );

    const { data: handles } =
      profileIds.length > 0
        ? await supabase.rpc("get_usernames", { p_user_ids: profileIds })
        : { data: [] };

    const names = new Map(
      (handles ?? []).map((handle) => [handle.user_id, handle.username]),
    );

    members = (memberRows ?? [])
      .map((member) => ({
        user_id: member.user_id,
        username: names.get(member.user_id) ?? "Пользователь",
        role: member.role,
      }))
      .sort((a, b) => {
        if (a.role === "owner" && b.role !== "owner") return -1;
        if (a.role !== "owner" && b.role === "owner") return 1;
        return a.username.localeCompare(b.username, "ru");
      });

    pendingInvites = invites.map((invite) => ({
      id: invite.id,
      username: names.get(invite.invitee_id) ?? "Пользователь",
      role: invite.role as MemberRole,
    }));
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <Link
          href={`/w/${workspace.slug}`}
          className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
        >
          ← {workspace.name}
        </Link>
        <h2 className="mt-1 text-xl font-semibold">
          {isPersonal ? "Настройки профиля" : "Участники и настройки"}
        </h2>
      </div>

      <WorkspaceSettings
        workspace={{
          id: workspace.id,
          name: workspace.name,
          description: workspace.description,
          editors_can_publish: workspace.editors_can_publish,
        }}
        currentUserId={userId}
        canManage={canManage}
        isPersonal={isPersonal}
        members={members}
        invites={pendingInvites}
      />
    </main>
  );
}
