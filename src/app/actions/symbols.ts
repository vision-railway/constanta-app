"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  parseAliases,
  symbolSchema,
  uuidPattern,
} from "@/lib/validation/symbols";
import type { Database } from "@/types/database";

export type SymbolFormState =
  | {
      errors?: {
        name?: string[];
        latex?: string[];
        kind?: string[];
        value?: string[];
        unit?: string[];
        notes_md?: string[];
        section_id?: string[];
        aliases?: string[];
        tag_ids?: string[];
      };
      message?: string;
    }
  | undefined;

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function parseSymbolForm(formData: FormData) {
  const tagIds = formData
    .getAll("tag_ids")
    .filter((value): value is string => typeof value === "string");

  return symbolSchema.safeParse({
    name: getString(formData, "name"),
    latex: getString(formData, "latex"),
    kind: getString(formData, "kind"),
    value: getString(formData, "value"),
    unit: getString(formData, "unit"),
    notes_md: getString(formData, "notes_md"),
    section_id: getString(formData, "section_id"),
    aliases: getString(formData, "aliases"),
    tag_ids: tagIds,
  });
}

async function getEditableContext(workspaceId: string) {
  if (!uuidPattern.test(workspaceId)) {
    return { error: "Пространство не найдено." } as const;
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (claimsError || !userId) {
    return { error: "Требуется вход." } as const;
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, slug, is_official, workspace_members(user_id, role)")
    .eq("id", workspaceId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!workspace) {
    return { error: "Пространство не найдено." } as const;
  }

  const role = workspace.workspace_members.find(
    (member) => member.user_id === userId,
  )?.role;

  if (workspace.is_official || (role !== "owner" && role !== "editor")) {
    return { error: "Недостаточно прав для изменения символов." } as const;
  }

  return { supabase, workspace } as const;
}

async function getWorkspaceTagIds(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  tagIds: string[],
) {
  if (tagIds.length === 0) {
    return [];
  }

  const { data } = await supabase
    .from("tags")
    .select("id")
    .eq("workspace_id", workspaceId)
    .in("id", tagIds);

  return (data ?? []).map((tag) => tag.id);
}

async function saveTagIds(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  symbolId: string,
  tagIds: string[],
) {
  const { error: deleteError } = await supabase
    .from("symbol_tags")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("symbol_id", symbolId);

  if (deleteError) {
    return "Не удалось сохранить теги.";
  }

  if (tagIds.length === 0) {
    return null;
  }

  const { error: insertError } = await supabase.from("symbol_tags").insert(
    tagIds.map((tagId) => ({
      workspace_id: workspaceId,
      symbol_id: symbolId,
      tag_id: tagId,
    })),
  );

  return insertError ? "Не удалось сохранить теги." : null;
}

export async function createSymbol(
  _prevState: SymbolFormState,
  formData: FormData,
): Promise<SymbolFormState> {
  const parsed = parseSymbolForm(formData);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const context = await getEditableContext(getString(formData, "workspace_id"));
  if ("error" in context) {
    return { message: context.error };
  }

  const { supabase, workspace } = context;
  const input = parsed.data;
  const tagIds = await getWorkspaceTagIds(
    supabase,
    workspace.id,
    input.tag_ids,
  );

  const { data: created, error } = await supabase
    .from("symbols")
    .insert({
      workspace_id: workspace.id,
      latex: input.latex,
      name: input.name,
      aliases: parseAliases(input.aliases),
      section_id: input.section_id,
      kind: input.kind,
      value: input.value || null,
      unit: input.unit || null,
      notes_md: input.notes_md,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { message: "Не удалось сохранить символ." };
  }

  const tagsError = await saveTagIds(
    supabase,
    workspace.id,
    created.id,
    tagIds,
  );
  revalidatePath(`/w/${workspace.slug}`);

  if (tagsError) {
    return { message: "Символ создан, но не удалось сохранить теги." };
  }

  redirect(`/w/${workspace.slug}`);
}

export async function updateSymbol(
  _prevState: SymbolFormState,
  formData: FormData,
): Promise<SymbolFormState> {
  const parsed = parseSymbolForm(formData);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const symbolId = getString(formData, "symbol_id");
  if (!uuidPattern.test(symbolId)) {
    return { message: "Символ не найден." };
  }

  const context = await getEditableContext(getString(formData, "workspace_id"));
  if ("error" in context) {
    return { message: context.error };
  }

  const { supabase, workspace } = context;
  const input = parsed.data;
  const tagIds = await getWorkspaceTagIds(
    supabase,
    workspace.id,
    input.tag_ids,
  );

  const { data: updated, error } = await supabase
    .from("symbols")
    .update({
      latex: input.latex,
      name: input.name,
      aliases: parseAliases(input.aliases),
      section_id: input.section_id,
      kind: input.kind,
      value: input.value || null,
      unit: input.unit || null,
      notes_md: input.notes_md,
    })
    .eq("id", symbolId)
    .eq("workspace_id", workspace.id)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();

  if (error || !updated) {
    return { message: "Не удалось сохранить символ." };
  }

  const tagsError = await saveTagIds(supabase, workspace.id, symbolId, tagIds);
  revalidatePath(`/w/${workspace.slug}`);

  if (tagsError) {
    return { message: "Символ сохранён, но не удалось сохранить теги." };
  }

  redirect(`/w/${workspace.slug}`);
}

export async function deleteSymbol(
  _prevState: SymbolFormState,
  formData: FormData,
): Promise<SymbolFormState> {
  const symbolId = getString(formData, "symbol_id");
  if (!uuidPattern.test(symbolId)) {
    return { message: "Символ не найден." };
  }

  const context = await getEditableContext(getString(formData, "workspace_id"));
  if ("error" in context) {
    return { message: context.error };
  }

  const { supabase, workspace } = context;
  const { data: deleted, error } = await supabase
    .from("symbols")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", symbolId)
    .eq("workspace_id", workspace.id)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();

  if (error || !deleted) {
    return { message: "Не удалось удалить символ." };
  }

  revalidatePath(`/w/${workspace.slug}`);
  redirect(`/w/${workspace.slug}`);
}
