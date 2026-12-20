import {
  defaultSortDirection,
  type SortDirection,
  type SymbolSortField,
  type SymbolViewMode,
} from "@/lib/symbol-display";
import { FILTER_UNASSIGNED } from "@/lib/symbol-filters";

export type CollectionSymbolFilters = {
  q: string;
  sections: string[];
  types: string[];
  tags: string[];
  sort: SymbolSortField;
  direction: SortDirection;
  view: SymbolViewMode;
};

export const defaultCollectionSymbolFilters: CollectionSymbolFilters = {
  q: "",
  sections: [],
  types: [],
  tags: [],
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
      if (value !== undefined) {
        values.push(...(Array.isArray(value) ? value : [value]));
      }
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

export function parseCollectionSymbolFilters(
  params: FilterParams,
): CollectionSymbolFilters {
  const sortRaw = getFirstValue(params, "sort");
  const sort: SymbolSortField =
    sortRaw === "updated" || sortRaw === "created" || sortRaw === "name"
      ? sortRaw
      : "position";
  const dirRaw = getFirstValue(params, "dir");
  const direction: SortDirection =
    dirRaw === "asc" || dirRaw === "desc" ? dirRaw : defaultSortDirection(sort);

  return {
    q: getFirstValue(params, "q").slice(0, 200),
    sections: parseGroup(params, ["section"], "section_none"),
    types: parseGroup(params, ["type", "kind"], "type_none"),
    tags: parseGroup(params, ["tag"], "tag_none"),
    sort,
    direction,
    view: getFirstValue(params, "view") === "cards" ? "cards" : "list",
  };
}

export function applyCollectionSymbolFilters(
  params: URLSearchParams,
  filters: CollectionSymbolFilters,
) {
  for (const key of [
    "q",
    "section",
    "section_none",
    "type",
    "type_none",
    "tag",
    "tag_none",
    "sort",
    "dir",
    "view",
  ]) {
    params.delete(key);
  }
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
