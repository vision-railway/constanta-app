import {
  defaultSortDirection,
  type SortDirection,
  type SymbolSortField,
  type SymbolViewMode,
} from "@/lib/symbol-display";

export type SymbolSortOption = Exclude<SymbolSortField, "position">;
export type SymbolFilterGroupId = "sections" | "types" | "tags";

// NUL cannot occur in Postgres text, so this value cannot collide with a real name.
export const FILTER_UNASSIGNED = "\u0000none";

// Tag groups match any selected tag by default. Change to "all" to require every selected tag.
export const TAG_MATCH_MODE: "any" | "all" = "any";

export type SymbolFilters = {
  q: string;
  sections: string[];
  types: string[];
  tags: string[];
  sort: SymbolSortOption;
  direction: SortDirection;
  view: SymbolViewMode;
};

export const SYMBOL_PAGE_SIZE = 30;

export const defaultSymbolFilters: SymbolFilters = {
  q: "",
  sections: [],
  types: [],
  tags: [],
  sort: "updated",
  direction: defaultSortDirection("updated"),
  view: "list",
};

type FilterParams =
  | URLSearchParams
  | Record<string, string | string[] | undefined>;

function getFirstValue(params: FilterParams, key: string) {
  if (params instanceof URLSearchParams) return params.get(key) ?? "";
  const value = params[key];
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function parseGroup(
  params: FilterParams,
  keys: string[],
  noneKey: string,
): string[] {
  const values: string[] = [];
  for (const key of keys) {
    if (params instanceof URLSearchParams) {
      values.push(...params.getAll(key));
    } else {
      const value = params[key];
      if (value !== undefined)
        values.push(...(Array.isArray(value) ? value : [value]));
    }
  }
  if (getFirstValue(params, noneKey) === "1") {
    values.push(FILTER_UNASSIGNED);
  }
  return Array.from(
    new Set(
      values
        .filter((value) => value !== "")
        .map((value) => value.slice(0, 100)),
    ),
  ).slice(0, 500);
}

export function parseSymbolFilters(params: FilterParams): SymbolFilters {
  const sort = getFirstValue(params, "sort");
  const view = getFirstValue(params, "view");
  const dir = getFirstValue(params, "dir");
  const sortField: SymbolSortOption =
    sort === "created" || sort === "name" ? sort : "updated";
  return {
    q: getFirstValue(params, "q").slice(0, 200),
    sections: parseGroup(params, ["section"], "section_none"),
    types: parseGroup(params, ["type", "kind"], "type_none"),
    tags: parseGroup(params, ["tag"], "tag_none"),
    sort: sortField,
    direction:
      dir === "asc" || dir === "desc" ? dir : defaultSortDirection(sortField),
    view: view === "cards" ? "cards" : "list",
  };
}

export function serializeSymbolFilters(filters: SymbolFilters) {
  const params = new URLSearchParams();
  if (filters.q !== "") params.set("q", filters.q);

  const groups: [string, string, string[]][] = [
    ["section", "section_none", filters.sections],
    ["type", "type_none", filters.types],
    ["tag", "tag_none", filters.tags],
  ];
  for (const [key, noneKey, values] of groups) {
    for (const value of values) {
      if (value === FILTER_UNASSIGNED) {
        params.set(noneKey, "1");
      } else {
        params.append(key, value);
      }
    }
  }

  if (filters.sort !== defaultSymbolFilters.sort) {
    params.set("sort", filters.sort);
  }
  if (filters.direction !== defaultSortDirection(filters.sort)) {
    params.set("dir", filters.direction);
  }
  if (filters.view !== defaultSymbolFilters.view) {
    params.set("view", filters.view);
  }
  return params.toString();
}
