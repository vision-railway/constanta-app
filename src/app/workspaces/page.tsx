import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountMenu } from "@/components/account-menu";
import { PageHeader, PageLoading, PageShell } from "@/components/page-shell";
import { WorkspaceCreateDialog } from "@/components/workspace-create-form";
import {
  type PendingInvite,
  WorkspaceInvites,
} from "@/components/workspace-invites";
import { WorkspaceRowActions } from "@/components/workspace-row-actions";
import { getPersonalAccountMenu } from "@/lib/account-menu";
import { getFavoriteCollections } from "@/lib/collections";
import { type MemberRole, memberRoleLabels } from "@/lib/member-roles";
import { createClient } from "@/lib/supabase/server";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase()).join("") || "?";
}

export default function WorkspacesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <WorkspacesContent />
    </Suspense>
  );
}

async function WorkspacesContent() {
  await io();
  const supabase = await createClient();
  const { data: claimsData, error } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (error || !userId) {
    redirect("/login");
  }

  const [{ data: workspaces }, favorites, { data: inviteRows }, personalMenu] =
    await Promise.all([
      supabase
        .from("workspaces")
        .select(
          "id, name, slug, description, is_official, workspace_members!inner(role, user_id)",
        )
        .eq("workspace_members.user_id", userId)
        .eq("is_personal", false)
        .is("deleted_at", null)
        .order("is_official", { ascending: false })
        .order("name", { ascending: true }),
      getFavoriteCollections(supabase, userId),
      supabase
        .from("workspace_invites")
        .select(
          "id, role, workspaces!inner(name, slug, deleted_at, is_official, is_personal)",
        )
        .eq("invitee_id", userId)
        .order("created_at", { ascending: false }),
      getPersonalAccountMenu(supabase, userId),
    ]);

  const rows = (workspaces ?? []).map((workspace) => ({
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    description: workspace.description,
    is_official: workspace.is_official,
    role:
      workspace.workspace_members.find((member) => member.user_id === userId)
        ?.role ?? null,
  }));

  const sharedWorkspaceIds = rows
    .filter((workspace) => !workspace.is_official)
    .map((workspace) => workspace.id);
  const { data: ownerRows } =
    sharedWorkspaceIds.length > 0
      ? await supabase
          .from("workspace_members")
          .select("workspace_id, user_id")
          .in("workspace_id", sharedWorkspaceIds)
          .eq("role", "owner")
      : { data: [] };
  const ownerCounts = new Map<number, number>();
  for (const owner of ownerRows ?? []) {
    ownerCounts.set(
      owner.workspace_id,
      (ownerCounts.get(owner.workspace_id) ?? 0) + 1,
    );
  }

  const invites: PendingInvite[] = (inviteRows ?? [])
    .filter(
      (invite) =>
        invite.workspaces &&
        !invite.workspaces.deleted_at &&
        !invite.workspaces.is_personal &&
        !invite.workspaces.is_official,
    )
    .map((invite) => ({
      id: invite.id,
      role: invite.role as MemberRole,
      workspace: {
        name: invite.workspaces.name,
        slug: invite.workspaces.slug,
      },
    }));

  return (
    <PageShell>
      <PageHeader
        title="Пространства"
        subtitle="Ваши команды и приглашения"
        right={
          <AccountMenu
            username={personalMenu?.slug ?? "Пользователь"}
            favoritesCount={favorites.length}
            workspace={personalMenu}
          />
        }
      />

      <div className="min-w-0 space-y-6">
        <WorkspaceInvites invites={invites} />
        <WorkspaceCreateDialog />
        {rows.length > 0 ? (
          <ul className="space-y-3">
            {rows.map((workspace) => {
              const isOwner = workspace.role === "owner";
              const isLastOwner =
                !workspace.is_official &&
                isOwner &&
                (ownerCounts.get(workspace.id) ?? 0) <= 1;
              const canLeave = !workspace.is_official && !isLastOwner;

              return (
                <li
                  key={workspace.id}
                  className="flex items-center gap-4 rounded-lg border border-zinc-200 p-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                >
                  <Link
                    href={`/w/${workspace.slug}`}
                    className="flex min-w-0 flex-1 items-center gap-4"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${
                        workspace.is_official
                          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                          : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {initials(workspace.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-medium">{workspace.name}</p>
                        {workspace.is_official && (
                          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                            официальное
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        /{workspace.slug}
                      </p>
                    </div>
                  </Link>
                  {!workspace.is_official && workspace.role && (
                    <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      {memberRoleLabels[workspace.role]}
                    </span>
                  )}
                  {!workspace.is_official && workspace.role && (
                    <WorkspaceRowActions
                      workspace={{
                        id: workspace.id,
                        name: workspace.name,
                        slug: workspace.slug,
                        description: workspace.description,
                      }}
                      canEdit={isOwner}
                      canLeave={canLeave}
                      isLastOwner={isLastOwner}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Пространств пока нет.
          </p>
        )}
      </div>
    </PageShell>
  );
}
