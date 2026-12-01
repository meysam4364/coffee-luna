
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";

type Variant = {
  id: number;
  name: string;
  sku: string | null;
  stock: number;
  isActive: boolean;
};

type DiscrepancyProduct = {
  id: number;
  title: string;
  accountingCode: string | null;
  stock: number;
  accountingStock: number;
  variantStock: number;
  discrepancy: number;
  variants: Variant[];
};

export default function StockDiscrepanciesPage() {
  const [products, setProducts] = useState<DiscrepancyProduct[]>([]);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await api.get<DiscrepancyProduct[]>(
        "/products/stock-discrepancies",
      );
      setProducts(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "دریافت گزارش مغایرت ناموفق بود.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function startEditing(product: DiscrepancyProduct) {
    const nextDrafts: Record<number, string> = {};

    for (const variant of product.variants) {
      nextDrafts[variant.id] = String(variant.stock);
    }

    setDrafts(nextDrafts);
    setEditingId(product.id);
    setError("");
    setNotice("");
  }

  async function saveStocks(product: DiscrepancyProduct) {
    if (saving) return;

    const updates = product.variants.map((variant) => {
      const raw = drafts[variant.id] ?? String(variant.stock);

      return {
        variantId: variant.id,
        stock: Number(raw),
        raw,
      };
    });

    const invalid = updates.some(
      (item) =>
        item.raw.trim() === "" ||
        !Number.isInteger(item.stock) ||
        item.stock < 0,
    );

    if (invalid) {
      setError("موجودی هر تنوع باید یک عدد صحیح و غیرمنفی باشد.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      await api.patch(`/products/${product.id}/variant-stocks`, {
        variants: updates.map(({ variantId, stock }) => ({
          variantId,
          stock,
        })),
      });

      setEditingId(null);
      setDrafts({});
      setNotice(`موجودی تنوع‌های «${product.title}» ذخیره شد.`);
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "ذخیره موجودی ناموفق بود.",
      );
    } finally {
      setSaving(false);
    }
  }

return (
  <main
    dir="rtl"
    className="min-h-screen space-y-6 bg-gray-50/70 p-4 md:p-6"
  >
    {/* Header */}
    <header className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
          <Icon icon="tabler:layout-dashboard" className="h-4 w-4" />
          <span>مدیریت انبار</span>
          <Icon icon="tabler:chevron-left" className="h-3.5 w-3.5" />
          <span>کنترل موجودی</span>
        </div>

        <h1 className="text-xl font-extrabold tracking-tight text-gray-900 md:text-2xl">
          بررسی مغایرت موجودی محصولات
        </h1>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          موجودی حسابداری را با مجموع موجودی تنوع‌های هر محصول مقایسه و در
          صورت نیاز اصلاح کنید.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void loadProducts()}
          disabled={loading}
          className="v-btn v-btn-secondary inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Icon
            icon="tabler:refresh"
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
          />
          {loading ? "در حال بررسی..." : "به‌روزرسانی"}
        </button>

        <Link
          href="/products"
          className="v-btn v-btn-secondary inline-flex items-center justify-center gap-2"
        >
          <Icon icon="tabler:arrow-right" className="h-4 w-4" />
          بازگشت به محصولات
        </Link>
      </div>
    </header>

    {/* Alerts */}
    {error && (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800"
      >
        <Icon
          icon="tabler:alert-circle"
          className="mt-0.5 h-5 w-5 shrink-0"
        />
        <div>
          <p className="font-bold">خطا در انجام عملیات</p>
          <p className="mt-1 text-sm leading-6">{error}</p>
        </div>
      </div>
    )}

    {notice && (
      <div
        role="status"
        className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800"
      >
        <Icon
          icon="tabler:circle-check"
          className="mt-0.5 h-5 w-5 shrink-0"
        />
        <div>
          <p className="font-bold">عملیات موفق</p>
          <p className="mt-1 text-sm leading-6">{notice}</p>
        </div>
      </div>
    )}

    {/* Summary */}
    {!loading && (
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <Icon icon="tabler:clipboard-list" className="h-6 w-6" />
          </div>

          <div>
            <p className="text-sm text-gray-500">
              محصولات دارای مغایرت
            </p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-gray-900">
              {products.length.toLocaleString("fa-IR")}
            </p>
          </div>
        </div>

        <div
          className={`flex items-center gap-4 rounded-2xl border p-5 shadow-sm ${
            products.length > 0
              ? "border-amber-200 bg-amber-50/60"
              : "border-emerald-200 bg-emerald-50/60"
          }`}
        >
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
              products.length > 0
                ? "bg-amber-100 text-amber-700"
                : "bg-emerald-100 text-emerald-700"
            }`}
          >
            <Icon
              icon={
                products.length > 0
                  ? "tabler:alert-triangle"
                  : "tabler:circle-check"
              }
              className="h-6 w-6"
            />
          </div>

          <div>
            <p className="text-sm text-gray-600">وضعیت بررسی</p>
            <p className="mt-1 text-lg font-bold text-gray-900">
              {products.length > 0
                ? "نیازمند بررسی و اصلاح"
                : "همه موارد مطابقت دارند"}
            </p>
          </div>
        </div>
      </section>
    )}

    {/* Loading */}
    {loading ? (
      <section
        aria-live="polite"
        className="rounded-2xl border border-gray-200 bg-white px-4 py-16 text-center shadow-sm"
      >
        <Icon
          icon="tabler:loader-2"
          className="mx-auto h-10 w-10 animate-spin text-blue-600"
        />
        <p className="mt-4 font-semibold text-gray-800">
          در حال بررسی موجودی محصولات
        </p>
        <p className="mt-2 text-sm text-gray-500">
          لطفاً تا دریافت اطلاعات صبر کنید.
        </p>
      </section>
    ) : products.length === 0 ? (
      /* Empty State */
      <section className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm md:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <Icon icon="tabler:circle-check" className="h-9 w-9" />
        </div>

        <h2 className="mt-5 text-xl font-extrabold text-gray-900">
          موجودی‌ها مطابقت دارند
        </h2>

        <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-gray-500">
          هیچ مغایرتی بین موجودی حسابداری و مجموع موجودی تنوع‌های محصولات
          پیدا نشد. در حال حاضر محصولی برای اصلاح وجود ندارد.
        </p>

        <Link
          href="/products"
          className="v-btn v-btn-primary mt-6 inline-flex items-center justify-center gap-2"
        >
          <Icon icon="tabler:package" className="h-4 w-4" />
          مشاهده محصولات
        </Link>
      </section>
    ) : (
      /* Product List */
      <section className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-gray-900">
            فهرست مغایرت‌ها
          </h2>

          <p className="text-sm text-gray-500">
            برای مشاهده و اصلاح موجودی، محصول موردنظر را انتخاب کنید.
          </p>
        </div>

        {products.map((product) => {
          const isEditing = editingId === product.id;
          const hasShortage = product.discrepancy > 0;

          return (
            <article
              key={product.id}
              className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md ${
                isEditing
                  ? "border-blue-300 ring-1 ring-blue-100"
                  : "border-gray-200"
              }`}
            >
              {/* Product Header */}
              <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      hasShortage
                        ? "bg-amber-50 text-amber-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    <Icon icon="tabler:package" className="h-6 w-6" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="break-words text-base font-bold leading-7 text-gray-900">
                      {product.title}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      کد حسابداری:{" "}
                      <span className="font-medium text-gray-700">
                        {product.accountingCode || "—"}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                      hasShortage
                        ? "bg-amber-50 text-amber-800"
                        : "bg-red-50 text-red-800"
                    }`}
                  >
                    <Icon
                      icon={
                        hasShortage
                          ? "tabler:trending-down"
                          : "tabler:trending-up"
                      }
                      className="h-4 w-4"
                    />
                    {hasShortage
                      ? "کسری موجودی تنوع‌ها"
                      : "اضافه موجودی تنوع‌ها"}
                  </span>

                  <div
                    className={`rounded-xl border px-3 py-1.5 text-sm font-extrabold tabular-nums ${
                      hasShortage
                        ? "border-amber-200 text-amber-800"
                        : "border-red-200 text-red-800"
                    }`}
                  >
                    مغایرت: {hasShortage ? "+" : ""}
                    {product.discrepancy.toLocaleString("fa-IR")}
                  </div>
                </div>
              </div>

              {/* Stock Summary */}
              <div className="grid grid-cols-1 gap-3 px-4 pb-4 sm:grid-cols-2 sm:px-5 lg:grid-cols-3">
                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-4">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Icon
                      icon="tabler:building-warehouse"
                      className="h-4 w-4"
                    />
                    موجودی حسابداری
                  </div>

                  <p className="mt-3 text-xl font-extrabold tabular-nums text-gray-900">
                    {product.accountingStock.toLocaleString("fa-IR")}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    مقدار ثبت‌شده در حسابداری
                  </p>
                </div>

                <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-4">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Icon
                      icon="tabler:packages"
                      className="h-4 w-4"
                    />
                    مجموع موجودی تنوع‌ها
                  </div>

                  <p className="mt-3 text-xl font-extrabold tabular-nums text-gray-900">
                    {product.variantStock.toLocaleString("fa-IR")}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    مجموع موجودی تنوع‌های محصول
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-4 sm:col-span-2 lg:col-span-1 ${
                    hasShortage
                      ? "border-amber-100 bg-amber-50/50"
                      : "border-red-100 bg-red-50/50"
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Icon
                      icon="tabler:scale"
                      className="h-4 w-4"
                    />
                    اختلاف موجودی
                  </div>

                  <p
                    className={`mt-3 text-xl font-extrabold tabular-nums ${
                      hasShortage ? "text-amber-800" : "text-red-800"
                    }`}
                  >
                    {product.discrepancy > 0 ? "+" : ""}
                    {product.discrepancy.toLocaleString("fa-IR")}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    {hasShortage
                      ? "مجموع موجودی تنوع‌ها کمتر از حسابداری است."
                      : "مجموع موجودی تنوع‌ها بیشتر از حسابداری است."}
                  </p>
                </div>
              </div>

              {/* Variant Editor */}
              {isEditing && (
                <div className="border-t border-blue-100 bg-blue-50/30 p-4 sm:p-5">
                  <div className="mb-4 flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                      <Icon icon="tabler:edit" className="h-5 w-5" />
                    </div>

                    <div>
                      <h4 className="font-bold text-gray-900">
                        اصلاح موجودی تنوع‌ها
                      </h4>
                      <p className="mt-1 text-sm leading-6 text-gray-500">
                        مقدار جدید هر تنوع را وارد کنید. مقدار موجودی فعلی
                        برای مقایسه نمایش داده شده است.
                      </p>
                    </div>
                  </div>

                  {product.variants.length === 0 ? (
                    <div className="rounded-xl border border-gray-200 bg-white p-5 text-center text-sm text-gray-500">
                      تنوعی برای این محصول ثبت نشده است.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                      <table className="w-full min-w-[600px] text-right text-sm">
                        <thead className="bg-gray-50 text-gray-600">
                          <tr>
                            <th className="whitespace-nowrap p-3 font-semibold">
                              تنوع محصول
                            </th>
                            <th className="whitespace-nowrap p-3 font-semibold">
                              کد SKU
                            </th>
                            <th className="whitespace-nowrap p-3 font-semibold">
                              موجودی فعلی
                            </th>
                            <th className="whitespace-nowrap p-3 font-semibold">
                              موجودی جدید
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                          {product.variants.map((variant) => (
                            <tr
                              key={variant.id}
                              className="transition-colors hover:bg-gray-50/80"
                            >
                              <td className="p-3">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-gray-800">
                                    {variant.name}
                                  </span>

                                  {!variant.isActive && (
                                    <span className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-500">
                                      غیرفعال
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="p-3 text-gray-500">
                                {variant.sku || "—"}
                              </td>

                              <td className="p-3 font-semibold tabular-nums text-gray-700">
                                {variant.stock.toLocaleString("fa-IR")}
                              </td>

                              <td className="p-3">
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  inputMode="numeric"
                                  value={
                                    drafts[variant.id] ??
                                    String(variant.stock)
                                  }
                                  onChange={(event) =>
                                    setDrafts((current) => ({
                                      ...current,
                                      [variant.id]: event.target.value,
                                    }))
                                  }
                                  className="v-input w-32 max-w-full"
                                  aria-label={`موجودی جدید ${variant.name}`}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <p className="mt-3 flex items-start gap-2 text-xs leading-6 text-gray-500">
                    <Icon
                      icon="tabler:info-circle"
                      className="mt-1 h-4 w-4 shrink-0"
                    />
                    پیش از ذخیره، مقدار واردشده برای هر تنوع را بررسی کنید.
                    موجودی جدید باید عدد صحیح و غیرمنفی باشد.
                  </p>
                </div>
              )}

              {/* Actions */}
              <footer className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p className="text-xs leading-5 text-gray-500">
                  {isEditing
                    ? "پس از بررسی مقادیر، تغییرات را ذخیره کنید."
                    : "برای مشاهده جزئیات و ویرایش موجودی اقدام کنید."}
                </p>

                <div className="flex flex-wrap gap-2">
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void saveStocks(product)}
                        disabled={saving || product.variants.length === 0}
                        className="v-btn v-btn-primary inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Icon
                          icon={
                            saving
                              ? "tabler:loader-2"
                              : "tabler:device-floppy"
                          }
                          className={`h-4 w-4 ${saving ? "animate-spin" : ""}`}
                        />
                        {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setDrafts({});
                          setError("");
                        }}
                        disabled={saving}
                        className="v-btn v-btn-secondary inline-flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <Icon icon="tabler:x" className="h-4 w-4" />
                        انصراف
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEditing(product)}
                      className="v-btn v-btn-primary inline-flex items-center justify-center gap-2"
                    >
                      <Icon icon="tabler:edit" className="h-4 w-4" />
                      ویرایش موجودی
                    </button>
                  )}
                </div>
              </footer>
            </article>
          );
        })}
      </section>
    )}
  </main>
);
}
