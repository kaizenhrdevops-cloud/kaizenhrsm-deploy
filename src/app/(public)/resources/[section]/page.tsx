import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PostListingPage from "@/components/blog/PostListingPage";
import { getPublicManagedRoutes } from "@/lib/nav-items";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;
  const routes = await getPublicManagedRoutes();

  if (section !== routes.blogArticles.slug && section !== "blog-articles") {
    return { title: "Not Found" };
  }

  return {
    title: routes.blogArticles.label,
    description:
      "Explore HR trends, payroll best practices, workplace compliance, and software insights to elevate your organization.",
  };
}

export default async function ResourcesSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const routes = await getPublicManagedRoutes();

  if (
    section === "blog-articles" &&
    routes.blogArticles.slug !== "blog-articles"
  ) {
    redirect(routes.blogArticles.href);
  }

  if (section !== routes.blogArticles.slug) {
    notFound();
  }

  return (
    <PostListingPage
      category="blog"
      title={routes.blogArticles.label}
      basePath={routes.blogArticles.href}
      emptyMessage="There are no blog articles published yet. Check back soon!"
      emptyActionHref="/company/contact-us"
      emptyActionLabel="Contact Us"
    />
  );
}
