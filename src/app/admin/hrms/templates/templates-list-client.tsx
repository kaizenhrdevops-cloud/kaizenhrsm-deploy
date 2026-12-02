// src/app/admin/hrms/templates/templates-list-client.tsx
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Copy,
  Info,
  Pencil,
  PlusCircle,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import Button from "@/components/ui/Button";
import ConfirmDeleteModal from "@/components/shared/ConfirmDeleteModal";
import type {
  HrmsEditorMode,
  HrmsTemplateRecord,
} from "@/lib/hrms-template-schema";
import {
  createHrmsTemplate,
  deleteHrmsTemplate,
  duplicateHrmsTemplate,
} from "./actions";
import HrmsAdminNav from "../components/HrmsAdminNav";

export default function TemplatesListClient({
  initialTemplates,
  modulesCount,
}: {
  initialTemplates: HrmsTemplateRecord[];
  modulesCount: number;
}) {
  const router = useRouter();
  const [templates, setTemplates] =
    useState<HrmsTemplateRecord[]>(initialTemplates);
  const [modeFilter, setModeFilter] = useState<"all" | HrmsEditorMode>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newMode, setNewMode] = useState<HrmsEditorMode>("structured");
  const [baseTemplateId, setBaseTemplateId] = useState(
    initialTemplates.find((t) => t.is_default)?.id || ""
  );
  const [isCreating, setIsCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<HrmsTemplateRecord | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleTemplates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return templates.filter((t) => {
      if (modeFilter !== "all" && t.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.theme.heroStyle.toLowerCase().includes(q)
      );
    });
  }, [templates, modeFilter, searchTerm]);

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

  return (
    <div className="space-y-6 max-w-6xl">
      {/* CREATE NEW TEMPLATE CARD */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Create New Reusable Template
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Structured templates propagate live-linked theme edits to all
              linked modules automatically.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {templates.length} saved
          </span>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Template name"
              className="px-3.5 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white"
            />
            <input
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Short description..."
              className="px-3.5 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white"
            />
            <select
              value={newMode}
              onChange={(e) => setNewMode(e.target.value as HrmsEditorMode)}
              className="px-3 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white"
            >
              <option value="structured">Structured Blueprint Builder</option>
              <option value="freeform">Freeform WYSIWYG Canvas</option>
            </select>
            <select
              value={baseTemplateId}
              onChange={(e) => setBaseTemplateId(e.target.value)}
              className="px-3 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white"
            >
              <option value="">Start from Blank</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  Base on: {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Info size={13} className="text-blue-500 shrink-0" />
              Admins &amp; Super Admins can create, edit, and assign templates.
            </span>
            <Button
              variant="primary"
              size="sm"
              onClick={handleCreate}
              loading={isCreating}
              disabled={!newName.trim()}
            >
              <PlusCircle size={15} /> Create &amp; Open Studio
            </Button>
          </div>
        </div>
      </div>

      {/* SEGMENTED PILL TABS + FILTER BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <HrmsAdminNav
          modulesCount={modulesCount}
          templatesCount={templates.length}
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            value={modeFilter}
            onChange={(e) =>
              setModeFilter(e.target.value as "all" | HrmsEditorMode)
            }
            aria-label="Filter by builder mode"
            className="px-3 py-1.5 text-xs font-semibold border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Modes</option>
            <option value="structured">Structured Only</option>
            <option value="freeform">Freeform Only</option>
          </select>

          <div className="relative sm:w-64">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search templates..."
              className="w-full pl-9 pr-8 py-1.5 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* UNIFIED NAVIGATIONMANAGER-STYLE TEMPLATE LIST */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="divide-y divide-slate-100 dark:divide-slate-700">
          {visibleTemplates.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No templates found.
            </div>
          ) : (
            visibleTemplates.map((tpl, idx) => (
              <div
                key={tpl.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/60 transition-colors"
              >
                {/* Left: Position + Color Swatch + Name & Metadata Pills */}
                <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div
                      className="w-9 h-9 rounded-lg border border-black/10 shadow-xs shrink-0"
                      title={`Theme swatch: ${tpl.theme.headingColor} / ${tpl.theme.accentColor}`}
                      style={{
                        backgroundImage: `linear-gradient(135deg, ${tpl.theme.headingColor}, ${tpl.theme.accentColor})`,
                      }}
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/admin/hrms/templates/${tpl.id}`)
                        }
                        className="text-left text-base font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                      >
                        {tpl.name}
                      </button>

                      {tpl.is_default && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                          <Star size={10} /> Default
                        </span>
                      )}

                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          tpl.mode === "freeform"
                            ? "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300"
                            : "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                        }`}
                      >
                        {tpl.mode === "freeform"
                          ? "Freeform Canvas"
                          : "Structured Blueprint"}
                      </span>
                    </div>

                    {tpl.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                        {tpl.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      {tpl.mode === "structured" ? (
                        <>
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 font-medium">
                            Hero · {tpl.theme.heroStyle}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 font-medium">
                            Font · {tpl.theme.fontFamily}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 font-medium">
                            {tpl.starter_sections.length} starter section
                            {tpl.starter_sections.length === 1 ? "" : "s"}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 font-medium">
                            Live-linked theme · {tpl.usage_count ?? 0} module
                            {(tpl.usage_count ?? 0) === 1 ? "" : "s"}
                          </span>
                        </>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 font-medium">
                          Copied on create ({tpl.freeform_doc?.sections.length ?? 0} canvas sections)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Standardized NavigationManager Tinted Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0 pl-10 sm:pl-0">
                  <button
                    type="button"
                    onClick={() =>
                      router.push(`/admin/hrms/templates/${tpl.id}`)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    <Pencil size={13} />
                    Edit
                  </button>

                  <button
                    type="button"
                    disabled={busyId === tpl.id}
                    onClick={() => handleDuplicate(tpl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <Copy size={13} />
                    {busyId === tpl.id ? "Copying..." : "Duplicate"}
                  </button>

                  <button
                    type="button"
                    disabled={tpl.is_default}
                    onClick={() => setDeleteTarget(tpl)}
                    title={
                      tpl.is_default
                        ? "Default template cannot be deleted"
                        : "Delete template"
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Trash2 size={13} />
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-xs text-slate-500 dark:text-slate-400">
          Showing {visibleTemplates.length} of {templates.length} templates
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete HRMS Template"
        message={`Delete "${deleteTarget?.name}"? ${
          (deleteTarget?.usage_count ?? 0) > 0
            ? `${deleteTarget?.usage_count} live-linked HRMS module(s) will safely fall back to the Default template with zero content loss.`
            : "This action cannot be undone."
        }`}
        isDeleting={isDeleting}
      />
    </div>
  );
}
