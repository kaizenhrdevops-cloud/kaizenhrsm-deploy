// src/app/admin/hrms/templates/page.tsx
import { getHrmsModules } from "../actions";
import { getHrmsTemplates } from "./actions";
import TemplatesListClient from "./templates-list-client";

export const dynamic = "force-dynamic";

export default async function HrmsTemplatesPage() {
  const [tplRes, modRes] = await Promise.all([getHrmsTemplates(), getHrmsModules()]);

  if (tplRes.migrationMissing) {
    return (
      <div className="max-w-3xl space-y-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-6 text-sm text-amber-900 dark:text-amber-200">
        <h1 className="text-lg font-bold">Database Migration Required</h1>
        <p>
          Run{" "}
          <code className="font-mono font-semibold">supabase/migrations/20261201000000_hrms_templates.sql</code>{" "}
          in Supabase Dashboard → SQL Editor, then refresh this page.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">HRMS Page Templates</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Create and manage reusable Structured or Freeform templates for your HRMS pages. Updating a template&apos;s theme automatically refreshes all live-linked modules.
        </p>
      </div>
      <TemplatesListClient initialTemplates={tplRes.templates} modulesCount={modRes.modules.length} />
    </div>
  );
}
