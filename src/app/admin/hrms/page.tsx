// src/app/admin/hrms/page.tsx
import { getHrmsModules } from "./actions";
import { getHrmsTemplates } from "./templates/actions";
import HrmsListClient from "./hrms-list-client";

export const dynamic = "force-dynamic";

export default async function HrmsManagementPage() {
  const [modsRes, tplsRes] = await Promise.all([
    getHrmsModules(),
    getHrmsTemplates(),
  ]);

  if (modsRes.message && modsRes.message !== "ok") {
    return (
      <div className="p-4 text-red-500">
        Error fetching modules: {modsRes.message}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          HRMS Modules
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Manage all /hrms/* pages, navbar display order, and reusable page
          templates. Published edits propagate immediately via cache tags.
        </p>
      </div>
      <HrmsListClient
        modules={modsRes.modules}
        templates={tplsRes.templates}
        migrationMissing={tplsRes.migrationMissing}
      />
    </div>
  );
}
