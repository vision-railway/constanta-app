import type { SupabaseClient } from "@supabase/supabase-js";
import {
  FILTER_UNASSIGNED,
  SYMBOL_PAGE_SIZE,
  type SymbolFilters,
  TAG_MATCH_MODE,
} from "@/lib/symbol-filters";
import type { symbolKinds } from "@/lib/validation/symbols";
import type { Database } from "@/types/database";

type SymbolKind = (typeof symbolKinds)[number];

export type BrowserSymbol = {
  id: number;
  latex: string;
  name: string;
  aliases: string[];
  kind: SymbolKind | null;
  value: string | null;
  unit: string | null;
  notes_md: string;
  section_id: number | null;
  created_at: string;
  updated_at: string;
  section: { name: string; color: string | null } | null;
  tags: string[];
};

export type SymbolFacets = {
  sections: Record<string, { color: string | null; count: number }>;
  kinds: Record<string, number>;
  tags: Record<string, number>;
  unassigned: {
    sections: number;
    types: number;
    tags: number;
  };
};

export type SymbolFacetTotals = {
  sections: number;
  kinds: number;
  tags: number;
};

export type SymbolSearchPage = {
  items: BrowserSymbol[];
  collectionIdsBySymbol: Record<number, number[]>;
  total: number;
  allCount: number;
  facets: SymbolFacets;
  facetTotals: SymbolFacetTotals;
};

type RawItem = BrowserSymbol & { collection_ids: number[] };

function splitUnassigned(values: string[]) {
  return {
    values: values.filter((value) => value !== FILTER_UNASSIGNED),
    unassigned: values.includes(FILTER_UNASSIGNED),
  };
}

export async function searchWorkspaceSymbols(
  supabase: SupabaseClient<Database>,
  workspaceId: number,
  filters: SymbolFilters,
  offset: number,
): Promise<SymbolSearchPage> {
  const sections = splitUnassigned(filters.sections);
  const types = splitUnassigned(filters.types);
  const tags = splitUnassigned(filters.tags);
  const { data, error } = await supabase.rpc("search_workspace_symbols", {
    p_workspace_id: workspaceId,
    p_q: filters.q,
    p_sections: sections.values.length > 0 ? sections.values : undefined,
    p_sections_none: sections.unassigned,
    p_kinds: types.values.length > 0 ? types.values : undefined,
    p_kinds_none: types.unassigned,
    p_tags: tags.values.length > 0 ? tags.values : undefined,
    p_tags_none: tags.unassigned,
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
  const collectionIdsBySymbol: Record<number, number[]> = {};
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
      unassigned: {
        sections: result.facets?.unassigned?.sections ?? 0,
        types: result.facets?.unassigned?.types ?? 0,
        tags: result.facets?.unassigned?.tags ?? 0,
      },
    },
    facetTotals: {
      sections: result.facetTotals?.sections ?? 0,
      kinds: result.facetTotals?.kinds ?? 0,
      tags: result.facetTotals?.tags ?? 0,
    },
  };
}
