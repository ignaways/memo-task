import { useCallback, useEffect, useMemo, useState } from "react";
import { createFilter, getField, isFilterActive, matchesAll } from "../utils/taskFilters";

const storageKey = (categoryId) => `memo-board.filters.${categoryId}`;

const readFilters = (categoryId) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(categoryId)) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((filter) => getField(filter?.field)) : [];
  } catch {
    return [];
  }
};

/** Filter per kategori, disimpan di localStorage browser ini supaya tetap ada setelah refresh. */
export default function useTaskFilters(categoryId) {
  const [filters, setFilters] = useState(() => readFilters(categoryId));

  useEffect(() => {
    try {
      if (filters.length) localStorage.setItem(storageKey(categoryId), JSON.stringify(filters));
      else localStorage.removeItem(storageKey(categoryId));
    } catch {
      // Penyimpanan tidak tersedia; filter tetap berlaku selama halaman terbuka.
    }
  }, [categoryId, filters]);

  const addFilter = useCallback((fieldId) => {
    const filter = createFilter(fieldId);
    setFilters((prev) => [...prev, filter]);
    return filter;
  }, []);

  const updateFilter = useCallback(
    (id, changes) => setFilters((prev) => prev.map((filter) => (filter.id === id ? { ...filter, ...changes } : filter))),
    []
  );

  const removeFilter = useCallback((id) => setFilters((prev) => prev.filter((filter) => filter.id !== id)), []);

  const resetFilters = useCallback(() => setFilters([]), []);

  const activeFilters = useMemo(() => filters.filter(isFilterActive), [filters]);
  const matches = useCallback((task) => matchesAll(task, activeFilters), [activeFilters]);

  return {
    filters,
    isFiltering: activeFilters.length > 0,
    matches,
    addFilter,
    updateFilter,
    removeFilter,
    resetFilters,
  };
}
