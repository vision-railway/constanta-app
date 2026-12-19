"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getPersonalWorkspace } from "@/lib/collections";
import { createClient } from "@/lib/supabase/server";
import { uniqueSlug } from "@/lib/unique-slug";
import { collectionSchema } from "@/lib/validation/collections";
import { uuidPattern } from "@/lib/validation/symbols";
import { getEditableContext, getString } from "@/lib/workspace-access";

export type CollectionFormState =
  | { error?: string; success?: boolean }
  | undefined;

export type CollectionPickerState =
  | { error?: string; success?: boolean }
  | undefined;

function parseCollection(formData: FormData) {
  return collectionSchema.safeParse({
    name: getString(formData, "name"),
    description: getString(formData, "description"),
    visibility: getString(formData, "visibility"),
  });
}

export async function createCollection(
  _prev: CollectionFormState,
  formData: FormData,
): Promise<CollectionFormState> {
  const parsed = parseCollection(formData);
  if (!parsed.success) {
    return { error: z.flattenError(parsed.error).fieldErrors.name?.[0] };
  }

  const context = await getEditableContext(getString(formData, "workspace_id"));
  if ("error" in context) return { error: context.error };

  const { supabase, workspace, role } = context;
  const input = parsed.data;
  if (
    input.visibility === "public" &&
    !workspace.editors_can_publish &&
    role !== "owner"
  ) {
    return { error: "Публикация отключена в настройках пространства." };
  }

  const slug = await uniqueSlug(
    supabase,
    "collections",
    workspace.id,
    input.name,
  );
  const { data: created, error } = await supabase
    .from("collections")
    .insert({
      workspace_id: workspace.id,
      name: input.name,
      slug,
      description: input.description,
      visibility: input.visibility,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { error: "Не удалось создать коллекцию." };
  }

  revalidatePath(`/w/${workspace.slug}`, "layout");
  redirect(`/w/${workspace.slug}/collections/${created.id}`);
}

export async function updateCollection(
  _prev: CollectionFormState,
  formData: FormData,
): Promise<CollectionFormState> {
  const id = getString(formData, "id");
  if (!uuidPattern.test(id)) return { error: "Коллекция не найдена." };

  const parsed = parseCollection(formData);
  if (!parsed.success) {
    return { error: z.flattenError(parsed.error).fieldErrors.name?.[0] };
  }

  const context = await getEditableContext(getString(formData, "workspace_id"));
  if ("error" in context) return { error: context.error };

  const { supabase, workspace, role } = context;
  const input = parsed.data;
  if (
    input.visibility === "public" &&
    !workspace.editors_can_publish &&
    role !== "owner"
  ) {
    return { error: "Публикация отключена в настройках пространства." };
  }

  const { error } = await supabase
    .from("collections")
    .update({
      name: input.name,
      description: input.description,
      visibility: input.visibility,
    })
    .eq("id", id)
    .eq("workspace_id", workspace.id)
    .is("deleted_at", null);

  if (error) {
    return { error: "Не удалось сохранить коллекцию." };
  }

  revalidatePath(`/w/${workspace.slug}`, "layout");
  return { success: true };
}

export async function deleteCollection(
  _prev: CollectionFormState,
  formData: FormData,
): Promise<CollectionFormState> {
  const context = await getEditableContext(getString(formData, "workspace_id"));
  if ("error" in context) return { error: context.error };

  const id = getString(formData, "id");
  if (!uuidPattern.test(id)) return { error: "Коллекция не найдена." };

  const { supabase, workspace } = context;
  const { error } = await supabase
    .from("collections")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("workspace_id", workspace.id)
    .is("deleted_at", null);

  if (error) return { error: "Не удалось удалить коллекцию." };

  revalidatePath(`/w/${workspace.slug}`, "layout");
  redirect(`/w/${workspace.slug}/collections`);
}

export async function addSymbolToCollection(formData: FormData) {
  const symbolId = getString(formData, "symbol_id");
  const collectionId = getString(formData, "collection_id");
  if (!uuidPattern.test(symbolId) || !uuidPattern.test(collectionId)) return;

  const context = await getEditableContext(getString(formData, "workspace_id"));
  if ("error" in context) return;

  const { supabase, workspace } = context;
  const { data: last } = await supabase
    .from("collection_symbols")
    .select("position")
    .eq("collection_id", collectionId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  await supabase.from("collection_symbols").insert({
    workspace_id: workspace.id,
    collection_id: collectionId,
    symbol_id: symbolId,
    position: (last?.position ?? -1) + 1,
  });

  revalidatePath(`/w/${workspace.slug}/collections/${collectionId}`);
}

export async function removeSymbolFromCollection(formData: FormData) {
  const symbolId = getString(formData, "symbol_id");
  const collectionId = getString(formData, "collection_id");
  if (!uuidPattern.test(symbolId) || !uuidPattern.test(collectionId)) return;

  const context = await getEditableContext(getString(formData, "workspace_id"));
  if ("error" in context) return;

  const { supabase, workspace } = context;
  await supabase
    .from("collection_symbols")
    .delete()
    .eq("collection_id", collectionId)
    .eq("symbol_id", symbolId)
    .eq("workspace_id", workspace.id);

  revalidatePath(`/w/${workspace.slug}/collections/${collectionId}`);
}

function parseCollectionIds(formData: FormData) {
  const ids = formData
    .getAll("collection_id")
    .filter((value): value is string => typeof value === "string");
  if (ids.some((id) => !uuidPattern.test(id))) return null;
  return Array.from(new Set(ids));
}

function pickerError(error: { code?: string } | null) {
  if (error?.code === "23514") {
    return "В одной из коллекций уже 500 символов.";
  }
  if (error?.code === "42501") {
    return "Недостаточно прав для изменения коллекций.";
  }
  return "Не удалось сохранить коллекции.";
}

export async function setSymbolCollections(
  _prev: CollectionPickerState,
  formData: FormData,
): Promise<CollectionPickerState> {
  const symbolId = getString(formData, "symbol_id");
  const collectionIds = parseCollectionIds(formData);
  if (!uuidPattern.test(symbolId) || collectionIds === null) {
    return { error: "Символ или коллекция не найдены." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_symbol_collections", {
    p_symbol_id: symbolId,
    p_collection_ids: collectionIds,
  });

  if (error) return { error: pickerError(error) };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function importPublicSymbol(
  _prev: CollectionPickerState,
  formData: FormData,
): Promise<CollectionPickerState> {
  const symbolId = getString(formData, "symbol_id");
  const collectionIds = parseCollectionIds(formData);
  if (!uuidPattern.test(symbolId) || collectionIds === null) {
    return { error: "Символ или коллекция не найдены." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("import_public_symbol", {
    p_symbol_id: symbolId,
    p_collection_ids: collectionIds,
  });

  if (error) return { error: pickerError(error) };

  revalidatePath("/", "layout");
  return { success: true };
}

export async function toggleCollectionFavorite(formData: FormData) {
  const collectionId = getString(formData, "collection_id");
  if (!uuidPattern.test(collectionId)) return;

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) return;

  const { data: collection } = await supabase
    .from("collections")
    .select(
      "id, visibility, deleted_at, workspaces!inner(deleted_at, workspace_members(user_id))",
    )
    .eq("id", collectionId)
    .maybeSingle();

  if (
    !collection ||
    collection.visibility !== "public" ||
    collection.deleted_at ||
    !collection.workspaces ||
    collection.workspaces.deleted_at ||
    collection.workspaces.workspace_members.some(
      (member) => member.user_id === userId,
    )
  ) {
    return;
  }

  const { data: existing } = await supabase
    .from("collection_stars")
    .select("collection_id")
    .eq("user_id", userId)
    .eq("collection_id", collectionId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("collection_stars")
      .delete()
      .eq("user_id", userId)
      .eq("collection_id", collectionId);
  } else {
    await supabase
      .from("collection_stars")
      .insert({ collection_id: collectionId });
  }

  revalidatePath("/", "layout");
}

export async function forkPublicCollection(
  _prev: CollectionFormState,
  formData: FormData,
): Promise<CollectionFormState> {
  const collectionId = getString(formData, "collection_id");
  if (!uuidPattern.test(collectionId)) {
    return { error: "Коллекция не найдена." };
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) return { error: "Требуется вход." };

  const { data: collection } = await supabase
    .from("collections")
    .select(
      "id, visibility, deleted_at, workspaces!inner(deleted_at, workspace_members(user_id))",
    )
    .eq("id", collectionId)
    .maybeSingle();

  if (
    !collection ||
    collection.visibility !== "public" ||
    collection.deleted_at ||
    !collection.workspaces ||
    collection.workspaces.deleted_at ||
    collection.workspaces.workspace_members.some(
      (member) => member.user_id === userId,
    )
  ) {
    return { error: "Эту коллекцию нельзя скопировать." };
  }

  const target = await getPersonalWorkspace(supabase, userId);
  if (!target) return { error: "Личное пространство не найдено." };

  const { data: newId, error } = await supabase.rpc("fork_collection", {
    p_collection_id: collectionId,
    p_target_workspace_id: target.id,
  });

  if (error || !newId) {
    return { error: "Не удалось скопировать коллекцию." };
  }

  revalidatePath(`/w/${target.slug}`, "layout");
  redirect(`/w/${target.slug}/collections/${newId}`);
}

export async function forkCollection(formData: FormData) {
  const collectionId = getString(formData, "collection_id");
  const targetWorkspaceId = getString(formData, "target_workspace_id");
  const slug = getString(formData, "workspace_slug");
  if (!uuidPattern.test(collectionId) || !uuidPattern.test(targetWorkspaceId)) {
    return;
  }

  const supabase = await createClient();
  const { data: newId, error } = await supabase.rpc("fork_collection", {
    p_collection_id: collectionId,
    p_target_workspace_id: targetWorkspaceId,
  });

  if (error || !newId) return;

  const { data: target } = await supabase
    .from("workspaces")
    .select("slug")
    .eq("id", targetWorkspaceId)
    .maybeSingle();

  if (!target) return;

  revalidatePath(`/w/${slug}`, "layout");
  redirect(`/w/${target.slug}/collections/${newId}`);
}
