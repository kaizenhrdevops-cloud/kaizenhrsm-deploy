// src/components/shared/DataTable.tsx
"use client";

import { useState, useMemo, useEffect } from "react";
import {
  ChevronUp,
  ChevronDown,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

export type Column<T> = {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (item: T) => React.ReactNode;
  className?: string;
};

type DataTableProps<T> = {
  data: T[];
  columns: Column<T>[];
  searchable?: boolean;
  searchKeys?: (keyof T)[];
  pagination?: boolean;
  itemsPerPage?: number;
  onRowClick?: (item: T) => void;
  actions?: (item: T) => React.ReactNode;
  actionsLabel?: string;
  actionsAlign?: "right" | "center" | "left";
  emptyMessage?: string;
  className?: string;
  headerActions?: React.ReactNode;
  filterControls?: React.ReactNode;
  rowKey?: (item: T, index: number) => React.Key;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function DataTable<T extends Record<string, any>>({
  data,
  columns,
  searchable = false,
  searchKeys = [],
  pagination = false,
  itemsPerPage = 10,
  onRowClick,
  actions,
  actionsLabel = "Actions",
  actionsAlign = "right",
  emptyMessage = "No data available",
  className = "",
  headerActions,
  filterControls,
  rowKey,
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const handleSort = (key: string) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig?.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const filteredData = useMemo(() => {
    if (!searchable || !searchTerm.trim()) return data;
    const q = searchTerm.trim().toLowerCase();
    return data.filter((item) =>
      searchKeys.some((key) => {
        const value = item[key];
        if (value == null) return false;
        return String(value).toLowerCase().includes(q);
      })
    );
  }, [data, searchTerm, searchable, searchKeys]);

  const sortedData = useMemo(() => {
    if (!sortConfig) return filteredData;
    return [...filteredData].sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      if (aValue == null) return 1;
      if (bValue == null) return -1;
      if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / itemsPerPage));

  const paginatedData = useMemo(() => {
    if (!pagination) return sortedData;
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedData.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedData, currentPage, itemsPerPage, pagination]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, data]);

  const showingFrom = sortedData.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const showingTo = pagination ? Math.min(currentPage * itemsPerPage, sortedData.length) : sortedData.length;

  return (
    <div className={`space-y-4 ${className}`}>
      {(headerActions || filterControls || searchable) && (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5 shadow-xs md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2 shrink-0">{headerActions}</div>
          <div className="flex flex-col w-full gap-2 sm:flex-row sm:items-center md:w-auto">
            {filterControls}
            {searchable && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full py-2 pl-9 pr-8 text-sm border rounded-lg bg-slate-50/70 dark:bg-slate-900 border-slate-300 dark:border-slate-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 text-slate-900 dark:text-white dark:placeholder-slate-400 transition-colors"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="overflow-hidden bg-white border rounded-xl shadow-xs dark:bg-slate-800 border-slate-200 dark:border-slate-700">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-600 dark:text-slate-300">
            <thead className="text-[11px] uppercase tracking-wider bg-slate-50/90 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className={`px-5 py-3.5 font-semibold whitespace-nowrap ${column.className || ""} ${
                      column.sortable ? "cursor-pointer select-none hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors" : ""
                    }`}
                    onClick={() => column.sortable && handleSort(column.key)}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{column.label}</span>
                      {column.sortable && (
                        <span className="flex flex-col">
                          <ChevronUp size={10} className={`-mb-0.5 ${sortConfig?.key === column.key && sortConfig.direction === "asc" ? "text-blue-600 dark:text-blue-400" : "text-slate-400"}`} />
                          <ChevronDown size={10} className={`-mt-0.5 ${sortConfig?.key === column.key && sortConfig.direction === "desc" ? "text-blue-600 dark:text-blue-400" : "text-slate-400"}`} />
                        </span>
                      )}
                    </div>
                  </th>
                ))}
                {actions && (
                  <th scope="col" className={`px-5 py-3.5 font-semibold whitespace-nowrap ${actionsAlign === "center" ? "text-center" : actionsAlign === "left" ? "text-left" : "text-right"}`}>
                    <span>{actionsLabel}</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/80">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (actions ? 1 : 0)} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                    <p className="text-sm font-medium">{emptyMessage}</p>
                  </td>
                </tr>
              ) : (
                paginatedData.map((item, index) => (
                  <tr
                    key={rowKey ? rowKey(item, index) : (item.id ?? index)}
                    className={`transition-colors hover:bg-blue-50/40 dark:hover:bg-slate-700/40 ${onRowClick ? "cursor-pointer" : ""}`}
                    onClick={() => onRowClick?.(item)}
                  >
                    {columns.map((column) => (
                      <td key={column.key} className={`px-5 py-3.5 text-slate-800 dark:text-slate-200 align-middle ${column.className || ""}`}>
                        {column.render ? column.render(item) : (item[column.key] ?? <span className="text-slate-400">-</span>)}
                      </td>
                    ))}
                    {actions && (
                      <td className="px-5 py-3.5 align-middle">
                        <div className={`flex items-center gap-1.5 ${actionsAlign === "center" ? "justify-center" : actionsAlign === "left" ? "justify-start" : "justify-end"}`} onClick={(e) => e.stopPropagation()}>
                          {actions(item)}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {sortedData.length === 0 ? "0 results" : `Showing ${showingFrom}–${showingTo} of ${sortedData.length}`}
          </span>
          {pagination && totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="px-1 font-semibold tabular-nums text-slate-600 dark:text-slate-300">Page {currentPage} / {totalPages}</span>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
