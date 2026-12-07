"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { mediaUrl, srcsetFromUrl, defaultSizes } from "@/lib/media";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useCompare } from "@/context/CompareContext";
import Header from "@/components/Header";
import ProductCard from "@/components/ProductCard";
import { toJalaliHuman } from "@/lib/date";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import DiscountCountdown from "@/components/DiscountCountdown";
import {
  faSearch,
  faComment,
  faStar,
  faStarHalfStroke,
  faHeart,
  faMobile,
  faTv,
  faX,
  faCheck,
  faXmark,
  faBolt,
  faScaleBalanced,
} from "@fortawesome/free-solid-svg-icons";


import { faHeart as faHeartRegular } from "@fortawesome/free-regular-svg-icons";

interface ProductSpecification {
  id: number;
  name: string;
  value: string;
  sortOrder: number;
}

interface Product {
  id: number;
  title: string;
  slug: string;
  description: string;
  shortDescription?: string;
  price: number;
  salePrice: number | null;
  stock: number;
  weight?: number;
  images: string[];
  category: { id: number; name: string };
  shop: { id: number; name: string };
  reviews: {
    id: number;
    rating: number;
    comment: string;
    user: { id: number; name: string };
    createdAt: string;
  }[];
  createdAt: string;
  variants?: Variant[];
  attrDefs?: AttrDef[];
  specifications?: ProductSpecification[];
  minOrderQty?: number;
  maxOrderQty?: number;
  discountStartAt: string | null;
discountEndAt: string | null;
accountingCode:string
}

interface Variant {
  id: number;
  name: string;
  sku?: string;
  price?: number;
  stock: number;
  attributes: Record<string, string>;
  images: string[];
  isActive: boolean;
  colorCode?: string | null;
  sizeCode?: string | null;
}

interface PublicSizeGuide {
  id: number;
  title: string;
  columns: string[];
  rows: string[][];
  isActive: boolean;
}

interface AttrDef {
  id: number;
  name: string;
  values: string[];
}

export default function ProductDetailPage() {
  const [sizeGuide, setSizeGuide] = useState<PublicSizeGuide | null>(null);
  const { slug } = useParams();
  const { addItem } = useCart();
  const { isWishlisted, toggle } = useWishlist();
  const { has: hasCompare, toggle: toggleCompare } = useCompare();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    title: "",
    comment: "",
    pros: "",
    cons: "",
  });
  const formatPrice = (price: number | string | null | undefined) => {
  if (price == null || price === "") return "۰";

  const num = Number(price);

  if (!Number.isFinite(num)) return "۰";

  return Math.round(num)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
    .replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
};
  const [reviewFormSuccess, setReviewFormSuccess] = useState("");
  const [reviewFormError, setReviewFormError] = useState("");
  const [selectedAttrs, setSelectedAttrs] = useState<Record<string, string>>(
    {},
  );
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [selectedColorCode, setSelectedColorCode] = useState<string | null>(null);
  const [selectedSizeCode, setSelectedSizeCode] = useState<string | null>(null);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotalPages, setReviewTotalPages] = useState(1);
const [reviewTab, setReviewTab] = useState<
  "customer" | "expert" | "description" | "sizeGuide" | "specifications"
>("description");
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsStats, setReviewsStats] = useState({
    averageRating: 0,
    numReviews: 0,
  });
  const [reviewLoading, setReviewLoading] = useState(false);
  const [stockAlertSent, setStockAlertSent] = useState(false);
  const [stockAlertError, setStockAlertError] = useState("");

  const handleStockAlert = async () => {
    if (!product) return;
    const token = localStorage.getItem("web_token");
    if (!token) {
      setStockAlertError("لطفا ابتدا وارد حساب خود شوید.");
      return;
    }
    try {
      await api.post("/stock-alerts", {
        productId: product.id,
        variantId: selectedVariant?.id,
      });
      setStockAlertSent(true);
      setStockAlertError("");
    } catch (err: any) {
      setStockAlertError(err?.message || "خطا در ثبت اطلاع‌رسانی");
    }
  };

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api.get<Product>(`/products/${slug}`).then((p) => {
  setProduct(p);
  setActiveImg(0);

  const colorSizeVariants = (p.variants ?? []).filter(
    (v) => v.colorCode && v.sizeCode,
  );

  if (colorSizeVariants.length > 0) {
    const initialVariant =
      colorSizeVariants.find((v) => v.stock > 0) ??
      colorSizeVariants[0];

    setSelectedColorCode(initialVariant.colorCode ?? null);
    setSelectedSizeCode(initialVariant.sizeCode ?? null);
  } else {
    setSelectedColorCode(null);
    setSelectedSizeCode(null);
  }

  const initialAttrs: Record<string, string> = {};
        if (p.attrDefs) {
          for (const a of p.attrDefs) {
            if (a.values.length > 0) initialAttrs[a.name] = a.values[0];
          }
        }
        setSelectedAttrs(initialAttrs);
        return api.get<{ data: Product[] }>(
          `/products?categoryId=${p.category?.id}&sort=newest&take=6`,
        );
      })
      .then((res) => setRelated(res.data.filter((r) => r.slug !== slug)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [slug]);


  useEffect(() => {
  if (!slug) return;

  let cancelled = false;

  setSizeGuide(null);

  api
    .get<PublicSizeGuide>(
      `/size-guide/public/${String(slug)}`
    )
    .then((data) => {
      if (!cancelled && data?.isActive) {
        setSizeGuide(data);
      }
    })
    .catch(() => {
      if (!cancelled) {
        setSizeGuide(null);
      }
    });

  return () => {
    cancelled = true;
  };
}, [slug]);

useEffect(() => {
  if (!product?.variants || product.variants.length === 0) {
    setSelectedVariant(null);
    return;
  }

  const hasColorSizeVariants = product.variants.some(
    (v) => v.colorCode && v.sizeCode,
  );

  if (hasColorSizeVariants) {
    const matching = product.variants.find(
      (v) =>
        v.colorCode === selectedColorCode &&
        v.sizeCode === selectedSizeCode,
    );

    setSelectedVariant(matching ?? null);
    return;
  }

  const matching = product.variants.find((v) =>
    Object.entries(selectedAttrs).every(
      ([key, value]) => v.attributes[key] === value,
    ),
  );

  setSelectedVariant(matching ?? null);
}, [
  selectedAttrs,
  selectedColorCode,
  selectedSizeCode,
  product?.variants,
]);

  const handleAddToCart = () => {

    if (!product) return;
    addItem({
      productId: product.id,
      variantId: selectedVariant?.id,
      variantName: selectedVariant?.name,
      title: product.title,
      price: selectedVariant?.price ?? (product.salePrice || product.price),
      image: displayImages[0] || product.images?.[0] || null,
      quantity,
      stock: displayStock,
      weight: product.weight,
      minOrderQty: product.minOrderQty,
      maxOrderQty: product.maxOrderQty,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    const token = localStorage.getItem("web_token");
    if (!token) {
      setReviewFormError("لطفا ابتدا وارد حساب خود شوید.");
      return;
    }
    setReviewFormSuccess("");
    setReviewFormError("");
    try {
      const prosArray = reviewForm.pros
        ? reviewForm.pros.split("\n").filter(Boolean)
        : [];
      const consArray = reviewForm.cons
        ? reviewForm.cons.split("\n").filter(Boolean)
        : [];
      await api.post(`/products/${product.id}/reviews`, {
        rating: reviewForm.rating,
        title: reviewForm.title,
        comment: reviewForm.comment,
        pros: prosArray,
        cons: consArray,
      });
      setReviewForm({ rating: 5, title: "", comment: "", pros: "", cons: "" });
      setReviewFormSuccess("نظر شما با موفقیت ثبت شد.");
      setTimeout(() => setReviewFormSuccess(""), 3000);
      setReviewPage(1);
    } catch (err: any) {
      setReviewFormError(
        err?.message || "خطا در ثبت نظر. لطفا مجددا تلاش کنید.",
      );
    }
  };

  const handleLike = async (reviewId: number, isLiked: boolean) => {
    const token = localStorage.getItem("web_token");
    if (!token) return;
    try {
      if (isLiked) {
        await api.delete(`/reviews/${reviewId}/like`);
      } else {
        await api.post(`/reviews/${reviewId}/like`, {});
      }
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                isLiked: !isLiked,
                likes: isLiked ? (r.likes || 1) - 1 : (r.likes || 0) + 1,
              }
            : r,
        ),
      );
    } catch (err) {
      /* ignore */
    }
  };

  useEffect(() => {
  if (
  !product ||
  reviewTab === "sizeGuide" ||
  reviewTab === "specifications"
) return;
  setReviewLoading(true);
    api
      .get(
        `/products/${product.id}/reviews?page=${reviewPage}&limit=10&expert=${reviewTab === "expert"}`,
      )
      .then((res: any) => {
        setReviews(res.data);
        setReviewTotalPages(res.totalPages);
        setReviewsStats({
          averageRating: res.averageRating,
          numReviews: res.numReviews,
        });
      })
      .catch(() => setReviews([]))
      .finally(() => setReviewLoading(false));
  }, [product?.id, reviewPage, reviewTab]);

  // JSON-LD Structured Data
  const jsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.title,
        description: product.description?.slice(0, 200),
        image: product.images?.map((i: string) => mediaUrl(i)),
        sku: product.slug,
        offers: {
          "@type": "Offer",
          url: typeof window !== "undefined" ? window.location.href : "",
          priceCurrency: "IRR",
          price: (product.salePrice || product.price) * 10, // convert to IRR
          priceValidUntil: new Date(Date.now() + 30 * 86400000)
            .toISOString()
            .split("T")[0],
          availability:
            product.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          seller: { "@type": "Organization", name: process.env.NEXT_PUBLIC_SITE_NAME || "فروشگاه تو" },
        },
        ...((product as any).averageRating
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: (product as any).averageRating,
                reviewCount: (product as any).numReviews || 0,
              },
            }
          : {}),
      }
    : null;

  if (loading) {
    return (
      <>

        <div className="dk-container py-8">
          <div className="animate-pulse grid md:grid-cols-12 gap-6">
            <div className="md:col-span-5 aspect-square rounded-2xl bg-[var(--dk-bg)]" />
            <div className="md:col-span-7 space-y-4">
              <div className="h-6 bg-[var(--dk-bg)] rounded w-3/4" />
              <div className="h-4 bg-[var(--dk-bg)] rounded w-1/2" />
              <div className="h-24 bg-[var(--dk-bg)] rounded" />
            </div>
          </div>
        </div>
      </>
    );
  }

  if (!product) {
    return (
      <>

        <div className="dk-container py-20 text-center">
          <FontAwesomeIcon icon={faSearch} className="text-5xl mb-4" />
          <h2 className="text-xl font-bold mb-2">محصول مورد نظر یافت نشد</h2>
          <p className="text-sm text-[var(--dk-text-light)] mb-6">
            لینک درخواستی可能存在 باگ یا حذف شده است
          </p>
          <Link href="/products" className="dk-btn-primary">
            مشاهده محصولات
          </Link>
        </div>
      </>
    );
  }



  const colorSizeVariants = (product.variants ?? []).filter(
  (v) => v.colorCode && v.sizeCode,
);

const hasColorSizeVariants = colorSizeVariants.length > 0;

const availableColors = Array.from(
  new Map(
    colorSizeVariants.map((v) => [
      v.colorCode!,
      {
        code: v.colorCode!,
        name: v.name.split(" - ")[0],
      },
    ]),
  ).values(),
);

const sizesForSelectedColor = colorSizeVariants
  .filter((v) => v.colorCode === selectedColorCode)
  .map((v) => ({
    code: v.sizeCode!,
    name: v.name.split(" - ").slice(1).join(" - ") || v.sizeCode!,
    stock: v.stock,
  }))
  .filter(
    (size, index, sizes) =>
      sizes.findIndex((item) => item.code === size.code) === index,
  );

const now = new Date();

const isDiscountTimeActive =
  (!product.discountStartAt ||
    new Date(product.discountStartAt) <= now) &&
  (!product.discountEndAt ||
    new Date(product.discountEndAt) >= now);

const discountCheckTime = new Date();

const discountStarted =
  !product.discountStartAt ||
  new Date(product.discountStartAt) <= discountCheckTime;

const discountNotExpired =
  !product.discountEndAt ||
  new Date(product.discountEndAt) >= discountCheckTime;

const hasDiscount =
  !!product.salePrice &&
  product.salePrice < product.price &&
  discountStarted &&
  discountNotExpired;

const effectivePrice = hasDiscount
  ? product.salePrice!
  : product.price;

const discountPercent = hasDiscount
  ? Math.round(
      ((product.price - effectivePrice) / product.price) * 100,
    )
  : 0;

  const displayOldPrice = selectedVariant?.price
  ? 0
  : hasDiscount
    ? product.price
    : 0;

const displayPrice = selectedVariant?.price ?? effectivePrice;
const displayStock = selectedVariant?.stock ?? product.stock;


  const displayImages = selectedVariant?.images?.length
    ? selectedVariant.images
    : product.images;


  const images = (
    displayImages?.length > 0 ? displayImages : product.images || []
  ).map((i: string) => mediaUrl(i));

 return (
  <>


    {/* SEO JSON-LD */}
    {jsonLd && (
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd),
        }}
      />
    )}

    {/* =========================================================
        LIGHTBOX
    ========================================================= */}
    {lightbox && (
      <div
        className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={() => setLightbox(false)}
      >
        {/* Close */}
        <button
          type="button"
          onClick={() => setLightbox(false)}
          className="absolute top-5 left-5 z-10 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
        >
          <FontAwesomeIcon icon={faX} className="w-5 h-5" />
        </button>

        {/* Image */}
        <div className="relative max-w-5xl w-full flex items-center justify-center">
          <img
            src={images[activeImg] || images[0]}
            alt={product.title}
            className="max-w-full max-h-[82vh] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>

        {/* Counter */}
        <div className="absolute top-5 right-5 rounded-full bg-white/10 text-white px-4 py-2 text-xs backdrop-blur">
          {activeImg + 1} / {images.length}
        </div>

        {/* Dots */}
        {images.length > 1 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImg(i);
                }}
                className={`transition-all rounded-full ${
                  i === activeImg
                    ? "w-7 h-2 bg-white"
                    : "w-2 h-2 bg-white/40 hover:bg-white/70"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    )}

    {/* =========================================================
        PAGE
    ========================================================= */}
    <main className="bg-[var(--dk-bg)] min-h-screen">
      <div className="dk-container py-5 md:py-7">

        {/* =====================================================
            BREADCRUMB
        ===================================================== */}
        <nav className="flex items-center flex-wrap gap-2 text-xs text-[var(--dk-text-light)] mb-5">
          <Link
            href="/"
            className="hover:text-[var(--dk-primary)] transition"
          >
            خانه
          </Link>

          <span className="opacity-40">/</span>

          <Link
            href="/products"
            className="hover:text-[var(--dk-primary)] transition"
          >
            محصولات
          </Link>

          <span className="opacity-40">/</span>

          {product.category && (
            <>
              <Link
                href={`/category/${product.category.id}`}
                className="hover:text-[var(--dk-primary)] transition"
              >
                {product.category.name}
              </Link>

              <span className="opacity-40">/</span>
            </>
          )}

          <span className="text-[var(--dk-text)] font-medium truncate max-w-[220px] md:max-w-none">
            {product.title}
          </span>
        </nav>

        {/* =====================================================
            PRODUCT HERO
        ===================================================== */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">

          {/* ===================================================
              GALLERY
          =================================================== */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-[var(--dk-border)] p-3 md:p-4 shadow-sm">


{/* Special Sale Banner */}
{hasDiscount && (
  <div className="mb-0 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-red-600 via-rose-600 to-red-500 px-4 py-3 text-white shadow-md shadow-red-200/50">
    <FontAwesomeIcon
      icon={faBolt}
      className="text-yellow-300"
    />
    <span className="text-sm font-extrabold tracking-wide">
      فروش ویژه
    </span>
    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
      {discountPercent}٪ تخفیف
    </span>
  </div>
)}

              {/* Gallery Main */}
              <div
                className="relative aspect-square rounded-2xl overflow-hidden bg-[var(--dk-bg)] cursor-zoom-in group"
                onClick={() =>
                  images.length > 0 && setLightbox(true)
                }
              >
                <img
                  src={images[activeImg] || images[0]}
                  alt={product.title}
                  className="w-full h-full object-contain p-4 md:p-8 transition-transform duration-500 group-hover:scale-[1.04]"
                />

                {/* Discount */}
                {hasDiscount && (
                  <div className="absolute top-4 right-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-500 text-white px-3 py-1.5 text-xs font-bold shadow-lg">
                      %{discountPercent} تخفیف
                    </span>
                  </div>
                )}

                {/* Zoom */}
                <div className="absolute bottom-4 left-4 opacity-0 group-hover:opacity-100 transition">
                  <span className="w-10 h-10 rounded-full bg-white/90 backdrop-blur shadow flex items-center justify-center">
                    <FontAwesomeIcon
                      icon={faSearch}
                      className="text-[var(--dk-primary)] w-4 h-4"
                    />
                  </span>
                </div>

                {/* Image Counter */}
                {images.length > 1 && (
                  <div className="absolute bottom-4 right-4">
                    <span className="bg-black/60 text-white rounded-full px-3 py-1.5 text-[10px] backdrop-blur">
                      {activeImg + 1} / {images.length}
                    </span>
                  </div>
                )}
              </div>

              {/* Thumbnails */}
              {images.length > 1 && (
                <div className="mt-3 flex gap-2.5 overflow-x-auto scrollbar-hide pb-1">
                  {images.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImg(i)}
                      className={`relative shrink-0 w-[68px] h-[68px] rounded-xl overflow-hidden bg-[var(--dk-bg)] border-2 transition-all ${
                        i === activeImg
                          ? "border-[var(--dk-primary)] shadow-sm"
                          : "border-transparent hover:border-[var(--dk-border)]"
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${product.title} ${i + 1}`}
                        loading="lazy"
                        className="w-full h-full object-contain p-1"
                      />

                      {i === activeImg && (
                        <span className="absolute inset-x-2 bottom-1 h-0.5 rounded-full bg-[var(--dk-primary)]" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              {/* Trust Features */}
              <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-[var(--dk-border)]">
                <div className="text-center">
                  <div className="text-green-600 text-lg mb-1">✓</div>
                  <span className="text-[10px] text-[var(--dk-text-light)]">
                    ضمانت اصالت
                  </span>
                </div>

                <div className="text-center border-x border-[var(--dk-border)]">
                  <div className="text-blue-600 text-lg mb-1">↻</div>
                  <span className="text-[10px] text-[var(--dk-text-light)]">
                    ضمانت بازگشت
                  </span>
                </div>

                <div className="text-center">
                  <div className="text-amber-500 text-lg mb-1">★</div>
                  <span className="text-[10px] text-[var(--dk-text-light)]">
                    خرید مطمئن
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ===================================================
              PRODUCT INFORMATION
          =================================================== */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-2xl border border-[var(--dk-border)] p-5 md:p-6 shadow-sm h-full">

              {/* Shop */}
              {product.shop && (
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[11px] text-[var(--dk-text-light)]">
                    فروشنده
                  </span>

                  <span className="inline-flex items-center gap-2 bg-[var(--dk-bg)] rounded-full px-3 py-1.5 text-xs font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                    {product.shop.name}
                  </span>
                </div>
              )}

              {/* Title */}
              <h1 className="text-xl md:text-2xl font-extrabold leading-9 text-[var(--dk-text)]">
                {product.title}
              </h1>

              {/* Rating */}
              <div className="flex items-center flex-wrap gap-3 mt-4">
                <div className="flex items-center gap-1.5">
                  <span className="text-[var(--dk-gold)] font-bold text-sm">
                    {reviewsStats.averageRating > 0
                      ? reviewsStats.averageRating.toFixed(1)
                      : "۰"}
                  </span>

                  <div className="flex gap-0.5 text-[var(--dk-gold)]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <FontAwesomeIcon
                        key={i}
                        icon={faStar}
                        className={`w-3.5 h-3.5 ${
                          i <
                          Math.round(reviewsStats.averageRating)
                            ? ""
                            : "opacity-20"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <span className="w-px h-4 bg-[var(--dk-border)]" />

                <button
                  type="button"
                  onClick={() => {
                    setReviewTab("customer");
                    document
                      .getElementById("reviews-section")
                      ?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                  }}
                  className="text-xs text-[var(--dk-primary)] hover:underline"
                >
                  {reviewsStats.numReviews} نظر
                </button>

                <span className="w-px h-4 bg-[var(--dk-border)]" />

                <span
                  className={`text-xs font-medium ${
                    displayStock > 0
                      ? "text-green-600"
                      : "text-red-500"
                  }`}
                >
                  {displayStock > 0 ? "موجود" : "ناموجود"}
                </span>
              </div>

              {/* Short Description */}
              {product.shortDescription && (
                <div className="mt-6">
                  <div className="text-sm font-bold mb-2">
                    درباره محصول
                  </div>

                  <p className="text-sm leading-7 text-[var(--dk-text-light)] line-clamp-4">
                    {product.shortDescription}
                  </p>
                </div>
              )}

              {/* Divider */}
              <div className="border-t border-[var(--dk-border)] my-6" />
{hasColorSizeVariants && (
  <div className="space-y-5">
    <div>
      <h3 className="mb-3 text-sm font-bold">رنگ</h3>
      <div className="flex flex-wrap gap-2">
        {availableColors.map((color) => (
          <button
            key={color.code}
            type="button"
            onClick={() => {
              setSelectedColorCode(color.code);

              const colorSizes = colorSizeVariants.filter(
                (v) => v.colorCode === color.code,
              );

              const nextSize =
                colorSizes.find((v) => v.stock > 0) ?? colorSizes[0];

              setSelectedSizeCode(nextSize?.sizeCode ?? null);
            }}
            className={`rounded-lg border px-4 py-2 text-sm transition ${
              selectedColorCode === color.code
                ? "border-black bg-black text-white"
                : "border-gray-300 bg-white text-gray-800 hover:border-black"
            }`}
          >
            {color.name}
          </button>
        ))}
      </div>
    </div>

    <div>
      <h3 className="mb-3 text-sm font-bold">سایز</h3>
      <div className="flex flex-wrap gap-2">
        {sizesForSelectedColor.map((size) => {
          const outOfStock = size.stock <= 0;
          const selected = selectedSizeCode === size.code;

          return (
            <button
              key={size.code}
              type="button"
              disabled={outOfStock}
              onClick={() => setSelectedSizeCode(size.code)}
              className={`rounded-lg border px-4 py-2 text-sm transition ${
                selected
                  ? "border-black bg-black text-white"
                  : outOfStock
                    ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400 line-through"
                    : "border-gray-300 bg-white text-gray-800 hover:border-black"
              }`}
            >
              {size.name}
              {outOfStock ? " (ناموجود)" : ""}
            </button>
          );
        })}
      </div>
    </div>
  </div>
)}
              {/* Attributes */}
              {product.attrDefs && product.attrDefs.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold mb-4">
                    انتخاب ویژگی محصول
                  </h3>

                  <div className="space-y-4">
                    {product.attrDefs.map((attr) => (
                      <div key={attr.id}>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs text-[var(--dk-text-light)]">
                            {attr.name}:
                          </span>

                          {selectedAttrs[attr.name] && (
                            <span className="text-xs font-bold">
                              {selectedAttrs[attr.name]}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {attr.values.map((val) => {
                            const active =
                              selectedAttrs[attr.name] === val;

                            return (
                              <button
                                key={val}
                                type="button"
                                onClick={() =>
                                  setSelectedAttrs({
                                    ...selectedAttrs,
                                    [attr.name]: val,
                                  })
                                }
                                className={`relative min-w-[70px] px-3.5 py-2 rounded-xl border text-xs transition-all ${
                                  active
                                    ? "border-[var(--dk-primary)] bg-[var(--dk-primary)]/5 text-[var(--dk-primary)] font-bold shadow-sm"
                                    : "border-[var(--dk-border)] hover:border-[var(--dk-primary)] text-[var(--dk-text-light)]"
                                }`}
                              >
                                {val}

                                {active && (
                                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[var(--dk-primary)] text-white flex items-center justify-center text-[9px]">
                                    ✓
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Meta */}
              <div className="mt-6 pt-5 border-t border-[var(--dk-border)] grid grid-cols-2 gap-3">
                <div className="bg-[var(--dk-bg)] rounded-xl p-3">
                  <span className="block text-[10px] text-[var(--dk-text-light)] mb-1">
                    دسته‌بندی
                  </span>

                  <Link
                    href={`/category/${product.category?.id}`}
                    className="text-xs font-medium text-[var(--dk-primary)] hover:underline"
                  >
                    {product.category?.name}
                  </Link>
                </div>

                <div className="bg-[var(--dk-bg)] rounded-xl p-3">
                  <span className="block text-[10px] text-[var(--dk-text-light)] mb-1">
                    شناسه محصول
                  </span>

                  <span className="text-xs font-medium">
                    {product.accountingCode}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ===================================================
              BUY BOX
          =================================================== */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-2xl border border-[var(--dk-border)] shadow-sm p-5 md:p-6 lg:sticky lg:top-24">

              {/* Price */}
              <div>
                <div className="text-xs text-[var(--dk-text-light)] mb-2">
                  قیمت نهایی
                </div>

                <div className="flex items-end gap-2">
                  <span className="text-3xl md:text-4xl font-black text-[var(--dk-primary)] tracking-tight">
                    {formatPrice(displayPrice)}
                  </span>

                  <span className="text-xs text-[var(--dk-text-light)] mb-1.5">
                    ریال
                  </span>
                </div>

                {hasDiscount && (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="line-through text-sm text-[var(--dk-text-light)]">
                      {formatPrice(product.price)}
                    </span>

                    <span className="rounded-full bg-red-50 text-red-500 px-2 py-1 text-[10px] font-bold">
                      %{discountPercent} تخفیف
                    </span>
                  </div>
                )}

                {hasDiscount && product.salePrice && (
                  <div className="mt-2 text-xs text-green-600">
                    شما{" "}
                    <strong>
                      {formatPrice(
                        product.price - product.salePrice
                      )}
                    </strong>{" "}
                    ریال صرفه‌جویی می‌کنید
                  </div>
                )}
              </div>

              {/* Countdown */}
              {hasDiscount && product.discountEndAt && (
                <div className="mt-5">
                  <DiscountCountdown
                    endAt={product.discountEndAt}
                  />
                </div>
              )}

              {/* Stock */}
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span
                    className={
                      displayStock > 0
                        ? "text-green-600 font-medium"
                        : "text-red-500 font-medium"
                    }
                  >
                    {displayStock > 0
                      ? displayStock > 10
                        ? "موجودی کافی"
                        : "موجودی محدود"
                      : "این محصول فعلاً موجود نیست"}
                  </span>

                  {displayStock > 0 && (
                    <span className="text-[var(--dk-text-light)]">
                      {displayStock} عدد
                    </span>
                  )}
                </div>

                <div className="h-1.5 rounded-full bg-[var(--dk-bg)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      displayStock > 10
                        ? "bg-green-500"
                        : displayStock > 0
                          ? "bg-amber-500"
                          : "bg-red-500"
                    }`}
                    style={{
                      width:
                        displayStock > 0
                          ? `${Math.min(
                              100,
                              (displayStock / 50) * 100
                            )}%`
                          : "0%",
                    }}
                  />
                </div>
              </div>

              {/* Shipping Info */}
              <div className="mt-5 rounded-xl bg-[var(--dk-bg)] p-3.5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-green-600">
                    ✓
                  </div>

                  <div>
                    <div className="text-xs font-bold">
                      ضمانت اصالت کالا
                    </div>
                    <div className="text-[10px] text-[var(--dk-text-light)] mt-0.5">
                      تضمین سلامت و اصالت محصول
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-blue-600">
                    🚚
                  </div>

                  <div>
                    <div className="text-xs font-bold">
                      ارسال سریع
                    </div>
                    <div className="text-[10px] text-[var(--dk-text-light)] mt-0.5">
                      ارسال به سراسر کشور
                    </div>
                  </div>
                </div>
              </div>

              {/* Quantity + CTA */}
              {displayStock > 0 ? (
                <div className="mt-5">
                  <div className="flex items-center gap-2">

                    {/* Quantity */}
                    <div className="flex items-center h-12 rounded-xl bg-[var(--dk-bg)] border border-[var(--dk-border)] p-1">
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(Math.max(1, quantity - 1))
                        }
                        disabled={quantity <= 1}
                        className="w-9 h-10 rounded-lg bg-white hover:shadow-sm transition disabled:opacity-30 text-lg"
                      >
                        −
                      </button>

                      <span className="w-9 text-center text-sm font-bold">
                        {quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setQuantity(
                            Math.min(
                              displayStock,
                              quantity + 1
                            )
                          )
                        }
                        disabled={quantity >= displayStock}
                        className="w-9 h-10 rounded-lg bg-white hover:shadow-sm transition disabled:opacity-30 text-lg"
                      >
                        +
                      </button>
                    </div>

                    {/* CTA */}
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className={`flex-1 h-12 rounded-xl text-sm font-bold text-white transition-all active:scale-[0.98] ${
                        added
                          ? "bg-green-500 hover:bg-green-600"
                          : "hover:brightness-110 shadow-lg shadow-[var(--dk-primary)]/20"
                      }`}
                      style={
                        added
                          ? undefined
                          : {
                              background:
                                "var(--dk-primary)",
                            }
                      }
                    >
                      {added ? (
                        <span className="flex items-center justify-center gap-2">
                          <FontAwesomeIcon
                            icon={faCheck}
                            className="w-4 h-4"
                          />
                          به سبد اضافه شد
                        </span>
                      ) : (
                        "افزودن به سبد خرید"
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={handleStockAlert}
                    className="w-full h-12 rounded-xl border-2 text-sm font-bold transition-all hover:bg-[var(--dk-primary)]/5"
                    style={{
                      borderColor: "var(--dk-primary)",
                      color: "var(--dk-primary)",
                    }}
                  >
                    {stockAlertSent ? (
                      <span className="flex items-center justify-center gap-2 text-green-600">
                        <FontAwesomeIcon
                          icon={faCheck}
                          className="w-4 h-4"
                        />
                        درخواست شما ثبت شد
                      </span>
                    ) : (
                      "خبرم کن"
                    )}
                  </button>

                  {stockAlertError && (
                    <p className="text-xs text-red-500 text-center mt-2">
                      {stockAlertError}
                    </p>
                  )}
                </div>
              )}

              {/* Wishlist / Compare */}
              <div className="grid grid-cols-2 gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => toggle(product.id)}
                  className="h-11 rounded-xl border flex items-center justify-center gap-2 text-xs font-medium transition hover:bg-[var(--dk-bg)]"
                  style={{
                    borderColor: isWishlisted(product.id)
                      ? "var(--dk-primary)"
                      : "var(--dk-border)",
                    color: isWishlisted(product.id)
                      ? "var(--dk-primary)"
                      : "var(--dk-text-light)",
                  }}
                >
                  <FontAwesomeIcon
                    icon={
                      isWishlisted(product.id)
                        ? faHeart
                        : faHeartRegular
                    }
                    className={
                      isWishlisted(product.id)
                        ? "text-red-500"
                        : ""
                    }
                  />

                  {isWishlisted(product.id)
                    ? "در علاقه‌مندی"
                    : "علاقه‌مندی"}
                </button>

                <button
                  type="button"
                  onClick={() => toggleCompare(product.id)}
                  className="h-11 rounded-xl border flex items-center justify-center gap-2 text-xs font-medium transition hover:bg-[var(--dk-bg)]"
                  style={{
                    borderColor: hasCompare(product.id)
                      ? "var(--dk-primary)"
                      : "var(--dk-border)",
                    color: hasCompare(product.id)
                      ? "var(--dk-primary)"
                      : "var(--dk-text-light)",
                  }}
                >
                  <FontAwesomeIcon icon={faScaleBalanced} />

                  {hasCompare(product.id)
                    ? "در مقایسه"
                    : "مقایسه"}
                </button>
              </div>

              {/* Product Info */}
              <div className="mt-5 pt-4 border-t border-[var(--dk-border)] space-y-2.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[var(--dk-text-light)]">
                    شناسه محصول
                  </span>
                  <span className="font-medium">
                    {product.accountingCode}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[var(--dk-text-light)]">
                    تاریخ انتشار
                  </span>
                  <span className="font-medium">
                    {toJalaliHuman(product.createdAt)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[var(--dk-text-light)]">
                    دسته‌بندی
                  </span>
                  <span className="font-medium">
                    {product.category?.name}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
            PRODUCT DETAILS / REVIEWS
        ===================================================== */}
        <section
          id="reviews-section"
          className="mt-8 md:mt-10"
        >
          <div className="bg-white rounded-2xl border border-[var(--dk-border)] overflow-hidden shadow-sm">

            {/* Tabs */}
            <div className="border-b border-[var(--dk-border)] overflow-x-auto scrollbar-hide">
              <div className="flex min-w-max px-4 md:px-6">

                <button
                  type="button"
                  onClick={() => {
                    setReviewTab("description");
                    setReviewPage(1);
                  }}
                  className={`relative px-5 py-4 text-sm font-bold transition ${
                    reviewTab === "description"
                      ? "text-[var(--dk-primary)]"
                      : "text-[var(--dk-text-light)] hover:text-[var(--dk-text)]"
                  }`}
                >
                  توضیحات محصول

                  {reviewTab === "description" && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[var(--dk-primary)]" />
                  )}
                </button>

                {sizeGuide && (
  <button
    type="button"
    onClick={() => {
      setReviewTab("sizeGuide");
    }}
    className={`relative px-5 py-4 text-sm font-bold transition ${
      reviewTab === "sizeGuide"
        ? "text-[var(--dk-primary)]"
        : "text-[var(--dk-text-light)] hover:text-[var(--dk-text)]"
    }`}
  >
    جدول راهنما

    {reviewTab === "sizeGuide" && (
      <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[var(--dk-primary)]" />
    )}
  </button>
)}

{product.specifications && product.specifications.length > 0 && (
  <button
    type="button"
    onClick={() => {
      setReviewTab("specifications");
    }}
    className={`relative px-5 py-4 text-sm font-bold transition ${
      reviewTab === "specifications"
        ? "text-[var(--dk-primary)]"
        : "text-[var(--dk-text-light)] hover:text-[var(--dk-text)]"
    }`}
  >
    مشخصات فنی

    {reviewTab === "specifications" && (
      <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[var(--dk-primary)]" />
    )}
  </button>
)}

                <button
                  type="button"
                  onClick={() => {
                    setReviewTab("customer");
                    setReviewPage(1);
                  }}
                  className={`relative px-5 py-4 text-sm font-bold transition ${
                    reviewTab === "customer"
                      ? "text-[var(--dk-primary)]"
                      : "text-[var(--dk-text-light)] hover:text-[var(--dk-text)]"
                  }`}
                >
                  نظرات کاربران

                  <span className="mr-2 text-[10px] bg-[var(--dk-bg)] rounded-full px-2 py-1">
                    {reviewsStats.numReviews}
                  </span>

                  {reviewTab === "customer" && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[var(--dk-primary)]" />
                  )}
                </button>

                {/* <button
                  type="button"
                  onClick={() => {
                    setReviewTab("expert");
                    setReviewPage(1);
                  }}
                  className={`relative px-5 py-4 text-sm font-bold transition ${
                    reviewTab === "expert"
                      ? "text-[var(--dk-primary)]"
                      : "text-[var(--dk-text-light)] hover:text-[var(--dk-text)]"
                  }`}
                >
                  نظرات کارشناسی

                  {reviewTab === "expert" && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[var(--dk-primary)]" />
                  )}
                </button> */}
              </div>
            </div>

            <div className="p-4 md:p-6">
              {/* SIZE GUIDE */}
{reviewTab === "sizeGuide" && sizeGuide && (
  <div className="max-w-5xl mx-auto">
    <div className="mb-6">
      <h2 className="text-lg md:text-xl font-extrabold text-[var(--dk-text)]">
        {sizeGuide.title}
      </h2>

      <p className="mt-2 text-xs md:text-sm text-[var(--dk-text-light)]">
        برای انتخاب بهتر جدول راهنمای زیر را بررسی کنید.
      </p>
    </div>

    {sizeGuide.columns.length > 0 ? (
      <div className="overflow-x-auto rounded-xl border border-[var(--dk-border)]">
        <table className="w-full min-w-[500px] border-collapse text-sm">
          <thead>
            <tr className="bg-[var(--dk-bg)]">
              {sizeGuide.columns.map((column, index) => (
                <th
                  key={index}
                  className="border-b border-l border-[var(--dk-border)] px-4 py-4 text-center font-bold text-[var(--dk-text)] whitespace-nowrap"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {sizeGuide.rows.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className="transition hover:bg-[var(--dk-bg)]"
              >
                {sizeGuide.columns.map((_, columnIndex) => (
                  <td
                    key={columnIndex}
                    className="border-b border-l border-[var(--dk-border)] px-4 py-4 text-center text-[var(--dk-text-light)] whitespace-nowrap"
                  >
                    {row[columnIndex] || "—"}
                  </td>
                ))}
              </tr>
            ))}

            {sizeGuide.rows.length === 0 && (
              <tr>
                <td
                  colSpan={sizeGuide.columns.length}
                  className="p-8 text-center text-sm text-[var(--dk-text-light)]"
                >
                  هنوز اطلاعاتی برای جدول ثبت نشده است.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    ) : (
      <div className="rounded-xl bg-[var(--dk-bg)] p-6 text-center text-sm text-[var(--dk-text-light)]">
        جدول سایزبندی هنوز تکمیل نشده است.
      </div>
    )}
  </div>
)}


{/* TECHNICAL SPECIFICATIONS */}
{reviewTab === "specifications" && product.specifications && (
  <div className="max-w-4xl mx-auto">
    <h2 className="text-lg md:text-xl font-extrabold mb-6 text-[var(--dk-text)]">
      مشخصات فنی محصول
    </h2>

    <div className="overflow-hidden rounded-xl border border-[var(--dk-border)]">
      <table className="w-full text-sm text-right">
        <tbody className="divide-y divide-[var(--dk-border)]">
          {product.specifications.map((specification, index) => (
            <tr
              key={specification.id ?? index}
              className={index % 2 === 0 ? "bg-[var(--dk-bg)]" : "bg-white"}
            >
              <th className="w-2/5 px-4 py-4 font-bold text-[var(--dk-text)] align-top">
                {specification.name}
              </th>

              <td className="px-4 py-4 text-[var(--dk-text-light)] leading-7">
                {specification.value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
)}

              {/* =================================================
                  DESCRIPTION
              ================================================= */}
             {reviewTab === "description" && (
  <div>
    <div className="max-w-4xl">
      <h2 className="text-lg font-extrabold mb-5">
        معرفی محصول
      </h2>

      {product.description ? (
        <div
          className="text-sm text-[var(--dk-text-light)] leading-8
            [&_p]:mb-4
            [&_strong]:font-bold
            [&_ul]:list-disc
            [&_ul]:pr-6
            [&_ul]:mb-4
            [&_ol]:list-decimal
            [&_ol]:pr-6
            [&_ol]:mb-4
            [&_li]:mb-2
            [&_a]:text-[var(--dk-primary)]
            [&_a]:underline"
          dangerouslySetInnerHTML={{
            __html: product.description,
          }}
        />
      ) : product.shortDescription ? (
        <p className="text-sm text-[var(--dk-text-light)] leading-8">
          {product.shortDescription}
        </p>
      ) : (
        <div className="rounded-xl bg-[var(--dk-bg)] p-6 text-center text-sm text-[var(--dk-text-light)]">
          توضیحات کاملی برای این محصول ثبت نشده است.
        </div>
      )}
    </div>
  </div>
)}
              {/* =================================================
                  CUSTOMER REVIEWS
              ================================================= */}
              {reviewTab === "customer" && (
                <div>

                  {/* Review Summary */}
                  {reviewsStats.numReviews > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-7">

                      {/* Score */}
                      <div className="md:col-span-4 bg-[var(--dk-bg)] rounded-2xl p-5 flex flex-col items-center justify-center text-center">
                        <span className="text-5xl font-black text-[var(--dk-gold)]">
                          {reviewsStats.averageRating.toFixed(1)}
                        </span>

                        <div className="flex gap-1 mt-2 text-[var(--dk-gold)]">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <FontAwesomeIcon
                              key={i}
                              icon={faStar}
                              className={`w-4 h-4 ${
                                i <
                                Math.round(
                                  reviewsStats.averageRating
                                )
                                  ? ""
                                  : "opacity-20"
                              }`}
                            />
                          ))}
                        </div>

                        <span className="text-xs text-[var(--dk-text-light)] mt-2">
                          بر اساس {reviewsStats.numReviews} نظر
                        </span>
                      </div>

                      {/* Distribution */}
                      <div className="md:col-span-8 flex flex-col justify-center space-y-2.5">
                        {[5, 4, 3, 2, 1].map((star) => {
                          const count = reviews.filter(
                            (r) => r.rating === star
                          ).length;

                          const pct =
                            reviewsStats.numReviews > 0
                              ? (count /
                                  reviewsStats.numReviews) *
                                100
                              : 0;

                          return (
                            <div
                              key={star}
                              className="flex items-center gap-3"
                            >
                              <span className="w-7 text-xs font-medium flex items-center gap-1">
                                {star}
                                <FontAwesomeIcon
                                  icon={faStar}
                                  className="w-2.5 h-2.5 text-[var(--dk-gold)]"
                                />
                              </span>

                              <div className="flex-1 h-2 rounded-full bg-[var(--dk-bg)] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[var(--dk-gold)] transition-all"
                                  style={{
                                    width: `${pct}%`,
                                  }}
                                />
                              </div>

                              <span className="w-8 text-left text-xs text-[var(--dk-text-light)]">
                                {count}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Reviews */}
                  {reviewLoading ? (
                    <div className="py-16 text-center">
                      <div className="w-8 h-8 border-2 border-[var(--dk-primary)] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                      <p className="text-sm text-[var(--dk-text-light)]">
                        در حال بارگذاری نظرات...
                      </p>
                    </div>
                  ) : reviews.length === 0 ? (
                    <div className="py-14 text-center">
                      <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--dk-bg)] flex items-center justify-center mb-4">
                        <FontAwesomeIcon
                          icon={faComment}
                          className="text-2xl text-[var(--dk-text-light)]"
                        />
                      </div>

                      <h3 className="font-bold mb-2">
                        هنوز نظری ثبت نشده است
                      </h3>

                      <p className="text-xs text-[var(--dk-text-light)]">
                        اولین نفری باشید که تجربه خرید خود را ثبت می‌کند.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {reviews.map((review) => {
                        const pros =
                          typeof review.pros === "string"
                            ? (() => {
                                try {
                                  return JSON.parse(
                                    review.pros
                                  );
                                } catch {
                                  return [];
                                }
                              })()
                            : review.pros || [];

                        const cons =
                          typeof review.cons === "string"
                            ? (() => {
                                try {
                                  return JSON.parse(
                                    review.cons
                                  );
                                } catch {
                                  return [];
                                }
                              })()
                            : review.cons || [];

                        const media = review.media || [];

                        return (
                          <article
                            key={review.id}
                            className="rounded-2xl border border-[var(--dk-border)] p-4 md:p-5 hover:shadow-sm transition"
                          >
                            {/* Header */}
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">

                              <div className="flex items-center gap-3">
                                <div className="w-11 h-11 shrink-0 rounded-full bg-gradient-to-br from-[var(--dk-primary)] to-indigo-600 flex items-center justify-center text-white font-bold">
                                  {(
                                    review.user?.name ||
                                    review.expertName ||
                                    "ن"
                                  )[0]}
                                </div>

                                <div>
                                  <div className="flex items-center flex-wrap gap-2">
                                    <span className="text-sm font-bold">
  {review.user?.name || "کاربر ناشناس"}
</span>



                                    {review.isVerified && (
                                      <span className="text-[9px] bg-green-50 text-green-600 rounded-full px-2 py-1 inline-flex items-center gap-1">
                                        <FontAwesomeIcon
                                          icon={faCheck}
                                          className="w-2 h-2"
                                        />
                                        خریدار تأیید شده
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 mt-1">
                                    <div className="flex gap-0.5 text-[var(--dk-gold)]">
                                      {Array.from({
                                        length: 5,
                                      }).map((_, i) => (
                                        <FontAwesomeIcon
                                          key={i}
                                          icon={faStar}
                                          className={`w-3 h-3 ${
                                            i < review.rating
                                              ? ""
                                              : "text-gray-200"
                                          }`}
                                        />
                                      ))}
                                    </div>

                                    <span className="text-[10px] text-[var(--dk-text-light)]">
                                      {toJalaliHuman(
                                        review.createdAt
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Like */}
                              {typeof window !== "undefined" &&
                                localStorage.getItem(
                                  "web_token"
                                ) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleLike(
                                        review.id,
                                        review.isLiked
                                      )
                                    }
                                    className="self-start md:self-center flex items-center gap-2 text-xs hover:scale-105 transition"
                                  >
                                    <FontAwesomeIcon
                                      icon={
                                        review.isLiked
                                          ? faHeart
                                          : faHeartRegular
                                      }
                                      className={
                                        review.isLiked
                                          ? "text-red-500"
                                          : "text-[var(--dk-text-light)]"
                                      }
                                    />

                                    <span className="text-[var(--dk-text-light)]">
                                      {review.likes || 0}
                                    </span>
                                  </button>
                                )}
                            </div>

                            {/* Content */}
                            <div className="mt-4 md:mr-14">
                              {review.title && (
                                <h4 className="font-bold text-sm mb-2">
                                  {review.title}
                                </h4>
                              )}

                              <p className="text-sm leading-7 text-[var(--dk-text-light)]">
                                {review.comment}
                              </p>
                            </div>

                            {/* Pros / Cons */}
                            {(pros.length > 0 ||
                              cons.length > 0) && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5 md:mr-14">

                                {pros.length > 0 && (
                                  <div className="rounded-xl bg-green-50 p-4">
                                    <div className="text-xs font-bold text-green-700 mb-2">
                                      نقاط قوت
                                    </div>

                                    <ul className="space-y-2">
                                      {pros.map(
                                        (
                                          p: string,
                                          i: number
                                        ) => (
                                          <li
                                            key={i}
                                            className="text-xs text-green-800 flex items-start gap-2"
                                          >
                                            <FontAwesomeIcon
                                              icon={faCheck}
                                              className="w-3 h-3 mt-0.5 shrink-0"
                                            />
                                            {p}
                                          </li>
                                        )
                                      )}
                                    </ul>
                                  </div>
                                )}

                                {cons.length > 0 && (
                                  <div className="rounded-xl bg-red-50 p-4">
                                    <div className="text-xs font-bold text-red-700 mb-2">
                                      نقاط ضعف
                                    </div>

                                    <ul className="space-y-2">
                                      {cons.map(
                                        (
                                          c: string,
                                          i: number
                                        ) => (
                                          <li
                                            key={i}
                                            className="text-xs text-red-800 flex items-start gap-2"
                                          >
                                            <FontAwesomeIcon
                                              icon={faXmark}
                                              className="w-3 h-3 mt-0.5 shrink-0"
                                            />
                                            {c}
                                          </li>
                                        )
                                      )}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Media */}
                            {media.length > 0 && (
                              <div className="flex gap-2 overflow-x-auto scrollbar-hide mt-5 md:mr-14 pb-1">
                                {media.map(
                                  (m: any, i: number) =>
                                    m.type === "video" ? (
                                      <video
                                        key={i}
                                        src={mediaUrl(m.url)}
                                        controls
                                        className="w-24 h-24 rounded-xl object-cover shrink-0 border border-[var(--dk-border)]"
                                      />
                                    ) : (
                                      <img
                                        key={i}
                                        src={mediaUrl(m.url)}
                                        alt=""
                                        loading="lazy"
                                        className="w-24 h-24 rounded-xl object-cover shrink-0 border border-[var(--dk-border)]"
                                      />
                                    )
                                )}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {/* Pagination */}
                  {reviewTotalPages > 1 && (
                    <div className="flex justify-center items-center gap-2 mt-7">
                      {Array.from({
                        length: reviewTotalPages,
                      }).map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() =>
                            setReviewPage(i + 1)
                          }
                          className={`w-9 h-9 rounded-xl text-xs font-bold transition ${
                            reviewPage === i + 1
                              ? "bg-[var(--dk-primary)] text-white shadow-sm"
                              : "bg-[var(--dk-bg)] text-[var(--dk-text-light)] hover:bg-[var(--dk-border)]"
                          }`}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* =================================================
                  EXPERT REVIEWS
              ================================================= */}
              {/* {reviewTab === "expert" && (
                <div>
                  {reviewLoading ? (
                    <div className="py-16 text-center">
                      <div className="w-8 h-8 border-2 border-[var(--dk-primary)] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                      <p className="text-sm text-[var(--dk-text-light)]">
                        در حال بارگذاری نظرات کارشناسی...
                      </p>
                    </div>
                  ) : reviews.length === 0 ? (
                    <div className="py-14 text-center">
                      <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--dk-bg)] flex items-center justify-center mb-4">
                        <FontAwesomeIcon
                          icon={faComment}
                          className="text-2xl text-[var(--dk-text-light)]"
                        />
                      </div>

                      <h3 className="font-bold mb-2">
                        هنوز نظر کارشناسی ثبت نشده است
                      </h3>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {reviews.map((review) => (
                        <article
                          key={review.id}
                          className="rounded-2xl border border-[var(--dk-border)] p-5"
                        >
                          <div className="flex items-center gap-3 mb-4">
                            <div className="w-11 h-11 rounded-full bg-[var(--dk-primary)] text-white flex items-center justify-center font-bold">
                              {(review.expertName ||
                                "ک")[0]}
                            </div>

                            <div>
                              <div className="font-bold text-sm">
                                {review.expertName ||
                                  "کارشناس"}
                              </div>

                              <div className="text-[10px] text-[var(--dk-text-light)] mt-1">
                                کارشناس محصول
                              </div>
                            </div>
                          </div>

                          {review.title && (
                            <h4 className="font-bold text-sm mb-2">
                              {review.title}
                            </h4>
                          )}

                          <p className="text-sm text-[var(--dk-text-light)] leading-8">
                            {review.comment}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )} */}

              {/* =================================================
                  WRITE REVIEW
              ================================================= */}
              {reviewTab === "customer" &&
                typeof window !== "undefined" &&
                localStorage.getItem("web_token") && (
                  <div className="mt-8 pt-8 border-t border-[var(--dk-border)]">
                    <div className="max-w-3xl">
                      <div className="mb-5">
                        <h3 className="text-lg font-extrabold">
                          تجربه خریدت رو با بقیه به اشتراک بذار
                        </h3>

                        <p className="text-xs text-[var(--dk-text-light)] mt-1">
                          نظر شما به سایر کاربران برای انتخاب بهتر کمک می‌کند.
                        </p>
                      </div>

                      <form
                        onSubmit={handleReviewSubmit}
                        className="space-y-4"
                      >
                        {/* Rating */}
                        <div className="rounded-2xl bg-[var(--dk-bg)] p-4">
                          <div className="text-xs font-bold mb-3">
                            امتیاز شما
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((r) => (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() =>
                                    setReviewForm({
                                      ...reviewForm,
                                      rating: r,
                                    })
                                  }
                                  className={`transition hover:scale-110 ${
                                    r <= reviewForm.rating
                                      ? "text-[var(--dk-gold)]"
                                      : "text-[var(--dk-border)]"
                                  }`}
                                >
                                  <FontAwesomeIcon
                                    icon={faStar}
                                    className="w-6 h-6"
                                  />
                                </button>
                              ))}
                            </div>

                            <span className="text-xs text-[var(--dk-text-light)]">
                              {
                                [
                                  "",
                                  "خیلی بد",
                                  "بد",
                                  "معمولی",
                                  "خوب",
                                  "عالی",
                                ][reviewForm.rating]
                              }
                            </span>
                          </div>
                        </div>

                        {/* Title */}
                        <input
                          value={reviewForm.title}
                          onChange={(e) =>
                            setReviewForm({
                              ...reviewForm,
                              title: e.target.value,
                            })
                          }
                          placeholder="عنوان نظر"
                          className="w-full rounded-xl border border-[var(--dk-border)] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--dk-primary)] focus:ring-4 focus:ring-[var(--dk-primary)]/10"
                        />

                        {/* Comment */}
                        <textarea
                          value={reviewForm.comment}
                          onChange={(e) =>
                            setReviewForm({
                              ...reviewForm,
                              comment: e.target.value,
                            })
                          }
                          placeholder="نظر خود را درباره این محصول بنویسید..."
                          required
                          minLength={10}
                          rows={5}
                          className="w-full rounded-xl border border-[var(--dk-border)] bg-white px-4 py-3 text-sm outline-none resize-none transition focus:border-[var(--dk-primary)] focus:ring-4 focus:ring-[var(--dk-primary)]/10"
                        />

                        {/* Pros / Cons */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <textarea
                            value={reviewForm.pros}
                            onChange={(e) =>
                              setReviewForm({
                                ...reviewForm,
                                pros: e.target.value,
                              })
                            }
                            placeholder="نقاط قوت؛ هر خط یک مورد"
                            rows={4}
                            className="w-full rounded-xl border border-green-100 bg-green-50/30 px-4 py-3 text-sm outline-none resize-none focus:ring-4 focus:ring-green-500/10"
                          />

                          <textarea
                            value={reviewForm.cons}
                            onChange={(e) =>
                              setReviewForm({
                                ...reviewForm,
                                cons: e.target.value,
                              })
                            }
                            placeholder="نقاط ضعف؛ هر خط یک مورد"
                            rows={4}
                            className="w-full rounded-xl border border-red-100 bg-red-50/30 px-4 py-3 text-sm outline-none resize-none focus:ring-4 focus:ring-red-500/10"
                          />
                        </div>

                        {/* Submit */}
                        <button
                          type="submit"
                          className="h-12 px-8 rounded-xl text-white text-sm font-bold hover:brightness-110 active:scale-[0.98] transition"
                          style={{
                            background:
                              "var(--dk-primary)",
                          }}
                        >
                          ثبت نظر
                        </button>

                        {reviewFormSuccess && (
                          <div className="rounded-xl bg-green-50 text-green-700 text-sm px-4 py-3">
                            {reviewFormSuccess}
                          </div>
                        )}

                        {reviewFormError && (
                          <div className="rounded-xl bg-red-50 text-red-600 text-sm px-4 py-3">
                            {reviewFormError}
                          </div>
                        )}
                      </form>
                    </div>
                  </div>
                )}
            </div>
          </div>
        </section>

        {/* =====================================================
            RELATED PRODUCTS
        ===================================================== */}
        {related.length > 0 && (
          <section className="mt-8 md:mt-10 pb-8">
            <div className="bg-white rounded-2xl border border-[var(--dk-border)] p-5 md:p-6 shadow-sm">

              <div className="flex items-center justify-between mb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-6 rounded-full bg-[var(--dk-primary)]" />
                    <h2 className="text-lg font-extrabold">
                      محصولات مرتبط
                    </h2>
                  </div>

                  <p className="text-xs text-[var(--dk-text-light)] mt-2 mr-3.5">
                    محصولاتی که ممکن است برای شما مناسب باشند
                  </p>
                </div>

                <Link
                  href={`/category/${product.category?.id}`}
                  className="text-xs font-bold text-[var(--dk-primary)] hover:underline"
                >
                  مشاهده همه
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {related.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    wishlisted={isWishlisted(p.id)}
                    onToggleWishlist={() => toggle(p.id)}
                  />
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>


  </>
);
}
