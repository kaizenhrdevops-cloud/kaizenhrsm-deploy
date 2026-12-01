// src/app/admin/blog/posts-client.tsx
"use client";

import { useState, useMemo, useEffect } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/client";
import {
  PlusCircle,
  Pencil,
  Trash2,
  FileText,
  Rocket,
  Send,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  Check,
} from "lucide-react";
import ConfirmDeleteModal from "@/components/shared/ConfirmDeleteModal";
import { createPost, deletePost } from "../posts/actions";
import ConfirmSendModal from "./ConfirmSendModal";

export type PostWithAuthor = {
  id: string;
  title: string | null;
  slug: string | null;
  category: string | null;
  status: string | null;
  published_at: string | null;
  author_id: string | null;
  newsletter_sent_at: string | null;
  excerpt: string | null;
  featured_image: string | null;
  author: {
    full_name: string | null;
    email: string | null;
  } | null;
};

const ITEMS_PER_PAGE = 10;

export default function PostsClient({ posts }: { posts: PostWithAuthor[] }) {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState<PostWithAuthor | null>(null);

  const [activeTab, setActiveTab] = useState<"all" | "myPosts">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);

  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [postToSend, setPostToSend] = useState<PostWithAuthor | null>(null);

  const supabase = getBrowserClient();

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setCurrentUserId(user?.id || null);

      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();
        setCurrentUserRole(profile?.role || null);
      }
    };
    void getUser();
  }, [supabase]);

  const handleCreatePost = async (category: "blog" | "development") => {
    setIsCreating(true);
    const result = await createPost(category);
    if (result.success && result.postId) {
      router.push(`/admin/editor/${result.postId}`);
    } else {
      toast.error(result.message || "Failed to create post.");
      setIsCreating(false);
    }
  };

  const handleOpenDeleteModal = (post: PostWithAuthor) => {
    setPostToDelete(post);
    setIsDeleteModalOpen(true);
  };

  const handleOpenSendModal = (post: PostWithAuthor) => {
    setPostToSend(post);
    setIsSendModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!postToDelete) return;
    setIsDeleting(true);
    const result = await deletePost(postToDelete.id);
    if (!result.success) {
      toast.error(result.message || "Failed to delete post.");
    } else {
      toast.success("Post deleted.");
      router.refresh();
    }
    setIsDeleting(false);
    setIsDeleteModalOpen(false);
    setPostToDelete(null);
  };

  const stats = useMemo(() => {
    const total = posts.length;
    const published = posts.filter((p) => p.status === "published").length;
    const drafts = posts.filter((p) => p.status === "draft").length;
    const myCount = posts.filter((p) => p.author_id === currentUserId).length;
    return { total, published, drafts, myCount };
  }, [posts, currentUserId]);

  const filteredPosts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return posts.filter((post) => {
      if (activeTab === "myPosts" && post.author_id !== currentUserId) {
        return false;
      }
      if (statusFilter !== "all" && post.status !== statusFilter) return false;
      if (categoryFilter !== "all" && post.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const authorText =
        `${post.author?.full_name || ""} ${post.author?.email || ""}`.toLowerCase();
      return (
        (post.title || "").toLowerCase().includes(q) ||
        (post.slug || "").toLowerCase().includes(q) ||
        (post.category || "").toLowerCase().includes(q) ||
        authorText.includes(q)
      );
    });
  }, [
    posts,
    activeTab,
    currentUserId,
    statusFilter,
    categoryFilter,
    searchTerm,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPosts.length / ITEMS_PER_PAGE)
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, statusFilter, categoryFilter, searchTerm, posts]);

  const paginatedPosts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredPosts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredPosts, currentPage]);

  const showingFrom =
    filteredPosts.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const showingTo = Math.min(currentPage * ITEMS_PER_PAGE, filteredPosts.length);

  return (
    <div className="space-y-6 max-w-6xl">
      {/* OVERVIEW HEADER CARD (NavigationManager Style) */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Blog &amp; Development Posts
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Create, edit, publish, and dispatch newsletter broadcasts for
              website articles.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleCreatePost("blog")}
              disabled={isCreating}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
            >
              <PlusCircle size={15} />
              <span>New Blog Post</span>
            </button>
            <button
              type="button"
              onClick={() => handleCreatePost("development")}
              disabled={isCreating}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
            >
              <PlusCircle size={15} />
              <span>New Development Post</span>
            </button>
          </div>
        </div>

        {/* Status Summary Strip */}
        <div className="px-5 py-3 bg-teal-50/40 dark:bg-teal-950/20 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-teal-900 dark:text-teal-200 mr-1">
            Summary:
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-medium border bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700">
            Total: <strong>{stats.total}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-medium border bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/60">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Published: <strong>{stats.published}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-medium border bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/60">
            Drafts: <strong>{stats.drafts}</strong>
          </span>
        </div>
      </div>

      {/* SEGMENTED PILL TABS + FILTERS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 self-start">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
              activeTab === "all"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            All Posts ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("myPosts")}
            className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
              activeTab === "myPosts"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            My Posts ({stats.myCount})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-1.5 text-xs font-semibold border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-1.5 text-xs font-semibold border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
          >
            <option value="all">All Categories</option>
            <option value="blog">Blog</option>
            <option value="development">Development</option>
          </select>

          <div className="relative sm:w-60">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search posts..."
              className="w-full pl-9 pr-8 py-1.5 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* UNIFIED LIST CARD (NavigationManager exact row language) */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="divide-y divide-slate-100 dark:divide-slate-700">
          {paginatedPosts.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No posts found matching your filters.
            </div>
          ) : (
            paginatedPosts.map((post, idx) => {
              const isPublished = post.status === "published";
              const isDev = post.category === "development";
              const rowNumber = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1;
              const authorLabel =
                post.author?.full_name || post.author?.email || "Unknown";

              return (
                <div
                  key={post.id}
                  className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                    !isPublished
                      ? "bg-slate-50/70 dark:bg-slate-900/30"
                      : "hover:bg-slate-50/50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  {/* Left: Index + Icon + Title & Metadata Pills */}
                  <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1">
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center">
                        {rowNumber}
                      </span>
                      <div
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                          isDev
                            ? "bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800 text-purple-600 dark:text-purple-300"
                            : "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-300"
                        }`}
                      >
                        {isDev ? <Rocket size={16} /> : <FileText size={16} />}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => router.push(`/admin/editor/${post.id}`)}
                          className="text-left text-base font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer truncate max-w-full"
                        >
                          {post.title || "Untitled Post"}
                        </button>

                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            isPublished
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                          }`}
                        >
                          {isPublished ? "Published" : "Draft"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span
                          className={`px-2 py-0.5 rounded font-medium capitalize ${
                            isDev
                              ? "bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300"
                              : "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                          }`}
                        >
                          {post.category || "Blog"}
                        </span>

                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 font-medium">
                          By {authorLabel}
                        </span>

                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 font-medium">
                          {post.published_at
                            ? `Published ${new Date(post.published_at).toLocaleDateString("en-GB")}`
                            : "Not Published"}
                        </span>

                        {post.newsletter_sent_at && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 font-medium">
                            <Check size={11} />
                            Newsletter Sent{" "}
                            {new Date(
                              post.newsletter_sent_at
                            ).toLocaleDateString("en-GB")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Standardized NavigationManager Tinted Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 pl-10 sm:pl-0">
                    <button
                      type="button"
                      onClick={() => router.push(`/admin/editor/${post.id}`)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <Pencil size={13} />
                      Edit
                    </button>

                    {currentUserRole === "super_admin" && isPublished && (
                      <button
                        type="button"
                        onClick={() => handleOpenSendModal(post)}
                        disabled={Boolean(post.newsletter_sent_at)}
                        title={
                          post.newsletter_sent_at
                            ? `Sent on ${new Date(post.newsletter_sent_at).toLocaleDateString("en-GB")}`
                            : "Schedule or send newsletter"
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <Send size={13} />
                        {post.newsletter_sent_at ? "Sent" : "Newsletter"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenDeleteModal(post)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer & Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {filteredPosts.length === 0
              ? "0 posts"
              : `Showing ${showingFrom}–${showingTo} of ${filteredPosts.length}`}
          </span>

          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="font-semibold tabular-nums">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Post"
        message={`Are you sure you want to permanently delete "${
          postToDelete?.title || "this post"
        }"? This action cannot be undone.`}
        isDeleting={isDeleting}
      />

      {isSendModalOpen && (
        <ConfirmSendModal
          isOpen={isSendModalOpen}
          onClose={() => setIsSendModalOpen(false)}
          post={postToSend}
          onSendComplete={() => {
            setIsSendModalOpen(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
