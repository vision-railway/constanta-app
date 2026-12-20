import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center p-6">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <RedirectToPersonalWorkspace />
    </Suspense>
  );
}

async function RedirectToPersonalWorkspace() {
  await io();
  const supabase = await createClient();
  const { data: claimsData, error } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (error || !userId) {
    redirect("/collections");
  }

  const { data: personalWorkspace } = await supabase
    .from("workspaces")
    .select("slug, workspace_members!inner(user_id)")
    .eq("is_personal", true)
    .eq("workspace_members.user_id", userId)
    .is("deleted_at", null)
    .maybeSingle();

  return redirect(
    personalWorkspace ? `/w/${personalWorkspace.slug}` : "/workspaces",
  );
}
