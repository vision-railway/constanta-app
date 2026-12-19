import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SymbolForm } from "@/components/symbol-form";
import { getWorkspaceContext } from "@/lib/workspaces";

export default function EditSymbolPage({
  params,
}: PageProps<"/w/[slug]/symbols/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center p-6">
          <p className="text-sm text-zinc-500">Загрузка…</p>
        </main>
      }
    >
      <EditSymbolContent params={params} />
    </Suspense>
  );
}

async function EditSymbolContent({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  await io();
  const { slug, id } = await params;
  const { supabase, workspace, canEdit } = await getWorkspaceContext(slug);

  if (!canEdit) {
    notFound();
  }

  const [{ data: symbol }, { data: sections }, { data: tags }] =
    await Promise.all([
      supabase
        .from("symbols")
        .select(
          "id, name, latex, kind, value, unit, notes_md, section_id, aliases, symbol_tags(tag_id)",
        )
        .eq("id", id)
        .eq("workspace_id", workspace.id)
        .is("deleted_at", null)
        .maybeSingle(),
      supabase
        .from("sections")
        .select("id, name")
        .eq("workspace_id", workspace.id)
        .order("position", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("tags")
        .select("id, name")
        .eq("workspace_id", workspace.id)
        .order("name", { ascending: true }),
    ]);

  if (!symbol) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <div>
        <Link
          href={`/w/${workspace.slug}`}
          className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
        >
          ← {workspace.name}
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">Редактирование символа</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {symbol.name}
        </p>
      </div>

      <SymbolForm
        workspaceId={workspace.id}
        workspaceSlug={workspace.slug}
        sections={sections ?? []}
        tags={tags ?? []}
        symbol={{
          id: symbol.id,
          name: symbol.name,
          latex: symbol.latex,
          kind: symbol.kind ?? "",
          value: symbol.value ?? "",
          unit: symbol.unit ?? "",
          notes_md: symbol.notes_md,
          section_id: symbol.section_id ?? "",
          aliases: symbol.aliases.join(", "),
          tagIds: symbol.symbol_tags.map((tag) => tag.tag_id),
        }}
      />
    </main>
  );
}
