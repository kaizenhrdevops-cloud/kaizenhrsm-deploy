// src/app/admin/hrms/[slug]/hrms-editor.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  BookmarkPlus,
  ExternalLink,
  Eye,
  Layers,
  LayoutTemplate,
  Palette,
  RefreshCw,
  Save,
  Settings,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/ConfirmModal";
import BannerImageEditor from "@/components/admin/BannerImageEditor";
import { deleteStorageObjectByUrl } from "@/lib/storage-upload";
import { CARD_RATIOS } from "@/lib/image-ratios";
import { HRMS_ICON_NAMES, resolveHrmsIcon } from "@/lib/hrms-icons";
import { Field } from "../../settings/SettingsField";
import {
  ENTERPRISE_BLUEPRINT_THEME,
  convertStructuredToFreeformDoc,
  normalizeHeroConfig,
  normalizeSectionConfig,
  normalizeTemplateTheme,
  type HrmsEditorMode,
  type HrmsSectionType,
  type HrmsStructuredSection,
  type HrmsTemplateRecord,
  type HrmsTemplateTheme,
} from "@/lib/hrms-template-schema";
import {
  normalizeFreeformDocument,
  type DynamicTokenContext,
  type FreeformDocument,
} from "@/data/about-us-defaults";
import type { PublicSettings } from "@/lib/public-settings";
import type { PublicNavItem } from "@/data/navbar-defaults";
import type { RelatedModuleCard } from "@/lib/hrms-public";
import type { Database } from "@/types/supabase";
import FreeformCanvasWorkspace from "@/components/page-builder/FreeformCanvasWorkspace";
import { HeroConfigEditor, ThemeControls } from "../components/HrmsThemeAndDiagramControls";
import HrmsSectionBuilder from "../components/HrmsSectionBuilder";
import HrmsLivePreviewModal from "../components/HrmsLivePreviewModal";
import { saveHrmsModule, type HrmsModuleInput } from "../actions";
import { createTemplateFromModule } from "../templates/actions";

type HrmsModuleRow = Database["public"]["Tables"]["hrms_modules"]["Row"];
type HrmsFeatureRow = Database["public"]["Tables"]["hrms_features"]["Row"];

const HERO_BG_OPTIONS = [
  { value: "bg-white", label: "bg-white" },
  { value: "bg-slate-50", label: "bg-slate-50" },
  { value: "bg-slate-100", label: "bg-slate-100" },
  { value: "bg-blue-50", label: "bg-blue-50" },
  { value: "bg-gray-50", label: "bg-gray-50" },
  { value: "gradient-blue", label: "gradient-blue (blue fade)" },
];

function NavIconPreview({ name }: { name: string }) {
  const Icon = resolveHrmsIcon(name);
  return <Icon size={18} />;
}

export default function HrmsEditor({
  initialModule,
  initialFeatures,
  initialTemplates,
  tokenCtx,
  publicSettings,
  publicNavItems,
  previewRelated,
}: {
  initialModule: HrmsModuleRow;
  initialFeatures: HrmsFeatureRow[];
  initialTemplates: HrmsTemplateRecord[];
  tokenCtx: DynamicTokenContext;
  publicSettings: PublicSettings;
  publicNavItems: PublicNavItem[];
  previewRelated: RelatedModuleCard[];
}) {
  const router = useRouter();
  const rawMod = initialModule as unknown as Record<string, unknown>;

  const [templates, setTemplates] = useState<HrmsTemplateRecord[]>(initialTemplates);

  const defaultTemplate = useMemo(
    () => templates.find((t) => t.is_default) ?? templates[0] ?? null,
    [templates]
  );

  const [moduleData, setModuleData] = useState<HrmsModuleInput>({
    slug: initialModule.slug,
    name: initialModule.name,
    tagline: initialModule.tagline,
    image_src: initialModule.image_src,
    card_image_src: String(rawMod.card_image_src || ""),
    image_ratio: initialModule.image_ratio ?? "4:1",
    hero_bg: initialModule.hero_bg ?? "bg-white",
    nav_description: initialModule.nav_description ?? "",
    icon_name: initialModule.icon_name ?? "",
    outro_text: initialModule.outro_text || "",
    status: initialModule.status,
    editor_mode: rawMod.editor_mode === "freeform" ? "freeform" : "structured",
    template_id: typeof rawMod.template_id === "string" ? rawMod.template_id : null,
    use_custom_theme: Boolean(rawMod.use_custom_theme),
    custom_theme: rawMod.custom_theme ? normalizeTemplateTheme(rawMod.custom_theme) : null,
    hero_config: normalizeHeroConfig(rawMod.hero_config),
    freeform_doc: rawMod.freeform_doc ? normalizeFreeformDocument(rawMod.freeform_doc) : null,
  });

  const [sections, setSections] = useState<HrmsStructuredSection[]>(
    initialFeatures.map((f, idx) => {
      const rf = f as unknown as Record<string, unknown>;
      const rawType = String(rf.section_type || "feature");
      const section_type: HrmsSectionType = (
        ["feature", "capability_grid", "architecture_diagram", "stats_strip", "closing_banner", "faq", "rich_text"] as const
      ).includes(rawType as HrmsSectionType) ? (rawType as HrmsSectionType) : "feature";

      const rawLayout = String(rf.layout || "center");
      const layout: HrmsStructuredSection["layout"] = (
        ["center", "left-media", "right-media", "full-width"] as const
      ).includes(rawLayout as HrmsStructuredSection["layout"]) ? (rawLayout as HrmsStructuredSection["layout"]) : "center";

      const rawMedia = String(rf.media_type || "none");
      const media_type: HrmsStructuredSection["media_type"] = (
        ["none", "image", "video"] as const
      ).includes(rawMedia as HrmsStructuredSection["media_type"]) ? (rawMedia as HrmsStructuredSection["media_type"]) : "none";

      return {
        id: f.id || `feat-${idx}`,
        section_type,
        title: f.title,
        subtitle: typeof rf.subtitle === "string" ? rf.subtitle : "",
        description: f.description,
        layout,
        media_type,
        media_src: f.media_src,
        media_alt: f.media_alt,
        bg_color: f.bg_color || "bg-white",
        config: normalizeSectionConfig(rf.config),
        order_index: f.order_index,
      };
    })
  );

  const [activeTab, setActiveTab] = useState<"hero" | "sections" | "settings" | "custom_theme" | "canvas">(
    moduleData.editor_mode === "freeform" ? "canvas" : "sections"
  );

  const [isSaving, setIsSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showApplyStarterConfirm, setShowApplyStarterConfirm] = useState(false);
  const [showReseedFreeformConfirm, setShowReseedFreeformConfirm] = useState(false);
  const [showSaveAsTplModal, setShowSaveAsTplModal] = useState(false);
  const [newTplName, setNewTplName] = useState("");
  const [newTplDesc, setNewTplDesc] = useState("");
  const [isSavingTpl, setIsSavingTpl] = useState(false);

  const lastSavedImageRef = useRef(initialModule.image_src);
  const lastSavedCardImgRef = useRef(String(rawMod.card_image_src || ""));

  useEffect(() => {
    try { sessionStorage.setItem("hrms-last-edited", initialModule.slug); } catch { /* ignore */ }
  }, [initialModule.slug]);

  const linkedTemplate = useMemo(
    () => templates.find((t) => t.id === moduleData.template_id) ?? defaultTemplate ?? null,
    [templates, moduleData.template_id, defaultTemplate]
  );

  const effectiveTheme: HrmsTemplateTheme = useMemo(() => {
    const base = linkedTemplate?.theme ?? ENTERPRISE_BLUEPRINT_THEME;
    if (moduleData.use_custom_theme && moduleData.custom_theme) return moduleData.custom_theme;
    return base;
  }, [linkedTemplate, moduleData.use_custom_theme, moduleData.custom_theme]);

  const setField = <K extends keyof HrmsModuleInput>(key: K, value: HrmsModuleInput[K]) =>
    setModuleData((prev) => ({ ...prev, [key]: value }));

  const handleSwitchMode = (mode: HrmsEditorMode) => {
    if (mode === "freeform") {
      const nextDoc: FreeformDocument =
        moduleData.freeform_doc ||
        convertStructuredToFreeformDoc({
          name: moduleData.name,
          tagline: moduleData.tagline,
          image_src: moduleData.image_src,
          outro_text: moduleData.outro_text,
          hero_config: moduleData.hero_config,
          sections,
        });
      setModuleData((prev) => ({ ...prev, editor_mode: "freeform", freeform_doc: nextDoc }));
      setActiveTab("canvas");
    } else {
      setField("editor_mode", "structured");
      setActiveTab("sections");
    }
  };

  const handleToggleCustomTheme = (enabled: boolean) => {
    setModuleData((prev) => ({
      ...prev,
      use_custom_theme: enabled,
      custom_theme: enabled && !prev.custom_theme ? structuredClone(effectiveTheme) : prev.custom_theme,
    }));
    if (enabled) setActiveTab("custom_theme");
    else if (activeTab === "custom_theme") setActiveTab("sections");
  };

  const handleApplyStarterFromTemplate = () => {
    if (!linkedTemplate) return;
    if (linkedTemplate.starter_sections.length > 0) {
      setSections(linkedTemplate.starter_sections.map((s, idx) => ({ ...structuredClone(s), id: `tpl-sec-${Date.now().toString(36)}-${idx}` })));
    }
    if (linkedTemplate.hero_defaults) {
      setField("hero_config", {
        ...structuredClone(linkedTemplate.hero_defaults),
        diagram: linkedTemplate.hero_defaults.diagram
          ? { ...linkedTemplate.hero_defaults.diagram, hubTitle: moduleData.name.toUpperCase() }
          : undefined,
      });
    }
    setShowApplyStarterConfirm(false);
    toast.success(`Applied starter layout from "${linkedTemplate.name}".`);
  };

  const handleSave = async () => {
    setIsSaving(true);
    const result = await saveHrmsModule(initialModule.slug, moduleData, sections);
    if (result.success) {
      try { sessionStorage.setItem("hrms-last-edited", result.slug || moduleData.slug); } catch { /* ignore */ }
      toast.success("Module saved!");
      if (lastSavedImageRef.current !== moduleData.image_src) {
        void deleteStorageObjectByUrl(lastSavedImageRef.current);
        lastSavedImageRef.current = moduleData.image_src;
      }
      if (lastSavedCardImgRef.current !== moduleData.card_image_src) {
        void deleteStorageObjectByUrl(lastSavedCardImgRef.current);
        lastSavedCardImgRef.current = moduleData.card_image_src;
      }
      if (result.slug && result.slug !== initialModule.slug) router.push(`/admin/hrms/${result.slug}`);
      router.refresh();
    } else {
      toast.error(result.message || "Failed to save.");
    }
    setIsSaving(false);
  };

  const handleSaveDesignAsTemplate = async () => {
    if (!newTplName.trim()) {
      toast.error("Please enter a name for the new template.");
      return;
    }
    setIsSavingTpl(true);
    const res = await createTemplateFromModule({
      name: newTplName,
      description: newTplDesc.trim() || `Reusable template created from ${moduleData.name}`,
      mode: moduleData.editor_mode,
      theme: effectiveTheme,
      hero_defaults: moduleData.hero_config,
      starter_sections: sections,
      freeform_doc: moduleData.editor_mode === "freeform" ? moduleData.freeform_doc : null,
    });
    if (res.success && res.templateId) {
      toast.success(res.message);
      const createdRecord: HrmsTemplateRecord = {
        id: res.templateId,
        slug: newTplName.toLowerCase().replace(/\s+/g, "-"),
        name: newTplName.trim(),
        description: newTplDesc.trim(),
        mode: moduleData.editor_mode,
        is_system: false,
        is_default: false,
        theme: effectiveTheme,
        hero_defaults: moduleData.hero_config,
        starter_sections: sections,
        freeform_doc: moduleData.editor_mode === "freeform" ? moduleData.freeform_doc : null,
      };
      setTemplates((prev) => [...prev, createdRecord]);
      setField("template_id", res.templateId);
      setField("use_custom_theme", false);
      setShowSaveAsTplModal(false);
      setNewTplName("");
      setNewTplDesc("");
      router.refresh();
    } else {
      toast.error(res.message);
    }
    setIsSavingTpl(false);
  };

  return (
    <div className="space-y-5">
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 backdrop-blur-md px-5 py-3.5 shadow-sm">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white truncate">{moduleData.name || "Untitled Module"}</h1>
            <code className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded">/hrms/{moduleData.slug}</code>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select value={moduleData.status} onChange={(e) => setField("status", e.target.value)} aria-label="Publication status" className={`px-3 py-1.5 text-xs font-bold rounded-lg border cursor-pointer ${moduleData.status === "published" ? "bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300" : "bg-slate-100 border-slate-300 text-slate-700 dark:bg-slate-900 dark:border-slate-600 dark:text-slate-200"}`}>
            <option value="draft">Draft (Hidden)</option>
            <option value="published">Published (Live)</option>
          </select>
          <Button variant="secondary" size="sm" onClick={() => setShowPreview(true)}><Eye size={15} /> Preview</Button>
          {moduleData.status === "published" && (
            <a href={`/hrms/${moduleData.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"><ExternalLink size={14} /> Live</a>
          )}
          <Button variant="primary" size="sm" onClick={handleSave} loading={isSaving}><Save size={15} /> Save Changes</Button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-700">
            <button type="button" onClick={() => handleSwitchMode("structured")} className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${moduleData.editor_mode === "structured" ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"}`}>
              <LayoutTemplate size={14} /> Structured Blueprint
            </button>
            <button type="button" onClick={() => handleSwitchMode("freeform")} className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${moduleData.editor_mode === "freeform" ? "bg-white dark:bg-slate-700 text-purple-700 dark:text-purple-300 shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"}`}>
              <Wand2 size={14} /> Freeform Canvas (Special Look)
            </button>
          </div>
          <button type="button" onClick={() => { setNewTplName(`${moduleData.name} Template`); setShowSaveAsTplModal(true); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer">
            <BookmarkPlus size={14} /> Save This Look as Reusable Template
          </button>
        </div>

        {moduleData.editor_mode === "structured" && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-700/80">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Live-Linked Template:</span>
              <select value={moduleData.template_id || ""} onChange={(e) => setField("template_id", e.target.value || null)} className="px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                <option value="">System Default ({defaultTemplate?.name || "Enterprise Blueprint"})</option>
                {templates.filter((t) => t.mode === "structured").map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
              </select>
              {linkedTemplate && linkedTemplate.starter_sections.length > 0 && (
                <button type="button" onClick={() => setShowApplyStarterConfirm(true)} className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
                  <RefreshCw size={12} /> Load Starter Sections
                </button>
              )}
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input type="checkbox" checked={moduleData.use_custom_theme} onChange={(e) => handleToggleCustomTheme(e.target.checked)} className="h-4 w-4 rounded text-amber-600" />
              <Sparkles size={14} className="text-amber-500" />
              <span>Customize theme for this page only</span>
            </label>
          </div>
        )}

        {moduleData.editor_mode === "freeform" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/80 text-xs text-slate-500 dark:text-slate-400">
            <span>Your structured sections are safely preserved — switching back never loses content.</span>
            <button type="button" onClick={() => setShowReseedFreeformConfirm(true)} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
              <RefreshCw size={12} /> Re-generate Canvas from Structured Content
            </button>
          </div>
        )}
      </div>

      <div className="inline-flex flex-wrap rounded-xl bg-slate-200/75 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
        {moduleData.editor_mode === "freeform" ? (
          <>
            <button type="button" onClick={() => setActiveTab("canvas")} className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${activeTab === "canvas" ? "bg-white dark:bg-slate-700 text-purple-700 dark:text-purple-300 shadow-xs" : "text-slate-600 dark:text-slate-400"}`}><Wand2 size={14} /> Freeform Visual Canvas</button>
            <button type="button" onClick={() => setActiveTab("settings")} className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${activeTab === "settings" ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs" : "text-slate-600 dark:text-slate-400"}`}><Settings size={14} /> Page, Navbar &amp; Card Settings</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => setActiveTab("hero")} className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${activeTab === "hero" ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs" : "text-slate-600 dark:text-slate-400"}`}><Sparkles size={14} /> 1. Hero &amp; Blueprint</button>
            <button type="button" onClick={() => setActiveTab("sections")} className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${activeTab === "sections" ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs" : "text-slate-600 dark:text-slate-400"}`}><Layers size={14} /> 2. Content Sections ({sections.length})</button>
            <button type="button" onClick={() => setActiveTab("settings")} className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${activeTab === "settings" ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-xs" : "text-slate-600 dark:text-slate-400"}`}><Settings size={14} /> 3. Page, Navbar &amp; Cards</button>
            {moduleData.use_custom_theme && (
              <button type="button" onClick={() => setActiveTab("custom_theme")} className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${activeTab === "custom_theme" ? "bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs" : "text-slate-600 dark:text-slate-400"}`}><Palette size={14} /> 4. Page-Only Theme</button>
            )}
          </>
        )}
      </div>

      {moduleData.editor_mode === "freeform" && activeTab === "canvas" && moduleData.freeform_doc && (
        <FreeformCanvasWorkspace
          doc={moduleData.freeform_doc}
          onChange={(nextDoc) => setField("freeform_doc", nextDoc)}
          tokenCtx={tokenCtx}
          publicSettings={publicSettings}
          publicNavItems={publicNavItems}
          uploadDir="public/hrms-canvas"
          previewTitle={`Preview: ${moduleData.name}`}
          relatedModules={previewRelated}
        />
      )}

      {activeTab === "hero" && moduleData.editor_mode === "structured" && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-xs">
          <HeroConfigEditor hero={moduleData.hero_config} moduleName={moduleData.name} fallbackImageSrc={moduleData.image_src} onChange={(hero_config) => setField("hero_config", hero_config)} />
        </div>
      )}

      {activeTab === "sections" && moduleData.editor_mode === "structured" && (
        <HrmsSectionBuilder sections={sections} moduleName={moduleData.name} onChange={setSections} />
      )}

      {activeTab === "custom_theme" && moduleData.editor_mode === "structured" && moduleData.use_custom_theme && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-white dark:bg-slate-800 p-6 shadow-xs">
          <ThemeControls theme={moduleData.custom_theme || effectiveTheme} onChange={(next) => setField("custom_theme", next)} />
        </div>
      )}

      {activeTab === "settings" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs p-6 space-y-6">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">Page, Navbar &amp; Related Card Settings</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Display name" value={moduleData.name} onChange={(v) => setField("name", v)} />
            <Field label="Slug (URL)" value={moduleData.slug} onChange={(v) => setField("slug", v)} hint="Lowercase letters, numbers, hyphens. Renaming preserves all sections via cascade." />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Navbar description (short)" textarea rows={2} value={moduleData.nav_description} onChange={(v) => setField("nav_description", v)} placeholder="1–2 lines shown under the module name when hovering HRMS in the navbar" />
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-800 dark:text-slate-200">Navbar icon (Lucide name)</label>
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 shrink-0"><NavIconPreview name={moduleData.icon_name} /></span>
                <input type="text" value={moduleData.icon_name} onChange={(e) => setField("icon_name", e.target.value)} placeholder="e.g. Users, Calculator, Sparkles" list="hrms-icon-names" autoComplete="off" spellCheck={false} className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
              </div>
              <datalist id="hrms-icon-names">{HRMS_ICON_NAMES.map((n) => (<option key={n} value={n} />))}</datalist>
            </div>
          </div>

          <BannerImageEditor label="Hero banner image (used by Classic template & Blueprint image fallback)" value={moduleData.image_src} onChange={(url) => setField("image_src", url)} ratio={moduleData.image_ratio} onRatioChange={(r) => setField("image_ratio", r)} />

          <Field label="Classic template hero background" select value={moduleData.hero_bg} onChange={(v) => setField("hero_bg", v)} options={HERO_BG_OPTIONS} hint="Used when this module uses the Classic HRMS template." />

          <BannerImageEditor label="Related Modules Card Thumbnail (4:3)" value={moduleData.card_image_src} onChange={(url) => setField("card_image_src", url)} ratios={CARD_RATIOS} resolutionHint="Recommended: min 800×600 (4:3) for 'One System. Infinite HR Possibilities' cards." />

          <Field label="Card description & SEO meta description" textarea rows={2} value={moduleData.tagline} onChange={(v) => setField("tagline", v)} hint="Shown on Related Modules cards across other HRMS pages and used as meta description." />

          <Field label="Closing summary fallback text (optional)" textarea rows={3} value={moduleData.outro_text} onChange={(v) => setField("outro_text", v)} hint="Rendered inside the dark Enterprise Closing Banner automatically if no explicit Closing Banner section is added." />
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={() => setShowPreview(true)}><Eye size={16} /> Preview Page</Button>
        <Button variant="primary" onClick={handleSave} loading={isSaving}><Save size={16} /> Save Changes</Button>
      </div>

      <HrmsLivePreviewModal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        title={`Live Preview: ${moduleData.name}`}
        publicSettings={publicSettings}
        publicNavItems={publicNavItems}
        previewProps={{
          module: {
            slug: moduleData.slug,
            name: moduleData.name,
            tagline: moduleData.tagline,
            image_src: moduleData.image_src,
            image_ratio: moduleData.image_ratio,
            hero_bg: moduleData.hero_bg,
            outro_text: moduleData.outro_text || null,
            editor_mode: moduleData.editor_mode,
            hero_config: moduleData.hero_config,
            freeform_doc: moduleData.freeform_doc,
          },
          theme: effectiveTheme,
          sections,
          relatedModules: previewRelated,
          tokenCtx,
        }}
      />

      <ConfirmModal
        isOpen={showApplyStarterConfirm}
        onClose={() => setShowApplyStarterConfirm(false)}
        onConfirm={handleApplyStarterFromTemplate}
        title={`Load starter sections from "${linkedTemplate?.name}"?`}
        message="This will replace the current draft sections in the editor with this template's starter blueprint. Nothing changes on the live site until you click Save Changes."
        confirmLabel="Load Starter Sections"
        variant="danger"
      />

      <ConfirmModal
        isOpen={showReseedFreeformConfirm}
        onClose={() => setShowReseedFreeformConfirm(false)}
        onConfirm={() => {
          setField("freeform_doc", convertStructuredToFreeformDoc({
            name: moduleData.name,
            tagline: moduleData.tagline,
            image_src: moduleData.image_src,
            outro_text: moduleData.outro_text,
            hero_config: moduleData.hero_config,
            sections,
          }));
          setShowReseedFreeformConfirm(false);
          toast.success("Freeform canvas regenerated from structured content.");
        }}
        title="Regenerate Freeform Canvas?"
        message="This rebuilds the Freeform canvas from your current structured title, hero, and capability sections. Your structured sections stay intact."
        confirmLabel="Regenerate Canvas"
        variant="danger"
      />

      {showSaveAsTplModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs" onClick={() => !isSavingTpl && setShowSaveAsTplModal(false)}>
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Save Design as Reusable Template</h3>
              <button type="button" onClick={() => setShowSaveAsTplModal(false)} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Template Name *</span>
                <input type="text" value={newTplName} onChange={(e) => setNewTplName(e.target.value)} placeholder="e.g. Statutory Compliance Blueprint" className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Short Description</span>
                <textarea rows={2} value={newTplDesc} onChange={(e) => setNewTplDesc(e.target.value)} placeholder="When should admins pick this template?" className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />
              </label>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowSaveAsTplModal(false)} disabled={isSavingTpl}>Cancel</Button>
              <Button variant="primary" size="sm" onClick={handleSaveDesignAsTemplate} loading={isSavingTpl}>Save Template</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
