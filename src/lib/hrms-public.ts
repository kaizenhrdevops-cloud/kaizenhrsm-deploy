// src/lib/hrms-public.ts
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { getServiceClient } from "@/lib/supabase-admin";
import { PUBLIC_HRMS_TAG } from "@/lib/cache-tags";
import {
  ENTERPRISE_BLUEPRINT_THEME,
  normalizeHeroConfig,
  normalizeSectionConfig,
  normalizeTemplateRow,
  normalizeTemplateTheme,
  type HrmsEditorMode,
  type HrmsHeroConfig,
  type HrmsSectionType,
  type HrmsStructuredSection,
  type HrmsTemplateRecord,
  type HrmsTemplateTheme,
} from "@/lib/hrms-template-schema";
import {
  normalizeFreeformDocument,
  type FreeformDocument,
} from "@/data/about-us-defaults";

export type RelatedModuleCard = {
  name: string;
  description: string;
  link: string;
  imageSrc: string;
};

export type PublicHrmsModuleBundle = {
  module: {
    slug: string;
    name: string;
    tagline: string;
    image_src: string;
    card_image_src: string;
    image_ratio: string;
    hero_bg: string;
    outro_text: string | null;
    editor_mode: HrmsEditorMode;
    template_id: string | null;
    use_custom_theme: boolean;
    hero_config: HrmsHeroConfig;
    freeform_doc: FreeformDocument | null;
  };
  theme: HrmsTemplateTheme;
  template: HrmsTemplateRecord | null;
  sections: HrmsStructuredSection[];
  relatedModules: RelatedModuleCard[];
};

const fetchPublishedHrmsModuleBundle = unstable_cache(
  async (slug: string): Promise<PublicHrmsModuleBundle | null> => {
    const supabase = getServiceClient();

    const { data: modRow, error: modErr } = await supabase
      .from("hrms_modules")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (modErr || !modRow) return null;

    const rawMod = modRow as Record<string, unknown>;

    const [featuresRes, allModsRes] = await Promise.all([
      supabase
        .from("hrms_features")
        .select("*")
        .eq("module_slug", slug)
        .order("order_index", { ascending: true }),
      supabase
        .from("hrms_modules")
        .select("slug, name, tagline, image_src, card_image_src, order_index")
        .eq("status", "published")
        .order("order_index", { ascending: true })
        .order("slug", { ascending: true }),
    ]);

    // Live-linked template (or system default). Wrapped so public pages stay
    // live even before the SQL migration has been applied.
    let resolvedTemplate: HrmsTemplateRecord | null = null;
    try {
      const templateId =
        typeof rawMod.template_id === "string" && rawMod.template_id
          ? rawMod.template_id
          : null;

      if (templateId) {
        const { data: tpl } = await supabase
          .from("hrms_templates")
          .select("*")
          .eq("id", templateId)
          .maybeSingle();
        if (tpl) {
          resolvedTemplate = normalizeTemplateRow(tpl as unknown as Record<string, unknown>);
        }
      }

      if (!resolvedTemplate) {
        const { data: defaultTpl } = await supabase
          .from("hrms_templates")
          .select("*")
          .eq("is_default", true)
          .limit(1)
          .maybeSingle();
        if (defaultTpl) {
          resolvedTemplate = normalizeTemplateRow(
            defaultTpl as unknown as Record<string, unknown>
          );
        }
      }
    } catch {
      resolvedTemplate = null;
    }

    const baseTheme = resolvedTemplate?.theme ?? ENTERPRISE_BLUEPRINT_THEME;
    const useCustomTheme = Boolean(rawMod.use_custom_theme);
    const effectiveTheme =
      useCustomTheme && rawMod.custom_theme
        ? normalizeTemplateTheme(rawMod.custom_theme, baseTheme)
        : baseTheme;

    const sections: HrmsStructuredSection[] = (featuresRes.data ?? []).map((f, idx) => {
      const rf = f as unknown as Record<string, unknown>;
      const rawType = String(rf.section_type || "feature");
      const section_type: HrmsSectionType = (
        ["feature", "capability_grid", "architecture_diagram", "stats_strip", "closing_banner", "faq", "rich_text"] as const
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
        id: typeof rf.id === "string" ? rf.id : `feat-${idx}`,
        section_type,
        title: typeof rf.title === "string" ? rf.title : "",
        subtitle: typeof rf.subtitle === "string" ? rf.subtitle : "",
        description: typeof rf.description === "string" ? rf.description : "",
        layout,
        media_type,
        media_src: typeof rf.media_src === "string" ? rf.media_src : "",
        media_alt: typeof rf.media_alt === "string" ? rf.media_alt : "",
        bg_color: typeof rf.bg_color === "string" ? rf.bg_color : "bg-white",
        config: normalizeSectionConfig(rf.config),
        order_index: typeof rf.order_index === "number" ? rf.order_index : idx,
      };
    });

    let relatedSource = (allModsRes.data ?? []) as {
      slug: string;
      name: string;
      tagline: string;
      image_src: string;
      card_image_src?: string;
    }[];
    if (allModsRes.error) {
      const { data: fallbackMods } = await supabase
        .from("hrms_modules")
        .select("slug, name, tagline, image_src")
        .eq("status", "published")
        .order("slug", { ascending: true });
      relatedSource = (fallbackMods ?? []) as typeof relatedSource;
    }

    const relatedPool: RelatedModuleCard[] = relatedSource.map((m) => ({
      name: m.name,
      description: m.tagline,
      link: `/hrms/${m.slug}`,
      imageSrc: (m.card_image_src || "").trim() || m.image_src || "",
    }));

    const startAt = Math.max(
      0,
      relatedPool.findIndex((m) => m.link === `/hrms/${slug}`)
    );
    const others = relatedPool.filter((m) => m.link !== `/hrms/${slug}`);
    const relatedModules = [
      ...others.slice(startAt),
      ...others.slice(0, startAt),
    ].slice(0, 4);

    const editorMode: HrmsEditorMode =
      rawMod.editor_mode === "freeform" ? "freeform" : "structured";

    return {
      module: {
        slug: String(rawMod.slug || slug),
        name: String(rawMod.name || ""),
        tagline: String(rawMod.tagline || ""),
        image_src: String(rawMod.image_src || ""),
        card_image_src: String(rawMod.card_image_src || ""),
        image_ratio: String(rawMod.image_ratio || "4:1"),
        hero_bg: String(rawMod.hero_bg || "bg-white"),
        outro_text: typeof rawMod.outro_text === "string" ? rawMod.outro_text : null,
        editor_mode: editorMode,
        template_id: typeof rawMod.template_id === "string" ? rawMod.template_id : null,
        use_custom_theme: useCustomTheme,
        hero_config: normalizeHeroConfig(rawMod.hero_config, String(rawMod.name || "")),
        freeform_doc: rawMod.freeform_doc
          ? normalizeFreeformDocument(rawMod.freeform_doc)
          : null,
      },
      theme: effectiveTheme,
      template: resolvedTemplate,
      sections,
      relatedModules,
    };
  },
  ["public-hrms-module-bundle"],
  { revalidate: 3600, tags: [PUBLIC_HRMS_TAG] }
);

/** Request-memoized cached bundle reader (one cache hit for metadata + page). */
export const getPublishedHrmsModuleBundle = cache(
  async (slug: string): Promise<PublicHrmsModuleBundle | null> => {
    try {
      return await fetchPublishedHrmsModuleBundle(slug);
    } catch (err) {
      console.error(`Failed to load HRMS module "${slug}":`, err);
      return null;
    }
  }
);

export async function getAllPublishedHrmsSlugs(): Promise<string[]> {
  try {
    const supabase = getServiceClient();
    const { data } = await supabase
      .from("hrms_modules")
      .select("slug")
      .eq("status", "published");
    return (data ?? []).map((r) => r.slug).filter(Boolean);
  } catch {
    return [];
  }
}
