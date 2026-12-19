export type SymbolSortField = "updated" | "created" | "name" | "position";
export type SortDirection = "asc" | "desc";
export type SymbolViewMode = "list" | "cards";

export function defaultSortDirection(sort: SymbolSortField): SortDirection {
  return sort === "name" || sort === "position" ? "asc" : "desc";
}

type SortableSymbol = {
  name: string;
  created_at: string;
  updated_at: string;
  position?: number;
};

export function sortSymbols<T extends SortableSymbol>(
  symbols: T[],
  sort: SymbolSortField,
  direction: SortDirection,
) {
  const factor = direction === "asc" ? 1 : -1;
  return [...symbols].sort((a, b) => {
    if (sort === "name") {
      return a.name.localeCompare(b.name, "ru") * factor;
    }
    if (sort === "position") {
      return ((a.position ?? 0) - (b.position ?? 0)) * factor;
    }
    const field = sort === "created" ? "created_at" : "updated_at";
    return (Date.parse(a[field]) - Date.parse(b[field])) * factor;
  });
}
