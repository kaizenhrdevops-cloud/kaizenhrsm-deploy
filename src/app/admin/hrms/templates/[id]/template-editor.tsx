// src/app/admin/hrms/templates/[id]/template-editor.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Eye, Layers, Palette, Save, Sparkles, Star } from "lucide-react";
import Button from "@/components/ui/Button";
import type { PublicSettings } from "@/lib/public-settings";
import type { PublicNavItem } from "@/data/navbar-defaults";
import type { DynamicTokenContext, FreeformDocument } from "@/data/about-us-defaults";
import {
  convertStructuredToFreeformDoc,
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
  const [isDefault, setIsDefault] = useState(initialTemplate.is_default);
  const [theme, setTheme] = useState<HrmsTemplateTheme>(initialTemplate.theme);
  const [heroDefaults, setHeroDefaults] = useState<HrmsHeroConfig>(initialTemplate.hero_defaults);
  const [starterSections, setStarterSections] = useState<HrmsStructuredSection[]>(initialTemplate.starter_sections);
  const [freeformDoc, setFreeformDoc] = useState<FreeformDocument>(
    initialTemplate.freeform_doc ||
      convertStructuredToFreeformDoc({
        name: initialTemplate.name,
        tagline: initialTemplate.description || "Custom HRMS template",
        hero_config: initialTemplate.hero_defaults,
        sections: initialTemplate.starter_sections,
      })
  );

  const [activeTab, setActiveTab] = useState<"theme" | "hero" | "sections">("theme");
  const [showPreview, setShowPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    const res = await saveHrmsTemplate(initialTemplate.id, {
      name,
      description,
      mode: initialTemplate.mode,
      is_default: isDefault,
      theme,
      hero_defaults: heroDefaults,
      starter_sections: starterSections,
      freeform_doc: initialTemplate.mode === "freeform" ? freeformDoc : null,
    });
    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.message);
    }
    setIsSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 backdrop-blur-md px-5 py-3.5 shadow-sm">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white truncate">{name || "Untitled Template"}</h1>
            <span className="rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
              Live-linked to {usageCount} module{usageCount === 1 ? "" : "s"}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Theme edits propagate live to every linked module. Starter sections apply to newly created modules.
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
        <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
          <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="h-4 w-4 rounded text-amber-500" />
          <Star size={14} className="text-amber-500" />
          <span>Set as Default System Template (used automatically for modules without a custom template)</span>
        </label>
      </div>

      {initialTemplate.mode === "freeform" ? (
        <FreeformCanvasWorkspace
          doc={freeformDoc}
          onChange={setFreeformDoc}
          tokenCtx={tokenCtx}
          publicSettings={publicSettings}
          publicNavItems={publicNavItems}
          uploadDir="public/hrms-templates"
          previewTitle={`Preview Template: ${name}`}
          relatedModules={sampleRelated}
        />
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
            freeform_doc: initialTemplate.mode === "freeform" ? freeformDoc : null,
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
