// src/app/admin/navigation/actions.ts
"use server";

import {
  DEFAULT_MANAGED_ROUTES,
  NAV_SUBMENU_ABOUT_SETTING_KEY,
  resolveManagedRouteFromLabel,
  validateManagedRouteRename,
  type ManagedRouteEntry,
} from "@/lib/nav-routes";
import { PUBLIC_PAGES_TAG } from "@/lib/cache-tags";
import { resourcesSubmenus } from "@/data/submenus";
import {
  NAV_RESOURCES_SUBMENU_SETTING_KEY,
  RESOURCE_SUBMENU_KEYS,
  hasVisibleResourceSubmenu,
  normalizeResourceSubmenuVisibility,
} from "@/lib/resource-submenus";
import type {
  ResourceSubmenuKey,
  ResourceSubmenuVisibility,
} from "@/data/submenus";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/server";
import { getServiceClient } from "@/lib/supabase-admin";
import { PUBLIC_NAV_TAG } from "@/lib/cache-tags";
import {
  BIN_RETENTION_DAYS,
  NAV_LABEL_MAX_LENGTH,
  type AdminNavItem,
  type DropdownKey,
  type FooterSectionKey,
  type NavItemKey,
  type NavItemType,
} from "@/data/navbar-defaults";
import type { Json } from "@/types/supabase";

const RETENTION_MS = BIN_RETENTION_DAYS * 24 * 60 * 60 * 1000;

async function requireSuperAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null as null, error: "Not authenticated." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    profile.status !== "active" ||
    profile.role !== "super_admin"
  ) {
    return {
      user: null as null,
      error: "Access denied. Super admin privileges required.",
    };
  }

  return { user, error: null };
}

async function logNavAudit(
  adminId: string | null,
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
    console.error("Failed to write navigation audit log:", err);
  }
}

function revalidateNavigation(extraPaths: string[] = []) {
  revalidateTag(PUBLIC_NAV_TAG);
  revalidateTag(PUBLIC_PAGES_TAG);
  revalidatePath("/", "layout");
  revalidatePath("/resources", "layout");
  revalidatePath("/company", "layout");
  revalidatePath("/admin/navigation");
  revalidatePath("/admin/about-us");
  revalidatePath("/sitemap.xml");
  for (const path of extraPaths) {
    if (path) revalidatePath(path);
  }
}

async function readAboutSubmenuEntry(
  adminClient: ReturnType<typeof getServiceClient>
): Promise<ManagedRouteEntry> {
  try {
    const { data } = await adminClient
      .from("system_settings")
      .select("value")
      .eq("key", NAV_SUBMENU_ABOUT_SETTING_KEY)
      .maybeSingle();

    const parsedLabel =
      typeof data?.value === "string"
        ? (() => {
            try {
              const parsed = JSON.parse(data.value) as { label?: string };
              return typeof parsed?.label === "string" ? parsed.label : null;
            } catch {
              return null;
            }
          })()
        : data?.value &&
            typeof data.value === "object" &&
            typeof (data.value as { label?: unknown }).label === "string"
          ? ((data.value as { label: string }).label ?? null)
          : null;

    if (parsedLabel && parsedLabel.trim().length > 0) {
      return resolveManagedRouteFromLabel("about-us", parsedLabel);
    }
  } catch {
    // Fall back to default About Us route if table/row is unavailable
  }
  return DEFAULT_MANAGED_ROUTES.aboutUs;
}

export async function getAboutSubmenuAdmin(): Promise<ManagedRouteEntry> {
  const adminClient = getServiceClient();
  return readAboutSubmenuEntry(adminClient);
}

async function readResourceSubmenuVisibility(
  adminClient: ReturnType<typeof getServiceClient>
): Promise<ResourceSubmenuVisibility> {
  try {
    const { data } = await adminClient
      .from("system_settings")
      .select("value")
      .eq("key", NAV_RESOURCES_SUBMENU_SETTING_KEY)
      .maybeSingle();
    return normalizeResourceSubmenuVisibility(data?.value);
  } catch {
    return normalizeResourceSubmenuVisibility(null);
  }
}

export async function getResourceSubmenuAdmin(): Promise<ResourceSubmenuVisibility> {
  const adminClient = getServiceClient();
  return readResourceSubmenuVisibility(adminClient);
}

export async function toggleResourceSubmenuVisibility(
  key: ResourceSubmenuKey,
  isVisible: boolean
): Promise<{
  success: boolean;
  message: string;
  visibility?: ResourceSubmenuVisibility;
}> {
  const { user, error } = await requireSuperAdmin();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  if (!RESOURCE_SUBMENU_KEYS.includes(key)) {
    return { success: false, message: "Unknown Resources menu item." };
  }

  const item = resourcesSubmenus.find((entry) => entry.key === key);
  if (!item) {
    return { success: false, message: "Resources menu item not found." };
  }

  const adminClient = getServiceClient();
  const current = await readResourceSubmenuVisibility(adminClient);
  if (current[key] === isVisible) {
    return {
      success: true,
      message: `"${item.name}" is already ${isVisible ? "visible" : "hidden"}.`,
      visibility: current,
    };
  }

  const next: ResourceSubmenuVisibility = { ...current, [key]: isVisible };
  const { error: upsertError } = await adminClient
    .from("system_settings")
    .upsert(
      {
        key: NAV_RESOURCES_SUBMENU_SETTING_KEY,
        value: next,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

  if (upsertError) {
    return { success: false, message: upsertError.message };
  }

  const resourcesMenuWasVisible = hasVisibleResourceSubmenu(current);
  const resourcesMenuIsVisible = hasVisibleResourceSubmenu(next);

  await logNavAudit(
    user.id,
    isVisible ? "SHOW_RESOURCE_SUBMENU_ITEM" : "HIDE_RESOURCE_SUBMENU_ITEM",
    {
      message: isVisible
        ? `Shown "${item.name}" in Resources Dropdown.`
        : `Hidden "${item.name}" from Resources Dropdown.`,
      key,
      label: item.name,
      is_visible: isVisible,
      visibility: next,
    }
  );

  revalidateNavigation();

  let message: string;
  if (!isVisible) {
    message = resourcesMenuIsVisible
      ? `"${item.name}" is now hidden from the Resources dropdown.`
      : `"${item.name}" is hidden. Both Resources items are hidden, so the Resources menu is removed from the Navbar, Mobile Menu, and Footer.`;
  } else {
    message = !resourcesMenuWasVisible
      ? `"${item.name}" is visible again. The Resources menu is now shown in the Navbar, Mobile Menu, and Footer.`
      : `"${item.name}" is now shown in the Resources dropdown.`;
  }

  return { success: true, message, visibility: next };
}

/**
 * Permanently removes bin items older than BIN_RETENTION_DAYS (30 days).
 * Safe to call during page load because it does not invoke revalidateTag.
 */
async function purgeExpiredBinRows(): Promise<number> {
  const adminClient = getServiceClient();
  const cutoffISO = new Date(Date.now() - RETENTION_MS).toISOString();

  const { data: purged, error } = await adminClient
    .from("navbar_items")
    .delete()
    .not("deleted_at", "is", null)
    .lt("deleted_at", cutoffISO)
    .select("key, label");

  if (error || !purged || purged.length === 0) {
    return 0;
  }

  await logNavAudit(null, "PURGE_EXPIRED_NAV_ITEMS", {
    message: `Automatically purged ${purged.length} expired navbar menu(s) after ${BIN_RETENTION_DAYS} days in the bin.`,
    purged_items: purged.map((p) => `${p.label} (${p.key})`),
  });

  return purged.length;
}

async function loadAllAdminNavItems(): Promise<{
  items: AdminNavItem[];
  error: string | null;
  migrationMissing?: boolean;
}> {
  const adminClient = getServiceClient();

  // Opportunistically clean any rows past the 30-day retention window.
  await purgeExpiredBinRows();

  const { data, error } = await adminClient
    .from("navbar_items")
    .select(
      "key, label, item_type, href, dropdown_key, footer_section, order_index, is_visible, deleted_at, deleted_by, updated_at"
    )
    .order("order_index", { ascending: true })
    .order("key", { ascending: true });

  if (error) {
    const missing =
      error.code === "42P01" ||
      /relation .*navbar_items.* does not exist/i.test(error.message) ||
      /could not find the table .*navbar_items/i.test(error.message);

    return {
      items: [],
      error: error.message,
      migrationMissing: missing,
    };
  }

  const rows = data ?? [];
  const deletedByIds = Array.from(
    new Set(
      rows
        .map((r) => r.deleted_by)
        .filter((id): id is string => typeof id === "string" && id.length > 0)
    )
  );

  const profileNameMap = new Map<string, string>();
  if (deletedByIds.length > 0) {
    const { data: profiles } = await adminClient
      .from("profiles")
      .select("id, full_name, email")
      .in("id", deletedByIds);

    (profiles ?? []).forEach((p) => {
      profileNameMap.set(p.id, p.full_name || p.email);
    });
  }

  return {
    items: rows.map((row) => {
      const key = row.key as NavItemKey;
      const resolvedHref =
        key === "blog-articles" || key === "developments"
          ? resolveManagedRouteFromLabel(key, row.label).href
          : row.href;
      return {
        key,
        label: row.label,
        item_type: row.item_type as NavItemType,
        href: resolvedHref,
        dropdown_key: row.dropdown_key as DropdownKey | null,
        footer_section: row.footer_section as FooterSectionKey | null,
        order_index: row.order_index,
        is_visible: row.is_visible,
        deleted_at: row.deleted_at,
        deleted_by: row.deleted_by,
        deleted_by_name: row.deleted_by
          ? profileNameMap.get(row.deleted_by) ?? null
          : null,
        updated_at: row.updated_at,
      };
    }),
    error: null,
  };
}

export async function getAdminNavItems(): Promise<{
  success: boolean;
  items: AdminNavItem[];
  message: string;
  migrationMissing?: boolean;
}> {
  const { error } = await requireSuperAdmin();
  if (error) {
    return { success: false, items: [], message: error };
  }

  const result = await loadAllAdminNavItems();
  if (result.error) {
    return {
      success: false,
      items: [],
      message: result.error,
      migrationMissing: result.migrationMissing,
    };
  }

  return { success: true, items: result.items, message: "ok" };
}

export async function moveNavItem(
  key: NavItemKey,
  direction: "left" | "right"
): Promise<{
  success: boolean;
  message: string;
  items?: AdminNavItem[];
}> {
  const { user, error } = await requireSuperAdmin();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const adminClient = getServiceClient();
  const { data: activeRows, error: fetchError } = await adminClient
    .from("navbar_items")
    .select("key, label, order_index")
    .is("deleted_at", null)
    .order("order_index", { ascending: true })
    .order("key", { ascending: true });

  if (fetchError || !activeRows) {
    return {
      success: false,
      message: fetchError?.message || "Failed to load navbar items.",
    };
  }

  const idx = activeRows.findIndex((item) => item.key === key);
  if (idx === -1) {
    return { success: false, message: "Menu item not found or is in the bin." };
  }

  const targetIdx = direction === "left" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= activeRows.length) {
    return {
      success: false,
      message:
        direction === "left"
          ? "Menu item is already at the leftmost position."
          : "Menu item is already at the rightmost position.",
    };
  }

  const reordered = [...activeRows];
  const [moved] = reordered.splice(idx, 1);
  reordered.splice(targetIdx, 0, moved);

  const updates = await Promise.all(
    reordered.map((item, position) =>
      adminClient
        .from("navbar_items")
        .update({ order_index: position })
        .eq("key", item.key)
    )
  );

  const failedUpdate = updates.find((u) => u.error);
  if (failedUpdate?.error) {
    return { success: false, message: failedUpdate.error.message };
  }

  await logNavAudit(user.id, "REORDER_NAV_ITEMS", {
    message: `Moved "${moved.label}" ${direction} (position ${idx + 1} → ${targetIdx + 1}).`,
    key: moved.key,
    label: moved.label,
    direction,
    new_order: reordered.map((r) => r.key),
  });

  revalidateNavigation();
  const refreshed = await loadAllAdminNavItems();

  return {
    success: true,
    message: `Moved "${moved.label}" ${direction}.`,
    items: refreshed.items,
  };
}

export async function updateNavItemLabel(
  key: NavItemKey,
  rawLabel: string
): Promise<{
  success: boolean;
  message: string;
  items?: AdminNavItem[];
}> {
  const { user, error } = await requireSuperAdmin();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const cleanedLabel = rawLabel.replace(/[\r\n\t]+/g, " ").trim();
  if (!cleanedLabel) {
    return { success: false, message: "Menu name cannot be empty." };
  }
  if (cleanedLabel.length > NAV_LABEL_MAX_LENGTH) {
    return {
      success: false,
      message: `Menu name must be ${NAV_LABEL_MAX_LENGTH} characters or fewer.`,
    };
  }

  const adminClient = getServiceClient();
  const { data: existing, error: fetchError } = await adminClient
    .from("navbar_items")
    .select("key, label, href, deleted_at, footer_section")
    .eq("key", key)
    .single();

  if (fetchError || !existing) {
    return { success: false, message: "Menu item not found." };
  }
  if (existing.deleted_at) {
    return {
      success: false,
      message: "Restore the menu item from the bin before renaming it.",
    };
  }
  const updatePayload: { label: string; href?: string } = { label: cleanedLabel };
  let resolvedHref = existing.href;
  const revalidationPaths: string[] = [];

  if (key === "blog-articles" || key === "developments") {
    const aboutEntry =
      key === "developments"
        ? await readAboutSubmenuEntry(adminClient)
        : undefined;
    const validation = validateManagedRouteRename(
      key,
      cleanedLabel,
      aboutEntry?.slug
    );
    if (!validation.valid) {
      return { success: false, message: validation.message };
    }
    updatePayload.href = validation.entry.href;
    resolvedHref = validation.entry.href;
    if (existing.href) revalidationPaths.push(existing.href);
    revalidationPaths.push(validation.entry.href);
  }

  if (existing.label === cleanedLabel && existing.href === resolvedHref) {
    return { success: true, message: "No changes made." };
  }

  const { error: updateError } = await adminClient
    .from("navbar_items")
    .update(updatePayload)
    .eq("key", key);

  if (updateError) {
    return { success: false, message: updateError.message };
  }

  await logNavAudit(user.id, "RENAME_NAV_ITEM", {
    message: `Renamed navbar menu "${existing.label}" to "${cleanedLabel}".`,
    key,
    old_label: existing.label,
    new_label: cleanedLabel,
    old_href: existing.href,
    new_href: resolvedHref,
    syncs_footer: Boolean(existing.footer_section),
  });

  revalidateNavigation(revalidationPaths);
  const refreshed = await loadAllAdminNavItems();

  return {
    success: true,
    message: `Renamed "${existing.label}" to "${cleanedLabel}".`,
    items: refreshed.items,
  };
}

export async function toggleNavItemVisibility(
  key: NavItemKey,
  isVisible: boolean
): Promise<{
  success: boolean;
  message: string;
  items?: AdminNavItem[];
}> {
  const { user, error } = await requireSuperAdmin();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const adminClient = getServiceClient();
  const { data: existing, error: fetchError } = await adminClient
    .from("navbar_items")
    .select("key, label, href, deleted_at, footer_section")
    .eq("key", key)
    .single();

  if (fetchError || !existing || existing.deleted_at) {
    return { success: false, message: "Active menu item not found." };
  }

  const { error: updateError } = await adminClient
    .from("navbar_items")
    .update({ is_visible: isVisible })
    .eq("key", key);

  if (updateError) {
    return { success: false, message: updateError.message };
  }

  const footerNote = existing.footer_section ? " and Footer" : "";
  await logNavAudit(user.id, isVisible ? "SHOW_NAV_ITEM" : "HIDE_NAV_ITEM", {
    message: isVisible
      ? `Shown "${existing.label}" in Navbar${footerNote}.`
      : `Hidden "${existing.label}" from Navbar${footerNote}.`,
    key,
    label: existing.label,
    is_visible: isVisible,
    footer_section: existing.footer_section,
  });

  revalidateNavigation();
  const refreshed = await loadAllAdminNavItems();

  return {
    success: true,
    message: isVisible
      ? `"${existing.label}" is now visible in Navbar${footerNote}.`
      : `"${existing.label}" is now hidden from Navbar${footerNote}.`,
    items: refreshed.items,
  };
}

export async function softDeleteNavItem(
  key: NavItemKey,
  confirmLabel: string
): Promise<{
  success: boolean;
  message: string;
  items?: AdminNavItem[];
}> {
  const { user, error } = await requireSuperAdmin();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const adminClient = getServiceClient();
  const { data: existing, error: fetchError } = await adminClient
    .from("navbar_items")
    .select("key, label, href, deleted_at, footer_section")
    .eq("key", key)
    .single();

  if (fetchError || !existing) {
    return { success: false, message: "Menu item not found." };
  }
  if (existing.deleted_at) {
    return { success: false, message: "This menu item is already in the bin." };
  }

  // Server-side enforcement of Step 3 exact-name validation
  if (confirmLabel.trim() !== existing.label.trim()) {
    return {
      success: false,
      message: `Confirmation failed. Please type "${existing.label}" exactly.`,
    };
  }

  const nowISO = new Date().toISOString();
  const { error: deleteError } = await adminClient
    .from("navbar_items")
    .update({
      deleted_at: nowISO,
      deleted_by: user.id,
      is_visible: false,
    })
    .eq("key", key);

  if (deleteError) {
    return { success: false, message: deleteError.message };
  }

  // Re-normalize order_index for remaining active items
  const { data: remaining } = await adminClient
    .from("navbar_items")
    .select("key")
    .is("deleted_at", null)
    .order("order_index", { ascending: true })
    .order("key", { ascending: true });

  if (remaining && remaining.length > 0) {
    await Promise.all(
      remaining.map((row, idx) =>
        adminClient
          .from("navbar_items")
          .update({ order_index: idx })
          .eq("key", row.key)
      )
    );
  }

  const footerNote = existing.footer_section ? " and Footer" : "";
  await logNavAudit(user.id, "SOFT_DELETE_NAV_ITEM", {
    message: `Moved "${existing.label}" to Bin (removed from Navbar${footerNote}; auto-purges in ${BIN_RETENTION_DAYS} days).`,
    key,
    label: existing.label,
    footer_section: existing.footer_section,
    deleted_at: nowISO,
    retention_days: BIN_RETENTION_DAYS,
  });

  revalidateNavigation();
  const refreshed = await loadAllAdminNavItems();

  return {
    success: true,
    message: `"${existing.label}" moved to Bin. It will be permanently erased after ${BIN_RETENTION_DAYS} days.`,
    items: refreshed.items,
  };
}

export async function restoreNavItem(key: NavItemKey): Promise<{
  success: boolean;
  message: string;
  items?: AdminNavItem[];
}> {
  const { user, error } = await requireSuperAdmin();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const adminClient = getServiceClient();
  const { data: existing, error: fetchError } = await adminClient
    .from("navbar_items")
    .select("key, label, href, deleted_at, footer_section")
    .eq("key", key)
    .single();

  if (fetchError || !existing || !existing.deleted_at) {
    return { success: false, message: "Binned menu item not found." };
  }

  // Enforce 30-day expiration even if daily cron hasn't run yet today
  const deletedMs = new Date(existing.deleted_at).getTime();
  if (Date.now() - deletedMs >= RETENTION_MS) {
    await adminClient.from("navbar_items").delete().eq("key", key);
    await logNavAudit(null, "PURGE_EXPIRED_NAV_ITEMS", {
      message: `Purged expired navbar menu "${existing.label}" during restore attempt.`,
      key,
      label: existing.label,
    });
    revalidateNavigation();
    const refreshed = await loadAllAdminNavItems();
    return {
      success: false,
      message: `"${existing.label}" exceeded the ${BIN_RETENTION_DAYS}-day bin window and has been permanently removed.`,
      items: refreshed.items,
    };
  }

  const { data: activeRows } = await adminClient
    .from("navbar_items")
    .select("order_index")
    .is("deleted_at", null)
    .order("order_index", { ascending: false })
    .limit(1);

  const nextOrder =
    activeRows && activeRows.length > 0 ? activeRows[0].order_index + 1 : 0;

  const { error: restoreError } = await adminClient
    .from("navbar_items")
    .update({
      deleted_at: null,
      deleted_by: null,
      is_visible: true,
      order_index: nextOrder,
    })
    .eq("key", key);

  if (restoreError) {
    return { success: false, message: restoreError.message };
  }

  const footerNote = existing.footer_section ? " and Footer" : "";
  await logNavAudit(user.id, "RESTORE_NAV_ITEM", {
    message: `Restored "${existing.label}" from Bin back to Navbar${footerNote}.`,
    key,
    label: existing.label,
    footer_section: existing.footer_section,
  });

  revalidateNavigation();
  const refreshed = await loadAllAdminNavItems();

  return {
    success: true,
    message: `Restored "${existing.label}" to the live Navbar${footerNote}.`,
    items: refreshed.items,
  };
}

export async function permanentlyDeleteNavItem(
  key: NavItemKey,
  confirmText: string
): Promise<{
  success: boolean;
  message: string;
  items?: AdminNavItem[];
}> {
  const { user, error } = await requireSuperAdmin();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const adminClient = getServiceClient();
  const { data: existing, error: fetchError } = await adminClient
    .from("navbar_items")
    .select("key, label, deleted_at")
    .eq("key", key)
    .single();

  if (fetchError || !existing || !existing.deleted_at) {
    return {
      success: false,
      message: "Only items currently in the Bin can be permanently deleted.",
    };
  }

  const expected = `DELETE ${existing.label}`;
  if (confirmText.trim() !== expected) {
    return {
      success: false,
      message: `Confirmation failed. Please type "${expected}" exactly.`,
    };
  }

  const { error: hardDeleteError } = await adminClient
    .from("navbar_items")
    .delete()
    .eq("key", key);

  if (hardDeleteError) {
    return { success: false, message: hardDeleteError.message };
  }

  await logNavAudit(user.id, "PERMANENT_DELETE_NAV_ITEM", {
    message: `Permanently deleted navbar menu "${existing.label}" from Bin.`,
    key,
    label: existing.label,
  });

  revalidateNavigation();
  const refreshed = await loadAllAdminNavItems();

  return {
    success: true,
    message: `"${existing.label}" has been permanently deleted.`,
    items: refreshed.items,
  };
}

export async function updateAboutSubmenuLabel(rawLabel: string): Promise<{
  success: boolean;
  message: string;
  item?: ManagedRouteEntry;
}> {
  const { user, error } = await requireSuperAdmin();
  if (error || !user) return { success: false, message: error || "Unauthorized" };

  const cleanedLabel = rawLabel.replace(/[\r\n\t]+/g, " ").trim();
  if (!cleanedLabel) {
    return { success: false, message: "Menu name cannot be empty." };
  }
  if (cleanedLabel.length > NAV_LABEL_MAX_LENGTH) {
    return {
      success: false,
      message: `Menu name must be ${NAV_LABEL_MAX_LENGTH} characters or fewer.`,
    };
  }

  const adminClient = getServiceClient();
  const { data: devRow } = await adminClient
    .from("navbar_items")
    .select("label")
    .eq("key", "developments")
    .maybeSingle();

  const devSlug = devRow?.label
    ? resolveManagedRouteFromLabel("developments", devRow.label).slug
    : DEFAULT_MANAGED_ROUTES.developments.slug;

  const validation = validateManagedRouteRename(
    "about-us",
    cleanedLabel,
    devSlug
  );
  if (!validation.valid) {
    return { success: false, message: validation.message };
  }

  const existingEntry = await readAboutSubmenuEntry(adminClient);
  const nextEntry = validation.entry;

  if (
    existingEntry.label === nextEntry.label &&
    existingEntry.href === nextEntry.href
  ) {
    return { success: true, message: "No changes made.", item: existingEntry };
  }

  const { error: upsertError } = await adminClient
    .from("system_settings")
    .upsert(
      {
        key: NAV_SUBMENU_ABOUT_SETTING_KEY,
        value: {
          label: nextEntry.label,
          slug: nextEntry.slug,
          href: nextEntry.href,
        },
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

  if (upsertError) {
    return { success: false, message: upsertError.message };
  }

  // Sync About Us Studio page title & auto-generated SEO meta title unless customized
  try {
    const { data: aboutPage } = await adminClient
      .from("site_pages")
      .select("slug, title, seo_meta_title, draft_seo_meta_title")
      .eq("slug", "about-us")
      .maybeSingle();

    if (aboutPage) {
      const autoTitles = new Set([
        "",
        "About Us",
        "About Us | KaizenHR",
        existingEntry.label,
        `${existingEntry.label} | KaizenHR`,
      ]);
      const sitePageUpdate: {
        title: string;
        seo_meta_title?: string;
        draft_seo_meta_title?: string;
      } = { title: nextEntry.label };

      const currentSeo = (aboutPage.seo_meta_title ?? "").trim();
      if (autoTitles.has(currentSeo)) {
        sitePageUpdate.seo_meta_title = nextEntry.label;
      }
      const currentDraftSeo = (aboutPage.draft_seo_meta_title ?? "").trim();
      if (autoTitles.has(currentDraftSeo)) {
        sitePageUpdate.draft_seo_meta_title = nextEntry.label;
      }

      await adminClient
        .from("site_pages")
        .update(sitePageUpdate)
        .eq("slug", "about-us");
    }
  } catch {
    // Optional site_pages sync; system_settings remains authoritative
  }

  await logNavAudit(user.id, "RENAME_NAV_ITEM", {
    message: `Renamed Company dropdown page "${existingEntry.label}" to "${nextEntry.label}".`,
    key: "about-us",
    old_label: existingEntry.label,
    new_label: nextEntry.label,
    old_href: existingEntry.href,
    new_href: nextEntry.href,
    syncs_footer: true,
  });

  revalidateNavigation([existingEntry.href, nextEntry.href]);

  return {
    success: true,
    message: `Updated "${existingEntry.label}" to "${nextEntry.label}" (${nextEntry.href}).`,
    item: nextEntry,
  };
}
