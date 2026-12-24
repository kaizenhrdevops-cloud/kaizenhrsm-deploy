// src/lib/resource-submenus.ts
import {
  DEFAULT_RESOURCE_SUBMENU_VISIBILITY,
  resourcesSubmenus,
  type ResourceSubmenuKey,
  type ResourceSubmenuItem,
  type ResourceSubmenuVisibility,
} from "@/data/submenus";

export const NAV_RESOURCES_SUBMENU_SETTING_KEY = "nav_submenu_resources";

export const RESOURCE_SUBMENU_KEYS: readonly ResourceSubmenuKey[] = [
  "brochure",
  "hr-checklist",
];

function parseBooleanSetting(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return null;
}

/**
 * Accepts either a plain object or a JSON-encoded object stored in
 * system_settings and resolves every known Resources item to a boolean.
 */
export function normalizeResourceSubmenuVisibility(
  raw: unknown
): ResourceSubmenuVisibility {
  const visibility: ResourceSubmenuVisibility = {
    ...DEFAULT_RESOURCE_SUBMENU_VISIBILITY,
  };
  if (!raw) return visibility;

  let parsed: unknown = raw;
  // system_settings values can be objects or stringified JSON (occasionally
  // double-encoded by older save paths), so unwrap up to two string layers.
  for (let depth = 0; depth < 2 && typeof parsed === "string"; depth += 1) {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return visibility;
    }
  }

  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    const record = parsed as Record<string, unknown>;
    for (const key of RESOURCE_SUBMENU_KEYS) {
      const value = parseBooleanSetting(record[key]);
      if (value !== null) visibility[key] = value;
    }
  }

  return visibility;
}

export function hasVisibleResourceSubmenu(
  visibility: ResourceSubmenuVisibility
): boolean {
  return RESOURCE_SUBMENU_KEYS.some((key) => visibility[key]);
}

export function filterVisibleResourceSubmenus(
  visibility: ResourceSubmenuVisibility
): ResourceSubmenuItem[] {
  return resourcesSubmenus.filter((item) => visibility[item.key]);
}
