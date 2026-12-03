import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PostListingPage from "@/components/blog/PostListingPage";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FreeformPageRenderer from "@/components/page-builder/FreeformPageRenderer";
import { getPublicManagedRoutes } from "@/lib/nav-items";
import { getPublicSettings } from "@/lib/public-settings";
import { getPublishedAboutPage } from "@/lib/site-pages";
import { buildTokenContext } from "@/data/about-us-defaults";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;
  const routes = await getPublicManagedRoutes();

  if (section === routes.developments.slug || section === "developments") {
    return {
      title: routes.developments.label,
      description:
        "Discover our latest module releases, technological milestones, and platform enhancements designed for modern HR.",
    };
  }

  if (section === routes.aboutUs.slug || section === "about-us") {
    const page = await getPublishedAboutPage();
    const rawMeta = (page.seo.metaTitle || "").trim();
    const isDefaultAboutSeo =
      !rawMeta ||
      rawMeta === "About Us" ||
      rawMeta === "About Us | KaizenHR";
    const title = isDefaultAboutSeo ? routes.aboutUs.label : rawMeta;
    const description =
      page.seo.metaDescription ||
      "From a pioneering idea to Malaysia's most comprehensive HR solution.";
    const ogImage = page.seo.ogImage || "/images/hrsm-modules/mobile_app.png";

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: routes.aboutUs.href,
        images: [{ url: ogImage }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImage],
      },
    };
  }

  return { title: "Not Found | KaizenHR" };
}

export default async function CompanySectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const routes = await getPublicManagedRoutes();

  if (
    section === "developments" &&
    routes.developments.slug !== "developments"
  ) {
    redirect(routes.developments.href);
  }

  if (section === "about-us" && routes.aboutUs.slug !== "about-us") {
    redirect(routes.aboutUs.href);
  }

  if (section === routes.developments.slug) {
    return (
      <PostListingPage
        category="development"
        title={routes.developments.label}
        basePath={routes.developments.href}
        emptyMessage="There are no development updates published yet. Check back soon!"
        emptyActionHref="/company/contact-us"
        emptyActionLabel="Contact Us"
      />
    );
  }

  if (section === routes.aboutUs.slug) {
    const [page, settings] = await Promise.all([
      getPublishedAboutPage(),
      getPublicSettings().catch(() => ({})),
    ]);
    const tokenCtx = buildTokenContext(settings);

    return (
      <div className="min-h-screen">
        <Navbar />
        <main>
          <FreeformPageRenderer doc={page.doc} tokenCtx={tokenCtx} />
        </main>
        <Footer />
      </div>
    );
  }

  notFound();
}
