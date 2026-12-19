"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { uniqueSlug } from "@/lib/unique-slug";
import { uuidPattern } from "@/lib/validation/symbols";
import { taxonomySchema } from "@/lib/validation/taxonomy";
import { getEditableContext, getString } from "@/lib/workspace-access";

export type TaxonomyState = { error?: string; success?: boolean } | undefined;

type Table = "sections" | "tags";

async function createTaxonomy(
  table: Table,
  workspaceId: string,
  formData: FormData,
): Promise<TaxonomyState> {
  const parsed = taxonomySchema.safeParse({
    name: getString(formData, "name"),
    color: getString(formData, "color"),
  });
  if (!parsed.success) {
    return { error: z.flattenError(parsed.error).fieldErrors.name?.[0] };
  }

  const context = await getEditableContext(workspaceId);
  if ("error" in context) {
    return { error: context.error };
  }

  const { supabase, workspace } = context;
  const slug = await uniqueSlug(
    supabase,
    table,
    workspace.id,
    parsed.data.name,
  );
  const { error } = await supabase
    .from(table)
    .insert({ workspace_id: workspace.id, ...parsed.data, slug });

  if (error) {
    return {
      error: "Не удалось сохранить: возможно, такое название уже есть.",
    };
  }

  revalidatePath(`/w/${workspace.slug}`, "layout");
  return { success: true };
}

async function updateTaxonomy(
  table: Table,
  workspaceId: string,
  formData: FormData,
): Promise<TaxonomyState> {
  const id = getString(formData, "id");
  if (!uuidPattern.test(id)) {
    return { error: "Не найдено." };
  }

  const parsed = taxonomySchema.safeParse({
    name: getString(formData, "name"),
    color: getString(formData, "color"),
  });
  if (!parsed.success) {
    return { error: z.flattenError(parsed.error).fieldErrors.name?.[0] };
  }

  const context = await getEditableContext(workspaceId);
  if ("error" in context) {
    return { error: context.error };
  }

  const { supabase, workspace } = context;
  const { error } = await supabase
    .from(table)
    .update(parsed.data)
    .eq("id", id)
    .eq("workspace_id", workspace.id);

  if (error) {
    return {
      error: "Не удалось сохранить: возможно, такое название уже есть.",
    };
  }

  revalidatePath(`/w/${workspace.slug}`, "layout");
  return { success: true };
}

async function deleteTaxonomy(
  table: Table,
  workspaceId: string,
  formData: FormData,
): Promise<TaxonomyState> {
  const id = getString(formData, "id");
  if (!uuidPattern.test(id)) {
    return { error: "Не найдено." };
  }

  const context = await getEditableContext(workspaceId);
  if ("error" in context) {
    return { error: context.error };
  }

  const { supabase, workspace } = context;
  const { error } = await supabase
    .from(table)
    .delete()
    .eq("id", id)
    .eq("workspace_id", workspace.id);

  if (error) {
    return { error: "Не удалось удалить." };
  }

  revalidatePath(`/w/${workspace.slug}`, "layout");
  return { success: true };
}

export async function createSection(_prev: TaxonomyState, formData: FormData) {
  return createTaxonomy(
    "sections",
    getString(formData, "workspace_id"),
    formData,
  );
}

export async function updateSection(_prev: TaxonomyState, formData: FormData) {
  return updateTaxonomy(
    "sections",
    getString(formData, "workspace_id"),
    formData,
  );
}

export async function deleteSection(_prev: TaxonomyState, formData: FormData) {
  return deleteTaxonomy(
    "sections",
    getString(formData, "workspace_id"),
    formData,
  );
}

export async function createTag(_prev: TaxonomyState, formData: FormData) {
  return createTaxonomy("tags", getString(formData, "workspace_id"), formData);
}

export async function updateTag(_prev: TaxonomyState, formData: FormData) {
  return updateTaxonomy("tags", getString(formData, "workspace_id"), formData);
}

export async function deleteTag(_prev: TaxonomyState, formData: FormData) {
  return deleteTaxonomy("tags", getString(formData, "workspace_id"), formData);
}
