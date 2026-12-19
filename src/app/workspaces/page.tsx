import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

const roleLabels = {
  owner: "владелец",
  editor: "редактор",
  viewer: "наблюдатель",
} as const;

export default function WorkspacesPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center p-6">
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

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", userId)
    .maybeSingle();

  const { data: workspaces } = await supabase
    .from("workspaces")
    .select("id, name, slug, workspace_members(role, user_id)")
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  const rows = (workspaces ?? []).map((workspace) => ({
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    role:
      workspace.workspace_members.find((member) => member.user_id === userId)
        ?.role ?? "viewer",
  }));

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 p-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">
            {profile?.username ?? "Пользователь"}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Ваши рабочие пространства
          </p>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Выйти
          </button>
        </form>
      </header>

      <ul className="space-y-3">
        {rows.map((workspace) => (
          <li key={workspace.id}>
            <Link
              href={`/w/${workspace.slug}`}
              className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 p-4 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
            >
              <div>
                <p className="font-medium">{workspace.name}</p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  /{workspace.slug}
                </p>
              </div>
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {roleLabels[workspace.role]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
