// src/app/admin/hrms/components/HrmsIconPicker.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { HRMS_ICON_NAMES, resolveHrmsIcon } from "@/lib/hrms-icons";

/**
 * Searchable visual Lucide icon picker. Replaces typing raw PascalCase icon
 * names across HRMS navigation, diagram pillars, and capability cards.
 */
export default function HrmsIconPicker({
  value,
  onChange,
  compact = false,
  iconOnly = false,
  accent = "blue",
  ariaLabel = "Choose icon",
}: {
  value?: string;
  onChange: (iconName: string) => void;
  compact?: boolean;
  iconOnly?: boolean;
  accent?: "blue" | "amber";
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const SelectedIcon = resolveHrmsIcon(value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const filteredIcons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HRMS_ICON_NAMES;
    return HRMS_ICON_NAMES.filter((name) => name.toLowerCase().includes(q));
  }, [query]);

  const iconAccentCls =
    accent === "amber"
      ? "border-amber-200 bg-amber-50 text-amber-600 hover:border-amber-400"
      : "border-blue-100 bg-blue-50 text-blue-600 hover:border-blue-400";

  return (
    <div ref={containerRef} className="relative">
      {iconOnly ? (
        <button
          type="button"
          aria-label={ariaLabel}
          title="Click to change icon"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border shadow-xs transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500/30 cursor-pointer ${iconAccentCls}`}
        >
          <SelectedIcon size={16} />
        </button>
      ) : (
        <button
          type="button"
          aria-label={ariaLabel}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`flex items-center justify-between gap-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 transition-colors cursor-pointer ${
            compact ? "px-2.5 py-1.5 text-xs" : "w-full px-3 py-2 text-sm"
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300">
              <SelectedIcon size={14} />
            </span>
            <span className="truncate font-medium">
              {value?.trim() || "Auto / Default"}
            </span>
          </span>
          <ChevronDown
            size={14}
            className={`shrink-0 text-slate-400 transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      )}

      {open && (
        <div className="absolute left-0 top-full z-40 mt-1.5 w-72 sm:w-80 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-3 space-y-2.5">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search icons (e.g. Users, Shield, Clock)..."
              className="w-full pl-8 pr-7 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear icon search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto grid grid-cols-5 gap-1.5 pr-0.5">
            {filteredIcons.length === 0 ? (
              <p className="col-span-5 py-6 text-center text-xs text-slate-400">
                No icons match &ldquo;{query}&rdquo;
              </p>
            ) : (
              filteredIcons.map((iconName) => {
                const IconComp = resolveHrmsIcon(iconName);
                const selected =
                  (value || "").toLowerCase() === iconName.toLowerCase();
                return (
                  <button
                    key={iconName}
                    type="button"
                    title={iconName}
                    onClick={() => {
                      onChange(iconName);
                      setOpen(false);
                    }}
                    className={`flex flex-col items-center justify-center gap-1 rounded-lg p-2 text-[10px] transition-colors cursor-pointer ${
                      selected
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-700"
                    }`}
                  >
                    <IconComp size={16} />
                    <span className="w-full truncate text-center leading-tight">
                      {iconName}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
