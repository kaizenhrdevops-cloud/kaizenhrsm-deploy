// src/app/admin/hrms/[slug]/hrms-editor.tsx
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  BookmarkPlus,
  Check,
  Columns2,
  ExternalLink,
  Eye,
  LayoutTemplate,
  Loader2,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
  Wand2,
  X,
} from "lucide-react";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/ConfirmModal";
import BannerImageEditor from "@/components/admin/BannerImageEditor";
import { deleteStorageObjectByUrl } from "@/lib/storage-upload";
import {
  ENTERPRISE_BLUEPRINT_THEME,
  convertLegacyFeaturesToBlueprint,
  convertStructuredToFreeformDoc,
  createBlankFreeformDoc,
  isLegacyModuleLayout,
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
import { HrmsTemplateContent } from "@/components/layout/HrmsTemplateRenderer";
import { SettingsProvider } from "@/components/layout/SettingsProvider";
import { NavProvider } from "@/components/layout/NavProvider";
import FreeformCanvasWorkspace from "@/components/page-builder/FreeformCanvasWorkspace";
import StepIndicator from "../../editor/components/step-indicator";
import { Field } from "../../settings/SettingsField";
import {
  HeroConfigEditor,
  ThemeControls,
} from "../components/HrmsThemeAndDiagramControls";
import HrmsLivePreviewModal from "../components/HrmsLivePreviewModal";
import HrmsBlueprintStepIdentity from "../components/HrmsBlueprintStepIdentity";
import HrmsBlueprintStepCapabilities from "../components/HrmsBlueprintStepCapabilities";
import HrmsBlueprintStepReview from "../components/HrmsBlueprintStepReview";
import {
  autoSaveHrmsModuleDraft,
  discardHrmsModuleDraft,
  publishHrmsModule,
  saveHrmsModule,
  type HrmsDraftSnapshot,
  type HrmsFeatureInput,
  type HrmsModuleInput,
} from "../actions";
import { createTemplateFromModule } from "../templates/actions";

type HrmsModuleRow = Database["public"]["Tables"]["hrms_modules"]["Row"];
type HrmsFeatureRow = Database["public"]["Tables"]["hrms_features"]["Row"];

const HERO_BG_OPTIONS = [
  { value: "bg-white", label: "White" },
  { value: "bg-slate-50", label: "Soft Slate" },
  { value: "bg-slate-100", label: "Light Gray" },
  { value: "bg-blue-50", label: "Soft Blue" },
  { value: "gradient-blue", label: "Blue Gradient" },
];

const WIZARD_STEPS = [
  "Details & SEO",
  "Hero & Visual",
  "Capabilities",
  "Closing & Publish",
];

function mapFeatureRowsToSections(
  rows: HrmsFeatureRow[] | HrmsFeatureInput[]
): HrmsStructuredSection[] {
  return rows.map((f, idx) => {
    const rf = f as unknown as Record<string, unknown>;
    const rawType = String(rf.section_type || "feature");
    const section_type: HrmsSectionType = (
      [
        "feature",
        "capability_grid",
        "architecture_diagram",
        "stats_strip",
        "closing_banner",
        "faq",
        "rich_text",
      ] as const
    ).includes(rawType as HrmsSectionType)
      ? (rawType as HrmsSectionType)
      : "feature";

    const rawLayout = String(rf.layout || "center");
    const layout: HrmsStructuredSection["layout"] = (
      ["center", "left-media", "right-media", "full-width"] as const
    ).includes(rawLayout as HrmsStructuredSection["layout"])
      ? (rawLayout as HrmsStructuredSection["layout"])
      : "center";

    const rawMedia = String(rf.media_type || "none");
    const media_type: HrmsStructuredSection["media_type"] = (
      ["none", "image", "video"] as const
    ).includes(rawMedia as HrmsStructuredSection["media_type"])
      ? (rawMedia as HrmsStructuredSection["media_type"])
      : "none";

    return {
      id: typeof rf.id === "string" && rf.id ? rf.id : `feat-${idx}`,
      section_type,
      title: String(rf.title || ""),
      subtitle: typeof rf.subtitle === "string" ? rf.subtitle : "",
      description: String(rf.description || ""),
      layout,
      media_type,
      media_src: String(rf.media_src || ""),
      media_alt: String(rf.media_alt || ""),
      bg_color: String(rf.bg_color || "bg-white"),
      config: normalizeSectionConfig(rf.config),
      order_index: typeof rf.order_index === "number" ? rf.order_index : idx,
    };
  });
}

function buildLiveModuleInput(initialModule: HrmsModuleRow): HrmsModuleInput {
  const rawMod = initialModule as unknown as Record<string, unknown>;
  return {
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
    template_id:
      typeof rawMod.template_id === "string" ? rawMod.template_id : null,
    use_custom_theme: Boolean(rawMod.use_custom_theme),
    custom_theme: rawMod.custom_theme
      ? normalizeTemplateTheme(rawMod.custom_theme)
      : null,
    hero_config: normalizeHeroConfig(rawMod.hero_config, initialModule.name),
    freeform_doc: rawMod.freeform_doc
      ? normalizeFreeformDocument(rawMod.freeform_doc)
      : null,
  };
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
  const stagedSnapshot =
    rawMod.has_unpublished_changes &&
    rawMod.draft_snapshot &&
    typeof rawMod.draft_snapshot === "object"
      ? (rawMod.draft_snapshot as HrmsDraftSnapshot)
      : null;

  const liveModuleInput = useMemo(
    () => buildLiveModuleInput(initialModule),
    [initialModule]
  );
  const liveSections = useMemo(
    () => mapFeatureRowsToSections(initialFeatures),
    [initialFeatures]
  );

  const [templates, setTemplates] =
    useState<HrmsTemplateRecord[]>(initialTemplates);
  const defaultTemplate = useMemo(
    () => templates.find((t) => t.is_default) ?? templates[0] ?? null,
    [templates]
  );

  const [moduleData, setModuleData] = useState<HrmsModuleInput>(() =>
    stagedSnapshot?.moduleData
      ? {
          ...liveModuleInput,
          ...stagedSnapshot.moduleData,
          hero_config: normalizeHeroConfig(
            stagedSnapshot.moduleData.hero_config,
            stagedSnapshot.moduleData.name
          ),
        }
      : liveModuleInput
  );

  const [sections, setSections] = useState<HrmsStructuredSection[]>(() =>
    stagedSnapshot?.features
      ? mapFeatureRowsToSections(stagedSnapshot.features)
      : liveSections
  );

  const [hasStagedDraft, setHasStagedDraft] = useState(Boolean(stagedSnapshot));
  const [recoverableLocalDraft, setRecoverableLocalDraft] =
    useState<HrmsDraftSnapshot | null>(null);
  const [currentStep, setCurrentStep] = useState<number>(
    initialModule.tagline?.trim() ? 2 : 1
  );
  const [freeformTab, setFreeformTab] = useState<"details" | "canvas">(
    "canvas"
  );
  const [slugLocked, setSlugLocked] = useState(true);

  const [showSplitPreview, setShowSplitPreview] = useState(false);
  const [showFullPreview, setShowFullPreview] = useState(false);
  const [showAdvancedDrawer, setShowAdvancedDrawer] = useState(false);
  const [advancedSubTab, setAdvancedSubTab] = useState<
    "template" | "theme" | "mode"
  >("template");

  const [autoSaveStatus, setAutoSaveStatus] = useState<
    "idle" | "dirty" | "saving" | "saved"
  >(stagedSnapshot ? "saved" : "idle");
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDiscardingDraft, setIsDiscardingDraft] = useState(false);

  const [showApplyStarterConfirm, setShowApplyStarterConfirm] = useState(false);
  const [freeformResetKey, setFreeformResetKey] = useState(0);
  const [showReseedFreeformConfirm, setShowReseedFreeformConfirm] =
    useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);
  const [showSaveAsTplModal, setShowSaveAsTplModal] = useState(false);
  const [newTplName, setNewTplName] = useState("");
  const [newTplDesc, setNewTplDesc] = useState("");
  const [isSavingTpl, setIsSavingTpl] = useState(false);

  const lastSavedImageRef = useRef(initialModule.image_src);
  const lastSavedCardImgRef = useRef(String(rawMod.card_image_src || ""));
  const isFirstRenderRef = useRef(true);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isAutoSavingRef = useRef(false);
  const isDirtyRef = useRef(false);

  const moduleDataRef = useRef(moduleData);
  const sectionsRef = useRef(sections);
  moduleDataRef.current = moduleData;
  sectionsRef.current = sections;

  useEffect(() => {
    try {
      sessionStorage.setItem("hrms-last-edited", initialModule.slug);
    } catch {
      // ignore
    }
  }, [initialModule.slug]);

  // Offer browser backup recovery if newer than DB updated_at and no server draft
  useEffect(() => {
    if (stagedSnapshot) return;
    try {
      const raw = localStorage.getItem(`hrms-draft-${initialModule.slug}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as HrmsDraftSnapshot;
      if (!parsed?.moduleData || !parsed?.savedAt) return;
      const savedMs = Date.parse(parsed.savedAt);
      const dbUpdatedMs = initialModule.updated_at
        ? Date.parse(initialModule.updated_at)
        : 0;
      if (!Number.isNaN(savedMs) && savedMs > dbUpdatedMs + 3000) {
        setRecoverableLocalDraft(parsed);
      }
    } catch {
      // ignore
    }
  }, [initialModule.slug, initialModule.updated_at, stagedSnapshot]);

  // Warn user if closing/leaving while edits haven't flushed yet
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirtyRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  const performAutoSave = useCallback(async () => {
    if (isAutoSavingRef.current) return;
    isAutoSavingRef.current = true;
    setAutoSaveStatus("saving");
    try {
      const currentMod = moduleDataRef.current;
      const currentSecs = sectionsRef.current;
      try {
        localStorage.setItem(
          `hrms-draft-${initialModule.slug}`,
          JSON.stringify({
            moduleData: currentMod,
            features: currentSecs,
            savedAt: new Date().toISOString(),
          })
        );
      } catch {
        // ignore storage quota
      }

      const res = await autoSaveHrmsModuleDraft(
        initialModule.slug,
        currentMod,
        currentSecs
      );
      if (res.success) {
        isDirtyRef.current = false;
        setAutoSaveStatus("saved");
        if (
          res.stagedOnServer &&
          initialModule.status === "published"
        ) {
          setHasStagedDraft(true);
        }
      } else {
        setAutoSaveStatus("dirty");
      }
    } catch {
      setAutoSaveStatus("dirty");
    } finally {
      isAutoSavingRef.current = false;
    }
  }, [initialModule.slug, initialModule.status]);

  // 2.5-second debounced autosave on content edits
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    isDirtyRef.current = true;
    setAutoSaveStatus("dirty");
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      void performAutoSave();
    }, 2500);
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [moduleData, sections, performAutoSave]);

  const linkedTemplate = useMemo(
    () =>
      templates.find((t) => t.id === moduleData.template_id) ??
      defaultTemplate ??
      null,
    [templates, moduleData.template_id, defaultTemplate]
  );

  const effectiveTheme: HrmsTemplateTheme = useMemo(() => {
    const base = linkedTemplate?.theme ?? ENTERPRISE_BLUEPRINT_THEME;
    if (moduleData.use_custom_theme && moduleData.custom_theme) {
      return moduleData.custom_theme;
    }
    return base;
  }, [linkedTemplate, moduleData.use_custom_theme, moduleData.custom_theme]);

  const setField = <K extends keyof HrmsModuleInput>(
    key: K,
    value: HrmsModuleInput[K]
  ) => setModuleData((prev) => ({ ...prev, [key]: value }));

  const showLegacyUpgradeBanner =
    moduleData.editor_mode === "structured" &&
    isLegacyModuleLayout(moduleData.hero_config, sections);

  const handleConvertLegacyToBlueprint = () => {
    const converted = convertLegacyFeaturesToBlueprint({
      name: moduleData.name,
      tagline: moduleData.tagline,
      outro_text: moduleData.outro_text,
      hero_config: moduleData.hero_config,
      sections,
    });
    setModuleData((prev) => ({ ...prev, hero_config: converted.hero_config }));
    setSections(converted.sections);
    toast.success(
      "Converted legacy feature blocks into Hero + 2×2 Capability Cards! Preview and click Publish when ready."
    );
  };

  const handleClosingBannerChange = (next: {
    eyebrow: string;
    description: string;
    pills: string[];
    ctaLabel: string;
    ctaHref: string;
  }) => {
    setField("outro_text", next.description);
    setSections((prev) => {
      const idx = prev.findIndex((s) => s.section_type === "closing_banner");
      const updatedSec: HrmsStructuredSection = {
        ...(idx !== -1
          ? prev[idx]
          : {
              id: `sec-closing-${Date.now().toString(36)}`,
              section_type: "closing_banner",
              subtitle: "",
              layout: "center",
              media_type: "none",
              media_src: "",
              media_alt: "",
              bg_color: "bg-white",
            }),
        title: next.eyebrow,
        description: next.description,
        config: {
          ...(idx !== -1 ? prev[idx].config : {}),
          eyebrow: next.eyebrow,
          pills: next.pills,
          ctaLabel: next.ctaLabel,
          ctaHref: next.ctaHref,
        },
      };
      if (idx !== -1) {
        return prev.map((s, i) => (i === idx ? updatedSec : s));
      }
      return [...prev, updatedSec];
    });
  };

  const handleSwitchMode = (mode: HrmsEditorMode) => {
    if (mode === "freeform") {
      const hasStructuredContent = sections.length > 0 || Boolean(moduleData.tagline?.trim());
      const nextDoc: FreeformDocument =
        moduleData.freeform_doc ||
        (hasStructuredContent
          ? convertStructuredToFreeformDoc({
              name: moduleData.name,
              tagline: moduleData.tagline,
              image_src: moduleData.image_src,
              outro_text: moduleData.outro_text,
              hero_config: moduleData.hero_config,
              sections,
            })
          : createBlankFreeformDoc({ name: moduleData.name, starter: "blank" }));
      setModuleData((prev) => ({
        ...prev,
        editor_mode: "freeform",
        freeform_doc: nextDoc,
      }));
      setFreeformResetKey((k) => k + 1);
      setFreeformTab("canvas");
    } else {
      setField("editor_mode", "structured");
    }
  };

  const handleToggleCustomTheme = (enabled: boolean) => {
    setModuleData((prev) => ({
      ...prev,
      use_custom_theme: enabled,
      custom_theme:
        enabled && !prev.custom_theme
          ? structuredClone(effectiveTheme)
          : prev.custom_theme,
    }));
    if (enabled) setAdvancedSubTab("theme");
  };

  const handleApplyStarterFromTemplate = () => {
    if (!linkedTemplate) return;
    if (linkedTemplate.starter_sections.length > 0) {
      setSections(
        linkedTemplate.starter_sections.map((s, idx) => ({
          ...structuredClone(s),
          id: `tpl-sec-${Date.now().toString(36)}-${idx}`,
        }))
      );
    }
    if (linkedTemplate.hero_defaults) {
      setField("hero_config", {
        ...structuredClone(linkedTemplate.hero_defaults),
        diagram: linkedTemplate.hero_defaults.diagram
          ? {
              ...linkedTemplate.hero_defaults.diagram,
              hubTitle: moduleData.name,
            }
          : undefined,
      });
    }
    setShowApplyStarterConfirm(false);
    toast.success(`Loaded starter layout from "${linkedTemplate.name}".`);
  };

  const cleanupReplacedStorageImages = () => {
    if (lastSavedImageRef.current !== moduleData.image_src) {
      void deleteStorageObjectByUrl(lastSavedImageRef.current);
      lastSavedImageRef.current = moduleData.image_src;
    }
    if (lastSavedCardImgRef.current !== moduleData.card_image_src) {
      void deleteStorageObjectByUrl(lastSavedCardImgRef.current);
      lastSavedCardImgRef.current = moduleData.card_image_src;
    }
  };

  const clearLocalDraftBackup = (slug: string) => {
    try {
      localStorage.removeItem(`hrms-draft-${slug}`);
    } catch {
      // ignore
    }
  };

  const handleSaveDraft = async () => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    setIsSavingDraft(true);

    if (initialModule.status === "published") {
      // Stage draft safely without affecting live page (fallback to full save only if user explicitly publishes)
      const res = await autoSaveHrmsModuleDraft(
        initialModule.slug,
        moduleData,
        sections
      );
      if (res.success) {
        isDirtyRef.current = false;
        setAutoSaveStatus("saved");
        if (res.stagedOnServer) {
          setHasStagedDraft(true);
          toast.success(
            "Draft saved safely! Your live page remains unchanged until you click Publish Updates."
          );
        } else {
          toast.success(
            "Saved locally in browser. Click Publish Updates to push live (or run draft_snapshot migration for server draft staging)."
          );
        }
      } else {
        toast.error(res.message || "Failed to save draft.");
      }
      setIsSavingDraft(false);
      return;
    }

    const result = await saveHrmsModule(
      initialModule.slug,
      { ...moduleData, status: "draft" },
      sections,
      { auditAction: "hrms_module.update" }
    );
    if (result.success) {
      isDirtyRef.current = false;
      setAutoSaveStatus("saved");
      setField("status", "draft");
      clearLocalDraftBackup(initialModule.slug);
      cleanupReplacedStorageImages();
      toast.success("Draft saved!");
      if (result.slug && result.slug !== initialModule.slug) {
        router.push(`/admin/hrms/${result.slug}`);
      }
      router.refresh();
    } else {
      toast.error(result.message || "Failed to save draft.");
    }
    setIsSavingDraft(false);
  };

  const handlePublish = async () => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    setIsPublishing(true);
    const result = await publishHrmsModule(
      initialModule.slug,
      moduleData,
      sections
    );
    if (result.success) {
      isDirtyRef.current = false;
      setAutoSaveStatus("saved");
      setHasStagedDraft(false);
      setField("status", "published");
      clearLocalDraftBackup(initialModule.slug);
      cleanupReplacedStorageImages();
      try {
        sessionStorage.setItem(
          "hrms-last-edited",
          result.slug || moduleData.slug
        );
      } catch {
        // ignore
      }
      toast.success(
        initialModule.status === "published"
          ? "Published updates are now live!"
          : "Module published! Now live in navbar and /hrms."
      );
      if (result.slug && result.slug !== initialModule.slug) {
        router.push(`/admin/hrms/${result.slug}`);
      }
      router.refresh();
    } else {
      toast.error(result.message || "Failed to publish.");
    }
    setIsPublishing(false);
  };

  const handleUnpublishToDraft = async () => {
    setIsSavingDraft(true);
    const result = await saveHrmsModule(
      initialModule.slug,
      { ...moduleData, status: "draft" },
      sections,
      { auditAction: "hrms_module.update" }
    );
    if (result.success) {
      isDirtyRef.current = false;
      setHasStagedDraft(false);
      setField("status", "draft");
      setShowAdvancedDrawer(false);
      toast.success("Module reverted to Draft (hidden from public site).");
      router.refresh();
    } else {
      toast.error(result.message || "Failed to unpublish.");
    }
    setIsSavingDraft(false);
  };

  const handleDiscardStagedDraft = async () => {
    setIsDiscardingDraft(true);
    const res = await discardHrmsModuleDraft(initialModule.slug);
    if (res.success) {
      setModuleData(liveModuleInput);
      setSections(liveSections);
      setHasStagedDraft(false);
      isDirtyRef.current = false;
      setAutoSaveStatus("idle");
      clearLocalDraftBackup(initialModule.slug);
      toast.success("Reverted to live published content.");
      router.refresh();
    } else {
      toast.error(res.message);
    }
    setIsDiscardingDraft(false);
    setShowDiscardConfirm(false);
  };

  const handleSaveDesignAsTemplate = async () => {
    if (!newTplName.trim()) {
      toast.error("Please enter a name for the new template.");
      return;
    }
    setIsSavingTpl(true);
    const res = await createTemplateFromModule({
      name: newTplName,
      description:
        newTplDesc.trim() ||
        `Reusable template created from ${moduleData.name}`,
      mode: moduleData.editor_mode,
      theme: effectiveTheme,
      hero_defaults: moduleData.hero_config,
      starter_sections: sections,
      freeform_doc:
        moduleData.editor_mode === "freeform" ? moduleData.freeform_doc : null,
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
        freeform_doc:
          moduleData.editor_mode === "freeform"
            ? moduleData.freeform_doc
            : null,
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

  const previewProps = {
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
  };

  const isPublished = moduleData.status === "published";

  return (
    <div className="space-y-5">
      {/* Sticky Top Action Bar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 backdrop-blur-md px-5 py-3.5 shadow-sm">
        <div className="min-w-0 flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white truncate">
            {moduleData.name || "Untitled Module"}
          </h1>
          <code className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded font-mono">
            /hrms/{moduleData.slug}
          </code>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              isPublished
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
            }`}
          >
            {isPublished ? "Published (Live)" : "Draft (Hidden)"}
          </span>
          {hasStagedDraft && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Unpublished Draft Changes
            </span>
          )}
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            {autoSaveStatus === "saving" && (
              <>
                <Loader2 size={13} className="animate-spin text-blue-500" />
                Autosaving...
              </>
            )}
            {autoSaveStatus === "saved" && (
              <>
                <Check size={13} className="text-emerald-500" />
                Draft saved
              </>
            )}
            {autoSaveStatus === "dirty" && "Unsaved edits..."}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSplitPreview((v) => !v)}
            title="Toggle side-by-side preview on wide screens"
            className={`hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              showSplitPreview
                ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
            }`}
          >
            <Columns2 size={14} /> Split Preview
          </button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowFullPreview(true)}
          >
            <Eye size={14} /> Preview
          </Button>

          <button
            type="button"
            onClick={() => setShowAdvancedDrawer(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <SlidersHorizontal size={14} /> Advanced
          </button>

          {isPublished && (
            <a
              href={`/hrms/${moduleData.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <ExternalLink size={13} /> Live
            </a>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={handleSaveDraft}
            loading={isSavingDraft}
          >
            <Save size={14} /> Save Draft
          </Button>

          <button
            type="button"
            onClick={handlePublish}
            disabled={isPublishing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isPublishing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <UploadCloud size={14} />
            )}
            {isPublished ? "Publish Updates" : "Publish Page"}
          </button>
        </div>
      </div>

      {/* Browser Backup Recovery Banner */}
      {recoverableLocalDraft && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-indigo-950 dark:text-indigo-200">
          <span>
            Unsaved browser draft found from{" "}
            <strong>
              {new Date(recoverableLocalDraft.savedAt).toLocaleString()}
            </strong>
            . Restore it?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setModuleData({
                  ...liveModuleInput,
                  ...recoverableLocalDraft.moduleData,
                  hero_config: normalizeHeroConfig(
                    recoverableLocalDraft.moduleData.hero_config,
                    recoverableLocalDraft.moduleData.name
                  ),
                });
                setSections(
                  mapFeatureRowsToSections(recoverableLocalDraft.features || [])
                );
                setRecoverableLocalDraft(null);
                toast.success("Restored browser draft.");
              }}
              className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 cursor-pointer"
            >
              Restore Draft
            </button>
            <button
              type="button"
              onClick={() => {
                clearLocalDraftBackup(initialModule.slug);
                setRecoverableLocalDraft(null);
              }}
              className="px-3 py-1 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-50 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Staged Draft Recovery / Discard Notice */}
      {hasStagedDraft && isPublished && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-900 dark:text-blue-200">
          <span>
            You are editing a <strong>staged draft</strong>. Your live public page at{" "}
            <code className="font-mono">/hrms/{initialModule.slug}</code> is untouched until you click{" "}
            <strong>Publish Updates</strong>.
          </span>
          <button
            type="button"
            onClick={() => setShowDiscardConfirm(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 font-semibold hover:bg-blue-50 cursor-pointer"
          >
            <RotateCcw size={12} /> Discard Draft &amp; Revert to Live
          </button>
        </div>
      )}

      {/* 1-Click Legacy Feature -> Personnel Hub Blueprint Converter */}
      {showLegacyUpgradeBanner && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/30 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
              <Sparkles size={15} className="text-amber-600" />
              Upgrade Legacy Sections to Enterprise Blueprint Layout
            </p>
            <p className="text-xs text-amber-900/80 dark:text-amber-300/80">
              Automatically converts your existing text blocks into the Personnel Hub layout (Hero Introduction, 2×2 Capability Cards, and Closing Banner) while keeping all your copy.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={handleConvertLegacyToBlueprint}
          >
            <Sparkles size={14} /> Convert to Blueprint Cards
          </Button>
        </div>
      )}

      {/* Main Editor + Optional Split Preview */}
      <div
        className={
          showSplitPreview
            ? "grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
            : ""
        }
      >
        <div className={showSplitPreview ? "xl:col-span-7" : ""}>
          {moduleData.editor_mode === "freeform" ? (
            /* Streamlined Freeform Mode */
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl bg-slate-200/75 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setFreeformTab("canvas")}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                      freeformTab === "canvas"
                        ? "bg-white dark:bg-slate-700 text-purple-700 dark:text-purple-300 shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <Wand2 size={14} /> Freeform Visual Canvas
                  </button>
                  <button
                    type="button"
                    onClick={() => setFreeformTab("details")}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                      freeformTab === "details"
                        ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    Page Details, Menu &amp; SEO
                  </button>
                </div>

                {freeformTab === "canvas" &&
                  templates.some((t) => t.mode === "freeform" && t.freeform_doc) && (
                    <select
                      value=""
                      onChange={(e) => {
                        const chosen = templates.find((t) => t.id === e.target.value);
                        if (!chosen?.freeform_doc) return;
                        setModuleData((prev) => ({
                          ...prev,
                          template_id: chosen.id,
                          freeform_doc: structuredClone(chosen.freeform_doc!),
                        }));
                        setFreeformResetKey((k) => k + 1);
                        toast.success(`Loaded "${chosen.name}" canvas layout.`);
                      }}
                      aria-label="Load Freeform Template"
                      className="px-3 py-1.5 text-xs font-semibold border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                    >
                      <option value="">Apply Freeform Template...</option>
                      {templates
                        .filter((t) => t.mode === "freeform" && t.freeform_doc)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            Load: {t.name}
                          </option>
                        ))}
                    </select>
                  )}
              </div>

              {freeformTab === "canvas" && moduleData.freeform_doc && (
                <FreeformCanvasWorkspace
                  doc={moduleData.freeform_doc}
                  onChange={(nextDoc) => setField("freeform_doc", nextDoc)}
                  resetKey={freeformResetKey}
                  tokenCtx={tokenCtx}
                  publicSettings={publicSettings}
                  publicNavItems={publicNavItems}
                  uploadDir="public/hrms-canvas"
                  previewTitle={`Preview: ${moduleData.name}`}
                  relatedModules={previewRelated}
                />
              )}

              {freeformTab === "details" && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 shadow-xs">
                  <HrmsBlueprintStepIdentity
                    moduleData={moduleData}
                    setField={setField}
                    slugLocked={slugLocked}
                    onToggleSlugSync={() => setSlugLocked((v) => !v)}
                  />
                </div>
              )}
            </div>
          ) : (
            /* Guided 4-Step Enterprise Blueprint Wizard */
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden flex flex-col">
              <div className="p-6 border-b border-slate-200 dark:border-slate-700">
                <StepIndicator
                  title={`Blueprint Editor · ${moduleData.name || "Untitled Module"}`}
                  steps={WIZARD_STEPS}
                  currentStep={currentStep}
                  setStep={setCurrentStep}
                  totalSteps={WIZARD_STEPS.length}
                  maxReachableStep={WIZARD_STEPS.length}
                />
              </div>

              <div className="p-6 flex-grow">
                {currentStep === 1 && (
                  <HrmsBlueprintStepIdentity
                    moduleData={moduleData}
                    setField={setField}
                    slugLocked={slugLocked}
                    onToggleSlugSync={() => setSlugLocked((v) => !v)}
                  />
                )}

                {currentStep === 2 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        Step 2: Hero Introduction &amp; Right-Side Visual
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Configure the page introduction on the left and the interactive diagram or visual card on the right.
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5">
                      <HeroConfigEditor
                        hero={moduleData.hero_config}
                        moduleName={moduleData.name}
                        fallbackImageSrc={moduleData.image_src}
                        onChange={(hero_config) =>
                          setField("hero_config", hero_config)
                        }
                      />
                    </div>

                    {effectiveTheme.heroStyle === "classic-centered" && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-5 space-y-4">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                          Classic Template Top Banner
                        </h4>
                        <BannerImageEditor
                          label="Classic Centered Banner Image"
                          value={moduleData.image_src}
                          onChange={(url) => setField("image_src", url)}
                          ratio={moduleData.image_ratio}
                          onRatioChange={(r) => setField("image_ratio", r)}
                        />
                        <Field
                          label="Classic Hero Background Style"
                          select
                          value={moduleData.hero_bg}
                          onChange={(v) => setField("hero_bg", v)}
                          options={HERO_BG_OPTIONS}
                        />
                      </div>
                    )}
                  </div>
                )}

                {currentStep === 3 && (
                  <HrmsBlueprintStepCapabilities
                    sections={sections}
                    moduleName={moduleData.name}
                    onChange={setSections}
                  />
                )}

                {currentStep === 4 && (
                  <HrmsBlueprintStepReview
                    moduleData={moduleData}
                    sections={sections}
                    theme={effectiveTheme}
                    tokenCtx={tokenCtx}
                    publicSettings={publicSettings}
                    publicNavItems={publicNavItems}
                    previewRelated={previewRelated}
                    onChangeClosingBanner={handleClosingBannerChange}
                    onEditStep={setCurrentStep}
                  />
                )}
              </div>

              {/* Bottom Step Navigation Footer */}
              <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
                  disabled={currentStep === 1}
                >
                  Back
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleSaveDraft}
                    loading={isSavingDraft}
                  >
                    <Save size={14} /> Save Draft
                  </Button>

                  {currentStep < WIZARD_STEPS.length ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        setCurrentStep((s) =>
                          Math.min(WIZARD_STEPS.length, s + 1)
                        )
                      }
                    >
                      Next: {WIZARD_STEPS[currentStep]}
                    </Button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePublish}
                      disabled={isPublishing}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {isPublishing ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <UploadCloud size={14} />
                      )}
                      {isPublished ? "Publish Updates" : "Publish Page Now"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Optional Desktop Side-by-Side Live Preview Pane */}
        {showSplitPreview && (
          <div className="hidden xl:block xl:col-span-5 sticky top-20">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Eye size={13} className="text-blue-500" /> Live Split Preview
                </span>
                <button
                  type="button"
                  onClick={() => setShowSplitPreview(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="max-h-[calc(100vh-140px)] overflow-y-auto bg-white">
                <SettingsProvider value={publicSettings}>
                  <NavProvider value={publicNavItems}>
                    <HrmsTemplateContent
                      {...previewProps}
                      forcedBreakpoint="desktop"
                      isPreview
                    />
                  </NavProvider>
                </SettingsProvider>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Advanced Options Drawer (Template, Theme Override, Freeform Mode, Unpublish) */}
      {showAdvancedDrawer && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setShowAdvancedDrawer(false)}
        >
          <div
            className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Advanced Design &amp; Layout Options
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Switch templates, customize page colors, switch to Freeform canvas, or unpublish.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdvancedDrawer(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="px-6 pt-3 border-b border-slate-100 dark:border-slate-800 flex gap-2">
              {(
                [
                  { id: "template", label: "Template & Actions", icon: LayoutTemplate },
                  { id: "theme", label: "Page Theme Override", icon: Palette },
                  { id: "mode", label: "Builder Mode", icon: Wand2 },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAdvancedSubTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                    advancedSubTab === id
                      ? "border-blue-600 text-blue-600 dark:text-blue-400"
                      : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-white"
                  }`}
                >
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {advancedSubTab === "template" && (
                <div className="space-y-5">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Linked Page Template
                    </span>
                    <select
                      value={moduleData.template_id || ""}
                      onChange={(e) =>
                        setField("template_id", e.target.value || null)
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="">
                        System Default ({defaultTemplate?.name || "Enterprise Blueprint"})
                      </option>
                      {templates
                        .filter((t) => t.mode === "structured")
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                    </select>
                    <p className="text-xs text-slate-500">
                      Structured templates automatically inherit colors and typography unless overridden.
                    </p>
                  </label>

                  <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {linkedTemplate && linkedTemplate.starter_sections.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowApplyStarterConfirm(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <RefreshCw size={13} /> Reset to Template Starter Content
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setNewTplName(`${moduleData.name} Template`);
                        setShowSaveAsTplModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 cursor-pointer"
                    >
                      <BookmarkPlus size={13} /> Save This Look as Reusable Template
                    </button>
                  </div>

                  {isPublished && (
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                      <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                        Visibility Control
                      </p>
                      <button
                        type="button"
                        onClick={handleUnpublishToDraft}
                        disabled={isSavingDraft}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:bg-red-100 cursor-pointer"
                      >
                        Unpublish Module (Move Back to Draft)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {advancedSubTab === "theme" && (
                <div className="space-y-4">
                  <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 cursor-pointer">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        Override Theme Colors for This Page Only
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Keep unchecked to stay synchronized with your shared Enterprise Blueprint template.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={moduleData.use_custom_theme}
                      onChange={(e) => handleToggleCustomTheme(e.target.checked)}
                      className="h-4 w-4 rounded text-amber-600"
                    />
                  </label>

                  {moduleData.use_custom_theme && (
                    <ThemeControls
                      theme={moduleData.custom_theme || effectiveTheme}
                      onChange={(next) => setField("custom_theme", next)}
                    />
                  )}
                </div>
              )}

              {advancedSubTab === "mode" && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <strong>Structured Blueprint</strong> keeps every HRMS module consistent with your brand system. Use{" "}
                    <strong>Freeform Canvas</strong> only when a page requires a completely bespoke drag-and-drop layout.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleSwitchMode("structured")}
                      className={`p-4 rounded-xl border text-left cursor-pointer ${
                        moduleData.editor_mode === "structured"
                          ? "border-blue-600 ring-2 ring-blue-500/25 bg-blue-50/50 dark:bg-blue-950/30"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <LayoutTemplate size={15} className="text-blue-600" />
                        Structured Blueprint
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Guided 4-step editor matching the Personnel Hub design.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSwitchMode("freeform")}
                      className={`p-4 rounded-xl border text-left cursor-pointer ${
                        moduleData.editor_mode === "freeform"
                          ? "border-purple-600 ring-2 ring-purple-500/25 bg-purple-50/50 dark:bg-purple-950/30"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Wand2 size={15} className="text-purple-600" />
                        Freeform Canvas
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Absolute desktop &amp; mobile drag-and-drop canvas.
                      </p>
                    </button>
                  </div>

                  {moduleData.editor_mode === "freeform" && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setShowReseedFreeformConfirm(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <RefreshCw size={12} /> Re-generate Canvas from Structured Content
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setField(
                            "freeform_doc",
                            createBlankFreeformDoc({
                              name: moduleData.name,
                              starter: "blank",
                            })
                          );
                          setFreeformResetKey((k) => k + 1);
                          toast.success("Reset to a clean blank canvas.");
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <RotateCcw size={12} /> Reset to Blank Canvas
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <HrmsLivePreviewModal
        isOpen={showFullPreview}
        onClose={() => setShowFullPreview(false)}
        title={`Live Preview: ${moduleData.name}`}
        publicSettings={publicSettings}
        publicNavItems={publicNavItems}
        previewProps={previewProps}
      />

      <ConfirmModal
        isOpen={showApplyStarterConfirm}
        onClose={() => setShowApplyStarterConfirm(false)}
        onConfirm={handleApplyStarterFromTemplate}
        title={`Reset sections from "${linkedTemplate?.name}"?`}
        message="This replaces your current draft sections with this template's starter blueprint. Your live public page does not change until you publish."
        confirmLabel="Reset Sections"
        variant="danger"
      />

      <ConfirmModal
        isOpen={showDiscardConfirm}
        onClose={() => setShowDiscardConfirm(false)}
        onConfirm={handleDiscardStagedDraft}
        title="Discard unpublished draft changes?"
        message="This reverts the editor back to the currently live published content."
        confirmLabel={isDiscardingDraft ? "Discarding..." : "Discard Draft"}
        variant="danger"
      />

      <ConfirmModal
        isOpen={showReseedFreeformConfirm}
        onClose={() => setShowReseedFreeformConfirm(false)}
        onConfirm={() => {
          setField(
            "freeform_doc",
            convertStructuredToFreeformDoc({
              name: moduleData.name,
              tagline: moduleData.tagline,
              image_src: moduleData.image_src,
              outro_text: moduleData.outro_text,
              hero_config: moduleData.hero_config,
              sections,
            })
          );
          setFreeformResetKey((k) => k + 1);
          setShowReseedFreeformConfirm(false);
          toast.success(
            "Freeform canvas regenerated from structured content."
          );
        }}
        title="Regenerate Freeform Canvas?"
        message="Rebuilds the Freeform canvas from your structured title, hero, and capability sections."
        confirmLabel="Regenerate Canvas"
        variant="danger"
      />

      {showSaveAsTplModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => !isSavingTpl && setShowSaveAsTplModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Save Design as Reusable Template
              </h3>
              <button
                type="button"
                onClick={() => setShowSaveAsTplModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Template Name *
                </span>
                <input
                  type="text"
                  value={newTplName}
                  onChange={(e) => setNewTplName(e.target.value)}
                  placeholder="e.g. Statutory Compliance Blueprint"
                  className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Short Description
                </span>
                <textarea
                  rows={2}
                  value={newTplDesc}
                  onChange={(e) => setNewTplDesc(e.target.value)}
                  placeholder="When should editors choose this template?"
                  className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </label>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowSaveAsTplModal(false)}
                disabled={isSavingTpl}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveDesignAsTemplate}
                loading={isSavingTpl}
              >
                Save Template
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
