"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  parseSymbolFilters,
  type SymbolFilterGroupId,
  type SymbolFilters,
  serializeSymbolFilters,
} from "@/lib/symbol-filters";

const URL_SYNC_DELAY = 300;

export function useSymbolFilters(initialFilters: SymbolFilters) {
  const pathname = usePathname();
  const [filters, setFilters] = useState(initialFilters);
  const query = useMemo(() => serializeSymbolFilters(filters), [filters]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const current = new URLSearchParams(window.location.search).toString();
      if (query === current) return;
      const url = query ? `${pathname}?${query}` : pathname;
      window.history.replaceState(null, "", url);
    }, URL_SYNC_DELAY);
    return () => window.clearTimeout(timer);
  }, [pathname, query]);

  useEffect(() => {
    function onPopState() {
      setFilters(
        parseSymbolFilters(new URLSearchParams(window.location.search)),
      );
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const setGroup = useCallback(
    (group: SymbolFilterGroupId, values: string[]) => {
      setFilters((prev) => ({ ...prev, [group]: Array.from(new Set(values)) }));
    },
    [],
  );

  const clearGroup = useCallback((group: SymbolFilterGroupId) => {
    setFilters((prev) => ({ ...prev, [group]: [] }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters((prev) => ({
      ...prev,
      q: "",
      sections: [],
      types: [],
      tags: [],
    }));
  }, []);

  return {
    filters,
    setFilters,
    query,
    setGroup,
    clearGroup,
    resetFilters,
  };
}
