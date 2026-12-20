import {
  defaultSortDirection,
  type SortDirection,
  type SymbolSortField,
  type SymbolViewMode,
} from "@/lib/symbol-display";
import { FILTER_UNASSIGNED } from "@/lib/symbol-filters";

export type CollectionSymbolFilters = {
  q: string;
  types: string[];
  sort: SymbolSortField;
  direction: SortDirection;
  view: SymbolViewMode;
};

export const defaultCollectionSymbolFilters: CollectionSymbolFilters = {
  q: "",
  types: [],
  sort: "position",
  direction: "asc",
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

function getValues(params: FilterParams, key: string) {
  if (params instanceof URLSearchParams) return params.getAll(key);
  const value = params[key];
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

export function parseCollectionSymbolFilters(
  params: FilterParams,
): CollectionSymbolFilters {
  const sortRaw = getFirstValue(params, "sort");
  const sort: SymbolSortField =
    sortRaw === "updated" || sortRaw === "created" || sortRaw === "name"
      ? sortRaw
      : "position";
  const types = getValues(params, "type")
    .filter((value) => value !== "")
    .map((value) => value.slice(0, 100));
  if (getFirstValue(params, "type_none") === "1") {
    types.push(FILTER_UNASSIGNED);
  }
  const dirRaw = getFirstValue(params, "dir");
  const direction: SortDirection =
    dirRaw === "asc" || dirRaw === "desc" ? dirRaw : defaultSortDirection(sort);

  return {
    q: getFirstValue(params, "q").slice(0, 200),
    types: Array.from(new Set(types)).slice(0, 500),
    sort,
    direction,
    view: getFirstValue(params, "view") === "cards" ? "cards" : "list",
  };
}

export function applyCollectionSymbolFilters(
  params: URLSearchParams,
  filters: CollectionSymbolFilters,
) {
  for (const key of ["q", "type", "type_none", "sort", "dir", "view"]) {
    params.delete(key);
  }
  if (filters.q !== "") params.set("q", filters.q);
  for (const value of filters.types) {
    if (value === FILTER_UNASSIGNED) {
      params.set("type_none", "1");
    } else {
      params.append("type", value);
    }
  }
  if (filters.sort !== defaultCollectionSymbolFilters.sort) {
    params.set("sort", filters.sort);
  }
  if (filters.direction !== defaultSortDirection(filters.sort)) {
    params.set("dir", filters.direction);
  }
  if (filters.view !== defaultCollectionSymbolFilters.view) {
    params.set("view", filters.view);
  }
  return params;
}
