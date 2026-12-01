"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";

interface Post {
  id: number;
  title: string;
  slug: string;
  content: string | null;
  excerpt: string | null;
  featuredImage: string | null;
  publishedAt: string | null;
  viewCount: number;
  metaTitle: string | null;
  metaDesc: string | null;
  author: { id: number; name: string; avatar: string | null };
  categories: { category: { id: number; name: string; slug: string } }[];
  tags: { tag: { id: number; name: string } }[];
  _count: { comments: number };
}

interface Comment {
  id: number;
  content: string;
  name: string | null;
  createdAt: string;
  user: { id: number; name: string; avatar: string | null } | null;
  replies: Comment[];
}

export default function BlogPostClient({ slug }: { slug: string }) {
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentForm, setCommentForm] = useState({
    name: "",
    email: "",
    content: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .get<Post>(`/blog/posts/${slug}`)
      .then(setPost)
      .catch(() => {})
      .finally(() => setLoading(false));

    api
      .get<{ data: Comment[] }>(`/blog/posts/${slug}/comments`)
      .then((res) => setComments(res.data))
      .catch(() => {});
  }, [slug]);

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentForm.content.trim()) return;
    setSubmitting(true);
    try {
      await api.post("/blog/comments", {
        postId: post!.id,
        content: commentForm.content,
        name: commentForm.name || undefined,
        email: commentForm.email || undefined,
      });
      setSubmitted(true);
      setCommentForm({ name: "", email: "", content: "" });
    } catch {
      alert("خطا در ثبت نظر");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <>
      
        <main className="min-h-screen">
          <div className="dk-container py-12">
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="h-8 bg-gray-200 rounded w-3/4 animate-pulse" />
              <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse" />
              <div className="aspect-[16/9] bg-gray-200 rounded-xl animate-pulse" />
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-4 bg-gray-200 rounded animate-pulse"
                    style={{ width: `${70 + Math.random() * 30}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </main>
    
      </>
    );
  }

  if (!post) {
    return (
      <>
     
        <main className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <p className="text-[var(--dk-text-light)]">
              مطلب مورد نظر یافت نشد.
            </p>
            <Link
              href="/blog"
              className="text-[var(--dk-primary)] mt-2 inline-block"
            >
              بازگشت به وبلاگ
            </Link>
          </div>
        </main>
      
      </>
    );
  }


return (
  <main className="min-h-screen bg-[var(--dk-bg)]">
    <article className="dk-container px-4 sm:px-6 py-6 sm:py-10 lg:py-14">
      <div className="max-w-4xl mx-auto">

        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[var(--dk-text-light)] mb-7">
          <Link href="/" className="hover:text-[var(--dk-primary)] transition-colors">
            خانه
          </Link>
          <span className="opacity-40">/</span>
          <Link href="/blog" className="hover:text-[var(--dk-primary)] transition-colors">
            وبلاگ
          </Link>
          {post.categories.length > 0 && (
            <>
              <span className="opacity-40">/</span>
              <Link
                href={`/blog?categoryId=${post.categories[0].category.id}`}
                className="hover:text-[var(--dk-primary)] transition-colors"
              >
                {post.categories[0].category.name}
              </Link>
            </>
          )}
        </nav>

        {/* Article Header */}
        <header className="mb-8 sm:mb-10">
          <div className="flex flex-wrap gap-2 mb-5">
            {post.categories.map((c) => (
              <Link
                key={c.category.id}
                href={`/blog?categoryId=${c.category.id}`}
                className="inline-flex items-center rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold bg-[var(--dk-primary)]/10 text-[var(--dk-primary)] hover:bg-[var(--dk-primary)] hover:text-white transition-all"
              >
                {c.category.name}
              </Link>
            ))}
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-black leading-[1.8] sm:leading-[1.6] text-[var(--dk-text)] mb-6">
            {post.title}
          </h1>

          {/* Meta Information */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs sm:text-sm text-[var(--dk-text-light)] border-y border-[var(--dk-border)] py-4">
            <div className="flex items-center gap-2">
              <span className="w-9 h-9 rounded-full bg-[var(--dk-primary)]/10 text-[var(--dk-primary)] flex items-center justify-center font-bold">
                {post.author.name?.charAt(0) || "ن"}
              </span>
              <div>
                <span className="block text-[10px] opacity-70">نویسنده</span>
                <span className="font-semibold text-[var(--dk-text)]">
                  {post.author.name}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-lg">📅</span>
              <div>
                <span className="block text-[10px] opacity-70">تاریخ انتشار</span>
                <span className="font-medium">
                  {post.publishedAt
                    ? new Date(post.publishedAt).toLocaleDateString("fa-IR")
                    : "نامشخص"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-lg">👁</span>
              <div>
                <span className="block text-[10px] opacity-70">بازدید</span>
                <span className="font-medium">
                  {post.viewCount.toLocaleString("fa-IR")}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Featured Image */}
        {post.featuredImage && (
          <div className="relative w-full aspect-[16/9] rounded-2xl sm:rounded-3xl overflow-hidden mb-9 sm:mb-12 shadow-lg bg-[var(--dk-bg)]">
            <img
              src={mediaUrl(post.featuredImage)}
              alt={post.title}
              className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.02]"
            />
          </div>
        )}

        {/* Article Content Card */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-sm border border-[var(--dk-border)]">

          {/* Excerpt */}
          {post.excerpt && (
            <div className="relative bg-[var(--dk-primary)]/[0.06] rounded-xl sm:rounded-2xl p-5 sm:p-6 mb-8">
              <div className="absolute right-0 top-4 bottom-4 w-1 rounded-l-full bg-[var(--dk-primary)]" />
              <p className="text-sm sm:text-base lg:text-lg leading-9 font-medium text-[var(--dk-text)]">
                {post.excerpt}
              </p>
            </div>
          )}

          {/* Main Content */}
          <div
            className="
              prose prose-sm sm:prose-base lg:prose-lg
              max-w-none
              leading-9
              text-[var(--dk-text)]
              prose-headings:font-bold
              prose-headings:leading-relaxed
              prose-headings:text-[var(--dk-text)]
              prose-p:leading-9
              prose-p:my-5
              prose-a:text-[var(--dk-primary)]
              prose-a:no-underline
              hover:prose-a:underline
              prose-img:rounded-xl
              prose-img:mx-auto
              prose-img:max-w-full
              prose-blockquote:border-r-4
              prose-blockquote:border-[var(--dk-primary)]
              prose-blockquote:bg-[var(--dk-bg)]
              prose-blockquote:rounded-lg
              prose-blockquote:px-5
              prose-li:my-2
              prose-strong:text-[var(--dk-text)]
              prose-table:block
              prose-table:overflow-x-auto
              prose-pre:overflow-x-auto
              break-words
            "
            dangerouslySetInnerHTML={{ __html: post.content || "" }}
          />

          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="mt-10 pt-7 border-t border-[var(--dk-border)]">
              <h3 className="text-sm font-bold mb-4 text-[var(--dk-text)]">
                برچسب‌های مطلب
              </h3>
              <div className="flex flex-wrap gap-2">
                {post.tags.map((t) => (
                  <span
                    key={t.tag.id}
                    className="rounded-lg bg-[var(--dk-bg)] border border-[var(--dk-border)] px-3 py-2 text-xs sm:text-sm text-[var(--dk-text-light)] hover:border-[var(--dk-primary)] hover:text-[var(--dk-primary)] transition-colors"
                  >
                    #{t.tag.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Comments */}
        <section className="mt-10 sm:mt-14">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-[var(--dk-text)]">
                نظرات کاربران
              </h2>
              <p className="text-xs sm:text-sm text-[var(--dk-text-light)] mt-2">
                دیدگاه خود را درباره این مطلب با ما به اشتراک بگذارید.
              </p>
            </div>
            <span className="shrink-0 rounded-xl bg-[var(--dk-primary)]/10 text-[var(--dk-primary)] px-3 py-2 text-sm font-bold">
              {post._count.comments.toLocaleString("fa-IR")}
            </span>
          </div>

          {/* Comments List */}
          {comments.length === 0 ? (
            <div className="bg-white border border-[var(--dk-border)] rounded-2xl p-7 sm:p-10 text-center">
              <div className="text-4xl mb-4">💬</div>
              <p className="font-semibold text-[var(--dk-text)]">
                هنوز نظری ثبت نشده است.
              </p>
              <p className="text-sm text-[var(--dk-text-light)] mt-2">
                اولین نفری باشید که دیدگاه خود را ثبت می‌کند.
              </p>
            </div>
          ) : (
            <div className="space-y-4 mb-7">
              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className="bg-white border border-[var(--dk-border)] rounded-2xl p-4 sm:p-6 shadow-sm"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 shrink-0 rounded-full bg-[var(--dk-primary)]/10 text-[var(--dk-primary)] flex items-center justify-center font-bold">
                      {comment.user?.name?.charAt(0) ||
                        comment.name?.charAt(0) ||
                        "؟"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--dk-text)]">
                        {comment.user?.name || comment.name || "ناشناس"}
                      </p>
                      <p className="text-xs text-[var(--dk-text-light)] mt-1">
                        {new Date(comment.createdAt).toLocaleDateString("fa-IR")}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm leading-8 text-[var(--dk-text-light)] break-words">
                    {comment.content}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Comment Form */}
          <div className="bg-white border border-[var(--dk-border)] rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-sm">
            {submitted ? (
              <div className="bg-green-50 border border-green-200 rounded-xl p-5 text-sm text-green-700 leading-8 text-center">
                <span className="text-2xl block mb-2">✓</span>
                نظر شما با موفقیت ثبت شد و پس از تأیید نمایش داده خواهد شد.
              </div>
            ) : (
              <form onSubmit={handleComment} className="space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-[var(--dk-text)]">
                    ثبت دیدگاه جدید
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--dk-text-light)] mt-2">
                    لطفاً اطلاعات زیر را تکمیل کنید.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="نام شما"
                    className="w-full min-w-0 bg-[var(--dk-bg)] border border-[var(--dk-border)] rounded-xl px-4 py-3.5 text-sm outline-none focus:border-[var(--dk-primary)] focus:ring-2 focus:ring-[var(--dk-primary)]/10 transition"
                    value={commentForm.name}
                    onChange={(e) =>
                      setCommentForm({
                        ...commentForm,
                        name: e.target.value,
                      })
                    }
                  />

                  <input
                    type="email"
                    placeholder="ایمیل (اختیاری)"
                    className="w-full min-w-0 bg-[var(--dk-bg)] border border-[var(--dk-border)] rounded-xl px-4 py-3.5 text-sm outline-none focus:border-[var(--dk-primary)] focus:ring-2 focus:ring-[var(--dk-primary)]/10 transition"
                    value={commentForm.email}
                    onChange={(e) =>
                      setCommentForm({
                        ...commentForm,
                        email: e.target.value,
                      })
                    }
                  />
                </div>

                <textarea
                  rows={5}
                  placeholder="دیدگاه خود را اینجا بنویسید..."
                  required
                  className="w-full min-w-0 bg-[var(--dk-bg)] border border-[var(--dk-border)] rounded-xl px-4 py-3.5 text-sm outline-none focus:border-[var(--dk-primary)] focus:ring-2 focus:ring-[var(--dk-primary)]/10 transition resize-y leading-8"
                  value={commentForm.content}
                  onChange={(e) =>
                    setCommentForm({
                      ...commentForm,
                      content: e.target.value,
                    })
                  }
                />

                <div className="flex justify-start">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto min-w-40 px-8 py-3.5 rounded-xl text-white text-sm font-bold hover:opacity-90 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                    style={{ background: "var(--dk-primary)" }}
                  >
                    {submitting ? "در حال ارسال..." : "ارسال دیدگاه"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </article>
  </main>
);

}
