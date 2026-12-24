// src/lib/nav-items.ts
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { getServiceClient } from "@/lib/supabase-admin";
import { PUBLIC_NAV_TAG } from "@/lib/cache-tags";
import {
  DEFAULT_NAV_ITEMS,
  type DropdownKey,
  type FooterSectionKey,
  type NavItemKey,
  type NavItemType,
  type PublicNavItem,
} from "@/data/navbar-defaults";
import {
  DEFAULT_MANAGED_ROUTES,
  NAV_SUBMENU_ABOUT_SETTING_KEY,
  resolveManagedRouteFromLabel,
  type PublicManagedRoutes,
} from "@/lib/nav-routes";
import {
  DEFAULT_RESOURCE_SUBMENU_VISIBILITY,
  type ResourceSubmenuVisibility,
} from "@/data/submenus";
import {
  NAV_RESOURCES_SUBMENU_SETTING_KEY,
  hasVisibleResourceSubmenu,
  normalizeResourceSubmenuVisibility,
} from "@/lib/resource-submenus";

type NavFetchBundle = {
  items: PublicNavItem[];
  routes: PublicManagedRoutes;
  resourceVisibility: ResourceSubmenuVisibility;
};

function parseAboutSettingLabel(rawValue: unknown): string {
  if (!rawValue) return DEFAULT_MANAGED_ROUTES.aboutUs.label;
  let obj: unknown = rawValue;
  if (typeof rawValue === "string") {
    try {
      obj = JSON.parse(rawValue);
    } catch {
      const s = rawValue.trim();
      return s || DEFAULT_MANAGED_ROUTES.aboutUs.label;
    }
  }
  if (obj && typeof obj === "object" && "label" in obj) {
    const lbl = String((obj as { label?: unknown }).label || "").trim();
    if (lbl) return lbl;
  }
  return DEFAULT_MANAGED_ROUTES.aboutUs.label;
}

const fetchNavigationBundle = unstable_cache(
  async (): Promise<NavFetchBundle> => {
    const supabase = getServiceClient();

    const [
      { data, error },
      { data: aboutRow },
      { data: resourcesRow },
    ] = await Promise.all([
      supabase
        .from("navbar_items")
        .select(
          "key, label, item_type, href, dropdown_key, footer_section, order_index, is_visible, deleted_at"
        )
        .order("order_index", { ascending: true }),
      supabase
        .from("system_settings")
        .select("value")
        .eq("key", NAV_SUBMENU_ABOUT_SETTING_KEY)
        .maybeSingle(),
      supabase
        .from("system_settings")
        .select("value")
        .eq("key", NAV_RESOURCES_SUBMENU_SETTING_KEY)
        .maybeSingle(),
    ]);

    if (error) {
      throw new Error(error.message);
    }

    const resourceVisibility = normalizeResourceSubmenuVisibility(
      resourcesRow?.value
    );
    const showResourcesMenu = hasVisibleResourceSubmenu(resourceVisibility);

    const allRows = data ?? [];
    const blogRow = allRows.find((r) => r.key === "blog-articles");
    const devRow = allRows.find((r) => r.key === "developments");

    const blogRoute = resolveManagedRouteFromLabel(
      "blog-articles",
      blogRow?.label || DEFAULT_MANAGED_ROUTES.blogArticles.label
    );
    const devRoute = resolveManagedRouteFromLabel(
      "developments",
      devRow?.label || DEFAULT_MANAGED_ROUTES.developments.label
    );
    const aboutRoute = resolveManagedRouteFromLabel(
      "about-us",
      parseAboutSettingLabel(aboutRow?.value),
      devRoute.slug
    );

    const visibleItems: PublicNavItem[] = allRows
      .filter((row) => row.is_visible && !row.deleted_at)
      .filter((row) => showResourcesMenu || row.key !== "resources")
      .map((row) => {
        const key = row.key as NavItemKey;
        const resolvedHref =
          key === "blog-articles"
            ? blogRoute.href
            : key === "developments"
              ? devRoute.href
              : row.href;
        return {
          key,
          label: row.label,
          item_type: row.item_type as NavItemType,
          href: resolvedHref,
          dropdown_key: row.dropdown_key as DropdownKey | null,
          footer_section: row.footer_section as FooterSectionKey | null,
          order_index: row.order_index,
        };
      });

    return {
      items: visibleItems,
      routes: {
        blogArticles: blogRoute,
        developments: devRoute,
        aboutUs: aboutRoute,
      },
      resourceVisibility,
    };
  },
  ["public-nav-bundle"],
  { revalidate: 3600, tags: [PUBLIC_NAV_TAG] }
);

const getNavigationBundle = cache(async (): Promise<NavFetchBundle> => {
  try {
    return await fetchNavigationBundle();
  } catch (err) {
    console.error(
      "Failed to load navbar_items, falling back to defaults:",
      err
    );
    return {
      items: DEFAULT_NAV_ITEMS,
      routes: DEFAULT_MANAGED_ROUTES,
      resourceVisibility: DEFAULT_RESOURCE_SUBMENU_VISIBILITY,
    };
  }
});

/**
 * Request-memoized public navbar items distributed from (public)/layout.tsx
 * via NavProvider so Navbar, DesktopDropdowns, MobileMenu, and Footer share
 * a single cached read with zero client waterfalls.
 */
export const getPublicNavItems = cache(
  async function getPublicNavItems(): Promise<PublicNavItem[]> {
    const bundle = await getNavigationBundle();
    return bundle.items;
  }
);

/**
 * Dynamic titles and URLs for the 3 admin-renamable routes
 * (/resources/..., /company/developments->..., /company/about-us->...).
 */
export const getPublicManagedRoutes = cache(
  async function getPublicManagedRoutes(): Promise<PublicManagedRoutes> {
    const bundle = await getNavigationBundle();
    return bundle.routes;
  }
);

/**
 * Visibility flags for the static Resources submenu items (Brochure and
 * HR Checklist), stored in system_settings and distributed alongside nav items.
 */
export const getPublicResourceSubmenuVisibility = cache(
  async function getPublicResourceSubmenuVisibility(): Promise<ResourceSubmenuVisibility> {
    const bundle = await getNavigationBundle();
    return bundle.resourceVisibility;
  }
);
