"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { api, API_URL } from "@/lib/api";
import TagInput from "@/components/TagInput";
import TiptapEditor from "@/components/TiptapEditor";

interface Category {
  id: number;
  name: string;
  parentId: number | null;
}

interface Brand {
  id: number;
  name: string;
}

interface ImageObj {
  url: string;
  alt: string;
}

interface SpecRow {
  name: string;
  value: string;
}

interface ProductVariant {
  name: string;
  colorCode: string;
  sizeCode: string;
  sku: string;
  price: string;
  stock: string;
  isActive: boolean;
}
interface ProductVariantSize {
  name: string;
  sizeCode: string;
  sku: string;
  price: string;
  stock: string;
  isActive: boolean;
}

interface ProductColorGroup {
  name: string;
  colorCode: string;
  sizes: ProductVariantSize[];
}

const initialForm = {
  title: "",
  slug: "",
  shortDescription: "",
  description: "",
  price: "",
  accountingPrice:"",
  accountingTaxPercent: "0",
  salePrice: "",
  discountPercent: "",
  discountStartAt: "",
  discountEndAt: "",
  stock: "0",
  lowStockThreshold: "10",
  minOrderQty: "1",
  maxOrderQty: "0",
  categoryId: "",
  sku: "",
  barcode: "",
  status: "IN_STOCK",
  brandId: "",
  weight: "",
  length: "",
  width: "",
  height: "",
  videoUrl: "",
  tags: "",
  publishStatus: "PUBLISHED",
  relatedProductIds: "",
  trackVariantStock: false,
  metaTitle: "",
  metaDesc: "",
};

type ProductForm = typeof initialForm;

function toNumberOrNull(value: string) {
  return value.trim() === "" ? null : Number(value);
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function Field({
  label,
  children,
  hint,
  required = false,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  required?: boolean;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label
        className="block text-sm font-medium"
        style={{ color: "var(--v-text)" }}
      >
        {label}{" "}
        {required && (
          <span style={{ color: "var(--v-error, #dc2626)" }}>*</span>
        )}
      </label>
      {children}
      {hint && (
        <p
          className="text-xs leading-5"
          style={{ color: "var(--v-text-secondary)" }}
        >
          {hint}
        </p>
      )}
    </div>
  );
}

function Section({
  title,
  subtitle,
  icon,
  description,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="v-card overflow-hidden rounded-2xl">
      <div
        className="flex items-start gap-3 border-b px-5 py-4 sm:px-6"
        style={{ borderColor: "var(--v-border)" }}
      >
        <span
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{
            color: "var(--v-primary)",
            background:
              "var(--v-primary-soft, color-mix(in srgb, var(--v-primary) 10%, transparent))",
          }}
        >
          <Icon icon={icon} className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-bold" style={{ color: "var(--v-text)" }}>
            {title}
          </h2>
          {description && (
            <p
              className="mt-1 text-xs leading-5"
              style={{ color: "var(--v-text-secondary)" }}
            >
              {description}
            </p>
          )}
        </div>
      </div>
      <div className="space-y-5 p-5 sm:p-6">{children}</div>
    </section>
  );
}

const inputClass = "v-input w-full min-w-0";
const selectClass = "v-select w-full min-w-0";

export default function NewProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<ImageObj[]>([]);
  const [form, setForm] = useState<ProductForm>(initialForm);
  const [specifications, setSpecifications] = useState<SpecRow[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [colorGroups, setColorGroups] = useState<ProductColorGroup[]>([]);
  const [error, setError] = useState("");

  const updateForm = useCallback(
    <K extends keyof ProductForm>(key: K, value: ProductForm[K]) => {
      setForm((current) => ({ ...current, [key]: value }));
    },
    [],
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<Category[]>("/categories/admin/all"),
      api.get<Brand[]>("/brands"),
    ])
      .then(([cats, brds]) => {
        if (!active) return;
        setCategories(Array.isArray(cats) ? cats : []);
        setBrands(Array.isArray(brds) ? brds : []);
      })
      .catch(() => {
        if (active)
          setError(
            "بارگذاری دسته‌بندی‌ها یا برندها انجام نشد. صفحه را دوباره بارگذاری کنید.",
          );
      });
    return () => {
      active = false;
    };
  }, []);

  const descriptionText = useMemo(
    () =>
      (form.description || "")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .trim(),
    [form.description],
  );
  const wordCount = useMemo(
    () =>
      descriptionText ? descriptionText.split(/\s+/).filter(Boolean).length : 0,
    [descriptionText],
  );
  const contentImageCount = useMemo(
    () => (form.description.match(/<img\b/gi) || []).length,
    [form.description],
  );

   const handleDiscountPercentChange = (value: string) => {
    const originalPrice = Number(form.price) || 0;
    const percent = Number(value) || 0;

    const validPercent = Math.min(100, Math.max(0, percent));

    const salePrice =
      originalPrice > 0
        ? Math.round(originalPrice * (1 - validPercent / 100))
        : 0;

    setForm((previous) => ({
      ...previous,
      discountPercent: value,
      salePrice: value === "" ? "" : String(salePrice),
    }));
  };
  const keywordFound = Boolean(
    form.metaTitle.trim() &&
    descriptionText.toLowerCase().includes(form.metaTitle.trim().toLowerCase()),
  );

  function autoSlug() {
    if (!form.slug.trim() && form.title.trim())
      updateForm("slug", slugify(form.title));
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setError("");
    setUploading(true);

    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    try {
      const response = await fetch(`${API_URL}/upload/multiple`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("atlas_token") || ""}`,
        },
        body: formData,
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result?.message || "آپلود تصویر ناموفق بود.");

      const uploaded: ImageObj[] = Array.isArray(result.files)
        ? result.files
            .map((file: { url?: string; filename?: string; alt?: string }) => ({
              url:
                file.url || (file.filename ? `/uploads/${file.filename}` : ""),
              alt: file.alt || "",
            }))
            .filter((image: ImageObj) => Boolean(image.url))
        : result.url
          ? [{ url: result.url, alt: "" }]
          : [];

      if (!uploaded.length)
        throw new Error("آدرس تصویر از پاسخ سرور دریافت نشد.");
      setImages((current) => [...current, ...uploaded]);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "آپلود تصویر انجام نشد.",
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  function removeImage(url: string) {
    setImages((current) => current.filter((image) => image.url !== url));
  }

  function updateImageAlt(url: string, alt: string) {
    setImages((current) =>
      current.map((image) => (image.url === url ? { ...image, alt } : image)),
    );
  }

  function updateSpec(index: number, key: keyof SpecRow, value: string) {
    setSpecifications((current) =>
      current.map((row, i) => (i === index ? { ...row, [key]: value } : row)),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!form.title.trim()) {
      setError("عنوان محصول را وارد کنید.");
      return;
    }
    if (!form.categoryId) {
      setError("لطفاً دسته‌بندی محصول را انتخاب کنید.");
      return;
    }
    if (form.price.trim() === "" || Number(form.price) < 0) {
      setError("قیمت محصول را به‌درستی وارد کنید.");
      return;
    }
    if (form.salePrice && Number(form.salePrice) < 0) {
      setError("قیمت تخفیف‌خورده نمی‌تواند منفی باشد.");
      return;
    }
    if (form.salePrice && Number(form.salePrice) > Number(form.price)) {
      setError("قیمت تخفیف‌خورده نباید بیشتر از قیمت اصلی باشد.");
      return;
    }

    if (form.trackVariantStock) {
      if (colorGroups.length === 0) {
        setError("حداقل یک رنگ اضافه کنید.");
        return;
      }

      const seenCombinations = new Set<string>();

      for (let colorIndex = 0; colorIndex < colorGroups.length; colorIndex++) {
        const group = colorGroups[colorIndex];
        const colorRow = colorIndex + 1;
        const colorCode = group.colorCode.trim();

        if (!group.name.trim()) {
          setError(`نام رنگ شماره ${colorRow} را وارد کنید.`);
          return;
        }

        if (!/^\d+$/.test(colorCode)) {
          setError(`کد رنگ شماره ${colorRow} باید فقط شامل رقم باشد.`);
          return;
        }

        if (group.sizes.length === 0) {
          setError(`برای رنگ «${group.name}» حداقل یک سایز اضافه کنید.`);
          return;
        }

        for (let sizeIndex = 0; sizeIndex < group.sizes.length; sizeIndex++) {
          const size = group.sizes[sizeIndex];
          const sizeRow = sizeIndex + 1;
          const sizeCode = size.sizeCode.trim();

          if (!size.name.trim()) {
            setError(
              `نام سایز شماره ${sizeRow} در رنگ «${group.name}» را وارد کنید.`,
            );
            return;
          }

          if (!/^\d+$/.test(sizeCode)) {
            setError(
              `کد سایز شماره ${sizeRow} در رنگ «${group.name}» باید فقط شامل رقم باشد.`,
            );
            return;
          }

          const combination = `${colorCode}-${sizeCode}`;

          if (seenCombinations.has(combination)) {
            setError(`ترکیب کد رنگ و سایز «${combination}» تکراری است.`);
            return;
          }

          seenCombinations.add(combination);

          const stock = Number(size.stock);

          if (
            size.stock.trim() === "" ||
            !Number.isInteger(stock) ||
            stock < 0
          ) {
            setError(
              `موجودی سایز «${size.name}» در رنگ «${group.name}» باید عدد صحیح و غیرمنفی باشد.`,
            );
            return;
          }

          if (size.price.trim() !== "") {
            const price = Number(size.price);

            if (!Number.isInteger(price) || price < 0) {
              setError(
                `قیمت اختصاصی سایز «${size.name}» در رنگ «${group.name}» باید عدد صحیح و غیرمنفی باشد.`,
              );
              return;
            }
          }
        }
      }
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: form.slug.trim() || slugify(form.title),
        price: Number(form.price),
        accountingPrice:Number(form.price),
        accountingTaxPercent: 0,
        salePrice: toNumberOrNull(form.salePrice),
        discountPercent: toNumberOrNull(form.discountPercent),
        discountStartAt: form.discountStartAt || null,
        discountEndAt: form.discountEndAt || null,
        stock: Number(form.stock || 0),
        variants: form.trackVariantStock
          ? colorGroups.flatMap((group) =>
              group.sizes.map((size) => ({
                name: `${group.name.trim()} - ${size.name.trim()}`,
                colorCode: group.colorCode.trim(),
                sizeCode: size.sizeCode.trim(),
                sku: size.sku.trim() || undefined,
                price: size.price.trim() ? Number(size.price) : undefined,
                stock: Number(size.stock),
                isActive: size.isActive,
              })),
            )
          : [],

        lowStockThreshold: Number(form.lowStockThreshold || 0),
        minOrderQty: Number(form.minOrderQty || 1),
        maxOrderQty: Number(form.maxOrderQty || 0),
        categoryId: Number(form.categoryId),
        brandId: form.brandId ? Number(form.brandId) : null,
        weight: toNumberOrNull(form.weight),
        length: toNumberOrNull(form.length),
        width: toNumberOrNull(form.width),
        height: toNumberOrNull(form.height),
        images: images.filter((image) => image.url),
        tags: form.tags || null,
        specifications: specifications.filter(
          (item) => item.name.trim() && item.value.trim(),
        ),
        relatedProductIds: form.relatedProductIds
          ? form.relatedProductIds
              .split(",")
              .map((item) => Number(item.trim()))
              .filter((id) => Number.isInteger(id) && id > 0)
          : [],
      };

      await api.post("/products", payload);
      router.push("/products");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : String(submitError || "ذخیره محصول ناموفق بود."),
      );
      setSaving(false);
    }
  }

  return (
    <div
      dir="rtl"
      className="mx-auto w-full max-w-[1500px] animate-fade-in pb-28"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div
            className="mb-2 flex items-center gap-2 text-xs"
            style={{ color: "var(--v-text-secondary)" }}
          >
            <Link href="/products" className="transition hover:underline">
              محصولات
            </Link>
            <Icon icon="tabler:chevron-left" className="h-3.5 w-3.5" />
            <span>افزودن محصول</span>
          </div>
          <h1
            className="text-2xl font-extrabold tracking-tight sm:text-3xl"
            style={{ color: "var(--v-text)" }}
          >
            افزودن محصول جدید
          </h1>
          <p
            className="mt-2 text-sm"
            style={{ color: "var(--v-text-secondary)" }}
          >
            اطلاعات محصول را تکمیل کنید؛ فیلدهای ستاره‌دار الزامی هستند.
          </p>
        </div>
        <Link
          href="/products"
          className="v-btn v-btn-secondary inline-flex items-center justify-center gap-2 self-start sm:self-auto"
        >
          <Icon icon="tabler:arrow-right" className="h-4 w-4" /> بازگشت به
          محصولات
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-xl border p-4 text-sm"
          style={{
            borderColor: "var(--v-error, #dc2626)",
            color: "var(--v-error, #dc2626)",
            background:
              "color-mix(in srgb, var(--v-error, #dc2626) 7%, transparent)",
          }}
        >
          <Icon
            icon="tabler:alert-circle"
            className="mt-0.5 h-5 w-5 shrink-0"
          />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="بستن پیام"
            className="text-lg leading-none"
          >
            ×
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_350px] xl:gap-6">
          <div className="min-w-0 space-y-5">
            <Section
              title="اطلاعات پایه"
              icon="tabler:info-circle"
              description="نام، آدرس و توضیحات قابل‌نمایش محصول"
            >
              <Field label="عنوان محصول" required>
                <input
                  className={inputClass}
                  type="text"
                  required
                  maxLength={250}
                  autoFocus
                  value={form.title}
                  onChange={(e) => updateForm("title", e.target.value)}
                  onBlur={autoSlug}
                  placeholder="مثلاً گوشی موبایل مدل ..."
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field
                  label="نامک (Slug)"
                  hint="برای آدرس صفحه محصول استفاده می‌شود."
                >
                  <input
                    className={inputClass}
                    dir="ltr"
                    value={form.slug}
                    onChange={(e) => updateForm("slug", e.target.value)}
                    placeholder="product-name"
                  />
                </Field>
                <Field label="وضعیت موجودی">
                  <select
                    className={selectClass}
                    value={form.status}
                    onChange={(e) => updateForm("status", e.target.value)}
                  >
                    <option value="in_stock">موجود</option>
                    <option value="out_of_stock">ناموجود</option>
                    <option value="coming_soon">به‌زودی</option>
                    <option value="display_only">فقط نمایش</option>
                  </select>
                </Field>
              </div>
              <Field
                label="توضیح کوتاه"
                hint="یک معرفی کوتاه برای نمایش در کارت محصول."
              >
                <textarea
                  className={inputClass}
                  rows={3}
                  maxLength={500}
                  value={form.shortDescription}
                  onChange={(e) =>
                    updateForm("shortDescription", e.target.value)
                  }
                  placeholder="چند جمله درباره ویژگی اصلی محصول..."
                />
                <div
                  className="text-left text-xs"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  {form.shortDescription.length}/500
                </div>
              </Field>
              <Field label="توضیحات کامل">
                <TiptapEditor
                  value={form.description}
                  onChange={(html: string) => updateForm("description", html)}
                  placeholder="توضیحات کامل محصول را وارد کنید..."
                  minHeight={280}
                />
              </Field>
            </Section>

            <Section
              title="قیمت‌گذاری و تخفیف"
              subtitle="قیمت اصلی، قیمت فروش ویژه و بازه زمانی تخفیف"
              icon="tabler:currency-rial"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="قیمت اصلی (ریال)" required>
                  <input
                    required
                    min="0"
                    type="number"
                    className={inputClass}
                    placeholder="مثلاً 2500000"
                    value={form.price}
                    onChange={(e) => updateForm("price", e.target.value)}
                  />
                </Field>

                <Field label="درصد تخفیف">
                  <input
                    min="0"
                    max="100"
                    type="number"
                    className={inputClass}
                    placeholder="مثلاً 8"
                    value={form.discountPercent}
                    onChange={(e) =>
                      handleDiscountPercentChange(e.target.value)
                    }
                  />
                </Field>

                <div
                  className="rounded-xl border p-4"
                  style={{
                    borderColor: "var(--v-border)",
                    background: "var(--v-bg)",
                  }}
                >
                  <p
                    className="text-xs"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    قیمت نهایی نمایشی
                  </p>
                  <p
                    className="mt-2 text-lg font-extrabold"
                    style={{ color: "var(--v-primary)" }}
                  >
                    {Number(form.salePrice || form.price || 0).toLocaleString(
                      "fa-IR",
                    )}{" "}
                    ریال
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="شروع تخفیف">
                  <input
                    type="datetime-local"
                    className={inputClass}
                    dir="ltr"
                    value={form.discountStartAt}
                    onChange={(e) =>
                      updateForm("discountStartAt", e.target.value)
                    }
                  />
                </Field>

                <Field label="پایان تخفیف">
                  <input
                    type="datetime-local"
                    className={inputClass}
                    dir="ltr"
                    value={form.discountEndAt}
                    onChange={(e) =>
                      updateForm("discountEndAt", e.target.value)
                    }
                  />
                </Field>
              </div>
            </Section>

            <Section
              title="موجودی و انبار"
              icon="tabler:package"
              description="شناسه‌های انبار و محدودیت تعداد سفارش"
            >
              {/* <div className="rounded-xl border p-4 sm:col-span-2 lg:col-span-3">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={form.trackVariantStock}
                    onChange={(e) =>
                      updateForm("trackVariantStock", e.target.checked)
                    }
                  />
                  <span>
                    <span className="block font-medium">
                      مدیریت موجودی بر اساس تنوع‌ها
                    </span>
                    <span
                      className="mt-1 block text-sm"
                      style={{ color: "var(--v-text-secondary)" }}
                    >
                      موجودی قابل فروش محصول از مجموع موجودی تنوع‌های فعال آن
                      محاسبه می‌شود.
                    </span>
                  </span>
                </label>
              </div> */}

              {form.trackVariantStock && (
                <div
                  className="space-y-4 rounded-xl border p-4"
                  style={{ borderColor: "var(--v-border)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">تنوع‌های محصول</h3>
                      <p
                        className="mt-1 text-xs"
                        style={{ color: "var(--v-text-secondary)" }}
                      >
                        ابتدا هر رنگ را یک‌بار اضافه کنید، سپس سایزها و موجودی
                        هر سایز را وارد کنید.
                      </p>
                    </div>

                    <button
                      type="button"
                      className="v-btn v-btn-secondary"
                      onClick={() =>
                        setColorGroups((current) => [
                          ...current,
                          { name: "", colorCode: "", sizes: [] },
                        ])
                      }
                    >
                      افزودن رنگ
                    </button>
                  </div>

                  {colorGroups.length === 0 && (
                    <p
                      className="rounded-lg p-3 text-sm"
                      style={{
                        background: "var(--v-bg)",
                        color: "var(--v-text-secondary)",
                      }}
                    >
                      هنوز رنگی اضافه نشده است.
                    </p>
                  )}

                  {colorGroups.map((group, groupIndex) => (
                    <div
                      key={groupIndex}
                      className="space-y-4 rounded-xl border p-4"
                      style={{ borderColor: "var(--v-border)" }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-semibold">رنگ {groupIndex + 1}</h4>
                        <button
                          type="button"
                          className="text-sm"
                          style={{ color: "var(--v-error, #dc2626)" }}
                          onClick={() =>
                            setColorGroups((current) =>
                              current.filter(
                                (_, index) => index !== groupIndex,
                              ),
                            )
                          }
                        >
                          حذف رنگ
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field label="نام رنگ" required>
                          <input
                            className={inputClass}
                            required
                            value={group.name}
                            onChange={(e) =>
                              setColorGroups((current) =>
                                current.map((item, index) =>
                                  index === groupIndex
                                    ? { ...item, name: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            placeholder="مثلاً سفید"
                          />
                        </Field>

                        <Field label="کد رنگ حسابداری" required>
                          <input
                            className={inputClass}
                            required
                            dir="ltr"
                            value={group.colorCode}
                            onChange={(e) =>
                              setColorGroups((current) =>
                                current.map((item, index) =>
                                  index === groupIndex
                                    ? { ...item, colorCode: e.target.value }
                                    : item,
                                ),
                              )
                            }
                            placeholder="01"
                          />
                        </Field>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="text-sm font-semibold">
                            سایزهای این رنگ
                          </h5>
                          <button
                            type="button"
                            className="v-btn v-btn-secondary"
                            onClick={() =>
                              setColorGroups((current) =>
                                current.map((item, index) =>
                                  index === groupIndex
                                    ? {
                                        ...item,
                                        sizes: [
                                          ...item.sizes,
                                          {
                                            name: "",
                                            sizeCode: "",
                                            sku: "",
                                            price: "",
                                            stock: "0",
                                            isActive: true,
                                          },
                                        ],
                                      }
                                    : item,
                                ),
                              )
                            }
                          >
                            افزودن سایز
                          </button>
                        </div>

                        {group.sizes.length === 0 && (
                          <p
                            className="rounded-lg p-3 text-sm"
                            style={{
                              background: "var(--v-bg)",
                              color: "var(--v-text-secondary)",
                            }}
                          >
                            هنوز سایزی برای این رنگ اضافه نشده است.
                          </p>
                        )}

                        {group.sizes.map((size, sizeIndex) => (
                          <div
                            key={sizeIndex}
                            className="space-y-3 rounded-lg border p-3"
                            style={{ borderColor: "var(--v-border)" }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-medium">
                                سایز {sizeIndex + 1}
                              </span>
                              <button
                                type="button"
                                className="text-sm"
                                style={{ color: "var(--v-error, #dc2626)" }}
                                onClick={() =>
                                  setColorGroups((current) =>
                                    current.map((item, index) =>
                                      index === groupIndex
                                        ? {
                                            ...item,
                                            sizes: item.sizes.filter(
                                              (_, index) => index !== sizeIndex,
                                            ),
                                          }
                                        : item,
                                    ),
                                  )
                                }
                              >
                                حذف سایز
                              </button>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              <Field label="نام سایز" required>
                                <input
                                  className={inputClass}
                                  required
                                  value={size.name}
                                  onChange={(e) =>
                                    setColorGroups((current) =>
                                      current.map((item, index) =>
                                        index === groupIndex
                                          ? {
                                              ...item,
                                              sizes: item.sizes.map(
                                                (entry, i) =>
                                                  i === sizeIndex
                                                    ? {
                                                        ...entry,
                                                        name: e.target.value,
                                                      }
                                                    : entry,
                                              ),
                                            }
                                          : item,
                                      ),
                                    )
                                  }
                                  placeholder="مثلاً متوسط یا L"
                                />
                              </Field>

                              <Field label="کد سایز حسابداری" required>
                                <input
                                  className={inputClass}
                                  required
                                  dir="ltr"
                                  value={size.sizeCode}
                                  onChange={(e) =>
                                    setColorGroups((current) =>
                                      current.map((item, index) =>
                                        index === groupIndex
                                          ? {
                                              ...item,
                                              sizes: item.sizes.map(
                                                (entry, i) =>
                                                  i === sizeIndex
                                                    ? {
                                                        ...entry,
                                                        sizeCode:
                                                          e.target.value,
                                                      }
                                                    : entry,
                                              ),
                                            }
                                          : item,
                                      ),
                                    )
                                  }
                                  placeholder="02"
                                />
                              </Field>

                              <Field label="موجودی اولیه" required>
                                <input
                                  className={inputClass}
                                  type="number"
                                  min="0"
                                  step="1"
                                  required
                                  value={size.stock}
                                  onChange={(e) =>
                                    setColorGroups((current) =>
                                      current.map((item, index) =>
                                        index === groupIndex
                                          ? {
                                              ...item,
                                              sizes: item.sizes.map(
                                                (entry, i) =>
                                                  i === sizeIndex
                                                    ? {
                                                        ...entry,
                                                        stock: e.target.value,
                                                      }
                                                    : entry,
                                              ),
                                            }
                                          : item,
                                      ),
                                    )
                                  }
                                />
                              </Field>

                              <Field label="SKU">
                                <input
                                  className={inputClass}
                                  dir="ltr"
                                  value={size.sku}
                                  onChange={(e) =>
                                    setColorGroups((current) =>
                                      current.map((item, index) =>
                                        index === groupIndex
                                          ? {
                                              ...item,
                                              sizes: item.sizes.map(
                                                (entry, i) =>
                                                  i === sizeIndex
                                                    ? {
                                                        ...entry,
                                                        sku: e.target.value,
                                                      }
                                                    : entry,
                                              ),
                                            }
                                          : item,
                                      ),
                                    )
                                  }
                                />
                              </Field>

                              <Field
                                label="قیمت اختصاصی سایز (ریال)"
                                hint="اختیاری؛ خالی یعنی قیمت محصول"
                              >
                                <input
                                  className={inputClass}
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={size.price}
                                  onChange={(e) =>
                                    setColorGroups((current) =>
                                      current.map((item, index) =>
                                        index === groupIndex
                                          ? {
                                              ...item,
                                              sizes: item.sizes.map(
                                                (entry, i) =>
                                                  i === sizeIndex
                                                    ? {
                                                        ...entry,
                                                        price: e.target.value,
                                                      }
                                                    : entry,
                                              ),
                                            }
                                          : item,
                                      ),
                                    )
                                  }
                                />
                              </Field>

                              <label className="flex items-center gap-2 text-sm">
                                <input
                                  type="checkbox"
                                  checked={size.isActive}
                                  onChange={(e) =>
                                    setColorGroups((current) =>
                                      current.map((item, index) =>
                                        index === groupIndex
                                          ? {
                                              ...item,
                                              sizes: item.sizes.map(
                                                (entry, i) =>
                                                  i === sizeIndex
                                                    ? {
                                                        ...entry,
                                                        isActive:
                                                          e.target.checked,
                                                      }
                                                    : entry,
                                              ),
                                            }
                                          : item,
                                      ),
                                    )
                                  }
                                />
                                سایز فعال و قابل فروش باشد
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="موجودی">
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(e) => updateForm("stock", e.target.value)}
                  />
                </Field>
                <Field label="هشدار موجودی کم">
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="1"
                    value={form.lowStockThreshold}
                    onChange={(e) =>
                      updateForm("lowStockThreshold", e.target.value)
                    }
                  />
                </Field>
                <Field label="حداقل تعداد خرید">
                  <input
                    className={inputClass}
                    type="number"
                    min="1"
                    step="1"
                    value={form.minOrderQty}
                    onChange={(e) => updateForm("minOrderQty", e.target.value)}
                  />
                </Field>
                <Field label="حداکثر تعداد خرید" hint="عدد صفر یعنی نامحدود.">
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="1"
                    value={form.maxOrderQty}
                    onChange={(e) => updateForm("maxOrderQty", e.target.value)}
                  />
                </Field>
                <Field label="کد کالا (SKU)">
                  <input
                    className={inputClass}
                    dir="ltr"
                    value={form.sku}
                    onChange={(e) => updateForm("sku", e.target.value)}
                    placeholder="SKU-001"
                  />
                </Field>
                <Field label="بارکد">
                  <input
                    className={inputClass}
                    dir="ltr"
                    value={form.barcode}
                    onChange={(e) => updateForm("barcode", e.target.value)}
                    placeholder="Barcode"
                  />
                </Field>
              </div>
            </Section>

            <Section
              title="تصاویر محصول"
              icon="tabler:photo"
              description="تصاویر واضح انتخاب کنید و برای دسترس‌پذیری متن جایگزین بنویسید."
            >
              <label
                className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition hover:opacity-80"
                style={{
                  borderColor: "var(--v-border)",
                  background: "var(--v-bg)",
                }}
              >
                <span
                  className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{
                    background:
                      "var(--v-primary-soft, color-mix(in srgb, var(--v-primary) 10%, transparent))",
                    color: "var(--v-primary)",
                  }}
                >
                  <Icon icon="tabler:cloud-upload" className="h-6 w-6" />
                </span>
                <span
                  className="text-sm font-semibold"
                  style={{ color: "var(--v-text)" }}
                >
                  {uploading
                    ? "در حال بارگذاری تصاویر..."
                    : "برای انتخاب تصاویر کلیک کنید"}
                </span>
                <span
                  className="mt-1 text-xs"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  فرمت‌های تصویری مجاز در سرور شما
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  disabled={uploading}
                  onChange={handleImageUpload}
                />
              </label>
              {images.length > 0 && (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {images.map((image, index) => (
                    <div
                      key={`${image.url}-${index}`}
                      className="min-w-0 overflow-hidden rounded-xl border p-2"
                      style={{ borderColor: "var(--v-border)" }}
                    >
                      <div
                        className="relative mb-2 aspect-square overflow-hidden rounded-lg"
                        style={{ background: "var(--v-bg)" }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={image.url}
                          alt={image.alt}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(image.url)}
                          aria-label="حذف تصویر"
                          className="absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-full shadow"
                          style={{
                            background: "var(--v-surface, #fff)",
                            color: "var(--v-error, #dc2626)",
                          }}
                        >
                          <Icon icon="tabler:trash" className="h-4 w-4" />
                        </button>
                        {index === 0 && (
                          <span
                            className="absolute bottom-2 right-2 rounded-md px-2 py-1 text-[10px] font-semibold"
                            style={{
                              color: "white",
                              background: "rgba(0,0,0,.6)",
                            }}
                          >
                            تصویر اول
                          </span>
                        )}
                      </div>
                      <input
                        className={inputClass}
                        value={image.alt}
                        onChange={(e) =>
                          updateImageAlt(image.url, e.target.value)
                        }
                        placeholder="متن جایگزین تصویر"
                        aria-label={`متن جایگزین تصویر ${index + 1}`}
                      />
                    </div>
                  ))}
                </div>
              )}
            </Section>

            <Section
              title="ویدیو محصول"
              icon="tabler:video"
              description="در صورت وجود، لینک ویدیوی معرفی را وارد کنید."
            >
              <Field label="لینک ویدیو">
                <input
                  className={inputClass}
                  type="url"
                  dir="ltr"
                  value={form.videoUrl}
                  onChange={(e) => updateForm("videoUrl", e.target.value)}
                  placeholder="https://example.com/video"
                />
              </Field>
            </Section>

            <Section
              title="مشخصات فنی"
              icon="tabler:list-details"
              description="ویژگی‌ها را به‌صورت نام و مقدار اضافه کنید."
            >
              {specifications.length === 0 && (
                <div
                  className="rounded-xl border border-dashed p-5 text-center text-sm"
                  style={{
                    borderColor: "var(--v-border)",
                    color: "var(--v-text-secondary)",
                  }}
                >
                  هنوز مشخصه‌ای اضافه نشده است.
                </div>
              )}
              <div className="space-y-3">
                {specifications.map((spec, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_40px] items-start gap-2"
                  >
                    <input
                      className={inputClass}
                      value={spec.name}
                      onChange={(e) =>
                        updateSpec(index, "name", e.target.value)
                      }
                      placeholder="نام مشخصه"
                      aria-label="نام مشخصه"
                    />
                    <input
                      className={inputClass}
                      value={spec.value}
                      onChange={(e) =>
                        updateSpec(index, "value", e.target.value)
                      }
                      placeholder="مقدار"
                      aria-label="مقدار مشخصه"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSpecifications((current) =>
                          current.filter((_, i) => i !== index),
                        )
                      }
                      className="flex h-10 w-10 items-center justify-center rounded-lg border"
                      style={{
                        borderColor: "var(--v-border)",
                        color: "var(--v-error, #dc2626)",
                      }}
                      aria-label="حذف مشخصه"
                    >
                      <Icon icon="tabler:trash" className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  setSpecifications((current) => [
                    ...current,
                    { name: "", value: "" },
                  ])
                }
                className="v-btn v-btn-secondary inline-flex items-center gap-2"
              >
                <Icon icon="tabler:plus" className="h-4 w-4" /> افزودن مشخصه
              </button>
            </Section>

            <Section
              title="وزن و ابعاد"
              icon="tabler:dimensions"
              description="برای محاسبه حمل‌ونقل، در صورت نیاز تکمیل کنید."
            >
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <Field label="وزن (گرم)">
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="any"
                    value={form.weight}
                    onChange={(e) => updateForm("weight", e.target.value)}
                  />
                </Field>
                <Field label="طول (سانتی‌متر)">
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="any"
                    value={form.length}
                    onChange={(e) => updateForm("length", e.target.value)}
                  />
                </Field>
                <Field label="عرض (سانتی‌متر)">
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="any"
                    value={form.width}
                    onChange={(e) => updateForm("width", e.target.value)}
                  />
                </Field>
                <Field label="ارتفاع (سانتی‌متر)">
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="any"
                    value={form.height}
                    onChange={(e) => updateForm("height", e.target.value)}
                  />
                </Field>
              </div>
            </Section>

            <Section
              title="تحلیل محتوای سئو"
              icon="tabler:chart-bar"
              description="این شاخص‌ها راهنمای اولیه‌اند و جایگزین بررسی کامل سئو نیستند."
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div
                  className="rounded-xl p-4 text-center"
                  style={{ background: "var(--v-bg)" }}
                >
                  <div
                    className="text-2xl font-extrabold"
                    style={{ color: "var(--v-primary)" }}
                  >
                    {wordCount}
                  </div>
                  <div
                    className="mt-1 text-xs"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    کلمات توضیحات
                  </div>
                </div>
                <div
                  className="rounded-xl p-4 text-center"
                  style={{ background: "var(--v-bg)" }}
                >
                  <div
                    className="text-2xl font-extrabold"
                    style={{
                      color: keywordFound
                        ? "var(--v-success, #16a34a)"
                        : "var(--v-text-secondary)",
                    }}
                  >
                    {form.metaTitle.trim() ? (keywordFound ? "✓" : "—") : "—"}
                  </div>
                  <div
                    className="mt-1 text-xs"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    عنوان سئو در توضیحات
                  </div>
                </div>
                <div
                  className="rounded-xl p-4 text-center"
                  style={{ background: "var(--v-bg)" }}
                >
                  <div
                    className="text-2xl font-extrabold"
                    style={{ color: "var(--v-primary)" }}
                  >
                    {contentImageCount}
                  </div>
                  <div
                    className="mt-1 text-xs"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    تصاویر داخل محتوا
                  </div>
                </div>
              </div>
            </Section>
          </div>

          <aside className="min-w-0 space-y-5 xl:sticky xl:top-5">
            <Section title="دسته‌بندی و برند" icon="tabler:category">
              <Field label="دسته‌بندی اصلی" required>
                <select
                  className={selectClass}
                  required
                  value={form.categoryId}
                  onChange={(e) => updateForm("categoryId", e.target.value)}
                >
                  <option value="">انتخاب دسته‌بندی</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="برند">
                <select
                  className={selectClass}
                  value={form.brandId}
                  onChange={(e) => updateForm("brandId", e.target.value)}
                >
                  <option value="">بدون برند</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              </Field>
            </Section>

            <Section title="انتشار و ارتباطات" icon="tabler:send">
              <Field label="وضعیت انتشار">
                <select
                  className={selectClass}
                  value={form.publishStatus}
                  onChange={(e) => updateForm("publishStatus", e.target.value)}
                >
                  <option value="published">منتشر شده</option>
                  <option value="draft">پیش‌نویس</option>
                  <option value="pending_review">در انتظار بررسی</option>
                </select>
              </Field>
              <Field
                label="محصولات مرتبط"
                hint="شناسه محصولات را با کاما جدا کنید؛ مثال: 2, 5, 8"
              >
                <input
                  className={inputClass}
                  dir="ltr"
                  value={form.relatedProductIds}
                  onChange={(e) =>
                    updateForm("relatedProductIds", e.target.value)
                  }
                  placeholder="2, 5, 8"
                />
              </Field>
            </Section>

            <Section title="برچسب‌ها" icon="tabler:tags">
              <Field
                label="برچسب‌های محصول"
                hint="برای جدا کردن برچسب‌ها از کاما یا روش تعریف‌شده در ورودی استفاده کنید."
              >
                <TagInput
                  value={form.tags}
                  onChange={(value: string) => updateForm("tags", value)}
                  placeholder="مثلاً پرفروش، جدید، پیشنهاد ویژه"
                />
              </Field>
            </Section>

            <Section
              title="تنظیمات سئو"
              icon="tabler:search"
              description="عنوان و توضیحی که در نتایج جست‌وجو نمایش داده می‌شود."
            >
              <Field
                label="عنوان سئو"
                hint={`${form.metaTitle.length}/60 کاراکتر`}
              >
                <input
                  className={inputClass}
                  maxLength={70}
                  value={form.metaTitle}
                  onChange={(e) => updateForm("metaTitle", e.target.value)}
                  placeholder="عنوان مناسب برای موتور جست‌وجو"
                />
              </Field>
              <Field
                label="توضیحات سئو"
                hint={`${form.metaDesc.length}/160 کاراکتر`}
              >
                <textarea
                  className={inputClass}
                  rows={4}
                  maxLength={200}
                  value={form.metaDesc}
                  onChange={(e) => updateForm("metaDesc", e.target.value)}
                  placeholder="خلاصه‌ای کوتاه و جذاب از محصول..."
                />
              </Field>
              <div
                className="rounded-xl border p-3"
                style={{ borderColor: "var(--v-border)" }}
              >
                <div
                  className="mb-1 text-xs"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  پیش‌نمایش تقریبی در جست‌وجو
                </div>
                <div
                  className="truncate text-sm font-semibold"
                  style={{ color: "var(--v-primary)" }}
                >
                  {form.metaTitle || form.title || "عنوان محصول"}
                </div>
                <p
                  className="mt-1 line-clamp-3 text-xs leading-5"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  {form.metaDesc ||
                    form.shortDescription ||
                    "توضیحات محصول در این قسمت نمایش داده می‌شود."}
                </p>
              </div>
            </Section>

            <div className="v-card rounded-2xl p-5">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    background: "var(--v-bg)",
                    color: "var(--v-primary)",
                  }}
                >
                  <Icon icon="tabler:clipboard-check" className="h-5 w-5" />
                </span>
                <div>
                  <div className="font-bold" style={{ color: "var(--v-text)" }}>
                    آماده ذخیره؟
                  </div>
                  <div
                    className="mt-1 text-xs"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    موارد ستاره‌دار را بررسی کنید.
                  </div>
                </div>
              </div>
              <div
                className="mt-4 space-y-2 text-sm"
                style={{ color: "var(--v-text-secondary)" }}
              >
                <div className="flex items-center justify-between">
                  <span>تصاویر انتخاب‌شده</span>
                  <strong style={{ color: "var(--v-text)" }}>
                    {images.length}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span>مشخصات فنی</span>
                  <strong style={{ color: "var(--v-text)" }}>
                    {
                      specifications.filter(
                        (item) => item.name.trim() && item.value.trim(),
                      ).length
                    }
                  </strong>
                </div>
              </div>
              <button
                type="submit"
                disabled={saving || uploading}
                className="v-btn v-btn-primary mt-5 flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />{" "}
                    در حال ذخیره...
                  </>
                ) : (
                  <>
                    <Icon icon="tabler:device-floppy" className="h-4 w-4" />{" "}
                    ذخیره محصول
                  </>
                )}
              </button>
              <Link
                href="/products"
                className="v-btn v-btn-secondary mt-2 flex w-full items-center justify-center"
              >
                انصراف
              </Link>
            </div>
          </aside>
        </div>

        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t p-3 backdrop-blur-xl sm:px-6"
          style={{
            borderColor: "var(--v-border)",
            background:
              "color-mix(in srgb, var(--v-surface, white) 90%, transparent)",
          }}
        >
          <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3">
            <div
              className="hidden text-sm sm:block"
              style={{ color: "var(--v-text-secondary)" }}
            >
              پس از بررسی اطلاعات، محصول را ذخیره کنید.
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              <Link
                href="/products"
                className="v-btn v-btn-secondary flex-1 justify-center sm:flex-none"
              >
                انصراف
              </Link>
              <button
                type="submit"
                disabled={saving || uploading}
                className="v-btn v-btn-primary flex flex-1 items-center justify-center gap-2 sm:min-w-44 sm:flex-none disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />{" "}
                    در حال ذخیره...
                  </>
                ) : (
                  <>
                    <Icon icon="tabler:device-floppy" className="h-4 w-4" />{" "}
                    ذخیره محصول
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
