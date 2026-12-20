import type { SymbolFilterGroupId } from "@/lib/symbol-filters";

export type SymbolFilterGroupConfig = {
  id: SymbolFilterGroupId;
  title: string;
  mode: "list" | "dropdown";
  searchable: boolean;
  searchThreshold: number;
  allLabel: string;
  unassignedLabel: string;
  column: string;
};

export const symbolFilterGroups: readonly SymbolFilterGroupConfig[] = [
  {
    id: "sections",
    title: "Раздел",
    mode: "list",
    searchable: true,
    searchThreshold: 8,
    allLabel: "Все разделы",
    unassignedLabel: "Без раздела",
    column: "section_id",
  },
  {
    id: "types",
    title: "Тип",
    mode: "dropdown",
    searchable: true,
    searchThreshold: 8,
    allLabel: "Любой тип",
    unassignedLabel: "Без типа",
    column: "kind",
  },
  {
    id: "tags",
    title: "Теги",
    mode: "list",
    searchable: true,
    searchThreshold: 8,
    allLabel: "Все теги",
    unassignedLabel: "Без тегов",
    column: "tag",
  },
];
