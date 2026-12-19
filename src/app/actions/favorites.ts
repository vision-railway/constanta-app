"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { uuidPattern } from "@/lib/validation/symbols";

export async function toggleFavorite(formData: FormData) {
  const symbolId = formData.get("symbol_id");
  const slug = formData.get("workspace_slug");

  if (
    typeof symbolId !== "string" ||
    !uuidPattern.test(symbolId) ||
    typeof slug !== "string"
  ) {
    return;
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) {
    return;
  }

  const { data: existing } = await supabase
    .from("symbol_favorites")
    .select("symbol_id")
    .eq("user_id", userId)
    .eq("symbol_id", symbolId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("symbol_favorites")
      .delete()
      .eq("user_id", userId)
      .eq("symbol_id", symbolId);
  } else {
    await supabase.from("symbol_favorites").insert({ symbol_id: symbolId });
  }

  revalidatePath(`/w/${slug}`, "layout");
  revalidatePath(`/w/${slug}/symbols/${symbolId}`);
}
