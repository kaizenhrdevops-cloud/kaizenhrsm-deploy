import { cache } from "react";
import type { Metadata } from "next";
import { getServiceClient } from "@/lib/supabase-admin";

export const getPublishedPostWithBlocks = cache(
  async (slug: string, category: "blog" | "development") => {
    try {
      const supabase = getServiceClient();
      const { data: postData, error: postError } = await supabase
        .from("posts")
        .select(
          `
          id, title, slug, excerpt, featured_image, published_at, updated_at, author_id,
          seo_meta_title, seo_meta_description, seo_og_image,
          author:profiles!posts_author_id_fkey(full_name, email)
        `
        )
        .eq("slug", slug)
        .eq("category", category)
        .eq("status", "published")
        .single();

      if (postError || !postData) return null;

      const { data: blocksData } = await supabase
        .from("post_blocks")
        .select("id, post_id, type, content, order_index")
        .eq("post_id", postData.id)
        .order("order_index", { ascending: true });

      const rawAuthor = (
        postData as unknown as { author?: unknown }
      ).author;
      const author = Array.isArray(rawAuthor) ? rawAuthor[0] : rawAuthor;

      return {
        post: {
          ...postData,
          author,
        },
        blocks: blocksData || [],
      };
    } catch (err) {
      console.error(`Error loading ${category} post on server:`, err);
      return null;
    }
  }
);

export function buildPublishedPostMetadata(
  data: Awaited<ReturnType<typeof getPublishedPostWithBlocks>>
): Metadata {
  if (!data?.post) {
    return {
      title: "Post Not Found | KaizenHR",
    };
  }

  const { post } = data;
  const image = post.seo_og_image || post.featured_image;
  return {
    title: `${post.seo_meta_title || post.title} | KaizenHR`,
    description: post.seo_meta_description || post.excerpt || undefined,
    openGraph: {
      title: post.seo_meta_title || post.title,
      description: post.seo_meta_description || post.excerpt || undefined,
      images: image ? [image] : [],
    },
  };
}
