// src/app/admin/hrms/templates/[id]/template-editor.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Eye, FilePlus2, Layers, Palette, Save, Sparkles, Star, Wand2 } from "lucide-react";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/ConfirmModal";
import type { PublicSettings } from "@/lib/public-settings";
import type { PublicNavItem } from "@/data/navbar-defaults";
import type { DynamicTokenContext, FreeformDocument } from "@/data/about-us-defaults";
import {
  createBlankFreeformDoc,
  type HrmsHeroConfig,
  type HrmsStructuredSection,
  type HrmsTemplateRecord,
  type HrmsTemplateTheme,
} from "@/lib/hrms-template-schema";
import type { RelatedModuleCard } from "@/lib/hrms-public";
import FreeformCanvasWorkspace from "@/components/page-builder/FreeformCanvasWorkspace";
import { HeroConfigEditor, ThemeControls } from "../../components/HrmsThemeAndDiagramControls";
import HrmsSectionBuilder from "../../components/HrmsSectionBuilder";
import HrmsLivePreviewModal from "../../components/HrmsLivePreviewModal";
import { saveHrmsTemplate } from "../actions";

export default function TemplateEditor({
  initialTemplate,
  usageCount,
  tokenCtx,
  publicSettings,
  publicNavItems,
  sampleRelated,
}: {
  initialTemplate: HrmsTemplateRecord;
  usageCount: number;
  tokenCtx: DynamicTokenContext;
  publicSettings: PublicSettings;
  publicNavItems: PublicNavItem[];
  sampleRelated: RelatedModuleCard[];
}) {
  const router = useRouter();
  const [name, setName] = useState(initialTemplate.name);
  const [description, setDescription] = useState(initialTemplate.description);
  const [isDefault, setIsDefault] = useState(
    initialTemplate.mode === "freeform" ? false : initialTemplate.is_default
  );
  const [theme, setTheme] = useState<HrmsTemplateTheme>(initialTemplate.theme);
  const [heroDefaults, setHeroDefaults] = useState<HrmsHeroConfig>(initialTemplate.hero_defaults);
  const [starterSections, setStarterSections] = useState<HrmsStructuredSection[]>(initialTemplate.starter_sections);
  const [freeformDoc, setFreeformDoc] = useState<FreeformDocument>(
    initialTemplate.freeform_doc ||
      createBlankFreeformDoc({
        name: initialTemplate.name,
        description: initialTemplate.description,
        starter: "blank",
      })
  );

  const [activeTab, setActiveTab] = useState<"theme" | "hero" | "sections">("theme");
  const [showPreview, setShowPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [canvasResetKey, setCanvasResetKey] = useState(0);
  const [pendingStarterReset, setPendingStarterReset] = useState<"blank" | "blueprint" | null>(null);

  const serializeState = useMemo(
    () =>
      JSON.stringify({
        name,
        description,
        isDefault,
        theme,
        heroDefaults,
        starterSections,
        freeformDoc: initialTemplate.mode === "freeform" ? freeformDoc : null,
      }),
    [name, description, isDefault, theme, heroDefaults, starterSections, freeformDoc, initialTemplate.mode]
  );

  const savedSigRef = useRef<string>(serializeState);
  const isDirty = serializeState !== savedSigRef.current;

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const applyCanvasStarter = (starter: "blank" | "blueprint") => {
    setFreeformDoc(
      createBlankFreeformDoc({
        name,
        description,
        starter,
      })
    );
    setCanvasResetKey((k) => k + 1);
    setPendingStarterReset(null);
    toast.success(
      starter === "blank"
        ? "Reset to a clean blank canvas."
        : "Loaded Blueprint Starter layout onto the canvas."
    );
  };

  const requestCanvasStarter = (starter: "blank" | "blueprint") => {
    const hasElements = freeformDoc.sections.some((s) => s.elements.length > 0);
    if (!hasElements) {
      applyCanvasStarter(starter);
      return;
    }
    setPendingStarterReset(starter);
  };

  const handleSave = async () => {
    setIsSaving(true);
    const res = await saveHrmsTemplate(initialTemplate.id, {
      name,
      description,
      mode: initialTemplate.mode,
      is_default: initialTemplate.mode === "freeform" ? false : isDefault,
      theme,
      hero_defaults: heroDefaults,
      starter_sections: starterSections,
      freeform_doc: initialTemplate.mode === "freeform" ? freeformDoc : null,
    });
    if (res.success) {
      savedSigRef.current = serializeState;
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.message);
    }
    setIsSaving(false);
  };

  const isFreeform = initialTemplate.mode === "freeform";

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 backdrop-blur-md px-5 py-3.5 shadow-sm">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white truncate">{name || "Untitled Template"}</h1>
            {isFreeform ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                <Wand2 size={11} /> Freeform Canvas Template
              </span>
            ) : (
              <span className="rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                Live-linked to {usageCount} module{usageCount === 1 ? "" : "s"}
              </span>
            )}
            {isDirty && (
              <span className="rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                Unsaved changes
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isFreeform
              ? "Copied as the starting layout when creating a Freeform HRMS page or clicking 'Apply Freeform Template'. Existing published pages keep their own layout."
              : "Colors & Typography sync live to linked modules. Default Hero & Starter Sections apply only when creating a new page."}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="secondary" size="sm" onClick={() => setShowPreview(true)}><Eye size={15} /> Live Preview</Button>
          <Button variant="primary" size="sm" onClick={handleSave} loading={isSaving}><Save size={15} /> Save Template</Button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Template Name</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Description</span>
            <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3.5 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
          </label>
        </div>
        {!isFreeform && (
          <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="h-4 w-4 rounded text-amber-500" />
            <Star size={14} className="text-amber-500" />
            <span>Set as Default System Template (used automatically for modules without a custom template)</span>
          </label>
        )}
      </div>

      {isFreeform ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              Tip: Start from clean blank or snap ready-made Hero, 2×2 Capability Cards, Stats, and CTA sections from the left panel.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => requestCanvasStarter("blank")}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <FilePlus2 size={13} /> Reset to Clean Blank
              </button>
              <button
                type="button"
                onClick={() => requestCanvasStarter("blueprint")}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-semibold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 cursor-pointer"
              >
                <Sparkles size={13} /> Load Blueprint Starter
              </button>
            </div>
          </div>

          <FreeformCanvasWorkspace
            doc={freeformDoc}
            onChange={setFreeformDoc}
            resetKey={canvasResetKey}
            tokenCtx={tokenCtx}
            publicSettings={publicSettings}
            publicNavItems={publicNavItems}
            uploadDir="public/hrms-templates"
            previewTitle={`Preview Template: ${name}`}
            relatedModules={sampleRelated}
          />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="inline-flex flex-wrap rounded-xl bg-slate-200/75 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
            {([
              { id: "theme", label: "1. Live-Linked Theme & Colors", icon: Palette },
              { id: "hero", label: "2. Default Hero & Diagram", icon: Sparkles },
              { id: "sections", label: `3. Starter Sections (${starterSections.length})`, icon: Layers },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" onClick={() => setActiveTab(id)} className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${activeTab === id ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"}`}>
                <Icon size={14} /> <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-xs">
            {activeTab === "theme" && <ThemeControls theme={theme} onChange={setTheme} />}
            {activeTab === "hero" && <HeroConfigEditor hero={heroDefaults} moduleName={name} onChange={setHeroDefaults} />}
            {activeTab === "sections" && <HrmsSectionBuilder sections={starterSections} moduleName={name} onChange={setStarterSections} />}
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={pendingStarterReset !== null}
        onClose={() => setPendingStarterReset(null)}
        onConfirm={() => {
          if (pendingStarterReset) applyCanvasStarter(pendingStarterReset);
        }}
        title={
          pendingStarterReset === "blank"
            ? "Reset canvas to completely blank?"
            : "Replace current canvas with Blueprint Starter?"
        }
        message="This will replace all sections and elements currently on this template's canvas."
        confirmLabel={
          pendingStarterReset === "blank" ? "Reset to Blank" : "Load Starter"
        }
        variant="danger"
      />

      <HrmsLivePreviewModal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        title={`Template Preview: ${name}`}
        publicSettings={publicSettings}
        publicNavItems={publicNavItems}
        previewProps={{
          module: {
            slug: initialTemplate.slug,
            name: "Personnel Hub (Sample)",
            tagline: description || "Sample HRMS module preview",
            image_src: "/images/hrsm-modules/personnel_hub.png",
            image_ratio: "16:9",
            hero_bg: "bg-slate-100",
            outro_text: null,
            editor_mode: initialTemplate.mode,
            hero_config: heroDefaults,
            freeform_doc: isFreeform ? freeformDoc : null,
          },
          theme,
          sections: starterSections,
          relatedModules: sampleRelated,
          tokenCtx,
        }}
      />
    </div>
  );
}
