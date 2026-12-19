import { io } from "next/cache";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { AccountMenu } from "@/components/account-menu";
import { getWorkspaceContext } from "@/lib/workspaces";

const roleLabels = {
  owner: "владелец",
  editor: "редактор",
  viewer: "наблюдатель",
} as const;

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
  const { supabase, userId, workspace, role, canEdit } =
    await getWorkspaceContext(slug);

  const [
    { data: sections },
    { data: symbols },
    { data: collections },
    { data: favorites },
    { data: profile },
  ] = await Promise.all([
    supabase
      .from("sections")
      .select("id, name, color")
      .eq("workspace_id", workspace.id)
      .order("position", { ascending: true })
      .order("name", { ascending: true }),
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
    supabase.from("symbol_favorites").select("symbol_id").eq("user_id", userId),
    supabase.from("profiles").select("username").eq("id", userId).maybeSingle(),
  ]);

  const symbolRows = symbols ?? [];
  const favoriteIds = new Set((favorites ?? []).map((item) => item.symbol_id));
  const navSections = (sections ?? []).map((section) => ({
    ...section,
    count: symbolRows.filter((symbol) => symbol.section_id === section.id)
      .length,
  }));

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
      <header className="mb-6 border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link
              href="/"
              aria-label="Constanta — личное пространство"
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
              <h1 className="text-2xl font-semibold">{workspace.name}</h1>
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {roleLabels[role]}
              </span>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              /{workspace.slug}
            </p>
          </div>
          <AccountMenu
            username={profile?.username ?? "Пользователь"}
            workspace={{
              slug: workspace.slug,
              roleLabel: roleLabels[role],
              canEdit,
              sections: navSections,
              counts: {
                symbols: symbolRows.length,
                favorites: symbolRows.filter((symbol) =>
                  favoriteIds.has(symbol.id),
                ).length,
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
