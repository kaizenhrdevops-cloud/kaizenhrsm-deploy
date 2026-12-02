// src/app/admin/hrms/hrms-list-client.tsx
"use client";

import { useState, useEffect, useMemo, useRef, useTransition } from "react";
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
  ExternalLink,
  Sparkles,
  Wand2,
  Pencil,
  Trash2,
  Search,
  X,
  Info,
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
import ConfirmDeleteModal from "@/components/shared/ConfirmDeleteModal";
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

function SortableModuleRow({
  module,
  index,
  total,
  reorderEnabled,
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
  reorderEnabled: boolean;
  onMove: (fromIndex: number, toIndex: number) => void;
  onMoveToExtremity: (fromIndex: number, toPosition: "first" | "last") => void;
  onEdit: (slug: string) => void;
  onDelete: (module: HrmsModuleListItem) => void;
  isPending: boolean;
  mounted: boolean;
  highlighted?: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: module.slug, disabled: !reorderEnabled });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 40 : undefined,
  };

  const dragProps = mounted && reorderEnabled ? { ...attributes, ...listeners } : {};
  const isPublished = module.status === "published";

  return (
    <div
      ref={setNodeRef}
      style={style}
      id={`hrms-module-${module.slug}`}
      className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors scroll-mt-24 ${
        isDragging
          ? "bg-blue-50/90 dark:bg-blue-950/60 shadow-lg ring-2 ring-blue-500/30 rounded-lg relative"
          : highlighted
            ? "bg-blue-50/60 dark:bg-blue-950/40 ring-2 ring-inset ring-blue-500/40"
            : !isPublished
              ? "bg-slate-50/80 dark:bg-slate-900/30"
              : "hover:bg-slate-50/50 dark:hover:bg-slate-800/60"
      }`}
    >
      {/* Left: Position + Arrows + Name & Metadata Pills (NavigationManager exact layout) */}
      <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1">
        <div className="flex items-center gap-1 shrink-0">
          {reorderEnabled && (
            <button
              {...dragProps}
              type="button"
              aria-label={`Drag to reorder ${module.name}`}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing rounded"
            >
              <GripVertical size={16} />
            </button>
          )}
          <span
            className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center"
            title={`Navbar position ${index + 1}`}
          >
            {index + 1}
          </span>
          {reorderEnabled && (
            <>
              <button
                type="button"
                disabled={index === 0 || isPending}
                onClick={() => onMoveToExtremity(index, "first")}
                title="Move to top"
                aria-label={`Move ${module.name} to top`}
                className="hidden sm:inline-flex p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 dark:hover:bg-blue-900/30 dark:hover:text-blue-400 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronsUp size={14} />
              </button>
              <button
                type="button"
                disabled={index === 0 || isPending}
                onClick={() => onMove(index, index - 1)}
                title="Move up"
                aria-label={`Move ${module.name} up`}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 dark:hover:bg-blue-900/30 dark:hover:text-blue-400 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                disabled={index === total - 1 || isPending}
                onClick={() => onMove(index, index + 1)}
                title="Move down"
                aria-label={`Move ${module.name} down`}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 dark:hover:bg-blue-900/30 dark:hover:text-blue-400 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ArrowDown size={14} />
              </button>
              <button
                type="button"
                disabled={index === total - 1 || isPending}
                onClick={() => onMoveToExtremity(index, "last")}
                title="Move to bottom"
                aria-label={`Move ${module.name} to bottom`}
                className="hidden sm:inline-flex p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 dark:hover:bg-blue-900/30 dark:hover:text-blue-400 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronsDown size={14} />
              </button>
            </>
          )}
        </div>

        {/* Title + Status Pill + Metadata Pills */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(module.slug)}
              className="text-left text-base font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer truncate max-w-full"
            >
              {module.name}
            </button>

            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                isPublished
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
              }`}
            >
              {isPublished ? "Published" : "Draft"}
            </span>

            {module.has_unpublished_changes && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60">
                Unpublished Draft
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 font-medium font-mono">
              /hrms/{module.slug}
            </span>

            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 font-medium">
              {module.feature_count}{" "}
              {module.feature_count === 1 ? "section" : "sections"}
            </span>

            {module.editor_mode === "freeform" ? (
              <span className="px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 font-medium">
                Freeform Canvas
              </span>
            ) : module.use_custom_theme ? (
              <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 font-medium">
                Custom Page Theme
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 font-medium">
                Template · {module.template_name || "Enterprise Blueprint"}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Standardized NavigationManager Tinted Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 shrink-0 pl-10 sm:pl-0">
        {isPublished && (
          <a
            href={`/hrms/${module.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
          >
            <ExternalLink size={13} />
            Live
          </a>
        )}

        <button
          type="button"
          onClick={() => onEdit(module.slug)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          <Pencil size={13} />
          Edit
        </button>

        <button
          type="button"
          onClick={() => onDelete(module)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors cursor-pointer"
        >
          <Trash2 size={13} />
          Delete
        </button>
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
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);

  const defaultTemplateId =
    templates.find((t) => t.is_default)?.id ?? templates[0]?.id ?? "";
  const [selectedTemplateChoice, setSelectedTemplateChoice] =
    useState<string>(defaultTemplateId);

  const [isCreating, setIsCreating] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [moduleToDelete, setModuleToDelete] =
    useState<HrmsModuleListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "idle">(
    "saved"
  );
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [highlightSlug, setHighlightSlug] = useState<string | null>(null);
  const isSavingRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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
      document
        .getElementById(`hrms-module-${slug}`)
        ?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 100);
    const clear = window.setTimeout(() => setHighlightSlug(null), 3000);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(clear);
    };
  }, []);

  useEffect(() => {
    if (!isSavingRef.current) setItems(modules);
  }, [modules]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const isFiltered = searchTerm.trim() !== "" || statusFilter !== "all";

  const visibleItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.slug.toLowerCase().includes(q) ||
        (m.template_name || "").toLowerCase().includes(q)
      );
    });
  }, [items, searchTerm, statusFilter]);

  const publishedCount = useMemo(
    () => items.filter((m) => m.status === "published").length,
    [items]
  );
  const draftCount = items.length - publishedCount;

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
    if (isFiltered) return;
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
    if (isFiltered) return;
    if (toIndex < 0 || toIndex >= items.length || fromIndex === toIndex) return;
    const reordered = arrayMove(items, fromIndex, toIndex);
    setItems(reordered);
    saveNewOrder(reordered);
  };

  const handleMoveToExtremity = (
    fromIndex: number,
    toPosition: "first" | "last"
  ) => {
    if (isFiltered) return;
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

  return (
    <div className="space-y-6 max-w-6xl">
      {migrationMissing && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
          <strong>Database migration pending:</strong> Run{" "}
          <code className="font-mono font-semibold">
            supabase/migrations/20261201000000_hrms_templates.sql
          </code>{" "}
          in Supabase SQL Editor to enable custom HRMS templates and Freeform
          canvas saving. Existing modules continue working safely.
        </div>
      )}

      {/* TOP OVERVIEW & LIVE SYNC HEADER CARD (NavigationManager Style) */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              HRMS Module Pages &amp; Navbar Sync
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reordering here automatically updates the Desktop Mega Menu,
              Mobile Menu, and Public Footer columns.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Eye size={13} /> Preview Mega Menu
            </button>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <PlusCircle size={15} /> New HRMS Module
            </button>
          </div>
        </div>

        <div className="px-5 py-3 bg-teal-50/40 dark:bg-teal-950/20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-teal-900 dark:text-teal-200">
              Sync Status:
            </span>
            {saveStatus === "saving" ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                Saving order...
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-100/80 dark:bg-teal-900/40 text-teal-900 dark:text-teal-200 border border-teal-200 dark:border-teal-800 font-medium">
                <Check size={12} /> Public Navbar &amp; Footer Synchronized
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {publishedCount} published
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-medium">
              {draftCount} draft{draftCount === 1 ? "" : "s"}
            </span>
          </div>
        </div>
      </div>

      {/* SEGMENTED PILL TABS + SEARCH / FILTER BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <HrmsAdminNav
          modulesCount={items.length}
          templatesCount={templates.length}
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-1.5 text-xs font-semibold border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published Only</option>
            <option value="draft">Drafts Only</option>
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
              placeholder="Search modules or templates..."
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

      {/* UNIFIED NAVIGATIONMANAGER-STYLE MODULE LIST */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        {visibleItems.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No HRMS modules match your search.
          </div>
        ) : (
          <DndContext
            id="hrms-module-dnd"
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={visibleItems.map((i) => i.slug)}
              strategy={verticalListSortingStrategy}
            >
              <div className="divide-y divide-slate-100 dark:divide-slate-700">
                {visibleItems.map((module, index) => (
                  <SortableModuleRow
                    key={module.slug}
                    module={module}
                    index={index}
                    total={visibleItems.length}
                    reorderEnabled={!isFiltered}
                    onMove={handleMove}
                    onMoveToExtremity={handleMoveToExtremity}
                    onEdit={(slug) => {
                      try {
                        sessionStorage.setItem("hrms-last-edited", slug);
                      } catch {
                        // ignore
                      }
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
        )}

        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Showing {visibleItems.length} of {items.length} modules
          </span>
          {isFiltered && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("all");
              }}
              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Clear filters to reorder
            </button>
          )}
        </div>
      </div>

      {/* Create New HRMS Module Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => !isCreating && setShowCreateModal(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Create New HRMS Module Page
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  New modules start as Draft (hidden publicly until you publish).
                </p>
              </div>
              <button
                type="button"
                onClick={() => !isCreating && setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Module Page Title *
                  </span>
                  <input
                    autoFocus
                    value={newName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewName(val);
                      if (!slugTouched) setNewSlug(slugifyName(val));
                    }}
                    placeholder="e.g. Shift Rostering"
                    className="w-full px-3.5 py-2 text-sm border rounded-lg border-slate-300 dark:bg-slate-800 dark:border-slate-600 dark:text-white"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    URL Slug *
                  </span>
                  <div className="flex rounded-lg border border-slate-300 dark:border-slate-600 overflow-hidden">
                    <span className="inline-flex items-center px-3 bg-slate-50 dark:bg-slate-800 text-slate-500 text-xs font-mono border-r border-slate-300 dark:border-slate-600">
                      /hrms/
                    </span>
                    <input
                      value={newSlug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setNewSlug(slugifyName(e.target.value));
                      }}
                      placeholder="shift-rostering"
                      className="flex-1 px-3 py-2 text-sm font-mono bg-white dark:bg-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </label>
              </div>

              {!migrationMissing && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Starting Layout Template
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {templates.map((tpl) => {
                      const active = selectedTemplateChoice === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setSelectedTemplateChoice(tpl.id)}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? "border-blue-600 ring-2 ring-blue-500/25 bg-blue-50/50 dark:bg-blue-950/30"
                              : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50/50 dark:bg-slate-800/40"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-1">
                              <span
                                className="h-3 w-3 rounded-full border border-black/10"
                                style={{ backgroundColor: tpl.theme.headingColor }}
                              />
                              <span
                                className="h-3 w-3 rounded-full border border-black/10"
                                style={{ backgroundColor: tpl.theme.accentColor }}
                              />
                              <span
                                className="h-3 w-3 rounded-full border border-black/10"
                                style={{
                                  backgroundColor: tpl.theme.closingBannerBg,
                                }}
                              />
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              {tpl.mode === "freeform"
                                ? "Freeform"
                                : "Blueprint"}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {tpl.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                            {tpl.description || "Reusable HRMS page layout"}
                          </p>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() =>
                        setSelectedTemplateChoice("__blank_freeform__")
                      }
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        selectedTemplateChoice === "__blank_freeform__"
                          ? "border-purple-600 ring-2 ring-purple-500/25 bg-purple-50/60 dark:bg-purple-950/30"
                          : "border-dashed border-slate-300 dark:border-slate-600 hover:border-purple-400 bg-slate-50/40 dark:bg-slate-800/30"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400 mb-1.5">
                        <Wand2 size={13} />
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Custom Layout
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        Blank Freeform Canvas
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Drag-and-drop canvas unique to this page only.
                      </p>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Info size={13} className="text-blue-500 shrink-0" />
                Opens in the 4-step page editor right away.
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowCreateModal(false)}
                  disabled={isCreating}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCreate}
                  disabled={isCreating || !newSlug.trim() || !newName.trim()}
                  loading={isCreating}
                >
                  <PlusCircle size={15} /> Create Draft Module
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mega Menu Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-5xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h4 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles size={18} className="text-blue-500" />
                Public Navbar Mega Menu Preview (3 Columns)
              </h4>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="text-slate-500 hover:text-slate-900 dark:hover:text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 bg-slate-50 dark:bg-slate-950">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {items
                  .filter((m) => m.status === "published")
                  .map((m, idx) => (
                    <div
                      key={m.slug}
                      className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-start gap-3"
                    >
                      <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 font-bold text-xs shrink-0">
                        #{idx + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {m.name}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          /hrms/{m.slug}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between items-center text-xs text-slate-500">
              <span>Draft modules are excluded from the public navbar.</span>
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 font-semibold"
              >
                Open public site <ExternalLink size={12} />
              </a>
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
