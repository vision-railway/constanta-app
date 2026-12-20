import type { SupabaseClient } from "@supabase/supabase-js";
import {
  SYMBOL_PAGE_SIZE,
  type SymbolFilters,
  TAG_MATCH_MODE,
} from "@/lib/symbol-filters";
import type { symbolKinds } from "@/lib/validation/symbols";
import type { Database } from "@/types/database";

type SymbolKind = (typeof symbolKinds)[number];

export type BrowserSymbol = {
  id: string;
  latex: string;
  name: string;
  aliases: string[];
  kind: SymbolKind | null;
  value: string | null;
  unit: string | null;
  notes_md: string;
  section_id: string | null;
  created_at: string;
  updated_at: string;
  section: { name: string; color: string | null } | null;
  tags: string[];
};

export type SymbolFacets = {
  sections: Record<string, { color: string | null; count: number }>;
  kinds: Record<string, number>;
  tags: Record<string, number>;
};

export type SymbolFacetTotals = {
  sections: number;
  kinds: number;
  tags: number;
};

export type SymbolSearchPage = {
  items: BrowserSymbol[];
  collectionIdsBySymbol: Record<string, string[]>;
  total: number;
  allCount: number;
  facets: SymbolFacets;
  facetTotals: SymbolFacetTotals;
};

type RawItem = BrowserSymbol & { collection_ids: string[] };

export async function searchWorkspaceSymbols(
  supabase: SupabaseClient<Database>,
  workspaceId: string,
  filters: SymbolFilters,
  offset: number,
): Promise<SymbolSearchPage> {
  const { data, error } = await supabase.rpc("search_workspace_symbols", {
    p_workspace_id: workspaceId,
    p_q: filters.q,
    p_sections: filters.sections.length > 0 ? filters.sections : undefined,
    p_kinds: filters.types.length > 0 ? filters.types : undefined,
    p_tags: filters.tags.length > 0 ? filters.tags : undefined,
    p_tags_all: TAG_MATCH_MODE === "all",
    p_sort: filters.sort,
    p_dir: filters.direction,
    p_limit: SYMBOL_PAGE_SIZE,
    p_offset: offset,
  });

  if (error || !data) {
    throw new Error("Не удалось загрузить символы.");
  }

  const result = data as unknown as {
    items: RawItem[];
    total: number;
    allCount: number;
    facets: SymbolFacets;
    facetTotals: SymbolFacetTotals;
  };
  const collectionIdsBySymbol: Record<string, string[]> = {};
  const items = (result.items ?? []).map(({ collection_ids, ...symbol }) => {
    collectionIdsBySymbol[symbol.id] = collection_ids ?? [];
    return symbol;
  });

  return {
    items,
    collectionIdsBySymbol,
    total: result.total ?? 0,
    allCount: result.allCount ?? 0,
    facets: {
      sections: result.facets?.sections ?? {},
      kinds: result.facets?.kinds ?? {},
      tags: result.facets?.tags ?? {},
    },
    facetTotals: {
      sections: result.facetTotals?.sections ?? 0,
      kinds: result.facetTotals?.kinds ?? 0,
      tags: result.facetTotals?.tags ?? 0,
    },
  };
}
