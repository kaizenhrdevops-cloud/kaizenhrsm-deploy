// src/app/admin/hrms/templates/templates-list-client.tsx
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Copy,
  FilePlus2,
  LayoutTemplate,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Wand2,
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

  const defaultStructuredId =
    initialTemplates.find((t) => t.is_default && t.mode === "structured")?.id ||
    "";

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newMode, setNewMode] = useState<HrmsEditorMode>("structured");
  const [freeformStarter, setFreeformStarter] = useState<
    "blank" | "blueprint" | "clone"
  >("blank");
  const [baseTemplateId, setBaseTemplateId] = useState(defaultStructuredId);
  const [isCreating, setIsCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<HrmsTemplateRecord | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const openCreateModal = () => {
    setNewName("");
    setNewDesc("");
    setNewMode("structured");
    setFreeformStarter("blank");
    setBaseTemplateId(defaultStructuredId);
    setShowCreateModal(true);
  };

  const handleModePick = (mode: HrmsEditorMode) => {
    setNewMode(mode);
    if (mode === "freeform") {
      setFreeformStarter("blank");
      setBaseTemplateId("");
    } else {
      setBaseTemplateId(defaultStructuredId);
    }
  };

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

  const handleCreate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newName.trim()) {
      toast.error("Please enter a template name.");
      return;
    }
    setIsCreating(true);
    const resolvedBaseId =
      newMode === "freeform"
        ? freeformStarter === "clone"
          ? baseTemplateId || null
          : null
        : baseTemplateId || null;

    const res = await createHrmsTemplate({
      name: newName,
      description: newDesc,
      mode: newMode,
      baseTemplateId: resolvedBaseId,
      freeformStarter:
        newMode === "freeform" && freeformStarter !== "clone"
          ? freeformStarter
          : undefined,
    });
    if (res.success && res.templateId) {
      toast.success("Template created!");
      setShowCreateModal(false);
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
      {/* SEGMENTED PILL TABS + FILTER BAR + PRIMARY CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <HrmsAdminNav
            modulesCount={modulesCount}
            templatesCount={templates.length}
          />
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {templates.length} saved
          </span>
        </div>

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

          <div className="relative sm:w-56">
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

          <Button
            variant="primary"
            size="sm"
            onClick={openCreateModal}
            className="shrink-0"
          >
            <Plus size={15} /> New Template
          </Button>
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

      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => !isCreating && setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Create Reusable HRMS Template
                </h3>
                <p className="text-xs text-slate-500">
                  Choose Structured Blueprint (live theme sync) or Freeform WYSIWYG Canvas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isCreating && setShowCreateModal(false)}
                aria-label="Close create template modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Template Name <span className="text-red-500">*</span>
                  </span>
                  <input
                    autoFocus
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Product Launch Canvas"
                    className="w-full px-3.5 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Short Description
                  </span>
                  <input
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="When to use this template..."
                    className="w-full px-3.5 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/25"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  Template Mode
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleModePick("structured")}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      newMode === "structured"
                        ? "border-blue-600 ring-2 ring-blue-500/20 bg-blue-50/70 dark:bg-blue-950/40"
                        : "border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <LayoutTemplate size={14} className="text-blue-600" />
                      Structured Blueprint
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                      Consistent brand design. Theme updates sync live across linked modules.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleModePick("freeform")}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      newMode === "freeform"
                        ? "border-purple-600 ring-2 ring-purple-500/20 bg-purple-50/70 dark:bg-purple-950/40"
                        : "border-slate-200 dark:border-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Wand2 size={14} className="text-purple-600" />
                      Freeform WYSIWYG Canvas
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                      Drag-and-drop canvas studio for custom layouts starting blank or from blocks.
                    </p>
                  </button>
                </div>
              </div>

              {newMode === "freeform" ? (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Canvas Starting Point
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setFreeformStarter("blank")}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                        freeformStarter === "blank"
                          ? "border-purple-600 bg-purple-50/70 dark:bg-purple-950/30"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1">
                        <FilePlus2 size={13} className="text-purple-600" /> True Blank
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        1 clean white canvas section.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFreeformStarter("blueprint")}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                        freeformStarter === "blueprint"
                          ? "border-purple-600 bg-purple-50/70 dark:bg-purple-950/30"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1">
                        <Sparkles size={13} className="text-amber-500" /> Starter Grid
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Hero + 2×2 Cards + CTA.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFreeformStarter("clone");
                        if (!baseTemplateId && templates[0]) {
                          setBaseTemplateId(templates[0].id);
                        }
                      }}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                        freeformStarter === "clone"
                          ? "border-purple-600 bg-purple-50/70 dark:bg-purple-950/30"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1">
                        <Copy size={13} className="text-blue-600" /> Clone Existing
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Copy layout from saved template.
                      </p>
                    </button>
                  </div>

                  {freeformStarter === "clone" && (
                    <select
                      value={baseTemplateId}
                      onChange={(e) => setBaseTemplateId(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white"
                    >
                      <option value="">Choose template to clone...</option>
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.mode === "freeform" ? "Freeform Canvas" : "Structured -> Canvas"})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              ) : (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Starting Theme &amp; Sections
                  </span>
                  <select
                    value={baseTemplateId}
                    onChange={(e) => setBaseTemplateId(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white"
                  >
                    <option value="">Start from Blank Blueprint</option>
                    {templates
                      .filter((t) => t.mode === "structured")
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          Base on: {t.name}{t.is_default ? " (Default)" : ""}
                        </option>
                      ))}
                  </select>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowCreateModal(false)}
                  disabled={isCreating}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={isCreating}
                  disabled={!newName.trim()}
                >
                  Create &amp; Open Studio
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
