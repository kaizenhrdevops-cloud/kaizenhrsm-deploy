// src/lib/nav-routes.ts

export type ManagedNavRouteKey = "blog-articles" | "developments" | "about-us";

export type ManagedRouteEntry = {
  key: ManagedNavRouteKey;
  label: string;
  slug: string;
  href: string;
};

export type PublicManagedRoutes = {
  blogArticles: ManagedRouteEntry;
  developments: ManagedRouteEntry;
  aboutUs: ManagedRouteEntry;
};

export const NAV_SUBMENU_ABOUT_SETTING_KEY = "nav_submenu_about_us";

export const DEFAULT_MANAGED_ROUTES: PublicManagedRoutes = {
  blogArticles: {
    key: "blog-articles",
    label: "Blog & Articles",
    slug: "blog-articles",
    href: "/resources/blog-articles",
  },
  developments: {
    key: "developments",
    label: "Developments",
    slug: "developments",
    href: "/company/developments",
  },
  aboutUs: {
    key: "about-us",
    label: "About Us",
    slug: "about-us",
    href: "/company/about-us",
  },
};

export const RESERVED_RESOURCE_SLUGS = new Set(["hr-checklist", "labour-law"]);
export const RESERVED_COMPANY_SLUGS = new Set(["careers", "contact-us"]);

export function slugifyNavSegment(label: string, fallback: string): string {
  const slug = label
    .toLowerCase()
    .trim()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return slug || fallback;
}

export function validateManagedRouteRename(
  key: ManagedNavRouteKey,
  label: string,
  otherCompanySlug?: string
):
  | { valid: true; entry: ManagedRouteEntry }
  | { valid: false; message: string } {
  if (key === "blog-articles") {
    const slug = slugifyNavSegment(label, "blog-articles");
    if (RESERVED_RESOURCE_SLUGS.has(slug)) {
      return {
        valid: false,
        message: `The URL "/resources/${slug}" is already used by another Resources page. Please choose another name.`,
      };
    }
    return {
      valid: true,
      entry: {
        key,
        label,
        slug,
        href: `/resources/${slug}`,
      },
    };
  }

  const fallback = key === "developments" ? "developments" : "about-us";
  const slug = slugifyNavSegment(label, fallback);
  if (RESERVED_COMPANY_SLUGS.has(slug)) {
    return {
      valid: false,
      message: `The URL "/company/${slug}" is already used by another Company page. Please choose another name.`,
    };
  }
  if (otherCompanySlug && slug === otherCompanySlug) {
    return {
      valid: false,
      message: `The URL "/company/${slug}" is already used by the other Company menu. Please choose a distinct name.`,
    };
  }
  return {
    valid: true,
    entry: {
      key,
      label,
      slug,
      href: `/company/${slug}`,
    },
  };
}

export function resolveManagedRouteFromLabel(
  key: ManagedNavRouteKey,
  label: string,
  otherCompanySlug?: string
): ManagedRouteEntry {
  const res = validateManagedRouteRename(key, label, otherCompanySlug);
  if (res.valid) return res.entry;
  const fallback =
    key === "blog-articles"
      ? DEFAULT_MANAGED_ROUTES.blogArticles
      : key === "developments"
        ? DEFAULT_MANAGED_ROUTES.developments
        : DEFAULT_MANAGED_ROUTES.aboutUs;
  if (key !== "blog-articles" && otherCompanySlug === fallback.slug) {
    const altSlug = `${fallback.slug}-page`;
    return { key, label, slug: altSlug, href: `/company/${altSlug}` };
  }
  return { ...fallback, label };
}

export function resolveCompanySubmenus<
  T extends { path: string; name: string },
>(submenus: readonly T[], aboutRoute: ManagedRouteEntry): T[] {
  return submenus.map((item) =>
    item.path === "/company/about-us"
      ? { ...item, name: aboutRoute.label, path: aboutRoute.href }
      : item
  );
}
