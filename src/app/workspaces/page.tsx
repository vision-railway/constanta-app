import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountMenu } from "@/components/account-menu";
import { CreateDisclosure } from "@/components/create-disclosure";
import { WorkspaceCreateForm } from "@/components/workspace-create-form";
import {
  type PendingInvite,
  WorkspaceInvites,
} from "@/components/workspace-invites";
import { getFavoriteCollections } from "@/lib/collections";
import { type MemberRole, memberRoleLabels } from "@/lib/member-roles";
import { createClient } from "@/lib/supabase/server";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase()).join("") || "?";
}

export default function WorkspacesPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center p-6">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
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

  const [
    { data: profile },
    { data: workspaces },
    favorites,
    { data: inviteRows },
  ] = await Promise.all([
    supabase.from("profiles").select("username").eq("id", userId).maybeSingle(),
    supabase
      .from("workspaces")
      .select(
        "id, name, slug, is_official, workspace_members!inner(role, user_id)",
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
  ]);

  const rows = (workspaces ?? []).map((workspace) => ({
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    is_official: workspace.is_official,
    role:
      workspace.workspace_members.find((member) => member.user_id === userId)
        ?.role ?? null,
  }));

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
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-4 sm:p-6">
      <header className="border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link
              href="/"
              aria-label="Constanta — личный аккаунт"
              className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-900 hover:text-zinc-600 dark:text-zinc-100 dark:hover:text-zinc-300"
            >
              <span
                aria-hidden="true"
                className="flex size-5 items-center justify-center rounded bg-zinc-900 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-900"
              >
                ∑
              </span>
              Constanta
            </Link>
            <h1 className="mt-2 text-2xl font-semibold">Пространства</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Ваши команды и приглашения
            </p>
          </div>
          <AccountMenu
            username={profile?.username ?? "Пользователь"}
            favoritesCount={favorites.length}
          />
        </div>
      </header>

      <WorkspaceInvites invites={invites} />

      <CreateDisclosure
        title="Ваши пространства"
        description="Создавайте пространства, приглашайте участников и настраивайте роли."
        actionLabel="Новое пространство"
      >
        <WorkspaceCreateForm />
      </CreateDisclosure>

      {rows.length > 0 ? (
        <ul className="space-y-3">
          {rows.map((workspace) => (
            <li key={workspace.id}>
              <Link
                href={`/w/${workspace.slug}`}
                className="flex items-center gap-4 rounded-lg border border-zinc-200 p-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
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
                {!workspace.is_official && workspace.role && (
                  <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    {memberRoleLabels[workspace.role]}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Пространств пока нет.
        </p>
      )}
    </main>
  );
}
