// src/app/admin/hrms/templates/actions.ts
"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/server";
import { getServiceClient } from "@/lib/supabase-admin";
import { PUBLIC_HRMS_TAG } from "@/lib/cache-tags";
import {
  ENTERPRISE_BLUEPRINT_THEME,
  convertStructuredToFreeformDoc,
  createBlankFreeformDoc,
  normalizeHeroConfig,
  normalizeStarterSections,
  normalizeTemplateRow,
  normalizeTemplateTheme,
  type HrmsEditorMode,
  type HrmsHeroConfig,
  type HrmsStructuredSection,
  type HrmsTemplateRecord,
  type HrmsTemplateTheme,
} from "@/lib/hrms-template-schema";
import {
  normalizeFreeformDocument,
  type FreeformDocument,
} from "@/data/about-us-defaults";
import type { Json } from "@/types/supabase";

/** Active admin OR super_admin (matches /admin/hrms access policy). */
async function requireStaff() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { user: null as null, error: "Not authenticated." };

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
    return { user: null as null, error: "Access denied." };
  }
  return { user, error: null };
}

function slugifyTemplate(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48);
  return base || `template-${Date.now().toString(36)}`;
}

function revalidateHrmsTemplates() {
  revalidateTag(PUBLIC_HRMS_TAG);
  revalidatePath("/admin/hrms");
  revalidatePath("/admin/hrms/templates");
  revalidatePath("/hrms", "layout");
}

async function logAudit(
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
    console.error("Failed to log HRMS template audit:", err);
  }
}

export async function getHrmsTemplates(): Promise<{
  success: boolean;
  templates: HrmsTemplateRecord[];
  message: string;
  migrationMissing?: boolean;
}> {
  const { error } = await requireStaff();
  if (error) return { success: false, templates: [], message: error };

  const adminClient = getServiceClient();
  const { data, error: tplErr } = await adminClient
    .from("hrms_templates")
    .select("*")
    .order("is_default", { ascending: false })
    .order("is_system", { ascending: false })
    .order("created_at", { ascending: true });

  if (tplErr) {
    const missing = tplErr.code === "42P01" || /hrms_templates/i.test(tplErr.message);
    return { success: false, templates: [], message: tplErr.message, migrationMissing: missing };
  }

  const usageMap = new Map<string, number>();
  try {
    const { data: mods } = await adminClient.from("hrms_modules").select("template_id");
    for (const row of mods ?? []) {
      const tid = (row as { template_id?: string | null }).template_id;
      if (tid) usageMap.set(tid, (usageMap.get(tid) ?? 0) + 1);
    }
  } catch {
    // ignore if column not present yet
  }

  const templates = (data ?? []).map((row) =>
    normalizeTemplateRow(row as unknown as Record<string, unknown>, usageMap.get(row.id) ?? 0)
  );

  return { success: true, templates, message: "ok" };
}

export async function getHrmsTemplateById(id: string): Promise<{
  success: boolean;
  template: HrmsTemplateRecord | null;
  usageCount: number;
  message: string;
}> {
  const { error } = await requireStaff();
  if (error) return { success: false, template: null, usageCount: 0, message: error };

  const adminClient = getServiceClient();
  const { data, error: tplErr } = await adminClient
    .from("hrms_templates")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (tplErr || !data) {
    return {
      success: false,
      template: null,
      usageCount: 0,
      message: tplErr?.message || "Template not found.",
    };
  }

  const { count } = await adminClient
    .from("hrms_modules")
    .select("slug", { count: "exact", head: true })
    .eq("template_id", id);

  return {
    success: true,
    template: normalizeTemplateRow(data as unknown as Record<string, unknown>, count ?? 0),
    usageCount: count ?? 0,
    message: "ok",
  };
}

export async function createHrmsTemplate(input: {
  name: string;
  description?: string;
  mode: HrmsEditorMode;
  baseTemplateId?: string | null;
  freeformStarter?: "blank" | "blueprint";
}): Promise<{ success: boolean; templateId?: string; message: string }> {
  const { user, error } = await requireStaff();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const cleanName = input.name.trim();
  if (!cleanName) return { success: false, message: "Template name is required." };

  const adminClient = getServiceClient();
  let theme: HrmsTemplateTheme = { ...ENTERPRISE_BLUEPRINT_THEME };
  let heroDefaults: HrmsHeroConfig = {
    eyebrow: "Core HR Module",
    subtitle: "Streamlined Enterprise HR",
    visualType: "diagram",
  };
  let starterSections: HrmsStructuredSection[] = [];
  let freeformDoc: FreeformDocument | null =
    input.mode === "freeform"
      ? createBlankFreeformDoc({
          name: cleanName,
          description: (input.description || "").trim(),
          starter: input.freeformStarter || "blank",
        })
      : null;

  if (input.baseTemplateId) {
    const { data: base } = await adminClient
      .from("hrms_templates")
      .select("*")
      .eq("id", input.baseTemplateId)
      .maybeSingle();
    if (base) {
      const normalized = normalizeTemplateRow(base as unknown as Record<string, unknown>);
      theme = normalized.theme;
      heroDefaults = normalized.hero_defaults;
      starterSections = normalized.starter_sections;
      if (input.mode === "freeform") {
        freeformDoc =
          normalized.freeform_doc
            ? structuredClone(normalized.freeform_doc)
            : convertStructuredToFreeformDoc({
                name: cleanName,
                tagline: normalized.description || "Custom HRMS template",
                hero_config: normalized.hero_defaults,
                sections: normalized.starter_sections,
              });
      }
    }
  }

  const slug = `${slugifyTemplate(cleanName)}-${Date.now().toString(36).slice(-4)}`;

  const { data: created, error: insErr } = await adminClient
    .from("hrms_templates")
    .insert({
      slug,
      name: cleanName,
      description: (input.description || "").trim(),
      mode: input.mode,
      is_system: false,
      is_default: false,
      theme: theme as unknown as Json,
      hero_defaults: heroDefaults as unknown as Json,
      starter_sections: starterSections as unknown as Json,
      freeform_doc: freeformDoc as unknown as Json,
      created_by: user.id,
      updated_by: user.id,
    })
    .select("id")
    .single();

  if (insErr || !created) {
    return { success: false, message: insErr?.message || "Failed to create template." };
  }

  await logAudit(user.id, "hrms_template.create", {
    message: `Created HRMS template "${cleanName}" (${input.mode})`,
    template_id: created.id,
  });

  revalidateHrmsTemplates();
  return { success: true, templateId: created.id, message: "Template created." };
}

export async function saveHrmsTemplate(
  id: string,
  input: {
    name: string;
    description: string;
    mode: HrmsEditorMode;
    is_default?: boolean;
    theme: HrmsTemplateTheme;
    hero_defaults: HrmsHeroConfig;
    starter_sections: HrmsStructuredSection[];
    freeform_doc: FreeformDocument | null;
  }
): Promise<{ success: boolean; message: string }> {
  const { user, error } = await requireStaff();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const cleanName = input.name.trim();
  if (!cleanName) return { success: false, message: "Template name is required." };

  const adminClient = getServiceClient();
  const safeDefault =
    input.mode === "freeform" ? false : Boolean(input.is_default);

  if (safeDefault) {
    await adminClient
      .from("hrms_templates")
      .update({ is_default: false })
      .neq("id", id);
  }

  const cleanTheme = normalizeTemplateTheme(input.theme);
  const cleanHero = normalizeHeroConfig(input.hero_defaults);
  const cleanSections = normalizeStarterSections(input.starter_sections);
  const cleanFreeform = input.freeform_doc ? normalizeFreeformDocument(input.freeform_doc) : null;

  const { error: updErr } = await adminClient
    .from("hrms_templates")
    .update({
      name: cleanName,
      description: input.description.trim(),
      mode: input.mode,
      ...(input.mode === "freeform"
        ? { is_default: false }
        : typeof input.is_default === "boolean"
          ? { is_default: input.is_default }
          : {}),
      theme: cleanTheme as unknown as Json,
      hero_defaults: cleanHero as unknown as Json,
      starter_sections: cleanSections as unknown as Json,
      freeform_doc: cleanFreeform as unknown as Json,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (updErr) return { success: false, message: updErr.message };

  await logAudit(user.id, "hrms_template.update", {
    message: `Updated HRMS template "${cleanName}" (${input.mode})`,
    template_id: id,
  });

  revalidateHrmsTemplates();
  revalidatePath(`/admin/hrms/templates/${id}`);
  return {
    success: true,
    message:
      input.mode === "freeform"
        ? "Freeform canvas template saved!"
        : "Template saved! All live-linked HRMS pages now reflect this theme.",
  };
}

export async function duplicateHrmsTemplate(id: string): Promise<{
  success: boolean;
  templateId?: string;
  message: string;
}> {
  const { user, error } = await requireStaff();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const adminClient = getServiceClient();
  const { data: src, error: fetchErr } = await adminClient
    .from("hrms_templates")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchErr || !src) return { success: false, message: "Source template not found." };

  const newName = `${src.name} (Copy)`;
  const newSlug = `${slugifyTemplate(src.slug)}-copy-${Date.now().toString(36).slice(-4)}`;

  const { data: inserted, error: insErr } = await adminClient
    .from("hrms_templates")
    .insert({
      slug: newSlug,
      name: newName,
      description: src.description,
      mode: src.mode,
      is_system: false,
      is_default: false,
      theme: src.theme,
      hero_defaults: src.hero_defaults,
      starter_sections: src.starter_sections,
      freeform_doc: src.freeform_doc,
      created_by: user.id,
      updated_by: user.id,
    })
    .select("id")
    .single();

  if (insErr || !inserted) {
    return { success: false, message: insErr?.message || "Failed to duplicate template." };
  }

  revalidateHrmsTemplates();
  return { success: true, templateId: inserted.id, message: `Duplicated "${src.name}".` };
}

export async function deleteHrmsTemplate(id: string): Promise<{
  success: boolean;
  message: string;
}> {
  const { user, error } = await requireStaff();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const adminClient = getServiceClient();
  const { data: existing } = await adminClient
    .from("hrms_templates")
    .select("id, name, is_default")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return { success: false, message: "Template not found." };
  if (existing.is_default) {
    return {
      success: false,
      message: "Cannot delete the active Default template. Set another template as Default first.",
    };
  }

  const { error: delErr } = await adminClient
    .from("hrms_templates")
    .delete()
    .eq("id", id);

  if (delErr) return { success: false, message: delErr.message };

  await logAudit(user.id, "hrms_template.delete", {
    message: `Deleted HRMS template "${existing.name}" (linked pages safely fall back to default)`,
    template_id: id,
  });

  revalidateHrmsTemplates();
  return {
    success: true,
    message: `Deleted "${existing.name}". Linked pages safely fall back to the default template.`,
  };
}

/** Turn any HRMS page's current design into a brand-new reusable template in 1 click. */
export async function createTemplateFromModule(input: {
  name: string;
  description: string;
  mode: HrmsEditorMode;
  theme: HrmsTemplateTheme;
  hero_defaults: HrmsHeroConfig;
  starter_sections: HrmsStructuredSection[];
  freeform_doc: FreeformDocument | null;
}): Promise<{ success: boolean; templateId?: string; message: string }> {
  const { user, error } = await requireStaff();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const cleanName = input.name.trim();
  if (!cleanName) return { success: false, message: "Template name is required." };

  const adminClient = getServiceClient();
  const slug = `${slugifyTemplate(cleanName)}-${Date.now().toString(36).slice(-4)}`;

  const { data, error: insErr } = await adminClient
    .from("hrms_templates")
    .insert({
      slug,
      name: cleanName,
      description: input.description.trim(),
      mode: input.mode,
      is_system: false,
      is_default: false,
      theme: normalizeTemplateTheme(input.theme) as unknown as Json,
      hero_defaults: normalizeHeroConfig(input.hero_defaults) as unknown as Json,
      starter_sections: normalizeStarterSections(input.starter_sections) as unknown as Json,
      freeform_doc: input.freeform_doc
        ? (normalizeFreeformDocument(input.freeform_doc) as unknown as Json)
        : null,
      created_by: user.id,
      updated_by: user.id,
    })
    .select("id")
    .single();

  if (insErr || !data) {
    return { success: false, message: insErr?.message || "Failed to save template." };
  }

  await logAudit(user.id, "hrms_template.create_from_module", {
    message: `Saved page design as reusable HRMS template "${cleanName}"`,
    template_id: data.id,
  });

  revalidateHrmsTemplates();
  return { success: true, templateId: data.id, message: `Saved "${cleanName}" as a reusable template!` };
}
