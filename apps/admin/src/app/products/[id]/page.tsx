"use client";

import {
  useState,
  useEffect,
  type FormEvent,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { mediaUrl } from "@/lib/media";
import { api } from "@/lib/api";
import TagInput from "@/components/TagInput";
import TiptapEditor from "@/components/TiptapEditor";

interface Category {
  id: number;
  name: string;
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

interface AttributeDefinition {
  id?: number;
  name: string;
  values: string[];
}

interface ProductVariant {
  id?: number;
  name: string;
  sku?: string;
  price: number | null;
  stock: number;
  attributes: Record<string, unknown>;
  images: string[];
  isActive?: boolean;
  colorCode?: string | null;
  sizeCode?: string | null;
}

interface ProductVariantSize {
  id?: number;
  name: string;
  sizeCode: string;
  sku?: string;
  price: number | null;
  stock: number;
  attributes: Record<string, unknown>;
  images: string[];
  isActive: boolean;
}

interface ProductColorGroup {
  name: string;
  colorCode: string;
  sizes: ProductVariantSize[];
}

interface ProductForm {
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: string;
  salePrice: string;
  discountPercent: string;
  discountStartAt: string;
  discountEndAt: string;
  stock: string;
  lowStockThreshold: string;
  minOrderQty: string;
  maxOrderQty: string;
  categoryId: string;
  sku: string;
  barcode: string;
  status: string;
  isActive: boolean;
  brandId: string;
  weight: string;
  length: string;
  width: string;
  height: string;
  videoUrl: string;
  tags: string;
  publishStatus: string;
  relatedProductIds: string;
  metaTitle: string;
  metaDesc: string;
  trackVariantStock: boolean;
}

const initialForm: ProductForm = {
  trackVariantStock: false,
  title: "",
  slug: "",
  shortDescription: "",
  description: "",
  price: "",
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
  status: "in_stock",
  isActive: true,
  brandId: "",
  weight: "",
  length: "",
  width: "",
  height: "",
  videoUrl: "",
  tags: "",
  publishStatus: "published",
  relatedProductIds: "",
  metaTitle: "",
  metaDesc: "",
};

const inputClass =
  "v-input w-full transition-all duration-200 focus:outline-none";

function Section({
  title,
  subtitle,
  icon,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  icon: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`v-card overflow-hidden rounded-2xl border shadow-sm ${className}`}
      style={{
        borderColor: "var(--v-border)",
        background: "var(--v-card, white)",
      }}
    >
      <div
        className="flex items-start gap-3 border-b px-5 py-4 sm:px-6"
        style={{ borderColor: "var(--v-border)" }}
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            background: "var(--v-primary-soft, #eef2ff)",
            color: "var(--v-primary)",
          }}
        >
          <Icon icon={icon} className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <h2
            className="text-base font-bold sm:text-lg"
            style={{ color: "var(--v-text)" }}
          >
            {title}
          </h2>

          {subtitle && (
            <p
              className="mt-1 text-xs leading-6 sm:text-sm"
              style={{ color: "var(--v-text-secondary)" }}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">{children}</div>
    </section>
  );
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
    <div className="min-w-0 space-y-2">
      <label
        className="block text-sm font-medium"
        style={{ color: "var(--v-text)" }}
      >
        {label}
        {required && (
          <span className="mr-1 text-red-500" aria-hidden="true">
            *
          </span>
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

function SelectField({
  value,
  onChange,
  children,
  required = false,
}: {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <select
      required={required}
      className="v-select w-full"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {children}
    </select>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center"
      style={{
        borderColor: "var(--v-border)",
        background: "var(--v-bg)",
      }}
    >
      <Icon
        icon={icon}
        className="mb-3 h-9 w-9"
        style={{ color: "var(--v-text-secondary)" }}
      />
      <p className="text-sm font-semibold" style={{ color: "var(--v-text)" }}>
        {title}
      </p>
      <p
        className="mt-1 text-xs leading-6"
        style={{ color: "var(--v-text-secondary)" }}
      >
        {description}
      </p>
    </div>
  );
}

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [form, setForm] = useState<ProductForm>(initialForm);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [images, setImages] = useState<ImageObj[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [colorGroups, setColorGroups] = useState<ProductColorGroup[]>([]);
  const [attrDefs, setAttrDefs] = useState<AttributeDefinition[]>([]);
  const [specifications, setSpecifications] = useState<SpecRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pageError, setPageError] = useState("");

  const updateForm = <K extends keyof ProductForm>(
    key: K,
    value: ProductForm[K],
  ) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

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

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      setLoading(true);
      setPageError("");

      try {
        const [cats, brds, product] = await Promise.all([
          api.get<Category[]>("/categories/admin/all"),
          api.get<Brand[]>("/brands"),
          api.get<any>(`/products/${id}`),
        ]);

        if (cancelled) return;

        setCategories(cats);
        setBrands(brds);

        const fmt = (value: unknown) => value ?? "";

        setForm({
          trackVariantStock: product.trackVariantStock ?? false,
          title: String(fmt(product.title)),
          slug: String(fmt(product.slug)),
          shortDescription: String(fmt(product.shortDescription)),
          description: String(fmt(product.description)),
          price: String(product.price ?? ""),
          salePrice: product.salePrice != null ? String(product.salePrice) : "",
          discountPercent:
            product.discountPercent != null
              ? String(product.discountPercent)
              : "",
          discountStartAt: product.discountStartAt
            ? product.discountStartAt.slice(0, 16)
            : "",
          discountEndAt: product.discountEndAt
            ? product.discountEndAt.slice(0, 16)
            : "",
          stock: String(product.stock ?? 0),
          lowStockThreshold: String(product.lowStockThreshold ?? 10),
          minOrderQty: String(product.minOrderQty ?? 1),
          maxOrderQty: String(product.maxOrderQty ?? 0),
          categoryId:
            product.categoryId != null ? String(product.categoryId) : "",
          sku: String(fmt(product.sku)),
          barcode: String(fmt(product.barcode)),
          status: product.status || "in_stock",
          isActive: product.isActive ?? true,
          brandId: product.brandId != null ? String(product.brandId) : "",
          weight: product.weight != null ? String(product.weight) : "",
          length: product.length != null ? String(product.length) : "",
          width: product.width != null ? String(product.width) : "",
          height: product.height != null ? String(product.height) : "",
          videoUrl: String(fmt(product.videoUrl)),
          tags: Array.isArray(product.tags) ? product.tags.join(", ") : "",
          publishStatus: product.publishStatus || "published",
          relatedProductIds: Array.isArray(product.relatedProductIds)
            ? product.relatedProductIds.join(", ")
            : "",
          metaTitle: String(fmt(product.metaTitle)),
          metaDesc: String(fmt(product.metaDesc)),
        });

        setImages(
          Array.isArray(product.images)
            ? product.images.map((image: any) =>
                typeof image === "string" ? { url: image, alt: "" } : image,
              )
            : [],
        );

        setVariants(
          Array.isArray(product.variants)
            ? product.variants.map((variant: any) => ({
                ...variant,
                attributes:
                  variant.attributes &&
                  typeof variant.attributes === "object" &&
                  !Array.isArray(variant.attributes)
                    ? variant.attributes
                    : {},
                images: Array.isArray(variant.images)
                  ? variant.images.map((image: any) =>
                      typeof image === "string" ? image : image.url,
                    )
                  : [],
              }))
            : [],
        );

        const loadedVariants: ProductVariant[] = Array.isArray(product.variants)
          ? product.variants.map((variant: any) => ({
              ...variant,
              colorCode: variant.colorCode ?? null,
              sizeCode: variant.sizeCode ?? null,
              attributes:
                variant.attributes &&
                typeof variant.attributes === "object" &&
                !Array.isArray(variant.attributes)
                  ? variant.attributes
                  : {},
              images: Array.isArray(variant.images)
                ? variant.images.map((image: any) =>
                    typeof image === "string" ? image : image.url,
                  )
                : [],
            }))
          : [];

        const groupedColors = new Map<string, ProductColorGroup>();

        loadedVariants.forEach((variant) => {
          const colorCode = variant.colorCode ?? "";
          const groupKey = colorCode || `legacy-${variant.id ?? variant.name}`;

          if (!groupedColors.has(groupKey)) {
            const nameParts = (variant.name || "").split(" - ");

            groupedColors.set(groupKey, {
              name: colorCode
                ? nameParts.length > 1
                  ? nameParts[0]
                  : variant.name || ""
                : variant.name || "",
              colorCode,
              sizes: [],
            });
          }

          const nameParts = (variant.name || "").split(" - ");
          const sizeName =
            colorCode && nameParts.length > 1
              ? nameParts.slice(1).join(" - ")
              : variant.name || "";

          groupedColors.get(groupKey)!.sizes.push({
            id: variant.id,
            name: sizeName,
            sizeCode: variant.sizeCode ?? "",
            sku: variant.sku ?? "",
            price: variant.price ?? null,
            stock: variant.stock ?? 0,
            attributes: variant.attributes,
            images: variant.images,
            isActive: variant.isActive ?? true,
          });
        });

        setColorGroups(Array.from(groupedColors.values()));

        setAttrDefs(
          Array.isArray(product.attrDefs)
            ? product.attrDefs.map((attribute: any) => ({
                ...attribute,
                values: Array.isArray(attribute.values) ? attribute.values : [],
              }))
            : [],
        );

        setSpecifications(
          Array.isArray(product.specifications)
            ? product.specifications.map((specification: any) => ({
                name: specification.name ?? "",
                value: specification.value ?? "",
              }))
            : [],
        );
      } catch (error) {
        console.error("PRODUCT LOAD ERROR:", error);

        if (!cancelled) {
          setPageError(
            "دریافت اطلاعات محصول با خطا مواجه شد. لطفاً دوباره تلاش کنید.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (id) loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("لطفاً یک فایل تصویری انتخاب کنید.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const data = new FormData();
      data.append("file", file);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/upload`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${
              localStorage.getItem("atlas_token") || ""
            }`,
          },
          body: data,
        },
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message ||
            result.error ||
            `آپلود تصویر ناموفق بود (${response.status})`,
        );
      }

      const uploadedUrl =
        result.url ||
        result.files?.[0]?.url ||
        (result.files?.[0]?.filename
          ? `/uploads/${result.files[0].filename}`
          : null);

      if (!uploadedUrl) {
        throw new Error("آدرس تصویر از سرور دریافت نشد.");
      }

      setImages((previous) => [...previous, { url: uploadedUrl, alt: "" }]);
    } catch (error) {
      console.error("UPLOAD ERROR:", error);
      alert(error instanceof Error ? error.message : "آپلود تصویر ناموفق بود.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const totalVariantStock = colorGroups.reduce(
    (total, group) =>
      total +
      group.sizes.reduce((sum, size) => sum + (Number(size.stock) || 0), 0),
    0,
  );

  const accountingStock = Number(form.stock || 0);
  const remainingStock = accountingStock - totalVariantStock;

  const removeImage = (url: string) => {
    setImages((previous) => previous.filter((image) => image.url !== url));
  };

  const updateImageAlt = (url: string, alt: string) => {
    setImages((previous) =>
      previous.map((image) => (image.url === url ? { ...image, alt } : image)),
    );
  };

  const updateSpecification = (
    index: number,
    key: keyof SpecRow,
    value: string,
  ) => {
    setSpecifications((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    );
  };

  const updateAttribute = (
    index: number,
    key: "name" | "values",
    value: string,
  ) => {
    setAttrDefs((previous) =>
      previous.map((attribute, itemIndex) =>
        itemIndex === index
          ? {
              ...attribute,
              [key]:
                key === "values"
                  ? value
                      .split(",")
                      .map((item) => item.trim())
                      .filter(Boolean)
                  : value,
            }
          : attribute,
      ),
    );
  };

  const addColorGroup = () => {
    setColorGroups((previous) => [
      ...previous,
      {
        name: "",
        colorCode: "",
        sizes: [],
      },
    ]);
  };

  const updateVariant = (index: number, patch: Partial<ProductVariant>) => {
    setVariants((previous) =>
      previous.map((variant, itemIndex) =>
        itemIndex === index ? { ...variant, ...patch } : variant,
      ),
    );
  };

  const updateColorGroup = (
    groupIndex: number,
    patch: Partial<ProductColorGroup>,
  ) => {
    setColorGroups((previous) =>
      previous.map((group, index) =>
        index === groupIndex ? { ...group, ...patch } : group,
      ),
    );
  };

  const removeColorSize = (groupIndex: number, sizeIndex: number) => {
    setColorGroups((previous) =>
      previous.map((group, index) =>
        index === groupIndex
          ? {
              ...group,
              sizes: group.sizes.filter(
                (_, itemIndex) => itemIndex !== sizeIndex,
              ),
            }
          : group,
      ),
    );
  };

  const addColorSize = (groupIndex: number) => {
    setColorGroups((previous) =>
      previous.map((group, index) =>
        index === groupIndex
          ? {
              ...group,
              sizes: [
                ...group.sizes,
                {
                  name: "",
                  sizeCode: "",
                  sku: "",
                  price: null,
                  stock: 0,
                  attributes: {},
                  images: [],
                  isActive: true,
                },
              ],
            }
          : group,
      ),
    );
  };

  const removeColorGroup = (groupIndex: number) => {
    setColorGroups((previous) =>
      previous.filter((_, index) => index !== groupIndex),
    );
  };

  const updateColorSize = (
    groupIndex: number,
    sizeIndex: number,
    patch: Partial<ProductVariantSize>,
  ) => {
    setColorGroups((previous) =>
      previous.map((group, index) =>
        index === groupIndex
          ? {
              ...group,
              sizes: group.sizes.map((size, itemIndex) =>
                itemIndex === sizeIndex ? { ...size, ...patch } : size,
              ),
            }
          : group,
      ),
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim()) {
      alert("عنوان محصول را وارد کنید.");
      return;
    }

    if (!form.categoryId) {
      alert("لطفاً دسته‌بندی محصول را انتخاب کنید.");
      return;
    }

    setSaving(true);
    setPageError("");

    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug || undefined,
        shortDescription: form.shortDescription || undefined,
        description: form.description || undefined,
        price: Number.parseFloat(form.price) || 0,
        accountingPrice: Number.parseFloat(form.price) || 0,
        accountingTaxPercent: 0,
        salePrice: form.salePrice ? Number.parseFloat(form.salePrice) : null,
        discountPercent: form.discountPercent
          ? Number.parseFloat(form.discountPercent)
          : undefined,
        discountStartAt: form.discountStartAt || undefined,
        discountEndAt: form.discountEndAt || undefined,
        stock: Number.parseInt(form.stock, 10) || 0,
        lowStockThreshold: Number.parseInt(form.lowStockThreshold, 10) || 10,
        minOrderQty: Number.parseInt(form.minOrderQty, 10) || 1,
        maxOrderQty: Number.parseInt(form.maxOrderQty, 10) || 0,
        categoryId: Number.parseInt(form.categoryId, 10),
        sku: form.sku || null,
        barcode: form.barcode || null,
        status: form.status,
        isActive: form.isActive,
        trackVariantStock: form.trackVariantStock,
        brandId: form.brandId ? Number.parseInt(form.brandId, 10) : null,
        weight: form.weight ? Number.parseFloat(form.weight) : undefined,
        length: form.length ? Number.parseFloat(form.length) : undefined,
        width: form.width ? Number.parseFloat(form.width) : undefined,
        height: form.height ? Number.parseFloat(form.height) : undefined,
        videoUrl: form.videoUrl || undefined,
        tags: form.tags
          ? form.tags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean)
          : undefined,
        publishStatus: form.publishStatus || "published",
        relatedProductIds: form.relatedProductIds
          ? form.relatedProductIds
              .split(",")
              .map((value) => Number.parseInt(value.trim(), 10))
              .filter((value) => !Number.isNaN(value))
          : undefined,
        metaTitle: form.metaTitle || undefined,
        metaDesc: form.metaDesc || undefined,
        images: images.filter((image) => image.url),

        variants: form.trackVariantStock
          ? colorGroups.flatMap((group) =>
              group.sizes.map((size) => ({
                id: size.id || undefined,
                name: `${group.name.trim()} - ${size.name.trim()}`,
                sku: size.sku?.trim() || undefined,
                colorCode: group.colorCode.trim() || null,
                sizeCode: size.sizeCode.trim() || null,
                price: size.price,
                stock: size.stock,
                attributes: size.attributes ?? {},
                images: size.images ?? [],
                isActive: size.isActive,
              })),
            )
          : variants.map((variant) => ({
              id: variant.id || undefined,
              name: variant.name,
              sku: variant.sku || undefined,
              colorCode: variant.colorCode || null,
              sizeCode: variant.sizeCode || null,
              price: variant.price,
              stock: variant.stock,
              attributes: variant.attributes,
              images: variant.images || [],
              isActive: variant.isActive ?? true,
            })),

        attrDefs: attrDefs.map((attribute) => ({
          id: attribute.id || undefined,
          name: attribute.name,
          values: attribute.values,
        })),
        specifications: specifications.filter(
          (specification) =>
            specification.name.trim() && specification.value.trim(),
        ),
      };

      await api.put(`/products/${id}`, payload);

      console.log("SENT VARIANTS:", JSON.stringify(payload.variants, null, 2));

      router.push("/products");
      router.push("/products");
    } catch (error) {
      console.error("PRODUCT SAVE ERROR:", error);
      alert(
        error instanceof Error ? error.message : "ذخیره تغییرات ناموفق بود.",
      );
      setSaving(false);
    }
  };

  const descriptionText = (form.description || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim();

  const wordCount = descriptionText
    ? descriptionText.split(/\s+/).filter(Boolean).length
    : 0;

  const keyword = form.metaTitle.trim();
  const hasKeyword = keyword ? descriptionText.includes(keyword) : false;

  const descriptionImageCount =
    (form.description || "").match(/<img[\s>]/gi)?.length || 0;

  const statusLabel: Record<string, string> = {
    in_stock: "موجود",
    out_of_stock: "ناموجود",
    coming_soon: "به‌زودی",
    display_only: "فقط نمایش",
  };

  if (loading) {
    return (
      <div dir="rtl" className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6">
        <div className="space-y-3">
          <div
            className="h-8 w-48 animate-pulse rounded-lg"
            style={{ background: "var(--v-border)" }}
          />
          <div
            className="h-4 w-72 max-w-full animate-pulse rounded-lg"
            style={{ background: "var(--v-border)" }}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-48 animate-pulse rounded-2xl border"
                style={{
                  background: "var(--v-card, white)",
                  borderColor: "var(--v-border)",
                }}
              />
            ))}
          </div>
          <div
            className="h-72 animate-pulse rounded-2xl border"
            style={{
              background: "var(--v-card, white)",
              borderColor: "var(--v-border)",
            }}
          />
        </div>
      </div>
    );
  }

  if (pageError) {
    return (
      <div dir="rtl" className="mx-auto max-w-3xl p-4 sm:p-8">
        <div
          className="rounded-2xl border p-6 text-center sm:p-10"
          style={{
            background: "var(--v-card, white)",
            borderColor: "var(--v-border)",
          }}
        >
          <Icon
            icon="tabler:alert-triangle"
            className="mx-auto mb-4 h-12 w-12 text-red-500"
          />
          <h1 className="text-xl font-bold" style={{ color: "var(--v-text)" }}>
            بارگذاری محصول ناموفق بود
          </h1>
          <p
            className="mt-3 text-sm leading-7"
            style={{ color: "var(--v-text-secondary)" }}
          >
            {pageError}
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="v-btn v-btn-primary"
            >
              <Icon icon="tabler:refresh" className="h-4 w-4" />
              تلاش مجدد
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="mx-auto max-w-[1600px] space-y-6 pb-28 sm:p-5 lg:p-7"
    >
      {/* سربرگ صفحه */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
            style={{
              background: "var(--v-primary-soft, #eef2ff)",
              color: "var(--v-primary)",
            }}
          >
            <Icon icon="tabler:edit" className="h-6 w-6" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1
                className="text-xl font-extrabold sm:text-2xl"
                style={{ color: "var(--v-text)" }}
              >
                ویرایش محصول
              </h1>

              <span
                className="rounded-full px-3 py-1 text-xs font-medium"
                style={{
                  background: "var(--v-bg)",
                  color: "var(--v-text-secondary)",
                }}
              >
                شناسه: {id}
              </span>
            </div>

            <p
              className="mt-2 text-sm leading-6"
              style={{ color: "var(--v-text-secondary)" }}
            >
              اطلاعات محصول، قیمت، موجودی و تنظیمات نمایش آن را مدیریت کنید.
            </p>
          </div>
        </div>

        <Link
          href="/products"
          className="v-btn v-btn-secondary inline-flex items-center justify-center gap-2 self-start sm:self-auto"
        >
          <Icon icon="tabler:arrow-right" className="h-4 w-4" />
          بازگشت به محصولات
        </Link>
      </header>

      {/* خلاصه وضعیت */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div
          className="flex items-center gap-3 rounded-2xl border p-4"
          style={{
            background: "var(--v-card, white)",
            borderColor: "var(--v-border)",
          }}
        >
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ background: "var(--v-bg)" }}
          >
            <Icon
              icon="tabler:package"
              className="h-5 w-5"
              style={{ color: "var(--v-primary)" }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs" style={{ color: "var(--v-text-secondary)" }}>
              موجودی فعلی
            </p>
            <p
              className="mt-1 truncate text-base font-bold"
              style={{ color: "var(--v-text)" }}
            >
              {Number(form.stock || 0).toLocaleString("fa-IR")} عدد
            </p>
          </div>
        </div>

        <div
          className="flex items-center gap-3 rounded-2xl border p-4"
          style={{
            background: "var(--v-card, white)",
            borderColor: "var(--v-border)",
          }}
        >
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ background: "var(--v-bg)" }}
          >
            <Icon
              icon="tabler:currency-rial"
              className="h-5 w-5"
              style={{ color: "#16a34a" }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs" style={{ color: "var(--v-text-secondary)" }}>
              قیمت محصول
            </p>
            <p
              className="mt-1 truncate text-base font-bold"
              style={{ color: "var(--v-text)" }}
            >
              {Number(form.price || 0).toLocaleString("fa-IR")} ریال
            </p>
          </div>
        </div>

        <div
          className="col-span-2 flex items-center gap-3 rounded-2xl border p-4 sm:col-span-1"
          style={{
            background: "var(--v-card, white)",
            borderColor: "var(--v-border)",
          }}
        >
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ background: "var(--v-bg)" }}
          >
            <Icon
              icon={form.isActive ? "tabler:eye" : "tabler:eye-off"}
              className="h-5 w-5"
              style={{
                color: form.isActive ? "#16a34a" : "#dc2626",
              }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs" style={{ color: "var(--v-text-secondary)" }}>
              وضعیت محصول
            </p>
            <p
              className="mt-1 truncate text-base font-bold"
              style={{ color: "var(--v-text)" }}
            >
              {form.isActive ? "فعال" : "غیرفعال"} ·{" "}
              {statusLabel[form.status] || form.status}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* ستون اصلی */}
          <div className="min-w-0 space-y-5">
            <Section
              title="اطلاعات پایه"
              subtitle="نام، آدرس صفحه و توضیحات محصول"
              icon="tabler:info-circle"
            >
              <Field label="عنوان محصول" required>
                <input
                  required
                  type="text"
                  className={inputClass}
                  placeholder="مثلاً گوشی موبایل سامسونگ"
                  value={form.title}
                  onChange={(e) => updateForm("title", e.target.value)}
                />
              </Field>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Field
                  label="نامک (Slug)"
                  hint="برای آدرس صفحه محصول استفاده می‌شود."
                >
                  <input
                    type="text"
                    dir="ltr"
                    className={inputClass}
                    placeholder="product-name"
                    value={form.slug}
                    onChange={(e) => updateForm("slug", e.target.value)}
                  />
                </Field>

                <Field label="وضعیت موجودی">
                  <SelectField
                    value={form.status}
                    onChange={(value) => updateForm("status", value)}
                  >
                    <option value="in_stock">موجود</option>
                    <option value="out_of_stock">ناموجود</option>
                    <option value="coming_soon">به‌زودی</option>
                    <option value="display_only">فقط نمایش</option>
                  </SelectField>
                </Field>
              </div>

              <Field label="توضیح کوتاه">
                <textarea
                  className={`${inputClass} min-h-24 resize-y`}
                  rows={3}
                  placeholder="یک معرفی کوتاه و کاربردی از محصول بنویسید..."
                  value={form.shortDescription}
                  onChange={(e) =>
                    updateForm("shortDescription", e.target.value)
                  }
                />
              </Field>

              <Field
                label="توضیحات کامل محصول"
                hint="برای خوانایی بهتر، توضیحات را با تیتر و پاراگراف‌های کوتاه تنظیم کنید."
              >
                <div
                  className="overflow-hidden rounded-xl border"
                  style={{ borderColor: "var(--v-border)" }}
                >
                  <TiptapEditor
                    value={form.description}
                    onChange={(html) => updateForm("description", html)}
                    placeholder="توضیحات کامل محصول را وارد کنید..."
                    minHeight={300}
                  />
                </div>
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
              subtitle="تعداد کالا، آستانه هشدار و محدودیت خرید"
              icon="tabler:building-warehouse"
            >
              <div className="sm:col-span-2 lg:col-span-3 rounded-xl border p-4">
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
                      با فعال‌سازی این گزینه، موجودی قابل فروش محصول از مجموع
                      موجودی تنوع‌های آن محاسبه می‌شود و فروش باید از موجودی
                      تنوع انتخاب‌شده کم کند.
                    </span>
                  </span>
                </label>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="موجودی فعلی">
                  <input
                    min="0"
                    type="number"
                    className={inputClass}
                    value={form.stock}
                    onChange={(e) => updateForm("stock", e.target.value)}
                  />
                </Field>

                <Field
                  label="هشدار موجودی کم"
                  hint="وقتی موجودی به این عدد برسد، نیاز به بررسی دارد."
                >
                  <input
                    min="0"
                    type="number"
                    className={inputClass}
                    value={form.lowStockThreshold}
                    onChange={(e) =>
                      updateForm("lowStockThreshold", e.target.value)
                    }
                  />
                </Field>

                <Field label="SKU">
                  <input
                    dir="ltr"
                    type="text"
                    className={inputClass}
                    placeholder="SKU-001"
                    value={form.sku}
                    onChange={(e) => updateForm("sku", e.target.value)}
                  />
                </Field>

                <Field label="بارکد">
                  <input
                    dir="ltr"
                    type="text"
                    className={inputClass}
                    placeholder="Barcode"
                    value={form.barcode}
                    onChange={(e) => updateForm("barcode", e.target.value)}
                  />
                </Field>

                <Field label="حداقل تعداد سفارش">
                  <input
                    min="1"
                    type="number"
                    className={inputClass}
                    value={form.minOrderQty}
                    onChange={(e) => updateForm("minOrderQty", e.target.value)}
                  />
                </Field>

                <Field
                  label="حداکثر تعداد سفارش"
                  hint="عدد صفر به معنی نامحدود است."
                >
                  <input
                    min="0"
                    type="number"
                    className={inputClass}
                    value={form.maxOrderQty}
                    onChange={(e) => updateForm("maxOrderQty", e.target.value)}
                  />
                </Field>
              </div>
            </Section>

            <Section
              title="تصاویر محصول"
              subtitle="تصویر اصلی و تصاویر تکمیلی محصول را مدیریت کنید."
              icon="tabler:photo"
            >
              {images.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {images.map((image, index) => (
                    <div
                      key={`${image.url}-${index}`}
                      className="group relative min-w-0 overflow-hidden rounded-xl border"
                      style={{
                        borderColor: "var(--v-border)",
                        background: "var(--v-bg)",
                      }}
                    >
                      <div className="relative aspect-square overflow-hidden">
                        <img
                          src={mediaUrl(image.url)}
                          alt={image.alt || form.title || "تصویر محصول"}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />

                        {index === 0 && (
                          <span className="absolute right-2 top-2 rounded-full bg-black/65 px-2 py-1 text-[10px] font-medium text-white">
                            تصویر اول
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => removeImage(image.url)}
                          aria-label="حذف تصویر"
                          title="حذف تصویر"
                          className="absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-red-500 text-white opacity-100 shadow transition hover:bg-red-600 sm:opacity-0 sm:group-hover:opacity-100"
                        >
                          <Icon icon="tabler:trash" className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="space-y-2 p-3">
                        <p
                          className="truncate text-xs font-medium"
                          style={{ color: "var(--v-text-secondary)" }}
                        >
                          تصویر {index + 1}
                        </p>
                        <input
                          type="text"
                          className={inputClass}
                          placeholder="متن جایگزین تصویر"
                          value={image.alt}
                          onChange={(e) =>
                            updateImageAlt(image.url, e.target.value)
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon="tabler:photo-plus"
                  title="هنوز تصویری اضافه نشده است"
                  description="برای نمایش بهتر محصول، یک یا چند تصویر باکیفیت اضافه کنید."
                />
              )}

              <label
                className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition hover:opacity-80 ${
                  uploading ? "pointer-events-none opacity-60" : ""
                }`}
                style={{
                  borderColor: "var(--v-border)",
                  color: "var(--v-primary)",
                  background: "var(--v-bg)",
                }}
              >
                {uploading ? (
                  <Icon
                    icon="tabler:loader-2"
                    className="h-5 w-5 animate-spin"
                  />
                ) : (
                  <Icon icon="tabler:upload" className="h-5 w-5" />
                )}

                {uploading ? "در حال بارگذاری..." : "انتخاب و بارگذاری تصویر"}

                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={handleImageUpload}
                />
              </label>

              <p
                className="text-xs leading-6"
                style={{ color: "var(--v-text-secondary)" }}
              >
                متن جایگزین تصاویر به دسترس‌پذیری و بهینه‌سازی موتورهای جستجو
                کمک می‌کند.
              </p>
            </Section>

            <Section
              title="ویدئوی محصول"
              subtitle="در صورت وجود، لینک ویدئوی معرفی محصول را وارد کنید."
              icon="tabler:video"
            >
              <Field label="آدرس ویدئو">
                <input
                  type="url"
                  dir="ltr"
                  className={inputClass}
                  placeholder="https://example.com/video"
                  value={form.videoUrl}
                  onChange={(e) => updateForm("videoUrl", e.target.value)}
                />
              </Field>
            </Section>

            <Section
              title="مشخصات فنی"
              subtitle="ویژگی‌هایی مانند جنس، رنگ، حافظه یا سایر مشخصات محصول"
              icon="tabler:list-details"
            >
              {specifications.length === 0 ? (
                <EmptyState
                  icon="tabler:clipboard-list"
                  title="مشخصه‌ای ثبت نشده است"
                  description="می‌توانید مشخصات فنی محصول را به‌صورت نام و مقدار اضافه کنید."
                />
              ) : (
                <div className="space-y-3">
                  {specifications.map((specification, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-1 items-start gap-3 rounded-xl border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_44px]"
                      style={{ borderColor: "var(--v-border)" }}
                    >
                      <input
                        className={inputClass}
                        placeholder="نام مشخصه"
                        value={specification.name}
                        onChange={(e) =>
                          updateSpecification(index, "name", e.target.value)
                        }
                      />

                      <input
                        className={inputClass}
                        placeholder="مقدار مشخصه"
                        value={specification.value}
                        onChange={(e) =>
                          updateSpecification(index, "value", e.target.value)
                        }
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setSpecifications((previous) =>
                            previous.filter((_, i) => i !== index),
                          )
                        }
                        className="flex h-10 w-full items-center justify-center rounded-lg border text-red-500 transition hover:bg-red-50 sm:w-11"
                        style={{ borderColor: "var(--v-border)" }}
                        aria-label="حذف مشخصه"
                        title="حذف مشخصه"
                      >
                        <Icon icon="tabler:trash" className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  setSpecifications((previous) => [
                    ...previous,
                    { name: "", value: "" },
                  ])
                }
                className="v-btn v-btn-secondary inline-flex items-center gap-2"
              >
                <Icon icon="tabler:plus" className="h-4 w-4" />
                افزودن مشخصه
              </button>
            </Section>

            <Section
              title="وزن و ابعاد"
              subtitle="برای محاسبه حمل‌ونقل و نمایش اطلاعات تکمیلی"
              icon="tabler:dimensions"
            >
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Field label="وزن (گرم)">
                  <input
                    min="0"
                    type="number"
                    className={inputClass}
                    value={form.weight}
                    onChange={(e) => updateForm("weight", e.target.value)}
                  />
                </Field>

                <Field label="طول (سانتی‌متر)">
                  <input
                    min="0"
                    type="number"
                    className={inputClass}
                    value={form.length}
                    onChange={(e) => updateForm("length", e.target.value)}
                  />
                </Field>

                <Field label="عرض (سانتی‌متر)">
                  <input
                    min="0"
                    type="number"
                    className={inputClass}
                    value={form.width}
                    onChange={(e) => updateForm("width", e.target.value)}
                  />
                </Field>

                <Field label="ارتفاع (سانتی‌متر)">
                  <input
                    min="0"
                    type="number"
                    className={inputClass}
                    value={form.height}
                    onChange={(e) => updateForm("height", e.target.value)}
                  />
                </Field>
              </div>
            </Section>

            <Section
              title="تنوع‌های محصول"
              subtitle="مدیریت رنگ، سایز، ویژگی‌ها و موجودی"
              icon="tabler:layers-subtract"
            >
              <div className="space-y-4">
                {/* ویژگی‌های محصول */}
                <details
                  className="group overflow-hidden rounded-xl border"
                  style={{ borderColor: "var(--v-border)" }}
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3 [&::-webkit-details-marker]:hidden">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                        style={{
                          background: "var(--v-bg)",
                          color: "var(--v-text-secondary)",
                        }}
                      >
                        <Icon
                          icon="tabler:adjustments-horizontal"
                          className="h-5 w-5"
                        />
                      </span>

                      <div>
                        <p
                          className="text-sm font-bold"
                          style={{ color: "var(--v-text)" }}
                        >
                          ویژگی‌های محصول
                        </p>
                        <p
                          className="mt-1 text-xs"
                          style={{ color: "var(--v-text-secondary)" }}
                        >
                          {attrDefs.length.toLocaleString("fa-IR")} ویژگی تعریف
                          شده
                        </p>
                      </div>
                    </div>

                    <Icon
                      icon="tabler:chevron-down"
                      className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
                    />
                  </summary>

                  <div
                    className="space-y-2 border-t p-3"
                    style={{ borderColor: "var(--v-border)" }}
                  >
                    {attrDefs.map((attribute, index) => (
                      <div
                        key={attribute.id || index}
                        className="grid grid-cols-1 items-center gap-2 rounded-lg border p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_36px]"
                        style={{ borderColor: "var(--v-border)" }}
                      >
                        <input
                          className={inputClass}
                          placeholder="نام ویژگی؛ مثلاً جنس"
                          value={attribute.name}
                          onChange={(e) =>
                            updateAttribute(index, "name", e.target.value)
                          }
                        />

                        <input
                          className={inputClass}
                          placeholder="مقادیر با کاما؛ نخی، پنبه‌ای"
                          value={attribute.values.join(", ")}
                          onChange={(e) =>
                            updateAttribute(index, "values", e.target.value)
                          }
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setAttrDefs((previous) =>
                              previous.filter((_, i) => i !== index),
                            )
                          }
                          className="flex h-9 w-full items-center justify-center rounded-lg border text-red-500 hover:bg-red-50 sm:w-9"
                          style={{ borderColor: "var(--v-border)" }}
                          aria-label="حذف ویژگی"
                        >
                          <Icon icon="tabler:trash" className="h-4 w-4" />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        setAttrDefs((previous) => [
                          ...previous,
                          { name: "", values: [] },
                        ])
                      }
                      className="v-btn v-btn-secondary inline-flex items-center gap-1.5 !px-3 !py-2 text-xs"
                    >
                      <Icon icon="tabler:plus" className="h-4 w-4" />
                      افزودن ویژگی
                    </button>
                  </div>
                </details>

                {/* خلاصه موجودی */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      label: "موجودی حسابداری",
                      value: accountingStock,
                      icon: "tabler:building-warehouse",
                    },
                    {
                      label: "مجموع تنوع‌ها",
                      value: totalVariantStock,
                      icon: "tabler:layers",
                    },
                    {
                      label: "اختلاف موجودی",
                      value: remainingStock,
                      icon: "tabler:arrows-diff",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="min-w-0 rounded-xl border p-2.5 sm:p-3"
                      style={{
                        borderColor: "var(--v-border)",
                        background: "var(--v-surface)",
                      }}
                    >
                      <div className="flex items-center gap-1.5">
                        <Icon
                          icon={item.icon}
                          className="h-4 w-4 shrink-0"
                          style={{ color: "var(--v-text-secondary)" }}
                        />
                        <span
                          className="truncate text-[10px] sm:text-xs"
                          style={{ color: "var(--v-text-secondary)" }}
                        >
                          {item.label}
                        </span>
                      </div>

                      <p
                        className="mt-2 text-lg font-bold tabular-nums sm:text-xl"
                        style={{
                          color:
                            item.label === "اختلاف موجودی" &&
                            Number(item.value) < 0
                              ? "#dc2626"
                              : "var(--v-text)",
                        }}
                      >
                        {Number(item.value || 0).toLocaleString("fa-IR")}
                      </p>
                    </div>
                  ))}
                </div>

                {/* عنوان گروه‌های رنگ */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3
                      className="text-sm font-bold"
                      style={{ color: "var(--v-text)" }}
                    >
                      گروه‌های رنگ
                    </h3>
                    <p
                      className="mt-1 text-xs"
                      style={{ color: "var(--v-text-secondary)" }}
                    >
                      برای مشاهده یا ویرایش سایزها، گروه رنگ را باز کنید.
                    </p>
                  </div>

                  <span
                    className="rounded-lg px-2.5 py-1.5 text-xs"
                    style={{
                      background: "var(--v-bg)",
                      color: "var(--v-text-secondary)",
                    }}
                  >
                    {colorGroups.length.toLocaleString("fa-IR")} رنگ
                    {" · "}
                    {colorGroups
                      .reduce((total, group) => total + group.sizes.length, 0)
                      .toLocaleString("fa-IR")}{" "}
                    سایز
                  </span>
                </div>

                {/* گروه‌های رنگ */}
                {colorGroups.length === 0 ? (
                  <EmptyState
                    icon="tabler:palette"
                    title="هنوز رنگی ثبت نشده است"
                    description="برای شروع، اولین گروه رنگ را اضافه کنید."
                  />
                ) : (
                  <div className="space-y-2.5">
                    {colorGroups.map((group, groupIndex) => (
                      <details
                        key={`${group.colorCode}-${groupIndex}`}
                        className="group/color overflow-hidden rounded-xl border"
                        style={{ borderColor: "var(--v-border)" }}
                        open={groupIndex === 0}
                      >
                        {/* سربرگ گروه رنگ */}
                        <summary
                          className="flex cursor-pointer list-none items-center gap-2.5 p-3 [&::-webkit-details-marker]:hidden"
                          style={{ background: "var(--v-surface)" }}
                        >
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                            style={{
                              background: "var(--v-bg)",
                              color: "var(--v-text-secondary)",
                            }}
                          >
                            <Icon icon="tabler:palette" className="h-5 w-5" />
                          </span>

                          <span className="min-w-0 flex-1">
                            <span
                              className="block truncate text-sm font-bold"
                              style={{ color: "var(--v-text)" }}
                            >
                              {group.name.trim() ||
                                `گروه رنگ ${groupIndex + 1}`}
                            </span>

                            <span
                              className="mt-1 block text-[11px]"
                              style={{ color: "var(--v-text-secondary)" }}
                            >
                              کد {group.colorCode || "—"}
                              {" · "}
                              {group.sizes.length.toLocaleString("fa-IR")} سایز
                              {" · "}
                              موجودی{" "}
                              {group.sizes
                                .reduce(
                                  (sum, size) =>
                                    sum + (Number(size.stock) || 0),
                                  0,
                                )
                                .toLocaleString("fa-IR")}
                            </span>
                          </span>

                          <Icon
                            icon="tabler:chevron-down"
                            className="h-4 w-4 shrink-0 transition-transform group-open/color:rotate-180"
                          />

                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();

                              if (
                                window.confirm(
                                  `گروه رنگ «${group.name || groupIndex + 1}» حذف شود؟`,
                                )
                              ) {
                                removeColorGroup(groupIndex);
                              }
                            }}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-red-500 hover:bg-red-50"
                            aria-label="حذف گروه رنگ"
                          >
                            <Icon icon="tabler:trash" className="h-4 w-4" />
                          </button>
                        </summary>

                        <div
                          className="space-y-4 border-t p-3"
                          style={{ borderColor: "var(--v-border)" }}
                        >
                          {/* مشخصات رنگ */}
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <Field label="نام رنگ">
                              <input
                                className={inputClass}
                                placeholder="مثلاً قرمز"
                                value={group.name}
                                onChange={(e) =>
                                  updateColorGroup(groupIndex, {
                                    name: e.target.value,
                                  })
                                }
                              />
                            </Field>

                            <Field label="کد رنگ حسابداری" hint="مثلاً 02">
                              <input
                                dir="ltr"
                                inputMode="numeric"
                                className={inputClass}
                                placeholder="02"
                                value={group.colorCode}
                                onChange={(e) =>
                                  updateColorGroup(groupIndex, {
                                    colorCode: e.target.value,
                                  })
                                }
                              />
                            </Field>
                          </div>

                          {/* سربرگ سایزها */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p
                                className="text-xs font-bold"
                                style={{ color: "var(--v-text)" }}
                              >
                                سایزها و موجودی
                              </p>
                              <p
                                className="mt-1 text-[11px]"
                                style={{ color: "var(--v-text-secondary)" }}
                              >
                                {group.sizes.length.toLocaleString("fa-IR")}{" "}
                                سایز ثبت شده
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => addColorSize(groupIndex)}
                              className="v-btn v-btn-secondary inline-flex items-center gap-1 !px-2.5 !py-2 text-xs"
                            >
                              <Icon icon="tabler:plus" className="h-4 w-4" />
                              افزودن سایز
                            </button>
                          </div>

                          {group.sizes.length === 0 ? (
                            <p
                              className="rounded-lg border border-dashed p-4 text-center text-xs"
                              style={{
                                borderColor: "var(--v-border)",
                                color: "var(--v-text-secondary)",
                              }}
                            >
                              هنوز سایزی ثبت نشده است.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {group.sizes.map((size, sizeIndex) => (
                                <details
                                  key={size.id ?? `${groupIndex}-${sizeIndex}`}
                                  className="group/size overflow-hidden rounded-xl border"
                                  style={{ borderColor: "var(--v-border)" }}
                                >
                                  {/* سربرگ جمع‌شونده سایز */}
                                  <summary
                                    className="flex cursor-pointer list-none items-center gap-2 p-3 [&::-webkit-details-marker]:hidden"
                                    style={{ background: "var(--v-bg)" }}
                                  >
                                    <span
                                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                                      style={{
                                        background: "var(--v-surface)",
                                        color: "var(--v-text-secondary)",
                                      }}
                                    >
                                      <Icon
                                        icon="tabler:ruler-2"
                                        className="h-4 w-4"
                                      />
                                    </span>

                                    <span className="min-w-0 flex-1">
                                      <span
                                        className="block truncate text-sm font-semibold"
                                        style={{ color: "var(--v-text)" }}
                                      >
                                        {size.name || `سایز ${sizeIndex + 1}`}
                                      </span>

                                      <span
                                        className="mt-1 block truncate text-[11px]"
                                        style={{
                                          color: "var(--v-text-secondary)",
                                        }}
                                      >
                                        کد {size.sizeCode || "—"}
                                        {" · "}
                                        {size.sku || "بدون SKU"}
                                      </span>
                                    </span>

                                    <span className="shrink-0 text-left">
                                      <span
                                        className="block text-[10px]"
                                        style={{
                                          color: "var(--v-text-secondary)",
                                        }}
                                      >
                                        موجودی
                                      </span>
                                      <span
                                        className="mt-1 block text-sm font-bold tabular-nums"
                                        style={{ color: "var(--v-text)" }}
                                      >
                                        {Number(size.stock || 0).toLocaleString(
                                          "fa-IR",
                                        )}
                                      </span>
                                    </span>

                                    <span
                                      className="shrink-0 rounded-full px-2 py-1 text-[10px]"
                                      style={{
                                        background: size.isActive
                                          ? "#dcfce7"
                                          : "var(--v-surface)",
                                        color: size.isActive
                                          ? "#166534"
                                          : "var(--v-text-secondary)",
                                      }}
                                    >
                                      {size.isActive ? "فعال" : "غیرفعال"}
                                    </span>

                                    <Icon
                                      icon="tabler:chevron-down"
                                      className="h-4 w-4 shrink-0 transition-transform group-open/size:rotate-180"
                                    />
                                  </summary>

                                  {/* فیلدهای قابل باز و بسته شدن سایز */}
                                  <div
                                    className="space-y-3 border-t p-3"
                                    style={{ borderColor: "var(--v-border)" }}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <p
                                        className="text-xs font-semibold"
                                        style={{
                                          color: "var(--v-text-secondary)",
                                        }}
                                      >
                                        مشخصات و تنظیمات سایز
                                      </p>

                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateColorSize(
                                              groupIndex,
                                              sizeIndex,
                                              {
                                                isActive: !size.isActive,
                                              },
                                            )
                                          }
                                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2 text-xs"
                                          style={{
                                            borderColor: "var(--v-border)",
                                            color: "var(--v-text-secondary)",
                                          }}
                                          title={
                                            size.isActive
                                              ? "غیرفعال کردن سایز"
                                              : "فعال کردن سایز"
                                          }
                                        >
                                          <Icon
                                            icon={
                                              size.isActive
                                                ? "tabler:toggle-right"
                                                : "tabler:toggle-left"
                                            }
                                            className="h-4 w-4"
                                          />
                                          {size.isActive ? "فعال" : "غیرفعال"}
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (
                                              window.confirm(
                                                `سایز «${size.name || sizeIndex + 1}» حذف شود؟`,
                                              )
                                            ) {
                                              removeColorSize(
                                                groupIndex,
                                                sizeIndex,
                                              );
                                            }
                                          }}
                                          className="flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50"
                                          title="حذف سایز"
                                          aria-label="حذف سایز"
                                        >
                                          <Icon
                                            icon="tabler:trash"
                                            className="h-4 w-4"
                                          />
                                        </button>
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                      <Field label="نام سایز">
                                        <input
                                          className={inputClass}
                                          placeholder="مثلاً 42 یا XL"
                                          value={size.name}
                                          onChange={(e) =>
                                            updateColorSize(
                                              groupIndex,
                                              sizeIndex,
                                              {
                                                name: e.target.value,
                                              },
                                            )
                                          }
                                        />
                                      </Field>

                                      <Field
                                        label="کد سایز حسابداری"
                                        hint="مثلاً 01"
                                      >
                                        <input
                                          dir="ltr"
                                          inputMode="numeric"
                                          className={inputClass}
                                          placeholder="01"
                                          value={size.sizeCode}
                                          onChange={(e) =>
                                            updateColorSize(
                                              groupIndex,
                                              sizeIndex,
                                              {
                                                sizeCode: e.target.value,
                                              },
                                            )
                                          }
                                        />
                                      </Field>

                                      <Field label="SKU">
                                        <input
                                          dir="ltr"
                                          className={inputClass}
                                          placeholder="SKU-RED-42"
                                          value={size.sku || ""}
                                          onChange={(e) =>
                                            updateColorSize(
                                              groupIndex,
                                              sizeIndex,
                                              {
                                                sku: e.target.value,
                                              },
                                            )
                                          }
                                        />
                                      </Field>

                                      <Field label="قیمت اختصاصی">
                                        <input
                                          min="0"
                                          type="number"
                                          className={inputClass}
                                          placeholder="اختیاری"
                                          value={size.price ?? ""}
                                          onChange={(e) =>
                                            updateColorSize(
                                              groupIndex,
                                              sizeIndex,
                                              {
                                                price: e.target.value
                                                  ? Number.parseFloat(
                                                      e.target.value,
                                                    )
                                                  : null,
                                              },
                                            )
                                          }
                                        />
                                      </Field>

                                      <Field label="موجودی سایز">
                                        <input
                                          min="0"
                                          type="number"
                                          className={inputClass}
                                          value={size.stock ?? 0}
                                          onChange={(e) =>
                                            updateColorSize(
                                              groupIndex,
                                              sizeIndex,
                                              {
                                                stock: Math.max(
                                                  0,
                                                  Number.parseInt(
                                                    e.target.value,
                                                    10,
                                                  ) || 0,
                                                ),
                                              },
                                            )
                                          }
                                        />
                                      </Field>

                                      <Field
                                        label="ویژگی‌ها (JSON)"
                                        hint={'مثال: {"material":"cotton"}'}
                                      >
                                        <input
                                          dir="ltr"
                                          className={inputClass}
                                          value={JSON.stringify(
                                            size.attributes || {},
                                          )}
                                          onChange={(e) => {
                                            try {
                                              const parsed = JSON.parse(
                                                e.target.value,
                                              );

                                              if (
                                                parsed &&
                                                typeof parsed === "object" &&
                                                !Array.isArray(parsed)
                                              ) {
                                                updateColorSize(
                                                  groupIndex,
                                                  sizeIndex,
                                                  {
                                                    attributes: parsed,
                                                  },
                                                );
                                              }
                                            } catch {
                                              // JSON نامعتبر تا زمان تکمیل ذخیره نمی‌شود.
                                            }
                                          }}
                                        />
                                      </Field>
                                    </div>
                                  </div>
                                </details>
                              ))}
                            </div>
                          )}
                        </div>
                      </details>
                    ))}
                  </div>
                )}

                {/* افزودن گروه رنگ */}
                <button
                  type="button"
                  onClick={addColorGroup}
                  className="v-btn v-btn-secondary inline-flex w-full items-center justify-center gap-2 !py-2.5"
                >
                  <Icon icon="tabler:plus" className="h-4 w-4" />
                  افزودن گروه رنگ
                </button>
              </div>
            </Section>

            <Section
              title="بررسی اولیه سئو"
              subtitle="نمایی سریع از وضعیت محتوای محصول"
              icon="tabler:chart-dots-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div
                  className="rounded-xl border p-4"
                  style={{
                    background: "var(--v-bg)",
                    borderColor: "var(--v-border)",
                  }}
                >
                  <Icon
                    icon="tabler:file-text"
                    className="h-5 w-5"
                    style={{ color: "var(--v-primary)" }}
                  />
                  <p
                    className="mt-3 text-2xl font-extrabold"
                    style={{ color: "var(--v-text)" }}
                  >
                    {wordCount.toLocaleString("fa-IR")}
                  </p>
                  <p
                    className="mt-1 text-xs"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    تعداد کلمات توضیحات
                  </p>
                </div>

                <div
                  className="rounded-xl border p-4"
                  style={{
                    background: "var(--v-bg)",
                    borderColor: "var(--v-border)",
                  }}
                >
                  <Icon
                    icon={hasKeyword ? "tabler:circle-check" : "tabler:search"}
                    className="h-5 w-5"
                    style={{
                      color: hasKeyword ? "#16a34a" : "var(--v-primary)",
                    }}
                  />
                  <p
                    className="mt-3 text-sm font-bold"
                    style={{
                      color: hasKeyword ? "#16a34a" : "var(--v-text)",
                    }}
                  >
                    {hasKeyword
                      ? "عبارت عنوان در متن وجود دارد"
                      : keyword
                        ? "عبارت عنوان در متن یافت نشد"
                        : "عنوان سئو ثبت نشده"}
                  </p>
                  <p
                    className="mt-1 text-xs"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    بررسی ابتدایی متن
                  </p>
                </div>

                <div
                  className="rounded-xl border p-4"
                  style={{
                    background: "var(--v-bg)",
                    borderColor: "var(--v-border)",
                  }}
                >
                  <Icon
                    icon="tabler:photo"
                    className="h-5 w-5"
                    style={{ color: "var(--v-primary)" }}
                  />
                  <p
                    className="mt-3 text-2xl font-extrabold"
                    style={{ color: "var(--v-text)" }}
                  >
                    {descriptionImageCount.toLocaleString("fa-IR")}
                  </p>
                  <p
                    className="mt-1 text-xs"
                    style={{ color: "var(--v-text-secondary)" }}
                  >
                    تصاویر داخل توضیحات
                  </p>
                </div>
              </div>
            </Section>
          </div>

          {/* ستون تنظیمات جانبی */}
          <aside className="min-w-0 space-y-5 xl:sticky xl:top-5">
            <Section
              title="دسته‌بندی و برند"
              subtitle="محصول در کدام گروه قرار می‌گیرد؟"
              icon="tabler:category"
            >
              <Field label="دسته‌بندی اصلی" required>
                <SelectField
                  required
                  value={form.categoryId}
                  onChange={(value) => updateForm("categoryId", value)}
                >
                  <option value="">انتخاب دسته‌بندی</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </SelectField>
              </Field>

              <Field label="برند">
                <SelectField
                  value={form.brandId}
                  onChange={(value) => updateForm("brandId", value)}
                >
                  <option value="">بدون برند</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </SelectField>
              </Field>
            </Section>

            <Section
              title="انتشار محصول"
              subtitle="وضعیت نمایش در فروشگاه را تعیین کنید."
              icon="tabler:world"
            >
              <Field label="وضعیت انتشار">
                <SelectField
                  value={form.publishStatus}
                  onChange={(value) => updateForm("publishStatus", value)}
                >
                  <option value="published">منتشر شده</option>
                  <option value="draft">پیش‌نویس</option>
                  <option value="pending_review">در انتظار بررسی</option>
                </SelectField>
              </Field>

              <div
                className="flex items-center justify-between gap-3 rounded-xl border p-4"
                style={{ borderColor: "var(--v-border)" }}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: "var(--v-bg)" }}
                  >
                    <Icon
                      icon={form.isActive ? "tabler:eye" : "tabler:eye-off"}
                      className="h-5 w-5"
                      style={{
                        color: form.isActive ? "#16a34a" : "#dc2626",
                      }}
                    />
                  </div>
                  <div>
                    <p
                      className="text-sm font-semibold"
                      style={{ color: "var(--v-text)" }}
                    >
                      محصول فعال
                    </p>
                    <p
                      className="mt-1 text-xs"
                      style={{ color: "var(--v-text-secondary)" }}
                    >
                      فعال یا غیرفعال
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={form.isActive}
                  aria-label="تغییر وضعیت فعال بودن محصول"
                  onClick={() => updateForm("isActive", !form.isActive)}
                  className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
                  style={{
                    background: form.isActive
                      ? "var(--v-primary)"
                      : "var(--v-border)",
                  }}
                >
                  <span
                    className="absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all"
                    style={{
                      right: form.isActive ? "24px" : "4px",
                    }}
                  />
                </button>
              </div>

              <Field
                label="شناسه محصولات مرتبط"
                hint="شناسه‌ها را با کاما جدا کنید؛ مثال: 2, 5, 8"
              >
                <input
                  dir="ltr"
                  type="text"
                  className={inputClass}
                  placeholder="2, 5, 8"
                  value={form.relatedProductIds}
                  onChange={(e) =>
                    updateForm("relatedProductIds", e.target.value)
                  }
                />
              </Field>
            </Section>

            <Section
              title="برچسب‌ها"
              subtitle="برای دسته‌بندی و پیدا کردن آسان‌تر محصول"
              icon="tabler:tags"
            >
              <Field
                label="برچسب‌های محصول"
                hint="برای مثال: پرفروش، جدید، پیشنهاد ویژه"
              >
                <TagInput
                  value={form.tags}
                  onChange={(value) => updateForm("tags", value)}
                  placeholder="برچسب را وارد کنید..."
                />
              </Field>
            </Section>

            <Section
              title="تنظیمات سئو"
              subtitle="عنوان و توضیحات نتایج جستجو"
              icon="tabler:search"
            >
              <Field
                label="عنوان سئو"
                hint="عنوان واضح و مرتبط با محصول انتخاب کنید."
              >
                <input
                  type="text"
                  className={inputClass}
                  placeholder="عنوان مناسب برای موتورهای جستجو"
                  value={form.metaTitle}
                  onChange={(e) => updateForm("metaTitle", e.target.value)}
                />
                <p
                  className="text-left text-xs"
                  dir="ltr"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  {form.metaTitle.length} / 60
                </p>
              </Field>

              <Field
                label="توضیحات سئو"
                hint="توضیح کوتاهی برای معرفی محصول در نتایج جستجو."
              >
                <textarea
                  rows={4}
                  className={`${inputClass} resize-y`}
                  placeholder="خلاصه‌ای جذاب از محصول بنویسید..."
                  value={form.metaDesc}
                  onChange={(e) => updateForm("metaDesc", e.target.value)}
                />
                <p
                  className="text-left text-xs"
                  dir="ltr"
                  style={{ color: "var(--v-text-secondary)" }}
                >
                  {form.metaDesc.length} / 160
                </p>
              </Field>
            </Section>

            {/* پیش‌نمایش قیمت و وضعیت */}
            <div
              className="rounded-2xl border p-5"
              style={{
                background: "var(--v-card, white)",
                borderColor: "var(--v-border)",
              }}
            >
              <h3
                className="flex items-center gap-2 text-sm font-bold"
                style={{ color: "var(--v-text)" }}
              >
                <Icon
                  icon="tabler:clipboard-check"
                  className="h-5 w-5"
                  style={{ color: "var(--v-primary)" }}
                />
                خلاصه محصول
              </h3>

              <div
                className="my-4 border-t"
                style={{ borderColor: "var(--v-border)" }}
              />

              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3 text-sm">
                  <span style={{ color: "var(--v-text-secondary)" }}>
                    عنوان
                  </span>
                  <span
                    className="max-w-[65%] break-words text-left font-medium"
                    style={{ color: "var(--v-text)" }}
                  >
                    {form.title || "بدون عنوان"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span style={{ color: "var(--v-text-secondary)" }}>قیمت</span>
                  <span
                    className="font-bold"
                    style={{ color: "var(--v-text)" }}
                  >
                    {Number(form.price || 0).toLocaleString("fa-IR")} ریال
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span style={{ color: "var(--v-text-secondary)" }}>
                    تصاویر
                  </span>
                  <span
                    className="font-semibold"
                    style={{ color: "var(--v-text)" }}
                  >
                    {images.length.toLocaleString("fa-IR")} تصویر
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span style={{ color: "var(--v-text-secondary)" }}>
                    تنوع‌ها
                  </span>
                  <span
                    className="font-semibold"
                    style={{ color: "var(--v-text)" }}
                  >
                    {variants.length.toLocaleString("fa-IR")} مورد
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* نوار ثابت عملیات */}
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t px-4 py-3 backdrop-blur-xl sm:px-6"
          style={{
            background: "var(--v-card, white)",
            borderColor: "var(--v-border)",
            boxShadow: "0 -8px 30px rgba(0,0,0,0.05)",
          }}
        >
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
            <div className="hidden min-w-0 sm:block">
              <p
                className="truncate text-sm font-semibold"
                style={{ color: "var(--v-text)" }}
              >
                آماده ذخیره تغییرات هستید؟
              </p>
              <p
                className="mt-1 text-xs"
                style={{ color: "var(--v-text-secondary)" }}
              >
                پس از ذخیره، به فهرست محصولات منتقل می‌شوید.
              </p>
            </div>

            <div className="flex w-full items-center justify-end gap-2 sm:w-auto sm:gap-3">
              <Link
                href="/products"
                className="v-btn v-btn-secondary inline-flex items-center justify-center gap-2"
              >
                انصراف
              </Link>

              <button
                type="submit"
                disabled={saving || uploading}
                className="v-btn v-btn-primary inline-flex min-w-36 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-44"
              >
                {saving ? (
                  <>
                    <Icon
                      icon="tabler:loader-2"
                      className="h-4 w-4 animate-spin"
                    />
                    در حال ذخیره...
                  </>
                ) : (
                  <>
                    <Icon icon="tabler:device-floppy" className="h-4 w-4" />
                    ذخیره تغییرات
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
