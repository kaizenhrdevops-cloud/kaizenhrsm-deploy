import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import BlogPostLayout from "@/components/blog/BlogPostLayout";
import { getPublicManagedRoutes } from "@/lib/nav-items";
import {
  buildPublishedPostMetadata,
  getPublishedPostWithBlocks,
} from "@/lib/published-posts";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string; slug: string }>;
}): Promise<Metadata> {
  const { section, slug } = await params;
  const routes = await getPublicManagedRoutes();

  if (section !== routes.developments.slug && section !== "developments") {
    return { title: "Post Not Found | KaizenHR" };
  }

  const data = await getPublishedPostWithBlocks(slug, "development");
  return buildPublishedPostMetadata(data);
}

export default async function CompanyDevelopmentPostPage({
  params,
}: {
  params: Promise<{ section: string; slug: string }>;
}) {
  const { section, slug } = await params;
  const routes = await getPublicManagedRoutes();

  if (
    section === "developments" &&
    routes.developments.slug !== "developments"
  ) {
    redirect(`${routes.developments.href}/${slug}`);
  }

  if (section !== routes.developments.slug) {
    notFound();
  }

  const data = await getPublishedPostWithBlocks(slug, "development");

  return (
    <BlogPostLayout
      slug={slug}
      category="development"
      initialPost={(data?.post as never) || null}
      initialBlocks={(data?.blocks as never) || []}
      backHref={routes.developments.href}
      backLabel={routes.developments.label}
    />
  );
}
