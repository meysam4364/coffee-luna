
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";

interface SizeGuide {
  id: number;
  title: string;
  isActive: boolean;
  updatedAt: string;
}

interface Product {
  id: number;
  title: string;
  slug: string;
  sizeGuide: SizeGuide | null;
}

interface ProductsResponse {
  items: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

type StatusFilter = "" | "active" | "inactive" | "none";

const statusInfo = (product: Product) => {
  if (!product.sizeGuide) {
    return {
      label: "بدون راهنما",
      className: "v-badge-secondary",
      icon: "tabler:minus",
    };
  }

  if (product.sizeGuide.isActive) {
    return {
      label: "راهنمای فعال",
      className: "v-badge-success",
      icon: "tabler:check",
    };
  }

  return {
    label: "راهنمای غیرفعال",
    className: "v-badge-warning",
    icon: "tabler:ban",
  };
};

export default function SizeGuidePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });

    if (search.trim()) {
      params.set("search", search.trim());
    }

    if (status) {
      params.set("status", status);
    }

    try {
      const result = await api.get<ProductsResponse>(
        `/size-guide/admin/products?${params.toString()}`
      );

      setProducts(result.items ?? []);
      setTotal(result.pagination?.total ?? 0);
      setTotalPages(Math.max(1, result.pagination?.totalPages ?? 1));
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "دریافت فهرست محصولات ناموفق بود."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const updateSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const updateStatus = (value: StatusFilter) => {
    setStatus(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setPage(1);
  };

  const activeCount = products.filter(
    (product) => product.sizeGuide?.isActive
  ).length;

  const inactiveCount = products.filter(
    (product) =>
      product.sizeGuide && !product.sizeGuide.isActive
  ).length;

  const withoutGuideCount = products.filter(
    (product) => !product.sizeGuide
  ).length;

  return (
    <div
      className="space-y-6 pb-8 animate-fade-in"
      dir="rtl"
      style={{ color: "var(--v-text)" }}
    >
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
            style={{
              background: "rgba(115,103,240,.12)",
              color: "var(--v-primary)",
            }}
          >
            <Icon icon="tabler:ruler-measure" className="w-7 h-7" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold">راهنمای سایزبندی</h1>
              <span className="v-badge v-badge-primary">
                {total.toLocaleString("fa-IR")} محصول
              </span>
            </div>

            <p
              className="text-sm mt-1.5"
              style={{ color: "var(--v-text-secondary)" }}
            >
              راهنمای سایزبندی محصولات را مدیریت و ویرایش کنید.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadProducts()}
          disabled={loading}
          className="v-btn v-btn-secondary"
        >
          <Icon
            icon="tabler:refresh"
            className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
          />
          بروزرسانی
        </button>
      </header>

      {/* Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="v-card p-4 sm:p-5" style={{ borderRadius: 16 }}>
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center"
              style={{
                background: "rgba(40,199,111,.12)",
                color: "#28C76F",
              }}
            >
              <Icon icon="tabler:check" className="w-5 h-5" />
            </div>
            <div>
              <p
                className="text-xs"
                style={{ color: "var(--v-text-secondary)" }}
              >
                راهنمای فعال در این صفحه
              </p>
              <p className="text-xl font-bold mt-1">
                {activeCount.toLocaleString("fa-IR")}
              </p>
            </div>
          </div>
        </div>

        <div className="v-card p-4 sm:p-5" style={{ borderRadius: 16 }}>
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center"
              style={{
                background: "rgba(255,159,67,.12)",
                color: "#FF9F43",
              }}
            >
              <Icon icon="tabler:ban" className="w-5 h-5" />
            </div>
            <div>
              <p
                className="text-xs"
                style={{ color: "var(--v-text-secondary)" }}
              >
                راهنمای غیرفعال در این صفحه
              </p>
              <p className="text-xl font-bold mt-1">
                {inactiveCount.toLocaleString("fa-IR")}
              </p>
            </div>
          </div>
        </div>

        <div className="v-card p-4 sm:p-5" style={{ borderRadius: 16 }}>
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center"
              style={{
                background: "rgba(115,103,240,.12)",
                color: "var(--v-primary)",
              }}
            >
              <Icon icon="tabler:table-plus" className="w-5 h-5" />
            </div>
            <div>
              <p
                className="text-xs"
                style={{ color: "var(--v-text-secondary)" }}
              >
                بدون راهنما در این صفحه
              </p>
              <p className="text-xl font-bold mt-1">
                {withoutGuideCount.toLocaleString("fa-IR")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="v-card p-4 sm:p-5" style={{ borderRadius: 18 }}>
        <div className="flex items-center gap-3 mb-4">
          <Icon
            icon="tabler:adjustments-horizontal"
            className="w-5 h-5"
            style={{ color: "var(--v-primary)" }}
          />
          <h2 className="font-bold text-sm">جستجو و فیلتر محصولات</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-2">
              جستجوی محصول
            </label>

            <div className="relative">
              <Icon
                icon="tabler:search"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4"
                style={{ color: "var(--v-text-secondary)" }}
              />

              <input
                type="search"
                className="v-input"
                style={{ paddingRight: 38 }}
                placeholder="نام یا شناسه محصول..."
                value={search}
                onChange={(event) => updateSearch(event.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-2">
              وضعیت راهنمای سایزبندی
            </label>

            <select
              className="v-select"
              value={status}
              onChange={(event) =>
                updateStatus(event.target.value as StatusFilter)
              }
            >
              <option value="">همه محصولات</option>
              <option value="active">دارای راهنمای فعال</option>
              <option value="inactive">دارای راهنمای غیرفعال</option>
              <option value="none">بدون راهنمای سایزبندی</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
          <p
            className="text-xs"
            style={{ color: "var(--v-text-secondary)" }}
          >
            {total.toLocaleString("fa-IR")} محصول پیدا شد
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="v-btn v-btn-secondary v-btn-sm"
          >
            <Icon icon="tabler:filter-x" className="w-4 h-4" />
            پاک کردن فیلترها
          </button>
        </div>
      </section>

      {/* Product list */}
      <section className="v-card overflow-hidden" style={{ borderRadius: 18 }}>
        <div
          className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ borderBottom: "1px solid var(--v-border)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                background: "rgba(115,103,240,.11)",
                color: "var(--v-primary)",
              }}
            >
              <Icon icon="tabler:list-details" className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm">فهرست محصولات</h2>
              <p
                className="text-xs mt-1"
                style={{ color: "var(--v-text-secondary)" }}
              >
                برای ساخت یا ویرایش جدول، محصول را انتخاب کنید.
              </p>
            </div>
          </div>

          <div
            className="text-xs"
            style={{ color: "var(--v-text-secondary)" }}
          >
            صفحه {page.toLocaleString("fa-IR")} از{" "}
            {totalPages.toLocaleString("fa-IR")}
          </div>
        </div>

        {error && (
          <div className="p-5 text-sm" style={{ color: "var(--v-error)" }}>
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void loadProducts()}
              className="v-btn v-btn-secondary v-btn-sm mt-3"
            >
              <Icon icon="tabler:refresh" className="w-4 h-4" />
              تلاش مجدد
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 7 }).map((_, index) => (
              <div
                key={index}
                className="h-14 rounded-xl animate-pulse"
                style={{ background: "var(--v-bg, #f5f5fa)" }}
              />
            ))}
          </div>
        ) : !error && products.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div
              className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center"
              style={{
                background: "var(--v-bg)",
                color: "var(--v-text-disabled)",
              }}
            >
              <Icon icon="tabler:package-off" className="w-8 h-8" />
            </div>

            <h3 className="font-bold mb-2">محصولی پیدا نشد</h3>

            <p
              className="text-sm"
              style={{ color: "var(--v-text-secondary)" }}
            >
              عبارت جستجو یا فیلتر وضعیت را تغییر دهید.
            </p>
          </div>
        ) : !error ? (
          <>
            <div className="overflow-x-auto">
              <table className="v-table" style={{ minWidth: 650 }}>
                <thead>
                  <tr>
                    <th style={{ width: 80 }}>شناسه</th>
                    <th>محصول</th>
                    <th>وضعیت راهنما</th>
                    <th>عنوان جدول</th>
                    <th>آخرین ویرایش</th>
                    <th style={{ width: 130 }}>عملیات</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => {
                    const info = statusInfo(product);

                    return (
                      <tr key={product.id}>
                        <td>
                          <span
                            className="text-xs"
                            style={{ color: "var(--v-text-secondary)" }}
                          >
                            {product.id.toLocaleString("fa-IR")}
                          </span>
                        </td>

                        <td style={{ minWidth: 200 }}>
                          <div className="flex items-center gap-3">
                            <div
                              className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center"
                              style={{
                                background: "var(--v-bg, #f5f5fa)",
                                color: "var(--v-text-secondary)",
                              }}
                            >
                              <Icon icon="tabler:package" className="w-5 h-5" />
                            </div>

                            <div className="min-w-0">
                              <p
                                className="font-semibold text-sm max-w-[280px] truncate"
                                title={product.title}
                              >
                                {product.title}
                              </p>
                              <p
                                className="text-xs mt-1"
                                style={{ color: "var(--v-text-secondary)" }}
                              >
                                {product.slug}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className={`v-badge ${info.className}`}>
                            <Icon icon={info.icon} className="w-3.5 h-3.5" />
                            {info.label}
                          </span>
                        </td>

                        <td>
                          <span className="text-sm">
                            {product.sizeGuide?.title || "—"}
                          </span>
                        </td>

                        <td>
                          <span
                            className="text-xs whitespace-nowrap"
                            style={{ color: "var(--v-text-secondary)" }}
                          >
                            {product.sizeGuide?.updatedAt
                              ? new Date(
                                  product.sizeGuide.updatedAt
                                ).toLocaleDateString("fa-IR")
                              : "—"}
                          </span>
                        </td>

                        <td>
                          <Link
                            href={`/size-guide/${product.id}`}
                            className="v-btn v-btn-primary v-btn-sm"
                          >
                            <Icon icon="tabler:edit" className="w-4 h-4" />
                            {product.sizeGuide ? "ویرایش" : "ایجاد راهنما"}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div
              className="p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4"
              style={{ borderTop: "1px solid var(--v-border)" }}
            >
              <p
                className="text-xs sm:text-sm"
                style={{ color: "var(--v-text-secondary)" }}
              >
                نمایش {products.length.toLocaleString("fa-IR")} محصول از مجموع{" "}
                {total.toLocaleString("fa-IR")} محصول
              </p>

              {totalPages > 1 && (
                <div className="flex items-center flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() =>
                      setPage((previous) => Math.max(1, previous - 1))
                    }
                    className="v-btn v-btn-secondary v-btn-sm"
                  >
                    <Icon icon="tabler:chevron-right" className="w-4 h-4" />
                    قبلی
                  </button>

                  {Array.from(
                    { length: Math.min(5, totalPages) },
                    (_, index) => {
                      let pageNumber: number;

                      if (totalPages <= 5) {
                        pageNumber = index + 1;
                      } else if (page <= 3) {
                        pageNumber = index + 1;
                      } else if (page >= totalPages - 2) {
                        pageNumber = totalPages - 4 + index;
                      } else {
                        pageNumber = page - 2 + index;
                      }

                      return (
                        <button
                          key={pageNumber}
                          type="button"
                          onClick={() => setPage(pageNumber)}
                          className="v-btn v-btn-sm"
                          aria-current={
                            pageNumber === page ? "page" : undefined
                          }
                          style={{
                            minWidth: 36,
                            background:
                              pageNumber === page
                                ? "var(--v-primary)"
                                : "var(--v-card, white)",
                            color:
                              pageNumber === page
                                ? "#fff"
                                : "var(--v-text-secondary)",
                            border:
                              pageNumber === page
                                ? "1px solid var(--v-primary)"
                                : "1px solid var(--v-border)",
                          }}
                        >
                          {pageNumber.toLocaleString("fa-IR")}
                        </button>
                      );
                    }
                  )}

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() =>
                      setPage((previous) =>
                        Math.min(totalPages, previous + 1)
                      )
                    }
                    className="v-btn v-btn-secondary v-btn-sm"
                  >
                    بعدی
                    <Icon icon="tabler:chevron-left" className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </>
        ) : null}
      </section>
    </div>
  );
}
