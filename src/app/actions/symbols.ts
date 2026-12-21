"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { parseSymbolFilters } from "@/lib/symbol-filters";
import {
  type SymbolSearchPage,
  searchWorkspaceSymbols,
} from "@/lib/symbol-search";
import { uniqueSlug } from "@/lib/unique-slug";
import { parseAliases, parseId, symbolSchema } from "@/lib/validation/symbols";
import { getEditableContext, getString } from "@/lib/workspace-access";
import { getWorkspaceContext } from "@/lib/workspaces";
import type { Database } from "@/types/database";

export type SymbolSearchActionResult = SymbolSearchPage | { error: string };

export async function fetchWorkspaceSymbolsPage(input: {
  slug: string;
  query: string;
  offset: number;
}): Promise<SymbolSearchActionResult> {
  const slug = typeof input.slug === "string" ? input.slug : "";
  const query =
    typeof input.query === "string" ? input.query.slice(0, 5000) : "";
  const offset =
    typeof input.offset === "number" &&
    Number.isFinite(input.offset) &&
    input.offset >= 0
      ? Math.min(Math.floor(input.offset), 1_000_000)
      : 0;

  const { supabase, workspace } = await getWorkspaceContext(slug);
  const filters = parseSymbolFilters(new URLSearchParams(query));

  try {
    return await searchWorkspaceSymbols(
      supabase,
      workspace.id,
      filters,
      offset,
    );
  } catch {
    return { error: "Не удалось загрузить символы." };
  }
}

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
        tag_names?: string[];
      };
      message?: string;
      success?: boolean;
    }
  | undefined;

function parseSymbolForm(formData: FormData) {
  const tagNames = formData
    .getAll("tag_names")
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
    tag_names: tagNames,
  });
}

async function resolveTagIds(
  supabase: SupabaseClient<Database>,
  workspaceId: number,
  names: string[],
): Promise<{ ids: number[] } | { error: string }> {
  const unique = new Map<string, string>();
  for (const name of names) {
    const key = name.toLowerCase();
    if (!unique.has(key)) unique.set(key, name);
  }
  if (unique.size === 0) {
    return { ids: [] };
  }

  const { data: existing, error } = await supabase
    .from("tags")
    .select("id, name")
    .eq("workspace_id", workspaceId);

  if (error) {
    return { error: "Не удалось сохранить теги." };
  }

  const byName = new Map<string, number>(
    (existing ?? []).map((tag) => [tag.name.toLowerCase(), tag.id]),
  );

  for (const [key, name] of unique) {
    if (byName.has(key)) continue;

    const slug = await uniqueSlug(supabase, "tags", workspaceId, name);
    const { data: created } = await supabase
      .from("tags")
      .insert({ workspace_id: workspaceId, name, slug })
      .select("id")
      .single();

    if (created) {
      byName.set(key, created.id);
      continue;
    }

    const { data: refreshed } = await supabase
      .from("tags")
      .select("id, name")
      .eq("workspace_id", workspaceId);
    const found = (refreshed ?? []).find(
      (tag) => tag.name.toLowerCase() === key,
    );
    if (!found) {
      return { error: "Не удалось сохранить теги." };
    }
    byName.set(key, found.id);
  }

  return {
    ids: [...unique.keys()]
      .map((key) => byName.get(key))
      .filter((id): id is number => id !== undefined),
  };
}

async function saveTagIds(
  supabase: SupabaseClient<Database>,
  workspaceId: number,
  symbolId: number,
  tagIds: number[],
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

  const resolved = await resolveTagIds(supabase, workspace.id, input.tag_names);
  const tagsError =
    "error" in resolved
      ? resolved.error
      : await saveTagIds(supabase, workspace.id, created.id, resolved.ids);
  revalidatePath(`/w/${workspace.slug}`, "layout");

  if (tagsError) {
    return { message: "Символ создан, но не удалось сохранить теги." };
  }

  return { success: true };
}

export async function updateSymbol(
  _prevState: SymbolFormState,
  formData: FormData,
): Promise<SymbolFormState> {
  const parsed = parseSymbolForm(formData);
  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const symbolId = parseId(getString(formData, "symbol_id"));
  if (symbolId === null) {
    return { message: "Символ не найден." };
  }

  const context = await getEditableContext(getString(formData, "workspace_id"));
  if ("error" in context) {
    return { message: context.error };
  }

  const { supabase, workspace } = context;
  const input = parsed.data;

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

  const resolved = await resolveTagIds(supabase, workspace.id, input.tag_names);
  const tagsError =
    "error" in resolved
      ? resolved.error
      : await saveTagIds(supabase, workspace.id, symbolId, resolved.ids);
  revalidatePath(`/w/${workspace.slug}`, "layout");

  if (tagsError) {
    return { message: "Символ сохранён, но не удалось сохранить теги." };
  }

  return { success: true };
}

export async function deleteSymbol(
  _prevState: SymbolFormState,
  formData: FormData,
): Promise<SymbolFormState> {
  const symbolId = parseId(getString(formData, "symbol_id"));
  if (symbolId === null) {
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

  revalidatePath(`/w/${workspace.slug}`, "layout");
  return { success: true };
}
