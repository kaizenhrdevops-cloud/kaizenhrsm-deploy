// src/app/admin/hrms/components/HrmsAdminNav.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, LayoutTemplate } from "lucide-react";

export default function HrmsAdminNav({
  modulesCount,
  templatesCount,
}: {
  modulesCount?: number;
  templatesCount?: number;
}) {
  const pathname = usePathname();
  const isTemplates = pathname.startsWith("/admin/hrms/templates");
  const isModules = !isTemplates;

  return (
    <div className="inline-flex rounded-xl bg-slate-200/75 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
      <Link
        href="/admin/hrms"
        className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
          isModules
            ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        }`}
      >
        <Layers size={16} />
        <span>HRMS Modules</span>
        {typeof modulesCount === "number" && (
          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {modulesCount}
          </span>
        )}
      </Link>

      <Link
        href="/admin/hrms/templates"
        className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
          isTemplates
            ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs"
            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        }`}
      >
        <LayoutTemplate size={16} />
        <span>Page Templates</span>
        {typeof templatesCount === "number" && (
          <span className="rounded-full bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 text-[11px] font-bold text-blue-700 dark:text-blue-300">
            {templatesCount}
          </span>
        )}
      </Link>
    </div>
  );
}
