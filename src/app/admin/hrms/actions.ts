// src/app/admin/hrms/actions.ts
"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/server";
import { getServiceClient } from "@/lib/supabase-admin";
import { PUBLIC_HRMS_TAG } from "@/lib/cache-tags";
import {
  DEFAULT_HUB_SPOKE_DIAGRAM,
  convertStructuredToFreeformDoc,
  createBlankFreeformDoc,
  createNeutralDiagramConfig,
  normalizeHeroConfig,
  normalizeSectionConfig,
  normalizeTemplateRow,
  normalizeTemplateTheme,
  type HrmsEditorMode,
  type HrmsHeroConfig,
  type HrmsSectionConfig,
  type HrmsSectionType,
  type HrmsTemplateTheme,
} from "@/lib/hrms-template-schema";
import {
  normalizeFreeformDocument,
  type FreeformDocument,
} from "@/data/about-us-defaults";
import type { Database, Json } from "@/types/supabase";

type HrmsModule = Database["public"]["Tables"]["hrms_modules"]["Row"];
type HrmsFeature = Database["public"]["Tables"]["hrms_features"]["Row"];

export type HrmsFeatureInput = {
  id?: string;
  section_type: HrmsSectionType;
  title: string;
  subtitle: string;
  description: string;
  layout: "center" | "left-media" | "right-media" | "full-width";
  media_type: "none" | "image" | "video";
  media_src: string;
  media_alt: string;
  bg_color: string;
  config: HrmsSectionConfig;
};

export type HrmsModuleInput = {
  slug: string;
  name: string;
  tagline: string;
  image_src: string;
  card_image_src: string;
  image_ratio: string;
  hero_bg: string;
  nav_description: string;
  icon_name: string;
  outro_text: string;
  status: string;
  editor_mode: HrmsEditorMode;
  template_id: string | null;
  use_custom_theme: boolean;
  custom_theme: HrmsTemplateTheme | null;
  hero_config: HrmsHeroConfig;
  freeform_doc: FreeformDocument | null;
};

export type HrmsDraftSnapshot = {
  moduleData: HrmsModuleInput;
  features: HrmsFeatureInput[];
  savedAt: string;
};

export type HrmsModuleListItem = {
  slug: string;
  name: string;
  tagline: string;
  image_src: string;
  outro_text: string | null;
  status: string;
  created_at: string | null;
  updated_at: string | null;
  feature_count: number;
  order_index: number;
  editor_mode: HrmsEditorMode;
  template_id: string | null;
  template_name: string | null;
  use_custom_theme: boolean;
  has_unpublished_changes: boolean;
  last_autosaved_at: string | null;
};

async function logHrmsAudit(
  adminId: string,
  action: string,
  details: { [key: string]: Json | undefined }
) {
  try {
    const adminClient = getServiceClient();
    await adminClient.from("admin_audit_log").insert({
      admin_id: adminId,
      action,
      details,
    });
  } catch (err) {
    console.error("Failed to log HRMS audit:", err);
  }
}

function revalidateHrmsPaths(slug?: string, previousSlug?: string) {
  revalidateTag(PUBLIC_HRMS_TAG);
  revalidatePath("/admin/hrms");
  revalidatePath("/admin/hrms/templates");
  if (slug) revalidatePath(`/hrms/${slug}`);
  if (previousSlug && previousSlug !== slug) {
    revalidatePath(`/hrms/${previousSlug}`);
  }
  revalidatePath("/hrms", "layout");
  revalidatePath("/api/hrms-nav");
}

async function requireStaff() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null as null, error: "Not authenticated" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    profile.status !== "active" ||
    !["admin", "super_admin"].includes(profile.role || "")
  ) {
    return { supabase, user: null as null, error: "Access denied" };
  }
  return { supabase, user, error: null };
}

export async function getHrmsModules(): Promise<{
  success: boolean;
  modules: HrmsModuleListItem[];
  message: string;
}> {
  const { error } = await requireStaff();
  if (error) return { success: false, modules: [], message: error };

  const adminClient = getServiceClient();
  const { data: rawMods, error: modError } = await adminClient
    .from("hrms_modules")
    .select("*")
    .order("order_index", { ascending: true });

  if (modError || !rawMods) {
    return { success: false, modules: [], message: modError?.message || "Failed to load modules." };
  }

  const [{ data: counts }, templateNameMap] = await Promise.all([
    adminClient.from("hrms_features").select("module_slug"),
    (async () => {
      const map = new Map<string, string>();
      try {
        const { data: tpls } = await adminClient.from("hrms_templates").select("id, name");
        for (const t of tpls ?? []) map.set(t.id, t.name);
      } catch {
        // pre-migration safe
      }
      return map;
    })(),
  ]);

  const countBySlug = new Map<string, number>();
  (counts || []).forEach((r: { module_slug: string }) =>
    countBySlug.set(r.module_slug, (countBySlug.get(r.module_slug) || 0) + 1)
  );

  return {
    success: true,
    modules: rawMods.map((m, i) => {
      const row = m as unknown as Record<string, unknown>;
      const tid = typeof row.template_id === "string" ? row.template_id : null;
      return {
        slug: String(row.slug || ""),
        name: String(row.name || ""),
        tagline: String(row.tagline || ""),
        image_src: String(row.image_src || ""),
        outro_text: typeof row.outro_text === "string" ? row.outro_text : null,
        status: String(row.status || "draft"),
        created_at: typeof row.created_at === "string" ? row.created_at : null,
        updated_at: typeof row.updated_at === "string" ? row.updated_at : null,
        feature_count: countBySlug.get(String(row.slug || "")) || 0,
        order_index: typeof row.order_index === "number" ? row.order_index : i,
        editor_mode: row.editor_mode === "freeform" ? "freeform" : "structured",
        template_id: tid,
        template_name: tid ? templateNameMap.get(tid) ?? null : null,
        use_custom_theme: Boolean(row.use_custom_theme),
        has_unpublished_changes: Boolean(row.has_unpublished_changes),
        last_autosaved_at:
          typeof row.last_autosaved_at === "string" ? row.last_autosaved_at : null,
      };
    }),
    message: "ok",
  };
}

export async function reorderHrmsModules(orderedSlugs: string[]): Promise<{
  success: boolean;
  message: string;
}> {
  const { user, error } = await requireStaff();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  if (!Array.isArray(orderedSlugs) || orderedSlugs.length === 0) {
    return { success: false, message: "Invalid module order." };
  }

  const adminClient = getServiceClient();

  await Promise.all(
    orderedSlugs.map((slug, idx) =>
      adminClient.from("hrms_modules").update({ order_index: idx }).eq("slug", slug)
    )
  );

  await adminClient
    .from("system_settings")
    .upsert({ key: "hrms_module_order", value: orderedSlugs }, { onConflict: "key" });

  await logHrmsAudit(user.id, "hrms_module.reorder", {
    message: `Reordered ${orderedSlugs.length} HRMS modules in navbar`,
    order: orderedSlugs,
  });

  revalidateHrmsPaths();
  revalidatePath("/", "layout");

  return { success: true, message: "Module order saved successfully." };
}

export async function getHrmsModule(slug: string): Promise<{
  success: boolean;
  module: HrmsModule | null;
  features: HrmsFeature[];
  message: string;
}> {
  const { error } = await requireStaff();
  if (error) return { success: false, module: null, features: [], message: error };

  const adminClient = getServiceClient();
  const { data: mod, error: modError } = await adminClient
    .from("hrms_modules")
    .select("*")
    .eq("slug", slug)
    .single();

  if (modError || !mod) {
    return { success: false, module: null, features: [], message: "Module not found" };
  }

  const { data: features } = await adminClient
    .from("hrms_features")
    .select("*")
    .eq("module_slug", slug)
    .order("order_index", { ascending: true });

  return { success: true, module: mod, features: features || [], message: "ok" };
}

export async function createHrmsModule(
  slug: string,
  name: string,
  options?: { templateId?: string | null; editorMode?: HrmsEditorMode }
) {
  const cleanSlug = slug.trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(cleanSlug)) {
    return { success: false, message: "Slug: lowercase letters, numbers, hyphens only." };
  }
  const cleanName = name.trim();
  if (!cleanName) return { success: false, message: "Name is required." };

  const { user, error } = await requireStaff();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const adminClient = getServiceClient();

  let chosenTemplate = null;
  try {
    if (options?.templateId) {
      const { data: tpl } = await adminClient
        .from("hrms_templates")
        .select("*")
        .eq("id", options.templateId)
        .maybeSingle();
      if (tpl) chosenTemplate = normalizeTemplateRow(tpl as unknown as Record<string, unknown>);
    } else if (!options?.editorMode) {
      const { data: defTpl } = await adminClient
        .from("hrms_templates")
        .select("*")
        .eq("is_default", true)
        .limit(1)
        .maybeSingle();
      if (defTpl) chosenTemplate = normalizeTemplateRow(defTpl as unknown as Record<string, unknown>);
    }
  } catch {
    chosenTemplate = null;
  }

  const editorMode: HrmsEditorMode = options?.editorMode || chosenTemplate?.mode || "structured";

  const { data: lastRow } = await adminClient
    .from("hrms_modules")
    .select("order_index")
    .order("order_index", { ascending: false })
    .limit(1)
    .maybeSingle();
  const nextOrder = typeof lastRow?.order_index === "number" ? lastRow.order_index + 1 : 0;

  const isPersonnel = cleanSlug === "personnel-hub";
  const neutralDiagram = isPersonnel
    ? { ...DEFAULT_HUB_SPOKE_DIAGRAM }
    : createNeutralDiagramConfig(cleanName);

  const initialHero: HrmsHeroConfig = chosenTemplate
    ? {
        ...chosenTemplate.hero_defaults,
        eyebrow:
          !isPersonnel &&
          chosenTemplate.hero_defaults.eyebrow === "Core HR Foundation"
            ? "Kaizen HRMS Module"
            : chosenTemplate.hero_defaults.eyebrow || "Kaizen HRMS Module",
        subtitle:
          !isPersonnel &&
          chosenTemplate.hero_defaults.subtitle === "The Core of Your HR System"
            ? `Streamlined ${cleanName}`
            : chosenTemplate.hero_defaults.subtitle || `Streamlined ${cleanName}`,
        diagram: chosenTemplate.hero_defaults.diagram
          ? { ...chosenTemplate.hero_defaults.diagram, hubTitle: cleanName }
          : neutralDiagram,
      }
    : {
        eyebrow: "Kaizen HRMS Module",
        subtitle: `Streamlined ${cleanName}`,
        visualType: "diagram",
        diagram: neutralDiagram,
      };

  let initialFreeform: FreeformDocument | null = null;
  if (editorMode === "freeform") {
    if (chosenTemplate?.freeform_doc) {
      const cloned = structuredClone(chosenTemplate.freeform_doc);
      // Replace template starter title placeholder with the new page's own title
      cloned.sections = cloned.sections.map((sec) => ({
        ...sec,
        elements: sec.elements.map((el) =>
          el.type === "text" &&
          (el.id === "hrms-ff-title" ||
            (el.props.tag === "h1" &&
              (el.props.content === chosenTemplate.name ||
                el.props.content === "HRMS Module Title")))
            ? { ...el, props: { ...el.props, content: cleanName } }
            : el
        ),
      }));
      initialFreeform = cloned;
    } else if (chosenTemplate) {
      initialFreeform = convertStructuredToFreeformDoc({
        name: cleanName,
        tagline: `Explore ${cleanName} in Kaizen HRMS.`,
        hero_config: initialHero,
        sections: chosenTemplate.starter_sections || [],
      });
    } else {
      initialFreeform = createBlankFreeformDoc({
        name: cleanName,
        starter: "blank",
      });
    }
  }

  const insertPayload: Record<string, unknown> = {
    slug: cleanSlug,
    name: cleanName,
    status: "draft",
    order_index: nextOrder,
    editor_mode: editorMode,
    template_id: chosenTemplate?.id ?? null,
    use_custom_theme: false,
    hero_config: initialHero as unknown as Json,
    freeform_doc: initialFreeform as unknown as Json,
  };

  let insError = (
    await adminClient
      .from("hrms_modules")
      .insert(insertPayload as Database["public"]["Tables"]["hrms_modules"]["Insert"])
  ).error;

  if (insError && /editor_mode|template_id|hero_config|freeform_doc/i.test(insError.message)) {
    insError = (
      await adminClient.from("hrms_modules").insert({
        slug: cleanSlug,
        name: cleanName,
        status: "draft",
        order_index: nextOrder,
      })
    ).error;
  }

  if (insError) return { success: false, message: insError.message };

  if (editorMode === "structured" && chosenTemplate && chosenTemplate.starter_sections.length > 0) {
    const starterRows = chosenTemplate.starter_sections.map((s, idx) => ({
      module_slug: cleanSlug,
      section_type: s.section_type,
      title: s.title,
      subtitle: s.subtitle,
      description: s.description,
      layout: s.layout,
      media_type: s.media_type,
      media_src: s.media_src,
      media_alt: s.media_alt,
      bg_color: s.bg_color || "bg-white",
      config: s.config as unknown as Json,
      order_index: idx,
    }));
    await adminClient.from("hrms_features").insert(starterRows);
  }

  try {
    const { data: orderSetting } = await adminClient
      .from("system_settings")
      .select("value")
      .eq("key", "hrms_module_order")
      .maybeSingle();

    if (orderSetting?.value) {
      const currentList: string[] = Array.isArray(orderSetting.value)
        ? (orderSetting.value as string[])
        : JSON.parse(orderSetting.value as string);
      if (!currentList.includes(cleanSlug)) {
        currentList.push(cleanSlug);
        await adminClient
          .from("system_settings")
          .update({ value: currentList, updated_at: new Date().toISOString() })
          .eq("key", "hrms_module_order");
      }
    }
  } catch {
    // ignore
  }

  await logHrmsAudit(user.id, "hrms_module.create", {
    message: `Created draft HRMS module "${cleanName}" (/hrms/${cleanSlug})`,
    slug: cleanSlug,
  });

  revalidateHrmsPaths(cleanSlug);
  return { success: true, message: "Module created.", slug: cleanSlug };
}

export async function saveHrmsModule(
  originalSlug: string,
  moduleData: HrmsModuleInput,
  features: HrmsFeatureInput[],
  options?: { auditAction?: "hrms_module.update" | "hrms_module.publish" }
) {
  const cleanSlug = moduleData.slug.trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(cleanSlug)) {
    return { success: false, message: "Slug: lowercase letters, numbers, hyphens only." };
  }
  if (!moduleData.name.trim()) return { success: false, message: "Name is required." };

  const { user, error } = await requireStaff();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const adminClient = getServiceClient();

  const normalizedFeatures = features.map((f, idx) => ({
    section_type: f.section_type || "feature",
    title: f.title || "",
    subtitle: f.subtitle || "",
    description: f.description || "",
    layout: f.layout || "center",
    media_type: f.media_type || "none",
    media_src: f.media_src || "",
    media_alt: f.media_alt || "",
    bg_color: f.bg_color || "bg-white",
    config: normalizeSectionConfig(f.config),
    order_index: idx,
  }));

  const cleanCustomTheme = moduleData.custom_theme
    ? normalizeTemplateTheme(moduleData.custom_theme)
    : null;
  const cleanHeroConfig = normalizeHeroConfig(moduleData.hero_config, moduleData.name);
  const cleanFreeformDoc = moduleData.freeform_doc
    ? normalizeFreeformDocument(moduleData.freeform_doc)
    : null;

  const { error: rpcError } = await adminClient.rpc("save_hrms_module_atomic", {
    p_original_slug: originalSlug,
    p_slug: cleanSlug,
    p_name: moduleData.name.trim(),
    p_tagline: moduleData.tagline || "",
    p_image_src: moduleData.image_src || "",
    p_card_image_src: moduleData.card_image_src || "",
    p_image_ratio: moduleData.image_ratio || "4:1",
    p_hero_bg: moduleData.hero_bg || "bg-white",
    p_nav_description: moduleData.nav_description || "",
    p_icon_name: moduleData.icon_name || "",
    p_outro_text: moduleData.outro_text || null,
    p_status: moduleData.status || "draft",
    p_editor_mode: moduleData.editor_mode || "structured",
    p_template_id: moduleData.template_id || null,
    p_use_custom_theme: Boolean(moduleData.use_custom_theme),
    p_custom_theme: cleanCustomTheme as unknown as Json,
    p_hero_config: cleanHeroConfig as unknown as Json,
    p_freeform_doc: cleanFreeformDoc as unknown as Json,
    p_features: normalizedFeatures as unknown as Json,
  });

  if (rpcError) {
    const isMissingRpc =
      rpcError.code === "PGRST202" || /save_hrms_module_atomic/i.test(rpcError.message);

    if (!isMissingRpc) return { success: false, message: rpcError.message };

    const { error: legacyModErr } = await adminClient
      .from("hrms_modules")
      .update({
        slug: cleanSlug,
        name: moduleData.name.trim(),
        tagline: moduleData.tagline,
        image_src: moduleData.image_src,
        outro_text: moduleData.outro_text || null,
        status: moduleData.status,
        image_ratio: moduleData.image_ratio || "4:1",
        hero_bg: moduleData.hero_bg || "bg-white",
        nav_description: moduleData.nav_description || "",
        icon_name: moduleData.icon_name || "",
        updated_at: new Date().toISOString(),
      })
      .eq("slug", originalSlug);

    if (legacyModErr) return { success: false, message: legacyModErr.message };

    const { error: delErr } = await adminClient
      .from("hrms_features")
      .delete()
      .eq("module_slug", cleanSlug);
    if (delErr) return { success: false, message: delErr.message };

    if (normalizedFeatures.length > 0) {
      const { error: insErr } = await adminClient.from("hrms_features").insert(
        normalizedFeatures.map((f) => ({
          module_slug: cleanSlug,
          title: f.title,
          description: f.description,
          layout: f.layout,
          media_type: f.media_type,
          media_src: f.media_src,
          media_alt: f.media_alt,
          bg_color: f.bg_color,
          order_index: f.order_index,
        }))
      );
      if (insErr) return { success: false, message: insErr.message };
    }
  }

  // Clear any pending draft staging after a live/draft save (safe pre-migration).
  try {
    await adminClient
      .from("hrms_modules")
      .update({
        draft_snapshot: null,
        has_unpublished_changes: false,
        last_autosaved_at: new Date().toISOString(),
      })
      .eq("slug", cleanSlug);
  } catch {
    // pre-migration safe
  }

  if (originalSlug !== cleanSlug) {
    try {
      const { data: orderSetting } = await adminClient
        .from("system_settings")
        .select("value")
        .eq("key", "hrms_module_order")
        .maybeSingle();

      if (orderSetting?.value) {
        const currentList: string[] = Array.isArray(orderSetting.value)
          ? (orderSetting.value as string[])
          : JSON.parse(orderSetting.value as string);
        const idx = currentList.indexOf(originalSlug);
        let nextList: string[];
        if (idx !== -1) {
          nextList = [...currentList];
          nextList[idx] = cleanSlug;
          nextList = [...new Set(nextList)];
        } else if (!currentList.includes(cleanSlug)) {
          nextList = [...currentList, cleanSlug];
        } else {
          nextList = currentList;
        }
        await adminClient
          .from("system_settings")
          .update({ value: nextList, updated_at: new Date().toISOString() })
          .eq("key", "hrms_module_order");
      }
    } catch {
      // ignore
    }
  }

  const auditAction =
    options?.auditAction ||
    (moduleData.status === "published" ? "hrms_module.publish" : "hrms_module.update");
  await logHrmsAudit(user.id, auditAction, {
    message: `${auditAction === "hrms_module.publish" ? "Published" : "Saved draft for"} HRMS module "${moduleData.name.trim()}" (/hrms/${cleanSlug})`,
    slug: cleanSlug,
    status: moduleData.status,
  });

  revalidateHrmsPaths(cleanSlug, originalSlug);
  return { success: true, message: "Module saved.", slug: cleanSlug };
}

/**
 * Autosaves or manually stages a draft without overwriting the live published page.
 */
export async function autoSaveHrmsModuleDraft(
  originalSlug: string,
  moduleData: HrmsModuleInput,
  features: HrmsFeatureInput[]
): Promise<{
  success: boolean;
  stagedOnServer: boolean;
  savedAt?: string;
  message?: string;
}> {
  const { user, error } = await requireStaff();
  if (error || !user) {
    return { success: false, stagedOnServer: false, message: error || "Unauthorized" };
  }

  const cleanSlug = moduleData.slug.trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(cleanSlug) || !moduleData.name.trim()) {
    return { success: false, stagedOnServer: false, message: "Invalid slug or name." };
  }

  const adminClient = getServiceClient();
  const { data: currentRow } = await adminClient
    .from("hrms_modules")
    .select("status")
    .eq("slug", originalSlug)
    .maybeSingle();

  const savedAt = new Date().toISOString();

  if (currentRow?.status !== "published" && originalSlug === cleanSlug) {
    const res = await saveHrmsModule(
      originalSlug,
      { ...moduleData, status: "draft" },
      features,
      { auditAction: "hrms_module.update" }
    );
    return {
      success: res.success,
      stagedOnServer: res.success,
      savedAt,
      message: res.message,
    };
  }

  const snapshot: HrmsDraftSnapshot = {
    moduleData: {
      ...moduleData,
      hero_config: normalizeHeroConfig(moduleData.hero_config, moduleData.name),
      custom_theme: moduleData.custom_theme
        ? normalizeTemplateTheme(moduleData.custom_theme)
        : null,
      freeform_doc: moduleData.freeform_doc
        ? normalizeFreeformDocument(moduleData.freeform_doc)
        : null,
    },
    features: features.map((f, idx) => ({
      ...f,
      config: normalizeSectionConfig(f.config),
      order_index: idx,
    })) as HrmsFeatureInput[],
    savedAt,
  };

  const { error: stageErr } = await adminClient
    .from("hrms_modules")
    .update({
      draft_snapshot: snapshot as unknown as Json,
      has_unpublished_changes: true,
      last_autosaved_at: savedAt,
    })
    .eq("slug", originalSlug);

  if (stageErr) {
    if (/draft_snapshot|has_unpublished_changes|last_autosaved_at/i.test(stageErr.message)) {
      return {
        success: true,
        stagedOnServer: false,
        savedAt,
        message: "Draft staging column pending migration.",
      };
    }
    return { success: false, stagedOnServer: false, message: stageErr.message };
  }

  revalidatePath("/admin/hrms");
  revalidatePath(`/admin/hrms/${originalSlug}`);
  return { success: true, stagedOnServer: true, savedAt };
}

export async function discardHrmsModuleDraft(slug: string): Promise<{
  success: boolean;
  message: string;
}> {
  const { user, error } = await requireStaff();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const adminClient = getServiceClient();
  const { error: updErr } = await adminClient
    .from("hrms_modules")
    .update({
      draft_snapshot: null,
      has_unpublished_changes: false,
    })
    .eq("slug", slug);

  if (updErr) return { success: false, message: updErr.message };

  await logHrmsAudit(user.id, "hrms_module.update", {
    message: `Discarded unpublished draft changes for /hrms/${slug}`,
    slug,
  });

  revalidatePath("/admin/hrms");
  revalidatePath(`/admin/hrms/${slug}`);
  return { success: true, message: "Unpublished draft discarded." };
}

export async function publishHrmsModule(
  originalSlug: string,
  moduleData: HrmsModuleInput,
  features: HrmsFeatureInput[]
) {
  return saveHrmsModule(
    originalSlug,
    { ...moduleData, status: "published" },
    features,
    { auditAction: "hrms_module.publish" }
  );
}

export async function deleteHrmsModule(slug: string) {
  const { user, error } = await requireStaff();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const adminClient = getServiceClient();
  const { error: delError } = await adminClient
    .from("hrms_modules")
    .delete()
    .eq("slug", slug);

  if (delError) return { success: false, message: delError.message };

  try {
    const { data: orderSetting } = await adminClient
      .from("system_settings")
      .select("value")
      .eq("key", "hrms_module_order")
      .maybeSingle();

    if (orderSetting?.value) {
      const currentList: string[] = Array.isArray(orderSetting.value)
        ? (orderSetting.value as string[])
        : JSON.parse(orderSetting.value as string);
      const filtered = currentList.filter((s) => s !== slug);
      await adminClient
        .from("system_settings")
        .update({ value: filtered, updated_at: new Date().toISOString() })
        .eq("key", "hrms_module_order");
    }
  } catch {
    // ignore
  }

  await logHrmsAudit(user.id, "hrms_module.delete", {
    message: `Deleted HRMS module /hrms/${slug}`,
    slug,
  });

  revalidateHrmsPaths(slug);
  return { success: true, message: "Module deleted." };
}
