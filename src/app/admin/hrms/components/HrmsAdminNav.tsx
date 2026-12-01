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
    <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 self-start">
      <Link
        href="/admin/hrms"
        className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${
          isModules
            ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        }`}
      >
        <Layers size={14} />
        <span>
          HRMS Modules
          {typeof modulesCount === "number" ? ` (${modulesCount})` : ""}
        </span>
      </Link>

      <Link
        href="/admin/hrms/templates"
        className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${
          isTemplates
            ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs"
            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        }`}
      >
        <LayoutTemplate size={14} />
        <span>
          Page Templates
          {typeof templatesCount === "number" ? ` (${templatesCount})` : ""}
        </span>
      </Link>
    </div>
  );
}
