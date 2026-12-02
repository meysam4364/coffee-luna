"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
} from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { api } from "@/lib/api";

interface Product {
  id: number;
  title: string;
  slug: string;
  price: number;
  salePrice: number | null;
  discountStartAt?: string | null;
  discountEndAt?: string | null;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
  status: string;
  publishStatus: string;
  tags: string[];
  category: { id: number; name: string } | null;
  brand: { id: number; name: string; slug: string } | null;
  _count: { reviews: number };
  createdAt: string;
}

interface Category {
  id: number;
  name: string;
}

interface Brand {
  id: number;
  name: string;
}

interface ProductResponse {
  data: Product[];
  total: number;
  page: number;
  totalPages: number;
}

type Filters = {
  search: string;
  categoryId: string;
  brandId: string;
  status: string;
  publishStatus: string;
  isActive: string;
  hasDiscount: string;
  sort: string;
};

type PriceOperation = "set" | "percent" | "fixed";
type PriceTarget = "price" | "salePrice";

const initialFilters: Filters = {
  search: "",
  categoryId: "",
  brandId: "",
  status: "",
  publishStatus: "",
  isActive: "",
  hasDiscount: "",
  sort: "newest",
};

const formatPrice = (value: number | null | undefined) =>
  `${(value ?? 0).toLocaleString("fa-IR")} ریال`;

const statusText = (product: Product) => {
  if (!product.isActive) return "غیرفعال";
  if (product.publishStatus === "draft") return "پیش‌نویس";
  if (product.publishStatus === "pending_review") return "در انتظار بررسی";
  if (product.status === "out_of_stock") return "ناموجود";
  if (product.status === "coming_soon") return "به‌زودی";
  if (product.status === "display_only") return "فقط نمایش";
  return "فعال";
};

const statusClass = (product: Product) => {
  if (!product.isActive) return "v-badge-secondary";
  if (product.publishStatus === "draft") return "v-badge-warning";
  if (product.publishStatus === "pending_review") return "v-badge-info";
  if (product.status === "out_of_stock") return "v-badge-error";
  if (product.status === "coming_soon") return "v-badge-info";
  return "v-badge-success";
};

function SectionTitle({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center"
        style={{ background: "rgba(115,103,240,.11)", color: "var(--v-primary)" }}
      >
        <Icon icon={icon} className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <h2 className="font-bold text-sm sm:text-base">{title}</h2>
        {description && (
          <p
            className="text-xs mt-1"
            style={{ color: "var(--v-text-secondary)" }}
          >
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  caption,
  icon,
  color,
  background,
}: {
  title: string;
  value: string;
  caption: string;
  icon: string;
  color: string;
  background: string;
}) {
  return (
    <div
      className="v-card p-4 sm:p-5 flex items-center gap-3 min-w-0"
      style={{ borderRadius: 16 }}
    >
      <div
        className="w-12 h-12 shrink-0 rounded-xl flex items-center justify-center"
        style={{ background, color }}
      >
        <Icon icon={icon} className="w-6 h-6" />
      </div>
      <div className="min-w-0">
        <p className="text-xs sm:text-sm" style={{ color: "var(--v-text-secondary)" }}>
          {title}
        </p>
        <p className="text-lg sm:text-xl font-bold mt-1 truncate" dir="auto">
          {value}
        </p>
        <p className="text-[11px] mt-1" style={{ color: "var(--v-text-disabled)" }}>
          {caption}
        </p>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [filtersOpen, setFiltersOpen] = useState(true);

  const [bulkCategoryId, setBulkCategoryId] = useState("");
  const [bulkStatusOpen, setBulkStatusOpen] = useState(false);
  const [bulkCategoryOpen, setBulkCategoryOpen] = useState(false);

  const [priceModalOpen, setPriceModalOpen] = useState(false);
  const [priceOperation, setPriceOperation] = useState<PriceOperation>("percent");
  const [priceValue, setPriceValue] = useState("10");
  const [priceTarget, setPriceTarget] = useState<PriceTarget>("price");
  const [savingPrice, setSavingPrice] = useState(false);

  const [importing, setImporting] = useState(false);
  const [importResults, setImportResults] = useState<any[] | null>(null);

  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "15");
    params.set("sort", filters.sort);
    params.set("includeExpired", "true");

    Object.entries(filters).forEach(([key, value]) => {
      if (key !== "sort" && value) params.set(key, value);
    });

    try {
      const result = await api.get<ProductResponse>(`/products?${params.toString()}`);
      setProducts(result.data ?? []);
      setTotal(result.total ?? 0);
      setTotalPages(Math.max(1, result.totalPages ?? 1));
      setSelectedIds(new Set());
    } catch (err) {
      console.error(err);
      setError("دریافت فهرست محصولات با خطا مواجه شد.");
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    Promise.all([
      api.get<Category[]>("/categories/admin/all"),
      api.get<Brand[]>("/brands"),
    ])
      .then(([categoryData, brandData]) => {
        setCategories(categoryData ?? []);
        setBrands(brandData ?? []);
      })
      .catch((err) => console.error("خطا در دریافت دسته‌ها و برندها:", err));
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const updateFilter = (key: keyof Filters, value: string) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
    setPage(1);
  };

  const resetFilters = () => {
    setFilters(initialFilters);
    setPage(1);
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allSelected =
    products.length > 0 && products.every((product) => selectedIds.has(product.id));

  const toggleSelectAll = () => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (products.length > 0 && products.every((product) => next.has(product.id))) {
        products.forEach((product) => next.delete(product.id));
      } else {
        products.forEach((product) => next.add(product.id));
      }
      return next;
    });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("آیا از حذف این محصول اطمینان دارید؟")) return;

    setDeletingId(id);
    setNotice("");

    try {
      await api.delete(`/products/${id}`);
      setProducts((previous) => previous.filter((product) => product.id !== id));
      setSelectedIds((previous) => {
        const next = new Set(previous);
        next.delete(id);
        return next;
      });
      setTotal((previous) => Math.max(0, previous - 1));
      setNotice("محصول با موفقیت حذف شد.");
      await loadProducts();
    } catch (err) {
      console.error(err);
      setNotice("حذف محصول انجام نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.size) return;
    if (!window.confirm(`حذف ${selectedIds.size} محصول انتخاب‌شده را تأیید می‌کنید؟`)) {
      return;
    }

    setBulkBusy(true);
    setNotice("");

    try {
      const ids = Array.from(selectedIds);
      await api.post("/products/bulk/delete", { ids });
      setSelectedIds(new Set());
      setNotice("محصولات انتخاب‌شده حذف شدند.");
      await loadProducts();
    } catch (err) {
      console.error(err);
      setNotice("حذف گروهی محصولات انجام نشد.");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkUpdate = async (data: Record<string, unknown>) => {
    if (!selectedIds.size) return;

    setBulkBusy(true);
    setNotice("");

    try {
      await api.patch("/products/bulk/update", {
        ids: Array.from(selectedIds),
        data,
      });

      setNotice("تغییرات روی محصولات انتخاب‌شده اعمال شد.");
      setSelectedIds(new Set());
      setBulkStatusOpen(false);
      setBulkCategoryOpen(false);
      setBulkCategoryId("");
      await loadProducts();
    } catch (err) {
      console.error(err);
      setNotice("اعمال تغییرات گروهی انجام نشد.");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkPrice = async () => {
    if (!selectedIds.size) return;

    const value = Number(priceValue);
    if (!Number.isFinite(value) || !priceValue.trim()) {
      setNotice("لطفاً یک مقدار معتبر برای قیمت وارد کنید.");
      return;
    }

    setSavingPrice(true);
    setNotice("");

    try {
      await api.post("/products/bulk/price", {
        ids: Array.from(selectedIds),
        operation: priceOperation,
        value,
        target: priceTarget,
      });

      setPriceModalOpen(false);
      setSelectedIds(new Set());
      setNotice("قیمت محصولات انتخاب‌شده به‌روزرسانی شد.");
      await loadProducts();
    } catch (err) {
      console.error(err);
      setNotice("تغییر قیمت انجام نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      setSavingPrice(false);
    }
  };

  const exportCSV = (items: Product[]) => {
    if (!items.length) {
      setNotice("محصولی برای خروجی گرفتن وجود ندارد.");
      return;
    }

    const rows = items.map((product) => ({
      id: product.id,
      title: product.title,
      slug: product.slug,
      price: product.price,
      salePrice: product.salePrice ?? "",
      stock: product.stock,
      status: product.status,
      publishStatus: product.publishStatus,
      isActive: product.isActive,
      category: product.category?.name ?? "",
      brand: product.brand?.name ?? "",
    }));

    const headers = Object.keys(rows[0]);
    const escapeCSV = (value: unknown) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) =>
        headers.map((header) => escapeCSV(row[header as keyof typeof row])).join(",")
      ),
    ].join("\r\n");

    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `products-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCSVImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportResults(null);
    setNotice("");

    try {
      const content = await file.text();
      const lines = content.split(/\r?\n/).filter((line) => line.trim());

      if (lines.length < 2) {
        setNotice("فایل CSV باید شامل سطر عنوان‌ها و حداقل یک محصول باشد.");
        return;
      }

      // این تجزیه‌گر برای CSV ساده است؛ برای مقادیر دارای کامای داخلی
      // بهتر است از CSV parser استاندارد در پروژه استفاده شود.
      const parseLine = (line: string) => {
        const values: string[] = [];
        let current = "";
        let quoted = false;

        for (let i = 0; i < line.length; i++) {
          const char = line[i];

          if (char === '"' && line[i + 1] === '"' && quoted) {
            current += '"';
            i++;
          } else if (char === '"') {
            quoted = !quoted;
          } else if (char === "," && !quoted) {
            values.push(current.trim());
            current = "";
          } else {
            current += char;
          }
        }

        values.push(current.trim());
        return values;
      };

      const headers = parseLine(lines[0]).map((header) => header.replace(/^\uFEFF/, ""));
      const importedProducts = lines.slice(1).map((line) => {
        const values = parseLine(line);
        const item: Record<string, string> = {};
        headers.forEach((header, index) => {
          item[header] = values[index] ?? "";
        });
        return item;
      });

      const result = await api.post<any[]>("/products/bulk/import", {
        products: importedProducts,
      });

      setImportResults(Array.isArray(result) ? result : []);
      setNotice("درخواست ورود فایل ارسال شد.");
      await loadProducts();
    } catch (err) {
      console.error(err);
      setNotice("ورود فایل ناموفق بود. ساختار CSV را بررسی کنید.");
    } finally {
      setImporting(false);
      event.target.value = "";
    }
  };

  const clearNotice = () => setNotice("");

  return (
    <div
      className="space-y-6 pb-8 animate-fade-in"
      dir="rtl"
      style={{ color: "var(--v-text)" }}
    >
      {/* Page header */}
      <header className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
            style={{
              background: "rgba(115,103,240,.12)",
              color: "var(--v-primary)",
            }}
          >
            <Icon icon="tabler:package" className="w-7 h-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold">مدیریت محصولات</h1>
              <span className="v-badge v-badge-primary">
                {total.toLocaleString("fa-IR")} محصول
              </span>
            </div>
            <p
              className="text-sm mt-1.5"
              style={{ color: "var(--v-text-secondary)" }}
            >
              محصولات فروشگاه را جستجو، ویرایش و مدیریت کنید.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/inventory" className="v-btn v-btn-secondary">
            <Icon icon="tabler:building-warehouse" className="w-4 h-4" />
            مدیریت انبار
          </Link>

          <Link
  href="/products/stock-discrepancies"
  className="v-btn v-btn-secondary"
>
  <Icon icon="tabler:clipboard-check" className="w-4 h-4" />
  صورت مغایرت
</Link>

          <button
            type="button"
            onClick={() => exportCSV(products)}
            className="v-btn v-btn-secondary"
          >
            <Icon icon="tabler:file-spreadsheet" className="w-4 h-4" />
            خروجی CSV
          </button>

          <Link href="/products/new" className="v-btn v-btn-primary">
            <Icon icon="tabler:plus" className="w-4 h-4" />
            محصول جدید
          </Link>
        </div>
      </header>

      {/* Notification */}
      {notice && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl p-4"
          style={{
            background: "rgba(115,103,240,.08)",
            border: "1px solid rgba(115,103,240,.2)",
          }}
        >
          <Icon
            icon="tabler:info-circle"
            className="w-5 h-5 shrink-0 mt-0.5"
            style={{ color: "var(--v-primary)" }}
          />
          <p className="text-sm flex-1">{notice}</p>
          <button
            type="button"
            onClick={clearNotice}
            aria-label="بستن پیام"
            className="shrink-0"
          >
            <Icon icon="tabler:x" className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          title="کل محصولات"
          value={total.toLocaleString("fa-IR")}
          caption="تعداد نتایج فعلی"
          icon="tabler:packages"
          color="#7367F0"
          background="rgba(115,103,240,.12)"
        />
        <MetricCard
          title="موجودی صفحه"
          value={products.filter((product) => product.stock > 0).length.toLocaleString("fa-IR")}
          caption="محصول دارای موجودی"
          icon="tabler:check"
          color="#28C76F"
          background="rgba(40,199,111,.12)"
        />
        <MetricCard
          title="ناموجود صفحه"
          value={products.filter((product) => product.stock <= 0).length.toLocaleString("fa-IR")}
          caption="نیازمند بررسی انبار"
          icon="tabler:alert-triangle"
          color="#FF4C51"
          background="rgba(255,76,81,.12)"
        />
        <MetricCard
          title="تخفیف‌دار صفحه"
          value={products.filter((product) => product.salePrice != null && product.salePrice > 0).length.toLocaleString("fa-IR")}
          caption="دارای قیمت حراجی"
          icon="tabler:discount-2"
          color="#FF9F43"
          background="rgba(255,159,67,.12)"
        />
      </section>

      {/* Filters */}
      <section className="v-card overflow-hidden" style={{ borderRadius: 18 }}>
        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          className="w-full flex items-center justify-between gap-3 p-4 sm:p-5 text-right"
          aria-expanded={filtersOpen}
        >
          <SectionTitle
            icon="tabler:adjustments-horizontal"
            title="جستجو و فیلتر محصولات"
            description="با فیلترها محصول موردنظرتان را سریع‌تر پیدا کنید."
          />
          <Icon
            icon={filtersOpen ? "tabler:chevron-up" : "tabler:chevron-down"}
            className="w-5 h-5 shrink-0"
          />
        </button>

        {filtersOpen && (
          <div
            className="p-4 sm:p-5 pt-0"
            style={{ borderTop: "1px solid var(--v-border)" }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 pt-4">
              <div className="sm:col-span-2">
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
                    placeholder="نام محصول، توضیحات یا SKU..."
                    value={filters.search}
                    onChange={(event) => updateFilter("search", event.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">
                  دسته‌بندی
                </label>
                <select
                  className="v-select"
                  value={filters.categoryId}
                  onChange={(event) => updateFilter("categoryId", event.target.value)}
                >
                  <option value="">تمام دسته‌بندی‌ها</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">برند</label>
                <select
                  className="v-select"
                  value={filters.brandId}
                  onChange={(event) => updateFilter("brandId", event.target.value)}
                >
                  <option value="">تمام برندها</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">
                  وضعیت موجودی
                </label>
                <select
                  className="v-select"
                  value={filters.status}
                  onChange={(event) => updateFilter("status", event.target.value)}
                >
                  <option value="">همه وضعیت‌ها</option>
                  <option value="in_stock">موجود</option>
                  <option value="out_of_stock">ناموجود</option>
                  <option value="coming_soon">به‌زودی</option>
                  <option value="display_only">فقط نمایش</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">
                  وضعیت انتشار
                </label>
                <select
                  className="v-select"
                  value={filters.publishStatus}
                  onChange={(event) => updateFilter("publishStatus", event.target.value)}
                >
                  <option value="">همه وضعیت‌ها</option>
                  <option value="published">منتشر شده</option>
                  <option value="draft">پیش‌نویس</option>
                  <option value="pending_review">در انتظار بررسی</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">
                  وضعیت فعالیت
                </label>
                <select
                  className="v-select"
                  value={filters.isActive}
                  onChange={(event) => updateFilter("isActive", event.target.value)}
                >
                  <option value="">همه</option>
                  <option value="true">فعال</option>
                  <option value="false">غیرفعال</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">
                  تخفیف
                </label>
                <select
                  className="v-select"
                  value={filters.hasDiscount}
                  onChange={(event) => updateFilter("hasDiscount", event.target.value)}
                >
                  <option value="">همه محصولات</option>
                  <option value="true">فقط تخفیف‌دار</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">
                  مرتب‌سازی
                </label>
                <select
                  className="v-select"
                  value={filters.sort}
                  onChange={(event) => updateFilter("sort", event.target.value)}
                >
                  <option value="newest">جدیدترین</option>
                  <option value="oldest">قدیمی‌ترین</option>
                  <option value="cheapest">ارزان‌ترین</option>
                  <option value="expensive">گران‌ترین</option>
                  <option value="popular">محبوب‌ترین</option>
                  <option value="best_selling">پرفروش‌ترین</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-5">
              <p className="text-xs" style={{ color: "var(--v-text-secondary)" }}>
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
          </div>
        )}
      </section>

      {/* Bulk toolbar */}
      {selectedIds.size > 0 && (
        <section
          className="rounded-2xl p-4 space-y-4"
          style={{
            background: "rgba(115,103,240,.07)",
            border: "1px solid rgba(115,103,240,.22)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: "var(--v-primary)", color: "#fff" }}
              >
                <Icon icon="tabler:checkbox" className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-sm">
                  {selectedIds.size.toLocaleString("fa-IR")} محصول انتخاب شده
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--v-text-secondary)" }}>
                  عملیات زیر روی همه محصولات انتخاب‌شده اعمال می‌شود.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="v-btn v-btn-secondary v-btn-sm"
            >
              لغو انتخاب
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={handleBulkDelete}
              className="v-btn v-btn-sm"
              style={{
                color: "var(--v-error)",
                border: "1px solid rgba(255,76,81,.25)",
                background: "var(--v-card, white)",
              }}
            >
              <Icon icon="tabler:trash" className="w-4 h-4" />
              حذف انتخاب‌شده‌ها
            </button>

            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkUpdate({ isActive: true })}
              className="v-btn v-btn-secondary v-btn-sm"
            >
              <Icon icon="tabler:check" className="w-4 h-4" />
              فعال کردن
            </button>

            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkUpdate({ isActive: false })}
              className="v-btn v-btn-secondary v-btn-sm"
            >
              <Icon icon="tabler:ban" className="w-4 h-4" />
              غیرفعال کردن
            </button>

            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkUpdate({ publishStatus: "published" })}
              className="v-btn v-btn-secondary v-btn-sm"
            >
              <Icon icon="tabler:world" className="w-4 h-4" />
              انتشار
            </button>

            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkUpdate({ publishStatus: "draft" })}
              className="v-btn v-btn-secondary v-btn-sm"
            >
              <Icon icon="tabler:file-pencil" className="w-4 h-4" />
              پیش‌نویس
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="دسته‌بندی جدید"
                className="v-select"
                style={{ minWidth: 160, width: "auto" }}
                value={bulkCategoryId}
                onChange={(event) => setBulkCategoryId(event.target.value)}
              >
                <option value="">تغییر دسته‌بندی...</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={bulkBusy || !bulkCategoryId}
                onClick={() =>
                  void handleBulkUpdate({ categoryId: Number(bulkCategoryId) })
                }
                className="v-btn v-btn-secondary v-btn-sm"
              >
                اعمال دسته
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPriceModalOpen(true)}
              className="v-btn v-btn-primary v-btn-sm"
            >
              <Icon icon="tabler:currency-dollar" className="w-4 h-4" />
              تغییر قیمت
            </button>

            <button
              type="button"
              onClick={() =>
                exportCSV(products.filter((product) => selectedIds.has(product.id)))
              }
              className="v-btn v-btn-secondary v-btn-sm"
            >
              <Icon icon="tabler:file-download" className="w-4 h-4" />
              خروجی انتخاب‌شده‌ها
            </button>

            <label className="v-btn v-btn-secondary v-btn-sm cursor-pointer">
              <Icon icon="tabler:file-upload" className="w-4 h-4" />
              {importing ? "در حال ورود..." : "ورود CSV"}
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                disabled={importing}
                onChange={handleCSVImport}
              />
            </label>
          </div>
        </section>
      )}

      {/* Import result */}
      {importResults && (
        <section className="v-card p-4 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-bold">نتیجه ورود فایل</h3>
            <button
              type="button"
              onClick={() => setImportResults(null)}
              aria-label="بستن نتیجه ورود فایل"
            >
              <Icon icon="tabler:x" className="w-5 h-5" />
            </button>
          </div>
          <pre className="text-xs whitespace-pre-wrap overflow-auto max-h-48">
            {JSON.stringify(importResults, null, 2)}
          </pre>
        </section>
      )}

      {/* Product list */}
      <section className="v-card overflow-hidden" style={{ borderRadius: 18 }}>
        <div
          className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ borderBottom: "1px solid var(--v-border)" }}
        >
          <SectionTitle
            icon="tabler:list-details"
            title="فهرست محصولات"
            description="برای ویرایش یا حذف، از عملیات هر ردیف استفاده کنید."
          />
          <div className="flex items-center gap-2 text-xs" style={{ color: "var(--v-text-secondary)" }}>
            <Icon icon="tabler:database" className="w-4 h-4" />
            صفحه {page.toLocaleString("fa-IR")} از {totalPages.toLocaleString("fa-IR")}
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
              style={{ background: "var(--v-bg)", color: "var(--v-text-disabled)" }}
            >
              <Icon icon="tabler:package-off" className="w-8 h-8" />
            </div>
            <h3 className="font-bold mb-2">محصولی پیدا نشد</h3>
            <p className="text-sm mb-5" style={{ color: "var(--v-text-secondary)" }}>
              فیلترها را تغییر دهید یا اولین محصول خود را ثبت کنید.
            </p>
            <div className="flex justify-center flex-wrap gap-2">
              <button
                type="button"
                onClick={resetFilters}
                className="v-btn v-btn-secondary"
              >
                پاک کردن فیلترها
              </button>
              <Link href="/products/new" className="v-btn v-btn-primary">
                <Icon icon="tabler:plus" className="w-4 h-4" />
                افزودن محصول
              </Link>
            </div>
          </div>
        ) : !error ? (
          <>
            <div className="overflow-x-auto">
              <table className="v-table" style={{ minWidth: 1000 }}>
                <thead>
                  <tr>
                    <th style={{ width: 44 }}>
                      <input
                        type="checkbox"
                        className="v-checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        aria-label="انتخاب تمام محصولات این صفحه"
                      />
                    </th>
                    <th>محصول</th>
                    <th>دسته‌بندی / برند</th>
                    <th>قیمت</th>
                    <th>موجودی</th>
                    <th>وضعیت</th>
                    <th>برچسب‌ها</th>
                    <th style={{ width: 130 }}>عملیات</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => {
                    const selected = selectedIds.has(product.id);
                    const discounted =
                      product.salePrice != null &&
                      product.salePrice > 0 &&
                      product.salePrice < product.price;

                    return (
                      <tr
                        key={product.id}
                        style={{
                          background: selected
                            ? "rgba(115,103,240,.055)"
                            : undefined,
                        }}
                      >
                        <td>
                          <input
                            type="checkbox"
                            className="v-checkbox"
                            checked={selected}
                            onChange={() => toggleSelect(product.id)}
                            aria-label={`انتخاب ${product.title}`}
                          />
                        </td>

                        <td style={{ minWidth: 230 }}>
                          <div className="flex items-start gap-3">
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
                              <Link
                                href={`/products/${product.id}`}
                                className="font-semibold text-sm block max-w-[260px] truncate"
                                title={product.title}
                                style={{ color: "var(--v-text)" }}
                              >
                                {product.title}
                              </Link>
                              <p
                                className="text-xs mt-1"
                                style={{ color: "var(--v-text-secondary)" }}
                              >
                                شناسه: {product.id.toLocaleString("fa-IR")}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="space-y-1">
                            <p className="text-sm">
                              {product.category?.name || "بدون دسته‌بندی"}
                            </p>
                            <p className="text-xs" style={{ color: "var(--v-text-secondary)" }}>
                              {product.brand?.name || "بدون برند"}
                            </p>
                          </div>
                        </td>

                        <td style={{ minWidth: 140 }}>
                          <div className="space-y-1">
                            <p
                              className="font-bold text-sm whitespace-nowrap"
                              style={{ color: discounted ? "var(--v-error)" : "var(--v-text)" }}
                            >
                              {formatPrice(discounted ? product.salePrice : product.price)}
                            </p>
                            {discounted && (
                              <p
                                className="text-xs line-through whitespace-nowrap"
                                style={{ color: "var(--v-text-disabled)" }}
                              >
                                {formatPrice(product.price)}
                              </p>
                            )}
                          </div>
                        </td>

                        <td>
                          <div className="space-y-1">
                            <span
                              className={`v-badge ${
                                product.stock <= 0
                                  ? "v-badge-error"
                                  : product.stock <= product.lowStockThreshold
                                    ? "v-badge-warning"
                                    : "v-badge-success"
                              }`}
                            >
                              {product.stock <= 0
                                ? "ناموجود"
                                : `${product.stock.toLocaleString("fa-IR")} عدد`}
                            </span>
                            {product.stock > 0 &&
                              product.stock <= product.lowStockThreshold && (
                                <p className="text-[10px]" style={{ color: "var(--v-warning)" }}>
                                  موجودی کم
                                </p>
                              )}
                          </div>
                        </td>

                        <td>
                          <span className={`v-badge ${statusClass(product)}`}>
                            {statusText(product)}
                          </span>
                        </td>

                        <td style={{ minWidth: 100 }}>
                          <div className="flex flex-wrap gap-1 max-w-[140px]">
                            {(Array.isArray(product.tags) ? product.tags : [])
                              .slice(0, 2)
                              .map((tag, index) => (
                                <span
                                  key={`${tag}-${index}`}
                                  className="text-[11px] px-2 py-1 rounded-lg"
                                  style={{
                                    background: "rgba(115,103,240,.09)",
                                    color: "var(--v-primary)",
                                  }}
                                >
                                  {tag}
                                </span>
                              ))}
                            {product.tags?.length > 2 && (
                              <span className="text-[10px]" style={{ color: "var(--v-text-secondary)" }}>
                                +{product.tags.length - 2}
                              </span>
                            )}
                            {!product.tags?.length && (
                              <span style={{ color: "var(--v-text-disabled)" }}>—</span>
                            )}
                          </div>
                        </td>

                        <td>
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/products/${product.id}`}
                              className="v-btn v-btn-secondary v-btn-sm"
                              title="ویرایش محصول"
                              aria-label={`ویرایش ${product.title}`}
                            >
                              <Icon icon="tabler:edit" className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              disabled={deletingId === product.id}
                              onClick={() => void handleDelete(product.id)}
                              className="v-btn v-btn-sm"
                              style={{
                                color: "var(--v-error)",
                                border: "1px solid rgba(255,76,81,.2)",
                              }}
                              title="حذف محصول"
                              aria-label={`حذف ${product.title}`}
                            >
                              <Icon
                                icon={
                                  deletingId === product.id
                                    ? "tabler:loader-2"
                                    : "tabler:trash"
                                }
                                className={`w-4 h-4 ${deletingId === product.id ? "animate-spin" : ""}`}
                              />
                            </button>
                          </div>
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
              <p className="text-xs sm:text-sm" style={{ color: "var(--v-text-secondary)" }}>
                نمایش {products.length.toLocaleString("fa-IR")} محصول در این صفحه از مجموع{" "}
                {total.toLocaleString("fa-IR")} محصول
              </p>

              {totalPages > 1 && (
                <div className="flex items-center flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((previous) => Math.max(1, previous - 1))}
                    className="v-btn v-btn-secondary v-btn-sm"
                  >
                    <Icon icon="tabler:chevron-right" className="w-4 h-4" />
                    قبلی
                  </button>

                  {Array.from({ length: Math.min(5, totalPages) }, (_, index) => {
                    let pageNumber: number;

                    if (totalPages <= 5) pageNumber = index + 1;
                    else if (page <= 3) pageNumber = index + 1;
                    else if (page >= totalPages - 2) {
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
                        aria-current={pageNumber === page ? "page" : undefined}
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
                  })}

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() =>
                      setPage((previous) => Math.min(totalPages, previous + 1))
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

      {/* Bulk price modal */}
      {priceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-price-title"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/45 cursor-default"
            onClick={() => !savingPrice && setPriceModalOpen(false)}
            aria-label="بستن پنجره"
          />

          <div
            className="relative z-10 w-full max-w-lg p-5 sm:p-7 space-y-5"
            style={{
              background: "var(--v-card, white)",
              border: "1px solid var(--v-border)",
              borderRadius: 22,
              boxShadow: "0 25px 80px rgba(0,0,0,.2)",
              color: "var(--v-text)",
              maxHeight: "calc(100dvh - 2rem)",
              overflowY: "auto",
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <SectionTitle
                icon="tabler:currency-dollar"
                title="تغییر قیمت گروهی"
                description="قیمت محصولات انتخاب‌شده را یکجا به‌روزرسانی کنید."
              />
              <button
                type="button"
                disabled={savingPrice}
                onClick={() => setPriceModalOpen(false)}
                className="p-2 rounded-lg"
                aria-label="بستن"
              >
                <Icon icon="tabler:x" className="w-5 h-5" />
              </button>
            </div>

            <div
              className="rounded-xl p-3 flex items-center gap-3"
              style={{
                background: "rgba(115,103,240,.08)",
                color: "var(--v-primary)",
              }}
            >
              <Icon icon="tabler:checkbox" className="w-5 h-5" />
              <p className="text-sm font-semibold">
                {selectedIds.size.toLocaleString("fa-IR")} محصول انتخاب شده است.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                نوع تغییر قیمت
              </label>
              <select
                className="v-select"
                value={priceOperation}
                onChange={(event) =>
                  setPriceOperation(event.target.value as PriceOperation)
                }
              >
                <option value="percent">تغییر درصدی</option>
                <option value="fixed">تغییر با مبلغ ثابت</option>
                <option value="set">ثبت قیمت نهایی</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">مقدار</label>
              <input
                type="number"
                className="v-input"
                value={priceValue}
                onChange={(event) => setPriceValue(event.target.value)}
                placeholder="مثلاً ۱۰ یا ۵۰۰۰۰"
              />
              <p className="text-xs mt-2" style={{ color: "var(--v-text-secondary)" }}>
                {priceOperation === "percent"
                  ? "مثبت برای افزایش و منفی برای کاهش درصدی."
                  : priceOperation === "fixed"
                    ? "مبلغ ثابت؛ مقدار منفی برای کاهش قیمت."
                    : "قیمت نهایی به ریال را وارد کنید."}
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                قیمت موردنظر
              </label>
              <select
                className="v-select"
                value={priceTarget}
                onChange={(event) =>
                  setPriceTarget(event.target.value as PriceTarget)
                }
              >
                <option value="price">قیمت اصلی</option>
                <option value="salePrice">قیمت حراجی</option>
              </select>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <button
                type="button"
                disabled={savingPrice}
                onClick={() => setPriceModalOpen(false)}
                className="v-btn v-btn-secondary flex-1"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={savingPrice || !priceValue.trim()}
                onClick={() => void handleBulkPrice()}
                className="v-btn v-btn-primary flex-1"
              >
                {savingPrice ? (
                  <>
                    <Icon icon="tabler:loader-2" className="w-4 h-4 animate-spin" />
                    در حال اعمال...
                  </>
                ) : (
                  <>
                    <Icon icon="tabler:check" className="w-4 h-4" />
                    اعمال تغییرات
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}