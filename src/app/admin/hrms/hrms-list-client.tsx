// src/app/admin/hrms/hrms-list-client.tsx
"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  PlusCircle,
  GripVertical,
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
  Eye,
  Check,
  ListOrdered,
  Table as TableIcon,
  ExternalLink,
  Sparkles,
  LayoutTemplate,
  Wand2,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import DataTable, { type Column } from "@/components/shared/DataTable";
import ConfirmDeleteModal from "@/components/shared/ConfirmDeleteModal";
import StatusBadge from "@/components/ui/StatusBadge";
import Button from "@/components/ui/Button";
import type { HrmsTemplateRecord } from "@/lib/hrms-template-schema";
import {
  createHrmsModule,
  deleteHrmsModule,
  reorderHrmsModules,
  type HrmsModuleListItem,
} from "./actions";
import HrmsAdminNav from "./components/HrmsAdminNav";

function slugifyName(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function ModeTemplateBadge({ module }: { module: HrmsModuleListItem }) {
  if (module.editor_mode === "freeform") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700 dark:text-purple-300 whitespace-nowrap">
        <Wand2 size={11} /> Freeform Canvas
      </span>
    );
  }
  if (module.use_custom_theme) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300 whitespace-nowrap">
        <Sparkles size={11} /> Custom Look
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300 whitespace-nowrap">
      <LayoutTemplate size={11} />
      {module.template_name || "Default Blueprint"}
    </span>
  );
}

function SortableModuleRow({
  module,
  index,
  total,
  onMove,
  onMoveToExtremity,
  onEdit,
  onDelete,
  isPending,
  mounted,
  highlighted,
}: {
  module: HrmsModuleListItem;
  index: number;
  total: number;
  onMove: (fromIndex: number, toIndex: number) => void;
  onMoveToExtremity: (fromIndex: number, toPosition: "first" | "last") => void;
  onEdit: (slug: string) => void;
  onDelete: (module: HrmsModuleListItem) => void;
  isPending: boolean;
  mounted: boolean;
  highlighted?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: module.slug });
  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
  };
  const dragProps = mounted ? { ...attributes, ...listeners } : {};

  return (
    <div
      ref={setNodeRef}
      style={style}
      id={`hrms-module-${module.slug}`}
      className={`p-3 sm:p-3.5 bg-white dark:bg-slate-800 rounded-xl border transition-all scroll-mt-24 ${
        isDragging
          ? "border-blue-500 shadow-xl opacity-90 ring-2 ring-blue-500/20"
          : highlighted
            ? "border-blue-500 ring-2 ring-blue-500/40 shadow-md"
            : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 shadow-xs"
      }`}
    >
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button {...dragProps} type="button" aria-label={`Reorder ${module.name}`} className="p-1 sm:p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded cursor-grab active:cursor-grabbing hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors shrink-0">
          <GripVertical size={18} />
        </button>

        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold text-xs shrink-0 border border-blue-100 dark:border-blue-900/50">
          #{index + 1}
        </div>

        <div onClick={() => onEdit(module.slug)} className="min-w-0 flex-1 cursor-pointer group">
          <div className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors flex flex-wrap items-center gap-2">
            <span className="truncate">{module.name}</span>
            <span className="hidden md:inline-flex"><ModeTemplateBadge module={module} /></span>
          </div>
          <div className="text-xs text-slate-400 dark:text-slate-500 truncate">/hrms/{module.slug}</div>
        </div>

        <div className="hidden sm:flex items-center gap-3 px-2 shrink-0">
          <StatusBadge status={module.status} />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {module.feature_count} {module.feature_count === 1 ? "section" : "sections"}
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-1 shrink-0">
          <button type="button" onClick={() => onMoveToExtremity(index, "first")} disabled={index === 0 || isPending} title="Move to top" className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-25 cursor-pointer"><ChevronsUp size={16} /></button>
          <button type="button" onClick={() => onMove(index, index - 1)} disabled={index === 0 || isPending} title="Move up" className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-25 cursor-pointer"><ArrowUp size={16} /></button>
          <button type="button" onClick={() => onMove(index, index + 1)} disabled={index === total - 1 || isPending} title="Move down" className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-25 cursor-pointer"><ArrowDown size={16} /></button>
          <button type="button" onClick={() => onMoveToExtremity(index, "last")} disabled={index === total - 1 || isPending} title="Move to bottom" className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 disabled:opacity-25 cursor-pointer"><ChevronsDown size={16} /></button>
          <select value={index + 1} disabled={isPending} onChange={(e) => onMove(index, Number(e.target.value) - 1)} aria-label={`Position of ${module.name}`} className="ml-1 text-xs py-1 px-1.5 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300">
            {Array.from({ length: total }).map((_, pos) => (<option key={pos + 1} value={pos + 1}>#{pos + 1}</option>))}
          </select>
          <button type="button" onClick={() => onEdit(module.slug)} className="ml-2 px-2.5 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg cursor-pointer">Edit</button>
          <button type="button" onClick={() => onDelete(module)} className="px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg cursor-pointer">Delete</button>
        </div>
      </div>

      <div className="flex sm:hidden flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/50">
        <div className="flex items-center gap-1.5">
          <StatusBadge status={module.status} />
          <ModeTemplateBadge module={module} />
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => onEdit(module.slug)} className="px-2.5 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 rounded-lg">Edit</button>
          <button type="button" onClick={() => onDelete(module)} className="px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg">Delete</button>
        </div>
      </div>
    </div>
  );
}

export default function HrmsListClient({
  modules,
  templates,
  migrationMissing,
}: {
  modules: HrmsModuleListItem[];
  templates: HrmsTemplateRecord[];
  migrationMissing?: boolean;
}) {
  const router = useRouter();
  const [items, setItems] = useState<HrmsModuleListItem[]>(modules);
  const [viewMode, setViewMode] = useState<"order" | "table">("order");
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);

  const defaultTemplateId = templates.find((t) => t.is_default)?.id ?? templates[0]?.id ?? "";
  const [selectedTemplateChoice, setSelectedTemplateChoice] = useState<string>(defaultTemplateId);

  const [isCreating, setIsCreating] = useState(false);
  const [moduleToDelete, setModuleToDelete] = useState<HrmsModuleListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "idle">("saved");
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [highlightSlug, setHighlightSlug] = useState<string | null>(null);
  const isSavingRef = useRef(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    let slug: string | null = null;
    try {
      slug = sessionStorage.getItem("hrms-last-edited");
      sessionStorage.removeItem("hrms-last-edited");
    } catch {
      // ignore
    }
    if (!slug) return;
    setHighlightSlug(slug);
    const t = window.setTimeout(() => {
      document.getElementById(`hrms-module-${slug}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 100);
    const clear = window.setTimeout(() => setHighlightSlug(null), 3000);
    return () => { window.clearTimeout(t); window.clearTimeout(clear); };
  }, []);

  useEffect(() => {
    if (!isSavingRef.current) setItems(modules);
  }, [modules]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const saveNewOrder = (reordered: HrmsModuleListItem[]) => {
    isSavingRef.current = true;
    setSaveStatus("saving");
    const slugs = reordered.map((m) => m.slug);
    startTransition(async () => {
      try {
        const res = await reorderHrmsModules(slugs);
        if (res.success) {
          setSaveStatus("saved");
          toast.success("Module order updated! Public navbar synchronized.");
        } else {
          setSaveStatus("idle");
          toast.error(res.message || "Failed to update order.");
        }
      } catch {
        setSaveStatus("idle");
        toast.error("Failed to update order.");
      } finally {
        isSavingRef.current = false;
      }
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((i) => i.slug === active.id);
    const newIndex = items.findIndex((i) => i.slug === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      const reordered = arrayMove(items, oldIndex, newIndex);
      setItems(reordered);
      saveNewOrder(reordered);
    }
  };

  const handleMove = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= items.length || fromIndex === toIndex) return;
    const reordered = arrayMove(items, fromIndex, toIndex);
    setItems(reordered);
    saveNewOrder(reordered);
  };

  const handleMoveToExtremity = (fromIndex: number, toPosition: "first" | "last") => {
    const targetIndex = toPosition === "first" ? 0 : items.length - 1;
    if (fromIndex === targetIndex) return;
    const reordered = arrayMove(items, fromIndex, targetIndex);
    setItems(reordered);
    saveNewOrder(reordered);
  };

  const handleCreate = async () => {
    setIsCreating(true);
    const isBlankFreeform = selectedTemplateChoice === "__blank_freeform__";
    const result = await createHrmsModule(newSlug, newName, {
      templateId: isBlankFreeform ? null : selectedTemplateChoice || null,
      editorMode: isBlankFreeform ? "freeform" : undefined,
    });
    if (result.success && result.slug) {
      toast.success("Module created!");
      router.push(`/admin/hrms/${result.slug}`);
      router.refresh();
    } else {
      toast.error(result.message || "Failed to create module.");
      setIsCreating(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!moduleToDelete) return;
    setIsDeleting(true);
    const result = await deleteHrmsModule(moduleToDelete.slug);
    if (result.success) {
      toast.success("Module deleted.");
      setItems((prev) => prev.filter((m) => m.slug !== moduleToDelete.slug));
      router.refresh();
    } else {
      toast.error(result.message || "Failed to delete module.");
    }
    setIsDeleting(false);
    setModuleToDelete(null);
  };

  const columns: Column<HrmsModuleListItem>[] = [
    {
      key: "order_index", label: "#", sortable: true,
      render: (m) => (<span className="font-bold text-xs text-blue-700 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-300 px-2 py-0.5 rounded-full">#{m.order_index + 1}</span>),
    },
    {
      key: "name", label: "Module", sortable: true,
      render: (m) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">{m.name}</div>
          <div className="text-xs text-slate-500">/hrms/{m.slug}</div>
        </div>
      ),
    },
    { key: "template_name", label: "Template / Mode", sortable: true, render: (m) => <ModeTemplateBadge module={m} /> },
    { key: "status", label: "Status", sortable: true, render: (m) => <StatusBadge status={m.status} /> },
    { key: "feature_count", label: "Sections", sortable: true, render: (m) => <span className="text-slate-600 dark:text-slate-400">{m.feature_count}</span> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <HrmsAdminNav modulesCount={items.length} templatesCount={templates.length} />
      </div>

      {migrationMissing && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
          <strong>Database migration pending:</strong> Run{" "}
          <code className="font-mono font-semibold">supabase/migrations/20261201000000_hrms_templates.sql</code>{" "}
          in Supabase SQL Editor to enable custom HRMS templates and Freeform canvas saving. Existing modules continue working safely.
        </div>
      )}

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs p-6 space-y-5">
        <div>
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">Create New HRMS Module Page</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pick one of your saved templates or start a blank Freeform Canvas for a special page look.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input value={newName} onChange={(e) => { const val = e.target.value; setNewName(val); if (!slugTouched) setNewSlug(slugifyName(val)); }} placeholder="Display name (e.g. Shift Rostering)" className="px-3.5 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white" />
          <input value={newSlug} onChange={(e) => { setSlugTouched(true); setNewSlug(slugifyName(e.target.value)); }} placeholder="URL slug (e.g. shift-rostering)" className="px-3.5 py-2 text-sm font-mono border rounded-lg border-slate-300 dark:bg-slate-900 dark:border-slate-600 dark:text-white" />
        </div>

        {!migrationMissing && (
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">Choose Starting Template</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {templates.map((tpl) => {
                const active = selectedTemplateChoice === tpl.id;
                return (
                  <button key={tpl.id} type="button" onClick={() => setSelectedTemplateChoice(tpl.id)} className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${active ? "border-blue-600 ring-2 ring-blue-500/25 bg-blue-50/50 dark:bg-blue-950/30" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50/50 dark:bg-slate-900/40"}`}>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1">
                        <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ backgroundColor: tpl.theme.headingColor }} />
                        <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ backgroundColor: tpl.theme.accentColor }} />
                        <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ backgroundColor: tpl.theme.closingBannerBg }} />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{tpl.mode}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{tpl.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">{tpl.description || "Reusable HRMS page layout"}</p>
                  </button>
                );
              })}

              <button type="button" onClick={() => setSelectedTemplateChoice("__blank_freeform__")} className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${selectedTemplateChoice === "__blank_freeform__" ? "border-purple-600 ring-2 ring-purple-500/25 bg-purple-50/60 dark:bg-purple-950/30" : "border-dashed border-slate-300 dark:border-slate-600 hover:border-purple-400 bg-slate-50/40 dark:bg-slate-900/30"}`}>
                <div className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400 mb-1.5">
                  <Wand2 size={14} />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Special Look</span>
                </div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Blank Freeform Canvas</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Drag-and-drop WYSIWYG layout unique to this page only.</p>
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Created as a <strong>Draft</strong> (returns 404 publicly until you switch status to Published).
          </p>
          <Button variant="primary" onClick={handleCreate} disabled={isCreating || !newSlug.trim() || !newName.trim()} loading={isCreating}>
            <PlusCircle size={17} /> Create Draft Module
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setViewMode("order")} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${viewMode === "order" ? "bg-blue-600 text-white shadow-xs" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"}`}>
            <ListOrdered size={16} /> Navbar Order ({items.length})
          </button>
          <button type="button" onClick={() => setViewMode("table")} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${viewMode === "table" ? "bg-blue-600 text-white shadow-xs" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"}`}>
            <TableIcon size={16} /> Table &amp; Search
          </button>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          {saveStatus === "saving" && (
            <span className="inline-flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" /> Saving order...
            </span>
          )}
          {saveStatus === "saved" && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              <Check size={14} /> Public navbar synchronized
            </span>
          )}
          <button type="button" onClick={() => setShowPreviewModal(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
            <Eye size={15} className="text-blue-500" /> Preview Mega Menu
          </button>
        </div>
      </div>

      {viewMode === "order" ? (
        <div className="space-y-2">
          <DndContext id="hrms-module-dnd" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={items.map((i) => i.slug)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {items.map((module, index) => (
                  <SortableModuleRow
                    key={module.slug}
                    module={module}
                    index={index}
                    total={items.length}
                    onMove={handleMove}
                    onMoveToExtremity={handleMoveToExtremity}
                    onEdit={(slug) => {
                      try { sessionStorage.setItem("hrms-last-edited", slug); } catch { /* ignore */ }
                      router.push(`/admin/hrms/${slug}`);
                    }}
                    onDelete={(m) => setModuleToDelete(m)}
                    isPending={isPending}
                    mounted={mounted}
                    highlighted={highlightSlug === module.slug}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      ) : (
        <DataTable
          data={items}
          columns={columns}
          rowKey={(m) => m.slug}
          searchable
          searchKeys={["name", "slug", "template_name", "status"]}
          pagination
          itemsPerPage={15}
          onRowClick={(m) => {
            try { sessionStorage.setItem("hrms-last-edited", m.slug); } catch { /* ignore */ }
            router.push(`/admin/hrms/${m.slug}`);
          }}
          actions={(m) => (
            <div className="flex items-center gap-2">
              <button type="button" onClick={(e) => { e.stopPropagation(); router.push(`/admin/hrms/${m.slug}`); }} className="px-2.5 py-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg cursor-pointer">Edit</button>
              <button type="button" onClick={(e) => { e.stopPropagation(); setModuleToDelete(m); }} className="px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg cursor-pointer">Delete</button>
            </div>
          )}
          emptyMessage="No modules yet. Create one above."
        />
      )}

      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-5xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h4 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles size={18} className="text-blue-500" /> Public Navbar Mega Menu Preview (3 Columns)
              </h4>
              <button type="button" onClick={() => setShowPreviewModal(false)} className="text-slate-500 hover:text-slate-900 dark:hover:text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">Close</button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 bg-slate-50 dark:bg-slate-950">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.filter((m) => m.status === "published").map((m, idx) => (
                  <div key={m.slug} className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-start gap-3">
                    <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 font-bold text-xs shrink-0">#{idx + 1}</div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">{m.name}</div>
                      <div className="text-xs text-slate-400 truncate">/hrms/{m.slug}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between items-center text-xs text-slate-500">
              <span>Draft modules are hidden from the public navbar.</span>
              <a href="/" target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 font-semibold">Open public site <ExternalLink size={12} /></a>
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={!!moduleToDelete}
        onClose={() => setModuleToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete module"
        message={`Delete "${moduleToDelete?.name}" and all its sections? The public URL will 404. This cannot be undone.`}
        isDeleting={isDeleting}
      />
    </div>
  );
}
