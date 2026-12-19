import { io } from "next/cache";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { AccountMenu } from "@/components/account-menu";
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
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            <p className="text-sm text-zinc-500">Загрузка…</p>
          </div>
        }
      >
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
    <div className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
      <header className="mb-6 border-b border-zinc-200 pb-5 dark:border-zinc-800">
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
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold">{displayName}</h1>
              {!isPersonal && (
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {workspace.is_official
                    ? "официальное"
                    : memberRoleLabels[role]}
                </span>
              )}
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {isPersonal ? "Ваш личный аккаунт" : `/${workspace.slug}`}
            </p>
          </div>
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
        </div>
      </header>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
