"use client";

import {
  CheckboxFilterList,
  type FilterOption,
} from "@/components/checkbox-filter-list";
import { DropdownMultiSelect } from "@/components/dropdown-multi-select";
import { FilterSearchInput } from "@/components/filter-search-input";
import { FilterSection } from "@/components/filter-section";
import { symbolFilterGroups } from "@/lib/symbol-filter-config";
import type { SymbolFilterGroupId, SymbolFilters } from "@/lib/symbol-filters";

export type FilterGroupOptions = Record<
  SymbolFilterGroupId,
  readonly FilterOption[]
>;

export function SymbolFilterPanel({
  filters,
  options,
  allCounts,
  onGroupChange,
  onQueryChange,
}: {
  filters: SymbolFilters;
  options: FilterGroupOptions;
  allCounts: Record<SymbolFilterGroupId, number>;
  onGroupChange: (group: SymbolFilterGroupId, values: string[]) => void;
  onQueryChange: (query: string) => void;
}) {
  return (
    <div className="space-y-4">
      <FilterSearchInput
        value={filters.q}
        onChange={onQueryChange}
        placeholder="Название, синоним, LaTeX…"
        label="Поиск по символам"
      />

      <div className="space-y-4">
        {symbolFilterGroups.map((group) => {
          const selected = filters[group.id];
          const active = selected.length > 0;
          const items = options[group.id];

          return (
            <FilterSection key={group.id} title={group.title} active={active}>
              {group.mode === "list" ? (
                <CheckboxFilterList
                  items={items}
                  selected={selected}
                  allLabel={group.allLabel}
                  allCount={allCounts[group.id]}
                  searchable={group.searchable}
                  searchThreshold={group.searchThreshold}
                  onChange={(next) => onGroupChange(group.id, next)}
                />
              ) : (
                <DropdownMultiSelect
                  items={items}
                  selected={selected}
                  allLabel={group.allLabel}
                  allCount={allCounts[group.id]}
                  placeholder={group.allLabel}
                  searchPlaceholder={
                    group.id === "types" ? "Название типа" : "Найти в списке"
                  }
                  onChange={(next) => onGroupChange(group.id, next)}
                />
              )}
            </FilterSection>
          );
        })}
      </div>
    </div>
  );
}
