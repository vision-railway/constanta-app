import { io } from "next/cache";
import { type ReactNode, Suspense } from "react";
import { AccountMenu } from "@/components/account-menu";
import { PageHeader, PageLoading, PageShell } from "@/components/page-shell";
import { getFavoriteCollections } from "@/lib/collections";
import { memberRoleLabels } from "@/lib/member-roles";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function WorkspaceLayout({
  children,
  modal,
  params,
}: LayoutProps<"/w/[slug]">) {
  return (
    <>
      <Suspense fallback={<PageLoading />}>
        <WorkspaceShell params={params}>{children}</WorkspaceShell>
      </Suspense>
      {modal}
    </>
  );
}

async function WorkspaceShell({
  params,
  children,
}: {
  params: Promise<{ slug: string }>;
  children: ReactNode;
}) {
  await io();
  const { slug } = await params;
  const { supabase, userId, workspace, role, isMember, canEdit } =
    await getWorkspaceContext(slug);

  const [
    { data: symbols },
    { data: collections },
    { data: profile },
    favorites,
  ] = await Promise.all([
    supabase
      .from("symbols")
      .select("id, section_id")
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null),
    supabase
      .from("collections")
      .select("id")
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null),
    supabase.from("profiles").select("username").eq("id", userId).maybeSingle(),
    getFavoriteCollections(supabase, userId),
  ]);

  const symbolRows = symbols ?? [];
  const isPersonal = workspace.is_personal;
  const displayName = isPersonal
    ? (profile?.username ?? workspace.name)
    : workspace.name;

  return (
    <PageShell>
      <PageHeader
        title={displayName}
        badge={
          !isPersonal ? (
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {workspace.is_official ? "официальное" : memberRoleLabels[role]}
            </span>
          ) : undefined
        }
        subtitle={isPersonal ? "Ваш личный аккаунт" : `/${workspace.slug}`}
        right={
          <AccountMenu
            username={profile?.username ?? "Пользователь"}
            favoritesCount={favorites.length}
            workspace={{
              slug: workspace.slug,
              canEdit,
              isPersonal,
              isOfficial: workspace.is_official,
              isMember,
              counts: {
                symbols: symbolRows.length,
                collections: (collections ?? []).length,
              },
            }}
          />
        }
      />

      <div className="min-w-0">{children}</div>
    </PageShell>
  );
}
