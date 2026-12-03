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

  if (section !== routes.blogArticles.slug && section !== "blog-articles") {
    return { title: "Post Not Found | KaizenHR" };
  }

  const data = await getPublishedPostWithBlocks(slug, "blog");
  return buildPublishedPostMetadata(data);
}

export default async function ResourceArticlePage({
  params,
}: {
  params: Promise<{ section: string; slug: string }>;
}) {
  const { section, slug } = await params;
  const routes = await getPublicManagedRoutes();

  if (
    section === "blog-articles" &&
    routes.blogArticles.slug !== "blog-articles"
  ) {
    redirect(`${routes.blogArticles.href}/${slug}`);
  }

  if (section !== routes.blogArticles.slug) {
    notFound();
  }

  const data = await getPublishedPostWithBlocks(slug, "blog");

  return (
    <BlogPostLayout
      slug={slug}
      category="blog"
      initialPost={(data?.post as never) || null}
      initialBlocks={(data?.blocks as never) || []}
      backHref={routes.blogArticles.href}
      backLabel={routes.blogArticles.label}
    />
  );
}
