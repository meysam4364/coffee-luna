"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/media";

type Category = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  parentId?: number | null;
  _count?: {
    products?: number;
    children?: number;
  };
  children?: Category[];
};

type CategoryNode = Category & {
  children: CategoryNode[];
};

const accents = [
  "from-rose-50 to-pink-100",
  "from-orange-50 to-amber-100",
  "from-violet-50 to-purple-100",
  "from-sky-50 to-cyan-100",
  "from-emerald-50 to-green-100",
  "from-blue-50 to-indigo-100",
];

function normalizeText(value: string) {
  return value
    .toLocaleLowerCase("fa-IR")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .trim();
}

function buildCategoryTree(items: Category[]): CategoryNode[] {
  const nodes = new Map<number, CategoryNode>();
  const parentIds = new Map<number, number | null>();

  function register(
    category: Category,
    inheritedParentId: number | null = null
  ) {
    const parentId = category.parentId ?? inheritedParentId;
    let node = nodes.get(category.id);

    if (!node) {
      node = {
        ...category,
        parentId,
        children: [],
      };
      nodes.set(category.id, node);
    } else {
      Object.assign(node, category);
      node.parentId = parentId;
      node.children = [];
    }

    parentIds.set(
      category.id,
      parentId === category.id ? null : parentId
    );

    for (const child of category.children ?? []) {
      register(child, category.id);
    }
  }

  items.forEach((category) => register(category));

  // بازسازی ارتباط والد و فرزند بدون تکرار
  for (const node of nodes.values()) {
    node.children = [];
  }

  const roots: CategoryNode[] = [];

  for (const node of nodes.values()) {
    const parentId = parentIds.get(node.id);

    if (parentId != null && nodes.has(parentId)) {
      nodes.get(parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortTree = (list: CategoryNode[]) => {
    list.sort((a, b) => a.name.localeCompare(b.name, "fa"));
    list.forEach((node) => sortTree(node.children));
  };

  sortTree(roots);

  return roots;
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <circle
        cx="11"
        cy="11"
        r="7"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="m16 16 4 4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
      <path
        d="m15 18-6-6 6-6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-8 w-8">
      <path
        d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`h-4 w-4 transition-transform ${
        expanded ? "rotate-180" : ""
      }`}
    >
      <path
        d="m6 9 6 6 6-6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function CategoriesClient() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [expandedIds, setExpandedIds] = useState<number[]>([]);

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        setLoading(true);
        setError("");

const response: any = await api.get("/categories");
const payload = response?.data ?? response;

const list: Category[] = Array.isArray(payload)
  ? payload
  : Array.isArray(payload?.value)
    ? payload.value
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.categories)
        ? payload.categories
        : [];

if (active) {
  setCategories(list);
}
      } catch (err: unknown) {
        console.error("Categories error:", err);

        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "دریافت دسته‌بندی‌ها ناموفق بود."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCategories();

    return () => {
      active = false;
    };
  }, []);

  const rootCategories = useMemo(
    () => buildCategoryTree(categories),
    [categories]
  );

  const filteredCategories = useMemo(() => {
    const query = normalizeText(search);

    if (!query) return rootCategories;

    function filterCategory(
      category: CategoryNode
    ): CategoryNode | null {
      const parentMatches = normalizeText(category.name).includes(query);

      const matchingChildren = category.children
        .map(filterCategory)
        .filter(
          (child): child is CategoryNode => child !== null
        );

      if (parentMatches) return category;

      if (matchingChildren.length > 0) {
        return {
          ...category,
          children: matchingChildren,
        };
      }

      return null;
    }

    return rootCategories
      .map(filterCategory)
      .filter(
        (category): category is CategoryNode => category !== null
      );
  }, [rootCategories, search]);

  const totalCount = useMemo(() => {
    const visited = new Set<number>();

    function visit(category: CategoryNode) {
      if (visited.has(category.id)) return;

      visited.add(category.id);
      category.children.forEach(visit);
    }

    rootCategories.forEach(visit);

    return visited.size;
  }, [rootCategories]);

  const productCount = rootCategories.reduce(
    (total, category) =>
      total + (category._count?.products ?? 0),
    0
  );

  function toggleExpanded(id: number) {
    setExpandedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  return (
    <>
   

      <main
        dir="rtl"
        className="min-h-screen bg-[var(--dk-bg)] text-[var(--dk-text)]"
      >
        <div className="mx-auto max-w-[1320px] px-4 pb-14 pt-5 sm:px-6 lg:px-8">
          <nav className="mb-6 flex items-center gap-2 text-xs text-gray-500 sm:text-sm">
            <Link href="/" className="hover:text-[var(--dk-primary)]">
              صفحه اصلی
            </Link>
            <span>/</span>
            <span className="font-bold text-gray-800">
              دسته‌بندی محصولات
            </span>
          </nav>

          {/* سربرگ */}
          <section className="relative mb-8 overflow-hidden rounded-[28px] bg-gradient-to-l from-[color-mix(in_srgb,var(--dk-primary)_12%,white)] via-white to-white px-5 py-8 sm:px-9 sm:py-10">
            <div className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-[color-mix(in_srgb,var(--dk-primary)_15%,transparent)] blur-3xl" />

            <div className="relative flex flex-col justify-between gap-7 md:flex-row md:items-center">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--dk-primary)_20%,white)] bg-white px-3 py-2 text-xs font-bold text-[var(--dk-primary)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--dk-primary)]" />
                  راهنمای خرید
                </span>

                <h1 className="mt-4 text-2xl font-black leading-relaxed text-gray-900 sm:text-4xl">
                  دسته‌بندی محصولات
                </h1>

                <p className="mt-2 max-w-xl text-sm leading-8 text-gray-500 sm:text-base">
                  دسته موردنظرت را پیدا کن و بدون شلوغی، مستقیم سراغ محصولات برو.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:min-w-[300px]">
                <div className="rounded-2xl border border-white bg-white/80 p-4 shadow-sm">
                  <p className="text-2xl font-black text-gray-900">
                    {loading
                      ? "—"
                      : rootCategories.length.toLocaleString("fa-IR")}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    دسته اصلی
                  </p>
                </div>

                <div className="rounded-2xl border border-white bg-white/80 p-4 shadow-sm">
                  <p className="text-2xl font-black text-gray-900">
                    {loading
                      ? "—"
                      : totalCount.toLocaleString("fa-IR")}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    کل دسته‌ها
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* عنوان و جست‌وجو */}
          <section id="categories" className="scroll-mt-5">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-black text-gray-900 sm:text-2xl">
                  از میان دسته‌های اصلی انتخاب کن
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  زیر‌دسته‌ها فقط در صورت نیاز باز می‌شوند.
                </p>
              </div>

              <div className="relative w-full sm:max-w-sm">
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <SearchIcon />
                </span>

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="جست‌وجوی دسته یا زیر‌دسته..."
                  aria-label="جست‌وجوی دسته‌بندی"
                  className="w-full rounded-2xl border border-gray-200 bg-white py-3.5 pl-4 pr-12 text-sm outline-none transition placeholder:text-gray-400 focus:border-[var(--dk-primary)] focus:ring-4 focus:ring-[color-mix(in_srgb,var(--dk-primary)_15%,white)]"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--dk-primary)]"
                  >
                    پاک کردن
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="animate-pulse rounded-3xl border border-gray-100 bg-white p-5"
                  >
                    <div className="flex gap-4">
                      <div className="h-16 w-16 rounded-2xl bg-gray-100" />
                      <div className="flex-1 pt-2">
                        <div className="h-4 w-2/3 rounded bg-gray-100" />
                        <div className="mt-3 h-3 w-1/3 rounded bg-gray-100" />
                      </div>
                    </div>
                    <div className="mt-6 flex gap-2">
                      <div className="h-8 w-20 rounded-xl bg-gray-100" />
                      <div className="h-8 w-24 rounded-xl bg-gray-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="rounded-3xl border border-red-100 bg-white p-8 text-center">
                <p className="font-bold text-gray-900">
                  دریافت دسته‌بندی‌ها ناموفق بود
                </p>
                <p dir="ltr" className="mt-3 break-words text-sm text-gray-500">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-5 rounded-xl bg-[var(--dk-primary)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--dk-primary-dark)]"
                >
                  تلاش مجدد
                </button>
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-gray-200 bg-white px-5 py-14 text-center">
                <div className="text-3xl">⌕</div>
                <h3 className="mt-3 font-bold text-gray-900">
                  دسته‌ای پیدا نشد
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  عبارت دیگری را جست‌وجو کن.
                </p>
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-4 text-sm font-bold text-[var(--dk-primary)]"
                >
                  نمایش همه دسته‌ها
                </button>
              </div>
            ) : (
              <>
                <div className="mb-4 text-xs text-gray-500">
                  {filteredCategories.length.toLocaleString("fa-IR")} دسته اصلی
                </div>

                <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredCategories.map((category, index) => {
                    const expanded = expandedIds.includes(category.id);
                    const children = category.children ?? [];
                    const visibleChildren = expanded
                      ? children
                      : children.slice(0, 4);
                    const remaining = children.length - visibleChildren.length;

                    return (
                      <article
                        key={category.id}
                        className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-gray-200/80 bg-white transition duration-300 hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--dk-primary)_30%,white)] hover:shadow-xl hover:shadow-gray-200/60"
                      >
                        {/* والد */}
                        <div className="flex items-center gap-4 p-5">
                          <Link
                            href={`/category/${category.id}`}
                            aria-label={`مشاهده ${category.name}`}
                            className={`flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br ${
                              accents[index % accents.length]
                            } text-[var(--dk-primary)] transition group-hover:scale-[1.03]`}
                          >
                            {category.image ? (
                              <img
                                src={mediaUrl(category.image)}
                                alt={category.name}
                                loading="lazy"
                                className="h-full w-full object-contain p-2"
                              />
                            ) : (
                              <FolderIcon />
                            )}
                          </Link>

                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/category/${category.id}`}
                              className="line-clamp-2 text-base font-black leading-7 text-gray-900 transition hover:text-[var(--dk-primary)] sm:text-lg"
                            >
                              {category.name}
                            </Link>

                            {category.description && (
                              <p className="mt-1 line-clamp-2 text-xs leading-6 text-gray-500">
                                {category.description}
                              </p>
                            )}

                            <div className="mt-2 flex flex-wrap gap-2">
                              <span className="rounded-lg bg-gray-100 px-2.5 py-1.5 text-[11px] text-gray-600">
                                {children.length.toLocaleString("fa-IR")} زیر‌دسته
                              </span>

                              {(category._count?.products ?? 0) > 0 && (
                                <span className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-700">
                                  {(category._count?.products ?? 0).toLocaleString("fa-IR")} محصول
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* زیر‌دسته‌های جمع‌وجور */}
                        <div className="mt-auto border-t border-gray-100 bg-gray-50/70 px-5 py-4">
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-gray-500">
                              زیر‌دسته‌ها
                            </span>

                            <Link
                              href={`/category/${category.id}`}
                              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[var(--dk-primary)] hover:text-[var(--dk-primary-dark)]"
                            >
                              مشاهده همه
                              <ArrowIcon />
                            </Link>
                          </div>

                          {children.length > 0 ? (
                            <>
                              <div className="flex flex-wrap gap-2">
                                {visibleChildren.map((child) => (
                                  <Link
                                    key={child.id}
                                    href={`/category/${child.id}`}
                                    className="max-w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 transition hover:border-[color-mix(in_srgb,var(--dk-primary)_30%,white)] hover:bg-[color-mix(in_srgb,var(--dk-primary)_7%,white)] hover:text-[var(--dk-primary)]"
                                  >
                                    <span className="line-clamp-1">
                                      {child.name}
                                    </span>
                                  </Link>
                                ))}
                              </div>

                              {children.length > 4 && (
                                <button
                                  type="button"
                                  onClick={() => toggleExpanded(category.id)}
                                  className="mt-3 inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-[var(--dk-primary)] transition hover:bg-[color-mix(in_srgb,var(--dk-primary)_7%,white)]"
                                >
                                  {expanded
                                    ? "نمایش کمتر"
                                    : `+ ${remaining.toLocaleString("fa-IR")} مورد دیگر`}
                                  <ChevronIcon expanded={expanded} />
                                </button>
                              )}
                            </>
                          ) : (
                            <Link
                              href={`/category/${category.id}`}
                              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-[color-mix(in_srgb,var(--dk-primary)_30%,white)] hover:text-[var(--dk-primary)]"
                            >
                              مشاهده محصولات
                              <ArrowIcon />
                            </Link>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>

        
        </div>
      </main>
    </>
  );
}
