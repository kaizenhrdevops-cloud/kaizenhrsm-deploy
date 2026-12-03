import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { getPublicManagedRoutes } from "@/lib/nav-items";

export const revalidate = 3600;

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://kaizenhrms.com";

const BASE_STATIC_ROUTES = [
  "/",
  "/company/contact-us",
  "/company/careers",
  "/resources/hr-checklist",
  "/resources/labour-law",
];

// HRMS module URLs come from the CMS (published only). Static page files,
// where they still exist, serve the same URLs — see docs/hrms-cms.md.

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = await getPublicManagedRoutes();
  const staticRoutes = [
    ...BASE_STATIC_ROUTES,
    routes.aboutUs.href,
    routes.developments.href,
    routes.blogArticles.href,
  ];
  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "/" ? "daily" : "weekly",
    priority: route === "/" ? 1 : 0.7,
  }));

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { data: posts } = await supabase
      .from("posts")
      .select("slug, category, updated_at, published_at")
      .eq("status", "published")
      .in("category", ["blog", "development"])
      .limit(500);

    const postEntries: MetadataRoute.Sitemap = (posts || [])
      .filter((p) => p.slug)
      .map((p) => ({
        // Canonical home differs per category: blog lives under resources,
        // development updates under company. Mapping everything to the blog
        // path indexed developments at URLs that 404.
        url: `${SITE_URL}${
          p.category === "development"
            ? routes.developments.href
            : routes.blogArticles.href
        }/${p.slug}`,
        lastModified: p.updated_at
          ? new Date(p.updated_at)
          : p.published_at
            ? new Date(p.published_at)
            : new Date(),
        changeFrequency: "monthly",
        priority: 0.6,
      }));

    const { data: modules } = await supabase
      .from("hrms_modules")
      .select("slug, updated_at")
      .eq("status", "published")
      .limit(100);

    const moduleEntries: MetadataRoute.Sitemap = (modules || [])
      .filter((m) => m.slug)
      .map((m) => ({
        url: `${SITE_URL}/hrms/${m.slug}`,
        lastModified: m.updated_at ? new Date(m.updated_at) : new Date(),
        changeFrequency: "weekly",
        priority: 0.7,
      }));

    return [...staticEntries, ...postEntries, ...moduleEntries];
  } catch {
    return staticEntries;
  }
}
