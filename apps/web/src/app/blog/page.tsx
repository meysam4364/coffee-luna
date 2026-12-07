"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

interface Post {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  featuredImage: string | null;
  publishedAt: string | null;
  viewCount: number;
  author: { id: number; name: string; avatar: string | null };
  categories: { category: { id: number; name: string; slug: string } }[];
  tags: { tag: { id: number; name: string } }[];
  _count: { comments: number };
}

interface Cat {
  id: number;
  name: string;
  slug: string;
  _count: { posts: number };
  children: Cat[];
}

export default function BlogPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Cat[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState("");

  const fetchPosts = async (p = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(p));
      if (catFilter) params.set("categoryId", catFilter);
      const res = await api.get<{
        data: Post[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/blog/posts?${params}`);
      setPosts(res.data);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.totalPages);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts(1);
    api
      .get<Cat[]>("/blog/categories")
      .then(setCategories)
      .catch(() => {});
  }, [catFilter]);


return (
  <>
    <main className="min-h-screen bg-[var(--dk-bg)]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[var(--dk-primary-dark)] via-[var(--dk-primary)] to-[var(--dk-secondary)] text-white">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute -top-32 -right-20 h-96 w-96 rounded-full border-[40px] border-white" />
          <div className="absolute -bottom-48 -left-20 h-96 w-96 rounded-full border-[40px] border-white" />
        </div>

        <div className="dk-container relative py-16 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs sm:text-sm text-white/90 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              مجله و دانشنامه ما
            </span>

            <h1 className="mt-6 text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
             همیشه به‌روز بمانید
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-8 text-white/75 sm:text-base">
              تازه‌ترین مقالات، راهنماهای کاربردی و مطالب خواندنی را
              دنبال کنید و همیشه یک قدم جلوتر باشید.
            </p>

            <div className="mt-8 flex items-center gap-3 text-sm text-white/70">
              <span className="h-px w-10 bg-white/50" />
              <span>مطالب منتخب و تازه‌ترین نوشته‌ها</span>
            </div>
          </div>
        </div>
      </section>

      {/* Blog Content */}
      <section className="dk-container py-8 sm:py-12 lg:py-16">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">

          {/* Sidebar */}
          <aside className="w-full shrink-0 lg:sticky lg:top-24 lg:w-64">
            <div className="overflow-hidden rounded-2xl border border-[var(--dk-border)] bg-white shadow-sm">
              <div className="border-b border-[var(--dk-border)] px-5 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-[var(--dk-text)]">
                    دسته‌بندی مطالب
                  </h3>
                  <span className="rounded-lg bg-[var(--dk-bg)] px-2 py-1 text-xs text-[var(--dk-text-light)]">
                    {categories.length}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--dk-text-light)]">
                  موضوع مورد علاقه‌تان را انتخاب کنید
                </p>
              </div>

              <div className="space-y-1 p-3">
                <button
                  onClick={() => setCatFilter("")}
                  className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-right text-sm transition-all ${
                    !catFilter
                      ? "font-bold text-white shadow-md"
                      : "text-[var(--dk-text)] hover:bg-[var(--dk-bg)]"
                  }`}
                  style={!catFilter ? { background: "var(--dk-primary)" } : {}}
                >
                  <span>همه مطالب</span>
                  {!catFilter && <span>←</span>}
                </button>

                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setCatFilter(String(cat.id))}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-right text-sm transition-all ${
                      catFilter === String(cat.id)
                        ? "font-bold text-white shadow-md"
                        : "text-[var(--dk-text)] hover:bg-[var(--dk-bg)]"
                    }`}
                    style={
                      catFilter === String(cat.id)
                        ? { background: "var(--dk-primary)" }
                        : {}
                    }
                  >
                    <span>{cat.name}</span>
                    <span
                      className={`text-xs ${
                        catFilter === String(cat.id)
                          ? "text-white/70"
                          : "text-[var(--dk-text-light)]"
                      }`}
                    >
                      {cat._count.posts}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 hidden rounded-2xl border border-[var(--dk-border)] bg-white p-5 lg:block">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--dk-bg)] text-[var(--dk-primary)]">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M12 6v6l4 2m5-2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h4 className="font-bold text-[var(--dk-text)]">
                همیشه به‌روز بمانید
              </h4>
              <p className="mt-2 text-xs leading-7 text-[var(--dk-text-light)]">
                مطالب جدید را دنبال کنید و از تازه‌ترین نوشته‌ها باخبر شوید.
              </p>
            </div>
          </aside>

          {/* Posts */}
          <div className="min-w-0 flex-1">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-[var(--dk-primary)]">
                  مجله ما
                </span>
                <h2 className="mt-1 text-xl font-black text-[var(--dk-text)] sm:text-2xl">
                  {catFilter
                    ? categories.find((c) => String(c.id) === catFilter)?.name || "مقالات"
                    : "آخرین مقالات"}
                </h2>
              </div>
              <span className="text-xs text-[var(--dk-text-light)]">
                مطالب برای مطالعه شما
              </span>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="overflow-hidden rounded-2xl border border-[var(--dk-border)] bg-white animate-pulse"
                  >
                    <div className="aspect-[16/10] bg-gray-200" />
                    <div className="space-y-3 p-5">
                      <div className="h-4 w-1/3 rounded bg-gray-200" />
                      <div className="h-5 w-4/5 rounded bg-gray-200" />
                      <div className="h-4 w-full rounded bg-gray-200" />
                      <div className="h-4 w-2/3 rounded bg-gray-200" />
                    </div>
                  </div>
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="rounded-3xl border border-[var(--dk-border)] bg-white px-5 py-20 text-center shadow-sm">
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--dk-bg)]">
                  <svg
                    className="h-10 w-10 text-[var(--dk-text-light)]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-[var(--dk-text)]">
                  هنوز مطلبی منتشر نشده است
                </h3>
                <p className="mt-2 text-sm text-[var(--dk-text-light)]">
                  به‌زودی مطالب جدیدی در این بخش قرار می‌گیرد.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {posts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--dk-border)] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[var(--dk-primary)]/30 hover:shadow-xl"
                  >
                    {/* Image */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-[var(--dk-bg)]">
                      {post.featuredImage ? (
                        <img
                          src={mediaUrl(post.featuredImage)}
                          alt={post.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <svg
                            className="h-14 w-14 text-gray-300"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.5}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-60" />

                      {post.categories?.[0] && (
                        <span className="absolute right-4 top-4 rounded-full border border-white/30 bg-black/35 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md">
                          {post.categories[0].category.name}
                        </span>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="flex flex-1 flex-col p-5">
                      <div className="mb-3 flex flex-wrap gap-2">
                        {post.categories.slice(0, 2).map((c) => (
                          <span
                            key={c.category.id}
                            className="rounded-md bg-[var(--dk-bg)] px-2.5 py-1 text-[10px] font-semibold text-[var(--dk-primary)]"
                          >
                            {c.category.name}
                          </span>
                        ))}
                      </div>

                      <h2 className="mb-3 line-clamp-2 text-base font-extrabold leading-7 text-[var(--dk-text)] transition-colors group-hover:text-[var(--dk-primary)] sm:text-lg">
                        {post.title}
                      </h2>

                      {post.excerpt && (
                        <p className="mb-5 line-clamp-3 text-sm leading-7 text-[var(--dk-text-light)]">
                          {post.excerpt}
                        </p>
                      )}

                      <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--dk-border)] pt-4 text-xs text-[var(--dk-text-light)]">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--dk-bg)] font-bold text-[var(--dk-primary)]">
                            {post.author.name?.charAt(0) || "ن"}
                          </span>
                          <span className="truncate">{post.author.name}</span>
                        </span>

                        <span className="shrink-0">
                          {post.publishedAt
                            ? new Date(post.publishedAt).toLocaleDateString("fa-IR")
                            : ""}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between text-sm font-bold text-[var(--dk-primary)]">
                        <span>مطالعه مقاله</span>
                        <span className="transition-transform duration-300 group-hover:-translate-x-1">
                          ←
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Pagination */}
            {!loading && totalPages > 1 && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={() => fetchPosts(page - 1)}
                  disabled={page <= 1}
                  className="rounded-xl border border-[var(--dk-border)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--dk-text)] transition hover:border-[var(--dk-primary)] hover:text-[var(--dk-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  قبلی
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (p) => (
                    <button
                      key={p}
                      onClick={() => fetchPosts(p)}
                      className={`h-10 w-10 rounded-xl border text-sm font-bold transition-all ${
                        p === page
                          ? "border-transparent text-white shadow-md"
                          : "border-[var(--dk-border)] bg-white text-[var(--dk-text)] hover:border-[var(--dk-primary)] hover:text-[var(--dk-primary)]"
                      }`}
                      style={
                        p === page
                          ? { background: "var(--dk-primary)" }
                          : {}
                      }
                    >
                      {p}
                    </button>
                  )
                )}

                <button
                  onClick={() => fetchPosts(page + 1)}
                  disabled={page >= totalPages}
                  className="rounded-xl border border-[var(--dk-border)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--dk-text)] transition hover:border-[var(--dk-primary)] hover:text-[var(--dk-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  بعدی
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  </>
);

}
