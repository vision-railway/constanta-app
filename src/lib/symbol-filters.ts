import {
  defaultSortDirection,
  type SortDirection,
  type SymbolSortField,
  type SymbolViewMode,
} from "@/lib/symbol-display";

export type SymbolSortOption = Exclude<SymbolSortField, "position">;
export type GroupSelection = string[] | null;

export type SymbolFilters = {
  q: string;
  sections: GroupSelection;
  kinds: GroupSelection;
  tags: GroupSelection;
  sort: SymbolSortOption;
  direction: SortDirection;
  view: SymbolViewMode;
};

export const SYMBOL_PAGE_SIZE = 30;

export const defaultSymbolFilters: SymbolFilters = {
  q: "",
  sections: null,
  kinds: null,
  tags: null,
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

function parseGroup(params: FilterParams, key: string): GroupSelection {
  let raw: string[];
  if (params instanceof URLSearchParams) {
    raw = params.getAll(key);
  } else {
    const value = params[key];
    raw = value === undefined ? [] : Array.isArray(value) ? value : [value];
  }
  if (raw.length === 0) return null;
  return Array.from(
    new Set(
      raw.filter((value) => value !== "").map((value) => value.slice(0, 100)),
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
    sections: parseGroup(params, "section"),
    kinds: parseGroup(params, "kind"),
    tags: parseGroup(params, "tag"),
    sort: sortField,
    direction:
      dir === "asc" || dir === "desc" ? dir : defaultSortDirection(sortField),
    view: view === "cards" ? "cards" : "list",
  };
}

export function serializeSymbolFilters(filters: SymbolFilters) {
  const params = new URLSearchParams();
  if (filters.q !== "") params.set("q", filters.q);

  const groups: [string, GroupSelection][] = [
    ["section", filters.sections],
    ["kind", filters.kinds],
    ["tag", filters.tags],
  ];
  for (const [key, values] of groups) {
    if (values === null) continue;
    if (values.length === 0) {
      params.append(key, "");
      continue;
    }
    for (const value of values) params.append(key, value);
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
