// src/app/admin/hrms/templates/templates-list-client.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Copy, Edit3, LayoutGrid, LayoutTemplate, PlusCircle, Star,
  Table as TableIcon, Trash2, Wand2,
} from "lucide-react";
import Button from "@/components/ui/Button";
import DataTable, { type Column } from "@/components/shared/DataTable";
import ConfirmDeleteModal from "@/components/shared/ConfirmDeleteModal";
import type { HrmsEditorMode, HrmsTemplateRecord } from "@/lib/hrms-template-schema";
import { createHrmsTemplate, deleteHrmsTemplate, duplicateHrmsTemplate } from "./actions";
import HrmsAdminNav from "../components/HrmsAdminNav";

export default function TemplatesListClient({
  initialTemplates,
  modulesCount,
}: {
  initialTemplates: HrmsTemplateRecord[];
  modulesCount: number;
}) {
  const router = useRouter();
  const [templates, setTemplates] = useState<HrmsTemplateRecord[]>(initialTemplates);
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newMode, setNewMode] = useState<HrmsEditorMode>("structured");
  const [baseTemplateId, setBaseTemplateId] = useState(initialTemplates.find((t) => t.is_default)?.id || "");
  const [isCreating, setIsCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<HrmsTemplateRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!newName.trim()) {
      toast.error("Please enter a template name.");
      return;
    }
    setIsCreating(true);
    const res = await createHrmsTemplate({
      name: newName,
      description: newDesc,
      mode: newMode,
      baseTemplateId: baseTemplateId || null,
    });
    if (res.success && res.templateId) {
      toast.success("Template created!");
      router.push(`/admin/hrms/templates/${res.templateId}`);
      router.refresh();
    } else {
      toast.error(res.message);
      setIsCreating(false);
    }
  };

  const handleDuplicate = async (tpl: HrmsTemplateRecord) => {
    setBusyId(tpl.id);
    const res = await duplicateHrmsTemplate(tpl.id);
    setBusyId(null);
    if (res.success && res.templateId) {
      toast.success(res.message);
      router.push(`/admin/hrms/templates/${res.templateId}`);
      router.refresh();
    } else {
      toast.error(res.message);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const res = await deleteHrmsTemplate(deleteTarget.id);
    if (res.success) {
      toast.success(res.message);
      setTemplates((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      router.refresh();
    } else {
      toast.error(res.message);
    }
    setIsDeleting(false);
    setDeleteTarget(null);
  };

  const columns: Column<HrmsTemplateRecord>[] = [
    {
      key: "name", label: "Template", sortable: true,
      render: (t) => (
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
            <span>{t.name}</span>
            {t.is_default && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300"><Star size={10} /> Default</span>
            )}
          </div>
          <p className="text-xs text-slate-500 line-clamp-1">{t.description}</p>
        </div>
      ),
    },
    {
      key: "mode", label: "Builder Mode", sortable: true,
      render: (t) => (
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${t.mode === "freeform" ? "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300" : "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"}`}>
          {t.mode === "freeform" ? <Wand2 size={12} /> : <LayoutTemplate size={12} />}
          {t.mode === "freeform" ? "Freeform Canvas" : "Structured Blueprint"}
        </span>
      ),
    },
    {
      key: "usage_count", label: "Live-Linked Modules", sortable: true,
      render: (t) => <span className="font-semibold text-slate-700 dark:text-slate-300">{t.usage_count ?? 0} module{(t.usage_count ?? 0) === 1 ? "" : "s"}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <HrmsAdminNav modulesCount={modulesCount} templatesCount={templates.length} />
        <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
          <button type="button" onClick={() => setViewMode("cards")} className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${viewMode === "cards" ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs" : "text-slate-500"}`}><LayoutGrid size={14} /> Cards</button>
          <button type="button" onClick={() => setViewMode("table")} className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${viewMode === "table" ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs" : "text-slate-500"}`}><TableIcon size={14} /> Table</button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs p-6 space-y-4">
        <h3 className="font-bold text-lg text-slate-900 dark:text-white">Create New Reusable Template</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Template name (e.g. Payroll Product Layout)" className="px-3.5 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white" />
          <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Short description..." className="px-3.5 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white" />
          <select value={newMode} onChange={(e) => setNewMode(e.target.value as HrmsEditorMode)} className="px-3 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white">
            <option value="structured">Structured Blueprint Builder</option>
            <option value="freeform">Freeform WYSIWYG Canvas</option>
          </select>
          <select value={baseTemplateId} onChange={(e) => setBaseTemplateId(e.target.value)} className="px-3 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white">
            <option value="">Start from Blank</option>
            {templates.map((t) => (<option key={t.id} value={t.id}>Base on: {t.name}</option>))}
          </select>
        </div>
        <div className="flex justify-end">
          <Button variant="primary" onClick={handleCreate} loading={isCreating} disabled={!newName.trim()}>
            <PlusCircle size={17} /> Create &amp; Open Template Studio
          </Button>
        </div>
      </div>

      {viewMode === "cards" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {templates.map((tpl) => (
            <div key={tpl.id} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xs overflow-hidden flex flex-col justify-between">
              <div>
                <div className="h-20 p-4 flex items-end justify-between relative" style={{ backgroundImage: `linear-gradient(135deg, ${tpl.theme.headingColor}, ${tpl.theme.accentColor})` }}>
                  <div className="flex items-center gap-1.5">
                    {tpl.is_default && (<span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-900 shadow-xs"><Star size={10} /> Default</span>)}
                    <span className="rounded-full bg-white/20 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-semibold uppercase text-white">{tpl.mode}</span>
                  </div>
                  <span className="rounded-full bg-black/30 px-2.5 py-0.5 text-[11px] font-semibold text-white">{tpl.usage_count ?? 0} linked</span>
                </div>
                <div className="p-5 space-y-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{tpl.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">{tpl.description || "Custom reusable HRMS template."}</p>
                  <div className="flex flex-wrap gap-1.5 pt-2 text-[11px] text-slate-500">
                    <span className="rounded bg-slate-100 dark:bg-slate-900 px-2 py-0.5 font-medium">Hero: {tpl.theme.heroStyle}</span>
                    <span className="rounded bg-slate-100 dark:bg-slate-900 px-2 py-0.5 font-medium">Font: {tpl.theme.fontFamily}</span>
                    {tpl.mode === "structured" && (<span className="rounded bg-slate-100 dark:bg-slate-900 px-2 py-0.5 font-medium">{tpl.starter_sections.length} starter section(s)</span>)}
                  </div>
                </div>
              </div>
              <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/40 flex items-center justify-between gap-2">
                <Button variant="primary" size="sm" href={`/admin/hrms/templates/${tpl.id}`}><Edit3 size={14} /> Edit Template</Button>
                <div className="flex items-center gap-1">
                  <button type="button" disabled={busyId === tpl.id} onClick={() => handleDuplicate(tpl)} title="Duplicate template" className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"><Copy size={15} /></button>
                  <button type="button" disabled={tpl.is_default} onClick={() => setDeleteTarget(tpl)} title={tpl.is_default ? "Default template cannot be deleted" : "Delete template"} className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"><Trash2 size={15} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DataTable
          data={templates}
          columns={columns}
          searchable
          searchKeys={["name", "description", "mode"]}
          pagination
          itemsPerPage={10}
          onRowClick={(t) => router.push(`/admin/hrms/templates/${t.id}`)}
          actions={(t) => (
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={(e) => { e.stopPropagation(); router.push(`/admin/hrms/templates/${t.id}`); }} className="px-2.5 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg cursor-pointer">Edit</button>
              <button type="button" onClick={(e) => { e.stopPropagation(); void handleDuplicate(t); }} className="px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer">Duplicate</button>
              <button type="button" disabled={t.is_default} onClick={(e) => { e.stopPropagation(); setDeleteTarget(t); }} className="px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg disabled:opacity-30 cursor-pointer">Delete</button>
            </div>
          )}
          emptyMessage="No templates found."
        />
      )}

      <ConfirmDeleteModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete HRMS Template"
        message={`Delete "${deleteTarget?.name}"? ${(deleteTarget?.usage_count ?? 0) > 0 ? `${deleteTarget?.usage_count} live-linked HRMS module(s) will safely fall back to the Default template with zero content loss.` : "This action cannot be undone."}`}
        isDeleting={isDeleting}
      />
    </div>
  );
}
